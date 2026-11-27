// Giblet the turkey: physics, drawing and state.
//
// The turkey runs on its own; the player steers speed, jumps, slides
// and hides. A stumble costs a life and lets the farmer close in.

export const TURKEY_X = 300;
export const GROUND_Y = 600;
export const GRAVITY = 2600;
export const JUMP_VELOCITY = -980;

export function newTurkey() {
  return {
    x: TURKEY_X,
    y: GROUND_Y,
    vy: 0,
    onGround: true,
    sliding: false,
    hiding: false,
    hideTimer: 0,
    runCycle: 0,
    lives: 3,
    invulnerableUntil: 0,
    stumbleFlash: 0,
    speedBoost: 1,
  };
}

export function turkeyJump(t, now) {
  if (t.onGround && !t.hiding) {
    t.vy = JUMP_VELOCITY;
    t.onGround = false;
    t.sliding = false;
    return true;
  }
  return false;
}

export function turkeySlide(t, on) {
  if (t.onGround) t.sliding = on;
}

export function turkeyHide(t, on) {
  if (on && t.onGround) {
    t.hiding = true;
    t.hideTimer = 0;
  } else if (!on) {
    t.hiding = false;
  }
}

export function turkeyStumble(t, now) {
  if (now < t.invulnerableUntil) return false;
  t.lives -= 1;
  t.invulnerableUntil = now + 1.6;
  t.stumbleFlash = 0.5;
  return true;
}

export function turkeyUpdate(t, dt, now, speed) {
  t.runCycle += dt * (10 + speed * 0.02);
  if (!t.onGround) {
    t.vy += GRAVITY * dt;
    t.y += t.vy * dt;
    if (t.y >= GROUND_Y) {
      t.y = GROUND_Y;
      t.vy = 0;
      t.onGround = true;
    }
  }
  if (t.hiding) t.hideTimer += dt;
  if (t.stumbleFlash > 0) t.stumbleFlash -= dt;
  if (t.speedBoost > 1) t.speedBoost = Math.max(1, t.speedBoost - dt * 0.4);
}

// The turkey's collision box: smaller than the drawing so near misses
// feel fair. Sliding halves the height; hiding tucks it into a
// haystack and the box shrinks to nothing the farmer can see.
export function turkeyBox(t) {
  if (t.hiding) return { x: t.x - 18, y: t.y - 20, w: 36, h: 20 };
  if (t.sliding) return { x: t.x - 34, y: t.y - 26, w: 68, h: 26 };
  if (!t.onGround) return { x: t.x - 26, y: t.y - 78, w: 52, h: 78 };
  return { x: t.x - 28, y: t.y - 64, w: 56, h: 64 };
}

function legSwing(cycle) {
  return Math.sin(cycle) * 10;
}

export function drawTurkey(ctx, t, now) {
  ctx.save();
  ctx.translate(t.x, t.y);
  const flash = t.stumbleFlash > 0 && Math.floor(now * 12) % 2 === 0;
  if (flash) ctx.globalAlpha = 0.45;

  const legA = legSwing(t.runCycle);
  const legB = legSwing(t.runCycle + Math.PI);
  const air = !t.onGround;
  const slide = t.sliding;

  // Legs.
  ctx.strokeStyle = '#e8862a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -14);
  ctx.lineTo(-8 + (air ? 4 : legA), 0);
  ctx.moveTo(8, -14);
  ctx.lineTo(8 + (air ? -4 : legB), 0);
  ctx.stroke();

  // Tail feathers, fanned behind.
  const featherColors = ['#b5541e', '#d97b2b', '#8a3d16', '#e8a33d', '#c96a24'];
  ctx.save();
  ctx.translate(-26, -46);
  for (let i = 0; i < 5; i++) {
    const ang = -0.9 + i * 0.45;
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = featherColors[i];
    ctx.beginPath();
    ctx.ellipse(0, -26, 9, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.ellipse(0, -40, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Body.
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.ellipse(0, slide ? -22 : -36, 30, slide ? 16 : 26, slide ? -0.25 : 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8f5a2b';
  ctx.beginPath();
  ctx.ellipse(2, slide ? -24 : -38, 22, slide ? 12 : 19, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing.
  ctx.fillStyle = '#5f3717';
  ctx.beginPath();
  ctx.ellipse(-4, slide ? -22 : -34, 16, 9, air ? -0.7 : -0.2 + Math.sin(t.runCycle) * 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Neck and head.
  const headY = slide ? -34 : -66;
  ctx.strokeStyle = '#c96a24';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(16, -48);
  ctx.quadraticCurveTo(26, -56, 24, headY + 6);
  ctx.stroke();
  ctx.fillStyle = '#d97b2b';
  ctx.beginPath();
  ctx.arc(26, headY, 13, 0, Math.PI * 2);
  ctx.fill();

  // Beak, wattle, eye.
  ctx.fillStyle = '#f2a007';
  ctx.beginPath();
  ctx.moveTo(36, headY - 2);
  ctx.lineTo(50, headY + 3);
  ctx.lineTo(36, headY + 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d23b2e';
  ctx.beginPath();
  ctx.ellipse(32, headY + 10, 4, 7, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(29, headY - 4, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(30, headY - 5, 1.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
