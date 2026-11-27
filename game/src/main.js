// Giblet's Great Escape — main loop, input and state machine.
//
// States: title -> play -> paused -> play, and play -> caught or
// escaped, with R / Enter / click to run again. The turkey runs right
// at a base speed that grows with distance; the farmer's gap is the
// real health bar — stumbles pull him in, clean running pushes him
// back. 40 scrolled pixels make one metre; freedom is 1,000 m away.

import { newTurkey, turkeyJump, turkeySlide, turkeyHide, turkeyStumble, turkeyUpdate, turkeyBox, drawTurkey, TURKEY_X, GROUND_Y } from './turkey.js';
import { newFarmer, farmerUpdate, farmerCaught, drawFarmer, MAX_GAP } from './farmer.js';
import { newCourse, spawnAhead, obstacleBox, pickupBox, boxesOverlap, drawObstacle, drawPickup, drawHaystack } from './hazards.js';
import { newScenery, drawWorld, stageFor, STAGE_NAMES, ESCAPE_DISTANCE } from './world.js';
import { drawHud, drawTitle, drawPaused, drawCaught, drawEscaped } from './hud.js';
import { buildShotState, runSelfTest } from './shots.js';
import { makeRng } from './rng.js';
import * as sfx from './audio.js';

const PX_PER_M = 40;
const BASE_SPEED = 380;
const TOP_SPEED = 560;

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '1', 10) || 1;
const shot = params.get('shot');
const selftest = params.get('selftest') === '1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function loadBest() {
  try {
    return parseInt(localStorage.getItem('giblet-best') || '0', 10) || 0;
  } catch (e) {
    return 0;
  }
}

function saveBest(v) {
  try {
    localStorage.setItem('giblet-best', String(v));
  } catch (e) {
    /* storage unavailable: best score just does not persist */
  }
}

function newGame() {
  const g = {
    seed,
    state: 'title',
    score: 0,
    distance: 0,
    speed: BASE_SPEED,
    stage: 0,
    scrollX: 0,
    turkey: newTurkey(),
    farmer: newFarmer(),
    course: newCourse(seed),
    scenery: newScenery(seed),
    toasts: [],
    bannerTimer: 0,
    best: loadBest(),
    now: 0,
    keys: {},
    rng: makeRng(seed ^ 0x51ab),
  };
  // Two seconds of grace at the start: the farmer is still lacing
  // his boots and the turkey cannot stumble yet.
  g.turkey.invulnerableUntil = 2.0;
  return g;
}

let g = newGame();

// Read-only hook for automated play-testing: reports the live state.
window.__giblet = () => {
  const next = g.course.obstacles
    .map((o) => ({ kind: o.kind, sx: Math.round(o.x - g.scrollX) }))
    .filter((o) => o.sx > TURKEY_X - 40 && o.sx < 1100)
    .sort((a, b) => a.sx - b.sx)[0] || null;
  return {
    state: g.state,
    score: Math.floor(g.score),
    distance: Math.floor(g.distance),
    lives: g.turkey.lives,
    turkeyY: Math.round(g.turkey.y),
    gap: Math.round(g.farmer.gap),
    speed: Math.round(g.speed),
    nextObstacle: next,
  };
};

function toast(text, color) {
  g.toasts.push({ text, color: color || '#fff3e0', life: 1.4 });
  if (g.toasts.length > 4) g.toasts.shift();
}

function addScore(n) {
  g.score += n;
  if (g.score > g.best) {
    g.best = g.score;
    saveBest(g.best);
  }
}

function nearHaystack() {
  for (const h of g.course.haystacks) {
    const sx = h.x - g.scrollX;
    if (Math.abs(sx - TURKEY_X) < h.w) return h;
  }
  return null;
}

function endRun(escaped) {
  g.state = escaped ? 'escaped' : 'caught';
  if (escaped) sfx.soundEscape();
  else sfx.soundCaught();
  g.turkey.hiding = false;
}

function startRun() {
  const keepBest = g.best;
  g = newGame();
  g.best = keepBest;
  g.state = 'play';
  g.bannerTimer = 2.5;
  sfx.ensureAudio();
  sfx.soundGobble();
}

