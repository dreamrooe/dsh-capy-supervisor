// dsh-capy-supervisor — DSH Web 客户端面板（侧栏入口 + 主页面）
(function () {
  var MODULE_URL = (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) || '';
  window.__ModuleLoader__.load({
    id: 'dsh-capy-supervisor',
    factory: function (require) {
      var module = { exports: {} };
      var exports = module.exports;
      var React = require('react');
      var h = React.createElement;
      var PAGE_KEY = 'dsh-capy';
      var TITLE = 'Capy 监工';
      var VERSION = '1.3.4';

      function apiUrl(p) {
        try {
          var page = new URL(location.href);
          var mod = MODULE_URL ? new URL(MODULE_URL, page.href) : page;
          var marker = mod.pathname.indexOf('/plugins/');
          var base;
          if (mod.origin === page.origin && marker >= 0) base = new URL(mod.pathname.slice(0, marker + 1), page);
          else base = new URL('/', page.origin);
          base.search = '';
          base.hash = '';
          return new URL(String(p).replace(/^\//, ''), base).toString();
        } catch (e) { return p; }
      }

      function requestJson(p, init) {
        return fetch(apiUrl(p), Object.assign({ cache: 'no-store', credentials: 'same-origin' }, init || {}))
          .then(function (r) {
            return r.text().then(function (t) {
              var j = null;
              try { j = t ? JSON.parse(t) : null; } catch (e) { j = null; }
              if (!r.ok) throw Object.assign(new Error((j && j.error) || ('HTTP ' + r.status)), { status: r.status });
              return j;
            });
          });
      }

      var CSS = [
        '.cps-page{box-sizing:border-box;width:100%;height:100%;min-height:0;overflow:auto;padding:20px clamp(12px,3%,32px) 48px;color:var(--dsw-alias-label-primary,inherit);font:inherit;line-height:1.55}',
        '.cps-page *{box-sizing:border-box}',
        '.cps-inner{max-width:1080px}',
        '.cps-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap}',
        '.cps-h{font-size:19px;font-weight:600;margin:0}',
        '.cps-ver{font-size:11px;opacity:.55}',
        '.cps-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:14px 0}',
        '.cps-badge{display:inline-flex;align-items:center;gap:5px;padding:2px 9px;border-radius:999px;font-size:12px;border:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.35))}',
        '.cps-ok{color:var(--dsw-alias-state-success-primary,#1f9d55)}',
        '.cps-bad{color:var(--dsw-alias-state-error-primary,#d14343)}',
        '.cps-btn{padding:5px 12px;border-radius:7px;border:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.4));background:transparent;color:inherit;font-size:13px;cursor:pointer}',
        '.cps-btn:disabled{opacity:.45;cursor:default}',
        '.cps-select{padding:5px 8px;border-radius:7px;border:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.4));background:transparent;color:inherit;font-size:13px;max-width:100%}',
        '.cps-select option{color:#111}',
        '.cps-card{border:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.25));border-radius:10px;padding:14px 16px;margin:14px 0}',
        '.cps-kv{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px 18px;font-size:13px}',
        '.cps-k{color:var(--dsw-alias-label-secondary,rgba(128,128,128,.9));font-size:12px}',
        '.cps-v{font-weight:500;word-break:break-all}',
        '.cps-field{display:flex;flex-direction:column;gap:5px;min-width:170px;flex:1 1 170px}',
        '.cps-field>label{font-size:12px;color:var(--dsw-alias-label-secondary,rgba(128,128,128,.9))}',
        '.cps-table{width:100%;border-collapse:collapse;font-size:13px}',
        '.cps-table th{text-align:left;font-weight:500;color:var(--dsw-alias-label-secondary,rgba(128,128,128,.9));font-size:12px;padding:6px 8px;border-bottom:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.25))}',
        '.cps-table td{padding:7px 8px;border-bottom:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.12));vertical-align:top;word-break:break-all}',
        '.cps-mono{font-family:ui-monospace,Consolas,monospace;font-size:12px}',
        '.cps-pit{border-bottom:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.15));padding:7px 0}',
        '.cps-pit summary{cursor:pointer;font-size:13px;line-height:1.5}',
        '.cps-pit-body{font-size:13px;line-height:1.6;padding:6px 0 2px 4px}',
        '.cps-pit-body p{margin:4px 0}',
        '.cps-kind{display:inline-block;padding:0 6px;border-radius:4px;font-size:11px;border:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.35));margin-right:6px}',
        '.cps-kind-bug{color:var(--dsw-alias-state-error-primary,#d14343);border-color:var(--dsw-alias-state-error-primary,rgba(178,60,60,.45))}',
        '.cps-note{font-size:12px;color:var(--dsw-alias-label-secondary,rgba(128,128,128,.95));margin:6px 0}',
        '.cps-err{font-size:12px;color:var(--dsw-alias-state-error-primary,#d14343);margin:6px 0}',
        '.cps-sec{font-size:14px;font-weight:600;margin:20px 0 6px;padding-top:4px;border-top:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.12))}',
        '.cps-switch{position:relative;display:inline-flex;align-items:center;width:46px;height:26px;border-radius:999px;border:1px solid var(--dsw-alias-border-l2,rgba(128,128,128,.5));background:transparent;cursor:pointer;padding:2px;transition:background .15s}',
        '.cps-switch .cps-knob{width:20px;height:20px;border-radius:50%;background:var(--dsw-alias-label-secondary,rgba(128,128,128,.9));transition:transform .15s}',
        '.cps-switch.cps-on{background:var(--dsw-alias-brand-primary,#4d6bfe);border-color:transparent}',
        '.cps-switch.cps-on .cps-knob{transform:translateX(20px);background:#fff}',
        '.cps-switch-wrap{display:inline-flex;align-items:center;gap:8px;font-size:13px}',
        '.cps-mode{font-size:13px;font-weight:500}',
      ].join('\n');

      function CapyIcon(props) {
        var size = (props && props.size) || 16;
        return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' },
          h('rect', { x: 3.5, y: 5, width: 17, height: 14, rx: 3 }),
          h('path', { d: 'M8 10.5h3.2' }),
          h('path', { d: 'M8 14h8' }),
          h('path', { d: 'M16.5 9.2v2.6' })
        );
      }

      function Badge(props) {
        return h('span', { className: 'cps-badge ' + (props.ok ? 'cps-ok' : 'cps-bad') }, props.text);
      }

      function CapyPage() {
        var stData = React.useState(null); var data = stData[0], setData = stData[1];
        var stErr = React.useState(''); var error = stErr[0], setError = stErr[1];
        var stNote = React.useState(''); var note = stNote[0], setNote = stNote[1];
        var stBusy = React.useState(false); var busy = stBusy[0], setBusy = stBusy[1];
        var stShow = React.useState(''); var showPit = stShow[0], setShowPit = stShow[1];

        function load() {
          setBusy(true);
          requestJson('/dsh-capy/status')
            .then(function (j) {
              setData(j);
              setError(j && j.ok === false ? (j.error || '状态异常') : '');
            })
            .catch(function (e) { setError(String((e && e.message) || e)); })
            .then(function () { setBusy(false); });
        }

        React.useEffect(function () {
          load();
          var timer = setInterval(function () { load(); }, 10000);
          return function () { clearInterval(timer); };
        }, []);

        function act(action, extra, okText) {
          setBusy(true);
          setNote('');
          setError('');
          requestJson('/dsh-capy/action', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(Object.assign({ action: action }, extra || {})),
          })
            .then(function (j) {
              if (j && j.ok) {
                if (j.jamId) setNote('已新建 Capy 对话：' + j.jamId);
                else if (okText) setNote(okText);
                else if (j.output) setNote(j.output.slice(-600));
                else setNote('完成');
              } else {
                setError(String((j && j.error) || '操作失败'));
              }
            })
            .catch(function (e) { setError(String((e && e.message) || e)); })
            .then(function () { setBusy(false); load(); });
        }

        function saveSettings(patch, okText) {
          act('setSettings', patch, okText || '设置已保存');
        }

        function toggleReview(patch) {
          var cur = (data && data.settings && data.settings.review) || {};
          saveSettings({ review: Object.assign({}, cur, patch) }, '验收开关已更新');
        }

        function toggleReviewItem(id, val) {
          var cur = (data && data.settings && data.settings.review) || {};
          var items = Object.assign({}, cur.items || {});
          items[id] = val;
          saveSettings({ review: Object.assign({}, cur, { items: items }) }, '测试项已更新');
        }

        function reviewSwitch(label, checked, onToggle, disabled) {
          return h('span', { className: 'cps-switch-wrap' },
            h('button', {
              className: 'cps-switch' + (checked ? ' cps-on' : ''),
              role: 'switch',
              'aria-checked': !!checked,
              'aria-label': label,
              disabled: busy || !!disabled,
              onClick: onToggle,
            }, h('span', { className: 'cps-knob' })),
            h('span', { className: 'cps-mode' }, label + (checked ? '：开' : '：关'))
          );
        }

        var settings = (data && data.settings) || {};
        var cfg = (data && data.config) || {};
        var capy = (data && data.capy) || {};
        var models = ((data && data.models) || []).filter(Boolean);
        var contextChoices = ((data && data.contextChoices) || []).filter(Boolean);
        var effortLabels = (data && data.effortLabels) || {};
        var sessions = ((data && data.sessions) || []).filter(Boolean);
        var pitfalls = ((data && data.pitfalls) || []).filter(Boolean);
        var reviewItems = ((data && data.reviewItems) || []).filter(Boolean);
        var review = settings.review || {};
        var upd = (data && data.update) || {};
        var updAuto = !(upd.settings && upd.settings.auto === false);
        var reviewAudit = review.audit !== false;
        var reviewTest = review.test !== false;
        var reviewAcceptance = review.acceptance !== false;
        var reviewMax = Number(review.maxRounds) > 0 ? Number(review.maxRounds) : 5;
        function reviewItemOn(id) { return !(review.items && review.items[id] === false); }
        var enabled = settings.enabled !== false;
        var modelId = settings.modelId || 'particle/particle-1';
        var model = null;
        for (var i = 0; i < models.length; i++) { if (models[i].id === modelId) { model = models[i]; break; } }
        if (!model && models.length) model = models[0];
        var efforts = (model && model.efforts) || [];
        var reasoning = settings.reasoningMode || 'max';
        var contextMode = String(settings.contextMode !== undefined ? settings.contextMode : 'max');
        var shown = showPit ? pitfalls.filter(function (p) { return (p.title + ' ' + p.detail + ' ' + p.fix + ' ' + p.id).toLowerCase().indexOf(showPit.toLowerCase()) >= 0; }) : pitfalls;

        return h('div', { className: 'cps-page' },
          h('div', { className: 'cps-inner' },
            h('style', null, CSS),
            h('div', { className: 'cps-head' },
              h('h2', { className: 'cps-h' }, TITLE),
              h('span', { className: 'cps-ver' }, 'v' + ((data && data.version) || VERSION)),
              h(Badge, { ok: enabled, text: enabled ? '默认 Capy 干活（说「在 DSH 里操作」才用 DSH）' : '已关闭（DSH 自己干活）' }),
              h(Badge, { ok: !!capy.ok, text: capy.ok ? 'Capy 运行中' : 'Capy 未连接' })
            ),
            h('div', { className: 'cps-note' }, '打开开关：默认所有任务都在本机 Capy 完成；只有当你在对话里明确说「在 DSH 里操作」时，DSH 才自己动手。关闭开关：不使用 Capy，全部由 DSH 自己完成。每个 DSH 对话对应一个 Capy 对话。'),
            h('div', { className: 'cps-card' },
              h('div', { className: 'cps-row', style: { margin: '2px 0 10px' } },
                h('span', { className: 'cps-switch-wrap' },
                  h('button', {
                    className: 'cps-switch' + (enabled ? ' cps-on' : ''),
                    role: 'switch',
                    'aria-checked': enabled,
                    'aria-label': 'Capy 监工开关',
                    disabled: busy,
                    onClick: function () { saveSettings({ enabled: !enabled }, enabled ? '已关闭：DSH 自己干活' : '已打开：默认所有任务在 Capy 里完成'); },
                  }, h('span', { className: 'cps-knob' })),
                  h('span', { className: 'cps-mode' }, enabled ? '开（默认 Capy 干活）' : '关（DSH 自己干活）')
                )
              ),
              h('div', { className: 'cps-row', style: { margin: '6px 0 2px' } },
                h('div', { className: 'cps-field' },
                  h('label', null, '模型（仅免费）'),
                  h('select', {
                    className: 'cps-select',
                    disabled: busy,
                    value: modelId,
                    onChange: function (e) { saveSettings({ modelId: e.target.value, reasoningMode: 'max' }, '模型已切换为 ' + e.target.value); },
                  }, models.map(function (m) {
                    return h('option', { key: m.id, value: m.id }, m.label + ' · ' + m.tag);
                  }))
                ),
                h('div', { className: 'cps-field' },
                  h('label', null, '思考强度'),
                  h('select', {
                    className: 'cps-select',
                    disabled: busy || !model,
                    value: reasoning,
                    onChange: function (e) { saveSettings({ reasoningMode: e.target.value }, '思考强度已设为 ' + e.target.value); },
                  }, h('option', { key: 'max', value: 'max' }, '最大（模型最高档 → ' + (model ? effortLabels[model.maxEffort] || model.maxEffort : '') + '）'),
                     efforts.map(function (ef) { return h('option', { key: ef, value: ef }, (effortLabels[ef] || ef) + ' (' + ef + ')'); }))
                ),
                h('div', { className: 'cps-field' },
                  h('label', null, '上下文'),
                  h('select', {
                    className: 'cps-select',
                    disabled: busy,
                    value: contextMode,
                    onChange: function (e) { saveSettings({ contextMode: e.target.value }, '上下文已设为 ' + e.target.value); },
                  }, contextChoices.map(function (c) {
                    return h('option', { key: String(c.value), value: String(c.value) }, c.label + (c.value === 'max' && model && model.contextWindow ? '（' + model.contextWindow + ' tokens）' : ''));
                  }))
                )
              ),
              h('div', { className: 'cps-note' },
                model && model.note ? (model.label + '：' + model.note) : '',
                model && model.viaApi === false ? ' —— 这种模型插件会自动在 Capy 界面里切换模型、拉好推理强度并发送，速度比 API 略慢。' : ''
              ),
              h('div', { className: 'cps-sec' }, '验收开关（DSH 验收 · 可自由开 / 关）'),
              h('div', { className: 'cps-row', style: { margin: '4px 0' } },
                reviewSwitch('代码审计', reviewAudit, function () { toggleReview({ audit: !reviewAudit }); }),
                reviewSwitch('测试（总开关）', reviewTest, function () { toggleReview({ test: !reviewTest }); }),
                reviewSwitch('交付验收', reviewAcceptance, function () { toggleReview({ acceptance: !reviewAcceptance }); })
              ),
              h('div', { className: 'cps-note' }, '测试细分项（逐项开 / 关）：'),
              h('div', { className: 'cps-row', style: { margin: '2px 0 6px' } },
                reviewItems.length
                  ? reviewItems.map(function (it) {
                      var on = reviewItemOn(it.id);
                      return h('span', { key: it.id, title: it.hint || '', className: 'cps-switch-wrap' },
                        h('button', {
                          className: 'cps-switch' + (on ? ' cps-on' : ''),
                          role: 'switch', 'aria-checked': on, 'aria-label': it.label, disabled: busy || !reviewTest,
                          onClick: function () { toggleReviewItem(it.id, !on); },
                        }, h('span', { className: 'cps-knob' })),
                        h('span', { className: 'cps-mode' }, it.label + (on ? '：开' : '：关'))
                      );
                    })
                  : h('span', { className: 'cps-note' }, '（无测试项）')
              ),
              h('div', { className: 'cps-row', style: { margin: '4px 0' } },
                h('div', { className: 'cps-field' },
                  h('label', null, '最大验收轮次（不通过就打回 Capy 重做）'),
                  h('select', {
                    className: 'cps-select', disabled: busy, value: String(reviewMax),
                    onChange: function (e) { toggleReview({ maxRounds: Number(e.target.value) }); },
                  }, [3, 5, 8, 10, 15, 20].map(function (n) { return h('option', { key: n, value: String(n) }, n + ' 轮'); }))
                ),
                h('div', { className: 'cps-field' },
                  reviewSwitch('同步 DSH 上下文给 Capy', !!settings.contextSync, function () { saveSettings({ contextSync: !settings.contextSync }, '已切换「同步 DSH 上下文」'); })
                )
              ),
              h('div', { className: 'cps-note' }, '开启验收后：每轮 Capy 干完，DSH 按开启的项逐项验收（代码审计 → 测试项 → 交付验收）并调用 capy_review 提交；不通过就打回，用 capy_send 把问题发给 Capy 修完再验收，直到通过或到最大轮次才停止。测试细分项只有在「测试」总开关打开时生效。'),
              h('div', { className: 'cps-note' }, '同步 DSH 上下文：非新建 Capy 对话时，把当前 DSH 对话的记录（仅当前对话，不含其它会话）和当前工作区信息随消息附带给 Capy，让它更快进入状态。'),
              h('div', { className: 'cps-row', style: { margin: '10px 0 0' } },
                h('button', { className: 'cps-btn', disabled: busy, onClick: load }, busy ? '刷新中…' : '刷新状态'),
                h('button', { className: 'cps-btn', disabled: busy || !capy.ok, onClick: function () { act('newThread', { text: '你好，只回复两个字：收到' }); } }, '新建 Capy 对话'),
                h('button', { className: 'cps-btn', disabled: busy, onClick: function () { act('localize', {}); } }, '汉化 Capy'),
                h('button', { className: 'cps-btn', disabled: busy, onClick: function () { act('ping', {}); } }, '检测 Capy'),
                h('button', { className: 'cps-btn', disabled: busy, title: '启动 Capy 并带上 --remote-debugging-port（没开 → 启动；开错方式 → 重启成调试模式）', onClick: function () { act('openCapy', {}); } }, '一键打开 Capy（调试模式）')
              )
            ),
            h('div', { className: 'cps-sec' }, '插件更新（GitHub Releases · 无需服务器）'),
            h('div', { className: 'cps-note' },
              '当前 v' + (upd.current || VERSION) + ' · 最新 ' + (upd.latest ? 'v' + upd.latest : '（未检查）') +
              (upd.lastCheckAt ? ' · 上次检查 ' + String(upd.lastCheckAt).replace('T', ' ').slice(0, 16) : '') +
              (upd.pendingRestart ? ' · 已安装 v' + upd.installedVersion + '，重启 DSH 后生效' : '')
            ),
            h('div', { className: 'cps-row', style: { margin: '4px 0 2px' } },
              h('button', { className: 'cps-btn', disabled: busy, onClick: function () { act('checkUpdate', {}); } }, '检查更新'),
              h('button', { className: 'cps-btn', disabled: busy, onClick: function () { act('installUpdate', {}); } }, '立即更新到最新版'),
              h('button', { className: 'cps-btn', disabled: busy, onClick: function () { act('rollbackUpdate', {}); } }, '回滚上一版'),
              h('span', { className: 'cps-switch-wrap' },
                h('button', {
                  className: 'cps-switch' + (updAuto ? ' cps-on' : ''),
                  role: 'switch', 'aria-checked': updAuto, 'aria-label': '自动更新', disabled: busy,
                  onClick: function () { saveSettings({ update: { auto: !updAuto } }, updAuto ? '自动更新已关闭' : '自动更新已开启（启动后自动检查，有新版自动装）'); },
                }, h('span', { className: 'cps-knob' })),
                h('span', { className: 'cps-mode' }, '自动更新：' + (updAuto ? '开' : '关'))
              )
            ),
            h('div', { className: 'cps-note' }, '自动更新：启动 8 秒后首次检查，之后每 ' + ((upd.settings && upd.settings.intervalHours) || 6) + ' 小时查一次 GitHub Releases；有新版自动下载安装（装完重启 DSH 生效），旧版备份可一键回滚。仓库：' + ((upd.settings && upd.settings.repo) || 'dreamrooe/dsh-capy-supervisor')),
            upd.lastError ? h('div', { className: 'cps-err' }, '更新失败：' + upd.lastError) : null,
            (upd.hasUpdate && upd.notes) ? h('details', { className: 'cps-pit' }, h('summary', null, '更新说明（v' + upd.latest + '）'), h('div', { className: 'cps-pit-body' }, h('p', null, upd.notes.slice(0, 1500)))) : null,
            error ? h('div', { className: 'cps-err' }, '错误：' + error) : null,
            note ? h('div', { className: 'cps-note' }, note) : null,
            h('div', { className: 'cps-card' },
              h('div', { className: 'cps-kv' },
                h('div', null, h('div', { className: 'cps-k' }, 'Capy 连接'), h('div', { className: 'cps-v' }, capy.ok ? ('CDP ' + (capy.port || '') + (capy.page ? ' · ' + capy.page : '')) : ('未连接：' + (capy.error || '请先打开 Capy')))),
                h('div', null, h('div', { className: 'cps-k' }, '当前模型'), h('div', { className: 'cps-v' }, modelId + (model ? ' · ' + model.label : ''))),
                h('div', null, h('div', { className: 'cps-k' }, '思考强度 / 上下文'), h('div', { className: 'cps-v' }, (settings.reasoningResolved || '—') + ' / ' + (settings.contextLabel || '—') + (model && model.contextWindow ? '（模型上限 ' + model.contextWindow + '）' : ''))),
                h('div', null, h('div', { className: 'cps-k' }, '执行机器'), h('div', { className: 'cps-v' }, cfg.machineName || '—')),
                h('div', null, h('div', { className: 'cps-k' }, '等待上限'), h('div', { className: 'cps-v' }, Math.round((cfg.waitMs || 0) / 60000) + ' 分钟')),
                h('div', null, h('div', { className: 'cps-k' }, '已记录会话映射'), h('div', { className: 'cps-v' }, sessions.length + ' 个'))
              ),
              cfg.modelError ? h('div', { className: 'cps-err' }, cfg.modelError) : null,
              data && data.usage ? h('div', { className: 'cps-note' }, '当前 Capy 对话上下文预算：' + data.usage.budgetTokens + ' tokens（窗口 ' + data.usage.windowTokens + '）') : null
            ),
            h('div', { className: 'cps-sec' }, 'DSH 会话 → Capy 对话'),
            sessions.length
              ? h('div', { className: 'cps-card', style: { padding: '4px 10px' } },
                  h('table', { className: 'cps-table' },
                    h('thead', null, h('tr', null,
                      h('th', null, 'DSH 会话'), h('th', null, 'Capy 对话'), h('th', null, '标题'), h('th', null, '最近活跃'), h('th', null, '')
                    )),
                    h('tbody', null, sessions.map(function (s) {
                      return h('tr', { key: s.sessionId },
                        h('td', { className: 'cps-mono' }, s.sessionId),
                        h('td', { className: 'cps-mono' }, s.jamId),
                        h('td', null, s.title || '—'),
                        h('td', { className: 'cps-mono' }, String(s.updatedAt || '').replace('T', ' ').slice(0, 19)),
                        h('td', null, h('button', { className: 'cps-btn', disabled: busy, onClick: function () { act('deleteMapping', { sessionId: s.sessionId }); } }, '移除映射'))
                      );
                    }))
                  )
                )
              : h('div', { className: 'cps-note' }, '还没有映射：在 DSH 对话里让助手调用一次 capy_work 就会自动新建，或点「新建 Capy 对话」手动建一个。'),
            h('div', { className: 'cps-sec' }, '坑库 / Capy bug（点击展开）'),
            h('div', { className: 'cps-row', style: { margin: '8px 0' } },
              h('input', {
                className: 'cps-select',
                style: { minWidth: 220, flex: '0 1 320px' },
                placeholder: '搜索坑：模型 / 云端 / 事件 / 汉化 …',
                value: showPit,
                onChange: function (e) { setShowPit(e.target.value || ''); },
              }),
              h('span', { className: 'cps-note' }, shown.length + ' / ' + pitfalls.length + ' 条')
            ),
            shown.length
              ? h('div', { className: 'cps-card' },
                  shown.map(function (p) {
                    return h('details', { className: 'cps-pit', key: p.id },
                      h('summary', null,
                        h('span', { className: 'cps-kind' + (p.kind === 'bug' ? ' cps-kind-bug' : '') }, p.kind === 'bug' ? 'Capy bug' : '坑'),
                        p.title
                      ),
                      h('div', { className: 'cps-pit-body' },
                        h('p', null, h('strong', null, '现象：'), p.detail),
                        h('p', null, h('strong', null, '解法：'), p.fix)
                      )
                    );
                  })
                )
              : h('div', { className: 'cps-note' }, '没有匹配的条目')
          )
        );
      }

      function apply(ctx) {
        ctx.slots.inject('sidebar.panellist', function () {
          return ctx.slots.register({
            name: 'sidebar.panellist',
            id: PAGE_KEY,
            order: 41,
            label: 'Capy',
            inject: function () { return {}; },
          }, CapyIcon);
        });
        ctx.slots.inject('main', function () {
          return ctx.slots.register({
            name: 'main',
            key: PAGE_KEY,
            inject: function () { return {}; },
          }, CapyPage);
        });
      }

      module.exports = { name: 'dsh-capy-supervisor', inject: ['slots'], apply: apply };
      return module.exports;
    },
  });
})();