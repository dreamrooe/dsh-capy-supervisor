// dsh-capy-supervisor — Capy 桌面客户端（CDP 取登录态 + REST API + 建线程/换模型 UI 自动化）
// 仅使用 Node 内置能力（fetch / WebSocket / child_process），不引入第三方依赖。
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

export const CAPY_API = 'https://api.capy.ai';

// Capy 里免费（可被本插件调用）的模型；其它模型要额度/付费，一律拒绝。
export const FREE_MODELS = {
  'particle/particle-1': {
    id: 'particle/particle-1',
    label: 'Particle-1',
    uiName: 'Particle-1',
    provider: 'Particle',
    tag: '免费 · 无广告',
    efforts: ['low', 'medium', 'high'],
    maxEffort: 'high',
    contextWindow: 1048576,
    outputLimit: 131072,
    defaultContextTokens: 400000,
    viaApi: true,
    note: '免费、无广告；可用 API 发消息（默认，推荐）',
  },
  'deepseek/deepseek-v4.1-flash-1214-ads': {
    id: 'deepseek/deepseek-v4.1-flash-1214-ads',
    label: 'DeepSeek V4.1 Flash 1214 (Free with ads)',
    uiName: 'DeepSeek V4.1 Flash 1214',
    provider: 'DeepSeek',
    tag: '免费 · 有广告',
    efforts: ['none', 'low', 'high', 'max'],
    maxEffort: 'max',
    contextWindow: 1048576,
    outputLimit: 384000,
    defaultContextTokens: 400000,
    viaApi: false,
    note: '看广告免费；只能在 Capy 界面里用（API 直发会 400 ModelSelection.Rejected）。插件会自动在 Capy 界面里切换模型并发送。',
  },
  'zai/glm-5.3-flash-ads': {
    id: 'zai/glm-5.3-flash-ads',
    label: 'GLM-5.3-Flash (Free with ads)',
    uiName: 'GLM-5.3-Flash',
    provider: 'Z.ai',
    tag: '免费 · 有广告',
    efforts: ['low', 'high', 'max'],
    maxEffort: 'max',
    contextWindow: 1000000,
    outputLimit: 131072,
    defaultContextTokens: 400000,
    viaApi: false,
    note: '看广告免费；只能在 Capy 界面里用。插件会自动在 Capy 界面里切换模型并发送。',
  },
};

export const CONTEXT_CHOICES = [
  { value: 'max', label: '模型上限（最大）' },
  { value: 'default', label: 'Capy 默认（40 万）' },
  { value: '524288', label: '512K' },
  { value: '262144', label: '256K' },
  { value: '131072', label: '128K' },
];

export const EFFORT_LABELS = {
  none: '无',
  instant: '极速',
  minimal: '极低',
  low: '低',
  medium: '中',
  high: '高',
  xhigh: '很高',
  max: '最大',
};

export class CapyError extends Error {
  constructor(message, status, body) {
    super(message);
    this.name = 'CapyError';
    this.status = status;
    this.body = body;
  }
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function resolveReasoning(modelId, requested) {
  const spec = FREE_MODELS[modelId];
  if (!spec) {
    throw new CapyError(
      `只允许 Capy 免费模型。可选: ${Object.keys(FREE_MODELS).join(' | ')}（当前配置: ${modelId}）`,
    );
  }
  if (!requested || requested === 'max' || requested === 'maximum' || requested === '最大') {
    return spec.maxEffort;
  }
  return spec.efforts.includes(requested) ? requested : spec.maxEffort;
}

// ---------------- CDP ----------------
function cdpBase(port) {
  return `http://127.0.0.1:${port}`;
}

export async function cdpList(port, timeoutMs = 5000) {
  const res = await fetch(`${cdpBase(port)}/json/list`, { signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new CapyError(`CDP /json/list HTTP ${res.status}`, res.status);
  return await res.json();
}

export function findCapyPage(list) {
  const pages = (list || []).filter((t) => t.type === 'page' && String(t.url || '').startsWith('capy://'));
  return pages.find((p) => String(p.url).includes('/app/')) || pages[0] || null;
}

export async function cdpEval(port, expression, { timeoutMs = 60000 } = {}) {
  const list = await cdpList(port, Math.min(timeoutMs, 8000));
  const page = findCapyPage(list);
  if (!page || !page.webSocketDebuggerUrl) {
    throw new CapyError('Capy 页面未找到（CDP 没有 capy:// 页面，可能未启动或没带 --remote-debugging-port）');
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  try {
    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new CapyError('CDP 连接超时')), 8000);
      ws.addEventListener('open', () => { clearTimeout(t); resolve(); }, { once: true });
      ws.addEventListener('error', () => { clearTimeout(t); reject(new CapyError('CDP 连接失败')); }, { once: true });
    });
    const reply = await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new CapyError(`CDP 执行超时（${Math.round(timeoutMs / 1000)}s）`)), timeoutMs);
      ws.addEventListener('message', (ev) => {
        let m;
        try { m = JSON.parse(ev.data); } catch { return; }
        if (m.id === 1) { clearTimeout(t); resolve(m); }
      });
      ws.send(JSON.stringify({
        id: 1,
        method: 'Runtime.evaluate',
        params: { expression, awaitPromise: true, returnByValue: true },
      }));
    });
    if (reply.error) throw new CapyError(`CDP 错误: ${reply.error.message || JSON.stringify(reply.error)}`);
    const r = reply.result || {};
    if (r.exceptionDetails) {
      const d = r.exceptionDetails;
      throw new CapyError(`Capy 页面脚本异常: ${d.exception?.description || d.text || JSON.stringify(d).slice(0, 300)}`);
    }
    return r.result?.value;
  } finally {
    try { ws.close(); } catch { /* ignore */ }
  }
}

