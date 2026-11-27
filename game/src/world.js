// The world Giblet runs through: sky, parallax scenery and stages.
//
// Three stages over 1,000 metres: the farmyard (0–350 m), the barn
// (350–700 m) and the kitchen (700–1,000 m). Each stage has its own
// palette and props; the ground line never moves, so the turkey's
// footing stays readable while the scenery changes around it.

import { makeRng } from './rng.js';

export const ESCAPE_DISTANCE = 1000;

export function stageFor(distance) {
  if (distance < 350) return 0;
  if (distance < 700) return 1;
  return 2;
}

export const STAGE_NAMES = ['THE FARMYARD', 'THE BARN', 'THE KITCHEN'];
export const STAGE_HINTS = [
  'Jump the fences — the farmer is right behind you!',
  'Mind the swinging knives — slide under them!',
  'The oven is lit — escape before dinner is served!',
];

const STAGES = [
  { sky: ['#ffd9a0', '#ffeecf'], sun: '#ffdf6b', far: '#c98d5a', mid: '#a86f3e', ground: '#8a6d3b', grass: '#7fb069', hill: '#e8b878' },
  { sky: ['#e8c9a0', '#f2e0c0'], sun: '#f2c14e', far: '#7a5230', mid: '#5f3d22', ground: '#6b4a2b', grass: '#a8894f', hill: '#c9a06a' },
  { sky: ['#f7c98a', '#fbe8c8'], sun: '#ffb347', far: '#b5541e', mid: '#8a3d16', ground: '#7a4a21', grass: '#c96a24', hill: '#e8a33d' },
];

export function newScenery(seed) {
  const rng = makeRng(seed ^ 0x9e3779b9);
  const clouds = [];
  for (let i = 0; i < 14; i++) clouds.push({ x: rng() * 4000, y: 40 + rng() * 130, s: 0.7 + rng() * 0.9 });
  const trees = [];
  for (let i = 0; i < 26; i++) trees.push({ x: rng() * 4000, s: 0.8 + rng() * 0.7, kind: i % 3 });
  const pumpkins = [];
  for (let i = 0; i < 20; i++) pumpkins.push({ x: rng() * 4000, s: 0.7 + rng() * 0.6 });
  return { clouds, trees, pumpkins };
}

function wrap(v, m) {
  return ((v % m) + m) % m;
}

