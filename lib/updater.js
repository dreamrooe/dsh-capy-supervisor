// dsh-capy-supervisor — 自动更新模块（纯 GitHub，无需自建服务器）
// 数据源：GitHub Releases（API 优先；被限流时退回 releases.atom）→ 下载 dsh-capy-supervisor-<ver>.zip → 解压替换 → 备份可回滚
// 只依赖 Node 内置模块（fetch / zlib / fs），零第三方依赖。
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

export const REPO_DEFAULT = 'dreamrooe/dsh-capy-supervisor';
export const PLUGIN_NAME = 'dsh-capy-supervisor';
export const PLUGIN_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const UA = 'dsh-capy-supervisor-updater/1.0 (+https://github.com/dreamrooe/dsh-capy-supervisor)';
const log = (...a) => { try { console.warn('[dsh-capy-supervisor][update]', ...a); } catch { /* ignore */ } };

export function parseVersion(v) {
  const m = String(v || '').trim().replace(/^v/i, '').match(/(\d+)\.(\d+)\.(\d+)/);
  if (!m) return null;
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]), version: `${m[1]}.${m[2]}.${m[3]}`, raw: `v${m[1]}.${m[2]}.${m[3]}` };
}

/** 比较两个版本号：a>b 返回 1，相等 0，a<b 返回 -1；无法解析返回 0 */
export function compareVersions(a, b) {
  const A = parseVersion(a);
  const B = parseVersion(b);
  if (!A || !B) return 0;
  for (const k of ['major', 'minor', 'patch']) {
    if (A[k] !== B[k]) return A[k] > B[k] ? 1 : -1;
  }
  return 0;
}

function ghHeaders(token) {
  const h = { 'User-Agent': UA, Accept: 'application/vnd.github+json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

function decodeEntities(s) {
  return String(s || '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&amp;/g, '&');
}

async function fetchText(url, { token, timeoutMs = 15000, headers } = {}) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), Math.max(2000, timeoutMs));
  try {
    const res = await fetch(url, { headers: headers || ghHeaders(token), redirect: 'follow', signal: ac.signal });
    const text = await res.text();
    return { ok: res.ok, status: res.status, text, error: res.ok ? '' : `HTTP ${res.status}` };
  } catch (e) {
    return { ok: false, status: 0, text: '', error: String(e?.message || e) };
  } finally {
    clearTimeout(timer);
  }
}

function pickAsset(assets, ext) {
  const list = Array.isArray(assets) ? assets : [];
  const re = new RegExp(`^${PLUGIN_NAME}-\\d+\\.\\d+\\.\\d+\\${ext}$`, 'i');
  const hit = list.find((a) => a && re.test(String(a.name || '')));
  if (hit) return { name: hit.name, url: hit.browser_download_url || hit.url || '', size: hit.size || 0 };
  const any = list.find((a) => a && String(a.name || '').toLowerCase().endsWith(ext));
  return any ? { name: any.name, url: any.browser_download_url || any.url || '', size: any.size || 0 } : null;
}