export async function pingCapy(port) {
  try {
    const list = await cdpList(port, 3000);
    const page = findCapyPage(list);
    return {
      ok: !!page,
      port,
      page: page ? page.url : '',
      pages: list.filter((t) => t.type === 'page').map((t) => t.url),
    };
  } catch (e) {
    return { ok: false, port, page: '', error: String(e?.message || e) };
  }
}

// ---------------- Capy 进程管理（没启动 / 启动方式不对 → 自动以正确方式启动或重启） ----------------
export function listCapyProcesses() {
  try {
    const out = execFileSync('tasklist', ['/FI', 'IMAGENAME eq Capy.exe', '/FO', 'CSV', '/NH'], {
      encoding: 'utf8',
      windowsHide: true,
      timeout: 8000,
    });
    const pids = [];
    for (const line of String(out).split(/\r?\n/)) {
      const m = /^"Capy\.exe","(\d+)"/.exec(line.trim());
      if (m) pids.push(Number(m[1]));
    }
    return pids;
  } catch {
    return [];
  }
}

export function killCapy() {
  const pids = listCapyProcesses();
  if (!pids.length) return pids;
  try {
    execFileSync('taskkill', ['/F', '/T', '/IM', 'Capy.exe'], { windowsHide: true, timeout: 15000 });
  } catch { /* ignore */ }
  return pids;
}

export async function ensureCapy(port, exePath) {
  const first = await pingCapy(port);
  if (first.ok) return { ...first, started: false, restarted: false, killed: [] };

  // 启动方式不对（Capy 在跑但没开 CDP 调试端口 / 没有 capy:// 页面）→ 结束旧进程，按正确方式重启
  const killed = killCapy();
  if (killed.length) {
    await sleep(1200);
    // 再确认一次（可能用户手动带着调试端口在重启中）
    const again = await pingCapy(port);
    if (again.ok) return { ...again, started: false, restarted: false, killed };
  }

  if (!exePath || !fs.existsSync(exePath)) {
    throw new CapyError(`Capy 未运行，且找不到 Capy.exe：${exePath}`);
  }
  try {
    const child = spawn(exePath, [`--remote-debugging-port=${port}`], { detached: true, stdio: 'ignore' });
    child.unref();
  } catch (e) {
    throw new CapyError(`启动 Capy 失败：${String(e?.message || e)}`);
  }
  for (let i = 0; i < 120; i++) {
    await sleep(500);
    const p = await pingCapy(port);
    if (p.ok) return { ...p, started: true, restarted: killed.length > 0, killed };
  }
  throw new CapyError('已尝试启动 Capy，但 CDP 端口一直未就绪（请手动打开 Capy 并确认带 --remote-debugging-port）');
}