export function drawWorld(ctx, scenery, distance, scrollX, stage, now) {
  const st = STAGES[stage];
  const W = 1280;
  const H = 720;
  const groundY = 600;

  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, st.sky[0]);
  sky.addColorStop(1, st.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, groundY);

  // Sun with a sleepy face.
  ctx.fillStyle = st.sun;
  ctx.beginPath();
  ctx.arc(1080, 96, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b5822a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(1068, 92, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(1092, 92, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Clouds drift slowly.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const c of scenery.clouds) {
    const cx = wrap(c.x - scrollX * 0.08, 4200) - 200;
    ctx.beginPath();
    ctx.ellipse(cx, c.y, 52 * c.s, 18 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34 * c.s, c.y + 6, 36 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 34 * c.s, c.y + 6, 30 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far hills.
  ctx.fillStyle = st.hill;
  for (let i = 0; i < 6; i++) {
    const hx = wrap(i * 640 - scrollX * 0.15, 3840) - 320;
    ctx.beginPath();
    ctx.ellipse(hx, groundY, 420, 120, 0, Math.PI, 0);
    ctx.fill();
  }

  if (stage === 0) {
    // Farmyard: barn silhouette, windmill, trees, pumpkins.
    ctx.fillStyle = st.far;
    const bx = wrap(300 - scrollX * 0.3, 3840) - 320;
    ctx.fillRect(bx, groundY - 190, 220, 190);
    ctx.beginPath();
    ctx.moveTo(bx - 16, groundY - 190);
    ctx.lineTo(bx + 110, groundY - 250);
    ctx.lineTo(bx + 236, groundY - 190);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = st.mid;
    ctx.fillRect(bx + 88, groundY - 96, 44, 96);
    ctx.fillStyle = '#fff3c4';
    ctx.fillRect(bx + 24, groundY - 160, 34, 34);
    ctx.fillRect(bx + 162, groundY - 160, 34, 34);
    // Windmill.
    const wx = wrap(1500 - scrollX * 0.3, 3840) - 320;
    ctx.fillStyle = st.mid;
    ctx.beginPath();
    ctx.moveTo(wx - 26, groundY);
    ctx.lineTo(wx - 12, groundY - 210);
    ctx.lineTo(wx + 12, groundY - 210);
    ctx.lineTo(wx + 26, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.translate(wx, groundY - 220);
    ctx.rotate(now * 0.5);
    ctx.fillStyle = '#e8e0d0';
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
      ctx.fillRect(-4, -70, 8, 66);
      ctx.restore();
    }
    ctx.restore();
  } else if (stage === 1) {
    // Barn interior: plank walls, hanging lanterns, hay bales.
    ctx.fillStyle = st.far;
    ctx.fillRect(0, 0, W, groundY);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 3;
    for (let y = 40; y < groundY; y += 56) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const lx = wrap(i * 300 - scrollX * 0.4, 1500) - 100;
      ctx.strokeStyle = '#3a2a1a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx, 96);
      ctx.stroke();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.ellipse(lx, 112, 16, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,179,71,0.25)';
      ctx.beginPath();
      ctx.arc(lx, 112, 46 + Math.sin(now * 3 + i) * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Kitchen: checkered wall, hanging pots, a huge oven at the back.
    ctx.fillStyle = '#f2e0c0';
    ctx.fillRect(0, 0, W, groundY);
    ctx.fillStyle = '#e8b878';
    for (let y = 0; y < groundY; y += 64) {
      for (let x = 0; x < W; x += 64) {
        if ((x / 64 + y / 64) % 2 === 0) ctx.fillRect(x, y, 64, 64);
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, 0, W, groundY);
    const ox = wrap(700 - scrollX * 0.2, 3840) - 320;
    ctx.fillStyle = '#4a4a4a';
    ctx.fillRect(ox, groundY - 260, 260, 260);
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(ox + 30, groundY - 220, 200, 150);
    ctx.fillStyle = '#ff7b1c';
    ctx.beginPath();
    ctx.ellipse(ox + 130, groundY - 150, 60, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23d';
    ctx.beginPath();
    ctx.ellipse(ox + 130, groundY - 150, 34, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    // A second oven further along, so one is usually in frame.
    const ox2 = wrap(2600 - scrollX * 0.2, 3840) - 320;
    ctx.fillStyle = '#4a4a4a';
    ctx.fillRect(ox2, groundY - 260, 260, 260);
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(ox2 + 30, groundY - 220, 200, 150);
    ctx.fillStyle = '#ff7b1c';
    ctx.beginPath();
    ctx.ellipse(ox2 + 130, groundY - 150, 60, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23d';
    ctx.beginPath();
    ctx.ellipse(ox2 + 130, groundY - 150, 34, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d7dde3';
    for (let i = 0; i < 3; i++) {
      const px = wrap(200 + i * 420 - scrollX * 0.35, 1500) - 100;
      ctx.beginPath();
      ctx.arc(px, 120, 26, 0, Math.PI);
      ctx.fill();
    }
  }

  // Midground trees and pumpkins (farmyard only, fade in barn/kitchen).
  if (stage === 0) {
    for (const t of scenery.trees) {
      const tx = wrap(t.x - scrollX * 0.55, 4200) - 200;
      ctx.fillStyle = '#6b4a2b';
      ctx.fillRect(tx - 5, groundY - 70 * t.s, 10, 70 * t.s);
      ctx.fillStyle = t.kind === 0 ? '#c96a24' : t.kind === 1 ? '#e8a33d' : '#b5541e';
      ctx.beginPath();
      ctx.arc(tx, groundY - 86 * t.s, 34 * t.s, 0, Math.PI * 2);
      ctx.arc(tx - 24 * t.s, groundY - 66 * t.s, 22 * t.s, 0, Math.PI * 2);
      ctx.arc(tx + 24 * t.s, groundY - 66 * t.s, 22 * t.s, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const p of scenery.pumpkins) {
      const px = wrap(p.x - scrollX * 0.8, 4200) - 200;
      ctx.fillStyle = '#e8862a';
      ctx.beginPath();
      ctx.ellipse(px, groundY - 12 * p.s, 18 * p.s, 13 * p.s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7fb069';
      ctx.fillRect(px - 2, groundY - 30 * p.s, 4, 8);
    }
  }

  // Ground.
  ctx.fillStyle = st.ground;
  ctx.fillRect(0, groundY, W, H - groundY);
  ctx.fillStyle = st.grass;
  ctx.fillRect(0, groundY, W, 10);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = 0; x < W; x += 90) {
    const gx = wrap(x - scrollX, 900) - 90;
    ctx.fillRect(gx, groundY + 34, 46, 5);
  }

  // Fence posts scrolling past in the farmyard.
  if (stage === 0) {
    ctx.fillStyle = '#8a5a2b';
    for (let i = 0; i < 8; i++) {
      const fx = wrap(i * 220 - scrollX, 1760) - 120;
      ctx.fillRect(fx, groundY - 52, 8, 52);
    }
    ctx.fillRect(0, groundY - 44, W, 5);
  }
}