/** 取最新 release（先 API，再 atom 兜底）。返回 { ok, source, version, tag, notes, htmlUrl, publishedAt, assets:{zip,tgz}, error } */
export async function fetchLatestRelease({ repo = REPO_DEFAULT, token = '', timeoutMs = 15000 } = {}) {
  const api = `https://api.github.com/repos/${repo}/releases/latest`;
  const r = await fetchText(api, { token, timeoutMs });
  if (r.ok) {
    try {
      const j = JSON.parse(r.text);
      const v = parseVersion(j.tag_name || j.name || '');
      if (v) {
        return {
          ok: true, source: 'api', repo, version: v.version, tag: j.tag_name || v.raw,
          notes: String(j.body || '').trim(), htmlUrl: j.html_url || '', publishedAt: j.published_at || '',
          assets: { zip: pickAsset(j.assets, '.zip'), tgz: pickAsset(j.assets, '.tgz') },
          error: '',
        };
      }
    } catch (e) { /* fall through to atom */ }
  }
  const apiErr = r.ok ? '' : `GitHub API ${r.status ? `HTTP ${r.status} ` : ''}${r.error}`.trim();

  // 兜底：releases.atom（不走 API 限额）
  const atomUrl = `https://github.com/${repo}/releases.atom`;
  const a = await fetchText(atomUrl, { timeoutMs });
  if (!a.ok) return { ok: false, error: apiErr ? `${apiErr}；atom 也失败：${a.error}` : `atom 失败：${a.error}`, assets: {} };
  const entry = (a.text.match(/<entry>[\s\S]*?<\/entry>/) || [''])[0];
  const title = decodeEntities((entry.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '');
  const v = parseVersion(title);
  if (!v) return { ok: false, error: 'atom 里没解析到版本号', assets: {} };
  const contentHtml = (entry.match(/<content[^>]*>([\s\S]*?)<\/content>/) || [])[1] || '';
  const notes = decodeEntities(contentHtml.replace(/<[^>]+>/g, ' ').replace(/[ \t]+/g, ' ')).trim();
  const publishedAt = (entry.match(/<updated>([^<]+)<\/updated>/) || [])[1] || '';
  const base = `https://github.com/${repo}/releases/download/${v.raw}`;
  const zipName = `${PLUGIN_NAME}-${v.version}.zip`;
  const tgzName = `${PLUGIN_NAME}-${v.version}.tgz`;
  return {
    ok: true, source: 'atom', repo, version: v.version, tag: v.raw, notes, htmlUrl: `https://github.com/${repo}/releases/tag/${v.raw}`, publishedAt,
    assets: { zip: { name: zipName, url: `${base}/${zipName}`, size: 0 }, tgz: { name: tgzName, url: `${base}/${tgzName}`, size: 0 } },
    error: '',
  };
}

/** 检查是否有更新。返回 { ok, hasUpdate, current, latest, tag, notes, htmlUrl, publishedAt, assets, source, error } */
export async function checkForUpdate({ current, repo = REPO_DEFAULT, token = '', timeoutMs = 15000 } = {}) {
  const cur = parseVersion(current) || { version: String(current || '0.0.0'), raw: String(current || '') };
  const rel = await fetchLatestRelease({ repo, token, timeoutMs });
  if (!rel.ok) return { ok: false, hasUpdate: false, current: cur.version, error: rel.error };
  const hasUpdate = compareVersions(rel.version, cur.version) > 0;
  return {
    ok: true, hasUpdate, current: cur.version, latest: rel.version, tag: rel.tag,
    notes: rel.notes, htmlUrl: rel.htmlUrl, publishedAt: rel.publishedAt, assets: rel.assets, source: rel.source, error: '',
  };
}

/** 下载文件到 destPath（跟随 GitHub 重定向，限制最大体积） */
export async function downloadFile(url, destPath, { token = '', timeoutMs = 60000, maxBytes = 80 * 1024 * 1024 } = {}) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const headers = { 'User-Agent': UA };
    if (token && /api\.github\.com/.test(url)) { headers.Authorization = `Bearer ${token}`; headers.Accept = 'application/octet-stream'; }
    const res = await fetch(url, { headers, redirect: 'follow', signal: ac.signal });
    if (!res.ok) return { ok: false, error: `下载失败 HTTP ${res.status}` };
    const len = Number(res.headers.get('content-length') || 0);
    if (len > maxBytes) return { ok: false, error: `安装包过大（${len} 字节）` };
    const buf = Buffer.from(await res.arrayBuffer());
    if (!buf.length) return { ok: false, error: '下载内容为空' };
    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    fs.writeFileSync(destPath, buf);
    return { ok: true, path: destPath, size: buf.length };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  } finally {
    clearTimeout(timer);
  }
}

