/* 耳轮日语版 · 进度存储
   localStorage 单键，结构稳定可导出。 */

(function () {
  const KEY = 'earjap.v1';
  const LEARN_SEC = 540;          // 540 秒（9 分钟）视为学会，容忍播放中断
  const CAP_HOURS = 300;

  const DEFAULT = {
    v: 1,
    createdAt: null,
    sent: {},                     // id -> {sec, loops, star, learned, learnedAt, last}
    daily: {},                    // '2026-12-15' -> minutes
    pos: 0,
    settings: {
      mode: 'study',
      minutes: 10,
      rate: 1,
      gap: 1,
      pitch: 0,
      noise: 'none',
      noiseLevel: 0.35,
      ruby: 'ruby',               // ruby | kanji | kana
      showZh: false,
      showTerms: false,
      voice: 'auto',              // auto | f1..f4（VOICEVOX 女声）| m1..m4（男声）
      autoNext: true
    }
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  const Store = {
    state: clone(DEFAULT),
    _dirty: false,
    _timer: null,

    init() {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          this.state = Object.assign(clone(DEFAULT), saved);
          this.state.settings = Object.assign(clone(DEFAULT.settings), saved.settings || {});
          // 旧版只有 voiceGender(f/m)：迁移到新音色 key
          const sg = saved.settings || {};
          if (sg.voiceGender && !sg.voice) {
            this.state.settings.voice = sg.voiceGender === 'f' ? 'f1' : sg.voiceGender === 'm' ? 'm1' : 'auto';
          }
          delete this.state.settings.voiceGender;
        }
      } catch (e) {
        console.warn('[store] 读取失败，用默认值', e);
      }
      if (!this.state.createdAt) this.state.createdAt = Date.now();
      this.state.sent = this.state.sent || {};
      this.state.daily = this.state.daily || {};
      this.today();                 // 确保今天有键
      const self = this;
      window.addEventListener('beforeunload', () => self.flush());
      document.addEventListener('visibilitychange', () => { if (document.hidden) self.flush(); });
      return this;
    },

    todayKey(d) {
      const x = d || new Date();
      const p = n => String(n).padStart(2, '0');
      return x.getFullYear() + '-' + p(x.getMonth() + 1) + '-' + p(x.getDate());
    },

    today() {
      const k = this.todayKey();
      if (this.state.daily[k] == null) this.state.daily[k] = 0;
      return k;
    },

    get(id) {
      let s = this.state.sent[id];
      if (!s) {
        s = this.state.sent[id] = { sec: 0, loops: 0, star: 0, learned: 0, learnedAt: 0, last: 0 };
      }
      return s;
    },

    touch(id, dt) {
      const s = this.get(id);
      s.sec = Math.round((s.sec + dt) * 10) / 10;
      s.last = Date.now();
      if (!s.learned && s.sec >= LEARN_SEC) {
        s.learned = 1;
        s.learnedAt = Date.now();
        this.dirty();
        return 'learned';
      }
      const k = this.today();
      this.state.daily[k] = Math.round((this.state.daily[k] + dt / 60) * 10) / 10;
      this.dirty();
      return null;
    },

    addLoops(id, n) {
      const s = this.get(id);
      s.loops = (s.loops || 0) + (n || 1);
      this.dirty();
    },

    markLearned(id, on) {
      const s = this.get(id);
      s.learned = on ? 1 : 0;
      s.learnedAt = on ? Date.now() : 0;
      this.dirty();
    },

    toggleStar(id) {
      const s = this.get(id);
      s.star = s.star ? 0 : 1;
      this.dirty();
      return s.star;
    },

    set(k, v) {
      this.state.settings[k] = v;
      this.dirty();
    },

    setPos(i) {
      this.state.pos = i;
      this.dirty();
    },

    dirty() {
      this._dirty = true;
      if (this._timer) return;
      const self = this;
      this._timer = setTimeout(() => { self._timer = null; self.flush(); }, 1500);
    },

    flush() {
      if (!this._dirty) return;
      try {
        localStorage.setItem(KEY, JSON.stringify(this.state));
        this._dirty = false;
      } catch (e) {
        console.warn('[store] 写入失败（可能超出配额）', e);
      }
    },

    stats() {
      let learned = 0, sec = 0, stars = 0;
      for (const id in this.state.sent) {
        const s = this.state.sent[id];
        if (s.learned) learned++;
        if (s.star) stars++;
        sec += s.sec || 0;
      }
      const today = this.state.daily[this.todayKey()] || 0;
      let streak = 0;
      const d = new Date();
      for (;;) {
        const k = this.todayKey(d);
        if ((this.state.daily[k] || 0) >= 1) { streak++; d.setDate(d.getDate() - 1); }
        else break;
      }
      return {
        learned, stars,
        hours: Math.min(learned * 10 / 60, CAP_HOURS),
        capHours: CAP_HOURS,
        listenedHours: sec / 3600,
        today: Math.round(today),
        streak
      };
    },

    heat(days) {
      const out = [];
      const d = new Date();
      d.setDate(d.getDate() - (days - 1));
      for (let i = 0; i < days; i++) {
        out.push({ key: this.todayKey(d), min: this.state.daily[this.todayKey(d)] || 0 });
        d.setDate(d.getDate() + 1);
      }
      return out;
    },

    exportJSON() {
      return JSON.stringify(this.state, null, 2);
    },

    importJSON(text) {
      const obj = JSON.parse(text);
      if (!obj || typeof obj !== 'object' || !obj.sent) throw new Error('不是有效的进度文件');
      this.state = Object.assign(clone(DEFAULT), obj);
      this.state.settings = Object.assign(clone(DEFAULT.settings), obj.settings || {});
      this._dirty = true;
      this.flush();
    },

    clearProgress() {
      this.state.sent = {};
      this.state.daily = {};
      this.state.pos = 0;
      this.today();
      this._dirty = true;
      this.flush();
    }
  };

  Store.LEARN_SEC = LEARN_SEC;
  Store.CAP_HOURS = CAP_HOURS;
  window.Store = Store;
})();