function update(dt) {
  g.now += dt;
  const t = g.turkey;

  // Speed: base grows with distance; arrows steer it.
  let target = BASE_SPEED + g.distance * 0.14;
  if (g.keys.ArrowLeft || g.keys.KeyA) target *= 0.7;
  if (g.keys.ArrowRight || g.keys.KeyD) target *= 1.25;
  if (target > TOP_SPEED) target = TOP_SPEED;
  g.speed += (target - g.speed) * Math.min(1, dt * 2);
  g.scrollX += g.speed * dt * t.speedBoost;
  g.distance = g.scrollX / PX_PER_M;

  // Stage changes.
  const stage = stageFor(g.distance);
  if (stage !== g.stage) {
    g.stage = stage;
    g.bannerTimer = 2.5;
    toast(STAGE_NAMES[stage] + '!', '#f2c14e');
  }
  if (g.bannerTimer > 0) g.bannerTimer -= dt;

  // The farmer: at cruising speed he gains on you slowly, so you
  // must sprint or grab gravy to push him back; dawdling lets him
  // close in fast, and hiding makes him stop and search.
  let gapChange = 6;
  if (g.speed < 360) gapChange = 36;
  else if (g.speed > 480) gapChange = -58;
  const hiding = t.hiding && nearHaystack();
  if (t.hiding && !nearHaystack()) t.hiding = false;
  farmerUpdate(g.farmer, dt, gapChange, hiding);
  if (hiding && g.farmer.searchTimer > 0 && g.farmer.searchTimer < dt + 0.01) {
    toast('HIDDEN! He lost you…', '#8be28b');
    sfx.soundHide();
  }

  turkeyUpdate(t, dt, g.now, g.speed);
  turkeySlide(t, !!(g.keys.ArrowDown || g.keys.KeyS) && !t.hiding);
  if (g.keys.ArrowDown || g.keys.KeyS) {
    if (nearHaystack() && t.onGround) turkeyHide(t, true);
  } else {
    turkeyHide(t, false);
  }

  spawnAhead(g.course, g.scrollX, g.distance, g.speed);

  // Cull what ran off the left edge.
  const cut = g.scrollX - 260;
  g.course.obstacles = g.course.obstacles.filter((o) => o.x > cut);
  g.course.pickups = g.course.pickups.filter((p) => p.x > cut);
  g.course.haystacks = g.course.haystacks.filter((h) => h.x > cut);

  // Collisions.
  const tb = turkeyBox(t);
  for (const o of g.course.obstacles) {
    const sx = o.x - g.scrollX;
    if (sx < -160 || sx > 1440) continue;
    const box = obstacleBox(o, sx, GROUND_Y, g.now);
    if (!box) continue;
    if (boxesOverlap(tb, box)) {
      if (turkeyStumble(t, g.now)) {
        g.farmer.gap = Math.max(0, g.farmer.gap - 100);
        sfx.soundStumble();
        toast('OUCH! The farmer gains…', '#ff8a7a');
        if (t.lives <= 0) {
          endRun(false);
          return;
        }
      }
    }
  }
  for (const p of g.course.pickups) {
    if (p.taken) continue;
    const sx = p.x - g.scrollX;
    if (sx < -60 || sx > 1400) continue;
    if (boxesOverlap(tb, pickupBox(p, sx))) {
      p.taken = true;
      if (p.kind === 'corn') {
        addScore(50);
        toast('+50  CORN!', '#f2c14e');
        sfx.soundPickup();
      } else if (p.kind === 'gravy') {
        addScore(100);
        g.farmer.gap = Math.min(MAX_GAP, g.farmer.gap + 180);
        toast('+100  GRAVY! The farmer slips…', '#8be28b');
        sfx.soundGravy();
      } else if (p.kind === 'pie') {
        addScore(150);
        t.lives = Math.min(3, t.lives + 1);
        toast('+150  PIE! +1 life', '#ff9ecf');
        sfx.soundPie();
      }
    }
  }

  // Score ticks up with every metre.
  addScore(Math.round(g.speed * dt * 0.06));

  // Farmer proximity alarm.
  if (g.farmer.gap < 120 && Math.floor(g.now * 2) !== Math.floor((g.now - dt) * 2)) {
    sfx.soundAlarm();
  }
  if (farmerCaught(g.farmer)) {
    endRun(false);
    return;
  }
  if (g.distance >= ESCAPE_DISTANCE) {
    addScore(1000);
    endRun(true);
    return;
  }

  for (const toastItem of g.toasts) toastItem.life -= dt;
  g.toasts = g.toasts.filter((x) => x.life > 0);
}

