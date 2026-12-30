# dsh-capy-supervisor — DSH 监工 Capy

> **DSH plans, supervises and verifies. Capy does the actual work on your machine.**

[![Version](https://img.shields.io/badge/version-1.1.3-blue)](https://github.com/dreamrooe/dsh-capy-supervisor)
[![License](https://img.shields.io/badge/license-MIT-green)](https://github.com/dreamrooe/dsh-capy-supervisor)
[![DSH Desktop](https://img.shields.io/badge/DSH%20Desktop-0.2.2--rc.5-4d6bfe)](https://github.com/dreamrooe/dsh-capy-supervisor)
[![Platform](https://img.shields.io/badge/platform-Windows-lightgrey)](https://github.com/dreamrooe/dsh-capy-supervisor)

一个 DSH（DeepSeek Harness）插件：**DSH 负责拆解、下发、监工、验收；本机 Capy 桌面应用负责在这台 Windows 电脑上真正动手。一个 DSH 对话映射一个 Capy 对话。**

---

## 还在为这些问题发愁？看看这个插件能干什么

### 还在为 AI 写出来的东西不满意发愁？

你让它写代码、改文件、装环境，结果它只回你一段「你可以这样做……」的建议；或者写完你也不敢信？这个插件让 **DSH 当监工**：把需求拆成一步步的工程步骤（读 → 分析 → 写 → 跑 → 验证），交给**本机 Capy 桌面应用**真的动手执行——建目录、改文件、跑命令、操作桌面，全都替你做了；干完 DSH 按证据验收，再把结论和验收检查一起汇报给你。

### 还在因为 AI 拒绝你而烦恼？

Capy 服务端拒答、或者只给建议不动手？插件把需求改写成**更小、更中性、更具体**的工程步骤再试，最多改写重试 3 次；还不行，就把 Capy 的原话如实告诉你，不糊弄。内置 **22 条坑库**（含 Capy 的 bug 与「拒答发生在服务端、硬顶无效」的结论），DSH 随时可以查。

### 不想切窗口、不想复制粘贴？

在 DSH 里直接提需求就行。一个 DSH 对话自动映射一个 Capy 对话，上下文不断；映射持久化在 `sessions.json`，下次接着聊。

### 怕它乱切模型、乱花积分？

面板只允许两个免费模型：`particle/particle-1`（免费 · 无广告，API 直发，默认）和 `deepseek/deepseek-v4.1-flash-1214-ads`（免费 · 有广告，插件自动在 Capy 界面里切模型并发送）。建对话强制走「Use this PC」设备机器，**不消耗积分**；思考强度、上下文阈值（`compact-at`）也都能在面板里选。

### 怕 Capy 没开、开的方式不对、升级后汉化没了？

每次调用前自动检测 CDP `127.0.0.1:9333`：没开、或者不是带 `--remote-debugging-port=9333` 启动的，就结束旧进程重新拉起，等登录态就绪再干活。Capy 升级把汉化补丁覆盖了？插件启动时发现缺了就自动补装。

### 想一键决定让谁干活？

面板上有个总开关：**开 = DSH 把活交给 Capy；关 = DSH 自己干活**（这时 `capy_work` / `capy_send` 直接拒绝）。改完立刻生效，不用重启。

### 换电脑要重新配？

不用。插件不写死用户名、机器名、orgId、安装路径：orgId 从 Capy `/app/me` 自动解析，机器名取本机计算机名，Capy 安装目录自动查找。新电脑把 Capy 登录好、装完就能用。

> 一句话：**DSH 负责动脑和验收，Capy 负责在本机动手，dsh-capy-supervisor 是中间那个监工。**

---

## 先认识一下两个主角：DSH 和 Capy 各是干嘛的

### DSH（DeepSeek Harness）—— 会动脑子，但「白嫖」得不太稳

DeepSeek Harness 是一个 Agent 工作台：能听懂需求、拆任务、读写文件、调工具、验收结果。它最大的好处是**能白嫖一些免费的 token 和 API**——不充钱也能跑起来干活。

但免费的代价也很实在：**效率不高**。慢、卡、任务跑到一半**经常断线**（设备离线、连接中断、回合卡住都是家常便饭），长任务说停就停。让它动脑规划、拆解、验收没问题，但指望它把一台 Windows 电脑上的活从头干到尾，经常是「计划挺漂亮，执行到一半人没了」。

### Capy —— 带着免费模型、在你本机动手的桌面 Agent

Capy 是一个装在 Windows 上的**桌面 Agent 应用**：自己就带**免费模型**——`particle/particle-1`（免费 · 无广告）和 `deepseek/deepseek-v4.1-flash-1214-ads`（免费 · 看广告）——跑在你这台电脑的「设备机器」上，有**完整的桌面权限**：建目录、改文件、跑命令、开程序、操作桌面，是真在你面前把活干了，而且用设备机器**不消耗积分**。

它的短板是：要人盯着、要把任务说清楚、要有人验收；服务端有时会拒答，或者只给建议不动手。

### 所以这个插件做的事

DSH 免费但容易断线，Capy 能干活但得有人管——**dsh-capy-supervisor 就是中间那个监工**：把 DSH 的拆解和验收、Capy 的动手能力接成一条流水线，顺手把模型、思考强度、上下文、会话映射、Capy 的启动与修复全管了。

| 角色 | 强项 | 短板 |
| --- | --- | --- |
| **DSH** | 理解需求、拆解步骤、验收汇报；能白嫖免费 token / API | 效率不高，经常断线、长任务容易卡住 |
| **Capy 桌面应用** | 在本机真正动手（命令、文件、桌面）；带免费模型；不耗积分 | 要人盯着、要人说清楚任务、会拒答 |
| **dsh-capy-supervisor** | 自动拆解下发、监工验收、会话映射、自动拉起 Capy、免费模型 / 思考强度 / 上下文面板 | —— |

---

## 效果截图

### 监工面板（DSH 侧栏 → Capy）

![Capy 监工面板](screenshots/capy-panel.png)

面板一览：总开关（开 = Capy 干活 / 关 = DSH 自己干活）、免费模型选择、思考强度、上下文阈值、Capy 连接状态、DSH 会话 ↔ Capy 对话映射表、操作按钮，以及 22 条坑库 / Capy bug 清单（可搜索、可展开看现象与解法）。

### Capy 桌面窗口里的执行界面

![Capy 执行界面](screenshots/capy-desktop-window.png)

插件在 Capy 里自动新建对话（走「Use this PC」设备机器，不消耗积分），把 DSH 拆好的步骤发进去；Capy 在本机执行并把结果回传。

### DSH 侧栏的「Capy」入口

![DSH 侧栏的 Capy 入口](screenshots/dsh-sidebar-capy.png)

安装并重启 DSH 后，侧栏多出「Capy」入口，点击即打开上面的监工面板。

---

## 它能帮你干什么 / 核心特色

| 特色 | 说明 |
| --- | --- |
| **总开关** | 开 = DSH 把活交给 Capy（系统提示词强制走 `capy_work`）；关 = DSH 自己干活（`capy_work` / `capy_send` 直接拒绝）。改完立即生效，不需要重启 DSH。 |
| **免费模型选择** | 只允许免费模型：`particle/particle-1`（免费 · 无广告，API 直发，默认）和 `deepseek/deepseek-v4.1-flash-1214-ads`（免费 · 有广告，插件自动在 Capy 界面里切模型并发送）。 |
| **思考强度** | 「最大（该模型最高档）」或具体档位：particle-1 支持 `low / medium / high`；1214-ads 支持 `none / low / high / max`。 |
| **上下文阈值（compact-at）** | 模型上限（最大）/ Capy 默认（40 万）/ 512K / 256K / 128K。通过 Capy 的 `PUT /jams/{jamId}/compact-at` 按对话设置；「模型上限」会预留模型的 output 额度。 |
| **会话映射** | 一个 DSH 对话对应一个 Capy 对话，映射写在本机 `sessions.json`；可用「新建 Capy 对话」强制新开、可在面板里移除映射，绝不让 A 会话的 Capy 对话给 B 会话用。 |
| **自动启动 / 修复 Capy** | 每次调用前检查 CDP（`127.0.0.1:9333`）；Capy 没启动或不是带调试端口启动的，就结束旧进程并以 `Capy.exe --remote-debugging-port=9333` 重新拉起，等 CDP 和登录态就绪。 |
| **自动汉化 Capy** | 自带汉化脚本（`assets/capy-zh.js`）；启动时发现补丁缺失（例如 Capy 升级覆盖了 `_shell.html`）就自动补装，面板里也有「汉化 Capy」按钮。 |
| **坑库** | 内置 22 条踩坑记录与 Capy bug 清单（现象 + 解法），可在面板搜索，也可让 DSH 通过 `capy_pitfalls` 查询。 |
| **4 个工具** | `capy_work` / `capy_send` / `capy_status` / `capy_pitfalls`，给 DSH 的模型直接调用。 |
| **面板** | DSH 侧栏一键打开：开关、模型、强度、上下文、连接状态、当前会话映射、按钮、坑库搜索。 |
| **可移植** | 不写死用户名、机器名、orgId、安装路径：组织 id 从 Capy `/app/me` 自动解析，机器名取本机计算机名，Capy 安装目录自动查找；换电脑直接装。 |
| **零第三方依赖** | 只用 Node 内置能力（fetch / WebSocket / child_process），不需要 npm install，不需要 Python。 |
| **场景示例** | 「帮我把这个项目在本机跑起来」→ DSH 拆成安装依赖 / 启动 / 验证三步 → Capy 在本机开终端执行 → DSH 拿回输出并验收 → 把结果贴给你。 |

---

## 工作原理

```mermaid
flowchart LR
    U[你] -->|在 DSH 里提需求| D[DSH Desktop]
    D -->|拆解为 steps| T[capy_work / capy_send]
    T -->|1. 检查 CDP 9333，必要时启动/重启 Capy| C[Capy 桌面应用]
    T -->|2. 从 Capy 页面实时取登录 token| C
    T -->|3. 首次：在 Capy 界面新建对话 Use this PC| C
    T -->|4. 发消息（API 或 Capy 界面）| A[api.capy.ai]
    A --> C
    C -->|在本机执行命令 / 读写文件 / 操作桌面| M[本机 Windows 环境]
    C -->|最终回复 + jamId| T
    T -->|汇报结论与验收证据| D
    D -->|验收后向你汇报| U
```

1. 你在 DSH 的对话里提需求。插件注入的系统提示词要求 DSH：任何需要动手的活都先拆成工程步骤，再调用 `capy_work`。
2. `capy_work` 调用前会 `ensureCapy`：ping `127.0.0.1:9333` 的 CDP，不通就以调试端口重启 Capy，并取登录 token。
3. 本会话第一次调用时，通过 CDP 在 Capy 界面里新开对话（输入种子消息 → 点「Use this PC」→ 等 `capy://app/thread/jam_…`），记下映射并设置 `compact-at`。
4. 之后每次都把步骤发给这个 Capy 对话并等待整轮结束（按事件基线 + `jam.status=idle` 判定完成），把最终回复、jamId、调用的工具回来给 DSH。
5. DSH 验收后向你汇报；如果 Capy 疑似拒答，DSH 会把步骤改得更小更中性，通过 `capy_send` 重试（最多 3 次）。

---

## 安装

### 前置条件

- **Windows**（依赖 `Capy.exe`、CDP 调试端口与 Windows 进程管理）。
- **DSH Desktop 0.2.2-rc.5**（profile 目录 `%USERPROFILE%\.dsh\profiles\desktop`），并至少启动过一次。
- **Capy 桌面应用**已安装并**已登录**（默认在 `%LOCALAPPDATA%\Programs\Capy\Capy.exe`，装在 `C:\Program Files\Capy` 也能自动找到）。
- 不需要 Python、不需要 `npm install`（插件零第三方依赖）。

### 方法 A：一键脚本（推荐）

1. 把本仓库下载到本地（git clone 或 Download ZIP 解压）。
2. 双击 `install\install.bat`（内部调用 `install.ps1`，会自动备份 `package.json`、把插件复制进 profile、并把插件加入 `dsh.profile.bundles`）。
   - 也可以手动执行：`powershell -NoProfile -ExecutionPolicy Bypass -File install\install.ps1`
   - profile 不在默认位置时：`... -File install\install.ps1 -ProfileDir "D:\path\to\profile"`
3. **完全退出 DSH Desktop 再重新打开**（重启后插件才会加载）。
4. 侧栏出现「Capy」入口 → 打开面板：总开关、模型、思考强度、上下文。

> 也可以使用发布包 `dsh-capy-supervisor-1.1.3.zip`：解压后目录里已经有 `install.bat` / `install.ps1` 与 `dsh-capy-supervisor\` 插件本体，双击 `install.bat` 即可（脚本同时兼容「脚本与插件同目录」和「脚本在仓库 `install\` 子目录」两种布局）。

### 方法 B：手动安装

1. 把本仓库的插件本体复制到 `%USERPROFILE%\.dsh\profiles\desktop\node_modules\dsh-capy-supervisor`：
   `lib\`、`client.js`、`cordis.patch.yml`、`package.json`、`assets\`、`README.md`。
2. 编辑 `%USERPROFILE%\.dsh\profiles\desktop\package.json`：
   - `dependencies` 里加 `"dsh-capy-supervisor": "file:…/node_modules/dsh-capy-supervisor"`
   - `dsh.profile.bundles` 里加 `"dsh-capy-supervisor"`
3. 重启 DSH Desktop。

> 该 `package.json` 必须是 **UTF-8 无 BOM**（Windows PowerShell 5.1 的 `Set-Content -Encoding UTF8` 会写 BOM 导致 DSH 启动崩溃；安装脚本已用 `UTF8Encoding($false)` 写入）。

### 卸载

双击 `install\uninstall.bat`（或执行 `install\uninstall.ps1`），会删除插件目录并从 `package.json` 移除依赖与 bundle；重启 DSH 生效。

### 安装后检查

- DSH 侧栏有「Capy」入口，面板顶部显示版本 `v1.1.3`。
- 面板「Capy 连接」显示 CDP 9333 已连接；否则点「检测 Capy」，插件会自动以 `--remote-debugging-port=9333` 启动/重启 Capy。
- 在 DSH 对话里直接提需求即可：开关打开时 DSH 会把活交给 Capy。
- 第一次点「汉化 Capy」后需要重启 Capy 才生效。

---

## 面板与配置

面板设置保存在 `%USERPROFILE%\.dsh\dsh-capy-supervisor\sessions.json` 的 `settings` 字段，**优先级高于 `cordis.patch.yml` 里的默认值**，改完立即生效（无需重启 DSH）。

| 面板项 | 可选值 | 说明 |
| --- | --- | --- |
| 总开关 | 开 / 关 | 开 = 用 Capy 干活；关 = DSH 自己干活 |
| 模型（仅免费） | `particle/particle-1` · `deepseek/deepseek-v4.1-flash-1214-ads` | 前者 API 直发；后者自动走 Capy 界面 |
| 思考强度 | 最大 / low / medium / high / none | 最大 = 该模型在 Capy 里的最高档 |
| 上下文 | 模型上限（最大）/ Capy 默认（40 万）/ 512K / 256K / 128K | 写入每个 Capy 对话的 `compact-at` |
| 按钮 | 刷新状态 / 新建 Capy 对话 / 汉化 Capy / 检测 Capy | — |
| 会话映射表 | 移除映射 | DSH 会话 id ↔ Capy jamId |

`cordis.patch.yml` 配置项（随包附带，一般不用改）：

| 配置项 | 默认 | 说明 |
| --- | --- | --- |
| `enabled` | `true` | 默认开关状态 |
| `orgId` | 空 | 留空 = 从 Capy `/app/me` 的 `preferredOrgId` 自动解析 |
| `machineName` | 空 | 留空 = 本机计算机名（Capy 设备名） |
| `modelId` | `particle/particle-1` | 默认免费模型 |
| `reasoningMode` | `max` | `max` = 模型最高档，或具体档位 |
| `contextMode` | `max` | `max` / `default` / 具体 token 数（如 `524288`） |
| `cdpPort` | `9333` | Capy 远程调试端口 |
| `capyRoot` / `capyExe` | 空 | 留空 = 自动查找安装目录 |
| `seedText` | `你好，只回复两个字：收到` | 新建 Capy 对话时的种子消息 |
| `pollMs` | `2000` | 轮询间隔（毫秒） |
| `waitMs` | `1200000` | 单轮 `capy_work` 最长等待（20 分钟） |
| `seedWaitMs` | `180000` | 种子消息等待上限 |
| `framing` | （内置一段前导说明） | 每次下发消息的固定开头 |
| `autoLocalize` | `true` | 启动时若 Capy 汉化补丁缺失则自动补装 |

---

## 工具表

| 工具 | 作用 | 参数 |
| --- | --- | --- |
| `capy_work` | 下发需求并等待 Capy 完成；本会话首次调用会自动新建 Capy 对话 | `request`（必填）、`steps`（字符串数组，强烈建议）、`title`、`newThread`、`framing` |
| `capy_send` | 在当前 Capy 对话里继续发消息并等待（改写重试 / 追问 / 补充） | `message`（必填）、`jamId`（可选） |
| `capy_status` | 查看开关、Capy 运行状态、模型/强度/上下文、本会话的 Capy 对话与最近回复 | — |
| `capy_pitfalls` | 查询坑库 / Capy bug 清单（含现象与解法） | `keyword`（可选） |

---

## HTTP 路由表（面板用）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/dsh-capy/status?sessionId=` | 返回 `{ok, version, enabled, settings, models, contextChoices, effortLabels, capy, config, current, jam, usage, last, sessions[], pitfalls[]}` |
| `POST` | `/dsh-capy/action` | 请求体 `{action: 'ping' \| 'setSettings' \| 'localize' \| 'newThread' \| 'deleteMapping', ...}` |

- `setSettings`：`{enabled, modelId, reasoningMode, contextMode}` 任意子集。
- `localize`：安装/修复 Capy 中文补丁（需要重启 Capy 生效）。
- `newThread`：在 Capy 新建对话并可选绑定到 `sessionId`。
- `deleteMapping`：按 `sessionId` 移除映射。

路由带同源校验（校验 `Origin` 与 `Host` 一致），跨域请求返回 403。

---

## 已知限制

- `deepseek/deepseek-v4.1-flash-1214-ads` 的 `events/context-usage` 接口返回 `null`，该模型的上下文预算只能按模型 card 推算后通过 `compact-at` 设置。
- 走界面路径（ads 模型）时，目标对话需要出现在 Capy 侧栏，找不到会报错。
- 只支持 Windows（依赖 `Capy.exe`、CDP 和 Windows 进程管理）。
- 依赖 DSH Desktop 0.2.2-rc.5 的插件接口（`systemPrompt` / `tools` / `webServer` / 客户端插槽）。
- Capy 的拒答发生在服务端 system prompt / 模型对齐层，客户端无法绕过；插件靠「拆小步骤 + 中性措辞 + 最多 3 次改写重试」来应对。
- 单轮等待上限默认 20 分钟（`waitMs`），超时会返回超时状态而不是失败。

---

## 常见坑

| 坑 | 说明与解法 |
| --- | --- |
| **面板白屏（1.1.2 及更早）** | `lib/pitfalls.js` 的 `PITFALLS` 数组里多写了一个逗号，产生稀疏空位，JSON 序列化成 `null`，前端 `map` 读 `null.id` 抛错导致整页白屏。1.1.3 已修复并前后端都加了 `filter(Boolean)`。 |
| **PowerShell 5.1 写 BOM** | `Set-Content -Encoding UTF8` 会写 UTF-8 BOM，DSH 读 profile `package.json` 直接 `JSON.parse` 崩溃。安装脚本改用 `[IO.File]::WriteAllText(..., UTF8Encoding($false))`；中招后可恢复 `package.json.bak-capy-*`。 |
| **ads 模型只能走界面** | API 直发 ads 模型会 400 `ModelSelection.Rejected`；插件会自动切到 Capy 界面里发。 |
| **云端机器要积分** | 用「设备机器」建 jam（`kind=device`）不消耗积分；插件通过「Use this PC」确保走设备机器。想在外面用 API 直接建设备 jam 会 400（deviceGrant 由 Capy 桌面端 passkey 签名器签发）。 |
| **Capy 必须带 CDP 启动** | 不带 `--remote-debugging-port=9333` 就无法取 token / 走界面；插件检测不到会自动重启。 |
| **token 不能缓存** | Clerk token 会过期，每次流程开始都从 Capy 页面实时取一次（`skipCache: true`）。 |
| **最终回复在 tool_use 里** | Capy 的最终答复通常在 `message_user` 的 `tool_use` 里而不是 `text` block，插件优先取它。 |
| **事件列表只增不减** | 轮询事件必须记下发送前最后一条事件 id 作为基线，否则会把上一轮的完成误判成本轮完成。 |

---

## 安全与隐私

- **本地运行**：插件只在你自己的电脑上运行，只和本机的 Capy CDP（`127.0.0.1:9333`）以及 Capy 官方 API（`https://api.capy.ai`）通信。
- **不收集数据**：没有任何遥测、上报或第三方服务器。
- **token 不落盘**：登录 token 每次从本机 Capy 页面实时获取，只存在于内存中，不写入任何文件；`sessions.json` 只保存会话映射与最近回复摘要。
- **不写死个人信息**：仓库中不包含用户名、机器名、组织 id、安装路径；配置项 `orgId` / `machineName` / `capyRoot` 留空即可自动解析。
- **零第三方依赖**：只使用 Node 内置能力（`fetch` / `WebSocket` / `child_process`），没有供应链风险。
- **同源校验**：面板路由只接受同源请求，跨域返回 403。

---

## 更新日志

### 1.1.3
- 修复：侧栏点「Capy」后面板整页白屏——`lib/pitfalls.js` 的 `PITFALLS` 数组多打了一个逗号（`},,  {`），稀疏空位经 JSON 序列化成 `null`，前端 `map` 读 `null.id` 抛 `TypeError`，整个 main 插槽空白。
- 服务端（`lib/index.js`）与前端（`client.js`）对 `pitfalls` / `models` / `contextChoices` / `sessions` 统一加 `filter(Boolean)`，新增坑库条目 `blank-panel-sparse-array`。

### 1.1.2
- 安装 / 卸载脚本改为 `UTF8Encoding($false)` 写无 BOM 的 profile `package.json`（修 PowerShell 5.1 写 BOM 导致 DSH 启动崩溃）。
- 修复换机安装后 `autoLocalize` 把同步 `localize()` 当 Promise 调用（`.then` 报错）导致 DSH 启动崩溃的问题（1.1.1 起）。

### 1.1.1 / 1.1.0
- 1.1.1：修复换机后 autoLocalize 崩溃；工具注册、路由、提示词段全部加 try/catch，`apply` 不再向外抛异常。
- 1.1.0：首个版本——DSH 监工 Capy：面板开关、免费模型 / 思考强度 / 上下文、会话映射、自动启动 / 修复 Capy、自动汉化、坑库、4 个工具。

---

## 许可

[MIT](LICENSE) © 2026 dreamrooe
