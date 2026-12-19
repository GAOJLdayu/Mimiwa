// App 界面截图：无头 Chrome 模拟手机视口，输出 app/www 的真实渲染图到 docs/
// 用法：node scripts/shot_app.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9778;
const HTTP_PORT = 8778;
const WWW = path.join(__dirname, '..', 'app', 'www');
const OUT = path.join(__dirname, '..', 'docs');
const URL = `http://127.0.0.1:${HTTP_PORT}/index.html`;

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  try {
    const u = decodeURIComponent(req.url.split('?')[0]);
    const fp = path.join(WWW, u === '/' ? 'index.html' : u);
    if (!fp.startsWith(WWW) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(fp).pipe(res);
  } catch (e) { res.writeHead(500); res.end(); }
});
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise(r => server.listen(HTTP_PORT, '127.0.0.1', r));
  const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', '--mute-audio',
    '--no-first-run', '--no-default-browser-check', '--disable-gpu',
    '--user-data-dir=' + process.env.TEMP + '\\earjap-shot-' + Date.now(), 'about:blank'], { stdio: 'ignore' });
  let list;
  for (let i = 0; i < 60; i++) {
    try { list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); if (list.length) break; } catch (e) {}
    await sleep(300);
  }
  const page = list.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0; const pending = new Map();
  await new Promise(r => ws.onopen = r);
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const evaluate = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    return r.result && r.result.result ? r.result.result.value : null;
  };
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    const buf = Buffer.from(r.result.data, 'base64');
    const p = path.join(OUT, name);
    fs.writeFileSync(p, buf);
    console.log('saved', p, (buf.length / 1024).toFixed(0) + 'KB');
  };
  const setViewport = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });

  await send('Page.enable'); await send('Runtime.enable');
  await setViewport(412, 915);
  await send('Page.navigate', { url: URL });
  await sleep(3500);
  await evaluate(`localStorage.removeItem('earjap.v1'); location.reload(); true`);
  await sleep(3500);
  await evaluate(`document.fonts && document.fonts.ready; true`);
  await sleep(600);

  // 412×915：默认精学模式 + 第一句
  await evaluate(`(() => {
    const E = window.EarJap;
    E.setMode && E.setMode('study');
    window.dispatchEvent(new Event('resize'));
    return true;
  })()`);
  await sleep(500);
  await shot('app-412x915-study.png');

  // 412×915：播放状态（声条动起来）
  await evaluate(`document.getElementById('btnPlay').click(); true`);
  await sleep(1500);
  await shot('app-412x915-playing.png');
  await evaluate(`AppSession.stop(); true`);
  await sleep(300);

  // 412×915：盲听模式 + 选句抽屉
  await evaluate(`(() => { const b = document.querySelector('#modes button[data-mode="blind"]'); if (b) b.click(); return true; })()`);
  await sleep(400);
  await shot('app-412x915-blind.png');
  await evaluate(`document.getElementById('btnPick').click(); true`);
  await sleep(600);
  await shot('app-412x915-drawer.png');
  await evaluate(`document.getElementById('sheetMask').click(); true`);
  await sleep(400);

  // 360×780：精学模式（含参数折叠展开）
  await setViewport(360, 780);
  await evaluate(`(() => { const b = document.querySelector('#modes button[data-mode="study"]'); if (b) b.click(); document.querySelector('details.tune-fold').open = true; return true; })()`);
  await sleep(600);
  await shot('app-360x780-study.png');
  await evaluate(`document.querySelector('details.tune-fold').open = false; true`);
  await sleep(300);
  await shot('app-360x780-study-closed.png');

  ws.close(); chrome.kill(); server.close();
  process.exit(0);
})().catch(e => { console.error(e); process.exit(2); });