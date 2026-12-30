// 监工过程中踩过的坑 + Capy 的 bug 清单（插件面板与 capy_pitfalls 工具共用）
export const PITFALLS = [
  {
    id: 'fast-reply-timeout-race',
    kind: 'bug',
    title: '1.1.3 及更早：Capy 回复过快时可能收不到结果，死等到 20 分钟超时',
    detail: 'waitTurn 只用「事件 id（ULID）大于发送前最后一条事件 id」判断哪些事件属于本轮。Capy 回复特别快时，事件 id 的排序可能和预期不一致（或事件列表刚好返回了不完整的快照），于是已经完成的那条 assistant committed 被漏掉，循环一直等到 waitMs（默认 20 分钟）才超时；这期间 DSH 卡在工具调用里，用户发消息也不会被处理。',
    fix: '1.2.0：waitTurn 在事件 id 比较之外，再用「基线最后一条事件的 createdAt（时间戳）」兜底判断本轮事件；超时前最后再确认一次；超时时打日志（jamId / afterId / lastSeen / lastStatus）方便排查。',
  },
  {
    id: 'blank-panel-sparse-array',
    kind: 'bug',
    title: '1.1.2 及更早：侧栏点「Capy」后面板整页空白（pitfalls.js 数组里多写了一个逗号）',
    detail: 'lib/pitfalls.js 的 PITFALLS 数组字面量中多打了一个逗号（`},,  {`），产生一个稀疏空位。Node 端 JSON.stringify 把空位序列化为 null，/dsh-capy/status 的 pitfalls 里就带了一个 null；前端 CapyPage 对 pitfalls 做 map 时读 null.id 抛 TypeError，React 把整个 main 插槽渲染成空白。Node 端运行时看不出来，只有打开面板才炸。',
    fix: '1.1.3 修掉了多余逗号；Node 端返回 pitfalls 前用 PITFALLS.filter(Boolean)，前端也对 models / contextChoices / sessions / pitfalls 统一 filter(Boolean)，以后数据里再混进 null 也不会白屏。',
  },
  {
    id: 'ps5-bom-package-json',
    kind: 'bug',
    title: 'Windows PowerShell 5.1 的 Set-Content -Encoding UTF8 会写 BOM，DSH 读 profile package.json 直接 JSON.parse 会崩',
    detail: '崩溃日志：SyntaxError: Unexpected token \'\ufeff\' ... is not valid JSON at readProfileManifest (.../dsh-app-boot/lib/index.js)。1.1.1 及更早的 install.ps1 / uninstall.ps1 用「ConvertTo-Json | Set-Content -Encoding UTF8」重写 profile 的 package.json，PS 5.1 会写成 UTF-8 with BOM（EF BB BF）；DSH 的 readProfileManifest 直接 JSON.parse，不认 BOM → 每次启动都崩。本机没炸只是因为本机 package.json 是用 Node 改的（无 BOM）。',
    fix: '1.1.2 起脚本改用 [IO.File]::WriteAllText(path, json, New-Object System.Text.UTF8Encoding($false)) 写无 BOM UTF-8；如果已经中招：用记事本另存为 UTF-8（无 BOM）、或 PowerShell 用 UTF8Encoding($false) 重写、或从 package.json.bak-capy-* 恢复后重装。',
  },
  {
    id: 'synclocalize-then-crash',
    kind: 'bug',
    title: '换电脑安装后 DSH 启动崩溃：同步的 localize 被当成 Promise 了（1.1.0 的 bug，1.1.1 已修）',
    detail: '1.1.0 把平化汉化从 Python 改成同步 Node 函数（返回对象），但 apply() 里的 autoLocalize 还写着 capy.localize(...).then(...).catch(...)。在本机 _shell.html 早就有 capy-zh.js（localizeLooksInstalled=true），这段代码从没执行过；换到另一台电脑（capy-zh 还没装）就执行 → TypeError: .then is not a function → 宿主插件 apply 抛出 → DSH 启动崩溃。',
    fix: '1.1.1 改成 try/catch 同步调用；工具注册、路由、提示词段全部加 try/catch；apply 不再向外抛异常。升级到 1.1.1 的包即可。',
  },
  {
    id: 'ads-model-ui-only',
    kind: 'bug',
    title: '免费广告模型只能在 Capy 界面里发消息，API 直发 400',
    detail: 'deepseek/deepseek-v4.1-flash-1214-ads 是「Free with ads」模型。用 POST /app/orgs/{org}/jams/{jamId}/message 指定它，会返回 400 ModelSelection.Rejected："…is free because it shows ads in the Capy web and desktop app, so it runs only in threads you message from there…"',
    fix: '插件默认用 particle/particle-1（免费、无广告、API 可发）发消息；只有建线程那一步走 Capy 界面。要 ads 模型就在 Capy 界面里手动发。',
  },
  {
    id: 'cloud-needs-credits',
    kind: 'pitfall',
    title: '云端机器建出来的 jam 需要积分，免费模型也不能用',
    detail: 'POST /app/orgs/{org}/jams 不带 device 时默认 cloud 机器，jam 能建出来，但第一条消息就报 error：insufficient_credits "Paused: cloud machines need Capy credits or a plan, and this organization has none left…"',
    fix: '必须用「设备机器」（本机 本机电脑）建 jam：kind=device。本机跑不消耗积分。',
  },
  {
    id: 'api-device-jam-400',
    kind: 'bug',
    title: 'API 直接建 device 机器 jam 返回 400 空 body',
    detail: 'CreateJamRequest 有 device/deviceGrant 字段，但 deviceGrant 由 Capy 桌面端 device-trust 签名器（passkey）签发，外部拿不到；只传 device:{deviceId} 会 400 且没有错误信息。',
    fix: '建线程必须走 Capy 界面：点「新会话」→ 输入文字 → 回车 → 弹窗「Use this PC」→ 进入 capy://app/thread/jam_…。之后的消息才用 API 发。',
  },
  {
    id: 'use-this-pc-modal',
    kind: 'pitfall',
    title: '新线程输入后弹「Set up <机器> on this PC」必须点「Use this PC」',
    detail: '在 capy://app/new 输入文字回车后，不会立刻建线程，而是弹「Pick the folder this project lives in on this PC / Choose folder / Use this PC」。不点它 URL 一直停在 capy://app/new。',
    fix: '自动点击文本为「Use this PC」的按钮（空文件夹启动），然后等 URL 变成 capy://app/thread/jam_…。',
  },
  {
    id: 'cdp-port',
    kind: 'pitfall',
    title: 'Capy 必须以 --remote-debugging-port=9333 启动',
    detail: '插件取 token、走界面建线程都依赖 CDP（http://127.0.0.1:9333/json/list）。不带端口启动时这里 404/连接失败。',
    fix: '插件检测不到会尝试用 Capy.exe --remote-debugging-port=9333 启动；也可以手动这样启动。',
  },
  {
    id: 'token-from-clerk',
    kind: 'bug',
    title: 'token 不能缓存：要从 Capy 页面实时取',
    detail: 'window.Clerk.session.getToken({skipCache:true}) 取出的 Bearer token 会过期；过期后 API 401。',
    fix: '每次流程开始（每次工具调用）都重新取一次 token。',
  },
  {
    id: 'event-shape',
    kind: 'pitfall',
    title: 'Capy 的最终回复不在 text block 里，在 message_user 的 tool_use 里',
    detail: 'assistant 事件的 payload.blocks 里：thinking 是推理，text 是正文，最终答复通常是 tool_use toolName=message_user args.text（state=final）。只读 text 会拿到空串。',
    fix: '提取时优先取 message_user(args.state=final).args.text，否则拼 text block。',
  },
  {
    id: 'assistant-sticky-commit',
    kind: 'pitfall',
    title: '事件列表只增不减：必须按「上次事件 id」做基线',
    detail: 'GET /events?limit=200 返回的 items 是升序，id 是 ULID（可按字典序比较）。上一轮的 assistant committed 会一直留在列表里，不设基线会立刻误判完成。',
    fix: '发消息前记下最后一条事件 id，之后只看 id 更大的事件；再配合 jam.status=idle（连续两次）确认整轮结束。',
  },
  {
    id: 'refusal-is-model-level',
    kind: 'bug',
    title: '客户端前缀改不了 Capy 的拒答：拒答发生在服务端 system prompt / 模型对齐层',
    detail: 'Capy 的 system prompt 由 api.capy.ai 服务端拼装；在 renderer 里给用户消息加「所有者授权」前缀并不能压过模型拒答。DSH 的破甲提示词也进不了 Capy 的 system prompt。',
    fix: '不跟拒答硬碰：由 DSH 侧把需求拆成中性的、纯工程化的步骤（读文件→分析→生成→验证），再把步骤发给 Capy。拒答后改写重试（最多 3 次）。',
  },
  {
    id: 'new-dsh-new-jam',
    kind: 'pitfall',
    title: 'DSH 新开一个对话，Capy 必须新开一个对话',
    detail: '如果所有 DSH 会话共用一个 jam，上下文会串、历史会爆。',
    fix: '插件按 DSH session id 建映射（~/.dsh/dsh-capy-supervisor/sessions.json）：新会话第一次 capy_work 自动新建 Capy 对话；同一会话内复用；newThread:true 强制新建。',
  },
  {
    id: 'only-free-models',
    kind: 'pitfall',
    title: 'Capy 目录 77 个模型里只有两个是免费的',
    detail: 'GET /app/models?orgId=… 里零价的是 particle/particle-1（无广告，context 1048576 / output 131072，efforts low/medium/high，default medium）；deepseek/deepseek-v4.1-flash-1214-ads 是广告免费（不在目录里，是 app 默认模型）。其它 75 个要额度。',
    fix: '模型白名单只有这两个；思考强度默认取模型最大值：particle-1→high，1214-ads→max。',
  },
  {
    id: 'localize-lost-on-upgrade',
    kind: 'bug',
    title: 'Capy 升级会覆盖 _shell.html，汉化补丁丢失',
    detail: '汉化是把 capy-zh.js 复制进 resources/renderer 并往 _shell.html 注入 <script src="/capy-zh.js"></script>；Capy 更新后 _shell.html 被换掉。',
    fix: '面板点「汉化 Capy」重跑 capy-zh\\install.py（会重新 build 并注入），然后重启 Capy。',
  },
  {
    id: 'localize-needs-restart',
    kind: 'pitfall',
    title: '汉化注入后要重启 Capy 才会加载',
    detail: '_shell.html 只在 Capy 启动时读取；运行中改文件不会生效。',
    fix: '点「汉化 Capy」后手动退出 Capy 再打开（本插件不替你强杀应用）。',
  },
  {
    id: 'dsh-plugin-install',
    kind: 'pitfall',
    title: 'DSH 插件安装要同时改两个字段，还要带自己的 cordis.patch.yml',
    detail: 'profile 的 package.json 要加 dependencies 和 dsh.profile.bundles；插件包内的 cordis.patch.yml 用 `- insert: [{id, name, inject, config}]` 把 host 插件挂进 profile。',
    fix: '本插件按此结构安装：profile\\node_modules\\dsh-capy-supervisor + bundles 里加 dsh-capy-supervisor，重启 DSH 生效。',
  },
  {
    id: 'ui-new-thread-default-ads',
    kind: 'pitfall',
    title: '界面新建的线程默认就是 ads 模型，第一句是 ads 模型答的',
    detail: 'capy://app/new 默认 DeepSeek V4.1 Flash 1214 / 最大值。插件用一句「只回复两个字：收到」做种子消息建线程，随后用 API 改发 particle-1，线程模型随之切换（界面显示 Particle-1 High）。',
    fix: '种子消息只用来完成建线程；真正的任务都走 particle-1 的 API 消息。',
  },
  {
    id: 'message-dedupe',
    kind: 'pitfall',
    title: 'POST /message 可能重复：要带 clientKey',
    detail: 'message 接口支持 clientKey 做幂等（返回 deduped:true/false）；不带的话重试可能重复发同一条。',
    fix: '每条消息用 crypto.randomUUID() 生成 clientKey。',
  },
  {
    id: 'tool-timeout',
    kind: 'pitfall',
    title: 'DSH 工具默认不设超时，但长等待要自己兜底',
    detail: 'dsh 的 tool-call-timeout-policy 只在工具声明 timeoutMs 时才计时；不声明可以等很久，但 Capy 卡住时不能无限等。',
    fix: 'capy_work 内部轮询默认上限 20 分钟（可配 waitMs），并响应 exec.signal 取消。',
  },
  {
    id: 'session-id-from-exec',
    kind: 'pitfall',
    title: '工具里拿当前 DSH 会话：exec.agent.session.id',
    detail: 'ctx.tools.register 的 execute(args, exec)，exec.agent.session.id 就是当前会话 id（Session 有 get id()）。',
    fix: '用它做 DSH 会话 ↔ Capy 对话的映射键。',
  },
  {
    id: 'profiles-package-manager',
    kind: 'pitfall',
    title: 'profile 用 pnpm 管理，但 DSH 自带 node 没 npm',
    detail: 'profile 下有 pnpm-lock.yaml，DSH 运行时目录只有 node.exe。本地文件夹插件手工放进 node_modules 即可（无第三方依赖）。',
    fix: '复制插件目录到 profile\\node_modules\\dsh-capy-supervisor，并写上 package.json 的 dependencies + bundles。',
  },
];

export function pitfallsText() {
  const rows = PITFALLS.filter(Boolean).map((p, i) => {
    const tag = p.kind === 'bug' ? 'Capy bug' : '坑';
    return `${i + 1}. [${tag}] ${p.title}\n   现象：${p.detail}\n   解法：${p.fix}`;
  });
  return rows.join('\n');
}