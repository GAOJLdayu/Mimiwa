// 耳轮日语 App 前端自检：用无头 Chrome 加载 app/www（本地静态服务），
// 在真实浏览器里验证「预排程播放 + AudioContext 时钟记账 + 不叠音 + 界面适配」。
// 用法：node scripts/check_app_web.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9777;
const HTTP_PORT = 8777;
const WWW = path.join(__dirname, '..', 'app', 'www');
const URL = `http://127.0.0.1:${HTTP_PORT}/index.html`;

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.png': 'image/png', '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

const server = http.createServer((req, res) => {
  try {
    const u = decodeURIComponent(req.url.split('?')[0]);
    const fp = path.join(WWW, u === '/' ? 'index.html' : u);
    if (!fp.startsWith(WWW) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
      res.writeHead(404); res.end('not found'); return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(fp).pipe(res);
  } catch (e) { res.writeHead(500); res.end('err'); }
});

const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=412,915',
  '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', '--mute-audio',
  '--no-first-run', '--no-default-browser-check', '--disable-gpu',
  '--user-data-dir=' + process.env.TEMP + '\\earjap-app-cdp-' + Date.now(), 'about:blank'], { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail == null ? '' : detail}`);
};
const pageErrors = [];

(async () => {
  await new Promise(r => server.listen(HTTP_PORT, '127.0.0.1', r));
  let list;
  for (let i = 0; i < 60; i++) {
    try { list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); if (list.length) break; } catch (e) {}
    await sleep(300);
  }
  const page = list.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0; const pending = new Map();
  await new Promise(r => ws.onopen = r);
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
    if (m.method === 'Runtime.exceptionThrown') {
      pageErrors.push('EXC: ' + JSON.stringify(m.params.exceptionDetails).slice(0, 300));
    } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      pageErrors.push('CONSOLE: ' + m.params.args.map(a => a.value || a.description || '').join(' ').slice(0, 300));
    }
  };
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const evaluate = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result && r.result.exceptionDetails) return { __error: JSON.stringify(r.result.exceptionDetails).slice(0, 400) };
    return r.result && r.result.result ? r.result.result.value : null;
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Page.navigate', { url: URL });
  await sleep(4000);

  /* ---------- 1. 加载与界面结构 ---------- */
  const boot = await evaluate(`(() => ({
    app: window.EARJAP_APP === true,
    handles: !!window.EarJap && !!window.AppSession,
    bars: document.querySelectorAll('#bars i').length,
    cls: document.documentElement.classList.contains('app'),
    recHidden: getComputedStyle(document.getElementById('btnRec')).display === 'none',
    keysHidden: getComputedStyle(document.getElementById('btnKeys')).display === 'none',
    menu: !!document.querySelector('.top-actions details.menu #btnExport'),
    pick: !!document.getElementById('btnPick'),
    fold: !!document.querySelector('details.tune-fold .tune'),
    mode: document.documentElement.dataset.mode,
    jpLen: document.getElementById('jp').dataset.len,
    n: window.EarJap ? window.EarJap.view().length : 0
  }))()`);
  console.log('  boot:', JSON.stringify(boot));
  check('App 标记与句柄', boot && boot.app && boot.handles, JSON.stringify([boot && boot.app, boot && boot.handles]));
  check('动态声条 14 根保留', boot && boot.bars === 14, boot && boot.bars);
  check('手机壳 DOM 改造（app 类/隐藏录音与快捷键/⋯菜单/选句/折叠参数）',
    boot && boot.cls && boot.recHidden && boot.keysHidden && boot.menu && boot.pick && boot.fold, JSON.stringify(boot));

  /* ---------- 2. 清进度重载，固定 10 分钟档 ---------- */
  await evaluate(`localStorage.removeItem('earjap.v1'); location.reload(); true`);
  await sleep(3500);
  await evaluate(`window.__pick = (id) => { const E = window.EarJap; const i = E.view().findIndex(s => s.id === id); if (i < 0) return -1; E.setCur(i, false); return i; }; true`);
  const ids = await evaluate(`window.EarJap.view().slice(0, 8).map(s => s.id)`);
  console.log('  first ids:', JSON.stringify(ids));

  /* ---------- 3. 点 ▶ 开始播放 ---------- */
  await evaluate(`document.getElementById('btnPlay').click(); true`);
  await sleep(1800);
  const st1 = await evaluate(`(() => {
    const E = window.EarJap, st = AppSession.state;
    const s = E.view()[E.cur()];
    return { id: s.id, chars: s.chars, active: E.P.active, running: AppSession.running, st,
      badge: document.getElementById('srcBadge').textContent,
      playCls: document.getElementById('btnPlay').className,
      minutes: E.P.minutes };
  })()`);
  console.log('  start:', JSON.stringify(st1 && st1.st ? { id: st1.id, segs: st1.st.segs, keys: st1.st.keys.slice(0, 6), pool: st1.st.pool.length, rateByPh: st1.st.rateByPh, phCounts: st1.st.phCounts, ctx: st1.st.ctxState, badge: st1.badge } : st1));
  check('点 ▶ 启动会话（running / ctx running / 按钮播放态）',
    st1 && st1.running && st1.active && st1.st && st1.st.ctxState === 'running' && /playing/.test(st1.playCls) && /母带：/.test(st1.badge), JSON.stringify([st1 && st1.running, st1 && st1.st && st1.st.ctxState]));
  check('预排程段数合理（10 分钟 ≥ 60 段，≤ 600）', st1 && st1.st.segs >= 60 && st1.st.segs <= 600, st1 && st1.st.segs);
  check('自动轮换顺序 = pool 循环', st1 && st1.st.keys.every((k, i) => k === st1.st.pool[(st1.st.baseTurn + i) % st1.st.pool.length]),
    st1 && st1.st.keys.slice(0, 8).join(','));
  check('三阶段齐全且倍率 0.85 / 1 / 1.12',
    st1 && st1.st && st1.st.phCounts.every(n => n > 0) && st1.st.rateByPh[0] === 0.85 && st1.st.rateByPh[1] === 1 && st1.st.rateByPh[2] === 1.12,
    JSON.stringify([st1 && st1.st.phCounts, st1 && st1.st.rateByPh]));
  check('末段相位为快速（0.85→1→1.12 收尾）', st1 && st1.st.tail.every(x => x.ph === 2 && x.rate === 1.12), JSON.stringify(st1 && st1.st.tail));

  /* ---------- 4. 时钟 + 记账 + 徽章 ---------- */
  await sleep(4200);
  const st2 = await evaluate(`(() => {
    const E = window.EarJap, s = E.view()[E.cur()], rec = E.Store.get(s.id), st = AppSession.state;
    const expBadgeKey = st.pool[(st.baseTurn + E.Store.get(s.id).loops) % st.pool.length];
    return { id: s.id, sentSec: E.P.sentSec, loops: E.P.loops, recSec: rec.sec || 0, recLoops: rec.loops || 0,
      clock: document.getElementById('clock').textContent, loopsTxt: document.getElementById('loops').textContent,
      badge: document.getElementById('srcBadge').textContent, expName: E.Snd.labelOf(expBadgeKey),
      meterState: document.getElementById('meterState').textContent, stBadgeKey: expBadgeKey };
  })()`);
  console.log('  after 5s:', JSON.stringify(st2));
  check('AudioContext 时钟在走（sentSec > 4）', st2 && st2.sentSec > 4, st2 && st2.sentSec.toFixed(1));
  check('实听秒数与时钟一致（±1.5s）', st2 && Math.abs(st2.recSec - st2.sentSec) < 1.5, `${st2.recSec.toFixed(1)} vs ${st2.sentSec.toFixed(1)}`);
  check('遍数记账已累计（≥1）', st2 && st2.recLoops >= 1 && st2.loops >= 1, `rec=${st2.recLoops} ui=${st2.loops}`);
  check('时钟/遍数/徽章已刷新且徽章=下一遍角色',
    st2 && st2.clock !== '0:00' && st2.loopsTxt === '×' + st2.loops && st2.badge.indexOf('母带：' + st2.expName) >= 0 && /自动轮换/.test(st2.badge),
    JSON.stringify([st2.clock, st2.loopsTxt, st2.badge]));

  /* ---------- 5. 暂停冻结 / 续播 ---------- */
  await evaluate(`document.getElementById('btnPlay').click(); true`);
  await sleep(400);
  const pa = await evaluate(`({ sec: window.EarJap.Store.get(window.EarJap.view()[window.EarJap.cur()].id).sec || 0, active: window.EarJap.P.active, running: AppSession.running, meter: document.getElementById('meterState').textContent, playCls: document.getElementById('btnPlay').className })`);
  await sleep(1800);
  const pb = await evaluate(`({ sec: window.EarJap.Store.get(window.EarJap.view()[window.EarJap.cur()].id).sec || 0 })`);
  check('暂停后停止记账且状态归位', pa && !pa.active && !pa.running && !/playing/.test(pa.playCls) && /已暂停/.test(pa.meter) && Math.abs(pb.sec - pa.sec) < 0.6,
    `${pa.sec.toFixed(1)} -> ${pb.sec.toFixed(1)}`);
  await evaluate(`document.getElementById('btnPlay').click(); true`);
  await sleep(2800);
  const pc = await evaluate(`(() => { const E = window.EarJap, s = E.view()[E.cur()]; return { sec: E.Store.get(s.id).sec || 0, sent: E.P.sentSec, running: AppSession.running, id: AppSession.state && AppSession.state.id }; })()`);
  check('续播接着暂停处走（非从 0 重来）', pc && pc.running && pc.sec > pb.sec + 1.5 && pc.sent > pb.sec + 1.5,
    `${pb.sec.toFixed(1)} -> ${pc.sec.toFixed(1)}`);

  /* ---------- 6. 播放中直接切下一句：旧句立刻停、新句从 0 播、不叠音 ---------- */
  const sw = await evaluate(`(async () => {
    const E = window.EarJap; const A = E.view()[E.cur()].id; const B = E.view()[E.cur() + 1].id;
    const beforeA = E.Store.get(A).sec || 0; const killed0 = AppSession.stats.killed;
    __pick(B);
    await new Promise(r => setTimeout(r, 2600));
    return { A, B, beforeA, afterA: E.Store.get(A).sec || 0, bSec: E.Store.get(B).sec || 0,
      cur: E.view()[E.cur()].id, running: AppSession.running, active: E.P.active,
      stateId: AppSession.state && AppSession.state.id, killedDelta: AppSession.stats.killed - killed0,
      sent: E.P.sentSec, badge: document.getElementById('srcBadge').textContent };
  })()`);
  console.log('  switch:', JSON.stringify(sw));
  check('播放中切句：旧句不再记账（不叠音）', sw && Math.abs(sw.afterA - sw.beforeA) < 1.0, `${sw.beforeA.toFixed(1)} -> ${sw.afterA.toFixed(1)}`);
  check('播放中切句：新句从 0 自动播', sw && sw.cur === sw.B && sw.running && sw.active && sw.stateId === sw.B && sw.bSec > 1.0 && sw.bSec < 3.2 && sw.sent < 3.2,
    `bSec=${sw.bSec.toFixed(1)} sent=${sw.sent.toFixed(1)}`);
  check('切句时旧排程段全部 stop（killedDelta>0）', sw && sw.killedDelta > 0, sw && sw.killedDelta);

  /* ---------- 7. 快速连切 5 次：只留最后一句 ---------- */
  const sw2 = await evaluate(`(async () => {
    const E = window.EarJap; const base = E.cur(); const ids = [];
    for (let k = 1; k <= 5; k++) { const i = base + k; ids.push(E.view()[i].id); __pick(E.view()[i].id); }
    await new Promise(r => setTimeout(r, 2800));
    const secs = ids.map(id => E.Store.get(id).sec || 0);
    return { ids, secs, cur: E.view()[E.cur()].id, stateId: AppSession.state && AppSession.state.id, running: AppSession.running };
  })()`);
  console.log('  rapid:', JSON.stringify(sw2));
  check('连点 5 次只播最后一句', sw2 && sw2.cur === sw2.ids[4] && sw2.stateId === sw2.ids[4] && sw2.running && sw2.secs[4] > 1.0 && sw2.secs.slice(0, 4).every(v => v < 0.9),
    JSON.stringify(sw2 && sw2.secs.map(v => +v.toFixed(2))));

  /* ---------- 8. 暂停中切句不开播 ---------- */
  await evaluate(`document.getElementById('btnPlay').click(); true`);
  await sleep(500);
  const psw = await evaluate(`(async () => {
    const E = window.EarJap; const nid = E.view()[E.cur() + 1].id; __pick(nid);
    await new Promise(r => setTimeout(r, 1500));
    return { nid, active: E.P.active, running: AppSession.running, state: AppSession.state, sec: E.Store.get(nid).sec || 0 };
  })()`);
  check('暂停中切句保持暂停（不开播不记账）', psw && !psw.active && !psw.running && psw.state === null && psw.sec < 0.2, JSON.stringify(psw));

  /* ---------- 9. 指定音色 + 性别限制回退 ---------- */
  const voiceT = await evaluate(`(async () => {
    const E = window.EarJap, S = E.Store;
    const male = CORPUS.sentences.find(s => s.gender === 'male-only' && s.lv === 2);
    const any = CORPUS.sentences.find(s => s.gender === 'any' && s.lv === 1 && (function(){ const pool = E.Snd.autoPool(s); return pool.length === 8; })());
    S.set('voice', 'f1'); S.set('rate', 1); S.set('pitch', 0); S.set('minutes', 10);
    __pick(male.id);
    document.getElementById('btnPlay').click();
    await new Promise(r => setTimeout(r, 1600));
    const stM = AppSession.state;
    const badgeM = document.getElementById('srcBadge').textContent;
    __pick(any.id);
    await new Promise(r => setTimeout(r, 2200));
    const stA = AppSession.state;
    const badgeA = document.getElementById('srcBadge').textContent;
    return { maleId: male.id, anyId: any.id,
      stM: { pool: stM && stM.pool, keys: stM && stM.keys.slice(0, 4), id: stM && stM.id },
      badgeM, stA: { keys: stA && stA.keys.slice(0, 4), id: stA && stA.id }, badgeA };
  })()`);
  console.log('  voice:', JSON.stringify(voiceT));
  check('男声句选女声：强制换回男声池并提示按句标注换人',
    voiceT && voiceT.stM.id === voiceT.maleId && voiceT.stM.pool.every(k => k[0] === 'm') && voiceT.stM.keys.every(k => k[0] === 'm') && voiceT.stM.pool.indexOf('f1') < 0 && /按句子标注换人/.test(voiceT.badgeM),
    JSON.stringify(voiceT && voiceT.stM));
  check('不限性别句指定音色：整句固定该音色并标「指定音色」',
    voiceT && voiceT.stA.id === voiceT.anyId && voiceT.stA.keys.every(k => k === 'f1') && /指定音色/.test(voiceT.badgeA) && voiceT.badgeA.indexOf('四国めたん') >= 0,
    voiceT && voiceT.badgeA);

  /* ---------- 10. 播放中改参数重排（语速/音调/音色） ---------- */
  const rs = await evaluate(`(async () => {
    const E = window.EarJap, S = E.Store;
    const started0 = AppSession.stats.started;
    S.set('rate', 1.2); S.set('pitch', 6); AppSession.reschedule(true);
    await new Promise(r => setTimeout(r, 1500));
    const st = AppSession.state;
    return { rate0: st.rates[0], keys: st.keys.slice(0, 3), played: st.played, startedDelta: AppSession.stats.started - started0, running: AppSession.running };
  })()`);
  console.log('  resched:', JSON.stringify(rs));
  const expRate = Math.round(1.2 * 0.85 * Math.pow(2, 6 / 12) * 1000) / 1000;
  check('播放中改语速+音调：重排生效（倍率与续接位置）',
    rs && rs.running && Math.abs(rs.rate0 - expRate) < 0.002 && rs.keys.every(k => k === 'f1') && rs.played < 4 && rs.startedDelta >= 1,
    `rate0=${rs.rate0} exp=${expRate} played=${rs.played.toFixed(2)}`);
  await evaluate(`(() => { const S = window.EarJap.Store; S.set('rate', 1); S.set('pitch', 0); S.set('voice', 'auto'); true; })()`);

  /* ---------- 11. 分钟档切换（5 分钟 / 连续） ---------- */
  const minT = await evaluate(`(async () => {
    const E = window.EarJap;
    document.querySelector('#minutes button[data-min="5"]').click();
    await new Promise(r => setTimeout(r, 1600));
    const st5 = AppSession.state;
    document.querySelector('#minutes button[data-min="0"]').click();
    await new Promise(r => setTimeout(r, 1600));
    const st0 = AppSession.state;
    const badgeSel = document.querySelector('#minutes button.on') && document.querySelector('#minutes button.on').dataset.min;
    return { t5: st5 && st5.total, p5: st5 && st5.played, t0: st0 && st0.total, p0: st0 && st0.played, running: AppSession.running, badgeSel };
  })()`);
  console.log('  minutes:', JSON.stringify(minT));
  check('切 5 分钟档 = 300s 且从 0 重排', minT && minT.t5 === 300 && minT.p5 < 4 && minT.running, JSON.stringify(minT));
  check('切连续档 = 600s 分段续排', minT && minT.t0 === 600 && minT.p0 < 4 && minT.badgeSel === '0', JSON.stringify(minT));

  /* ---------- 12. 到点收尾：autoNext 自动下一句 ---------- */
  await evaluate(`window.EarJap && AppSession.stop(); true`);
  await sleep(400);
  // 用 Store.set('minutes', 0.05) 绕开 #minutes 按钮（界面只给 5/10/0 三档），把 10 分钟档临时缩成 3 秒来验证到点逻辑
  const fin2 = await evaluate(`(async () => {
    const E = window.EarJap, S = E.Store;
    S.set('minutes', 0.05); S.set('autoNext', true);
    const v = E.view(); const idx = v.findIndex(s => s.id === '${ids[6]}'); __pick(v[idx].id);
    AppSession.start();
    await new Promise(r => setTimeout(r, 900));
    const mid = AppSession.state;
    await new Promise(r => setTimeout(r, 5200));
    const after = AppSession.state;
    const recA = E.Store.get(v[idx].id);
    const nextId = v[idx + 1] && v[idx + 1].id;
    const out = { aId: v[idx].id, nextId, midTotal: mid && mid.total, afterId: after && after.id, afterTotal: after && after.total,
      running: AppSession.running, aLoops: recA.loops || 0, aSec: recA.sec || 0 };
    AppSession.stop();
    return out;
  })()`);
  console.log('  finish-autoNext:', JSON.stringify(fin2));
  check('到点自动进入下一句并开始新会话', fin2 && fin2.midTotal === 3 && fin2.afterId === fin2.nextId && fin2.afterTotal === 3 && fin2.running && fin2.aLoops >= 1, JSON.stringify(fin2));

  const fin3 = await evaluate(`(async () => {
    const E = window.EarJap, S = E.Store;
    S.set('minutes', 0.05); S.set('autoNext', false);
    const id = E.view()[E.cur()].id; AppSession.start();
    await new Promise(r => setTimeout(r, 6500));
    const out = { id, active: E.P.active, running: AppSession.running, state: AppSession.state, sec: E.Store.get(id).sec || 0, loops: E.Store.get(id).loops || 0, meter: document.getElementById('meterState').textContent };
    return out;
  })()`);
  console.log('  finish-stop:', JSON.stringify(fin3));
  check('autoNext 关闭：到点停住不再自动切句', fin3 && !fin3.active && !fin3.running && fin3.state === null && fin3.loops >= 1, JSON.stringify(fin3));

  /* ---------- 13. 540 秒自动「学会」 ---------- */
  const learnT = await evaluate(`(async () => {
    const E = window.EarJap, S = E.Store;
    S.set('minutes', 5); S.set('autoNext', false); S.set('voice', 'auto'); S.set('rate', 1); S.set('pitch', 0);
    const id = E.view()[E.cur()].id;
    const rec = S.get(id); rec.sec = 537; rec.learned = false;
    AppSession.refreshBadge(true); E.renderCard();
    AppSession.start();
    await new Promise(r => setTimeout(r, 4600));
    const out = { id, learned: !!S.get(id).learned, sec: S.get(id).sec || 0, badgeHas: /已学/.test(document.getElementById('badges').textContent), toast: document.getElementById('toast').textContent };
    AppSession.stop();
    return out;
  })()`);
  console.log('  learned:', JSON.stringify(learnT));
  check('听满 540 秒自动标记已学（弹提示 + 徽章）', learnT && learnT.learned && learnT.sec >= 540 && learnT.badgeHas && /学会了/.test(learnT.toast), JSON.stringify(learnT));

  /* ---------- 14. 抽屉交互 + 参数折叠 ---------- */
  const ui = await evaluate(`(async () => {
    document.getElementById('btnPick').click();
    await new Promise(r => setTimeout(r, 350));
    const opened = document.querySelector('.side').classList.contains('open') && document.getElementById('sheetMask').classList.contains('on');
    const before = window.EarJap.cur();
    const row = document.querySelectorAll('#list .row')[3];
    const rowId = row.querySelector('.no').textContent;
    row.click();
    await new Promise(r => setTimeout(r, 450));
    const closed = !document.querySelector('.side').classList.contains('open');
    const moved = window.EarJap.cur() !== before;
    const fold = document.querySelector('details.tune-fold');
    fold.open = true;
    const tuneVisible = fold.querySelector('.tune').getBoundingClientRect().height > 40;
    const hint = fold.querySelector('.fold-hint').textContent;
    const sideLv = getComputedStyle(document.querySelector('#list .row')).borderLeftColor;
    return { opened, closed, moved, rowId, playing: window.EarJap.P.active, tuneVisible, hint, sideLv };
  })()`);
  console.log('  ui:', JSON.stringify(ui));
  check('选句抽屉：打开→点句→自动收起且保持暂停', ui && ui.opened && ui.closed && ui.moved && !ui.playing, JSON.stringify(ui));
  check('「音色与参数」折叠可展开并显示摘要', ui && ui.tuneVisible && /语速/.test(ui.hint), ui && ui.hint);

  /* ---------- 15. 全离线：所有请求均指向本地 ---------- */
  const net = await evaluate(`(() => {
    const rs = performance.getEntriesByType('resource');
    const ext = rs.filter(r => !r.name.startsWith('http://127.0.0.1:${HTTP_PORT}/'));
    const ogg = rs.filter(r => /\\.ogg/.test(r.name)).length;
    return { total: rs.length, ext: ext.length, extSample: ext.slice(0, 3).map(r => r.name), ogg };
  })()`);
  check('零外链请求（全部资源来自本地）', net && net.ext === 0 && net.total > 10 && net.ogg > 0, JSON.stringify(net));
  check('运行期无 JS 异常 / console.error', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));

  const fails = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - fails}/${results.length} passed`);
  ws.close();
  chrome.kill();
  server.close();
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); chrome.kill(); server.close(); process.exit(2); });