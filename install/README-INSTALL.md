# dsh-capy-supervisor 1.2.0 安装说明（其他电脑通用）

DSH 监工 Capy 插件：DSH 拆解需求 → 交给本机 Capy 桌面应用干活；面板可开关（开=Capy 干活 / 关=DSH 干活）、选免费模型、思考强度、上下文；每个 DSH 新对话自动新开一个 Capy 对话；内置坑库与 Capy 汉化。

## 前置条件

1. 已安装 **DSH Desktop** 并至少启动过一次（会生成 `%USERPROFILE%\.dsh\profiles\desktop`）。
2. 已安装 **Capy** 桌面应用并已登录（默认在 `%LOCALAPPDATA%\Programs\Capy\Capy.exe`，装到别处也能自动找 `C:\Program Files\Capy`）。
3. 不需要 Python；汉化文件已随包附带（`dsh-capy-supervisor\assets\capy-zh.js`）。

## 安装（二选一）

### 方法 A：一键脚本（推荐）

1. 把整个 zip 解压到任意目录（例如 `D:\dsh-capy-supervisor-1.2.0\`）。
2. 双击 `install.bat`（会调用 `install.ps1`，自动复制插件并修改 profile 的 `package.json`；会先备份 `package.json`）。
   - 手动执行：`powershell -NoProfile -ExecutionPolicy Bypass -File install.ps1`
   - profile 不在默认位置：`powershell -NoProfile -ExecutionPolicy Bypass -File install.ps1 -ProfileDir "D:\path\to\profile"`
3. **完全退出 DSH Desktop 再重新打开**（重启后生效）。
4. 侧栏出现「Capy」图标 → 打开面板：总开关、模型、思考强度、上下文。

### 方法 B：手动安装

1. 把 `dsh-capy-supervisor` 整个文件夹复制到
   `%USERPROFILE%\.dsh\profiles\desktop\node_modules\dsh-capy-supervisor`
2. 编辑 `%USERPROFILE%\.dsh\profiles\desktop\package.json`：
   - `dependencies` 里加：`"dsh-capy-supervisor": "file:…/node_modules/dsh-capy-supervisor"`
   - `dsh.profile.bundles` 里加：`"dsh-capy-supervisor"`
3. 重启 DSH Desktop。

## 卸载

双击 `uninstall.bat`（或执行 `uninstall.ps1`），会删除插件目录并从 `package.json` 移除依赖与 bundle，重启 DSH 生效。

## 安装后检查

- DSH 侧栏有「Capy」图标，面板顶部显示版本 `v1.2.0`。
- 面板「Capy 连接」显示「运行中 · CDP 9333」；若没显示，点「检测 Capy」，插件会自动以 `--remote-debugging-port=9333` 启动/重启 Capy。
- DSH 新开对话直接提需求即可（开关打开时，DSH 会把活交给 Capy）。
- 第一次用面板的「汉化 Capy」后需要重启 Capy 才生效（`_shell.html` 注入需要重启加载）。

## 可移植性说明

- 不写死用户名 / 机器名 / 组织 id：
  - `machineName` 留空 → 自动用本机计算机名（Capy 设备名就是 Windows 计算机名）
  - `orgId` 留空 → 自动从 Capy `/app/me` 的 `preferredOrgId` 解析
  - `capyRoot` / `capyExe` 留空 → 自动在 `%LOCALAPPDATA%\Programs\Capy`、`C:\Program Files\Capy` 查找
- 只需要：该电脑上的 Capy 已登录（同一个或任意 Capy 账号都行，组织 id 会自动解析）。
- Capy 必须以 `--remote-debugging-port=9333` 运行；插件检测不到 CDP 时会自动结束再以正确方式重启 Capy。

## 配置项（cordis.patch.yml，随包附带，一般不用改）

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
```

面板里改的设置保存在 `%USERPROFILE%\.dsh\dsh-capy-supervisor\sessions.json` 的 `settings` 字段，优先级高于上面的默认值。


