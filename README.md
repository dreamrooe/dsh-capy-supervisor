# dsh-capy-supervisor — DSH 监工 Capy

把「在 DSH 里提需求 → 实际由本机 Capy 桌面应用干活」做成一个 DSH 插件：DSH 负责拆解、下发、监工、验收，Capy 负责在本机（Capy 设备机器）上真正动手。

- 版本：1.3.0（DSH Desktop 0.2.2-rc.5，profile `desktop`）
- 安装：见随包 `README-INSTALL.md`（解压后双击 `install.bat`）
- 状态 / 设置：`%USERPROFILE%\.dsh\dsh-capy-supervisor\sessions.json`（`sessions` 会话映射 + `settings` 面板设置）

## 面板（DSH 侧栏「Capy」图标）

1. **总开关**：开 = **默认所有任务都在 Capy 完成**；只有用户明确说「在 DSH 里操作 / 用 DSH 做 / 你自己来」时才由 DSH 自己做；关 = DSH 自己干活（`capy_work` / `capy_send` 直接报错拒绝）。开关存在 `settings.enabled`，立即生效，无需重启。
2. **验收开关**（可自由开 / 关）：代码审计、测试（总开关 + 细分到每一项：语法检查 / 静态检查 lint / 单元测试 / 构建 / 端到端运行验证 / 冒烟自测，逐项独立开关）、交付验收、最大验收轮次（3~20 轮）。DSH 逐项验收并调用 `capy_review` 提交；不通过返回「打回」，用 `capy_send` 返修后重新验收，直到通过或到最大轮次。
3. **同步 DSH 上下文给 Capy**（默认开）：非新建 Capy 对话时，把当前 DSH 对话记录（最近消息，仅当前对话）+ 工作区目录 / 顶层文件清单附在消息前，让 Capy 更快进入状态。
2. **模型**（仅免费）：
   - `particle/particle-1`：免费·无广告，走 API 发送（默认）
   - `deepseek/deepseek-v4.1-flash-1214-ads`：免费·有广告，只能在 Capy 界面里发 → 插件会自动在 Capy 界面里切模型、拉推理强度滑条并发送
3. **思考强度**：`最大（模型最高档）` 或该模型支持的具体档位（particle-1：low/medium/high；1214-ads：none/low/high/max）。
4. **上下文**：`模型上限（最大）` / `Capy 默认（40 万）` / 512K / 256K / 128K。
   - 通过 Capy 的 `PUT /jams/{jamId}/compact-at` 设置每线程的 compact 阈值（token 数）；
   - 「模型上限」会预留模型的 output 额度（particle-1：1048576−131072 = 917504；1214-ads：1048576−384000 = 663176）。
5. 按钮：刷新状态 / 新建 Capy 对话 / 汉化 Capy / 检测 Capy。
6. **插件更新**（GitHub Releases，无需服务器）：显示当前/最新版本、上次检查时间；按钮「检查更新 / 立即更新到最新版 / 回滚上一版」；开关「自动更新」（默认开，启动 8 秒后查一次，之后每 6 小时查一次，有新版自动安装，重启 DSH 生效）。
6. 会话映射表（DSH 会话 id ↔ Capy jamId，可移除映射）与坑库搜索。

## 自动启动 / 修复 Capy

每次工具调用前都会检查 Capy：

- CDP（`127.0.0.1:9333`）正常且存在 `capy://` 页面 → 直接用；
- 不可用 → 结束现有 `Capy.exe` 进程，再以 `Capy.exe --remote-debugging-port=9333` 启动，轮询等 CDP 就绪（最长 60 秒），并等登录态（Clerk token）就绪。

## 工具

