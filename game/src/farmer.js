// The farmer: the chaser who never gives up.
//
// He runs a fixed distance behind the turkey. Every stumble, every
// slow stretch, pulls him closer; every clean stretch pushes him back.
// If the gap closes to nothing, the turkey is caught. When the turkey
// hides in a haystack the farmer stops, looks around, and walks on.

export const CATCH_GAP = 46;
export const START_GAP = 340;
export const MAX_GAP = 520;

export function newFarmer() {
  return {
    gap: START_GAP,
    runCycle: 0,
    searching: false,
    searchTimer: 0,
    angry: 0,
  };
}

// gapChange is in pixels per second: positive pulls the farmer closer.
export function farmerUpdate(f, dt, gapChange, turkeyHiding) {
  f.runCycle += dt * 11;
  if (turkeyHiding) {
    f.searching = true;
    f.searchTimer += dt;
    if (f.searchTimer > 2.2) {
      f.searching = false;
      f.searchTimer = 0;
      f.gap = Math.min(MAX_GAP, f.gap + 160);
    }
    return;
  }
  f.searching = false;
  f.searchTimer = 0;
  f.gap -= gapChange * dt;
  if (f.gap < 0) f.gap = 0;
  if (f.gap > MAX_GAP) f.gap = MAX_GAP;
}

export function farmerCaught(f) {
  return f.gap <= CATCH_GAP;
}

export function drawFarmer(ctx, x, groundY, cycle, searching, now) {
  ctx.save();
  ctx.translate(x, groundY);
  const legA = Math.sin(cycle) * 12;
  const legB = Math.sin(cycle + Math.PI) * 12;

  // Legs in work boots.
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -34);
  ctx.lineTo(-6 + legA, 0);
  ctx.moveTo(6, -34);
  ctx.lineTo(6 + legB, 0);
  ctx.stroke();

  // Overalls.
  ctx.fillStyle = '#2f5d8a';
  ctx.fillRect(-14, -78, 28, 46);
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(-14, -78, 28, 10);
  ctx.fillStyle = '#d8c49a';
  ctx.fillRect(-13, -68, 5, 36);
  ctx.fillRect(8, -68, 5, 36);

  // Shirt sleeves and arms reaching forward.
  ctx.strokeStyle = '#b03a2e';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-10, -70);
  ctx.lineTo(14, -52 + Math.sin(cycle) * 3);
  ctx.moveTo(10, -70);
  ctx.lineTo(26, -56 + Math.sin(cycle + 1) * 3);
  ctx.stroke();

  // Pitchfork held forward.
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(24, -58);
  ctx.lineTo(58, -72);
  ctx.stroke();
  ctx.strokeStyle = '#c9c9c9';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(58, -72);
    ctx.lineTo(70, -80 + i * 7);
    ctx.stroke();
  }

  // Head, beard, straw hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(2, -92, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.ellipse(2, -82, 11, 7, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.ellipse(2, -102, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-10, -116, 24, 12);
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(7, -94, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Searching: a question mark floats above his hat.
  if (searching) {
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', 2, -132 + Math.sin(now * 4) * 4);
  }
  ctx.restore();
}
