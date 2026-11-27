// Hazards and pickups for Giblet's Great Escape.
//
// Hazards: fences to jump, hay bales to jump, oven vents that breathe
// fire from the floor, swinging carving knives to time, rolling pins
// that roll at the turkey. Pickups: corn for points, gravy that slows
// the farmer, pumpkin pie that gives a life back. Spawns are seeded,
// so one seed always builds the same course.

import { makeRng, range, pick, chance } from './rng.js';

export const SPAWN_AHEAD = 1500;

export function newCourse(seed) {
  return {
    rng: makeRng(seed),
    obstacles: [],
    pickups: [],
    haystacks: [],
    nextSpawnX: 1100,
  };
}

function obstacleKind(rng, distance) {
  const table = ['fence', 'bale', 'knife', 'vent'];
  if (distance > 250) table.push('pin', 'knife');
  if (distance > 550) table.push('vent', 'pin', 'knife');
  return pick(rng, table);
}

export function spawnAhead(course, scrollX, distance, speed) {
  // Obstacles live in world coordinates: the turkey's world x is
  // scrollX + 300, so keep the course stocked ahead of the screen.
  if (course.nextSpawnX < scrollX + 800) course.nextSpawnX = scrollX + 800;
  while (course.nextSpawnX < scrollX + SPAWN_AHEAD) {
    const x = course.nextSpawnX;
    const kind = obstacleKind(course.rng, distance);
    const gap = range(course.rng, 420, 680) * (speed > 520 ? 1.15 : 1);
    if (kind === 'knife') {
      course.obstacles.push({ kind, x, phase: range(course.rng, 0, Math.PI * 2), swing: range(course.rng, 1.6, 2.4) });
    } else if (kind === 'vent') {
      course.obstacles.push({ kind, x, w: range(course.rng, 70, 110), phase: range(course.rng, 0, Math.PI * 2), period: range(course.rng, 1.4, 2.0) });
    } else if (kind === 'pin') {
      course.obstacles.push({ kind, x, vx: range(course.rng, 60, 120), r: 22 });
    } else {
      course.obstacles.push({ kind, x, w: kind === 'fence' ? 26 : 54, h: kind === 'fence' ? 64 : 46 });
    }
    // A corn trail or a rare treat after most obstacles.
    if (chance(course.rng, 0.55)) {
      const kind2 = chance(course.rng, 0.12) ? 'pie' : chance(course.rng, 0.3) ? 'gravy' : 'corn';
      const n = kind2 === 'corn' ? 3 : 1;
      for (let i = 0; i < n; i++) {
        course.pickups.push({ kind: kind2, x: x + 90 + i * 44, y: kind2 === 'corn' ? 520 : 545, taken: false });
      }
    }
    // Haystacks to hide in, only on the farmyard and barn stages.
    if (distance < 700 && chance(course.rng, 0.3)) {
      course.haystacks.push({ x: x + range(course.rng, 160, 260), w: 92 });
    }
    course.nextSpawnX = x + gap;
  }
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Boxes are in screen coordinates: callers pass the obstacle's
// screen x (world x minus scrollX) so collisions match the drawing.
export function obstacleBox(o, sx, groundY, now) {
  if (o.kind === 'fence') return { x: sx - o.w / 2, y: groundY - o.h, w: o.w, h: o.h };
  if (o.kind === 'bale') return { x: sx - o.w / 2, y: groundY - o.h, w: o.w, h: o.h };
  if (o.kind === 'pin') return { x: sx - o.r, y: groundY - o.r * 2, w: o.r * 2, h: o.r * 2 };
  if (o.kind === 'vent') {
    const on = Math.sin(now * Math.PI * 2 / o.period + o.phase) > 0;
    return on ? { x: sx - o.w / 2, y: groundY - 74, w: o.w, h: 74 } : null;
  }
  if (o.kind === 'knife') {
    const ang = Math.sin(now * o.swing + o.phase) * 0.85;
    const tipX = sx + Math.sin(ang) * 96;
    const tipY = groundY - 190 + Math.cos(ang) * 96;
    return { x: Math.min(sx, tipX) - 10, y: Math.min(groundY - 190, tipY) - 8, w: Math.abs(tipX - sx) + 20, h: Math.abs(tipY - (groundY - 190)) + 16 };
  }
  return null;
}

export function pickupBox(p, sx) {
  return { x: sx - 16, y: p.y - 16, w: 32, h: 32 };
}

export function drawObstacle(ctx, o, sx, groundY, now) {
  ctx.save();
  ctx.translate(sx - o.x, 0);
  if (o.kind === 'fence') {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(o.x - 13, groundY - 64, 8, 64);
    ctx.fillRect(o.x + 5, groundY - 64, 8, 64);
    ctx.fillRect(o.x - 20, groundY - 56, 40, 7);
    ctx.fillRect(o.x - 20, groundY - 34, 40, 7);
  } else if (o.kind === 'bale') {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(o.x, groundY - 23, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b5822a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(o.x, groundY - 23, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(o.x, groundY - 23, 9, 0, Math.PI * 2);
    ctx.stroke();
  } else if (o.kind === 'pin') {
    ctx.save();
    ctx.translate(o.x, groundY - 22);
    ctx.rotate(now * 4);
    ctx.fillStyle = '#c9a06a';
    ctx.fillRect(-30, -9, 60, 18);
    ctx.fillStyle = '#8a6d3b';
    ctx.fillRect(-38, -5, 10, 10);
    ctx.fillRect(28, -5, 10, 10);
    ctx.restore();
  } else if (o.kind === 'vent') {
    const on = Math.sin(now * Math.PI * 2 / o.period + o.phase) > 0;
    ctx.fillStyle = '#4a4a4a';
    ctx.fillRect(o.x - o.w / 2, groundY - 10, o.w, 10);
    ctx.fillStyle = '#2b2b2b';
    for (let i = 0; i < 4; i++) ctx.fillRect(o.x - o.w / 2 + 8 + i * (o.w / 4), groundY - 8, 10, 4);
    if (on) {
      const flick = Math.sin(now * 23) * 6;
      ctx.fillStyle = '#ff7b1c';
      ctx.beginPath();
      ctx.moveTo(o.x - o.w / 2 + 6, groundY - 10);
      ctx.quadraticCurveTo(o.x - o.w / 4, groundY - 78 + flick, o.x, groundY - 10);
      ctx.quadraticCurveTo(o.x + o.w / 4, groundY - 66 - flick, o.x + o.w / 2 - 6, groundY - 10);
      ctx.fill();
      ctx.fillStyle = '#ffd23d';
      ctx.beginPath();
      ctx.moveTo(o.x - 14, groundY - 10);
      ctx.quadraticCurveTo(o.x, groundY - 52 + flick, o.x + 14, groundY - 10);
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffb347';
      ctx.font = 'bold 15px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('~ ~', o.x, groundY - 22);
    }
  } else if (o.kind === 'knife') {
    const ang = Math.sin(now * o.swing + o.phase) * 0.85;
    ctx.translate(o.x, groundY - 190);
    // Ceiling mount: the knife hangs from a rail hook, not thin air.
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(0, -6);
    ctx.stroke();
    ctx.fillStyle = '#6b4a2b';
    ctx.fillRect(-14, -30, 28, 8);
    ctx.fillStyle = '#6b4a2b';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(-6, 0, 12, 34);
    ctx.fillStyle = '#d7dde3';
    ctx.beginPath();
    ctx.moveTo(-7, 34);
    ctx.lineTo(7, 34);
    ctx.lineTo(0, 96);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9aa3ab';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.lineTo(0, 90);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export function drawPickup(ctx, p, sx, now) {
  if (p.taken) return;
  ctx.save();
  ctx.translate(sx - p.x, 0);
  ctx.translate(p.x, p.y + Math.sin(now * 3 + p.x) * 3);
  if (p.kind === 'corn') {
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 14, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7fb069';
    ctx.beginPath();
    ctx.ellipse(-6, 10, 5, 8, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(-2, -8, 4, 16);
  } else if (p.kind === 'gravy') {
    ctx.fillStyle = '#e8e0d0';
    ctx.beginPath();
    ctx.ellipse(0, 2, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8e0d0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(12, -2);
    ctx.quadraticCurveTo(20, -8, 16, -12);
    ctx.stroke();
  } else if (p.kind === 'pie') {
    ctx.fillStyle = '#e8862a';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-14, 10);
    ctx.lineTo(14, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f6d8a0';
    ctx.beginPath();
    ctx.ellipse(0, 8, 14, 4, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#fff3e0';
    ctx.beginPath();
    ctx.arc(0, -2, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawHaystack(ctx, h, sx, groundY, hiding) {
  ctx.save();
  ctx.translate(sx - h.x, 0);
  ctx.translate(h.x, groundY);
  ctx.fillStyle = hiding ? '#c98f2e' : '#d9a441';
  ctx.beginPath();
  ctx.moveTo(-h.w / 2, 0);
  ctx.quadraticCurveTo(-h.w / 2, -72, 0, -78);
  ctx.quadraticCurveTo(h.w / 2, -72, h.w / 2, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b5822a';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 16, -70 + Math.abs(i) * 8);
    ctx.lineTo(i * 16, -8);
    ctx.stroke();
  }
  if (hiding) {
    ctx.fillStyle = '#7a4a21';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('shhh…', 0, -88);
  }
  ctx.restore();
}
