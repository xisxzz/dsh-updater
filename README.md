<div align="center">
  <img src="assets/deepseek-maid.png" width="132" alt="DSH Updater mascot">
  <h1>DSH Updater</h1>
  <p>给 DeepSeek Harness Web 界面用的启动更新检测插件。</p>
  <p>
    <img alt="DSH Web" src="https://img.shields.io/badge/DSH-Web%20Plugin-4d6bfe">
    <img alt="License MIT" src="https://img.shields.io/badge/license-MIT-22c55e">
    <img alt="Platform Windows / macOS / Linux" src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-64748b">
  </p>
  <p><a href="README.en.md">English</a> · <a href="#安装">安装</a> · <a href="#工作原理">工作原理</a> · <a href="#故障排查">故障排查</a></p>
</div>

---

**DSH Updater** 会在打开 DSH Web 界面时检查 npm 上的 `@deepseek-ai/dsh` 是否有新版本。有更新时显示版本对照、立即更新、暂停检测和忽略本次检测，并把“暂停检测”做成一个可以拖动、会记住位置的大肥鱼头像按钮。

> 这是社区插件，不是 DeepSeek 官方产品。更新操作会执行全局 `npm install`，请确认它符合你的安装方式后再使用。

> 注意：插件完全由deepseek制作

## 功能

| 功能 | 说明 |
| --- | --- |
| 启动检测 | 读取当前运行的 DSH 版本，并查询 npm registry 的 `latest` 版本 |
| 版本对照 | 同时显示当前版本和更新版本 |
| 现在更新 | Host 执行 `npm install -g @deepseek-ai/dsh@latest`，完成后提示重启 |
| 检测频率 | 每次启动检测，或每次启动的当天只检测一次 |
| 自定义暂停 | 天数: 0 至 365 、小时: 0 至 24 ，两者相加；最短 1 小时，最长 365 天 24 小时 |
| 暂停按钮 | 暂停时显示可拖动的大肥鱼头像；支持自由摆放和位置记忆 |
| 暂停小窗 | 固定宽度圆角小窗，列出“现在立刻检测 / 下次启动检测 / 自定义暂停时长” |
| 忽略本次检测 | 更新卡右上角 `×` 忽略当前 DSH 启动，下次启动再检测 |
| 失败回退 | 自动更新失败时显示日志末尾和可手动执行的命令 |
| 重启提示 | 识别磁盘版本高于运行版本，提示重启 DSH |

## 界面与状态

```mermaid
stateDiagram-v2
    [*] --> Checking: 打开 DSH Web
    Checking --> UpToDate: 已是最新
    Checking --> UpdateAvailable: 发现新版本
    Checking --> CheckFailed: 网络/registry 失败

    UpdateAvailable --> Installing: 现在更新
    UpdateAvailable --> Paused: 暂停检测更新
    UpdateAvailable --> Ignored: × / 下次启动检测

    Paused --> Checking: 现在立刻检测
    Paused --> Paused: 自定义暂停时长
    Ignored --> Checking: 下次启动 DSH

    Installing --> RestartRequired: 安装完成
    RestartRequired --> [*]: 重启 DSH
```

更新卡左上角可以切换检测频率；右上角 `×` 忽略本次检测。暂停后头像按钮会代替更新卡出现，点击它打开暂停小窗。

- **按钮在右半屏**：小窗在按钮下方（靠近底部时自动翻到上方）。
- **按钮在左半屏**：头像水平镜像，小窗显示在按钮右侧。
- 拖到哪里就留在哪里，位置保存在当前浏览器 `localStorage`。

## 安装

### 从 GitHub 安装（推荐）

```powershell
dsh plugin --profile web add github:xisxzz/dsh-updater
```

安装后刷新一次 DSH Web 页面。

### 从本地目录安装

```powershell
dsh plugin --profile web add link:E:\DeepSeek\dsh-updater
```

包内的 `cordis.patch.yml` 会插入 Host 入口，`dsh.client` 会加载 Web 客户端入口。

### 卸载

在 DSH 的“设置 → 插件”中关闭或移除 `@local/dsh-updater`，或在终端使用插件管理命令移除对应 bundle。

## 使用

1. 打开 DSH Web 界面。
2. 如果有新版本，页面顶部会出现更新卡。
3. 选择：
   - **现在更新**：安装最新版，完成后重启 DSH；
   - **暂停检测更新**：展开自定义时长表单；
   - **右上角 `×`**：忽略本次检测。
4. 暂停后，大肥鱼头像按钮会出现在更新对话框右上角。拖动它可自定义位置；点击打开暂停小窗。

暂停小窗中的三个选项：

- **现在立刻检测**：结束暂停并立即检测；
- **下次启动检测**：忽略当前 DSH 启动，下次启动再检测；
- **自定义暂停时长**：在小窗内重新设置暂停时间。

## 检测频率与暂停语义