/** 极简 zip 解压（只支持 stored / deflate，够用；带路径穿越防护） */
export function extractZip(zipPath, destDir) {
  try {
    const buf = fs.readFileSync(zipPath);
    let eocd = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
      if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) return { ok: false, error: '不是有效的 zip 文件（找不到中央目录）' };
    const count = buf.readUInt16LE(eocd + 10);
    const cdOff = buf.readUInt32LE(eocd + 16);
    let p = cdOff;
    let files = 0;
    const base = path.resolve(destDir);
    fs.mkdirSync(base, { recursive: true });
    for (let n = 0; n < count; n++) {
      if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) break;
      const method = buf.readUInt16LE(p + 10);
      const compSize = buf.readUInt32LE(p + 20);
      const nameLen = buf.readUInt16LE(p + 28);
      const extraLen = buf.readUInt16LE(p + 30);
      const commentLen = buf.readUInt16LE(p + 32);
      const localOff = buf.readUInt32LE(p + 42);
      const name = buf.slice(p + 46, p + 46 + nameLen).toString('utf8').replace(/\\/g, '/');
      p += 46 + nameLen + extraLen + commentLen;
      if (!name || name.endsWith('/')) continue;
      if (name.includes('..') || name.startsWith('/') || /^[a-zA-Z]:/.test(name)) continue;
      if (localOff + 30 > buf.length || buf.readUInt32LE(localOff) !== 0x04034b50) continue;
      const lNameLen = buf.readUInt16LE(localOff + 26);
      const lExtraLen = buf.readUInt16LE(localOff + 28);
      const dataStart = localOff + 30 + lNameLen + lExtraLen;
      const raw = buf.slice(dataStart, dataStart + compSize);
      let data;
      if (method === 0) data = raw;
      else if (method === 8) data = zlib.inflateRawSync(raw);
      else return { ok: false, error: `不支持的压缩方式 ${method}` };
      const outPath = path.resolve(base, name);
      if (!outPath.startsWith(base + path.sep)) continue;
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, data);
      files++;
    }
    return { ok: true, files, dir: base };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}

/** 在解压目录里找插件根目录（含 package.json 且 name=dsh-capy-supervisor） */
export function findPluginRoot(dir) {
  const check = (d) => {
    try {
      const p = JSON.parse(fs.readFileSync(path.join(d, 'package.json'), 'utf8'));
      return p && p.name === PLUGIN_NAME ? d : '';
    } catch { return ''; }
  };
  const direct = check(dir);
  if (direct) return direct;
  const walk = (d, depth) => {
    if (depth > 4) return '';
    let ents = [];
    try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return ''; }
    for (const e of ents) {
      if (!e.isDirectory()) continue;
      const sub = path.join(d, e.name);
      const hit = check(sub);
      if (hit) return hit;
      const r = walk(sub, depth + 1);
      if (r) return r;
    }
    return '';
  };
  return walk(dir, 1);
}

export function readPluginVersion(dir = PLUGIN_DIR) {
  try {
    const p = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    return String(p.version || '');
  } catch { return ''; }
}

function stamp() {
  return new Date().toISOString().replace(/[-:T]/g, '').slice(0, 15);
}

/** 把 srcRoot 里的插件文件覆盖到 pluginDir（目录整体替换，文件直接覆盖） */
export function applyPluginFiles(srcRoot, pluginDir = PLUGIN_DIR) {
  const entries = fs.readdirSync(srcRoot, { withFileTypes: true }).filter((e) => e.name !== '.git');
  const copied = [];
  for (const e of entries) {
    const s = path.join(srcRoot, e.name);
    const d = path.join(pluginDir, e.name);
    if (e.isDirectory()) {
      fs.rmSync(d, { recursive: true, force: true });
      fs.cpSync(s, d, { recursive: true, force: true });
    } else {
      fs.copyFileSync(s, d);
    }
    copied.push(e.name);
  }
  return copied;
}

