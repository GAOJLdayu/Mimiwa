/* 耳轮日语版 · 本机录音
   录音存 IndexedDB（不上传、不同步），删浏览器数据即消失。 */

(function () {
  const DB = 'earjap-clips';
  const STORE = 'clips';
  const VER = 1;

  let dbp = null;
  let broken = false;
  const mem = new Map();          // IndexedDB 不可用时的兜底
  const cache = new Map();        // id -> record

  function openDB() {
    if (dbp) return dbp;
    dbp = new Promise((resolve, reject) => {
      if (!window.indexedDB) { reject(new Error('no indexedDB')); return; }
      let req;
      try { req = indexedDB.open(DB, VER); }
      catch (e) { reject(e); return; }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('open failed'));
      req.onblocked = () => reject(new Error('blocked'));
    }).catch(err => { broken = true; throw err; });
    return dbp;
  }

  function tx(mode, fn) {
    return openDB().then(db => new Promise((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      const store = t.objectStore(STORE);
      let req;
      try { req = fn(store); } catch (e) { reject(e); return; }
      t.oncomplete = () => resolve(req && typeof req === 'object' && 'result' in req ? req.result : req);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    }));
  }

  const Clips = {
    get available() { return !broken; },
    memOnly: false,

    async get(id) {
      if (cache.has(id)) return cache.get(id);
      let rec = null;
      if (!broken) {
        try { rec = await tx('readonly', s => s.get(id)); } catch (e) { /* fallthrough */ }
      }
      if (!rec && mem.has(id)) rec = mem.get(id);
      if (rec) cache.set(id, rec);
      return rec || null;
    },

    async put(id, blob, dur) {
      const rec = { blob, ts: Date.now(), dur: dur || 0 };
      cache.set(id, rec);
      if (broken) { mem.set(id, rec); this.memOnly = true; return rec; }
      try { await tx('readwrite', s => s.put(rec, id)); }
      catch (e) { broken = true; mem.set(id, rec); this.memOnly = true; }
      return rec;
    },

    async del(id) {
      cache.delete(id);
      mem.delete(id);
      if (broken) return;
      try { await tx('readwrite', s => s.delete(id)); } catch (e) { /* ignore */ }
    },

    async keys() {
      if (broken) return Array.from(mem.keys());
      try {
        const keys = await tx('readonly', s => s.getAllKeys());
        return Array.from(new Set([...(keys || []), ...mem.keys()]));
      } catch (e) { return Array.from(mem.keys()); }
    },

    async usage() {
      if (!navigator.storage || !navigator.storage.estimate) return null;
      try {
        const e = await navigator.storage.estimate();
        return { usage: e.usage || 0, quota: e.quota || 0 };
      } catch (e) { return null; }
    }
  };

  const MIMES = [
    'audio/webm;codecs=opus', 'audio/webm',
    'audio/mp4', 'audio/ogg;codecs=opus', 'audio/wav'
  ];

  const Recorder = {
    active: false,
    supported: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder),
    _mr: null,
    _stream: null,
    _chunks: [],
    _start: 0,
    _mime: '',

    elapsed() {
      return this.active ? (performance.now() - this._start) / 1000 : 0;
    },

    async start() {
      if (!this.supported) throw new Error('当前浏览器不支持网页录音');
      if (this.active) return;
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      this._mime = MIMES.find(m => {
        try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; }
      }) || '';

      const mr = this._mime ? new MediaRecorder(stream, { mimeType: this._mime }) : new MediaRecorder(stream);
      this._mr = mr;
      this._stream = stream;
      this._chunks = [];
      this._start = performance.now();
      this.active = true;

      mr.ondataavailable = e => { if (e.data && e.data.size) this._chunks.push(e.data); };
      mr.start(200);
    },

    stop() {
      const self = this;
      return new Promise(resolve => {
        if (!self._mr || !self.active) { resolve(null); return; }
        const dur = self.elapsed();
        self._mr.onstop = () => {
          const blob = new Blob(self._chunks, { type: self._mime || 'audio/webm' });
          self._cleanup();
          resolve(blob.size > 200 ? { blob, dur } : null);
        };
        try { self._mr.stop(); } catch (e) { self._cleanup(); resolve(null); }
      });
    },

    cancel() {
      try { if (this._mr && this._mr.state !== 'inactive') this._mr.stop(); } catch (e) { /* ignore */ }
      this._chunks = [];
      this._cleanup();
    },

    _cleanup() {
      this.active = false;
      this._mr = null;
      if (this._stream) {
        this._stream.getTracks().forEach(t => { try { t.stop(); } catch (e) { } });
        this._stream = null;
      }
      this._chunks = [];
    }
  };

  window.Clips = Clips;
  window.Recorder = Recorder;
})();