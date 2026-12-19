/* 耳轮日语版 · 主逻辑 */
(function () {
  'use strict';

  const C = window.CORPUS;
  const root = document.body;
  if (!C || !C.sentences) {
    root.innerHTML = '<div style="padding:48px;font:14px/1.8 sans-serif">语料没加载上。' +
      '先在项目根目录跑 <code>python pipeline/01_build_corpus.py</code>，再刷新。</div>';
    return;
  }

  const S = C.sentences;
  const N = S.length;
  const byId = new Map(S.map(s => [s.id, s]));
  const Store = window.Store.init();
  const set = Store.state.settings;

  const $ = sel => document.querySelector(sel);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  // App 构建（sync_web.py 注入 window.EARJAP_APP）时，播放/记账交给 shell.js 的 AppSession；
  // 网页端 APP 为 false，下面的原有逻辑原样跑。
  const APP = !!window.EARJAP_APP;
  const appS = () => (APP && window.AppSession) ? window.AppSession : null;

  /* ---------------- 筛选 ---------------- */

  const F = {
    lv: new Set(), domain: new Set(), gender: new Set(), register: new Set(),
    rel: new Set(), speech: new Set(), gfam: new Set(),
    status: 'all', q: ''
  };

  let view = [];
  let cur = 0;

  const DOMAIN_LABEL = {};
  C.taxonomy.domain.forEach(d => { DOMAIN_LABEL[d.id] = d.label; });
  const REL_LABEL = {};
  C.taxonomy.rel.forEach(d => { REL_LABEL[d.id] = d.label; });
  const REG_LABEL = {};
  C.taxonomy.register.forEach(d => { REG_LABEL[d.id] = d.label; });
  const GEN_LABEL = {};
  C.taxonomy.gender.forEach(d => { GEN_LABEL[d.id] = d.label; });
  const SPEECH_LABEL = {};
  C.taxonomy.speech.forEach(d => { SPEECH_LABEL[d.id] = d.label; });

  S.forEach(s => {
    s._h = [
      s.id, s.text, s.kana, s.zh, s.note, s.scenario, s.grammar,
      DOMAIN_LABEL[s.domain] || '', REL_LABEL[s.rel] || '',
      REG_LABEL[s.register] || '', GENERIC(s.speech)
    ].join(' ').toLowerCase();
  });

  function GENERIC(sp) { return SPEECH_LABEL[sp] || sp || ''; }

  function chips(el, items, set_, key) {
    el.innerHTML = items.map(it => {
      const n = it.n != null ? '<span class="n">' + it.n + '</span>' : '';
      return '<button class="chip" data-k="' + key + '" data-v="' + it.id + '">' + esc(it.label) + n + '</button>';
    }).join('');
    el.onclick = e => {
      const b = e.target.closest('.chip');
      if (!b) return;
      const v = b.dataset.v;
      const bag = F[b.dataset.k];
      if (bag.has(v)) bag.delete(v); else bag.add(v);
      b.classList.toggle('on');
      apply();
    };
  }

  function buildFilters() {
    chips($('#fLv'), C.meta.levels.map(l => ({ id: l.id, label: l.id + ' ' + l.name, n: l.n })), null, 'lv');
    chips($('#fDomain'), C.taxonomy.domain, null, 'domain');
    chips($('#fGender'), C.taxonomy.gender.map(g => ({ id: g.id, label: g.label })), null, 'gender');
    chips($('#fRegister'), C.taxonomy.register.map(g => ({ id: g.id, label: g.label })), null, 'register');
    chips($('#fRel'), C.taxonomy.rel.map(g => ({ id: g.id, label: g.label })), null, 'rel');
    chips($('#fSpeech'), C.taxonomy.speech.filter(x => x.n > 0).map(g => ({ id: g.id, label: g.label, n: g.n })), null, 'speech');
    chips($('#fGfam'), C.taxonomy.gfamily.map(g => ({ id: g.id, label: g.id, n: g.n })), null, 'gfam');

    const st = $('#fStatus');
    st.innerHTML = [
      { id: 'all', label: '全部' }, { id: 'todo', label: '未学' },
      { id: 'done', label: '已学' }, { id: 'star', label: '收藏' }
    ].map(x => '<button class="chip' + (F.status === x.id ? ' on' : '') + '" data-s="' + x.id + '">' + x.label + '</button>').join('');
    st.onclick = e => {
      const b = e.target.closest('.chip');
      if (!b) return;
      F.status = b.dataset.s;
      Array.from(st.children).forEach(c => c.classList.toggle('on', c.dataset.s === F.status));
      apply();
    };

    document.querySelectorAll('#filters .fgroup > h4').forEach(h => {
      h.addEventListener('click', () => h.parentElement.toggleAttribute('data-open'));
    });
  }

  function apply(keep) {
    const q = F.q.trim().toLowerCase();
    view = S.filter(s => {
      if (F.lv.size && !F.lv.has('L' + s.lv)) return false;
      if (F.domain.size && !F.domain.has(s.domain)) return false;
      if (F.gender.size && !F.gender.has(s.gender)) return false;
      if (F.register.size && !F.register.has(s.register)) return false;
      if (F.rel.size && !F.rel.has(s.rel)) return false;
      if (F.speech.size && !F.speech.has(s.speechStd)) return false;
      if (F.gfam.size && !F.gfam.has(s.gfamily)) return false;
      const st = Store.state.sent[s.id] || {};
      if (F.status === 'todo' && st.learned) return false;
      if (F.status === 'done' && !st.learned) return false;
      if (F.status === 'star' && !st.star) return false;
      if (q && s._h.indexOf(q) < 0) return false;
      return true;
    });
    if (!keep) cur = 0;
    cur = clamp(cur, 0, Math.max(view.length - 1, 0));
    renderList();
    renderCard();
    if (APP) {
      P.sentSec = 0;
      P.loops = 0;
      updateClock();
      const a = appS();
      if (a && a.onViewChange) a.onViewChange();
      return;
    }
    if (P.active) {
      P.sentSec = 0;
      P.loops = 0;
      updateClock();
      Snd.stop();
      P.token++;
      runLoop(P.token);
    }
  }

  /* ---------------- 列表 ---------------- */

  function renderList() {
    const box = $('#list');
    const cap = 600;
    const shown = view.slice(0, cap);
    const html = shown.map((s, i) => {
      const st = Store.state.sent[s.id] || {};
      const no = s.id.replace('JP-', '').replace('-', '·');
      return '<div class="row' + (i === cur ? ' on' : '') + '" data-i="' + i + '" data-lv="L' + s.lv + '">' +
        '<span class="no">' + no + '</span>' +
        '<div class="txt"><div class="jp-l">' + esc(s.text) + '</div>' +
        '<div class="sub">' + esc(s.zh) + '</div></div>' +
        '<span class="mk">' + (st.learned ? '✓' : st.star ? '★' : '') + '</span>' +
        '</div>';
    }).join('');
    box.innerHTML = html || '<div style="padding:20px;color:#8b8378;font-size:12px">没有符合条件的句子</div>';
    $('#listCount').textContent = view.length + ' 句' + (view.length > cap ? '（显示前 ' + cap + '）' : '');
  }

  $('#list').addEventListener('click', e => {
    const row = e.target.closest('.row');
    if (!row) return;
    setCur(Number(row.dataset.i), true);
  });

  function highlight() {
    const rows = $('#list').children;
    for (let i = 0; i < rows.length; i++) rows[i].classList.toggle('on', i === cur);
  }

  /* ---------------- 卡片 ---------------- */

  function jpHTML(s) {
    if (set.ruby === 'kana') return esc(s.kana);
    return s.tokens.map(t => t.r
      ? '<ruby>' + esc(t.t) + '<rt>' + esc(t.r) + '</rt></ruby>'
      : esc(t.t)).join('');
  }

  function renderCard() {
    const s = view[cur];
    const card = $('#card');
    if (!s) {
      card.classList.remove('has');
      $('#cardEmpty').hidden = false;
      return;
    }
    card.classList.add('has');
    card.dataset.lv = 'L' + s.lv;               // App 端按难度层级给卡片上色（mobile.css 用）
    $('#cardEmpty').hidden = true;

    const lv = C.meta.levels[s.lv - 1];
    const badges = [];
    badges.push('<span class="badge lv">' + s.id.replace('JP-', '') + '</span>');
    badges.push('<span class="badge">' + esc(lv.name) + '</span>');
    badges.push('<span class="badge">' + esc(DOMAIN_LABEL[s.domain] || s.domain) + '</span>');
    badges.push('<span class="badge">' + esc(REG_LABEL[s.register] || s.register) + '</span>');
    if (s.gender !== 'any') badges.push('<span class="badge g">' + esc(GEN_LABEL[s.gender]) + '</span>');
    badges.push('<span class="badge">' + esc(REL_LABEL[s.rel] || s.rel) + '</span>');
    if (s.speechStd !== 'other') badges.push('<span class="badge">' + esc(SPEECH_LABEL[s.speechStd] || '') + '</span>');
    if (s.hasPitch) badges.push('<span class="badge">音调标注</span>');
    const st = Store.state.sent[s.id] || {};
    if (st.learned) badges.push('<span class="badge g">已学</span>');
    $('#badges').innerHTML = badges.join('');

    const jp = $('#jp');
    jp.className = 'jp' + (set.ruby === 'kanji' ? ' kanji' : set.ruby === 'kana' ? ' kana' : '');
    jp.innerHTML = jpHTML(s);

    $('#zh').textContent = s.zh;

    $('#meta').innerHTML = [
      '<span><b>' + s.mora + '</b> 拍</span>',
      '<span><b>' + s.chars + '</b> 字</span>',
      '<span>场景 <b>' + esc(s.scenario) + '</b></span>',
      '<span>语法 <b>' + esc(s.grammar) + '</b></span>',
      '<span>语域 <b>' + esc(REG_LABEL[s.register] || s.register) + '</b></span>'
    ].join('');

    $('#terms').innerHTML = s.terms.map(t =>
      '<button class="term" data-w="' + esc(t.w) + '">' +
      '<span class="w">' + esc(t.w) + '</span>' +
      (t.r ? '<span class="r">' + esc(t.r) + '</span>' : '') +
      (t.zh ? '<span class="z">' + esc(t.zh) + '</span>' : '') +
      '</button>').join('');

    let note = esc(s.note).replace(/`([^`]+)`/g, '<code>$1</code>');
    note = note.replace(/\[(\d)\]/g, '<em>[$1]</em>');
    $('#note').innerHTML = note;

    applyVis();
    refreshSrc();
    $('#btnStar').textContent = st.star ? '★ 已收藏' : '☆ 收藏';
    $('#btnStar').classList.toggle('on', !!st.star);
    $('#btnMark').textContent = st.learned ? '✓ 已学会' : '标记已学会';
    $('#btnMark').classList.toggle('on', !!st.learned);
  }

  // 三档与 EarLoop 一致：
  //   blind 盲听（全隐）→ hint 半提示（日文和中文隐，留讲解）→ study 精学（全开）
  function applyVis() {
    const s = view[cur];
    const blind = set.mode === 'blind';
    const hint = set.mode === 'hint';
    $('#jp').classList.toggle('hide', blind || hint);
    $('#zh').classList.toggle('hide', blind || hint || !set.showZh);
    $('#meta').classList.toggle('hide', blind);
    $('#terms').classList.toggle('hide', blind || hint || !set.showTerms);
    $('#note').classList.toggle('hide', blind);
    $('#cardEmpty').hidden = !!s;
    const tip = $('#modeTip');
    if (s && blind) { tip.hidden = false; tip.textContent = '盲听模式 · 按 H 切到半提示 / 全提示'; }
    else if (s && hint) { tip.hidden = false; tip.textContent = '半提示模式 · 只看讲解，按 H 切到全提示'; }
    else tip.hidden = true;

    $('#tgRuby').textContent = '注音：' + (set.ruby === 'ruby' ? '汉字+假名' : set.ruby === 'kanji' ? '仅汉字' : '仅假名');
    $('#tgRuby').classList.toggle('on', set.ruby !== 'kanji');
    $('#tgZh').textContent = '中文：' + (set.showZh ? '显示' : '隐藏');
    $('#tgZh').classList.toggle('on', !!set.showZh);
    $('#tgTerms').textContent = '词汇：' + (set.showTerms ? '显示' : '隐藏');
    $('#tgTerms').classList.toggle('on', !!set.showTerms);

    Array.from($('#modes').children).forEach(b => b.classList.toggle('on', b.dataset.mode === set.mode));
    Array.from($('#minutes').children).forEach(b => b.classList.toggle('on', Number(b.dataset.min) === set.minutes));
  }

  async function refreshSrc(quiet) {
    const s = view[cur];
    const badge = $('#srcBadge');
    if (!s) { badge.textContent = '音源：—'; return; }
    if (APP) {
      const a = appS();
      if (a && a.refreshBadge) a.refreshBadge(quiet);
      else badge.textContent = '母带：离线内置';
      return;
    }
    if (!quiet) badge.textContent = '音源：检测中…';
    let info;
    try { info = await Snd.sourceOf(s); } catch (e) { info = { kind: 'none' }; }
    if (view[cur] !== s) return;
    if (info.kind === 'clip') {
      badge.innerHTML = '音源：本机录音 ' + (info.dur ? info.dur.toFixed(1) + 's' : '') +
        ' <button class="link" id="delClip" style="margin-left:4px">删除</button>';
      const btn = $('#delClip');
      if (btn) btn.onclick = async () => {
        await Clips.del(s.id);
        toast('已删除本句录音');
        refreshSrc();
      };
    } else if (info.kind === 'file') {
      const pref = set.voice || 'auto';
      badge.innerHTML = '母带：' + Snd.labelOf(info.v) +
        (info.forced ? ' <span style="color:#b23a2b">（按句子标注换人）</span>'
          : ' <span class="dim">· ' + (pref === 'auto' ? '自动轮换' : '指定音色') + '</span>');
    } else if (info.kind === 'tts') {
      badge.textContent = '兜底语音：' + info.name + '（母带缺失）';
    } else {
      badge.innerHTML = '音源：无 —— 先跑 04_voicevox_masters.py 或录一遍';
    }
  }

  /* ---------------- 选择与播放 ---------------- */

  const P = { active: false, token: 0, sentSec: 0, loops: 0, last: 0, minutes: 10 };
  let ticker = null;

  function setCur(i, keepPlaying) {
    i = clamp(i, 0, Math.max(view.length - 1, 0));
    const changed = i !== cur;
    const a = appS();
    if (a && a.onSwitch) a.onSwitch();
    cur = i;
    Store.setPos(i);
    highlight();
    renderCard();
    if (changed) {
      P.sentSec = 0;
      P.loops = 0;
      updateClock();
    }
    if (APP) {
      if (a && a.afterSwitch) a.afterSwitch();
      return;
    }
    if (keepPlaying && P.active) {
      Snd.stop();
      P.token++;
      runLoop(P.token);
    }
  }

  function updatePlayUI() {
    $('#btnPlay').classList.toggle('playing', P.active);
    $('#meter').classList.toggle('playing', P.active);
    updateMeterText();
  }

  function updateMeterText() {
    const st = $('#meterState');
    if (!st) return;
    if (P.active) st.textContent = '播放中 · 第 ' + (P.loops + 1) + ' 遍';
    else if (P.sentSec > 0) st.textContent = '已暂停 · 第 ' + P.loops + ' 遍';
    else st.textContent = APP ? '待机 · 点 ▶ 开始' : '待机 · 按空格开始';
  }

  function updateClock() {
    const total = P.minutes > 0 ? P.minutes * 60 : 0;
    const sec = P.sentSec;
    const mm = Math.floor(sec / 60);
    const ss = Math.floor(sec % 60);
    $('#clock').textContent = mm + ':' + String(ss).padStart(2, '0');
    $('#loops').textContent = '×' + P.loops;
    const c = 276.46;
    const ratio = total ? sec / total : (sec % 60) / 60;
    $('#ringFg').style.strokeDashoffset = String(c * (1 - clamp(ratio, 0, 1)));
    updateMeterText();
  }

  function startTicker() {
    if (APP) return;
    if (ticker) return;
    P.last = performance.now();
    ticker = setInterval(tick, 200);
  }
  function stopTicker() {
    if (ticker) { clearInterval(ticker); ticker = null; }
  }

  function tick() {
    if (APP) return;                      // App 端由 shell.js 读 AudioContext 时钟驱动
    if (!P.active) return;
    const now = performance.now();
    let dt = (now - P.last) / 1000;
    P.last = now;
    if (dt > 2) dt = 0.2;                 // 切后台回来别一次跳几十秒
    const s = view[cur];
    if (!s) return;
    if (Store.touch(s.id, dt) === 'learned') {
      toast('这句算学会了 ✓');
      updateStats();
    }
    P.sentSec += dt;
    const total = P.minutes > 0 ? P.minutes * 60 : 0;
    if (total && P.sentSec >= total) {
      if (set.autoNext) nextSentence();
      else { pause(); toast('本句到点'); }
      return;
    }
    updateClock();
  }

  async function runLoop(token) {
    while (P.active && P.token === token) {
      const s = view[cur];
      if (!s) return;
      const total = P.minutes > 0 ? P.minutes * 60 : 0;
      const ratio = total ? P.sentSec / total : (P.sentSec % 60) / 60;
      const ph = ratio < 0.2 ? 0 : ratio < 0.8 ? 1 : 2;
      const rate = (set.rate || 1) * (ph === 0 ? 0.85 : ph === 2 ? 1.12 : 1);
      try {
        await Snd.play(s, { rate, pitch: set.pitch || 0 });
      } catch (err) {
        if (P.token !== token) return;
        P.active = false;
        updatePlayUI();
        stopTicker();
        toast('播放失败：' + (err.message || '没有可用音源') + '。先录一遍这句，或把音频放 audio/clips/。');
        return;
      }
      if (!P.active || P.token !== token) return;
      P.loops++;
      Store.addLoops(s.id, 1);
      refreshSrc(true);             // 自动轮换后，徽章换成即将读下一遍的角色
      updateClock();
      const gap = (0.9 + Math.min(s.chars, 70) * 0.03) * (set.gap || 1) *
        (ph === 0 ? 1.15 : ph === 2 ? 0.55 : 0.85);
      await sleep(gap * 1000);
    }
  }

  function play() {
    if (APP) {
      const a = appS();
      if (a && a.start) a.start();
      return;
    }
    if (!view.length) return;
    if (!view[cur]) cur = 0;
    if (P.active) return;
    P.active = true;
    P.token++;
    P.last = performance.now();
    if (P.minutes !== set.minutes) P.minutes = set.minutes;
    updatePlayUI();
    updateClock();
    startTicker();
    Snd.setNoise(set.noise, set.noiseLv);
    runLoop(P.token);
  }

  function pause() {
    if (APP) {
      const a = appS();
      if (a && a.stop) a.stop();
      return;
    }
    if (!P.active) return;
    P.active = false;
    P.token++;
    Snd.stop();
    Snd.stopNoise();
    stopTicker();
    updatePlayUI();
    Store.flush();
  }

  function nextSentence() {
    if (cur + 1 < view.length) {
      setCur(cur + 1, P.active);
      toast('下一句：' + view[cur].id.replace('JP-', ''));
    } else {
      pause();
      toast('这一组到头了');
    }
  }

  function prevSentence() {
    if (cur > 0) setCur(cur - 1, P.active);
  }

  /* ---------------- 录音 ---------------- */

  let recTimer = null;

  async function startRec() {
    if (APP) return;                      // App 版不提供录音（不申请麦克风权限）
    const s = view[cur];
    if (!s) return;
    if (P.active) pause();
    $('#btnRec').disabled = true;
    try {
      await Recorder.start();
    } catch (e) {
      $('#btnRec').disabled = false;
      toast('录音没开起来：' + (e.message || e.name || '检查麦克风权限'));
      return;
    }
    $('#btnRec').disabled = false;
    $('#btnRec').classList.add('on');
    $('#btnRec').textContent = '■ 停止';
    $('#recbar').hidden = false;
    recTimer = setInterval(() => {
      $('#recTime').textContent = Recorder.elapsed().toFixed(1) + 's';
    }, 100);
  }

  async function stopRec() {
    const s = view[cur];
    const out = await Recorder.stop();
    clearInterval(recTimer);
    recTimer = null;
    $('#recbar').hidden = true;
    $('#btnRec').classList.remove('on');
    $('#btnRec').textContent = '● 录制';
    if (!out) { toast('没录到声音，再试一次'); return; }
    await Clips.put(s.id, out.blob, out.dur);
    toast('录好了 ' + out.dur.toFixed(1) + ' 秒，开始循环');
    refreshSrc();
    Snd.play(s, { rate: set.rate || 1, pitch: set.pitch || 0 }).catch(() => { });
  }

  function cancelRec() {
    Recorder.cancel();
    clearInterval(recTimer);
    recTimer = null;
    $('#recbar').hidden = true;
    $('#btnRec').classList.remove('on');
    $('#btnRec').textContent = '● 录制';
  }

  /* ---------------- 统计 / 热力 ---------------- */

  function updateStats() {
    const s = Store.stats();
    $('#stHours').textContent = s.hours.toFixed(1);
    $('#stLearned').textContent = s.learned;
    $('#stToday').textContent = s.today;
    $('#stStreak').textContent = s.streak;
    const days = Store.heat(14);
    const max = Math.max(30, ...days.map(d => d.min));
    $('#heatCells').innerHTML = days.map(d => {
      const t = d.min / max;
      const bg = d.min <= 0 ? '#eee8dc' : t > 0.75 ? '#b23a2b' : t > 0.45 ? '#c98f6f' : t > 0.2 ? '#e0c3b1' : '#ecd9cb';
      return '<i title="' + d.key + ' · ' + Math.round(d.min) + ' 分钟" style="background:' + bg + '"></i>';
    }).join('');
    $('#heatSum').textContent = Math.round(days.reduce((a, b) => a + b.min, 0)) + ' 分钟';
  }

  /* ---------------- 提示 ---------------- */

  let toastT = null;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove('on'), 2600);
  }

  /* ---------------- 显示开关（按钮与快捷键共用） ---------------- */

  function setMode(m) {
    set.mode = m;
    Store.set('mode', m);
    applyVis();
  }

  // 与 EarLoop 的 H 键一致：全提示 → 隐藏 → 半提示 → 全提示
  function cycleMode() {
    const next = set.mode === 'study' ? 'blind' : set.mode === 'blind' ? 'hint' : 'study';
    setMode(next);
    toast(next === 'blind' ? '盲听（全隐）' : next === 'hint' ? '半提示（只看讲解）' : '精学（全开）');
  }

  function cycleRuby() {
    set.ruby = set.ruby === 'ruby' ? 'kanji' : set.ruby === 'kanji' ? 'kana' : 'ruby';
    Store.set('ruby', set.ruby);
    renderCard();
  }

  function toggleZh() {
    set.showZh = !set.showZh;
    Store.set('showZh', set.showZh);
    applyVis();
  }

  function toggleTerms() {
    set.showTerms = !set.showTerms;
    Store.set('showTerms', set.showTerms);
    applyVis();
  }

  function nudgeRate(delta) {
    const v = clamp(Math.round(((set.rate || 1) + delta) * 100) / 100, 0.6, 1.5);
    set.rate = v;
    $('#rate').value = v;
    $('#vRate').textContent = v.toFixed(2) + '×';
    Store.set('rate', v);
    toast('语速 ' + v.toFixed(2) + '×');
  }

  /* ---------------- 绑定 ---------------- */

  function bind() {
    $('#btnPlay').onclick = () => { P.active ? pause() : play(); };
    $('#btnNext').onclick = () => nextSentence();
    $('#btnPrev').onclick = () => prevSentence();
    $('#btnRec').onclick = () => { Recorder.active ? stopRec() : startRec(); };
    $('#btnRecStop').onclick = () => stopRec();
    $('#btnRecCancel').onclick = () => cancelRec();

    $('#modes').onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      setMode(b.dataset.mode);
    };

    $('#minutes').onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      set.minutes = Number(b.dataset.min);
      Store.set('minutes', set.minutes);
      P.minutes = set.minutes;
      if (APP) {
        const a = appS();
        if (a && a.setMinutes) a.setMinutes(set.minutes);
        else { P.sentSec = 0; P.loops = 0; applyVis(); updateClock(); }
        return;
      }
      P.sentSec = 0;
      P.loops = 0;
      applyVis();
      updateClock();
      if (P.active) { Snd.stop(); P.token++; runLoop(P.token); }
    };

    $('#tgRuby').onclick = () => cycleRuby();
    $('#tgZh').onclick = () => toggleZh();
    $('#tgTerms').onclick = () => toggleTerms();

    $('#btnMark').onclick = () => {
      const s = view[cur];
      if (!s) return;
      const st = Store.get(s.id);
      Store.markLearned(s.id, !st.learned);
      toast(st.learned ? '✓ 已标记为学会' : '已取消已学会');
      renderCard(); renderList(); updateStats();
    };
    $('#btnStar').onclick = () => {
      const s = view[cur];
      if (!s) return;
      Store.toggleStar(s.id);
      renderCard(); renderList(); updateStats();
    };

    $('#rate').oninput = e => {
      set.rate = Number(e.target.value);
      $('#vRate').textContent = set.rate.toFixed(2) + '×';
      Store.set('rate', set.rate);
    };
    $('#gap').oninput = e => {
      set.gap = Number(e.target.value);
      $('#vGap').textContent = set.gap.toFixed(1) + '×';
      Store.set('gap', set.gap);
    };
    $('#pitch').oninput = e => {
      set.pitch = Number(e.target.value);
      $('#vPitch').textContent = (set.pitch > 0 ? '+' : '') + set.pitch;
      Store.set('pitch', set.pitch);
    };
    $('#noise').onchange = e => {
      set.noise = e.target.value;
      Store.set('noise', set.noise);
      $('#vNoise').textContent = e.target.selectedOptions[0].textContent;
      Snd.setNoise(set.noise, set.noiseLv);
    };
    $('#noiseLv').oninput = e => {
      set.noiseLv = Number(e.target.value);
      Store.set('noiseLv', set.noiseLv);
      Snd.setNoiseLevel(set.noiseLv);
    };
    $('#voice').onchange = e => {
      set.voice = e.target.value;
      Store.set('voice', set.voice);
      refreshSrc();
      if (APP && appS() && appS().reschedule) appS().reschedule(true);
    };
    // App 端：滑杆松手（change）后按当前进度重排（拖动过程只改数字不反复重排）
    if (APP) {
      ['rate', 'gap', 'pitch'].forEach(id => {
        const el = $('#' + id);
        if (el) el.addEventListener('change', () => { if (appS() && appS().reschedule) appS().reschedule(); });
      });
    }

    $('#q').oninput = e => { F.q = e.target.value; apply(); };

    $('#btnClearFilter').onclick = () => {
      ['lv', 'domain', 'gender', 'register', 'rel', 'speech', 'gfam'].forEach(k => F[k].clear());
      document.querySelectorAll('.filters .chip').forEach(c => c.classList.remove('on'));
      F.status = 'all';
      Array.from($('#fStatus').children).forEach((c, i) => c.classList.toggle('on', i === 0));
      F.q = '';
      $('#q').value = '';
      apply();
    };

    $('#btnHelp').onclick = () => $('#help').showModal();
    $('#btnHelpClose').onclick = () => $('#help').close();
    $('#btnKeys').onclick = () => $('#keys').showModal();
    $('#btnKeysClose').onclick = () => $('#keys').close();

    $('#btnExport').onclick = () => {
      const blob = new Blob([Store.exportJSON()], { type: 'application/json' });
      const a = document.createElement('a');
      const d = new Date();
      const p = n => String(n).padStart(2, '0');
      a.href = URL.createObjectURL(blob);
      a.download = 'earjap-progress-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
      toast('已导出进度');
    };

    const imp = document.createElement('input');
    imp.type = 'file';
    imp.accept = '.json,application/json';
    imp.style.display = 'none';
    document.body.appendChild(imp);
    $('#btnImport').onclick = () => imp.click();
    imp.onchange = () => {
      const f = imp.files && imp.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          Store.importJSON(String(r.result));
          toast('导入成功');
          location.reload();
        } catch (e) { toast('导入失败：' + e.message); }
      };
      r.readAsText(f);
      imp.value = '';
    };

    $('#btnReset').onclick = () => {
      if (!confirm('清空学习进度？录音文件不受影响。')) return;
      Store.clearProgress();
      location.reload();
    };

    $('#terms').onclick = e => {
      const b = e.target.closest('.term');
      if (!b) return;
      const w = b.dataset.w;
      if (!Snd.ttsSupported()) return;
      const u = new SpeechSynthesisUtterance(w);
      u.lang = 'ja-JP';
      const ja = Snd.voices();
      if (ja.length) u.voice = ja[0];
      u.rate = 0.95;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    };

    // 点过按钮就把焦点放掉，免得空格既触发按钮又触发播放
    document.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b) setTimeout(() => b.blur(), 0);
    }, true);

    document.addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (t && t.matches && t.matches('input, textarea, select, [contenteditable]')) return;
      const k = e.key;
      const lk = k.length === 1 ? k.toLowerCase() : k;   // 单字母键不分大小写

      // —— 与 EarLoop 对齐的键位 ——
      if (k === ' ' || e.code === 'Space') { e.preventDefault(); P.active ? pause() : play(); }
      else if (lk === 'h') cycleMode();                                   // 三档循环
      else if (lk === '1') setMode('blind');
      else if (lk === '2') setMode('hint');
      else if (lk === '3') setMode('study');
      else if (k === 'ArrowUp' || k === 'ArrowLeft' || lk === 'k') { e.preventDefault(); prevSentence(); }
      else if (k === 'ArrowDown' || k === 'ArrowRight' || lk === 'j') { e.preventDefault(); nextSentence(); }
      else if (lk === 'l' || lk === 'm') $('#btnMark').click();           // 标记已学会
      else if (lk === 's') $('#btnStar').click();
      else if (lk === 'r') { if (!APP) { Recorder.active ? stopRec() : startRec(); } }
      else if (k === 'Escape') { if (P.active) pause(); }
      // —— 日语版独有 ——
      else if (lk === 'f') cycleRuby();                                   // 注音三态
      else if (lk === 'c') toggleZh();                                    // 中文显隐
      else if (lk === 't') toggleTerms();                                 // 词汇显隐
      else if (k === '[') nudgeRate(-0.05);
      else if (k === ']') nudgeRate(0.05);
      else if (k === '?') { e.preventDefault(); $('#keys').showModal(); }
    });
  }

  function fillVoiceSelect() {
    const sel = $('#voice');
    // 用 data/voices.js 的名册重建下拉（女声组 / 男声组）
    sel.innerHTML = '';
    const auto = new Option('自动（8 位角色每遍轮换）', 'auto');
    sel.add(auto);
    const group = (label, gender) => {
      const g = document.createElement('optgroup');
      g.label = label;
      Snd.roster().filter(v => v.gender === gender).forEach(v => {
        const o = new Option(v.label, v.key);
        o.title = v.style ? (v.name + ' · ' + v.style) : v.name;
        g.appendChild(o);
      });
      sel.appendChild(g);
    };
    group('VOICEVOX 女声', 'f');
    group('VOICEVOX 男声', 'm');
    sel.value = (Snd.isRosterKey(set.voice) || set.voice === 'auto') ? set.voice : 'auto';
  }

  /* ---------------- 启动 ---------------- */

  function boot() {
    Snd.init();
    // 动态声条：14 根，错峰延迟（89ms 步进），同 EarLoop 的装饰波形条
    $('#bars').innerHTML = Array.from({ length: 14 }, (_, i) =>
      `<i style="animation-delay:${(i * 89) % 1000}ms"></i>`).join('');
    buildFilters();
    bind();
    updateStats();
    fillVoiceSelect();
    P.minutes = Number(set.minutes) || 10;

    $('#rate').value = set.rate;
    $('#vRate').textContent = Number(set.rate).toFixed(2) + '×';
    $('#gap').value = set.gap;
    $('#vGap').textContent = Number(set.gap).toFixed(1) + '×';
    $('#pitch').value = set.pitch;
    $('#vPitch').textContent = (set.pitch > 0 ? '+' : '') + set.pitch;
    $('#noise').value = set.noise || 'none';
    $('#vNoise').textContent = $('#noise').selectedOptions[0].textContent;
    $('#noiseLv').value = set.noiseLv;

    F.status = 'all';
    apply();
    cur = clamp(Store.state.pos || 0, 0, Math.max(view.length - 1, 0));
    highlight();
    renderCard();

    if (!APP && !Recorder.supported) {
      $('#btnRec').title = '当前浏览器不支持网页录音';
      toast('这个浏览器不支持网页录音，可用 audio/clips/ 放音频文件');
    }
    if (!APP && Clips.memOnly) toast('IndexedDB 不可用，录音只在本次会话有效');

    // 调试钩子：带 #debug 打开时暴露内部状态，便于自动化检查
    // App 端（shell.js）通过 window.EarJap 调用这里的内部函数
    const handle = { P, F, view: () => view, cur: () => cur, setCur, play, pause, apply, Store, Snd,
      updateClock, updatePlayUI, updateStats, renderCard, renderList, highlight, applyVis, refreshSrc,
      nextSentence, prevSentence, toast, setMode };
    window.EarJap = handle;
    if (/debug/.test(location.hash)) window.__ej = handle;
  }

  boot();
})();