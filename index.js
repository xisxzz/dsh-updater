/**
 * DSH updater — host half.
 *
 * Serves three same-origin endpoints used by the Client half:
 *   GET  /dsh-updater/info    cheap launch identity + installed/running versions
 *   GET  /dsh-updater/status  the same facts plus the registry's latest version
 *   POST /dsh-updater/update  run the global npm update (same-origin + token)
 *
 * The check lives on the Host so it uses the Host's network stack and can read
 * the real package version. No model-facing surface is registered.
 */
import { spawn } from 'node:child_process'
import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const name = 'dsh-updater'
export const inject = ['webServer']

const PACKAGE_NAME = '@deepseek-ai/dsh'
const REGISTRY_BASE = 'https://registry.npmjs.org'
const CACHE_MS = 10 * 60 * 1000
const INSTALL_TIMEOUT_MS = 20 * 60 * 1000
const MAX_LOG_BYTES = 128 * 1024
const MANUAL_COMMAND = 'npm install -g @deepseek-ai/dsh@latest'
const WINDOWS_INSTALL_COMMAND = 'npm install -g "@deepseek-ai/dsh@latest" --no-fund --no-audit --loglevel=error'
const PACKAGE_ROOT = dirname(fileURLToPath(import.meta.url))
const MAID_AVATAR_PATH = join(PACKAGE_ROOT, 'assets', 'deepseek-maid.png')

