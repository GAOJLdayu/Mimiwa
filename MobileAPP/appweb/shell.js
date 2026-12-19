/* 耳轮日语 App 壳：预排程离线播放 + 学习记账 + 手机界面适配（仅 window.EARJAP_APP 时启用）
 *
 * 与网页版 web/js/app.js 的分工：
 *   - app.js 管：语料/筛选/卡片渲染/三档可见性/收藏/学会/统计/进度存储/设置项
 *   - 本文件管（App 端）：把「读一遍句 → 留白 → 再读一遍…」用 Web Audio AudioBufferSourceNode
 *     按 AudioContext 时钟一次性预排程（6~10 分钟，最多 600 段）；
 *     暂停/切句/改参数时 killScheduled() 把旧段全部 stop()，因此不会叠音；
 *     App 端不读 mp3，只读转码后的 audio/clips/<ID>.<key>.ogg（24kHz Opus 32k 单声道）。
 */
(() => {
  'use strict';
  if (!window.EARJAP_APP) return;

  const E = () => window.EarJap;
  const Cap = window.Capacitor;
  const Shell = (Cap && Cap.Plugins && Cap.Plugins.Shell) ? Cap.Plugins.Shell : null;

  const CLIP_BASE = 'audio/clips/';
  const DUR = window.CLIP_DUR || {};
  const MAX_SEGS = 600;

  // 阶段变速（对标网页版 runLoop）：前 20% 慢、中段原速、末 20% 快。
  // 想关掉阶段变速（全程原速）把它改成 [1, 1, 1] 即可。
  const STAGE_RATES = [0.85, 1.0, 1.12];
  const CONTINUOUS_SEG = 600;      // 连续档：每 10 分钟为一段续排（时钟累计不清零）

  let ctx = null;
  let bus = null;
  const bufCache = new Map();      // 'ID|key' -> AudioBuffer（只保留当前句，切句即清）
  let cur = null;                  // 当前播放会话 { id, sentence, total, startPlayed, offset, loopsBase, baseTurn, plan, played, loopsDone }
  let resume = null;               // 暂停快照 { id, played, total, offset, loopsBase, turn }
  let lastNotify = 0;
  let token = 0;
  let wantPlay = false;
  let holdFinish = false;          // 暂停瞬间恰好到点：只结账，不自动续句
  let tickTimer = null;
  let reschedTimer = null;
  let tickN = 0;

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pad2 = n => String(n).padStart(2, '0');
  const fmt = s => Math.floor(s / 60) + ':' + pad2(Math.floor(s % 60));

  /* ---------------- Web Audio ---------------- */

  function ensureCtx() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC({ latencyHint: 'playback' }); } catch (e) { ctx = new AC(); }
    bus = ctx.createGain();
    bus.gain.value = 1;
    bus.connect(ctx.destination);
    return ctx;
  }

  /* ---------------- 音色轮换（与 audio.js 同规则） ---------------- */

  function poolOf(s) { return E().Snd.autoPool(s); }
  function prefVoice() { return E().Store.state.settings.voice || 'auto'; }

  // 自动模式：第 k 遍用 pool[(baseTurn + k) % len]；指定音色：池里有就用，越性别则回退 pool[0]（forced）
  function voiceFor(pool, baseTurn, k) {
    const pref = prefVoice();
    if (pref !== 'auto') {
      if (pool.indexOf(pref) >= 0) return { key: pref, forced: false, auto: false };
      return { key: pool[0], forced: true, auto: false };
    }
    return { key: pool[(baseTurn + k) % pool.length], forced: false, auto: true };
  }

  async function loadBuffers(s) {
    const keys = poolOf(s);
    const out = {};
    await Promise.all(keys.map(async k => {
      const ck = s.id + '|' + k;
      if (bufCache.has(ck)) { out[k] = bufCache.get(ck); return; }
      try {
        const r = await fetch(CLIP_BASE + s.id + '.' + k + '.ogg');
        if (!r.ok) return;
        const arr = await r.arrayBuffer();
        const b = await ctx.decodeAudioData(arr);
        bufCache.set(ck, b);
        out[k] = b;
      } catch (err) { /* 该音色缺失则跳过 */ }
    }));
    for (const k of [...bufCache.keys()]) if (k.indexOf(s.id + '|') !== 0) bufCache.delete(k);
    return out;
  }

  /* ---------------- 预排程 ---------------- */

  function schedule(s, buffers, startPlayed, total, baseTurn) {
    const set = E().Store.state.settings;
    const baseRate = clamp(Number(set.rate) || 1, 0.6, 1.5);
    const pitch = Number(set.pitch) || 0;
    const pitchMul = pitch ? Math.pow(2, pitch / 12) : 1;
    const gapScale = Number(set.gap) || 1;
    const pool = poolOf(s);
    const t0 = ctx.currentTime + 0.35;      // 留 350ms 起播缓冲，避免起播即迟到
    let t = t0;
    let k = 0;
    const segs = [];
    const baseGap = (0.9 + Math.min(s.chars, 70) * 0.03) * gapScale;

    while (startPlayed + (t - t0) < total - 0.05 && segs.length < MAX_SEGS) {
      const played = startPlayed + (t - t0);
      const frac = clamp(played / total, 0, 1);
      const ph = frac < 0.2 ? 0 : frac < 0.8 ? 1 : 2;
      const chosen = voiceFor(pool, baseTurn, k);
      const buf = buffers[chosen.key] || buffers[pool[0]];
      if (!buf) break;
      const rate = clamp(baseRate * STAGE_RATES[ph] * pitchMul, 0.4, 3);
      const dur = Math.max(0.2, buf.duration / rate);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;
      src.connect(bus);
      try { src.start(t); } catch (err) { break; }
      const gap = baseGap * (ph === 0 ? 1.15 : ph === 2 ? 0.55 : 0.85);
      segs.push({ start: t, end: t + dur, src, key: chosen.key, ph, rate, gap, loop: k });
      t = t + dur + gap;
      k++;
    }
    return { t0, segs, pool, baseTurn };
  }
  // 统计实际交给音频引擎的段数（调试/自检用）

  const stats = { killed: 0, scheduled: 0, started: 0 };

  function killScheduled() {
    if (!cur) return;
    for (const sg of cur.plan.segs) {
      try { sg.src.onended = null; } catch (e) {}
      try { sg.src.stop(); } catch (e) {}
      try { sg.src.disconnect(); } catch (e) {}
      stats.killed++;
    }
  }

  /* ---------------- 通知栏（锁屏文案） ---------------- */

  function notify(kind) {
    if (!Shell) return;
    try {
      if (kind === 'stop') { Shell.stop(); return; }
      const e = E();
      if (!cur) { Shell.stop(); return; }
      const s = cur.sentence;
      const no = s.id.replace('JP-', '');
      const txt = s.text.length > 18 ? s.text.slice(0, 18) + '…' : s.text;
      const title = no + ' · ' + txt;
      const pos = Math.min(cur.total, cur.offset + cur.played);
      const body = fmt(pos) + ' / ' + (cur.offset > 0 || cur.total !== 600 ? fmt(cur.offset + cur.total) : '连续') + ' · 离线播放';
      if (kind === 'start' || kind === 'stop' || kind === 'resume') Shell.start({ title, text: body });
      else Shell.update({ title, text: body });
      lastNotify = Date.now();
    } catch (err) { /* 插件异常不影响播放 */ }
  }

  /* ---------------- 时钟驱动 ---------------- */

  function startTick() {
    stopTick();
    tickTimer = setInterval(() => tick(), 250);
  }
  function stopTick() {
    if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
  }

  function tick(force) {
    if (!cur || !ctx) return;
    const e = E();
    const now = ctx.currentTime;
    const pos = clamp(cur.startPlayed + (now - cur.plan.t0), 0, cur.total);
    const s = cur.sentence;
    let done = 0;
    for (const sg of cur.plan.segs) { if (sg.end <= now) done++; else break; }

    cur.played = pos;
    e.P.sentSec = cur.offset + pos;
    e.P.loops = cur.loopsBase + done;

    // 记账：至少每 1 秒、或 force、或刚结束一整遍
    if (force || done !== cur.loopsDone || pos - (cur._acc || 0) >= 1) {
      const dt = pos - (cur._acc || 0);
      cur._acc = pos;
      if (dt > 0) {
        const r = e.Store.touch(cur.id, dt);
        if (r === 'learned') { e.toast('这句算学会了 ✓'); e.updateStats(); e.renderCard(); }
      }
      while (cur.loopsDone < done) {
        e.Store.addLoops(cur.id, 1);
        cur.loopsDone++;
        e.refreshSrc(true);
        e.updateStats();
      }
      tickN++;
      if (force || tickN % 5 === 0 || done !== cur.loopsDone) e.Store.flush();
    }

    e.updateClock();
    if (Date.now() - lastNotify > 20000) notify('update');
    if (pos >= cur.total - 0.05) finish();
  }

  /* ---------------- 起 / 停 / 完 ---------------- */

  async function begin(opts) {
    const e = E();
    const s = e.view()[e.cur()];
    if (!s) return;
    const my = ++token;
    wantPlay = true;
    killScheduled();
    cur = null;
    stopTick();
    if (!ensureCtx()) { e.toast('音频引擎不可用'); return; }
    if (ctx.state === 'suspended') { try { await ctx.resume(); } catch (err) {} }

    const st = e.Store.state.settings;
    const minutes = Number(st.minutes) || 0;
    const o = opts || {};
    const total = o.total || (minutes ? minutes * 60 : CONTINUOUS_SEG);
    const offset = typeof o.offset === 'number' ? o.offset : 0;
    const loopsBase = typeof o.loopsBase === 'number' ? o.loopsBase : 0;
    const startPlayed = o.fromStart ? 0 : clamp(typeof o.resumeAt === 'number' ? o.resumeAt : 0, 0, Math.max(0, total - 0.5));

    e.P.minutes = minutes;
    // 先把 UI 置为播放态（加载缓冲是异步的，避免点击后没反馈）
    e.P.active = true;
    e.P.token = my;
    e.updatePlayUI();

    let buffers = {};
    try { buffers = await loadBuffers(s); } catch (err) { buffers = {}; }
    if (my !== token || e.view()[e.cur()] !== s) return;      // 加载期间被切句/暂停/重排
    if (!Object.keys(buffers).length) {
      e.P.active = false;
      e.updatePlayUI();
      stopTick();
      e.toast('本句离线音频缺失，请重新安装完整安装包');
      return;
    }
    const baseTurn = typeof o.turn === 'number' ? o.turn : (e.Snd.autoTurnOf(s.id) || 0);
    const plan = schedule(s, buffers, startPlayed, total, baseTurn);
    if (!plan.segs.length) { e.P.active = false; e.updatePlayUI(); e.toast('音频排程失败'); return; }
    stats.scheduled += plan.segs.length;
    stats.started++;

    cur = {
      id: s.id, sentence: s, total, startPlayed, offset, loopsBase, baseTurn,
      plan, played: startPlayed, loopsDone: 0, _acc: startPlayed
    };
    resume = null;
    e.P.active = true;
    e.P.token = my;
    e.P.sentSec = offset + startPlayed;
    e.P.loops = loopsBase;
    try { e.Snd.setNoise(st.noise, st.noiseLv); } catch (err) {}
    e.updatePlayUI();
    e.updateClock();
    e.refreshSrc(true);
    startTick();
    notify('start');
  }

  function start() {
    const e = E();
    if (!e) return;
    if (!e.view().length) return;
    const s = e.view()[e.cur()];
    if (!s) return;
    const canResume = resume && resume.id === s.id && resume.played < resume.total - 0.5;
    if (canResume) {
      begin({ total: resume.total, resumeAt: resume.played, offset: resume.offset, loopsBase: resume.loopsBase, turn: resume.turn });
    } else {
      resume = null;
      begin({ fromStart: true });
    }
  }

  function stop() {
    const e = E();
    token++;
    wantPlay = false;
    stopTick();
    clearTimeout(reschedTimer);
    if (!cur) {
      e.P.active = false;
      e.updatePlayUI();
      try { e.Snd.stopNoise(); } catch (err) {}
      if (ctx) { try { ctx.suspend(); } catch (err) {} }
      notify('stop');
      return;
    }
    holdFinish = true;
    tick(true);                       // 结清到当前时刻
    holdFinish = false;
    if (!cur) {                       // 刚好到点，已被 finish 收尾
      e.P.active = false;
      e.updatePlayUI();
      return;
    }
    const c = cur;
    const turn = (c.baseTurn + c.loopsDone) % c.plan.pool.length;
    e.Snd.setAutoTurn(c.id, turn);
    resume = { id: c.id, played: Math.min(c.total, c.played), total: c.total, offset: c.offset, loopsBase: c.loopsBase, turn };
    killScheduled();
    cur = null;
    e.P.active = false;
    e.P.token++;
    try { e.Snd.stopNoise(); } catch (err) {}
    e.updatePlayUI();
    e.updateStats();
    e.refreshSrc(true);
    notify('stop');
    if (ctx) { try { ctx.suspend(); } catch (err) {} }
  }

  function finish() {
    if (!cur) return;
    const e = E();
    const c = cur;
    const st = e.Store.state.settings;
    const minutes = Number(st.minutes) || 0;
    const segCount = c.plan.segs.length;

    if (c.total > c.played) {
      const r = e.Store.touch(c.id, c.total - c.played);
      if (r === 'learned') { e.toast('这句算学会了 ✓'); e.renderCard(); }
      c.played = c.total;
    }
    while (c.loopsDone < segCount) { e.Store.addLoops(c.id, 1); c.loopsDone++; }
    const turnAfter = (c.baseTurn + segCount) % c.plan.pool.length;
    e.Snd.setAutoTurn(c.id, turnAfter);
    e.Store.flush();

    wantPlay = false;
    killScheduled();
    cur = null;
    stopTick();
    e.P.active = false;
    e.P.token++;
    e.P.loops = 0;
    e.updatePlayUI();
    e.updateStats();
    e.updateClock();
    notify('stop');
    if (holdFinish) { resume = null; e.refreshSrc(true); return; }

    if (!st.autoNext) { resume = null; e.toast('本句到点'); return; }

    if (minutes === 0) {
      // 连续档：同一句接着排下一段 10 分钟，时钟与遍数累计
      begin({ total: CONTINUOUS_SEG, resumeAt: 0, offset: c.offset + c.total, loopsBase: c.loopsBase + segCount, turn: turnAfter });
      return;
    }
    // 到点自动下一句（当前筛选列表内）；列表末尾停
    const v = e.view();
    const i = v.findIndex(x => x.id === c.id);
    if (i < 0 || i + 1 >= v.length) { resume = null; e.refreshSrc(true); e.toast('这一组到头了'); return; }
    resume = null;
    e.setCur(i + 1, false);
    start();
  }

  /* ---------------- 外部接口（app.js 在各接缝调用） ---------------- */

  window.AppSession = {
    start,
    stop,
    tick,
    get running() { return !!cur; },
    get stats() { return { killed: stats.killed, scheduled: stats.scheduled, started: stats.started }; },
    get state() {
      if (!cur) return null;
      const segs = cur.plan.segs;
      return {
        id: cur.id, played: cur.played, total: cur.total, segs: segs.length,
        keys: segs.slice(0, 16).map(x => x.key),
        rates: segs.slice(0, 16).map(x => Math.round(x.rate * 1000) / 1000),
        phs: segs.slice(0, 16).map(x => x.ph),
        tail: segs.slice(-4).map(x => ({ ph: x.ph, rate: Math.round(x.rate * 1000) / 1000 })),
        phCounts: (() => { const c = [0, 0, 0]; for (const x of segs) c[x.ph]++; return c; })(),
        rateByPh: (() => { const m = {}; for (const x of segs) m[x.ph] = Math.round(x.rate * 1000) / 1000; return m; })(),
        pool: cur.plan.pool.slice(), baseTurn: cur.baseTurn,
        offset: cur.offset, loopsBase: cur.loopsBase,
        now: ctx ? ctx.currentTime : 0, t0: cur.plan.t0,
        ctxState: ctx ? ctx.state : 'none'
      };
    },

    onSwitch() {
      const was = !!cur || wantPlay;
      if (cur) stop();
      else {
        token++;
        resume = null;
        stopTick();
        if (ctx) { try { ctx.suspend(); } catch (err) {} }
      }
      wantPlay = was;
    },
    afterSwitch() {
      if (!wantPlay || cur) return;
      start();
    },
    onViewChange() {
      const was = !!cur || wantPlay;
      if (cur) { stop(); resume = null; }
      else { token++; resume = null; stopTick(); }
      if (was) start();
    },
    setMinutes(min) {
      const e = E();
      e.P.minutes = min;
      e.applyVis();
      if (cur) {
        tick(true);
        if (!cur) return;
        const c = cur;
        const was = wantPlay;
        stop();
        if (!was) return;
        resume = null;
        e.P.sentSec = 0;
        e.P.loops = 0;
        start();
      } else {
        resume = null;
        e.P.sentSec = 0;
        e.P.loops = 0;
        e.updateClock();
      }
    },
    reschedule(immediate) {
      const e = E();
      if (!cur) { e.refreshSrc(true); return; }
      clearTimeout(reschedTimer);
      const run = () => {
        if (!cur) return;
        tick(true);
        if (!cur) return;
        const c = cur;
        const turn = (c.baseTurn + c.loopsDone) % c.plan.pool.length;
        begin({ total: c.total, resumeAt: c.played, offset: c.offset, loopsBase: c.loopsBase, turn });
      };
      if (immediate) run(); else reschedTimer = setTimeout(run, 300);
    },
    refreshBadge(quiet) {
      const e = E();
      const badge = document.getElementById('srcBadge');
      if (!badge) return;
      const s = e.view()[e.cur()];
      if (!s) { badge.textContent = '音源：—'; return; }
      const pool = poolOf(s);
      let v;
      if (cur && cur.id === s.id) {
        v = voiceFor(pool, cur.baseTurn, cur.loopsDone);
      } else {
        const b = e.Snd.autoTurnOf(s.id) || 0;
        if (resume && resume.id === s.id) v = voiceFor(pool, resume.turn, 0);
        else v = voiceFor(pool, b, 0);
      }
      badge.innerHTML = '母带：' + e.Snd.labelOf(v.key) +
        (v.forced ? ' <span style="color:#b23a2b">（按句子标注换人）</span>'
          : ' <span class="dim">· ' + (v.auto ? '自动轮换' : '指定音色') + '</span>');
    },
    command(action) {
      const e = E();
      if (!e) return;
      if (action === 'toggle') { e.P.active ? stop() : start(); }
      else if (action === 'stop') stop();
      else if (action === 'next') e.nextSentence();
      else if (action === 'prev') e.prevSentence();
      else if (action === 'resume') start();
    }
  };

  /* ---------------- 手机界面适配（DOM 小改造） ---------------- */

  function setupUI() {
    const d = document.documentElement;
    d.classList.add('app');
    const $ = sel => document.querySelector(sel);

    // 1) 顶栏：隐藏快捷键按钮；导出/导入/清理收进「⋯」菜单
    const acts = $('.top-actions');
    if (acts) {
      const keysBtn = $('#btnKeys');
      if (keysBtn) keysBtn.hidden = true;
      const menu = document.createElement('details');
      menu.className = 'menu';
      menu.innerHTML = '<summary class="ghost" title="更多">⋯</summary><div class="menu-body"></div>';
      const body = menu.querySelector('.menu-body');
      ['#btnExport', '#btnImport', '#btnReset'].forEach(sel => {
        const b = $(sel);
        if (b) { b.classList.add('menu-item'); body.appendChild(b); }
      });
      acts.appendChild(menu);
      document.addEventListener('click', ev => { if (!menu.contains(ev.target)) menu.open = false; });
    }
    const brandSmall = $('.brand-txt small');
    if (brandSmall) brandSmall.textContent = '一句听十分钟 · 离线版';

    // 2) 底栏：.deck 重组。音色/参数收进 details.tune-fold；加「选句」抽屉按钮
    const deck = $('.deck');
    const tune = $('.tune');
    if (deck && tune) {
      const fold = document.createElement('details');
      fold.className = 'tune-fold';
      fold.innerHTML = '<summary><span>音色与参数</span><span class="fold-hint" id="tuneHint"></span></summary>';
      tune.parentNode.insertBefore(fold, tune);
      fold.appendChild(tune);
      const hint = fold.querySelector('.fold-hint');
      const refreshHint = () => {
        const st = E().Store.state.settings;
        if (hint) hint.textContent = '语速 ' + Number(st.rate).toFixed(2) + '× · 音色 ' + (st.voice === 'auto' ? '自动' : E().Snd.nameOf(st.voice));
      };
      fold.addEventListener('toggle', refreshHint); refreshHint();
      deck.appendChild(fold);
      // 滑杆变化时也更新标题摘要
      ['rate', 'voice'].forEach(id => { const el = $('#' + id); if (el) el.addEventListener('change', refreshHint); });
    }
    const rec = $('#btnRec'); if (rec) rec.hidden = true;
    const recbar = $('#recbar'); if (recbar) recbar.hidden = true;
    const row2 = $('.deck-right .row2');
    if (row2) {
      const pick = document.createElement('button');
      pick.id = 'btnPick'; pick.className = 'ghost sm pick'; pick.innerHTML = '选句 ▾';
      row2.appendChild(pick);
      const side = $('.side');
      const mask = document.createElement('div');
      mask.className = 'sheet-mask'; mask.id = 'sheetMask';
      document.body.appendChild(mask);
      const open = v => {
        side.classList.toggle('open', v);
        mask.classList.toggle('on', v);
        document.body.classList.toggle('sheet-on', v);
        if (v) { const on = side.querySelector('.row.on'); if (on) on.scrollIntoView({ block: 'center' }); }
      };
      pick.onclick = () => open(!side.classList.contains('open'));
      mask.onclick = () => open(false);
      const list = $('#list');
      if (list) list.addEventListener('click', ev => { if (ev.target.closest('.row')) setTimeout(() => open(false), 120); });
    }

    // 3) 抽屉里的筛选：手机上默认只展开「难度层级 / 学习状态」
    document.querySelectorAll('.filters .fgroup').forEach((g, i) => {
      const h = g.querySelector('h4');
      const title = h ? h.textContent : '';
      if (title.indexOf('难度层级') < 0 && title.indexOf('学习状态') < 0) g.removeAttribute('data-open');
    });

    // 4) 帮助文案里的「录制」在 App 版不适用，改写成离线内置母带
    const ol2 = document.querySelector('#help ol li:nth-child(2)');
    if (ol2) ol2.innerHTML = '<b>母带全部内置。</b>8 位 VOICEVOX 开源角色的音频已随安装包离线内置（约 300MB），不联网、不登录、无广告；App 版不提供录音。';
    const helpNote = document.querySelector('#help p.dim');
    if (helpNote) helpNote.insertAdjacentHTML('afterend',
      '<p class="dim">字体：Noto Serif JP 子集（SIL Open Font License 1.1）。界面声音与日文语料为本地离线资源。</p>');

    // 5) 当前模式同步到 html[data-mode]（modeTip 只在盲听/半提示出现，所以观察 #modes 的 class 变化）
    const html = document.documentElement;
    const syncMode = () => {
      const on = document.querySelector('#modes button.on');
      if (on && on.dataset.mode) html.dataset.mode = on.dataset.mode;
      // 手机上没有 H 键：把盲听/半提示提示语里的键盘说法换掉
      const tip = document.getElementById('modeTip');
      if (tip && !tip.hidden) {
        tip.textContent = html.dataset.mode === 'blind'
          ? '盲听模式 · 点下方档位可切到半提示 / 精学'
          : '半提示模式 · 只看讲解，点下方档位可看全文';
      }
    };
    const mo = new MutationObserver(syncMode);
    const modesEl = $('#modes');
    if (modesEl) mo.observe(modesEl, { subtree: true, attributes: true, attributeFilter: ['class'] });
    syncMode();

    // 6) 长句自动降字号：按语料 chars 给 #jp 打 data-len
    const jp = $('#jp');
    const fitJp = () => {
      const e = E();
      if (!e || !jp) return;
      const s = e.view()[e.cur()];
      jp.dataset.len = !s ? '' : (s.chars > 42 ? 'xl' : s.chars > 28 ? 'long' : '');
      // 超长句子（>52 字）再高一档压缩行高，避免把中文和解释挤出屏幕
      jp.style.lineHeight = (s && s.chars > 52) ? '1.85' : '';
    };
    if (jp) new MutationObserver(fitJp).observe(jp, { childList: true });
    fitJp();

    // 7) 导出进度：走原生 Shell.saveText → 系统分享保存
    const exp = $('#btnExport');
    if (exp && Shell && Shell.saveText) {
      exp.onclick = () => {
        const e = E();
        const dt = new Date();
        const name = 'earjap-progress-' + dt.getFullYear() + pad2(dt.getMonth() + 1) + pad2(dt.getDate()) + '.json';
        try {
          Shell.saveText({ filename: name, text: e.Store.exportJSON() });
          e.toast('已生成进度文件');
        } catch (err) { e.toast('导出失败：' + (err && err.message || err)); }
      };
    }
  }

  /* ---------------- 启动 ---------------- */

  function boot() {
    try {
      setupUI();
      const e = E();
      if (e) { e.refreshSrc(true); }
      if (Shell && Shell.addListener) {
        Shell.addListener('command', data => window.AppSession.command(data && data.action));
      }
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && cur) tick();
      });
      // 首次点按屏幕时把 AudioContext 状态推进（部分机型需要用户手势解锁音频）
      document.addEventListener('pointerdown', () => {
        if (ctx && ctx.state === 'suspended' && wantPlay) { try { ctx.resume(); } catch (err) {} }
      }, { passive: true });
    } catch (err) {
      console.error('[AppSession] boot failed:', err);
    }
  }

  // app.js 先执行完 boot()，本脚本随后执行；若立即就绪就直接 boot
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else setTimeout(boot, 0);
})();