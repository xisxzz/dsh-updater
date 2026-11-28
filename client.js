window.__ModuleLoader__.load({
  id: '@local/dsh-updater',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'dsh-updater'
    const STORAGE_KEY = 'dsh-updater.settings.v1'
    const HOUR = 60 * 60 * 1000
    const DAY = 24 * HOUR
    const MANUAL_COMMAND = 'npm install -g @deepseek-ai/dsh@latest'

    const zh = {
      'mode.label': '检测更新频率',
      'mode.launch': '每次启动时检测更新',
      'mode.daily': '每次启动的当天检测更新一次',
      'update.title': 'DSH 有新版本可用',
      'update.subtitle': '更新完成后需要重启 DSH 才能生效。',
      'version.current': '当前版本',
      'version.next': '更新版本',
      'version.unknown': '未知',
      'action.later': '暂不更新',
      'action.pause': '暂停检测更新',
      'action.update': '现在更新',
      'action.retry': '重试',
      'action.cancel': '取消',
      'action.ok': '知道了',
      'ignore.title': '忽略本次检测，下次启动再检测',
      'menu.now': '现在立刻检测',
      'menu.nextLaunch': '下次启动检测',
      'menu.custom': '自定义暂停时长',
      'snooze.dialogTitle': '自定义暂停时长',
      'paused.title': '更新检测已暂停',
      'paused.open': '更新检测已暂停，点击管理',
      'paused.until': '暂停至 {time}',
      'paused.duration': '暂停时长：{days} 天 {hours} 小时',
      'snooze.title': '暂停检测更新',
      'snooze.subtitle': '输入天数和小时数，两者相加作为暂停时长。',
      'snooze.days': '天',
      'snooze.hours': '小时',
      'snooze.daysLabel': '暂停天数（0~365）',
      'snooze.hoursLabel': '暂停小时数（0~24）',
      'snooze.range': '天 0~365，小时 0~24；最短 0 天 1 小时，最长 365 天 24 小时。',
      'snooze.total': '合计：{days} 天 {hours} 小时',
      'snooze.error': '请输入有效时长：天 0~365、小时 0~24 的整数，且合计至少 1 小时。',
      'snooze.confirm': '开始暂停',
      'resume.label': '恢复检测',
      'resume.title': '恢复自动检测更新',
      'install.title': '正在更新 DSH',
      'install.subtitle': '正在下载并安装 {version}，请勿关闭 DSH。',
      'install.wait': '这可能需要几分钟…',
      'error.title': '更新失败',
      'error.subtitle': '无法自动完成更新。你可以在终端手动运行：',
      'error.log': '查看安装日志',
      'restart.title': 'DSH 更新已安装',
      'restart.subtitle': '已安装 {installed}，当前运行 {current}。请重启 DSH 使新版本生效。',
      'restart.same': '新版本已安装，请重启 DSH 使更新生效。',
      'aria.notification': 'DSH 更新通知',
      'aria.mode': '检测更新频率',
    }

    const en = {
      'mode.label': 'Update check frequency',
      'mode.launch': 'Check for updates on every launch',
      'mode.daily': 'Check once on each launch day',
      'update.title': 'A DSH update is available',
      'update.subtitle': 'Restart DSH after updating to apply the new version.',
      'version.current': 'Current version',
      'version.next': 'New version',
      'version.unknown': 'Unknown',
      'action.later': 'Not now',
      'action.pause': 'Pause update checks',
      'action.update': 'Update now',
      'action.retry': 'Retry',
      'action.cancel': 'Cancel',
      'action.ok': 'Got it',
      'ignore.title': 'Ignore this check until the next launch',
      'menu.now': 'Check now',
      'menu.nextLaunch': 'Check on next launch',
      'menu.custom': 'Custom pause duration',
      'snooze.dialogTitle': 'Custom pause duration',
      'paused.title': 'Update checks paused',
      'paused.open': 'Update checks paused; click to manage',
      'paused.until': 'Paused until {time}',
      'paused.duration': 'Pause length: {days} days {hours} hours',
      'snooze.title': 'Pause update checks',
      'snooze.subtitle': 'Enter days and hours; the two values are added together.',
      'snooze.days': 'days',
      'snooze.hours': 'hours',
      'snooze.daysLabel': 'Pause days (0–365)',
      'snooze.hoursLabel': 'Pause hours (0–24)',
      'snooze.range': 'Days 0–365, hours 0–24; minimum 0 days 1 hour, maximum 365 days 24 hours.',
      'snooze.total': 'Total: {days} days {hours} hours',
      'snooze.error': 'Enter integers with days 0–365 and hours 0–24, totaling at least 1 hour.',
      'snooze.confirm': 'Start pause',
      'resume.label': 'Resume checks',
      'resume.title': 'Resume automatic update checks',
      'install.title': 'Updating DSH',
      'install.subtitle': 'Downloading and installing {version}. Do not close DSH.',
      'install.wait': 'This may take a few minutes…',
      'error.title': 'Update failed',
      'error.subtitle': 'The automatic update could not finish. Run this in a terminal:',
      'error.log': 'Show install log',
      'restart.title': 'DSH update installed',
      'restart.subtitle': 'Installed {installed}, currently running {current}. Restart DSH to apply the new version.',
      'restart.same': 'The new version is installed. Restart DSH to apply it.',
      'aria.notification': 'DSH update notification',
      'aria.mode': 'Update check frequency',
    }

    const MIN_PAUSE_MS = HOUR
    const MAX_PAUSE_MS = 366 * DAY
    const MAX_PAUSE_DAYS = 365
    const MAX_PAUSE_HOURS = 24
    const PAUSED_BUTTON_SIZE = 44
    const PAUSED_BUTTON_MARGIN = 12
    const PAUSED_POSITION_KEY = 'dsh-updater.paused-button-position.v1'
    const PAUSED_AVATAR_URL = '/dsh-updater/maid.png'

    const CSS = `
      .dsu-layer{position:fixed;inset-block-start:var(--dsh-frame-overlay-top,16px);inset-inline:0;display:flex;justify-content:center;box-sizing:border-box;padding:0 16px;pointer-events:none;z-index:900}
      .dsu-card{pointer-events:auto;box-sizing:border-box;width:min(560px,100%);max-height:calc(100vh - 32px);overflow:auto;padding:16px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);box-shadow:var(--dsw-elevation-panel);font-size:13px;line-height:20px;animation:dsu-in .16s ease-out}
      .dsu-card *{box-sizing:border-box}
      @keyframes dsu-in{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
      @media (prefers-reduced-motion:reduce){.dsu-card{animation:none}.dsu-spinner{animation:none}}
      .dsu-modes{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 12px}
      .dsu-mode{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 9px;border:.5px solid var(--dsw-alias-border-l2);border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:18px;white-space:nowrap;cursor:pointer}
      .dsu-mode:hover{background:var(--dsw-alias-interactive-bg-hover)}
      .dsu-mode[aria-pressed=true]{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary)}
      .dsu-mode:focus-visible,.dsu-btn:focus-visible,.dsu-pause-input:focus-visible,.dsu-iconBtn:focus-visible,.dsu-pausedCircle:focus-visible,.dsu-menu-item:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:2px}
      .dsu-dot{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-border-l2);flex:none}
      .dsu-mode[aria-pressed=true] .dsu-dot{background:var(--dsw-alias-brand-primary)}
      .dsu-cardHead{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:12px}
      .dsu-cardHead .dsu-modes{flex:1;min-width:0;margin:0}
      .dsu-iconBtn{width:26px;height:26px;flex:none;display:grid;place-items:center;padding:0;border:none;border-radius:50%;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:20px;line-height:1;cursor:pointer}
      .dsu-iconBtn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
      .dsu-pausedCircle{position:fixed;z-index:901;width:44px;height:44px;overflow:hidden;display:grid;place-items:center;padding:0;border:.5px solid var(--dsw-alias-border-l2);border-radius:50%;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-brand-primary);box-shadow:var(--dsw-elevation-panel);cursor:grab;touch-action:none;user-select:none}
      .dsu-pausedCircleDefault{inset-block-start:calc(var(--dsh-frame-overlay-top,16px) + 8px);inset-inline-end:max(12px,calc(50vw - 280px));left:auto;top:auto}
      .dsu-pausedCircle:active{cursor:grabbing}
      .dsu-pausedCircle:hover,.dsu-pausedCircle[aria-expanded=true]{border-color:var(--dsw-alias-brand-primary)}
      .dsu-pausedFace{position:absolute;inset:0;display:grid;place-items:center;overflow:hidden;border-radius:50%;transform-origin:center}
      .dsu-pausedAvatar{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:50%;pointer-events:none;user-select:none}
      .dsu-pausedPopover{position:fixed;z-index:900;pointer-events:auto;box-sizing:border-box;width:340px;max-width:calc(100vw - 24px);max-height:calc(100vh - 24px);overflow-y:auto;padding:14px;border:.5px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);box-shadow:var(--dsw-elevation-panel);font-size:13px;line-height:20px;animation:dsu-in .16s ease-out}
      .dsu-pausedPopoverDefault{left:auto;right:max(12px,calc(50vw - 280px));top:calc(var(--dsh-frame-overlay-top,16px) + 60px);bottom:auto}
      .dsu-popoverHead{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:10px}
      .dsu-popoverCopy{flex:1;min-width:0}
      .dsu-menu{margin-top:10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-1);overflow:hidden}
      .dsu-menu-item{display:flex;align-items:center;width:100%;height:36px;padding:0 12px;border:none;border-bottom:.5px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;text-align:left;white-space:nowrap;cursor:pointer}
      .dsu-menu-item:last-child{border-bottom:none}
      .dsu-menu-item:hover{background:var(--dsw-alias-interactive-bg-hover)}
      .dsu-titleRow{display:flex;align-items:flex-start;gap:10px;min-width:0}
      .dsu-mark{width:30px;height:30px;flex:none;display:grid;place-items:center;border-radius:50%;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-brand-primary)}
      .dsu-mark-success{color:var(--dsw-alias-state-success-primary)}
      .dsu-mark-error{color:var(--dsw-alias-state-error-primary)}
      .dsu-title{margin:0;font-size:15px;line-height:22px;font-weight:500;color:var(--dsw-alias-label-primary)}
      .dsu-subtitle{margin:2px 0 0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}
      .dsu-versions{display:grid;grid-template-columns:max-content minmax(0,1fr) 20px max-content minmax(0,1fr);align-items:center;gap:6px 8px;margin-top:14px;padding:10px 12px;border-radius:10px;background:var(--dsw-alias-bg-layer-1);font-size:12px}
      .dsu-version-label{color:var(--dsw-alias-label-secondary);white-space:nowrap}
      .dsu-version{min-width:0;margin:0;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
      .dsu-version-next{color:var(--dsw-alias-label-primary);font-weight:500}
      .dsu-version-arrow{text-align:center;color:var(--dsw-alias-label-tertiary);font-size:14px;line-height:18px}
      .dsu-actions{display:flex;justify-content:flex-end;align-items:center;gap:8px;margin-top:14px}
      .dsu-btn{display:inline-flex;align-items:center;justify-content:center;height:32px;padding:0 14px;border:none;border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;white-space:nowrap;cursor:pointer}
      .dsu-btn:disabled{opacity:.5;cursor:not-allowed}
      .dsu-btn-outline{border:.5px solid var(--dsw-alias-border-l3)}
      .dsu-btn-outline:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
      .dsu-btn-primary{background:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary));color:var(--dsw-alias-label-primary-foreground,#fff)}
      .dsu-btn-primary:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover,var(--dsw-alias-brand-primary))}
      .dsu-snooze{margin-top:14px;padding-top:12px;border-top:.5px solid var(--dsw-alias-border-l1)}
      .dsu-snooze-title{margin-bottom:4px;font-size:13px;line-height:20px;font-weight:500;color:var(--dsw-alias-label-primary)}
      .dsu-snooze-hint{margin:4px 0 0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
      .dsu-pause-fields{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:8px}
      .dsu-pause-field{display:inline-flex;align-items:center;gap:6px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
      .dsu-pause-input{box-sizing:border-box;width:64px;height:30px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;text-align:center}
      .dsu-pause-input[aria-invalid=true]{border-color:var(--dsw-alias-state-error-primary)}
      .dsu-pause-plus{color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:18px}
      .dsu-pause-total{margin-top:7px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
      .dsu-pause-error{margin-top:6px;color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:18px}
      .dsu-pause-actions{display:flex;justify-content:flex-end;align-items:center;gap:8px;margin-top:10px}
      .dsu-install-wait{margin:6px 0 0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
      .dsu-spinner{width:22px;height:22px;flex:none;border:2px solid var(--dsw-alias-border-l2);border-top-color:var(--dsw-alias-brand-primary);border-radius:50%;animation:dsu-spin .8s linear infinite}
      @keyframes dsu-spin{to{transform:rotate(360deg)}}
      .dsu-error{display:flex;flex-direction:column;gap:8px;margin-top:12px}
      .dsu-error-message{margin:0;padding:8px 10px;border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-state-error-primary);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;line-height:18px;white-space:pre-wrap;overflow-wrap:anywhere;max-height:120px;overflow:auto}
      .dsu-command{display:block;padding:8px 10px;border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;line-height:18px;overflow-wrap:anywhere;user-select:all}
      .dsu-details summary{cursor:pointer;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
      .dsu-details pre{margin:6px 0 0;padding:8px 10px;border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;line-height:16px;white-space:pre-wrap;overflow-wrap:anywhere;max-height:160px;overflow:auto}
      @media (max-width:430px){
        .dsu-card{padding:14px}
        .dsu-versions{grid-template-columns:max-content minmax(0,1fr)}
        .dsu-version-arrow{display:none}
        .dsu-pause-field{flex:1 1 120px}
        .dsu-pause-input{flex:1;width:auto;min-width:52px}
      }
    `

    function messageOf(error) {
      return error instanceof Error ? error.message : String(error)
    }

    function readStoredSettings() {
      try {
        return window.localStorage.getItem(STORAGE_KEY)
      } catch {
        return null
      }
    }

    function loadSettings() {
      const fallback = {
        settingsVersion: 3,
        mode: 'launch',
        snoozeUntil: 0,
        snoozeDurationMs: 0,
        snoozeLaunchId: '',
        resumeCheckOnNextLaunch: false,
        resumeBlockedLaunchId: '',
        ignoredLaunchId: '',
        lastLaunchId: '',
        lastDailyDate: '',
        lastCheckedAt: 0,
        acknowledgedRestart: '',
      }
      try {
        const raw = readStoredSettings()
        if (!raw) return fallback
        const parsed = JSON.parse(raw)
        const currentVersion = parsed && parsed.settingsVersion === 3
        const hasDuration = Boolean(parsed
          && Number.isFinite(parsed.snoozeDurationMs)
          && parsed.snoozeDurationMs > 0)
        const hasPause = Boolean(parsed
          && Number.isFinite(parsed.snoozeUntil)
          && parsed.snoozeUntil > 0)
        let snoozeUntil = hasPause ? parsed.snoozeUntil : 0
        let snoozeDurationMs = hasDuration ? parsed.snoozeDurationMs : 0
        let snoozeLaunchId = parsed && typeof parsed.snoozeLaunchId === 'string' ? parsed.snoozeLaunchId : ''
        let resumeCheckOnNextLaunch = Boolean(parsed && parsed.resumeCheckOnNextLaunch === true)
        let resumeBlockedLaunchId = parsed && typeof parsed.resumeBlockedLaunchId === 'string' ? parsed.resumeBlockedLaunchId : ''
        let ignoredLaunchId = parsed && typeof parsed.ignoredLaunchId === 'string' ? parsed.ignoredLaunchId : ''
        let lastLaunchId = parsed && typeof parsed.lastLaunchId === 'string' ? parsed.lastLaunchId : ''
        let lastDailyDate = parsed && typeof parsed.lastDailyDate === 'string' ? parsed.lastDailyDate : ''
        let lastCheckedAt = parsed && Number.isFinite(parsed.lastCheckedAt) ? parsed.lastCheckedAt : 0
        if (!currentVersion && !hasDuration) {
          // A settings document from before the custom pause panel: clear the
          // old pause and the launch/day marks so the first load after the
          // upgrade performs one visible check.
          snoozeUntil = 0
          snoozeDurationMs = 0
          snoozeLaunchId = ''
          resumeCheckOnNextLaunch = false
          resumeBlockedLaunchId = ''
          ignoredLaunchId = ''
          lastLaunchId = ''
          lastDailyDate = ''
          lastCheckedAt = 0
        }
        // A pause without duration metadata cannot show its recorded length;
        // it is a legacy preset pause and is treated as stale.
        if (hasPause && !hasDuration) {
          snoozeUntil = 0
          snoozeDurationMs = 0
          snoozeLaunchId = ''
          resumeCheckOnNextLaunch = false
          resumeBlockedLaunchId = ''
        }
        return {
          settingsVersion: 3,
          mode: parsed && parsed.mode === 'daily' ? 'daily' : 'launch',
          snoozeUntil,
          snoozeDurationMs,
          snoozeLaunchId,
          resumeCheckOnNextLaunch,
          resumeBlockedLaunchId,
          ignoredLaunchId,
          lastLaunchId,
          lastDailyDate,
          lastCheckedAt,
          acknowledgedRestart: parsed && typeof parsed.acknowledgedRestart === 'string' ? parsed.acknowledgedRestart : '',
        }
      } catch {
        return fallback
      }
    }

    function saveSettings(settings) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
      } catch {
        // A blocked localStorage must not break update checking.
      }
    }

    function dayKey(date = new Date()) {
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    }

    function nextMidnight() {
      const now = new Date()
      return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2).getTime()
    }

    function bootVersion() {
      try {
        const version = window.__DSH_BOOT__ && window.__DSH_BOOT__.release && window.__DSH_BOOT__.release.version
        return typeof version === 'string' && version ? version : null
      } catch {
        return null
      }
    }

    function viewportSize() {
      return {
        width: Number.isFinite(window.innerWidth) && window.innerWidth > 0 ? window.innerWidth : 1280,
        height: Number.isFinite(window.innerHeight) && window.innerHeight > 0 ? window.innerHeight : 800,
      }
    }

    function clampPausedButtonPosition(position) {
      const { width, height } = viewportSize()
      const maxX = Math.max(PAUSED_BUTTON_MARGIN, width - PAUSED_BUTTON_SIZE - PAUSED_BUTTON_MARGIN)
      const maxY = Math.max(PAUSED_BUTTON_MARGIN, height - PAUSED_BUTTON_SIZE - PAUSED_BUTTON_MARGIN)
      return {
        x: Math.min(Math.max(PAUSED_BUTTON_MARGIN, position.x), maxX),
        y: Math.min(Math.max(PAUSED_BUTTON_MARGIN, position.y), maxY),
      }
    }

    function loadPausedButtonPosition() {
      try {
        const raw = window.localStorage.getItem(PAUSED_POSITION_KEY)
        if (!raw) return null
        const parsed = JSON.parse(raw)
        if (!parsed || !Number.isFinite(parsed.x) || !Number.isFinite(parsed.y)) return null
        return clampPausedButtonPosition(parsed)
      } catch {
        return null
      }
    }

    function savePausedButtonPosition(position) {
      try {
        window.localStorage.setItem(PAUSED_POSITION_KEY, JSON.stringify({
          x: Math.round(position.x),
          y: Math.round(position.y),
        }))
      } catch {
        // A blocked localStorage must not break dragging.
      }
    }

    function createController() {
      let settings = loadSettings()
      let state = {
        phase: 'idle',
        mode: settings.mode,
        snoozeUntil: settings.snoozeUntil,
        snoozeDurationMs: settings.snoozeDurationMs,
        currentVersion: null,
        installedVersion: null,
        latestVersion: null,
        updateAvailable: false,
        restartRequired: false,
        checkedAt: null,
        error: null,
        installLog: '',
        manualCommand: MANUAL_COMMAND,
      }
      const listeners = new Set()
      const activeRequests = new Set()
      let info = null
      let infoPromise = null
      let checkPromise = null
      let token = ''
      let launchId = ''
      let timer = null
      let started = false
      let disposed = false

      function publish(patch) {
        if (disposed) return
        state = Object.freeze({ ...state, ...patch })
        for (const listener of [...listeners]) {
          try {
            listener()
          } catch {
            // A render listener must not break the controller.
          }
        }
      }

      function subscribe(listener) {
        listeners.add(listener)
        return () => listeners.delete(listener)
      }

      function clearTimer() {
        if (timer !== null) {
          clearTimeout(timer)
          timer = null
        }
      }

      function armAt(timestamp) {
        clearTimer()
        if (disposed) return
        const delay = Math.max(250, Math.min(timestamp - Date.now(), DAY))
        timer = setTimeout(() => {
          timer = null
          void evaluate(false)
        }, delay)
      }

      function scheduleRetry(delayMs = 30 * 60 * 1000) {
        armAt(Date.now() + delayMs)
      }

      function expireSnooze(sameLaunch) {
        settings.snoozeUntil = 0
        settings.snoozeDurationMs = 0
        settings.snoozeLaunchId = ''
        settings.resumeCheckOnNextLaunch = true
        settings.resumeBlockedLaunchId = sameLaunch ? launchId : ''
        saveSettings(settings)
        publish({ snoozeUntil: 0, snoozeDurationMs: 0 })
        clearTimer()
      }

      function blockingPhase() {
        return state.phase === 'installing' || state.phase === 'restart'
      }

      function policyDue() {
        if (!launchId) return false
        if (settings.mode === 'daily') return settings.lastDailyDate !== dayKey()
        return settings.lastLaunchId !== launchId
      }

      function schedule() {
        clearTimer()
        if (disposed || blockingPhase() || state.phase === 'update' || state.phase === 'error') return
        if (settings.snoozeUntil > 0) {
          armAt(settings.snoozeUntil > Date.now() ? settings.snoozeUntil : Date.now() + 500)
          return
        }
        if (settings.ignoredLaunchId && settings.ignoredLaunchId === launchId) return
        // A snooze that ended during this launch is intentionally parked until
        // the next DSH launch; do not arm another check here.
        if (
          settings.resumeCheckOnNextLaunch
          && settings.resumeBlockedLaunchId
          && settings.resumeBlockedLaunchId === launchId
        ) return
        if (settings.mode === 'daily') {
          if (settings.lastDailyDate !== dayKey()) armAt(Date.now() + 60 * 1000)
          else armAt(nextMidnight())
          return
        }
        if (settings.lastLaunchId !== launchId) armAt(Date.now() + 60 * 1000)
      }

      async function requestJson(url, options = {}, timeoutMs = 30000) {
        const controller = new AbortController()
        activeRequests.add(controller)
        const timeout = setTimeout(() => controller.abort(), timeoutMs)
        try {
          const response = await fetch(url, {
            cache: 'no-store',
            credentials: 'same-origin',
            ...options,
            signal: controller.signal,
            headers: {
              Accept: 'application/json',
              ...(options.headers || {}),
            },
          })
          const text = await response.text()
          let data = null
          if (text) {
            try {
              data = JSON.parse(text)
            } catch {
              if (response.ok) throw new Error('服务器返回了无法解析的响应')
            }
          }
          if (!response.ok) {
            throw new Error((data && data.error) || `HTTP ${response.status}`)
          }
          if (!data) throw new Error('服务器返回了空响应')
          return data
        } finally {
          clearTimeout(timeout)
          activeRequests.delete(controller)
        }
      }

      async function loadInfo(force = false) {
        if (!force && info) return info
        if (infoPromise) return infoPromise
        infoPromise = (async () => {
          const data = await requestJson('/dsh-updater/info', {}, 15000)
          if (!data || data.ok !== true) throw new Error((data && data.error) || '无法读取 DSH 版本信息')
          info = data
          token = data.token || token
          launchId = data.launchId || launchId
          if (data.manualCommand) state = { ...state, manualCommand: data.manualCommand }
          return data
        })()
        try {
          return await infoPromise
        } finally {
          infoPromise = null
        }
      }

      function applyBase(data) {
        const currentVersion = data.currentVersion || bootVersion()
        const installedVersion = data.installedVersion || currentVersion
        publish({
          currentVersion,
          installedVersion,
          manualCommand: data.manualCommand || state.manualCommand,
        })
      }

      function applyStatus(data) {
        const currentVersion = data.currentVersion || state.currentVersion || bootVersion()
        const installedVersion = data.installedVersion || state.installedVersion || currentVersion
        const base = {
          currentVersion,
          installedVersion,
          latestVersion: data.latestVersion || null,
          updateAvailable: Boolean(data.updateAvailable),
          restartRequired: Boolean(data.restartRequired),
          checkedAt: data.checkedAt || null,
          error: null,
          manualCommand: data.manualCommand || state.manualCommand,
        }
        if (
          data.restartRequired
          && installedVersion
          && settings.acknowledgedRestart !== installedVersion
        ) {
          publish({ ...base, phase: 'restart' })
          clearTimer()
          return
        }
        if (data.updateAvailable && data.latestVersion) {
          publish({ ...base, phase: 'update' })
          clearTimer()
          return
        }
        publish({ ...base, phase: 'idle' })
        schedule()
      }

      async function check(force) {
        if (disposed || blockingPhase()) return
        if (checkPromise) return checkPromise
        if (state.phase === 'update' && !force) return
        const resumeAttempt = Boolean(
          settings.resumeCheckOnNextLaunch
          && settings.resumeBlockedLaunchId !== launchId,
        )
        publish({ phase: state.phase === 'update' ? 'update' : 'checking', error: null })
        const task = (async () => {
          try {
            const data = await requestJson(
              `/dsh-updater/status${force ? '?force=1' : ''}`,
              {},
              30000,
            )
            if (!data || data.ok !== true) {
              throw new Error((data && data.error) || '无法读取更新状态')
            }
            if (!data.latestVersion) {
              throw new Error(data.error || '未能获取最新版本')
            }
            if (data.launchId && !launchId) launchId = data.launchId
            if (!launchId) {
              const known = await loadInfo()
              launchId = known.launchId || launchId
            }
            settings.lastCheckedAt = Date.now()
            settings.resumeCheckOnNextLaunch = false
            settings.resumeBlockedLaunchId = ''
            settings.ignoredLaunchId = ''
            // An available update is not "handled" until the user picks an
            // action, so leave the launch/day mark unset and let a reload show
            // the same prompt again.
            if (!data.updateAvailable && !data.restartRequired) {
              settings.lastLaunchId = launchId || settings.lastLaunchId
              settings.lastDailyDate = dayKey()
            }
            saveSettings(settings)
            applyBase(data)
            applyStatus(data)
          } catch (error) {
            if (disposed) return
            console.warn('[dsh-updater] update check failed:', error)
            if (resumeAttempt) {
              // The startup check after a pause gets one attempt. If it fails,
              // park it until the next DSH launch instead of polling while the
              // current process keeps running.
              settings.resumeBlockedLaunchId = launchId
              saveSettings(settings)
            }
            publish({
              phase: state.phase === 'update' ? 'update' : 'idle',
              error: messageOf(error),
            })
            if (!resumeAttempt) scheduleRetry()
          }
        })()
        checkPromise = task.finally(() => {
          checkPromise = null
        })
        return checkPromise
      }

      async function evaluate(force = false) {
        if (disposed || blockingPhase() || state.phase === 'error') return
        // The running page already knows this launch id, so an expired pause
        // can be settled locally without even reading /info, let alone the
        // registry. It stays parked until the next DSH launch.
        if (
          launchId
          && settings.snoozeUntil > 0
          && settings.snoozeUntil <= Date.now()
        ) {
          const sameLaunch = settings.snoozeLaunchId === launchId
          expireSnooze(sameLaunch)
          if (sameLaunch) return
          force = true
        }
        let known
        try {
          known = await loadInfo()
        } catch (error) {
          if (disposed) return
          console.warn('[dsh-updater] could not read launch info:', error)
          // The Host half can become ready a moment after the Client bundle
          // loads during an HMR install, so retry cheaply before giving up.
          scheduleRetry(60 * 1000)
          return
        }
        if (disposed) return
        applyBase(known)
        if (
          known.restartRequired
          && known.installedVersion
          && settings.acknowledgedRestart !== known.installedVersion
        ) {
          publish({
            phase: 'restart',
            currentVersion: known.currentVersion || bootVersion(),
            installedVersion: known.installedVersion,
            restartRequired: true,
            error: null,
          })
          clearTimer()
          return
        }
        const now = Date.now()
        if (settings.snoozeUntil > 0) {
          if (settings.snoozeUntil > now) {
            if (state.phase === 'update') publish({ phase: 'idle', snoozeUntil: settings.snoozeUntil })
            schedule()
            return
          }
          const sameLaunch = Boolean(launchId && settings.snoozeLaunchId === launchId)
          expireSnooze(sameLaunch)
          if (sameLaunch) return
          force = true
        }
        if (settings.ignoredLaunchId && settings.ignoredLaunchId === launchId) {
          publish({ phase: 'idle', error: null })
          clearTimer()
          return
        }
        if (settings.resumeCheckOnNextLaunch) {
          if (settings.resumeBlockedLaunchId && settings.resumeBlockedLaunchId === launchId) {
            clearTimer()
            return
          }
          force = true
        }
        if (state.phase === 'update' && !force) {
          clearTimer()
          return
        }
        if (force || policyDue()) {
          await check(force)
          return
        }
        schedule()
      }

      async function install() {
        if (disposed || state.phase === 'installing') return
        if (!token) {
          publish({
            phase: 'error',
            error: '更新通道尚未就绪，请刷新页面后重试。',
            manualCommand: MANUAL_COMMAND,
          })
          return
        }
        publish({ phase: 'installing', error: null, installLog: '' })
        clearTimer()
        try {
          const data = await requestJson('/dsh-updater/update', {
            method: 'POST',
            headers: { 'X-DSH-Updater-Token': token },
          }, 22 * 60 * 1000)
          if (!data || data.ok !== true) {
            publish({
              phase: 'error',
              error: (data && data.error) || '更新失败',
              installLog: (data && data.log) || '',
              manualCommand: (data && data.manualCommand) || MANUAL_COMMAND,
            })
            return
          }
          const installedVersion = data.installedVersion || state.installedVersion
          settings.acknowledgedRestart = ''
          settings.lastLaunchId = launchId || settings.lastLaunchId
          settings.lastDailyDate = dayKey()
          saveSettings(settings)
          publish({
            phase: 'restart',
            currentVersion: data.currentVersion || state.currentVersion,
            installedVersion,
            latestVersion: installedVersion || state.latestVersion,
            restartRequired: true,
            updateAvailable: false,
            error: null,
            installLog: data.log || '',
          })
          clearTimer()
        } catch (error) {
          if (disposed) return
          publish({
            phase: 'error',
            error: messageOf(error),
            manualCommand: state.manualCommand,
          })
        }
      }

      function snooze(durationMs) {
        if (disposed || blockingPhase()) return
        const totalHours = durationMs / HOUR
        if (
          !Number.isFinite(totalHours)
          || !Number.isInteger(totalHours)
          || durationMs < MIN_PAUSE_MS
          || durationMs > MAX_PAUSE_MS
        ) return
        const until = Date.now() + durationMs
        settings.snoozeUntil = until
        settings.snoozeDurationMs = durationMs
        settings.snoozeLaunchId = launchId
        settings.resumeCheckOnNextLaunch = false
        settings.resumeBlockedLaunchId = ''
        settings.ignoredLaunchId = ''
        saveSettings(settings)
        publish({
          phase: 'idle',
          snoozeUntil: until,
          snoozeDurationMs: durationMs,
          error: null,
        })
        schedule()
      }

      function resumeChecks() {
        if (disposed || blockingPhase()) return
        clearTimer()
        settings.snoozeUntil = 0
        settings.snoozeDurationMs = 0
        settings.snoozeLaunchId = ''
        settings.resumeCheckOnNextLaunch = false
        settings.resumeBlockedLaunchId = ''
        settings.ignoredLaunchId = ''
        saveSettings(settings)
        publish({
          phase: 'idle',
          snoozeUntil: 0,
          snoozeDurationMs: 0,
          error: null,
        })
        void check(true)
      }

      function ignoreCurrentLaunch() {
        if (disposed || blockingPhase()) return
        clearTimer()
        settings.ignoredLaunchId = launchId
        settings.snoozeUntil = 0
        settings.snoozeDurationMs = 0
        settings.snoozeLaunchId = ''
        settings.lastLaunchId = ''
        settings.lastDailyDate = ''
        settings.lastCheckedAt = 0
        settings.resumeCheckOnNextLaunch = false
        settings.resumeBlockedLaunchId = ''
        saveSettings(settings)
        publish({
          phase: 'idle',
          snoozeUntil: 0,
          snoozeDurationMs: 0,
          error: null,
        })
      }

      function setMode(mode) {
        if (disposed || (mode !== 'launch' && mode !== 'daily')) return
        if (settings.mode === mode) return
        settings.mode = mode
        saveSettings(settings)
        publish({ mode })
        void evaluate(false)
      }

      function dismissRestart() {
        if (disposed) return
        settings.acknowledgedRestart = state.installedVersion || state.latestVersion || 'unknown'
        saveSettings(settings)
        publish({ phase: 'idle' })
        schedule()
      }

      function reconnect() {
        if (disposed) return
        // A new Host connection may be a new DSH launch (new launchId) and a
        // new update token. Re-read the cheap info endpoint, then let the
        // normal policy decide whether this launch needs a registry check.
        info = null
        if (state.phase === 'idle') void evaluate(false)
      }

      function onVisibilityChange() {
        if (document.visibilityState === 'visible') void evaluate(false)
      }

      function onStorage(event) {
        if (event.key !== STORAGE_KEY) return
        settings = loadSettings()
        publish({
          mode: settings.mode,
          snoozeUntil: settings.snoozeUntil,
          snoozeDurationMs: settings.snoozeDurationMs,
        })
        if (settings.snoozeUntil > Date.now() && state.phase === 'update') {
          publish({ phase: 'idle' })
        }
        void evaluate(false)
      }

      function start() {
        if (started) return () => {}
        started = true
        document.addEventListener('visibilitychange', onVisibilityChange)
        window.addEventListener('storage', onStorage)
        void evaluate(false)
        return dispose
      }

      function dispose() {
        disposed = true
        clearTimer()
        document.removeEventListener('visibilitychange', onVisibilityChange)
        window.removeEventListener('storage', onStorage)
        for (const controller of activeRequests) {
          try {
            controller.abort()
          } catch {
            // Ignore teardown races.
          }
        }
        activeRequests.clear()
        listeners.clear()
      }

      return {
        getSnapshot: () => state,
        subscribe,
        start,
        setMode,
        snooze,
        resumeChecks,
        ignoreCurrentLaunch,
        install,
        dismissRestart,
        reconnect,
      }
    }

    function iconDown() {
      return h('svg', {
        viewBox: '0 0 24 24',
        width: 17,
        height: 17,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
      },
        h('path', { d: 'M12 3v12' }),
        h('path', { d: 'm6 11 6 6 6-6' }),
        h('path', { d: 'M5 21h14' }),
      )
    }

    function iconCheck() {
      return h('svg', {
        viewBox: '0 0 24 24',
        width: 17,
        height: 17,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
      }, h('path', { d: 'm5 12 4 4L19 6' }))
    }

    function iconFish() {
      return h('svg', {
        viewBox: '0 0 32 32',
        width: 24,
        height: 24,
        'aria-hidden': 'true',
      },
        h('path', {
          d: 'M2.5 16.5C5 8.5 15 6.5 22 11c2.5 1.6 4.2 3.3 5 5-.8 1.7-2.5 3.4-5 5-7 4.5-17 2.5-19.5-5.5Z',
          fill: 'currentColor',
        }),
        h('path', { d: 'M25.5 16 31 9.5 29.8 16 31 22.5Z', fill: 'currentColor' }),
        h('path', {
          d: 'M13 8.5C15 5.5 18.5 5.8 20.5 8.8 18 8 15.5 8 13 8.5Z',
          fill: 'currentColor',
        }),
        h('path', {
          d: 'M17.5 20.5c1.5 1.8 3.5 2.5 6 2.2-1.5-1.2-3.5-2-6-2.2Z',
          fill: 'currentColor',
          opacity: '.8',
        }),
        h('circle', { cx: 8.5, cy: 14.5, r: 1.6, fill: 'var(--dsw-alias-bg-layer-2)' }),
      )
    }

    function PausePanel({ t, onCancel, onConfirm }) {
      const [days, setDays] = React.useState('1')
      const [hours, setHours] = React.useState('0')
      const [error, setError] = React.useState('')
      const parsedDays = Number(days)
      const parsedHours = Number(hours)
      const valid = Number.isInteger(parsedDays)
        && parsedDays >= 0
        && parsedDays <= MAX_PAUSE_DAYS
        && Number.isInteger(parsedHours)
        && parsedHours >= 0
        && parsedHours <= MAX_PAUSE_HOURS
        && parsedDays * 24 + parsedHours >= 1

      function changeDays(event) {
        setDays(event.target.value)
        setError('')
      }

      function changeHours(event) {
        setHours(event.target.value)
        setError('')
      }

      function submit(event) {
        event.preventDefault()
        if (!valid) {
          setError(t('snooze.error'))
          return
        }
        onConfirm((parsedDays * 24 + parsedHours) * HOUR)
      }

      return h('form', { className: 'dsu-snooze', noValidate: true, onSubmit: submit },
        h('div', { className: 'dsu-snooze-title' }, t('snooze.dialogTitle')),
        h('p', { className: 'dsu-snooze-hint' }, t('snooze.subtitle')),
        h('div', { className: 'dsu-pause-fields' },
          h('label', { className: 'dsu-pause-field' },
            h('input', {
              className: 'dsu-pause-input',
              type: 'number',
              min: 0,
              max: MAX_PAUSE_DAYS,
              step: 1,
              inputMode: 'numeric',
              value: days,
              autoFocus: true,
              'aria-label': t('snooze.daysLabel'),
              'aria-invalid': error ? 'true' : undefined,
              onChange: changeDays,
            }),
            h('span', null, t('snooze.days')),
          ),
          h('span', { className: 'dsu-pause-plus', 'aria-hidden': 'true' }, '+'),
          h('label', { className: 'dsu-pause-field' },
            h('input', {
              className: 'dsu-pause-input',
              type: 'number',
              min: 0,
              max: MAX_PAUSE_HOURS,
              step: 1,
              inputMode: 'numeric',
              value: hours,
              'aria-label': t('snooze.hoursLabel'),
              'aria-invalid': error ? 'true' : undefined,
              onChange: changeHours,
            }),
            h('span', null, t('snooze.hours')),
          ),
        ),
        h('p', { className: 'dsu-snooze-hint' }, t('snooze.range')),
        valid
          ? h('div', { className: 'dsu-pause-total' }, t('snooze.total', {
              days: parsedDays,
              hours: parsedHours,
            }))
          : null,
        error ? h('div', { className: 'dsu-pause-error', role: 'alert' }, error) : null,
        h('div', { className: 'dsu-pause-actions' },
          onCancel
            ? h('button', {
                type: 'button',
                className: 'dsu-btn dsu-btn-outline',
                onClick: onCancel,
              }, t('action.cancel'))
            : null,
          h('button', {
            type: 'submit',
            className: 'dsu-btn dsu-btn-primary',
          }, t('snooze.confirm')),
        ),
      )
    }

    function formatPauseTime(timestamp) {
      try {
        return new Date(timestamp).toLocaleString(undefined, {
          dateStyle: 'medium',
          timeStyle: 'short',
        })
      } catch {
        return new Date(timestamp).toLocaleString()
      }
    }

    function pauseDurationParts(durationMs) {
      const totalHours = Math.max(0, Math.round(durationMs / HOUR))
      return {
        days: Math.floor(totalHours / 24),
        hours: totalHours % 24,
      }
    }

    function UpdaterView({ controller, locale }) {
      const [snapshot, setSnapshot] = React.useState(controller.getSnapshot())
      const [pauseOpen, setPauseOpen] = React.useState(false)
      const [pausedOpen, setPausedOpen] = React.useState(false)
      const [pauseEditing, setPauseEditing] = React.useState(false)
      const [storedPosition, setStoredPosition] = React.useState(() => loadPausedButtonPosition())
      const [dragHandle] = React.useState(() => ({ current: null }))
      const [avatarFailed, setAvatarFailed] = React.useState(false)
      const [, bumpLocale] = React.useState(0)

      const releaseDrag = () => {
        const drag = dragHandle.current
        if (!drag) return
        dragHandle.current = null
        if (typeof drag.cleanup === 'function') drag.cleanup()
      }

      React.useEffect(() => {
        const sync = () => setSnapshot(controller.getSnapshot())
        sync()
        return controller.subscribe(sync)
      }, [controller])

      React.useEffect(() => locale.subscribe(() => {
        bumpLocale((value) => value + 1)
      }), [locale])

      React.useEffect(() => {
        if (snapshot.phase !== 'update' && snapshot.phase !== 'error') {
          setPauseOpen(false)
        }
      }, [snapshot.phase])

      React.useEffect(() => {
        const paused = snapshot.phase === 'idle' && snapshot.snoozeUntil > Date.now()
        if (!paused) {
          setPausedOpen(false)
          setPauseEditing(false)
        }
      }, [snapshot.phase, snapshot.snoozeUntil])

      React.useEffect(() => {
        const onResize = () => {
          setStoredPosition((current) => {
            if (!current) return current
            const next = clampPausedButtonPosition(current)
            return next.x === current.x && next.y === current.y ? current : next
          })
        }
        window.addEventListener('resize', onResize)
        return () => window.removeEventListener('resize', onResize)
      }, [])

      const t = locale.bind(NS)
      const phase = snapshot.phase
      const paused = phase === 'idle' && snapshot.snoozeUntil > Date.now()
      const position = storedPosition ? clampPausedButtonPosition(storedPosition) : null
      const togglePausedPopover = () => {
        if (pausedOpen) {
          setPauseEditing(false)
          setPausedOpen(false)
        } else {
          setPausedOpen(true)
        }
      }

      React.useEffect(() => {
        if (!paused) releaseDrag()
        return () => releaseDrag()
      }, [paused])
      const ignoreButton = h('button', {
        type: 'button',
        className: 'dsu-iconBtn',
        title: t('ignore.title'),
        'aria-label': t('ignore.title'),
        onClick: () => {
          setPauseOpen(false)
          controller.ignoreCurrentLaunch()
        },
      }, '×')

      const modeRow = h('div', {
        className: 'dsu-modes',
        role: 'group',
        'aria-label': t('aria.mode'),
      },
        h('button', {
          type: 'button',
          className: 'dsu-mode',
          'aria-pressed': snapshot.mode === 'launch',
          onClick: () => controller.setMode('launch'),
        },
          h('span', { className: 'dsu-dot', 'aria-hidden': 'true' }),
          h('span', null, t('mode.launch')),
        ),
        h('button', {
          type: 'button',
          className: 'dsu-mode',
          'aria-pressed': snapshot.mode === 'daily',
          onClick: () => controller.setMode('daily'),
        },
          h('span', { className: 'dsu-dot', 'aria-hidden': 'true' }),
          h('span', null, t('mode.daily')),
        ),
      )

      if (paused) {
        const parts = pauseDurationParts(snapshot.snoozeDurationMs)
        const viewport = viewportSize()
        const buttonOnLeft = Boolean(
          position
          && position.x + PAUSED_BUTTON_SIZE / 2 < viewport.width / 2,
        )
        let popoverStyle = null
        if (position) {
          if (buttonOnLeft) {
            const sideLeft = position.x + PAUSED_BUTTON_SIZE + 8
            const availableWidth = viewport.width - sideLeft - 12
            const popoverWidth = Math.min(340, Math.max(160, availableWidth))
            const popoverTop = Math.min(
              Math.max(12, position.y),
              Math.max(12, viewport.height - 220),
            )
            popoverStyle = {
              left: `${Math.min(sideLeft, viewport.width - popoverWidth - 12)}px`,
              top: `${popoverTop}px`,
              width: `${popoverWidth}px`,
              maxHeight: `${Math.max(160, viewport.height - popoverTop - 12)}px`,
            }
          } else {
            const popoverWidth = Math.min(340, Math.max(0, viewport.width - 24))
            const maxPopoverLeft = Math.max(12, viewport.width - popoverWidth - 12)
            const popoverLeft = Math.min(
              Math.max(12, position.x + PAUSED_BUTTON_SIZE - popoverWidth),
              maxPopoverLeft,
            )
            const spaceBelow = viewport.height - (position.y + PAUSED_BUTTON_SIZE + 8) - 12
            const spaceAbove = position.y - 8 - 12
            const openAbove = spaceBelow < 220 && spaceAbove > spaceBelow
            popoverStyle = {
              left: `${popoverLeft}px`,
              width: `${popoverWidth}px`,
              maxHeight: `${Math.max(180, openAbove ? spaceAbove : spaceBelow)}px`,
              ...(openAbove
                ? { bottom: `${viewport.height - position.y + 8}px` }
                : { top: `${position.y + PAUSED_BUTTON_SIZE + 8}px` }),
            }
          }
        }

        const moveDrag = (event) => {
          const drag = dragHandle.current
          if (!drag || drag.pointerId !== event.pointerId) return
          const dx = event.clientX - drag.startX
          const dy = event.clientY - drag.startY
          if (!drag.moved && Math.hypot(dx, dy) < 3) return
          if (!drag.moved) {
            drag.moved = true
            setPausedOpen(false)
            setPauseEditing(false)
          }
          const next = clampPausedButtonPosition({
            x: drag.originX + dx,
            y: drag.originY + dy,
          })
          drag.currentX = next.x
          drag.currentY = next.y
          setStoredPosition(next)
          if (event.cancelable) event.preventDefault()
        }

        const finishDrag = (event, cancelled) => {
          const drag = dragHandle.current
          if (!drag || drag.pointerId !== event.pointerId) return
          dragHandle.current = null
          if (typeof drag.cleanup === 'function') drag.cleanup()
          try {
            drag.captureTarget.releasePointerCapture(event.pointerId)
          } catch {
            // Already released.
          }
          if (cancelled) return
          if (!drag.moved) {
            togglePausedPopover()
            return
          }
          const endX = Number.isFinite(event.clientX) ? event.clientX : drag.currentX
          const endY = Number.isFinite(event.clientY) ? event.clientY : drag.currentY
          const next = clampPausedButtonPosition({
            x: drag.originX + (endX - drag.startX),
            y: drag.originY + (endY - drag.startY),
          })
          setStoredPosition(next)
          savePausedButtonPosition(next)
          if (event.cancelable) event.preventDefault()
        }

        const handlePointerDown = (event) => {
          if (dragHandle.current) return
          if (event.pointerType === 'mouse' && event.button !== 0) return
          const target = event.currentTarget
          try {
            target.setPointerCapture(event.pointerId)
          } catch {
            // Window listeners below keep the drag working without pointer capture.
          }
          const rect = target.getBoundingClientRect()
          if (!position) setStoredPosition({ x: rect.left, y: rect.top })
          const drag = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            originX: rect.left,
            originY: rect.top,
            currentX: rect.left,
            currentY: rect.top,
            captureTarget: target,
            cleanup: null,
            moved: false,
          }
          const onMove = (moveEvent) => moveDrag(moveEvent)
          const onUp = (upEvent) => finishDrag(upEvent, false)
          const onCancel = (cancelEvent) => finishDrag(cancelEvent, true)
          drag.cleanup = () => {
            window.removeEventListener('pointermove', onMove, true)
            window.removeEventListener('pointerup', onUp, true)
            window.removeEventListener('pointercancel', onCancel, true)
          }
          dragHandle.current = drag
          window.addEventListener('pointermove', onMove, { capture: true, passive: false })
          window.addEventListener('pointerup', onUp, true)
          window.addEventListener('pointercancel', onCancel, true)
        }

        return h(React.Fragment, null,
          h('style', { key: 'style' }, CSS),
          h('button', {
            type: 'button',
            className: position ? 'dsu-pausedCircle' : 'dsu-pausedCircle dsu-pausedCircleDefault',
            style: position
              ? { left: `${position.x}px`, top: `${position.y}px` }
              : undefined,
            'aria-expanded': pausedOpen,
            'aria-label': t('paused.open'),
            title: t('paused.open'),
            onPointerDown: handlePointerDown,
            onClick: (event) => {
              if (event.detail === 0) togglePausedPopover()
            },
          },
            h('span', {
              className: 'dsu-pausedFace',
              style: buttonOnLeft ? { transform: 'scaleX(-1)' } : undefined,
            },
              avatarFailed ? iconFish() : null,
              h('img', {
                className: 'dsu-pausedAvatar',
                src: PAUSED_AVATAR_URL,
                alt: '',
                draggable: false,
                onLoad: () => setAvatarFailed(false),
                onError: (event) => {
                  event.currentTarget.style.display = 'none'
                  setAvatarFailed(true)
                },
              }),
            ),
          ),
          pausedOpen ? h('div', {
            className: position ? 'dsu-pausedPopover' : 'dsu-pausedPopover dsu-pausedPopoverDefault',
            style: popoverStyle || undefined,
            role: 'dialog',
            'aria-label': pauseEditing ? t('snooze.dialogTitle') : t('paused.title'),
          },
            pauseEditing
              ? h(PausePanel, {
                  t,
                  onCancel: () => setPauseEditing(false),
                  onConfirm: (durationMs) => {
                    setPausedOpen(false)
                    setPauseEditing(false)
                    controller.snooze(durationMs)
                  },
                })
              : h(React.Fragment, null,
                  h('div', { className: 'dsu-popoverHead' },
                    h('div', { className: 'dsu-popoverCopy' },
                      h('h2', { className: 'dsu-title' }, t('paused.title')),
                      h('p', { className: 'dsu-subtitle' }, t('paused.until', {
                        time: formatPauseTime(snapshot.snoozeUntil),
                      })),
                      h('p', { className: 'dsu-subtitle' }, t('paused.duration', {
                        days: parts.days,
                        hours: parts.hours,
                      })),
                    ),
                  ),
                  h('div', { className: 'dsu-menu', role: 'menu' },
                    h('button', {
                      type: 'button',
                      role: 'menuitem',
                      className: 'dsu-menu-item',
                      onClick: () => {
                        setPausedOpen(false)
                        controller.resumeChecks()
                      },
                    }, t('menu.now')),
                    h('button', {
                      type: 'button',
                      role: 'menuitem',
                      className: 'dsu-menu-item',
                      onClick: () => {
                        setPausedOpen(false)
                        controller.ignoreCurrentLaunch()
                      },
                    }, t('menu.nextLaunch')),
                    h('button', {
                      type: 'button',
                      role: 'menuitem',
                      className: 'dsu-menu-item',
                      onClick: () => setPauseEditing(true),
                    }, t('menu.custom')),
                  ),
                ),
          ) : null,
        )
      }

      if (phase === 'idle' || phase === 'checking') return null

      const pauseButton = h('button', {
        type: 'button',
        className: 'dsu-btn dsu-btn-outline',
        onClick: () => setPauseOpen(true),
      }, t('action.pause'))

      const pauseForm = h(PausePanel, {
        t,
        onCancel: () => setPauseOpen(false),
        onConfirm: (durationMs) => {
          setPauseOpen(false)
          controller.snooze(durationMs)
        },
      })

      let content
      if (phase === 'update') {
        content = h(React.Fragment, null,
          h('div', { className: 'dsu-cardHead' }, modeRow, ignoreButton),
          h('div', { className: 'dsu-titleRow' },
            h('span', { className: 'dsu-mark', 'aria-hidden': 'true' }, iconDown()),
            h('div', null,
              h('h2', { className: 'dsu-title' }, t('update.title')),
              h('p', { className: 'dsu-subtitle' }, t('update.subtitle')),
            ),
          ),
          h('div', { className: 'dsu-versions' },
            h('span', { className: 'dsu-version-label' }, t('version.current')),
            h('code', { className: 'dsu-version' }, snapshot.currentVersion || t('version.unknown')),
            h('span', { className: 'dsu-version-arrow', 'aria-hidden': 'true' }, '→'),
            h('span', { className: 'dsu-version-label' }, t('version.next')),
            h('code', { className: 'dsu-version dsu-version-next' }, snapshot.latestVersion || t('version.unknown')),
          ),
          pauseOpen ? pauseForm : h('div', { className: 'dsu-actions' },
            pauseButton,
            h('button', {
              type: 'button',
              className: 'dsu-btn dsu-btn-primary',
              onClick: () => { void controller.install() },
            }, t('action.update')),
          ),
        )
      } else if (phase === 'installing') {
        content = h(React.Fragment, null,
          h('div', { className: 'dsu-titleRow' },
            h('span', { className: 'dsu-spinner', 'aria-hidden': 'true' }),
            h('div', null,
              h('h2', { className: 'dsu-title' }, t('install.title')),
              h('p', { className: 'dsu-subtitle' }, t('install.subtitle', {
                version: snapshot.latestVersion || t('version.unknown'),
              })),
              h('p', { className: 'dsu-install-wait' }, t('install.wait')),
            ),
          ),
        )
      } else if (phase === 'restart') {
        const target = snapshot.installedVersion || snapshot.latestVersion
        const detail = target && snapshot.currentVersion && target !== snapshot.currentVersion
          ? t('restart.subtitle', { installed: target, current: snapshot.currentVersion })
          : t('restart.same')
        content = h(React.Fragment, null,
          h('div', { className: 'dsu-titleRow' },
            h('span', { className: 'dsu-mark dsu-mark-success', 'aria-hidden': 'true' }, iconCheck()),
            h('div', null,
              h('h2', { className: 'dsu-title' }, t('restart.title')),
              h('p', { className: 'dsu-subtitle' }, detail),
            ),
          ),
          h('div', { className: 'dsu-actions' },
            h('button', {
              type: 'button',
              className: 'dsu-btn dsu-btn-primary',
              onClick: () => controller.dismissRestart(),
            }, t('action.ok')),
          ),
        )
      } else {
        content = h(React.Fragment, null,
          h('div', { className: 'dsu-cardHead' }, modeRow, ignoreButton),
          h('div', { className: 'dsu-titleRow' },
            h('span', { className: 'dsu-mark dsu-mark-error', 'aria-hidden': 'true' }, '!'),
            h('div', null,
              h('h2', { className: 'dsu-title' }, t('error.title')),
              h('p', { className: 'dsu-subtitle' }, t('error.subtitle')),
            ),
          ),
          h('div', { className: 'dsu-error' },
            h('pre', { className: 'dsu-error-message' }, snapshot.error || t('version.unknown')),
            h('code', { className: 'dsu-command' }, snapshot.manualCommand || MANUAL_COMMAND),
            snapshot.installLog
              ? h('details', { className: 'dsu-details' },
                  h('summary', null, t('error.log')),
                  h('pre', null, snapshot.installLog),
                )
              : null,
          ),
          pauseOpen ? pauseForm : h('div', { className: 'dsu-actions' },
            pauseButton,
            h('button', {
              type: 'button',
              className: 'dsu-btn dsu-btn-primary',
              onClick: () => { void controller.install() },
            }, t('action.retry')),
          ),
        )
      }

      return h(React.Fragment, null,
        h('style', { key: 'style' }, CSS),
        h('div', { className: 'dsu-layer' },
          h('section', {
            className: 'dsu-card',
            'aria-label': t('aria.notification'),
            'aria-live': 'polite',
          }, content),
        ),
      )
    }

    function apply(ctx) {
      const controller = createController()
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-updater: dictionaries')
      ctx.effect(() => controller.start(), 'dsh-updater: lifecycle')
      ctx.effect(() => ctx.on('connection/reset', () => controller.reconnect()), 'dsh-updater: reconnect')
      ctx.slots.inject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay',
        id: 'dsh-updater',
        order: 60,
        locale: NS,
      }, (props) => h(UpdaterView, { ...props, controller, locale: ctx.locale })))
    }

    return {
      inject: ['slots', 'locale'],
      apply,
    }
  },
})
