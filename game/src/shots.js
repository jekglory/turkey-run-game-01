// Frozen screenshot scenes and the in-page self-test.
//
// ?shot=title|play|danger|escaped|caught&seed=N renders one fixed
// frame with no game loop, so a screenshot is the same every time it
// is taken. ?selftest=1 runs the pure-logic checks and prints the
// tally on the page: the game must prove itself before it is shipped.

import { newTurkey, turkeyBox, GROUND_Y } from './turkey.js';
import { newFarmer, farmerCaught } from './farmer.js';
import { newCourse, spawnAhead, obstacleBox, boxesOverlap } from './hazards.js';
import { stageFor, ESCAPE_DISTANCE } from './world.js';
import { makeRng } from './rng.js';

export function buildShotState(shot, seed) {
  const g = {
    seed,
    state: 'play',
    score: 0,
    distance: 0,
    speed: 380,
    stage: 0,
    scrollX: 0,
    turkey: newTurkey(),
    farmer: newFarmer(),
    course: newCourse(seed),
    toasts: [],
    bannerTimer: 0,
    best: 0,
    now: 0,
    keys: {},
  };
  if (shot === 'title') {
    g.state = 'title';
    g.distance = 0;
    g.scrollX = 0;
    return g;
  }
  if (shot === 'play') {
    g.distance = 120;
    g.score = 1450;
    g.scrollX = 120 * 40;
    g.turkey.y = GROUND_Y - 110;
    g.turkey.vy = -450;
    g.turkey.onGround = false;
    g.turkey.runCycle = 2.4;
    g.farmer.gap = 220;
    spawnAhead(g.course, g.scrollX, g.distance, g.speed);
    // A fence right ahead and a corn trail to jump for.
    g.course.obstacles.push({ kind: 'fence', x: g.scrollX + 560, w: 26, h: 64 });
    g.course.obstacles.push({ kind: 'bale', x: g.scrollX + 780, w: 54, h: 46 });
    g.course.pickups.push({ kind: 'corn', x: g.scrollX + 640, y: 520, taken: false });
    g.course.pickups.push({ kind: 'corn', x: g.scrollX + 684, y: 520, taken: false });
    g.course.pickups.push({ kind: 'corn', x: g.scrollX + 728, y: 520, taken: false });
    g.toasts = [{ text: '+50  CORN!', color: '#f2c14e', life: 1 }];
    return g;
  }
  if (shot === 'danger') {
    g.distance = 760;
    g.stage = 2;
    g.score = 5230;
    g.scrollX = 760 * 40;
    g.turkey.lives = 1;
    g.turkey.stumbleFlash = 0.4;
    g.farmer.gap = 90;
    g.now = 1.2;
    spawnAhead(g.course, g.scrollX, g.distance, g.speed);
    // A knife swings right over the turkey and an oven vent breathes
    // fire (phase chosen so the flame is up at this frozen moment).
    g.course.obstacles.push({ kind: 'knife', x: g.scrollX + 430, phase: 0.4, swing: 2.0 });
    g.course.obstacles.push({ kind: 'vent', x: g.scrollX + 620, w: 96, phase: 2.6, period: 1.6 });
    g.toasts = [{ text: 'THE OVEN IS LIT — JUMP!', color: '#ff8a7a', life: 1 }];
    return g;
  }
  if (shot === 'escaped') {
    g.state = 'escaped';
    g.distance = ESCAPE_DISTANCE;
    g.stage = 2;
    g.score = 9870;
    g.best = 9870;
    g.scrollX = ESCAPE_DISTANCE * 40;
    g.farmer.gap = 520;
    return g;
  }
  if (shot === 'caught') {
    g.state = 'caught';
    g.distance = 412;
    g.score = 3210;
    g.best = 3210;
    g.scrollX = 412 * 40;
    g.turkey.lives = 0;
    g.farmer.gap = 40;
    return g;
  }
  return g;
}

export function runSelfTest() {
  const results = [];
  function check(name, ok) {
    results.push({ name, ok: !!ok });
  }

  // Seeded RNG repeats itself.
  const r1 = makeRng(42);
  const r2 = makeRng(42);
  check('rng repeats for one seed', r1() === r2() && r1() === r2());
  check('rng stays in [0,1)', r1() >= 0 && r1() < 1);

  // Stages cover the whole 1,000 m.
  check('stage 0 at 0 m', stageFor(0) === 0);
  check('stage 0 at 349 m', stageFor(349) === 0);
  check('stage 1 at 350 m', stageFor(350) === 1);
  check('stage 1 at 699 m', stageFor(699) === 1);
  check('stage 2 at 700 m', stageFor(700) === 2);
  check('stage 2 at 1000 m', stageFor(1000) === 2);
  check('escape distance is 1000 m', ESCAPE_DISTANCE === 1000);

  // Collision boxes overlap only when they should.
  check('boxes overlap when shared', boxesOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 }));
  check('boxes miss when apart', !boxesOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 0, w: 10, h: 10 }));

  // The turkey's box shrinks when sliding.
  const t = newTurkey();
  const standing = turkeyBox(t);
  t.sliding = true;
  const sliding = turkeyBox(t);
  check('slide box is shorter', sliding.h < standing.h);

  // The farmer catches only up close.
  const f = newFarmer();
  f.gap = 46;
  check('farmer catches at gap 46', farmerCaught(f));
  f.gap = 47;
  check('farmer misses at gap 47', !farmerCaught(f));

  // A seeded course spawns obstacles and pickups ahead (walk the
  // scroll forward so enough obstacles spawn for the odds to settle).
  const c = newCourse(7);
  for (let sx = 0; sx <= 2800; sx += 700) spawnAhead(c, sx, 0, 380);
  check('course spawns obstacles', c.obstacles.length > 0);
  check('course spawns pickups', c.pickups.length > 0);
  const vent = { kind: 'vent', x: 100, w: 80, phase: 0, period: 2 };
  check('vent box is null while off', obstacleBox(vent, 100, GROUND_Y, 1.5) === null);
  check('vent box exists while on', obstacleBox(vent, 100, GROUND_Y, 0.5) !== null);

  // Frozen scenes build for every shot name.
  for (const shot of ['title', 'play', 'danger', 'escaped', 'caught']) {
    const g = buildShotState(shot, 1);
    check('shot builds: ' + shot, !!g && g.turkey.lives >= 0);
  }

  const passed = results.filter((r) => r.ok).length;
  return { results, passed, total: results.length };
}