- **每次启动时**：每次打开 DSH Web 都会做一次启动检测。未处理的“可更新”结果不算已完成，刷新页面会再次提示。
- **每次启动的当天**：按浏览器本地日历日记录；当天没有待处理更新时，后续启动或刷新不重复检测。跨过午夜时会再次检测。
- **暂停检测**：暂停期间不查询 npm registry，包括新的 DSH 启动和页面刷新。
- **暂停到点**：只结束暂停，不立即弹卡；如果 DSH 仍在运行，等到下一次启动 DSH 才自动检测并弹出。
- **忽略本次检测**：当前 DSH 启动内不检查、不弹卡，下次启动恢复。
- 设置保存在当前浏览器的 `dsh-updater.settings.v1`；按钮位置保存在 `dsh-updater.paused-button-position.v1`。

## 工作原理

```text
DSH Web (Client)
  │  GET /dsh-updater/info
  │  GET /dsh-updater/status?force=1
  │  POST /dsh-updater/update
  ▼
DSH Host (plugin)
  ├─ 读取运行中 CLI 的 package.json
  ├─ 查询 registry.npmjs.org 的 latest
  ├─ npm install -g @deepseek-ai/dsh@latest
  └─ 返回日志与重启需求
```

Host 半（`index.js`）注册同源端点：

| 端点 | 用途 |
| --- | --- |
| `GET /dsh-updater/info` | 启动 ID、当前/磁盘版本、重启需求、进程令牌 |
| `GET /dsh-updater/status` | npm `latest`、版本比较；`?force=1` 绕过缓存 |
| `POST /dsh-updater/update` | 执行全局 npm 更新 |
| `GET /dsh-updater/reset` | 清除当前浏览器的暂停/检测标记 |
| `GET /dsh-updater/maid.png` | 大肥鱼头像资源 |

安全设计：

- 更新 POST 需要同源 `Origin`、loopback 主机名和进程内随机令牌；
- 非 loopback 地址（局域网 IP、公网反向代理）打开界面时，“现在更新”会被拒绝，请使用卡片给出的终端命令；
- 更新命令只在 DSH Host 进程内执行，不经过模型工具；
- 不写入 Session 日志，不上传遥测；
- 更新失败不会退出 DSH，运行中的旧进程继续服务。

## 环境要求

- DSH Web profile（`dsh web`）；
- 能访问 `https://registry.npmjs.org/`；
- 自动更新依赖全局 `npm` 和用户当前的全局安装前缀。

如果 DSH 是通过 pnpm、yarn、bun 或其他方式安装的，自动更新可能不适用，请使用暂停卡/失败卡中给出的手动命令。

## 故障排查

### 页面没有更新卡

在**同一个浏览器**打开：

```text
http://127.0.0.1:3080/dsh-updater/reset
```

它会清除暂停、忽略和检测标记，然后自动返回 DSH。该页面只修改当前浏览器的 `localStorage`。

### 更新失败

- 检查网络能否访问 npm registry；
- Windows 上如果 DSH 运行中锁住了待替换文件，先退出 DSH，再在终端执行：

```powershell
npm install -g @deepseek-ai/dsh@latest
```

- 非 loopback 访问时自动更新会被安全策略拒绝，请使用手动命令。

### 按钮/小窗不出现

先执行 `Ctrl+F5` 强制刷新；仍不行时使用上面的 reset 页面。

## 开发

```text
dsh-updater/
├─ index.js          # Host 半：版本检测、npm 更新、同源路由
├─ client.js         # Client 半：更新卡、暂停小窗、拖动按钮
├─ cordis.patch.yml  # DSH bundle patch
├─ locale/           # 插件管理页的中英文元数据
├─ assets/           # 头像资源
├─ icon.svg          # 插件图标
└─ README.md
```

本地检查：

```powershell
node --check index.js
node --check client.js
```

安装到本地 profile：

```powershell
dsh plugin --profile web add link:E:\DeepSeek\dsh-updater
```

## 已知限制

- 只查询 npm `latest`，不检查其他 dist-tag；
- 自动更新依赖全局 npm，不负责重启 DSH；
- 暂停期间不会检查 registry；到点后是否弹卡取决于 DSH 是否重新启动；
- 插件更新自身不会自动安装。

## 贡献

欢迎提交 Issue 和 Pull Request。涉及更新命令、权限或版本判断的改动，请附上测试环境和复现步骤。

## License

代码以 [MIT](LICENSE) 发布。

## 第三方资源

- 头像 `assets/deepseek-maid.png` 来自 [DeepSeek-Balance-Whale-Widget](https://github.com/MeteorNOX/DeepSeek-Balance-Whale-Widget)（MIT，Copyright (c) 2026 MeteorNOX）。完整许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
- “DeepSeek”“DeepSeek Harness”“DSH”等名称与标识归其权利人所有。

---

<div align="center">
  <sub>如果这个插件帮你省了几次手动检查，欢迎点一个 Star。</sub>
</div>