export async function getToken(port, { tries = 24, delayMs = 500 } = {}) {
  for (let i = 0; i < tries; i++) {
    try {
      const token = await cdpEval(
        port,
        `(async () => { try { if (!window.Clerk || !window.Clerk.session) return ''; return await window.Clerk.session.getToken({ skipCache: true }); } catch (e) { return ''; } })()`,
      );
      if (token && typeof token === 'string') return token;
    } catch { /* 页面还在加载 */ }
    await sleep(delayMs);
  }
  throw new CapyError('无法从 Capy 取得登录 token（Capy 可能未登录或页面未就绪）');
}

export async function getMe(token) {
  return await api(token, '/app/me');
}

// ---------------- REST API ----------------
export async function api(token, p, { method = 'GET', body, timeoutMs = 30000 } = {}) {
  // GET 一律带时间戳穿透缓存：有些网络中间层会缓存同一个 URL 的响应，导致事件流 / 状态「冻结」不动
  // （1.3.0 及更早出现过长轮询 20 分钟一直读到同一份旧快照，实际早已完成）
  let url = CAPY_API + p;
  const isGet = String(method || 'GET').toUpperCase() === 'GET';
  if (isGet) url += (url.includes('?') ? '&' : '?') + `_t=${Date.now()}`;
  const res = await fetch(url, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
      ...(isGet ? { 'cache-control': 'no-cache', pragma: 'no-cache' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    const msg = data && typeof data === 'object'
      ? (data.message || data.error || JSON.stringify(data).slice(0, 300))
      : String(data || '').slice(0, 300);
    throw new CapyError(`Capy API ${res.status}: ${msg}`, res.status, data);
  }
  return data;
}

export async function listModels(token, orgId) {
  return await api(token, `/app/models?orgId=${encodeURIComponent(orgId)}`);
}

export async function listDevices(token, orgId) {
  return await api(token, `/app/orgs/${encodeURIComponent(orgId)}/devices`);
}

export async function listJams(token, orgId, limit = 30) {
  return await api(token, `/app/orgs/${encodeURIComponent(orgId)}/jams?limit=${limit}`);
}

export async function getJam(token, orgId, jamId) {
  return await api(token, `/app/orgs/${encodeURIComponent(orgId)}/jams/${encodeURIComponent(jamId)}`);
}

export async function getEvents(token, orgId, jamId, limit = 200) {
  return await api(
    token,
    `/app/orgs/${encodeURIComponent(orgId)}/jams/${encodeURIComponent(jamId)}/events?limit=${limit}`,
  );
}

export async function getContextUsage(token, orgId, jamId) {
  return await api(
    token,
    `/app/orgs/${encodeURIComponent(orgId)}/jams/${encodeURIComponent(jamId)}/events/context-usage`,
  );
}

export async function setCompactAt(token, orgId, jamId, compactAt) {
  return await api(
    token,
    `/app/orgs/${encodeURIComponent(orgId)}/jams/${encodeURIComponent(jamId)}/compact-at`,
    { method: 'PUT', body: { compactAt } },
  );
}

export async function sendMessage(token, orgId, jamId, text, model, delivery = 'queue') {
  return await api(token, `/app/orgs/${encodeURIComponent(orgId)}/jams/${encodeURIComponent(jamId)}/message`, {
    method: 'POST',
    body: { text, delivery, model, clientKey: crypto.randomUUID() },
    timeoutMs: 60000,
  });
}

// ---------------- 事件解析 ----------------
export function extractFinal(payload) {
  const blocks = Array.isArray(payload?.blocks) ? payload.blocks : [];
  const thinking = [];
  const tools = [];
  const texts = [];
  let final = '';
  for (const b of blocks) {
    if (!b) continue;
    if (b.type === 'thinking' && b.text) thinking.push(String(b.text));
    else if (b.type === 'text' && b.text) texts.push(String(b.text));
    else if (b.type === 'tool_use') {
      const name = b.toolName || b.name || '';
      const args = b.args || {};
      tools.push(name);
      if (name === 'message_user' && typeof args.text === 'string') {
        if (!args.state || args.state === 'final') final = args.text;
        else texts.push(args.text);
      }
    }
  }
  return { text: final || texts.join('\n').trim(), thinking: thinking.join('\n').slice(0, 4000), tools };
}

function extractError(payload) {
  if (!payload) return '';
  if (typeof payload === 'string') return payload.slice(0, 400);
  const m = payload.message || payload.error?.message || payload.error || payload.code;
  return m ? String(m).slice(0, 400) : JSON.stringify(payload).slice(0, 400);
}

// 等待 afterId 之后的一轮 Capy 回复完成；完成 = 出现 assistant committed 且 jam 连续两次为 idle
// 说明：除了按事件 id（ULID）比较，还支持用「基线最后一条事件的 createdAt」兜底判断哪些事件属于本轮——
// 避免 Capy 回复特别快时事件 id 比较出现竞态、把已经完成的回复漏掉而一直等到超时。
function eventTimeMs(it) {
  const t = Date.parse(String(it?.createdAt || ''));
  return Number.isFinite(t) ? t : 0;
}

export async function waitTurn(token, orgId, jamId, afterId, opts = {}) {
  const pollMs = Math.max(500, opts.pollMs ?? 2000);
  const waitMs = Math.max(5000, opts.waitMs ?? 600000);
  const sinceAt = Number.isFinite(Number(opts.sinceAt)) ? Number(opts.sinceAt) : 0;
  // 看门狗：Capy 的 wait 工具在 operation 完成后可能丢失唤醒（jam 一直停在 waiting 且没有任何新事件）→
  // 往会话发一条无害的队列消息，它同一秒就会对账出 operation_completion 并继续（实测有效）。
  const nudgeAfterMs = Math.max(15000, Number.isFinite(Number(opts.nudgeAfterMs)) ? Number(opts.nudgeAfterMs) : 180000);
  const maxNudges = Number.isFinite(Number(opts.maxNudges)) ? Math.max(0, Number(opts.maxNudges)) : 3;
  const nudgeText = String(opts.nudgeText || '（自动提醒）请检查未完成的操作状态并继续。');
  const started = Date.now();
  let lastSeen = '';
  let lastStatus = '';
  let lastActivityAt = Date.now();
  let activityKey = '';
  let nudges = 0;
  let lastNudgeAt = 0;
  const port = Number.isFinite(Number(opts.port)) ? Number(opts.port) : 9333;
  // Clerk token 只有 60 秒有效期！等待超过 1 分钟的轮询里旧 token 会开始 401 → 之前 getEvents 抛错被 catch 吞掉，
  // 轮询就一直「看不到新事件」直到超时（表现为 Capy 早干完了、DSH 一直不动）。遇到 401 就重新从 Capy 页面取 token。
  let tok = token;
  let tokenRefreshes = 0;
  const refreshToken = async () => {
    try { const t = await getToken(port); if (t) { tok = t; tokenRefreshes++; return true; } } catch { /* ignore */ }
    return false;
  };

  const isNew = (it) => {
    if (!afterId) return true;
    if (String(it.id) > String(afterId)) return true;
    if (sinceAt && eventTimeMs(it) > sinceAt) return true;
    return false;
  };

  const checkOnce = async () => {
    let ev;
    try { ev = await getEvents(tok, orgId, jamId, 200); }
    catch (e) {
      if (e?.status === 401) await refreshToken();
      return null;
    }
    const items = ev.items || [];
    if (items.length) lastSeen = items[items.length - 1].id;
    const newer = items.filter(isNew);
    const err = newer.find(
      (it) => it.kind === 'error' && ['committed', 'complete', 'answered'].includes(String(it.state)),
    );
    if (err) {
      return { done: true, result: { ok: false, status: 'error', error: extractError(err.payload) || 'Capy 返回 error 事件', lastEventId: lastSeen, events: items } };
    }

    // 每轮都读 jam 状态：既判完成，也给 waiting 卡死看门狗用（401 → 刷新 token 再试一次）
    let jam = null;
    try { jam = await getJam(tok, orgId, jamId); }
    catch (e) { if (e?.status === 401 && await refreshToken()) { try { jam = await getJam(tok, orgId, jamId); } catch { /* ignore */ } } }
    const st = String(jam?.status || '');
    lastStatus = st;
    const key = `${lastSeen}|${st}|${newer.length}`;
    if (key !== activityKey) { activityKey = key; lastActivityAt = Date.now(); }

    // 看门狗（只在 waiting 停滞时出手，最多 maxNudges 次；不动 working，避免打扰正在生成/执行的 turn）
    if (st === 'waiting' && nudges < maxNudges && Date.now() - lastActivityAt >= nudgeAfterMs && Date.now() - lastNudgeAt >= nudgeAfterMs) {
      try {
        // 广告模型（viaApi=false）只能从 Capy 界面发消息：用 API 发会得到
        // “Model unavailable ... runs only in threads you message from there”（会话还会变 failed）。
        // 所以按 jam 当前模型选发送通道：界面模型走 UI 自动化，其它走 API 队列消息。
        const mId = String(jam?.model?.modelId || '');
        const spec = FREE_MODELS[mId] || null;
        if (spec && spec.viaApi === false) {
          const rMode = String(jam?.model?.reasoningMode || spec.maxEffort || 'max');
          await sendThreadViaUI(opts.port ?? 9333, { jamId, text: nudgeText, uiName: spec.uiName, efforts: spec.efforts, reasoningMode: rMode });
        } else {
          await sendMessage(tok, orgId, jamId, nudgeText, undefined, 'queue');
        }
        nudges++;
        lastNudgeAt = Date.now();
        lastActivityAt = Date.now();
        try { console.warn('[dsh-capy-supervisor] waiting-stall nudge sent', JSON.stringify({ jamId, nudge: nudges, lastSeen })); } catch { /* ignore */ }
      } catch (e) {
        try { console.warn('[dsh-capy-supervisor] waiting-stall nudge failed', String(e?.message || e)); } catch { /* ignore */ }
      }
    }

    const asst = newer.filter((it) => it.kind === 'assistant' && it.state === 'committed');
    if (!asst.length) return { done: false };
    const a = asst[asst.length - 1];
    if (!(st === 'idle' || st === 'error' || st === 'failed')) return { done: false };
    await sleep(Math.min(1500, pollMs));
    let jam2 = null;
    try { jam2 = await getJam(tok, orgId, jamId); }
    catch (e) { if (e?.status === 401 && await refreshToken()) { try { jam2 = await getJam(tok, orgId, jamId); } catch { /* ignore */ } } }
    const st2 = String(jam2?.status || st);
    if (!(st2 === 'idle' || st2 === 'error' || st2 === 'failed')) return { done: false };
    const fin = extractFinal(a.payload);
    if (st2 === 'idle') {
      return {
        done: true,
        result: {
          ok: true,
          status: 'done',
          ...fin,
          model: a.payload?.model,
          stopReason: a.payload?.stopReason,
          usage: a.payload?.usage,
          assistantId: a.id,
          lastEventId: lastSeen,
          jam: jam2,
        },
      };
    }
    return {
      done: true,
      result: { ok: false, status: 'error', error: fin.text || `Capy 会话状态 ${st2}`, ...fin, lastEventId: lastSeen, jam: jam2 },
    };
  };

  while (Date.now() - started < waitMs) {
    if (opts.signal?.aborted) return { ok: false, status: 'aborted', error: '任务已被取消' };
    const r = await checkOnce();
    if (r && r.done) return r.result;
    if (Date.now() - started >= waitMs) break;
    await sleep(pollMs);
  }
  // 超时前最后再确认一次：避免刚好在最后一次轮询之后完成了回复
  const lastChance = await checkOnce().catch(() => null);
  if (lastChance && lastChance.done) return lastChance.result;
  try { console.warn('[dsh-capy-supervisor] waitTurn timeout', JSON.stringify({ jamId, afterId, lastSeen, lastStatus, nudges, tokenRefreshes })); } catch { /* ignore */ }
  return {
    ok: false,
    status: 'timeout',
    error: `等待 Capy 超时（${Math.round(waitMs / 1000)} 秒）`,
    lastEventId: lastSeen,
  };
}

// ---------------- 新建 Capy 对话（必须走 Capy 界面，才能拿到设备机器授权） ----------------
export async function createThread(port, { seedText, machineName, timeoutMs = 150000 } = {}) {
  const text = String(seedText || '你好，只回复两个字：收到');
  const pageScript = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const text = ${JSON.stringify(text)};
  const waitFor = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { const v = fn(); if (v) return v; } catch (e) {} await sleep(150); } return null; };
  const visible = (el) => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
  const findNewThread = () => {
    const a = document.querySelector('a[aria-label="新会话"]');
    if (a) return a;
    const els = Array.from(document.querySelectorAll('button,a,[role=button]')).filter((b) => (b.getAttribute('aria-label') || '') === '新会话' || (b.textContent || '').trim() === '新会话');
    return els.find((e) => e.tagName === 'A') || els[0] || null;
  };
  if (location.href.indexOf('/app/new') < 0) {
    const link = findNewThread();
    if (!link) return JSON.stringify({ ok: false, error: '找不到「新会话」按钮', href: location.href });
    link.click();
    await waitFor(() => location.href.indexOf('/app/new') >= 0, 10000);
    if (location.href.indexOf('/app/new') < 0) return JSON.stringify({ ok: false, error: '点击「新会话」后没有跳到 /app/new', href: location.href });
    await sleep(800);
  }
  const ed = await waitFor(() => document.querySelector('[contenteditable="true"]'), 12000);
  if (!ed) return JSON.stringify({ ok: false, error: '新会话页面没有输入框', href: location.href });
  ed.focus();
  try {
    const rng = document.createRange();
    rng.selectNodeContents(ed);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(rng);
  } catch (e) {}
  let inserted = false;
  try { inserted = document.execCommand('insertText', false, text); } catch (e) {}
  await sleep(400);
  if (!inserted || (ed.textContent || '').indexOf(text.slice(0, 12)) < 0) {
    ed.textContent = text;
    ed.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
  }
  await sleep(600);
  ed.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }));
  await sleep(1200);
  const useBtn = await waitFor(() => {
    const els = Array.from(document.querySelectorAll('button,[role=button]')).filter((b) => visible(b) && (b.textContent || '').trim() === 'Use this PC');
    return els.length ? els[els.length - 1] : null;
  }, 6000);
  if (useBtn) { useBtn.click(); await sleep(500); }
  const href = await waitFor(() => location.href.indexOf('/app/thread/jam_') >= 0 ? location.href : null, 45000);
  if (!href) return JSON.stringify({ ok: false, error: '没有进入新线程（URL 未变化）', href: location.href, usedPc: !!useBtn });
  const m = href.match(/\\/thread\\/(jam_[A-Za-z0-9]+)/);
  return JSON.stringify({ ok: true, jamId: m ? m[1] : '', href: href, usedPc: !!useBtn, machineName: ${JSON.stringify(String(machineName || ''))} });
})()`;
  const raw = await cdpEval(port, pageScript, { timeoutMs });
  let out;
  try { out = JSON.parse(raw); } catch { throw new CapyError(`创建 Capy 对话失败：页面返回异常 ${String(raw).slice(0, 200)}`); }
  if (!out || !out.ok || !out.jamId) throw new CapyError(`创建 Capy 对话失败：${out?.error || '未知原因'}`);
  return out;
}

// ---------------- 在 Capy 界面里换模型（含推理强度滑条）+ 发消息（ads 模型只能这样发） ----------------
export async function sendThreadViaUI(port, { jamId, text, uiName, efforts, reasoningMode, timeoutMs = 180000 }) {
  const effortList = Array.isArray(efforts) ? efforts : [];
  let targetIndex = effortList.indexOf(reasoningMode);
  if (targetIndex < 0) targetIndex = Math.max(0, effortList.length - 1);
  const pageScript = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const jamId = ${JSON.stringify(String(jamId))};
  const text = ${JSON.stringify(String(text))};
  const uiName = ${JSON.stringify(String(uiName || ''))};
  const targetIndex = ${Number(targetIndex)};
  const waitFor = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { const v = fn(); if (v) return v; } catch (e) {} await sleep(150); } return null; };

  // 1) 在侧栏点开目标对话（应用自己的路由才会切 tab/线程）
  const anchor = document.querySelector('a[href="/thread/' + jamId + '"]');
  if (!anchor) return JSON.stringify({ ok: false, error: '在 Capy 侧栏找不到该对话链接' });
  if (location.href.indexOf(jamId) < 0) {
    anchor.click();
    await waitFor(() => location.href.indexOf(jamId) >= 0, 8000);
    await sleep(900);
  }
  const ed = await waitFor(() => document.querySelector('[contenteditable="true"]'), 8000);
  if (!ed) return JSON.stringify({ ok: false, error: '找不到 Capy 输入框' });

  // 2) 模型弹窗里选模型
  if (document.querySelector('[role=dialog]')) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(300); }
  let btn = document.querySelector('[aria-label^="Model:"]');
  if (!btn) return JSON.stringify({ ok: false, error: '找不到 Capy 模型按钮' });
  const pre = btn.getAttribute('aria-label') || '';
  if (pre.indexOf(uiName) < 0) {
    btn.click();
    await sleep(1000);
    let dlg = document.querySelector('[role=dialog]');
    if (!dlg) return JSON.stringify({ ok: false, error: '模型选择弹窗没打开' });
    const its = Array.from(dlg.querySelectorAll('button,[role=option]'));
    const item = its.find((e) => (e.textContent || '').replace(/\\s+/g, ' ').indexOf(uiName) >= 0);
    if (!item) return JSON.stringify({ ok: false, error: '弹窗里找不到模型 ' + uiName });
    item.click();
    await sleep(1300);
  }

  // 3) 推理强度滑条拉到目标档位
  if (document.querySelector('[role=dialog]')) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(300); }
  btn = document.querySelector('[aria-label^="Model:"]');
  if (!btn) return JSON.stringify({ ok: false, error: '模型按钮消失' });
  btn.click();
  await sleep(1100);
  let dlg2 = document.querySelector('[role=dialog]');
  if (!dlg2) {
    btn = document.querySelector('[aria-label^="Model:"]');
    if (btn) btn.click();
    await sleep(1100);
    dlg2 = document.querySelector('[role=dialog]');
  }
  if (dlg2) {
    const sl = dlg2.querySelector('[role=slider][aria-label="推理"]') || dlg2.querySelector('[role=slider]');
    if (sl) {
      let now = Number(sl.getAttribute('aria-valuenow') || 0);
      sl.focus();
      let guard = 0;
      while (now !== targetIndex && guard < 10) {
        const key = targetIndex > now ? 'ArrowRight' : 'ArrowLeft';
        const code = targetIndex > now ? 39 : 37;
        sl.dispatchEvent(new KeyboardEvent('keydown', { key: key, code: key, keyCode: code, which: code, bubbles: true, cancelable: true }));
        await sleep(420);
        const cur = Number(sl.getAttribute('aria-valuenow') || now);
        guard++;
        if (cur === now) break;
        now = cur;
      }
    }
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sleep(400);
  }
  btn = document.querySelector('[aria-label^="Model:"]');
  const label = btn ? (btn.getAttribute('aria-label') || '') : '';
  if (label.indexOf(uiName) < 0) return JSON.stringify({ ok: false, error: '模型没能切到 ' + uiName + '（当前: ' + label + '）' });

  // 4) 输入并发送
  ed.focus();
  try {
    const rng = document.createRange();
    rng.selectNodeContents(ed);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(rng);
  } catch (e) {}
  let inserted = false;
  try { inserted = document.execCommand('insertText', false, text); } catch (e) {}
  await sleep(400);
  if (!inserted || (ed.textContent || '').indexOf(text.slice(0, 12)) < 0) {
    ed.textContent = text;
    ed.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
  }
  await sleep(700);
  ed.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }));
  await sleep(800);
  return JSON.stringify({ ok: true, label: label, pre: pre });
})()`;
  const raw = await cdpEval(port, pageScript, { timeoutMs });
  let out;
  try { out = JSON.parse(raw); } catch { throw new CapyError(`界面发送失败：页面返回异常 ${String(raw).slice(0, 200)}`); }
  if (!out || !out.ok) throw new CapyError(`界面发送失败：${out?.error || '未知原因'}`);
  return out;
}

