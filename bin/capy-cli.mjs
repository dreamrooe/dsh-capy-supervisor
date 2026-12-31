#!/usr/bin/env node
// dsh-capy-supervisor CLI —— 当 DSH 的模型看不到 capy_* 工具（例如某些免费网关会过滤自定义工具名）时，
// 可以在 pwsh 里直接调用插件：
//   node <插件目录>\bin\capy-cli.mjs work --request "需求" --step "步骤1" --step "步骤2" [--title "..."] [--new-thread] [--session <id>|auto]
//   node <插件目录>\bin\capy-cli.mjs send --message "打回/补充" [--session <id>|auto]
//   node <插件目录>\bin\capy-cli.mjs review --verdict pass|fail --result "项|true|证据" --issue "问题" [--round N] [--session ...]
//   node <插件目录>\bin\capy-cli.mjs status
//   node <插件目录>\bin\capy-cli.mjs pitfalls [--keyword x]
//   node <插件目录>\bin\capy-cli.mjs update [--check] [--install] [--rollback]    ← 自动更新（GitHub Releases）
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import * as capy from '../lib/capy.js';

const PLUGIN_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const argv = process.argv.slice(2);
const cmd = String(argv[0] || '').trim();

function opt(name) {
  const i = argv.indexOf('--' + name);
  if (i < 0) return '';
  const v = argv[i + 1];
  return v !== undefined && !String(v).startsWith('--') ? String(v) : '';
}
function opts(name) {
  const out = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--' + name && argv[i + 1] !== undefined && !String(argv[i + 1]).startsWith('--')) out.push(String(argv[i + 1]));
  }
  return out;
}
function flag(name) { return argv.includes('--' + name); }

const REVIEW_TEST_ITEMS = [
  { id: 'syntax', label: '语法检查' }, { id: 'lint', label: '静态检查（lint）' }, { id: 'unit', label: '单元测试' },
  { id: 'build', label: '构建' }, { id: 'e2e', label: '端到端 / 运行验证' }, { id: 'smoke', label: '冒烟 / 自测脚本' },
];

function homeDir() { return process.env.DSH_HOME || path.join(os.homedir(), '.dsh'); }
function stateFile() { return path.join(homeDir(), 'dsh-capy-supervisor', 'sessions.json'); }
function loadState() { try { return JSON.parse(fs.readFileSync(stateFile(), 'utf8')); } catch { return { sessions: {}, settings: {} }; } }
function saveState(st) { try { fs.mkdirSync(path.dirname(stateFile()), { recursive: true }); fs.writeFileSync(stateFile(), JSON.stringify(st, null, 1), 'utf8'); } catch { /* ignore */ } }

function settings() {
  const st = loadState();
  const s = st.settings || {};
  return {
    modelId: capy.FREE_MODELS[s.modelId] ? s.modelId : 'particle/particle-1',
    reasoningMode: s.reasoningMode || 'max',
    cdpPort: 9333,
    waitMs: 1200000,
    review: s.review || {},
  };
}

function autoSession() {
  try {
    const root = path.join(homeDir(), 'sessions');
    let best = ''; let bestTime = 0;
    for (const d of fs.readdirSync(root)) {
      const dp = path.join(root, d);
      if (!fs.statSync(dp).isDirectory()) continue;
      for (const s of fs.readdirSync(dp)) {
        try { const t = fs.statSync(path.join(dp, s, 'session.v4.jsonl.zstd')).mtimeMs; if (t > bestTime) { bestTime = t; best = s; } } catch { /* ignore */ }
      }
    }
    return best;
  } catch { return ''; }
}

function sessionKey() {
  let s = opt('session');
  if (!s || s === 'auto') s = process.env.DSH_SESSION_ID || autoSession() || 'cli-default';
  return s;
}

