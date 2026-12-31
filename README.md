# dsh-capy-supervisor — DSH 监工 Capy

> **DSH plans, supervises and verifies. Capy does the actual work on your machine.**

[![Version](https://img.shields.io/badge/version-1.3.4-blue)](https://github.com/dreamrooe/dsh-capy-supervisor)
[![License](https://img.shields.io/badge/license-MIT-green)](https://github.com/dreamrooe/dsh-capy-supervisor)
[![DSH Desktop](https://img.shields.io/badge/DSH%20Desktop-0.2.2--rc.5-4d6bfe)](https://github.com/dreamrooe/dsh-capy-supervisor)
[![Platform](https://img.shields.io/badge/platform-Windows-lightgrey)](https://github.com/dreamrooe/dsh-capy-supervisor)

一个 DSH（DeepSeek Harness）插件：**DSH 负责拆解、下发、监工、验收；本机 Capy 桌面应用负责在这台 Windows 电脑上真正动手。一个 DSH 对话映射一个 Capy 对话。**

> [!NOTE]
> **先说清楚：这只是一个思路，不是只能这样。**
>
> 这套东西本质上是「**A 射 B 导**」——一个 Agent 负责规划、监工、验收，另一个 Agent 负责在本机动手。**你不一定非得让 DSH 来监工**：只要你想，任何 Agent 都可以来监工（Claude Code、Codex、别的模型都行），**甚至可以自己监工自己**（自己拆步骤、做一步、验一步）。
>
> 我之所以用「DSH 监工 + Capy 执行」这种组合，只是因为：**Capy 免费，但它不能完美地完成任务**；**DSH 有免费的 API，但免费的效率不高**——把两者凑一起刚好互补。你完全可以按自己的条件换掉任意一端，思路是通用的。

---

## 还在为这些问题发愁？看看这个插件能干什么

### 还在为 AI 写出来的东西不满意发愁？

你让它写代码、改文件、装环境，结果它只回你一段「你可以这样做……」的建议；或者写完你也不敢信？这个插件让 **DSH 当监工**：把需求拆成一步步的工程步骤（读 → 分析 → 写 → 跑 → 验证），交给**本机 Capy 桌面应用**真的动手执行——建目录、改文件、跑命令、操作桌面，全都替你做了；干完 DSH 按证据验收，再把结论和验收检查一起汇报给你。

### 还在为 AI 干的活不够漂亮、不够完美发愁？

单打独斗的 AI 常常「能跑就行」：不审代码、不跑测试、交出来才发现一堆毛病。这个插件给活上了三重保险，**让活干得更漂亮、更完美**：

- **拆得细**：DSH 先把需求拆成可执行的工程步骤再下发，不让 Capy 蒙头乱做；
- **干得实**：Capy 在本机真的动手，改文件、跑命令、拿真实输出；
- **验得狠**：干完不算完——DSH 按你开的验收项逐项验收（**代码审计 → 逐项测试 → 交付验收**），有一项不过就 **打回 Capy 重做**，修完再验，**直到通过才许交差**。

面板里给验收开关做了**开关控制、测试还细分到每一项**（语法检查 / 静态检查 / 单元测试 / 构建 / 端到端运行验证 / 冒烟自测），想严就全开，想快就只留想要的项——不是一刀切地「全都要」。

### 还在因为 AI 拒绝你而烦恼？

Capy 服务端拒答、或者只给建议不动手？插件把需求改写成**更小、更中性、更具体**的工程步骤再试，最多改写重试 3 次；还不行，就把 Capy 的原话如实告诉你，不糊弄。内置 **27 条坑库**（含 Capy 的 bug 与「拒答发生在服务端、硬顶无效」的结论），DSH 随时可以查。

### 担心「反代」被封号？

不用怕——**这个插件不碰你的账号，不做反代**：它不逆向 Capy、不劫持/中转 API、不共享 token，只是通过 CDP 驱动你本机**已经登录的官方 Capy 桌面客户端**，用的就是 Capy 客户端自带的免费模型（走官方通道）。没有第三方中转，自然也没有「反代被封号」的风险。

### 怕 agent 太冷门、网上搜不到教程？

Capy 用的人少、网上资料不全？这个插件**自带答案**：27 条踩坑记录（现象 + 解法）在面板里可以直接搜、DSH 也能通过 `capy_pitfalls` 查；Capy 没开/开错方式自动拉起，汉化丢了自动补装，一键安装脚本 + 完整配置说明。**不用满世界找教程**，装好就能上手。

### 不想切窗口、不想复制粘贴？

在 DSH 里直接提需求就行。一个 DSH 对话自动映射一个 Capy 对话，上下文不断；映射持久化在 `sessions.json`，下次接着聊。

### 怕它乱切模型、乱花积分？

面板只允许两个免费模型：`particle/particle-1`（免费 · 无广告，API 直发，默认）和 `deepseek/deepseek-v4.1-flash-1214-ads`（免费 · 有广告）、`zai/glm-5.3-flash-ads`（免费 · 有广告）——有广告的模型由插件自动在 Capy 界面里切模型并发送。建对话强制走「Use this PC」设备机器，**不消耗积分**；思考强度、上下文阈值（`compact-at`）也都能在面板里选。

### 怕 Capy 没开、开的方式不对、升级后汉化没了？

每次调用前自动检测 CDP `127.0.0.1:9333`：没开、或者不是带 `--remote-debugging-port=9333` 启动的，就结束旧进程重新拉起，等登录态就绪再干活。Capy 升级把汉化补丁覆盖了？插件启动时发现缺了就自动补装。

### 开关一开，是不是所有活都丢给 Capy 了？

**是默认全部交给 Capy，但你说了算**：面板总开关打开后，**所有任务默认都在本机 Capy 里完成**；只有当你**明确说「在 DSH 里操作 / 用 DSH 做 / 你自己来」**，才由 DSH 自己动手（这时不调用 Capy）。关掉开关 = 完全不使用 Capy，全部由 DSH 自己干。改完立刻生效，不用重启。

### 聊到一半才想起让 Capy 接手，它不知道前面聊了啥？

插件有**「同步 DSH 上下文给 Capy」**开关（默认开）：如果不是新建的 Capy 对话，每次下发都会把**当前 DSH 对话的记录**（最近的消息，只发当前这一段的对话，不发其它会话）+ **当前工作区信息**（目录、顶层文件清单）附在消息前面，Capy 立刻知道前因后果，**上手更快**。不想让它看，面板里一键关掉。

### 换电脑要重新配？

不用。插件不写死用户名、机器名、orgId、安装路径：orgId 从 Capy `/app/me` 自动解析，机器名取本机计算机名，Capy 安装目录自动查找。新电脑把 Capy 登录好、装完就能用。

### 想当甩手掌柜、放心去睡觉？

可以。开关打开 + 验收开关按需打开之后，你只要提需求：拆解、下发、Capy 动手、DSH 逐项验收、不过就打回重做——**全程不用你盯**，直到通过才结束；醒来直接看验收报告。**有监工帮你把关，没过关的活交不了差。**

### 插件有新版了，还要自己盯着更新？

不用。**插件自带自动更新，直接走 GitHub Releases，不用任何服务器**：DSH 启动 8 秒后自动查一次，之后每 6 小时查一次 GitHub 上这个仓库的最新 Release；发现新版就自动下载、解压、备份旧版、覆盖安装，**重启 DSH 即生效**。面板里还有「检查更新 / 立即更新到最新版 / 回滚上一版」三个按钮，自动更新开关也能一键关。某次更新不满意，点「回滚上一版」就能恢复。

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

面板一览：总开关（开 = 默认 Capy 干活；说「在 DSH 里操作」才用 DSH / 关 = DSH 自己干活）、免费模型选择、思考强度、上下文阈值、**验收开关（代码审计 / 测试总开关 + 6 个测试细分项 / 交付验收 / 最大验收轮次 / 同步 DSH 上下文）**、Capy 连接状态、DSH 会话 ↔ Capy 对话映射表、操作按钮，以及坑库 / Capy bug 清单（可搜索、可展开看现象与解法）。

### Capy 桌面窗口里的执行界面

![Capy 执行界面](screenshots/capy-desktop-window.png)

插件在 Capy 里自动新建对话（走「Use this PC」设备机器，不消耗积分），把 DSH 拆好的步骤发进去；Capy 在本机执行并把结果回传。

### DSH 侧栏的「Capy」入口

![DSH 侧栏的 Capy 入口](screenshots/dsh-sidebar-capy.png)

安装并重启 DSH 后，侧栏多出「Capy」入口，点击即打开上面的监工面板。

---

## 怎么用：全自动流程（不用干预，放心去睡觉）

一句话：**你只管提需求，剩下的全自动。**

1. 打开 DSH，确认侧栏 Capy 面板里 **总开关 = 开**；验收开关按需打开（默认：代码审计 / 测试 6 个细分项 / 交付验收 全开，最大验收轮次 5）。
2. 在 DSH 对话里像平时一样提需求（例如「帮我写个脚本把目录里的图片批量改名并跑一遍测试」）。
3. 然后就可以去干别的了——**整个流程不用你干预**：
   - DSH 自动把需求拆成工程步骤 → 调 `capy_work` 交给本机 Capy；
   - Capy 在本机真正动手执行；
   - DSH 按开启的验收项**逐项验收**（代码审计 → 测试细分项 → 交付验收）；
   - 有一项不通过 → 自动**打回**给 Capy（`capy_send` 带上问题清单）→ Capy 修完 → DSH 再验收……**循环到通过为止**；
   - 通过后，DSH 把结论、改动、验收证据整理成汇报给你。
4. 一觉醒来直接看最后的验收报告就行：**有监工帮你把关，没过关的活交不了差。**

**让它跑得稳的小提示**

- 电脑别关机/别休眠，Capy 保持登录；Capy 没开或开的方式不对，插件会自己用 `--remote-debugging-port=9333` 拉起。
- 单轮 Capy 最长等 20 分钟（`waitMs`，可配）；超时只是这一轮等太久了，不代表失败，可以让它继续。
- 验收循环最多跑「最大验收轮次」（默认 5 轮，可调 3~20 轮）；到上限仍不过，DSH 会如实告诉你哪些没过、为什么，不会假装完成。
- 想更严一点：把测试细分项全开、最大轮次调高；想快一点：只留语法检查 + 交付验收。

---

## 它能帮你干什么 / 核心特色

| 特色 | 说明 |
| --- | --- |
| **总开关** | 开 = **默认所有任务都在 Capy 完成**；只有用户明确说「在 DSH 里操作 / 用 DSH 做 / 你自己来」时才由 DSH 自己做。关 = 不使用 Capy，DSH 自己干活（`capy_work` / `capy_send` 直接拒绝）。改完立即生效，不需要重启 DSH。 |
| **验收开关（可自由开 / 关）** | **代码审计**、**测试**（总开关 + 细分到每一项：语法检查 / 静态检查 lint / 单元测试 / 构建 / 端到端运行验证 / 冒烟自测，逐项独立开关）、**交付验收**，外加**最大验收轮次**（3/5/8/10/15/20 轮）。DSH 逐项验收并调用 `capy_review` 提交结果；不通过就打回，用 `capy_send` 把问题发给 Capy 修，修完再验——**直到通过才允许结束任务**。 |
| **全自动监工 · 放心去睡觉** | 提完需求就不用管：拆解 → 下发 → Capy 执行 → DSH 逐项验收 → 打回重做 → 通过才结束。**有监工帮你把关，没过关的活交不了差**；一觉醒来直接看验收报告。 |
| **同步 DSH 上下文给 Capy** | 默认开。非新建 Capy 对话时，自动把**当前 DSH 对话记录**（最近消息，仅当前对话，不含其它会话）+ **当前工作区信息**（目录、顶层文件清单）附在消息前，让 Capy 更快进入状态。面板一键开关。 |
| **免费模型选择** | 只允许免费模型：`particle/particle-1`（免费 · 无广告，API 直发，默认）和 `deepseek/deepseek-v4.1-flash-1214-ads`（免费 · 有广告）、`zai/glm-5.3-flash-ads`（免费 · 有广告）——有广告的模型由插件自动在 Capy 界面里切模型并发送。 |
| **思考强度** | 「最大（该模型最高档）」或具体档位：particle-1 支持 `low / medium / high`；1214-ads 支持 `none / low / high / max`。 |
| **上下文阈值（compact-at）** | 模型上限（最大）/ Capy 默认（40 万）/ 512K / 256K / 128K。通过 Capy 的 `PUT /jams/{jamId}/compact-at` 按对话设置；「模型上限」会预留模型的 output 额度。 |
| **会话映射** | 一个 DSH 对话对应一个 Capy 对话，映射写在本机 `sessions.json`；可用「新建 Capy 对话」强制新开、可在面板里移除映射，绝不让 A 会话的 Capy 对话给 B 会话用。 |
| **自动启动 / 修复 Capy** | 每次调用前检查 CDP（`127.0.0.1:9333`）；Capy 没启动或不是带调试端口启动的，就结束旧进程并以 `Capy.exe --remote-debugging-port=9333` 重新拉起，等 CDP 和登录态就绪。 |
| **自动汉化 Capy** | 自带汉化脚本（`assets/capy-zh.js`）；启动时发现补丁缺失（例如 Capy 升级覆盖了 `_shell.html`）就自动补装，面板里也有「汉化 Capy」按钮。 |
| **坑库** | 内置 27 条踩坑记录与 Capy bug 清单（现象 + 解法），可在面板搜索，也可让 DSH 通过 `capy_pitfalls` 查询。 |
| **5 个工具** | `capy_work` / `capy_send` / `capy_review` / `capy_status` / `capy_pitfalls`，给 DSH 的模型直接调用。 |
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
    T -->|5. 按开启的验收项逐项验收：代码审计 / 测试 / 交付验收| R{验收通过?}
    R -->|不通过：capy_send 打回重做| T
    R -->|通过 / 达到最大轮次| D
    D -->|汇报结论与验收证据| U
```

1. 你在 DSH 对话里提需求。开关打开时**默认所有动手的活都交给 Capy**；只有你明确说「在 DSH 里操作」时 DSH 才自己做。插件提示词要求：先拆成工程步骤，再调用 `capy_work`。
2. `capy_work` 调用前会 `ensureCapy`：ping `127.0.0.1:9333` 的 CDP，不通就以调试端口重启 Capy，并取登录 token。
3. 本会话第一次调用时，通过 CDP 在 Capy 界面里新开对话（输入种子消息 → 点「Use this PC」→ 等 `capy://app/thread/jam_…`），记下映射并设置 `compact-at`。
4. 之后每次都把步骤发给这个 Capy 对话并等待整轮结束（按事件基线 + `jam.status=idle` 判定完成）；**非新建对话且「同步 DSH 上下文」开着**时，消息前会自动附上当前 DSH 对话记录与工作区信息。
5. 干完 → **DSH 验收**：按面板开启的验收项逐项来（代码审计 → 测试细分项逐项 → 交付验收），调 `capy_review` 提交结果。
6. 不通过 → `capy_review` 返回「打回」→ DSH 用 `capy_send` 把问题清单发给 Capy 修 → 修完重新验收；**循环直到通过或达到最大轮次**。
7. 通过后向你汇报（附验收结论与证据）；如果 Capy 疑似拒答，DSH 会把步骤改得更小更中性，通过 `capy_send` 重试（最多 3 次）。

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

> 也可以使用发布包 `dsh-capy-supervisor-1.3.4.zip`：解压后目录里已经有 `install.bat` / `install.ps1` 与 `dsh-capy-supervisor\` 插件本体，双击 `install.bat` 即可（脚本同时兼容「脚本与插件同目录」和「脚本在仓库 `install\` 子目录」两种布局）。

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

- DSH 侧栏有「Capy」入口，面板顶部显示版本 `v1.3.4`。
- 面板「Capy 连接」显示 CDP 9333 已连接；否则点「检测 Capy」，插件会自动以 `--remote-debugging-port=9333` 启动/重启 Capy。
- 在 DSH 对话里直接提需求即可：开关打开时**默认所有任务都在 Capy 完成**；只有你在对话里明确说「在 DSH 里操作」时才由 DSH 自己做。
- 面板里能看到「验收开关」：代码审计 / 测试（6 个细分项）/ 交付验收 / 最大验收轮次 / 同步 DSH 上下文，按需开或关。
- 模型下拉里有 3 个免费模型：Particle-1、DeepSeek V4.1 Flash 1214、GLM-5.3-Flash。
- 如果模型看不到 `capy_*` 工具（某些免费网关会过滤自定义工具名），用 pwsh 跑插件自带 CLI：`node <插件目录>\bin\capy-cli.mjs work --request "需求" --step "步骤"`（等价于 `capy_work`，还有 `send` / `review` / `status` / `pitfalls`）。
- 第一次点「汉化 Capy」后需要重启 Capy 才生效。

---

## 面板与配置

面板设置保存在 `%USERPROFILE%\.dsh\dsh-capy-supervisor\sessions.json` 的 `settings` 字段，**优先级高于 `cordis.patch.yml` 里的默认值**，改完立即生效（无需重启 DSH）。

| 面板项 | 可选值 | 说明 |
| --- | --- | --- |
| 总开关 | 开 / 关 | 开 = 默认所有任务都在 Capy 完成（说「在 DSH 里操作」才用 DSH）；关 = DSH 自己干活 |
| 模型（仅免费） | `particle/particle-1` · `deepseek/deepseek-v4.1-flash-1214-ads` | 前者 API 直发；后者自动走 Capy 界面 |
| 思考强度 | 最大 / low / medium / high / none | 最大 = 该模型在 Capy 里的最高档 |
| 上下文 | 模型上限（最大）/ Capy 默认（40 万）/ 512K / 256K / 128K | 写入每个 Capy 对话的 `compact-at` |
| 验收开关 · 代码审计 | 开 / 关 | DSH 审查 Capy 本轮改动/产出的代码文件：逻辑、边界、安全、可维护性、是否贴合需求 |
| 验收开关 · 测试 | 开 / 关（总开关） | 总开关打开后，下面 6 个细分项才生效 |
| ↳ 测试细分项 | 语法检查 / 静态检查 lint / 单元测试 / 构建 / 端到端运行验证 / 冒烟自测 | **每一项都能单独开 / 关**；DSH 逐项执行，每项都要写 通过/不通过/不适用 + 实际命令与输出 |
| 验收开关 · 交付验收 | 开 / 关 | DSH 对照用户需求逐条核对产出物，确认「要的东西真的做出来了」 |
| 最大验收轮次 | 3 / 5 / 8 / 10 / 15 / 20 轮 | 不通过就打回 Capy 重做，达到上限仍不过才停止并如实汇报 |
| 同步 DSH 上下文给 Capy | 开 / 关（默认开） | 非新建 Capy 对话时，附带当前 DSH 对话记录（仅当前对话）+ 工作区目录/顶层文件清单 |
| 自动更新 | 开 / 关（默认开） | 启动 8 秒后查一次 GitHub Releases，之后每 6 小时查一次；有新版自动下载安装（重启 DSH 生效），旧版自动备份 |
| 按钮 | 刷新状态 / 新建 Capy 对话 / 汉化 Capy / 检测 Capy / 一键打开 Capy（调试模式） | 「一键打开 Capy（调试模式）」= 以 `--remote-debugging-port=9333` 启动 Capy；没开就启动，开错方式（无调试端口）就结束旧进程后按调试模式重启，已带调试端口在跑则提示已在运行 |
| 插件更新按钮 | 检查更新 / 立即更新到最新版 / 回滚上一版 | 走 GitHub Releases，无需服务器；装完重启 DSH 生效 |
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
| `contextSync` | `true` | 非新建 Capy 对话时附带当前 DSH 对话记录 + 工作区信息 |
| `review` | 见下 | DSH 验收开关：`{audit, test, acceptance, maxRounds, items:{syntax,lint,unit,build,e2e,smoke}}`，面板里改的设置优先 |
| `update` | 见下 | 自动更新：`{auto:true, autoInstall:true, intervalHours:6, repo:'dreamrooe/dsh-capy-supervisor'}`，面板里改的设置优先 |

---

## 工具表

| 工具 | 作用 | 参数 |
| --- | --- | --- |
| `capy_work` | 下发需求并等待 Capy 完成；本会话首次调用会自动新建 Capy 对话，之后复用并附带 DSH 上下文 | `request`（必填）、`steps`（字符串数组，强烈建议）、`title`、`newThread`、`framing` |
| `capy_send` | 在当前 Capy 对话里继续发消息并等待（**打回返修**、改写重试、追问、补充） | `message`（必填）、`jamId`（可选） |
| `capy_review` | **提交一轮验收结果**（DSH 调）：verdict=pass/fail、results 逐项 `{name, passed, note}`、issues 问题清单；不通过且未到最大轮次会返回「打回」，让 DSH 用 `capy_send` 返修后重新验收 | `verdict`（必填，pass/fail）、`round`、`results`、`issues` |
| `capy_status` | 查看开关、Capy 运行状态、模型/强度/上下文、验收开关、本会话的 Capy 对话与最近回复 | — |
| `capy_pitfalls` | 查询坑库 / Capy bug 清单（含现象与解法） | `keyword`（可选） |
| `capy_update` | 插件自更新（走 GitHub Releases，无需服务器）：检查 / 安装最新版 / 回滚备份 | `action`（必填：`check` / `install` / `rollback`） |

---

## HTTP 路由表（面板用）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/dsh-capy/status?sessionId=` | 返回 `{ok, version, update, enabled, settings, reviewItems, models, contextChoices, effortLabels, capy, config, current, jam, usage, last, sessions[], pitfalls[]}` |
| `POST` | `/dsh-capy/action` | 请求体 `{action: 'ping' \| 'setSettings' \| 'localize' \| 'newThread' \| 'deleteMapping' \| 'checkUpdate' \| 'installUpdate' \| 'rollbackUpdate', ...}` |

- `setSettings`：`{enabled, modelId, reasoningMode, contextMode, contextSync, review}` 任意子集；`review` 支持 `{audit, test, acceptance, maxRounds, items:{syntax,lint,unit,build,e2e,smoke}}` 的局部更新。
- `localize`：安装/修复 Capy 中文补丁（需要重启 Capy 生效）。
- `newThread`：在 Capy 新建对话并可选绑定到 `sessionId`。
- `deleteMapping`：按 `sessionId` 移除映射。
- `checkUpdate`：立即检查 GitHub Releases 最新版本，返回 `{update:{current, latest, hasUpdate, notes, pendingRestart, ...}}`。
- `installUpdate`：下载并安装最新版（自动备份旧版），返回 `{ok, upToDate, from, to, needRestart}`。
- `rollbackUpdate`：从 `%USERPROFILE%\.dsh\dsh-capy-supervisor\backups\` 恢复上一版备份。

路由带同源校验（校验 `Origin` 与 `Host` 一致），跨域请求返回 403。

---

## 已知限制

- `deepseek/deepseek-v4.1-flash-1214-ads` 的 `events/context-usage` 接口返回 `null`，该模型的上下文预算只能按模型 card 推算后通过 `compact-at` 设置。
- 走界面路径（ads 模型）时，目标对话需要出现在 Capy 侧栏，找不到会报错。
- 只支持 Windows（依赖 `Capy.exe`、CDP 和 Windows 进程管理）。
- 依赖 DSH Desktop 0.2.2-rc.5 的插件接口（`systemPrompt` / `tools` / `webServer` / 客户端插槽）。
- Capy 的拒答发生在服务端 system prompt / 模型对齐层，客户端无法绕过；插件靠「拆小步骤 + 中性措辞 + 最多 3 次改写重试」来应对。
- 单轮等待上限默认 20 分钟（`waitMs`），超时会返回超时状态而不是失败。
- 验收循环以「最大验收轮次」为上限（默认 5 轮，面板可选 3/5/8/10/15/20）：到上限仍不通过就停止循环并如实汇报，不会无限循环。
- 「同步 DSH 上下文」只读取当前对话的最近消息（最多 12 条 / 约 5000 字）与当前工作区目录 + 顶层文件清单（最多 40 项），不会读取其它会话，也不会扫描工作区深层文件。
- 验收结论由 DSH 的模型按提示词逐项给出，质量取决于当时用的模型；插件负责把开关、流程和「打回 → 重做 → 再验」的机制固定下来。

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
| **Capy 回复过快导致死等超时（1.1.3 及更早）** | 只按事件 id 判断本轮事件时，回复特别快可能漏掉已完成的 `assistant committed`，于是一直等到 20 分钟超时，期间 DSH 卡在工具调用里不理新消息。1.2.0 起用「基线最后一条事件的 createdAt」兜底，并在超时前最后再确认一次。 |
| **Capy 卡在「等待操作完成」（wait 工具卡在 waiting）** | 长命令变成后台 operation 后，完成通知可能丢失：命令早已结束、进程也没了，jam 一直是 `waiting`、十几分钟没有新事件；发一条新消息才把 `operation_completion` 冲出来。1.3.1 起 `waitTurn` 每轮读 jam 状态，`waiting` 停滞超过 3 分钟自动发一条无害的队列提醒让 Capy 对账继续（最多 3 次）。 |
| **长轮询读到旧快照（20 分钟看不到新事件）** | 同一个 URL 反复轮询，可能被中间层缓存成同一份旧响应（`lastSeen` 不前进、`lastStatus` 卡在 working），把已完成的活报成超时。1.3.1 起所有 GET 带 `_t=<时间戳>` + `Cache-Control: no-cache`。 |
| **向 ads 模型会话用 API 发消息 → Model unavailable** | DeepSeek V4.1 Flash 1214（有广告）只能在 Capy 界面里发消息；用 API（哪怕不带 model）向 idle 会话发，服务端回 `Model unavailable … runs only in threads you message from there`，会话变 failed。1.3.2 起看门狗按 jam 当前模型选通道：界面模型走界面发送，其它走 API。 |

---

## 安全与隐私

- **本地运行**：插件只在你自己的电脑上运行，只和本机的 Capy CDP（`127.0.0.1:9333`）以及 Capy 官方 API（`https://api.capy.ai`）通信。
- **不收集数据**：没有任何遥测、上报或第三方服务器。
- **token 不落盘**：登录 token 每次从本机 Capy 页面实时获取，只存在于内存中，不写入任何文件；`sessions.json` 只保存会话映射与最近回复摘要。
- **不写死个人信息**：仓库中不包含用户名、机器名、组织 id、安装路径；配置项 `orgId` / `machineName` / `capyRoot` 留空即可自动解析。
- **零第三方依赖**：只使用 Node 内置能力（`fetch` / `WebSocket` / `child_process`），没有供应链风险。
- **同源校验**：面板路由只接受同源请求，跨域返回 403。
- **不做反代，没有封号风险**：插件不逆向 Capy、不代理/中转 API、不共享或缓存账号凭据；它只是通过 CDP 驱动你本机**已登录的官方 Capy 桌面客户端**，消息走 Capy 客户端自带的免费模型（官方通道）。登录 token 每次从本机 Capy 页面实时获取、仅存内存，不落盘。
- **上下文只发你自己这台机器**：DSH 对话记录与工作区信息只通过你本机的 Capy 客户端发给 Capy，只含当前对话与工作区顶层清单，不发给任何第三方。

---

## 更新日志

### 1.3.4
- 修 **「Capy 早完事了，DSH 一直不动」的元凶：Clerk token 只有 60 秒有效期**。等待超过 1 分钟后，`waitTurn` 里轮询 `getEvents` / `getJam` 用的还是发送时取的旧 token → 全部 401（`capy/Unauthorized`），而 `checkOnce` 的 catch 把错误静默吞掉 → 轮询继续但永远拿不到新事件，一直等到 `waitMs` 超时（DSH 里 20 分钟，外部脚本 1 小时）。1.3.4 起 `waitTurn` 内部持有可变 token：遇 401 就从 Capy 页面重新 `getToken`（用页面实时取，每轮最多一次）并重试 `getJam`；`index.js` / CLI 的 `waitTurn` 调用都传了 `port`；超时日志加了 `tokenRefreshes`。
- 坑库新增 `clerk-token-expires-401`（共 27 条）。

### 1.3.3
- 面板新增按钮 **「一键打开 Capy（调试模式）」**（`POST /dsh-capy/action` → `{action:'openCapy'}`）：没开 → 以 `Capy.exe --remote-debugging-port=<cdpPort>` 启动并等 CDP 就绪；已经开着但没带调试端口（取不到 token、走不了界面）→ 结束旧进程后按调试模式重启；已带调试端口在跑 → 不动。返回 `{started, restarted, killed, output}`。

### 1.3.2
- 修 **向 ads 模型会话用 API 发消息触发 `Model unavailable`**：DeepSeek V4.1 Flash 1214（免费·有广告）只能从 Capy 界面里发消息——1.3.1 的 waiting 看门狗不分模型都走 API 队列提醒，对 ads 模型的会话会得到 `Model unavailable … runs only in threads you message from there … pick another model such as Particle-1`，会话随即变 failed。1.3.2 起看门狗按 jam 当前模型选通道：界面模型（`viaApi:false`）走界面发送（`sendThreadViaUI`），其它才走 API；`capy_work` / `capy_send` 本来就按设置里的模型分支。
- 坑库新增 `ads-model-api-send-rejected`（共 27 条）。

### 1.3.1
- 修 **Capy「wait 工具卡在 waiting」**：长命令变成后台 operation 后，Capy 的操作完成通知可能丢失——命令早已结束、进程已退出，界面却一直停在「等待」，十几分钟没有新事件（直到有外部新消息才把 `operation_completion` 冲出来）。`waitTurn` 新增看门狗：每轮都读 jam 状态，停在 `waiting` 且超过 `nudgeAfterMs`（默认 3 分钟）无新事件时，往会话队列发一条无害提醒，Capy 收到后同一秒对账并继续；最多 `maxNudges` 次（默认 3），不会刷屏，也不会打扰正在生成的 turn。
- 修 **事件/状态响应被中间层缓存**：长轮询同一个 URL 时可能 20 分钟读到同一份旧快照（`lastSeen` 不前进、`lastStatus` 卡在 working），把已完成的活报成超时。`api()` 的所有 GET 现在都带 `_t=<时间戳>` 和 `Cache-Control: no-cache`。
- 坑库新增 `capy-waiting-stall`、`events-api-stale`（共 27 条）。

### 1.3.0
- 新增 **自动更新（GitHub Releases，无需服务器）**：启动 8 秒后自动检查，之后每 6 小时查一次最新 Release；发现新版自动下载 `dsh-capy-supervisor-<ver>.zip` → 解压 → 备份旧版 → 覆盖安装，**重启 DSH 即生效**。GitHub API 被限流时自动退回 `releases.atom`。
- 新增 `lib/updater.js`（纯 Node 内置模块：fetch / zlib / fs，零依赖；自带 zip 解压，带路径穿越防护）。
- 面板新增「插件更新」区：当前版本 / 最新版本 / 上次检查时间 / 更新说明，按钮「检查更新」「立即更新到最新版」「回滚上一版」，开关「自动更新」。
- 新增工具 `capy_update`（`check` / `install` / `rollback`）；CLI 新增 `node bin\capy-cli.mjs update [--check] [--install] [--rollback]`。
- 新增设置 `settings.update = {auto, autoInstall, intervalHours, repo}`（默认全开）；面板改的设置优先。
- 更新前自动备份到 `%USERPROFILE%\.dsh\dsh-capy-supervisor\backups\v<旧版本>-<时间>`，可一键回滚。

### 1.2.1
- 免费模型新增 **GLM-5.3-Flash**（`zai/glm-5.3-flash-ads`，免费 · 有广告，走 Capy 界面切换）：面板里可选三种免费模型。
- 新增 **CLI 兜底**（`bin/capy-cli.mjs`）：有些免费 API 网关只放行内置工具名，会把插件注册的 `capy_work` / `capy_send` / `capy_review` 过滤掉（模型看不到）——这时用 pwsh 跑 `node <插件目录>\bin\capy-cli.mjs work --request "..." --step "..."` 等功能等价。
- 「同步 DSH 上下文」改为**每个 Capy 对话只发一次**（记在 `contextSentFor`），重启 / 复用旧对话不会再重复灌上下文。
- 复用映射前先确认 Capy 对话还在（`getJam`），对话被删 / 数据被清 → 自动当新任务重开，不会对死对话发消息。
- 修复：Capy 回复过快时可能漏判已完成回复、死等到 20 分钟超时（`waitTurn` 加 createdAt 时间戳兜底 + 超时前最后确认 + 超时日志）。
- 坑库新增 `fast-reply-timeout-race`（共 23 条）。

### 1.2.0
- 行为更正：总开关打开时**默认所有任务都在 Capy 完成**；只有用户明确说「在 DSH 里操作 / 用 DSH 做 / 你自己来」时才由 DSH 自己做。
- 新增 **验收开关**（面板可自由开 / 关）：代码审计、测试（总开关 + 语法检查 / 静态检查 / 单元测试 / 构建 / 端到端运行验证 / 冒烟自测 6 个细分项，逐项独立开关）、交付验收、最大验收轮次（3~20）。新增 `capy_review` 工具：DSH 逐项验收后提交结果；不通过返回「打回」，用 `capy_send` 返修后重新验收，循环到通过或达到最大轮次。
- 新增 **同步 DSH 上下文给 Capy** 开关（默认开）：非新建 Capy 对话时，把当前 DSH 对话记录（最近消息，仅当前对话）+ 工作区目录/顶层文件清单附在消息前，Capy 上手更快。
- 修复：Capy 回复过快时可能漏判已完成回复、死等到 20 分钟超时（`waitTurn` 加 createdAt 时间戳兜底 + 超时前最后确认 + 超时日志）。
- 坑库新增 `fast-reply-timeout-race`（共 23 条）。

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