| 工具 | 作用 | 关键参数 |
| --- | --- | --- |
| `capy_work` | 下发需求并等待 Capy 完成（首次自动新建 Capy 对话；之后复用并附带 DSH 上下文） | `request`（必填）、`steps`（强烈建议）、`title`、`newThread`、`framing` |
| `capy_send` | 在当前 Capy 对话继续发消息并等待（打回返修 / 改写重试 / 追问） | `message`（必填）、`jamId`（可选） |
| `capy_review` | 提交一轮验收结果（pass/fail + 逐项 results + issues）；不通过且未到最大轮次返回「打回」 | `verdict`（必填）、`round`、`results`、`issues` |
| `capy_status` | 开关、Capy 状态、模型/强度/上下文、验收开关、本会话 Capy 对话与最近回复 | — |
| `capy_pitfalls` | 坑库 / Capy bug 清单 | `keyword`（可选） |
| `capy_update` | 插件自更新（GitHub Releases）：`check` / `install` / `rollback` | `action`（必填） |

## 路由（面板用）

- `GET /dsh-capy/status?sessionId=` → `{ok, version, enabled, settings, models, contextChoices, effortLabels, capy, config, current, jam, usage, last, sessions[], pitfalls[]}`
- `POST /dsh-capy/action` → `{action: 'ping' | 'setSettings' | 'localize' | 'newThread' | 'deleteMapping' | 'checkUpdate' | 'installUpdate' | 'rollbackUpdate', ...}`

## 可移植性（换电脑不用改配置）

- `orgId` 留空 → 自动从 Capy `/app/me` 的 `preferredOrgId` 解析
- `machineName` 留空 → 自动用本机 `os.hostname()`（Capy 设备名就是 Windows 计算机名）
- `capyRoot` / `capyExe` 留空 → 自动在 `%LOCALAPPDATA%\Programs\Capy`、`C:\Program Files\Capy`、`C:\Program Files (x86)\Capy` 查找
- 汉化文件随插件附带（`assets/capy-zh.js`），纯 Node 复制 + 注入 `_shell.html`，不需要 Python
- 只需要那台电脑上的 Capy 已登录

## 配置（`cordis.patch.yml`，随包附带，一般不用改）

```yaml
- insert:
    - id: dsh-capy-supervisor
      name: dsh-capy-supervisor
      inject: [systemPrompt, tools]
      config:
        enabled: true
        orgId: ""
        machineName: ""
        modelId: particle/particle-1
        reasoningMode: max
        contextMode: max
        cdpPort: 9333
        capyRoot: ""
        capyExe: ""
        autoLocalize: true
```

面板里改的设置保存在 `%USERPROFILE%\.dsh\dsh-capy-supervisor\sessions.json` 的 `settings` 字段，优先级高于上面的默认值。

## 自动更新（GitHub Releases）

- 配置：`settings.update = {auto:true, autoInstall:true, intervalHours:6, repo:'dreamrooe/dsh-capy-supervisor'}`（面板里改优先）。
- 检查：启动 8 秒后一次，之后每 30 分钟看是否到期（默认 6 小时一次）；GitHub API 失败/限流时自动退回 `releases.atom`。
- 安装：下载 `dsh-capy-supervisor-<ver>.zip` → 纯 Node 解压 → 备份旧版到 `%USERPROFILE%\.dsh\dsh-capy-supervisor\backups\v<旧版本>-<时间>` → 覆盖插件目录 → 重启 DSH 生效。
- 手动：面板按钮 / `capy_update` 工具 / `node bin\capy-cli.mjs update [--check|--install|--rollback]`。

## 生效与排障

- 改完 `lib/*.js` / `client.js` 需要：复制到 `profile\node_modules\dsh-capy-supervisor` → **重启 DSH**（运行中的 DSH 不会重新加载已加载模块）。
- 刷新页面即可看到新面板（Ctrl+R）。
- 修改 profile 的 `package.json` 必须写 **无 BOM 的 UTF-8**（Windows PowerShell 5.1 的 `Set-Content -Encoding UTF8` 会写 BOM，DSH 的 `JSON.parse` 会崩）；本插件 1.1.3 的安装/卸载脚本已改为 `UTF8Encoding($false)` 写入。

## 已知限制

- ads 模型的 `events/context-usage` 接口返回 `null`，该模型的上下文预算只能按模型 card 推算后通过 `compact-at` 设置。
- 界面路径（ads 模型）要求目标对话出现在 Capy 侧栏；找不到会报错。
