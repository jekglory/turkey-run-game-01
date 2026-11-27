// Live play-test driver for Giblet's Great Escape (Node stdlib only).
// Launches headless Chromium over CDP, plays with real key events,
// captures screenshots and reports console errors and game state.
// Usage: node playtest.mjs [url]
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const url = process.argv[2] || 'http://localhost:8080/';
const CHROME = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell';
const PORT = 9333;

const chrome = spawn(CHROME, [
  '--headless', '--no-sandbox', '--disable-gpu',
  '--window-size=1280,800', '--remote-debugging-port=' + PORT,
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getWsUrl() {
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json`);
      const targets = await res.json();
      const page = targets.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch { /* not up yet */ }
    await sleep(300);
  }
  throw new Error('chrome devtools did not come up');
}

let id = 0;
const pending = new Map();
let ws;
const events = [];

function send(method, params) {
  return new Promise((resolve, reject) => {
    const mid = ++id;
    pending.set(mid, { resolve, reject });
    ws.send(JSON.stringify({ id: mid, method, params: params || {} }));
  });
}

async function evalJs(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  if (r.exceptionDetails) throw new Error('eval failed: ' + JSON.stringify(r.exceptionDetails));
  return r.result.value;
}

async function key(code, keyName, type) {
  await send('Input.dispatchKeyEvent', {
    type, code, key: keyName, windowsVirtualKeyCode: keyName === 'Enter' ? 13 : keyName === ' ' ? 32 : 0,
  });
}

async function press(code, keyName) {
  await key(code, keyName, 'keyDown');
  await sleep(60);
  await key(code, keyName, 'keyUp');
}

async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(name, Buffer.from(r.data, 'base64'));
  console.log('saved', name);
}

try {
  const wsUrl = await getWsUrl();
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) {
      pending.get(d.id).resolve(d.result);
      pending.delete(d.id);
    } else if (d.method === 'Runtime.exceptionThrown') {
      events.push('EXCEPTION: ' + JSON.stringify(d.params.exceptionDetails).slice(0, 500));
    } else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') {
      events.push('CONSOLE ERROR: ' + JSON.stringify(d.params.args).slice(0, 300));
    }
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  await sleep(1500);
  console.log('title state:', JSON.stringify(await evalJs('window.__giblet()')));
  await shot('/tmp/live-1-title.png');

  await press('Enter', 'Enter');
  await sleep(500);

  // Auto-play for 30 seconds: jump fences/bales/pins/vents, slide
  // under knives, and report the state every 5 seconds.
  const t0 = Date.now();
  let lastReport = 0;
  let jumps = 0;
  let sliding = false;
  while (Date.now() - t0 < 30000) {
    const s = await evalJs('window.__giblet()');
    if (s.state !== 'play') break;
    const o = s.nextObstacle;
    if (o && s.turkeyY >= 590) {
      if ((o.kind === 'fence' || o.kind === 'bale' || o.kind === 'pin' || o.kind === 'vent') && o.sx < 470) {
        await press('Space', ' ');
        jumps++;
      } else if (o.kind === 'knife' && o.sx < 420 && !sliding) {
        await key('ArrowDown', 'ArrowDown', 'keyDown');
        sliding = true;
      }
    }
    if (sliding && (!o || o.kind !== 'knife' || o.sx < 240)) {
      await key('ArrowDown', 'ArrowDown', 'keyUp');
      sliding = false;
    }
    if (Date.now() - lastReport > 5000) {
      lastReport = Date.now();
      console.log('t+' + Math.round((Date.now() - t0) / 1000) + 's:', JSON.stringify(s), 'jumps:', jumps);
    }
    await sleep(90);
  }
  const end = await evalJs('window.__giblet()');
  console.log('auto-play end:', JSON.stringify(end), 'jumps:', jumps);
  await shot('/tmp/live-5-end.png');

  // Restart from the end screen with R, if we got there.
  if (end.state === 'caught' || end.state === 'escaped') {
    await press('KeyR', 'r');
    await sleep(1500);
    console.log('after R restart:', JSON.stringify(await evalJs('window.__giblet()')));
    await shot('/tmp/live-6-restart.png');
  }

  // Pause check.
  await press('KeyP', 'p');
  await sleep(300);
  console.log('after P:', JSON.stringify(await evalJs('window.__giblet()')));
  await shot('/tmp/live-4-pause.png');

  console.log('console/exceptions:', events.length ? events : 'none');
} finally {
  if (ws) ws.close();
  chrome.kill();
  process.exit(0);
}
