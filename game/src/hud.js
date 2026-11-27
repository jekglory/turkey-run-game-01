// HUD and screens for Giblet's Great Escape.
//
// The HUD stays on one bar so the run is always readable at a glance:
// score, distance, lives, the farmer's proximity, and the stage. The
// title, pause, caught and escaped screens are drawn on the same
// canvas, with big click targets for mouse play.

import { STAGE_NAMES, STAGE_HINTS } from './world.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(43,26,12,0.82)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function heart(ctx, x, y, s, full) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = full ? '#d23b2e' : 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-11, -4, -6, -12, 0, -6);
  ctx.bezierCurveTo(6, -12, 11, -4, 0, 6);
  ctx.fill();
  ctx.restore();
}

export function drawHud(ctx, g) {
  const W = 1280;
  panel(ctx, 16, 14, 1248, 64);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('SCORE  ' + g.score, 36, 46);
  ctx.fillStyle = '#fff3e0';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(Math.floor(g.distance) + ' m / 1000 m', 300, 46);

  // Lives.
  for (let i = 0; i < 3; i++) heart(ctx, 560 + i * 34, 46, 1.15, i < g.turkey.lives);

  // Farmer proximity: the bar fills red as he closes in.
  const closeness = 1 - g.farmer.gap / 520;
  ctx.fillStyle = '#fff3e0';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('FARMER', 680, 36);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(680, 48, 220, 12);
  ctx.fillStyle = closeness > 0.66 ? '#d23b2e' : closeness > 0.4 ? '#e8862a' : '#7fb069';
  ctx.fillRect(680, 48, 220 * closeness, 12);
  ctx.fillStyle = '#fff3e0';
  ctx.font = 'bold 13px Georgia, serif';
  if (closeness > 0.66) ctx.fillText('HE IS RIGHT BEHIND YOU!', 680, 72);

  // Stage + speed.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(STAGE_NAMES[g.stage], 1244, 36);
  ctx.fillStyle = '#fff3e0';
  ctx.font = '16px Georgia, serif';
  ctx.fillText(Math.round(g.speed * 0.36) + ' km/h', 1244, 60);
  ctx.textAlign = 'left';

  // Toasts.
  let ty = 108;
  ctx.font = 'bold 22px Georgia, serif';
  for (const t of g.toasts) {
    ctx.fillStyle = t.color;
    ctx.globalAlpha = Math.min(1, t.life * 2);
    ctx.fillText(t.text, 36, ty);
    ty += 30;
  }
  ctx.globalAlpha = 1;

  // Stage banner when the stage changes.
  if (g.bannerTimer > 0) {
    ctx.globalAlpha = Math.min(1, g.bannerTimer);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3e0';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText(STAGE_NAMES[g.stage], 640, 200);
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText(STAGE_HINTS[g.stage], 640, 240);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }
}

function titleText(ctx, lines, y0, step) {
  ctx.textAlign = 'center';
  let y = y0;
  for (const line of lines) {
    ctx.font = line.font;
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, 640, y);
    y += step;
  }
  ctx.textAlign = 'left';
}

export function drawTitle(ctx, best) {
  ctx.fillStyle = 'rgba(43,26,12,0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 240, 90, 800, 540);
  titleText(ctx, [
    { text: 'GIBLET\u2019S', font: 'bold 74px Georgia, serif', color: '#f2c14e' },
    { text: 'GREAT ESCAPE', font: 'bold 74px Georgia, serif', color: '#fff3e0' },
    { text: 'A turkey\u2019s run from Thanksgiving dinner', font: 'italic 24px Georgia, serif', color: '#ffd9a0' },
  ], 170, 78);
  titleText(ctx, [
    { text: 'The farmer is coming. The oven is lit. The knife is out.', font: '20px Georgia, serif', color: '#fff3e0' },
    { text: 'Run 1,000 m through the farmyard, the barn and the kitchen —', font: '20px Georgia, serif', color: '#fff3e0' },
    { text: 'and do not become dinner.', font: '20px Georgia, serif', color: '#fff3e0' },
  ], 396, 30);
  titleText(ctx, [
    { text: 'SPACE / CLICK — jump      \u2193 / S — slide & hide in haystacks', font: 'bold 19px Georgia, serif', color: '#f2c14e' },
    { text: '\u2190 \u2192 — slow down / speed up      P — pause      M — mute', font: 'bold 19px Georgia, serif', color: '#f2c14e' },
    { text: 'Corn = points   Gravy = slows the farmer   Pie = +1 life', font: '19px Georgia, serif', color: '#fff3e0' },
  ], 500, 28);
  ctx.fillStyle = '#7fb069';
  ctx.beginPath();
  ctx.roundRect(490, 566, 300, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('▶  START THE RUN', 640, 600);
  ctx.textAlign = 'left';
  if (best > 0) {
    ctx.fillStyle = '#ffd9a0';
    ctx.font = '18px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Best score so far: ' + best, 640, 650);
    ctx.textAlign = 'left';
  }
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(43,26,12,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3e0';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('PAUSED', 640, 330);
  ctx.font = '22px Georgia, serif';
  ctx.fillText('P or click to keep running — the farmer waits for no turkey.', 640, 380);
  ctx.textAlign = 'left';
}

export function drawCaught(ctx, g) {
  ctx.fillStyle = 'rgba(60,10,5,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 290, 150, 700, 420);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a7a';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('CAUGHT!', 640, 240);
  ctx.fillStyle = '#fff3e0';
  ctx.font = '22px Georgia, serif';
  ctx.fillText('The farmer got you at ' + Math.floor(g.distance) + ' m.', 640, 300);
  ctx.fillText('Thanksgiving dinner is served… and it is you.', 640, 332);
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('SCORE  ' + g.score + '      BEST  ' + g.best, 640, 396);
  ctx.fillStyle = '#7fb069';
  ctx.beginPath();
  ctx.roundRect(490, 440, 300, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('↻  RUN AGAIN  (R)', 640, 474);
  ctx.textAlign = 'left';
}

export function drawEscaped(ctx, g) {
  ctx.fillStyle = 'rgba(20,50,20,0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 290, 130, 700, 460);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8be28b';
  ctx.font = 'bold 60px Georgia, serif';
  ctx.fillText('ESCAPED!', 640, 220);
  ctx.fillStyle = '#fff3e0';
  ctx.font = '22px Georgia, serif';
  ctx.fillText('Giblet outran the farmer, the oven and the knife —', 640, 282);
  ctx.fillText('1,000 m to freedom, with all feathers intact.', 640, 314);
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('SCORE  ' + g.score + '      BEST  ' + g.best, 640, 378);
  ctx.fillStyle = '#7fb069';
  ctx.beginPath();
  ctx.roundRect(490, 420, 300, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('↻  RUN AGAIN  (R)', 640, 454);
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Thanksgiving is cancelled. The turkey lives.', 640, 530);
  ctx.textAlign = 'left';
}