function capyExe() {
  const cands = [path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Capy', 'Capy.exe'), 'C:\\Program Files\\Capy\\Capy.exe'];
  for (const c of cands) { try { if (fs.existsSync(c)) return c; } catch { /* ignore */ } }
  return cands[0];
}

async function ctx() {
  const s = settings();
  const st = loadState();
  const sid = sessionKey();
  await capy.ensureCapy(s.cdpPort, capyExe());
  const token = await capy.getToken(s.cdpPort);
  const me = await capy.getMe(token);
  const orgId = me?.preferences?.preferredOrgId || me?.preferredOrgId || '';
  return { s, st, sid, token, orgId };
}

async function ensureJam(c, forceNew) {
  let rec = c.st.sessions[c.sid];
  if (rec?.jamId && !forceNew) {
    try { await capy.getJam(c.token, c.orgId, rec.jamId); return rec; } catch { /* jam gone → new thread */ }
  }
  const created = await capy.createThread(c.s.cdpPort, { seedText: '你好，只回复两个字：收到', machineName: os.hostname(), timeoutMs: 150000 });
  const now = new Date().toISOString();
  rec = { jamId: created.jamId, createdAt: now, updatedAt: now, title: '', turns: [] };
  c.st.sessions[c.sid] = rec; saveState(c.st);
  try {
    const seed = await capy.waitTurn(c.token, c.orgId, rec.jamId, '', { pollMs: 2000, waitMs: 180000 });
    if (seed?.jam?.title) { rec.title = seed.jam.title; saveState(c.st); }
  } catch { /* ignore */ }
  return rec;
}

async function sendWait(c, jamId, text) {
  const spec = capy.FREE_MODELS[c.s.modelId];
  const before = await capy.getEvents(c.token, c.orgId, jamId, 200).catch(() => ({ items: [] }));
  const items = before.items || [];
  const afterId = items.length ? items[items.length - 1].id : '';
  let sinceAt = 0;
  for (const it of items) { const t = Date.parse(String(it?.createdAt || '')); if (Number.isFinite(t) && t > sinceAt) sinceAt = t; }
  const reasoning = capy.resolveReasoning(c.s.modelId, c.s.reasoningMode);
  if (spec.viaApi) await capy.sendMessage(c.token, c.orgId, jamId, text, { modelId: c.s.modelId, reasoningMode: reasoning }, 'queue');
  else await capy.sendThreadViaUI(c.s.cdpPort, { jamId, text, uiName: spec.uiName, efforts: spec.efforts, reasoningMode: reasoning });
  return await capy.waitTurn(c.token, c.orgId, jamId, afterId, { pollMs: 2000, waitMs: c.s.waitMs, sinceAt, port: c.s.cdpPort });
}

function record(c, rec, res) {
  rec.updatedAt = new Date().toISOString();
  rec.turns = [...(rec.turns || []), { at: rec.updatedAt, status: res.status, ok: !!res.ok, text: String(res.text || res.error || '').slice(0, 600) }].slice(-20);
  if (res.jam?.title) rec.title = res.jam.title;
  saveState(c.st);
}

function report(rec, res) {
  const lines = [];
  lines.push(`【Capy 监工（CLI）】Capy 对话：${rec.jamId}`);
  lines.push(res.status === 'done' ? '状态：完成' : res.status === 'timeout' ? '状态：超时（Capy 仍在跑或已卡住）' : res.status === 'aborted' ? '状态：已取消' : `状态：出错 — ${res.error || '未知'}`);
  if (res.status === 'done') {
    lines.push('Capy 最终回复：');
    lines.push(String(res.text || '').slice(0, 6000) || '（无文本）');
    if (Array.isArray(res.tools) && res.tools.length) lines.push(`Capy 本轮调用的工具：${[...new Set(res.tools)].join(', ')}`);
  } else if (res.error) lines.push(`错误：${res.error}`);
  return lines.join('\n');
}

async function main() {
  if (cmd === 'work') {
    const c = await ctx();
    const request = opt('request');
    const steps = [...opts('step'), ...opts('steps')];
    if (!request && !steps.length) { console.log('用法：capy-cli.mjs work --request "需求" [--step "步骤"...]'); return; }
    const rec = await ensureJam(c, flag('new-thread'));
    const parts = [];
    if (request) parts.push(`任务：${request}`);
    if (steps.length) parts.push(`请按以下步骤依次执行，每一步都给出实际执行结果（命令 / 文件 / 输出）：\n${steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`);
    else parts.push('请直接动手完成并汇报实际结果，不要只给建议。');
    const res = await sendWait(c, rec.jamId, parts.join('\n\n'));
    record(c, rec, res);
    console.log(report(rec, res));
    return;
  }
  if (cmd === 'send') {
    const c = await ctx();
    const message = opt('message');
    if (!message) { console.log('用法：capy-cli.mjs send --message "..."'); return; }
    const rec = await ensureJam(c, false);
    const res = await sendWait(c, rec.jamId, message);
    record(c, rec, res);
    console.log(report(rec, res));
    return;
  }
  if (cmd === 'review') {
    const c = await ctx();
    const verdict = opt('verdict') === 'pass' ? 'pass' : 'fail';
    const results = opts('result').map((r) => { const [name, passed, note] = r.split('|'); return { name: String(name || ''), passed: String(passed) === 'true' || String(passed) === '通过', note: String(note || '') }; }).filter((x) => x.name);
    const issues = opts('issue');
    const rec = c.st.sessions[c.sid];
    const history = Array.isArray(rec?.reviews) ? rec.reviews : [];
    const asked = Number(opt('round'));
    const round = Number.isFinite(asked) && asked > 0 ? Math.round(asked) : (history.length ? Number(history[history.length - 1].round) + 1 : 1);
    const max = Number(c.s.review.maxRounds) > 0 ? Number(c.s.review.maxRounds) : 5;
    const entry = { at: new Date().toISOString(), round, verdict, results, issues };
    if (rec) { rec.reviews = [...history, entry].slice(-40); saveState(c.st); }
    console.log(`【Capy 验收】第 ${round} 轮 · ${verdict === 'pass' ? '通过' : '打回'}`);
    for (const r of results) console.log(`  ${r.passed ? '通过' : '不通过'} ${r.name}${r.note ? ' — ' + r.note : ''}`);
    for (const it of issues) console.log(`  问题：${it}`);
    if (verdict === 'pass') console.log('结论：验收通过 → 可以结束任务并交付。');
    else if (round < max) console.log(`结论：打回（第 ${round}/${max} 轮）。下一步：用 capy-cli.mjs send --message "..." 把问题发给 Capy 修，修完再验收。`);
    else console.log(`结论：第 ${max} 轮仍未通过，已达最大验收轮次 → 停止循环，如实汇报未通过项。`);
    return;
  }
  if (cmd === 'update') {
    const updater = await import('../lib/updater.js');
    const cur = updater.readPluginVersion(PLUGIN_DIR);
    const st = loadState();
    const s = st.settings || {};
    const repo = (s.update && s.update.repo) || updater.REPO_DEFAULT;
    const token = process.env.GITHUB_TOKEN || process.env.DSH_GITHUB_TOKEN || '';
    const stateDir = path.join(homeDir(), 'dsh-capy-supervisor');
    if (flag('rollback')) {
      const r = updater.restoreBackup(PLUGIN_DIR, path.join(stateDir, 'backups'));
      console.log(r.ok ? `已回滚到 v${r.to}（备份：${r.from}）。重启 DSH 生效。` : `回滚失败：${r.error}`);
      return;
    }
    if (flag('check') || !flag('install')) {
      const chk = await updater.checkForUpdate({ current: cur, repo, token });
      if (!chk.ok) { console.log('检查失败：' + chk.error); return; }
      console.log(chk.hasUpdate ? `有新版：v${chk.latest}（当前 v${cur}）${chk.htmlUrl || ''}` : `已是最新版（v${cur}）`);
      if (chk.notes && chk.hasUpdate) console.log('更新说明：\n' + chk.notes.slice(0, 800));
      if (!flag('install')) return;
    }
    const r = await updater.installUpdate({ current: cur, repo, token, pluginDir: PLUGIN_DIR, stateDir });
    console.log(r.ok ? (r.upToDate ? `已是最新版（v${cur}）` : `已下载安装 v${r.to}（原 v${r.from}），备份在 ${r.backupDir}。重启 DSH 生效。`) : `更新失败：${r.error}`);
    return;
  }
  if (cmd === 'status') {
    const st = loadState();
    const sid = sessionKey();
    const rec = st.sessions[sid];
    console.log(`开关：${st.settings?.enabled === false ? '关' : '开'} · 模型：${st.settings?.modelId || 'particle/particle-1'}`);
    console.log(rec ? `本会话 Capy 对话：${rec.jamId}（${rec.title || '无标题'}）` : '本会话还没有 Capy 对话');
    return;
  }
  if (cmd === 'pitfalls') {
    const { PITFALLS } = await import('../lib/pitfalls.js');
    const kw = opt('keyword').toLowerCase();
    const list = PITFALLS.filter(Boolean).filter((p) => !kw || `${p.id} ${p.title} ${p.detail} ${p.fix}`.toLowerCase().includes(kw));
    console.log(list.length ? list.map((p, i) => `${i + 1}. [${p.kind === 'bug' ? 'Capy bug' : '坑'}] ${p.title}\n   现象：${p.detail}\n   解法：${p.fix}`).join('\n') : '没有匹配的条目');
    return;
  }
  console.log('dsh-capy-supervisor CLI —— 命令：work / send / review / status / pitfalls / update');
}

main().catch((e) => { console.error('capy-cli 失败：' + String(e?.message || e)); process.exit(1); });