export function backupPlugin(pluginDir = PLUGIN_DIR, backupsRoot) {
  const version = readPluginVersion(pluginDir) || 'unknown';
  const dir = path.join(backupsRoot, `v${version}-${stamp()}`);
  fs.mkdirSync(backupsRoot, { recursive: true });
  fs.cpSync(pluginDir, dir, { recursive: true, force: true });
  return dir;
}

/** 一键更新：检查 → 下载 zip → 解压 → 备份 → 覆盖。返回 { ok, upToDate, from, to, backupDir, size, error } */
export async function installUpdate({ current, repo = REPO_DEFAULT, token = '', pluginDir = PLUGIN_DIR, stateDir, timeoutMs = 15000, zipUrl = '' } = {}) {
  const cur = String(current || readPluginVersion(pluginDir) || '');
  const workRoot = path.join(stateDir || path.join(pluginDir, '..', '.dsh-capy-update'), 'update');
  let chk = null;
  let url = String(zipUrl || '');
  if (!url) {
    chk = await checkForUpdate({ current: cur, repo, token, timeoutMs });
    if (!chk.ok) return { ok: false, error: chk.error };
    if (!chk.hasUpdate) return { ok: true, upToDate: true, from: cur, to: chk.latest };
    if (!chk.assets || !chk.assets.zip || !chk.assets.zip.url) return { ok: false, error: `Release ${chk.latest} 没有 zip 安装包` };
    url = chk.assets.zip.url;
  }
  const targetVersion = chk ? chk.latest : '';
  const zipPath = path.join(workRoot, `${PLUGIN_NAME}-${targetVersion || 'latest'}.zip`);
  const dl = await downloadFile(url, zipPath, { token, timeoutMs: Math.max(timeoutMs, 60000) });
  if (!dl.ok) return { ok: false, error: dl.error };
  const exDir = path.join(workRoot, `extract-${stamp()}`);
  fs.rmSync(exDir, { recursive: true, force: true });
  const ex = extractZip(zipPath, exDir);
  if (!ex.ok) return { ok: false, error: `解压失败：${ex.error}` };
  const newRoot = findPluginRoot(exDir);
  if (!newRoot) return { ok: false, error: '安装包里找不到插件目录（package.json name=dsh-capy-supervisor）' };
  const newVer = readPluginVersion(newRoot);
  if (chk && newVer && compareVersions(newVer, chk.latest) !== 0) {
    return { ok: false, error: `安装包版本 ${newVer} 与 Release ${chk.latest} 不一致` };
  }
  let backupDir = '';
  const backupsRoot = path.join(stateDir || path.dirname(workRoot), 'backups');
  try {
    if (fs.existsSync(path.join(pluginDir, 'package.json'))) backupDir = backupPlugin(pluginDir, backupsRoot);
  } catch (e) { log('backup failed', String(e?.message || e)); }
  try {
    const copied = applyPluginFiles(newRoot, pluginDir);
    try { fs.rmSync(exDir, { recursive: true, force: true }); } catch { /* ignore */ }
    return { ok: true, upToDate: false, from: cur, to: newVer || targetVersion, backupDir, size: dl.size, files: copied };
  } catch (e) {
    return { ok: false, error: `覆盖插件文件失败：${String(e?.message || e)}` };
  }
}

/** 列出可用备份（按时间倒序） */
export function listBackups(backupsRoot) {
  try {
    return fs.readdirSync(backupsRoot).filter((n) => n.startsWith('v')).sort().reverse().map((n) => ({ name: n, dir: path.join(backupsRoot, n) }));
  } catch { return []; }
}

/** 从备份恢复。backupDir 为空时用最新备份 */
export function restoreBackup(pluginDir = PLUGIN_DIR, backupsRoot, backupDir = '') {
  const dir = backupDir || (listBackups(backupsRoot)[0] || {}).dir || '';
  if (!dir || !fs.existsSync(path.join(dir, 'package.json'))) return { ok: false, error: '没有可用的备份' };
  try {
    applyPluginFiles(dir, pluginDir);
    return { ok: true, from: backupDir || dir, to: readPluginVersion(pluginDir) };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}