function render() {
  ctx.clearRect(0, 0, 1280, 720);
  drawWorld(ctx, g.scenery, g.distance, g.scrollX, g.stage, g.now);

  // Haystacks behind the turkey, unless it hides inside one.
  const hidingStack = g.turkey.hiding ? nearHaystack() : null;
  for (const h of g.course.haystacks) {
    const sx = h.x - g.scrollX;
    if (sx < -140 || sx > 1420) continue;
    if (hidingStack !== h) drawHaystack(ctx, h, sx, GROUND_Y, false);
  }
  for (const o of g.course.obstacles) {
    const sx = o.x - g.scrollX;
    if (sx < -180 || sx > 1460) continue;
    drawObstacle(ctx, o, sx, GROUND_Y, g.now);
  }
  for (const p of g.course.pickups) {
    const sx = p.x - g.scrollX;
    if (sx < -60 || sx > 1400) continue;
    drawPickup(ctx, p, sx, g.now);
  }

  // The farmer runs behind the turkey.
  drawFarmer(ctx, TURKEY_X - g.farmer.gap, GROUND_Y, g.farmer.runCycle, g.farmer.searching, g.now);

  drawTurkey(ctx, g.turkey, g.now);

  // The haystack the turkey hides in is drawn over it.
  if (hidingStack) drawHaystack(ctx, hidingStack, hidingStack.x - g.scrollX, GROUND_Y, true);

  if (g.state === 'play' || g.state === 'paused') drawHud(ctx, g);
  if (g.state === 'title') drawTitle(ctx, g.best);
  if (g.state === 'paused') drawPaused(ctx);
  if (g.state === 'caught') drawCaught(ctx, g);
  if (g.state === 'escaped') drawEscaped(ctx, g);
}

let last = 0;
function loop(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
  last = ts;
  if (g.state === 'play') update(dt);
  render();
  requestAnimationFrame(loop);
}

function onKeyDown(e) {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  g.keys[e.code] = true;
  sfx.ensureAudio();
  if (e.code === 'KeyM') {
    toast(sfx.toggleMute() ? 'Muted' : 'Sound on', '#fff3e0');
    return;
  }
  if (g.state === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
    startRun();
    return;
  }
  if ((g.state === 'caught' || g.state === 'escaped') && (e.code === 'KeyR' || e.code === 'Enter' || e.code === 'Space')) {
    startRun();
    return;
  }
  if (e.code === 'KeyP' && (g.state === 'play' || g.state === 'paused')) {
    g.state = g.state === 'play' ? 'paused' : 'play';
    sfx.soundClick();
    return;
  }
  if (g.state === 'play' && (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW')) {
    if (turkeyJump(g.turkey, g.now)) sfx.soundJump();
  }
}

function onKeyUp(e) {
  g.keys[e.code] = false;
}

function onClick(e) {
  sfx.ensureAudio();
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (1280 / rect.width);
  const y = (e.clientY - rect.top) * (720 / rect.height);
  if (g.state === 'title') {
    if (x >= 490 && x <= 790 && y >= 566 && y <= 618) startRun();
    else startRun();
    return;
  }
  if (g.state === 'paused') {
    g.state = 'play';
    return;
  }
  if (g.state === 'caught' || g.state === 'escaped') {
    if (x >= 490 && x <= 790 && y >= 440 && y <= 492) startRun();
    else startRun();
    return;
  }
  if (g.state === 'play') {
    if (turkeyJump(g.turkey, g.now)) sfx.soundJump();
  }
}

window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', onKeyUp);
canvas.addEventListener('click', onClick);

if (selftest) {
  const t = runSelfTest();
  document.title = 'SELFTEST ' + t.passed + '/' + t.total + (t.passed === t.total ? ' PASS' : ' FAIL');
  const pre = document.createElement('pre');
  pre.id = 'selftest';
  pre.textContent = t.results.map((r) => (r.ok ? 'PASS ' : 'FAIL ') + r.name).join('\n') + '\n' + t.passed + '/' + t.total;
  document.body.appendChild(pre);
  g.state = 'title';
  render();
} else if (shot) {
  g = buildShotState(shot, seed);
  g.scenery = newScenery(seed);
  g.best = shot === 'escaped' || shot === 'caught' ? g.best : loadBest();
  g.now = shot === 'danger' ? 1.2 : 0.6;
  document.title = 'SHOT ' + shot;
  render();
} else {
  requestAnimationFrame(loop);
}