// ---------------- Capy 汉化（纯 Node：使用插件自带 assets/capy-zh.js，不依赖 Python） ----------------
const PLUGIN_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function bundledZhFile() {
  return path.join(PLUGIN_DIR, 'assets', 'capy-zh.js');
}

export function localize({ capyRoot }) {
  const renderer = path.join(String(capyRoot || ''), 'resources', 'renderer');
  const shell = path.join(renderer, '_shell.html');
  const src = bundledZhFile();
  if (!fs.existsSync(shell)) throw new CapyError(`找不到 Capy 的 _shell.html：${shell}`);
  if (!fs.existsSync(src)) throw new CapyError(`插件自带汉化文件缺失：${src}`);
  const dst = path.join(renderer, 'capy-zh.js');
  fs.copyFileSync(src, dst);
  const html = fs.readFileSync(shell, 'utf8');
  let injected = false;
  if (!html.includes('capy-zh.js')) {
    const idx = html.toLowerCase().lastIndexOf('</head>');
    if (idx < 0) throw new CapyError('_shell.html 里没有 </head>');
    const next = html.slice(0, idx) + '<script src="/capy-zh.js"></script>' + html.slice(idx);
    fs.writeFileSync(shell, next, 'utf8');
    injected = true;
  }
  return { ok: true, injected, output: injected ? `已注入并安装 ${dst}` : `已安装 ${dst}（标签已存在）` };
}