const RESET_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>重置 DSH 更新检测</title>
<style>
:root{color-scheme:light dark;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f5f6f8;color:#15171a}
.card{width:min(460px,calc(100vw - 40px));box-sizing:border-box;padding:24px;border-radius:16px;background:#fff;border:1px solid #e3e5e8;box-shadow:0 10px 32px rgb(0 0 0 / 8%);font-size:14px;line-height:1.7}
h1{margin:0 0 10px;font-size:17px;font-weight:600}
p{margin:0 0 10px;color:#5d6269}
a{color:#4868e8}
#msg{font-weight:500;color:#15171a}
@media (prefers-color-scheme:dark){body{background:#141518;color:#f1f2f4}.card{background:#1d1f23;border-color:#32353a}p{color:#a9adb4}#msg{color:#f1f2f4}a{color:#8aa2ff}}
</style>
</head>
<body>
<main class="card">
<h1>重置 DSH 更新检测</h1>
<p id="msg">正在清除暂停状态和检测标记…</p>
<p>完成后会自动返回 DSH。若没有自动跳转，请<a href="/">点此返回</a>。</p>
<noscript><p>需要启用 JavaScript 才能清除浏览器中的暂停状态。</p></noscript>
</main>
<script>
(function () {
  var key = 'dsh-updater.settings.v1'
  var message = document.getElementById('msg')
  try {
    var settings = JSON.parse(window.localStorage.getItem(key) || '{}') || {}
    settings.settingsVersion = 3
    if (settings.mode !== 'daily') settings.mode = 'launch'
    delete settings.snoozeUntil
    delete settings.snoozeDurationMs
    delete settings.snoozeLaunchId
    delete settings.resumeCheckOnNextLaunch
    delete settings.resumeBlockedLaunchId
    delete settings.ignoredLaunchId
    delete settings.lastLaunchId
    delete settings.lastDailyDate
    delete settings.lastCheckedAt
    window.localStorage.setItem(key, JSON.stringify(settings))
    message.textContent = '已清除暂停状态和检测标记，正在返回 DSH…'
    window.setTimeout(function () { window.location.replace('/') }, 900)
  } catch (error) {
    message.textContent = '无法清除浏览器存储：' + String((error && error.message) || error)
  }
})();
</script>
</body>
</html>`

/** Read one package.json, accepting only the DSH package itself. */
function readDshPackage(path) {
  try {
    const value = JSON.parse(readFileSync(path, 'utf8'))
    return value && value.name === PACKAGE_NAME && typeof value.version === 'string'
      ? { path, version: value.version }
      : null
  } catch {
    return null
  }
}

/** Candidate package.json paths for the currently running CLI. */
function packageJsonCandidates() {
  const candidates = []
  if (typeof process.env.DSH_PACKAGE_JSON === 'string' && process.env.DSH_PACKAGE_JSON) {
    candidates.push(resolve(process.env.DSH_PACKAGE_JSON))
  }
  if (typeof process.argv[1] === 'string' && process.argv[1]) {
    const script = resolve(process.argv[1])
    const directory = dirname(script)
    // dsh/lib/bin.js -> dsh/package.json; also covers bin/dsh.js layouts.
    candidates.push(join(directory, '..', 'package.json'))
  }
  return [...new Set(candidates)]
}

/** Locate the running DSH package and remember its package.json. */
function locateDshPackage() {
  for (const candidate of packageJsonCandidates()) {
    const found = readDshPackage(candidate)
    if (found) return found
  }
  return null
}

/** Parse a strict-enough semver version for ordering (including prereleases). */
function parseVersion(value) {
  if (typeof value !== 'string') return null
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(value.trim())
  if (!match) return null
  return {
    core: [Number(match[1]), Number(match[2]), Number(match[3])],
    pre: match[4] === undefined ? [] : match[4].split('.'),
  }
}

/** Compare prerelease identifiers using SemVer's numeric-before-lexical rule. */
function comparePreIdentifiers(left, right) {
  const leftNumeric = /^\d+$/.test(left)
  const rightNumeric = /^\d+$/.test(right)
  if (leftNumeric && rightNumeric) return Number(left) - Number(right)
  if (leftNumeric) return -1
  if (rightNumeric) return 1
  return left < right ? -1 : left > right ? 1 : 0
}

/** Return <0, 0 or >0 when left is older than, equal to, or newer than right. */
function compareVersions(left, right) {
  const a = parseVersion(left)
  const b = parseVersion(right)
  if (!a || !b) return 0
  for (let index = 0; index < 3; index += 1) {
    if (a.core[index] !== b.core[index]) return a.core[index] - b.core[index]
  }
  if (a.pre.length === 0 && b.pre.length === 0) return 0
  if (a.pre.length === 0) return 1
  if (b.pre.length === 0) return -1
  const length = Math.max(a.pre.length, b.pre.length)
  for (let index = 0; index < length; index += 1) {
    if (a.pre[index] === undefined) return -1
    if (b.pre[index] === undefined) return 1
    const compared = comparePreIdentifiers(a.pre[index], b.pre[index])
    if (compared !== 0) return compared
  }
  return 0
}

/** Normalize an unexpected value into a short diagnostic. */
function messageOf(error) {
  return error instanceof Error ? error.message : String(error)
}

/** Remove terminal color escapes and keep the useful tail of an install log. */
function tailLog(value) {
  return String(value ?? '')
    .replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, '')
    .trim()
    .slice(-12000)
}

/** Write one JSON response without caching. */
function sendJson(response, status, payload) {
  if (response.writableEnded || response.destroyed) return
  const body = JSON.stringify(payload)
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': String(Buffer.byteLength(body)),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  response.end(body)
}

/** True for a loopback hostname, with or without IPv6 brackets. */
function isLoopbackHostname(hostname) {
  const value = String(hostname || '').toLowerCase()
  return value === 'localhost'
    || value === '::1'
    || value === '[::1]'
    || /^127(?:\.\d{1,3}){3}$/.test(value)
}

/** True when a browser request demonstrably came from a loopback origin. */
function isSameOrigin(request) {
  const origin = request.headers.origin
  if (typeof origin !== 'string' || !origin) return false
  try {
    const parsed = new URL(origin)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false
    // The update action is privileged. Accept only a loopback browser origin so
    // a DNS-rebinding page cannot become same-origin with the local Host and
    // drive the global npm install.
    if (!isLoopbackHostname(parsed.hostname)) return false
    const forwardedHost = request.headers['x-forwarded-host']
    const host = typeof forwardedHost === 'string' && forwardedHost ? forwardedHost : request.headers.host
    return typeof host === 'string' && parsed.host === host.toLowerCase()
  } catch {
    return false
  }
}

/** Resolve the npm invocation for this platform. */
function npmInvocation() {
  if (process.platform === 'win32') {
    return {
      command: process.env.ComSpec || 'cmd.exe',
      args: ['/d', '/s', '/c', WINDOWS_INSTALL_COMMAND],
    }
  }
  return {
    command: 'npm',
    args: ['install', '-g', '@deepseek-ai/dsh@latest', '--no-fund', '--no-audit', '--loglevel=error'],
  }
}

/** Kill npm and its children, including the Windows cmd wrapper. */
function killProcessTree(child) {
  try {
    if (process.platform === 'win32' && child.pid) {
      spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], {
        windowsHide: true,
        stdio: 'ignore',
      })
      return
    }
    child.kill('SIGTERM')
  } catch {
    // Best effort: the timeout result is reported either way.
  }
}

/** Run the global npm update and collect its output tail. */
function runNpmInstall() {
  return new Promise((resolveInstall) => {
    const invocation = npmInvocation()
    let child
    try {
      child = spawn(invocation.command, invocation.args, {
        cwd: homedir(),
        env: {
          ...process.env,
          npm_config_audit: 'false',
          npm_config_fund: 'false',
          npm_config_update_notifier: 'false',
        },
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
      })
    } catch (error) {
      resolveInstall({ code: -1, log: messageOf(error), timedOut: false })
      return
    }

    let output = ''
    let errorOutput = ''
    let timedOut = false
    let settled = false
    const finish = (code) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolveInstall({
        code,
        log: tailLog(`${output}\n${errorOutput}`),
        timedOut,
      })
    }
    const timer = setTimeout(() => {
      timedOut = true
      killProcessTree(child)
      setTimeout(() => finish(-1), 5000).unref?.()
    }, INSTALL_TIMEOUT_MS)
    timer.unref?.()

    child.stdout?.on('data', (chunk) => {
      output = (output + chunk.toString()).slice(-MAX_LOG_BYTES)
    })
    child.stderr?.on('data', (chunk) => {
      errorOutput = (errorOutput + chunk.toString()).slice(-MAX_LOG_BYTES)
    })
    child.on('error', (error) => {
      errorOutput += `\n${messageOf(error)}`
      finish(-1)
    })
    child.on('close', (code) => finish(typeof code === 'number' ? code : -1))
  })
}

/** Mount the routes. */
export function apply(ctx) {
  const token = randomBytes(24).toString('base64url')
  const launchId = randomUUID()
  const bootedAt = new Date().toISOString()
  const located = locateDshPackage()
  let runningPackagePath = located?.path ?? null
  let runningVersion = located?.version ?? (typeof process.env.DSH_VERSION === 'string' ? process.env.DSH_VERSION : null)
  let latestCache = null
  let latestInFlight = null
  let installBusy = false

  /** Refresh the running version if activation raced package detection. */
  function getRunningVersion() {
    if (!runningVersion) {
      const found = locateDshPackage()
      if (found) {
        runningPackagePath = found.path
        runningVersion = found.version
      }
    }
    return runningVersion
  }

  /** Read the version currently on disk (the running CLI may still be older). */
  function getInstalledVersion() {
    if (runningPackagePath) {
      const found = readDshPackage(runningPackagePath)
      if (found) return found.version
    }
    const found = locateDshPackage()
    if (found) {
      runningPackagePath = found.path
      return found.version
    }
    return null
  }

  /** Build the cheap launch/version facts used by both read endpoints. */
  function readInfo() {
    const currentVersion = getRunningVersion()
    const installedVersion = getInstalledVersion()
    const restartRequired = Boolean(
      currentVersion
      && installedVersion
      && compareVersions(installedVersion, currentVersion) > 0,
    )
    return {
      ok: true,
      token,
      launchId,
      bootedAt,
      currentVersion,
      installedVersion,
      restartRequired,
      manualCommand: MANUAL_COMMAND,
    }
  }

  /** Read `latest` from the public npm registry, with a short process cache. */
  async function fetchLatest(force) {
    const now = Date.now()
    if (!force && latestCache && now - latestCache.at < CACHE_MS) return latestCache
    if (latestInFlight) return latestInFlight
    latestInFlight = (async () => {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 20000)
      try {
        const response = await fetch(`${REGISTRY_BASE}/@deepseek-ai%2Fdsh/latest`, {
          headers: {
            accept: 'application/json',
            'user-agent': 'dsh-updater/1.0.0',
          },
          signal: controller.signal,
        })
        if (!response.ok) throw new Error(`npm registry returned HTTP ${response.status}`)
        const body = await response.json()
        if (!body || typeof body.version !== 'string') {
          throw new Error('npm registry response did not contain a version')
        }
        latestCache = {
          at: Date.now(),
          version: body.version,
          publishedAt: typeof body.time === 'string' ? body.time : null,
        }
        return latestCache
      } catch (error) {
        if (latestCache) {
          return { ...latestCache, stale: true, error: messageOf(error) }
        }
        throw error
      } finally {
        clearTimeout(timer)
        latestInFlight = null
      }
    })()
    return latestInFlight
  }

  /** Run one update command, then verify the version that landed on disk. */
  async function installLatest() {
    installBusy = true
    try {
      const result = await runNpmInstall()
      latestCache = null
      if (result.code !== 0) {
        return {
          ok: false,
          error: result.timedOut
            ? '更新超时，已中止安装。'
            : `npm 更新失败（退出码 ${result.code}）。`,
          log: result.log,
          manualCommand: MANUAL_COMMAND,
        }
      }
      const installedVersion = getInstalledVersion()
      if (!installedVersion) {
        return {
          ok: false,
          error: '更新命令已结束，但读不到安装后的 DSH 版本。',
          log: result.log,
          manualCommand: MANUAL_COMMAND,
        }
      }
      const currentVersion = getRunningVersion()
      if (currentVersion && compareVersions(installedVersion, currentVersion) <= 0) {
        return {
          ok: false,
          error: `安装命令已结束，但磁盘上的版本仍是 ${installedVersion}。`,
          log: result.log,
          manualCommand: MANUAL_COMMAND,
        }
      }
      latestCache = { at: Date.now(), version: installedVersion, publishedAt: null }
      return {
        ok: true,
        currentVersion,
        installedVersion,
        restartRequired: Boolean(currentVersion && compareVersions(installedVersion, currentVersion) > 0),
        log: result.log,
      }
    } finally {
      installBusy = false
    }
  }

  let maidAvatar = null
  try {
    maidAvatar = readFileSync(MAID_AVATAR_PATH)
  } catch {
    // The paused-button avatar is optional; the Client hides it if unavailable.
  }

  const disposers = []
  disposers.push(ctx.webServer.register({
    kind: 'exact',
    path: '/dsh-updater/maid.png',
    handler: (request, response) => {
      if (request.method !== 'GET') {
        sendJson(response, 405, { ok: false, error: 'method not allowed' })
        return
      }
      if (!maidAvatar) {
        sendJson(response, 404, { ok: false, error: 'avatar unavailable' })
        return
      }
      response.writeHead(200, {
        'Content-Type': 'image/png',
        'Content-Length': String(maidAvatar.length),
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      })
      response.end(maidAvatar)
    },
  }))
  disposers.push(ctx.webServer.register({
    kind: 'exact',
    path: '/dsh-updater/reset',
    handler: (request, response) => {
      if (request.method !== 'GET') {
        sendJson(response, 405, { ok: false, error: 'method not allowed' })
        return
      }
      response.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': String(Buffer.byteLength(RESET_HTML)),
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      })
      response.end(RESET_HTML)
    },
  }))
  disposers.push(ctx.webServer.register({
    kind: 'exact',
    path: '/dsh-updater/info',
    handler: (request, response) => {
      try {
        if (request.method !== 'GET') {
          sendJson(response, 405, { ok: false, error: 'method not allowed' })
          return
        }
        sendJson(response, 200, readInfo())
      } catch (error) {
        sendJson(response, 500, { ok: false, error: messageOf(error) })
      }
    },
  }))

  disposers.push(ctx.webServer.register({
    kind: 'exact',
    path: '/dsh-updater/status',
    handler: async (request, response) => {
      try {
        if (request.method !== 'GET') {
          sendJson(response, 405, { ok: false, error: 'method not allowed' })
          return
        }
        const url = new URL(request.url || '/', 'http://localhost')
        const force = url.searchParams.get('force') === '1'
        const info = readInfo()
        let latest = null
        let error = null
        try {
          latest = await fetchLatest(force)
        } catch (failure) {
          error = messageOf(failure)
        }
        const baseline = info.installedVersion || info.currentVersion
        const updateAvailable = Boolean(
          latest
          && baseline
          && compareVersions(latest.version, baseline) > 0,
        )
        if (latest?.error && !error) error = latest.error
        sendJson(response, 200, {
          ...info,
          latestVersion: latest?.version ?? null,
          publishedAt: latest?.publishedAt ?? null,
          checkedAt: latest ? new Date(latest.at).toISOString() : null,
          stale: Boolean(latest?.stale),
          updateAvailable,
          error,
        })
      } catch (failure) {
        sendJson(response, 500, { ok: false, error: messageOf(failure) })
      }
    },
  }))

  disposers.push(ctx.webServer.register({
    kind: 'exact',
    path: '/dsh-updater/update',
    handler: async (request, response) => {
      try {
        if (request.method !== 'POST') {
          sendJson(response, 405, { ok: false, error: 'method not allowed' })
          return
        }
        if (!isSameOrigin(request)) {
          sendJson(response, 403, { ok: false, error: 'same-origin request required' })
          return
        }
        const provided = request.headers['x-dsh-updater-token']
        const providedBuffer = Buffer.from(typeof provided === 'string' ? provided : '')
        const expectedBuffer = Buffer.from(token)
        if (
          providedBuffer.length !== expectedBuffer.length
          || !timingSafeEqual(providedBuffer, expectedBuffer)
        ) {
          sendJson(response, 403, { ok: false, error: 'invalid update token' })
          return
        }
        if (installBusy) {
          sendJson(response, 409, { ok: false, error: 'an update is already running' })
          return
        }
        console.info('[dsh-updater] starting global npm update')
        const result = await installLatest()
        if (result.ok) console.info(`[dsh-updater] installed ${result.installedVersion}; restart required`)
        else console.warn(`[dsh-updater] update failed: ${result.error}`)
        sendJson(response, 200, result)
      } catch (failure) {
        sendJson(response, 500, {
          ok: false,
          error: messageOf(failure),
          manualCommand: MANUAL_COMMAND,
        })
      }
    },
  }))

  ctx.effect(() => () => {
    for (const dispose of disposers) {
      try {
        dispose()
      } catch {
        // Route removal is best effort during unload.
      }
    }
  }, 'dsh-updater: routes')
}
