/* 耳轮 · 播放引擎
   音源优先：本机录音 → VOICEVOX 多音色母带（8 位本地开源角色）→ 旧 Edge 母带（f/m）→ 浏览器日语语音
   母带文件：audio/clips/<ID>.<key>.mp3（由 pipeline/04_voicevox_masters.py 生成）
   音色名册：data/voices.js（同一脚本生成，window.VOICE_ROSTER） */

(function () {
  const CLIP_DIR = 'audio/clips/';
  const EXTS = ['mp3', 'm4a', 'wav', 'ogg', 'opus'];
  const PROBE_MS = 700;

  // 兜底名册：正常情况下以 data/voices.js 为准
  const ROSTER = (window.VOICE_ROSTER && window.VOICE_ROSTER.length) ? window.VOICE_ROSTER : [
    { key: 'f1', name: '四国めたん', label: '四国めたん（清爽女声）', gender: 'f' },
    { key: 'f2', name: '春日部つむぎ', label: '春日部つむぎ（活泼女声）', gender: 'f' },
    { key: 'f3', name: '九州そら', label: '九州そら（沉静女声）', gender: 'f' },
    { key: 'f4', name: '波音リツ', label: '波音リツ（低音女声）', gender: 'f' },
    { key: 'm1', name: '玄野武宏', label: '玄野武宏（标准男声）', gender: 'm' },
    { key: 'm2', name: '青山龍星', label: '青山龍星（播音男声）', gender: 'm' },
    { key: 'm3', name: '白上虎太郎', label: '白上虎太郎（少年感男声）', gender: 'm' },
    { key: 'm4', name: '剣崎雌雄', label: '剣崎雌雄（低沉男声）', gender: 'm' }
  ];
  const BY_KEY = {};
  ROSTER.forEach(v => { BY_KEY[v.key] = v; });
  const FEMALES = ROSTER.filter(v => v.gender === 'f').map(v => v.key);
  const MALES = ROSTER.filter(v => v.gender === 'm').map(v => v.key);
  const ALL = ROSTER.map(v => v.key);
  const LEGACY_LABEL = { f: 'Nanami 女声（旧）', m: 'Keita 男声（旧）' };

  let probeOff = false;
  let missStreak = 0;
  const probeCache = new Map();
  const objUrls = new Map();
  // 「自动」时每句播完一遍就轮到下一位角色（对标 EarLoop 的「自动·螺旋」：每循环一遍换一个音色）
  const autoTurn = Object.create(null);

  let actx = null;
  let noise = null;
  let curEl = null;
  let curUtt = null;
  let voices = [];

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const semi = n => Math.pow(2, n / 12);

  function hash(id) {
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    // 再打散一次：只差最后一位的相邻 ID 必须落到互不相关的位上，否则会出现严格轮替
    h ^= h >>> 16; h = Math.imul(h, 0x7feb352d); h >>>= 0;
    h ^= h >>> 15; h = Math.imul(h, 0x846ca68b); h >>>= 0;
    h ^= h >>> 16;
    return h >>> 0;
  }

  /* ---------------- 选谁的声音 ---------------- */

  // 句子标了 male-only / female-only 就按标注来，不允许越过；
  // 其余在全部 8 位角色里按 ID 哈希分配，读起来像换了个说话人。
  function poolFor(sentence) {
    if (sentence.gender === 'male-only') return MALES;
    if (sentence.gender === 'female-only') return FEMALES;
    return ALL;
  }

  function assignedVoice(sentence) {
    const pool = poolFor(sentence);
    // 取哈希中段而非最低位：相邻 ID 只差最后一位，用最低位会退化成机械轮替
    return pool[((hash(sentence.id + '#v') >>> 6) % pool.length + pool.length) % pool.length];
  }

  function voiceOf(sentence) {
    const pref = (Store.state.settings && Store.state.settings.voice) || 'auto';
    const assigned = assignedVoice(sentence);
    const allowed = poolFor(sentence);
    if (pref !== 'auto' && BY_KEY[pref]) {
      if (allowed.indexOf(pref) >= 0) return { v: pref, assigned, forced: false };
      return { v: assigned, assigned, forced: true };
    }
    // 自动：当前轮到的那一位（每播完一遍前进一位）
    const pool = autoPool(sentence);
    const i = (autoTurn[sentence.id] || 0) % pool.length;
    return { v: pool[i], assigned, forced: false, auto: true };
  }

  // 自动模式下的轮换顺序：首遍用哈希分配给这句的角色，之后把其余允许的角色按哈希顺序轮一遍
  function autoPool(sentence) {
    return voiceOrder(sentence, assignedVoice(sentence));
  }

  function advanceAuto(sentence) {
    const pool = autoPool(sentence);
    autoTurn[sentence.id] = ((autoTurn[sentence.id] || 0) + 1) % pool.length;
  }

  // 候选顺序：首选 → 允许的其余角色（哈希轮换，不固定同一个备胎）→ 由调用方接旧母带。
  // male-only / female-only 的 allowed 只有单性别，绝不会越过句子标注去试异性角色。
  function voiceOrder(sentence, chosen) {
    const allowed = poolFor(sentence);
    const out = [];
    const push = k => { if (k && out.indexOf(k) < 0) out.push(k); };
    push(chosen);
    allowed.filter(k => k !== chosen)
      .sort((a, b) => (hash(sentence.id + '#' + a) % 997) - (hash(sentence.id + '#' + b) % 997))
      .forEach(push);
    return out;
  }

  /* ---------------- 系统语音（兜底） ---------------- */

  function loadVoices() {
    if (!('speechSynthesis' in window)) return;
    voices = speechSynthesis.getVoices().filter(v => /^ja/i.test(v.lang));
  }

  const MALE_RE = /(takumi|keita|ichiro|otoya|kenta|naoki|hattori|male|男性)/i;
  const FEMALE_RE = /(nanami|ayumi|haruka|kyoko|mizuki|sayaka|aoi|female|女性)/i;

  function pickSystemVoice(sentence) {
    if (!voices.length) return null;
    if (sentence.gender === 'male-only') {
      return voices.find(v => MALE_RE.test(v.name)) || voices[0];
    }
    if (sentence.gender === 'female-only') {
      return voices.find(v => FEMALE_RE.test(v.name)) || voices[0];
    }
    return voices.find(v => FEMALE_RE.test(v.name)) || voices[0];
  }

  /* ---------------- 文件探测 ---------------- */

  function headOk(url) {
    return new Promise(resolve => {
      let done = false;
      const t = setTimeout(() => { if (!done) { done = true; resolve(false); } }, PROBE_MS);
      fetch(url, { method: 'HEAD', cache: 'force-cache' })
        .then(r => { if (!done) { done = true; clearTimeout(t); resolve(r.ok); } })
        .catch(() => { if (!done) { done = true; clearTimeout(t); resolve(false); } });
    });
  }

  function audioProbe(url) {
    return new Promise(resolve => {
      const a = new Audio();
      let done = false;
      const finish = ok => {
        if (done) return;
        done = true;
        a.removeAttribute('src');
        if (a.load) { try { a.load(); } catch (e) { } }
        resolve(ok);
      };
      const t = setTimeout(() => finish(false), PROBE_MS);
      a.addEventListener('canplaythrough', () => { clearTimeout(t); finish(true); }, { once: true });
      a.addEventListener('error', () => { clearTimeout(t); finish(false); }, { once: true });
      a.preload = 'auto';
      a.src = url;
    });
  }

  const probe = url => (/^https?:/.test(location.protocol) ? headOk(url) : audioProbe(url));

  // 返回 { url, v }：v 是实际命中的音色 key（f1…m4），或旧 Edge 母带的 'f' / 'm'
  async function resolveFile(id, sentence, chosen) {
    if (probeOff) return null;
    const key = id + '|' + chosen;
    if (probeCache.has(key)) return probeCache.get(key);
    const p = (async () => {
      const cand = [];
      voiceOrder(sentence, chosen).forEach(k => cand.push({ v: k, url: CLIP_DIR + id + '.' + k + '.mp3' }));
      const g = BY_KEY[chosen] ? BY_KEY[chosen].gender : 'f';
      const og = g === 'f' ? 'm' : 'f';
      cand.push({ v: g, url: CLIP_DIR + id + '.' + g + '.mp3' });
      // 性别受限句只接同性别旧母带；any 句才两性都试
      if (sentence.gender !== 'male-only' && sentence.gender !== 'female-only') {
        cand.push({ v: og, url: CLIP_DIR + id + '.' + og + '.mp3' });
      }
      cand.push({ v: '', url: CLIP_DIR + id + '.mp3' });
      for (const ext of EXTS) if (ext !== 'mp3') cand.push({ v: '', url: CLIP_DIR + id + '.' + ext });
      for (const c of cand) {
        if (await probe(c.url)) { missStreak = 0; return { url: c.url, v: c.v || chosen }; }
      }
      if (++missStreak >= 3) probeOff = true;
      return null;
    })();
    probeCache.set(key, p);
    return p;
  }

  /* ---------------- 播放 ---------------- */

  function playEl(url, rate, pitch) {
    return new Promise((resolve, reject) => {
      const a = new Audio(url);
      a.preload = 'auto';
      const f = semi(pitch);
      a.playbackRate = clamp(rate * (pitch ? f : 1), 0.4, 3);
      if ('preservesPitch' in a) a.preservesPitch = pitch === 0;
      else if ('mozPreservesPitch' in a) a.mozPreservesPitch = pitch === 0;
      curEl = a;
      const done = ok => {
        a.onended = a.onerror = null;
        if (curEl === a) curEl = null;
        ok ? resolve(true) : reject(new Error('音频播放失败'));
      };
      a.onended = () => done(true);
      a.onerror = () => done(false);
      a.play().catch(() => done(false));
    });
  }

  function speak(sentence, rate, pitch) {
    return new Promise((resolve, reject) => {
      if (!('speechSynthesis' in window)) { reject(new Error('浏览器不支持语音合成')); return; }
      const u = new SpeechSynthesisUtterance(sentence.tts || sentence.text);
      const voice = pickSystemVoice(sentence);
      if (voice) u.voice = voice;
      u.lang = voice ? voice.lang : 'ja-JP';
      u.rate = clamp(rate, 0.5, 2);
      u.pitch = clamp(semi(pitch), 0.3, 2);
      curUtt = u;
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(guard);
        if (curUtt === u) curUtt = null;
        resolve({ tts: true });
      };
      const guard = setTimeout(finish, (sentence.chars * 0.22 / u.rate + 3) * 1000);
      u.onend = finish;
      u.onerror = e => {
        if (settled) return;
        settled = true;
        clearTimeout(guard);
        reject(new Error('语音合成失败：' + (e.error || 'unknown')));
      };
      speechSynthesis.speak(u);
    });
  }

  const Snd = {
    init() {
      loadVoices();
      if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = loadVoices;
    },

    voices() {
      if (!voices.length) loadVoices();
      return voices.slice();
    },

    ttsSupported() { return 'speechSynthesis' in window; },

    roster() { return ROSTER.slice(); },

    voiceOf(sentence) { return voiceOf(sentence); },

    // 供 App 端 shell.js 预排程用：自动模式的轮换顺序 & 当前轮次读写
    autoPool(sentence) { return autoPool(sentence); },
    autoTurnOf(id) { return autoTurn[id] || 0; },
    setAutoTurn(id, n) { autoTurn[id] = n; },
    nameOf(k) { return (BY_KEY[k] && BY_KEY[k].name) || (LEGACY_LABEL[k] || k); },

    labelOf(v) {
      if (BY_KEY[v]) return BY_KEY[v].label;
      return LEGACY_LABEL[v] || v;
    },

    isRosterKey(k) { return !!BY_KEY[k]; },

    async sourceOf(sentence) {
      try {
        const rec = await Clips.get(sentence.id);
        if (rec) return { kind: 'clip', dur: rec.dur };
      } catch (e) { /* ignore */ }
      const { v, forced } = voiceOf(sentence);
      const r = await resolveFile(sentence.id, sentence, v);
      if (r) return { kind: 'file', url: r.url, v: r.v, forced };
      if (this.ttsSupported() && voices.length) {
        const sv = pickSystemVoice(sentence);
        return { kind: 'tts', name: sv ? sv.name : '系统默认' };
      }
      return { kind: 'none' };
    },

    async play(sentence, opts) {
      const o = opts || {};
      const rate = o.rate || 1;
      const pitch = o.pitch || 0;

      let rec = null;
      try { rec = await Clips.get(sentence.id); } catch (e) { rec = null; }
      if (rec) {
        if (!rec.url) { rec.url = URL.createObjectURL(rec.blob); objUrls.set(sentence.id, rec.url); }
        return playEl(rec.url, rate, pitch);
      }

      const vo = voiceOf(sentence);
      const r = await resolveFile(sentence.id, sentence, vo.v);
      if (r) {
        const done = playEl(r.url, rate, pitch);
        // 自动模式：这一遍播完才轮到下一位（徽章在整个播放期间显示的就是正在读的那位）
        return vo.auto ? done.then(ok => { advanceAuto(sentence); return ok; }) : done;
      }

      if (this.ttsSupported()) {
        const done = speak(sentence, rate, pitch);
        return vo.auto ? done.then(ok => { advanceAuto(sentence); return ok; }) : done;
      }
      throw new Error('没有可用音源');
    },

    stop() {
      try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { /* ignore */ }
      if (curEl) { try { curEl.pause(); } catch (e) { } curEl = null; }
      curUtt = null;
    },

    /* ---------------- 噪音 ---------------- */

    setNoise(preset, level) {
      try {
        if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
        if (actx.state === 'suspended') actx.resume();
      } catch (e) { return; }

      if (noise) {
        try { noise.src.stop(); } catch (e) { }
        try { noise.gain.disconnect(); } catch (e) { }
        noise = null;
      }
      if (!preset || preset === 'none' || level <= 0) return;

      const len = actx.sampleRate * 2;
      const buf = actx.createBuffer(1, len, actx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      const src = actx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const gain = actx.createGain();
      gain.gain.value = level * 0.22;

      let node = src;
      const chain = [];
      const add = (type, freq, q) => {
        const f = actx.createBiquadFilter();
        f.type = type;
        f.frequency.value = freq;
        if (q) f.Q.value = q;
        chain.push(f);
        return f;
      };

      if (preset === 'cafe') {
        node.connect(add('lowpass', 850, 0.7)); node = chain[chain.length - 1];
        node.connect(add('highpass', 120)); node = chain[chain.length - 1];
        gain.gain.value = level * 0.26;
      } else if (preset === 'street') {
        node.connect(add('bandpass', 520, 0.6)); node = chain[chain.length - 1];
        gain.gain.value = level * 0.28;
      } else if (preset === 'train') {
        node.connect(add('lowpass', 260, 0.9)); node = chain[chain.length - 1];
        gain.gain.value = level * 0.4;
        const lfo = actx.createOscillator();
        const lg = actx.createGain();
        lfo.frequency.value = 0.17;
        lg.gain.value = level * 0.12;
        lfo.connect(lg).connect(gain.gain);
        lfo.start();
        noise = { src, gain, lfo };
      } else if (preset === 'office') {
        node.connect(add('bandpass', 1400, 0.5)); node = chain[chain.length - 1];
        gain.gain.value = level * 0.16;
      } else if (preset === 'rain') {
        node.connect(add('highpass', 1400, 0.4)); node = chain[chain.length - 1];
        node.connect(add('lowpass', 7000)); node = chain[chain.length - 1];
        gain.gain.value = level * 0.3;
      }

      node.connect(gain).connect(actx.destination);
      src.start();
      if (!noise) noise = { src, gain };
    },

    setNoiseLevel(level) {
      if (noise && actx) noise.gain.gain.setTargetAtTime(level * 0.25, actx.currentTime, 0.05);
    },

    stopNoise() { this.setNoise('none', 0); }
  };

  window.Snd = Snd;
})();