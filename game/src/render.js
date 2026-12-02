// render.js — every pixel the judge sees: terrain, track, kerbs, cars, light, smoke.
// Procedural Canvas 2D only; each circuit theme paints a different world so the
// five tracks are recognisable at a glance.

function drawTrackPath(ctx, track) {
  ctx.beginPath();
  track.pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
  ctx.closePath();
}

function drawTerrain(ctx, track, state) {
  const theme = track.def.theme;
  const W = 960, H = 720;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (theme === 'coast') { g.addColorStop(0, '#7ec8a9'); g.addColorStop(0.55, '#5fb08a'); g.addColorStop(1, '#4a9a76'); }
  else if (theme === 'sunset') { g.addColorStop(0, '#e8833a'); g.addColorStop(0.5, '#c96a2e'); g.addColorStop(1, '#8a4a26'); }
  else if (theme === 'night') { g.addColorStop(0, '#0d1530'); g.addColorStop(0.6, '#101a38'); g.addColorStop(1, '#0a1024'); }
  else if (theme === 'desert') { g.addColorStop(0, '#e8c37a'); g.addColorStop(0.6, '#ddb26a'); g.addColorStop(1, '#c99a52'); }
  else { g.addColorStop(0, '#dfe9f2'); g.addColorStop(0.6, '#c8d8e6'); g.addColorStop(1, '#aec6da'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // Grass / ground texture speckles (seeded, deterministic).
  let seed = 1234 + track.def.id * 777;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  ctx.globalAlpha = 0.10;
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = rnd() > 0.5 ? '#000' : '#fff';
    ctx.fillRect(rnd() * W, rnd() * H, 3, 3);
  }
  ctx.globalAlpha = 1;

  if (theme === 'coast') {
    // Harbour water, top-left bay with waves and a lighthouse.
    ctx.fillStyle = '#1f6fb8'; ctx.beginPath(); ctx.ellipse(120, 90, 190, 80, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(60 + i * 34, 70 + (i % 2) * 26, 22, 0.3, 2.4); ctx.stroke(); }
    ctx.fillStyle = '#f4f1e6'; ctx.fillRect(286, 52, 14, 52); ctx.fillStyle = '#e10600';
    ctx.beginPath(); ctx.moveTo(279, 52); ctx.lineTo(307, 52); ctx.lineTo(293, 30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,180,.85)'; ctx.beginPath(); ctx.moveTo(293, 40); ctx.lineTo(360, 8); ctx.lineTo(360, 26); ctx.lineTo(293, 52); ctx.closePath(); ctx.fill();
    // Palm trees along the bay.
    for (let i = 0; i < 14; i++) drawPalm(ctx, 40 + i * 62, 640 + (i % 3) * 22, 1);
    // Pit building, bottom right.
    drawPitBuilding(ctx, 800, 620);
  } else if (theme === 'sunset') {
    // Mountain silhouettes + big sun.
    ctx.fillStyle = '#ffcf5e'; ctx.beginPath(); ctx.arc(830, 120, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a3b22';
    [[0, 210, 180], [150, 150, 260], [700, 190, 200], [820, 120, 300]].forEach(([x, w, h]) => {
      ctx.beginPath(); ctx.moveTo(x, 220); ctx.lineTo(x + w / 2, 220 - h); ctx.lineTo(x + w, 220); ctx.closePath(); ctx.fill();
    });
    ctx.fillStyle = '#5d2c1a';
    [[-40, 260, 200], [600, 320, 240]].forEach(([x, w, h]) => {
      ctx.beginPath(); ctx.moveTo(x, 300); ctx.lineTo(x + w / 2, 300 - h); ctx.lineTo(x + w, 300); ctx.closePath(); ctx.fill();
    });
    for (let i = 0; i < 18; i++) drawPine(ctx, 30 + i * 52, 668 + (i % 2) * 18);
  } else if (theme === 'night') {
    // City skyline with lit windows.
    let sx = 0; seed = 99;
    const rnd2 = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    while (sx < W) {
      const bw = 34 + rnd2() * 44, bh = 60 + rnd2() * 130;
      ctx.fillStyle = '#131c33'; ctx.fillRect(sx, 150 - bh, bw, bh);
      ctx.fillStyle = '#ffd23f';
      for (let wy = 150 - bh + 8; wy < 142; wy += 14) for (let wx = sx + 5; wx < sx + bw - 6; wx += 12)
        if (rnd2() > 0.55) ctx.fillRect(wx, wy, 5, 7);
      sx += bw + 4;
    }
    ctx.fillStyle = '#e8e8f0'; ctx.beginPath(); ctx.arc(880, 60, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0d1530'; ctx.beginPath(); ctx.arc(872, 54, 20, 0, Math.PI * 2); ctx.fill();
    // Wet street sheen.
    ctx.fillStyle = 'rgba(120,180,255,.06)'; ctx.fillRect(0, 560, W, 160);
  } else if (theme === 'desert') {
    ctx.fillStyle = '#c98f4e';
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.ellipse(90 + i * 140, 90 + (i % 2) * 30, 120, 26, 0, 0, Math.PI * 2); ctx.fill(); }
    // Cacti + oasis.
    for (let i = 0; i < 10; i++) drawCactus(ctx, 60 + i * 88, 660 - (i % 3) * 14);
    ctx.fillStyle = '#3f9fd8'; ctx.beginPath(); ctx.ellipse(880, 660, 60, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2f7fb0'; ctx.beginPath(); ctx.ellipse(880, 660, 40, 14, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    // Snow: frozen lake + pines dusted white.
    ctx.fillStyle = '#a8c8e0'; ctx.beginPath(); ctx.ellipse(830, 90, 130, 55, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(790, 80, 40, 0.4, 2.2); ctx.stroke();
    for (let i = 0; i < 22; i++) drawPine(ctx, 26 + i * 44, 664 + (i % 3) * 16, true);
  }
}

function drawPalm(ctx, x, y, s) {
  ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 4, y - 18, x + 2, y - 26); ctx.stroke();
  ctx.strokeStyle = '#2f9e4f'; ctx.lineWidth = 3;
  for (let a = 0; a < 5; a++) {
    const ang = -Math.PI / 2 + (a - 2) * 0.5;
    ctx.beginPath(); ctx.moveTo(x + 2, y - 26); ctx.quadraticCurveTo(x + 2 + Math.cos(ang) * 16, y - 26 + Math.sin(ang) * 10, x + 2 + Math.cos(ang) * 24, y - 26 + Math.sin(ang) * 16); ctx.stroke();
  }
}
function drawPine(ctx, x, y, snow) {
  ctx.fillStyle = snow ? '#2e6b4a' : '#1f5c33';
  ctx.beginPath(); ctx.moveTo(x, y - 34); ctx.lineTo(x - 13, y); ctx.lineTo(x + 13, y); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x, y - 48); ctx.lineTo(x - 9, y - 20); ctx.lineTo(x + 9, y - 20); ctx.closePath(); ctx.fill();
  if (snow) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x, y - 48); ctx.lineTo(x - 5, y - 34); ctx.lineTo(x + 5, y - 34); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#5a3a22'; ctx.fillRect(x - 2, y, 4, 8);
}
function drawCactus(ctx, x, y) {
  ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - 16); ctx.lineTo(x - 10, y - 16); ctx.lineTo(x - 10, y - 26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - 22); ctx.lineTo(x + 10, y - 22); ctx.lineTo(x + 10, y - 30); ctx.stroke();
}
function drawPitBuilding(ctx, x, y) {
  ctx.fillStyle = '#20293d'; ctx.fillRect(x, y, 120, 46);
  ctx.fillStyle = '#e10600'; ctx.fillRect(x, y, 120, 10);
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 11px Arial'; ctx.fillText('PIT LANE · MERIDIAN', x + 8, y + 30);
  ctx.fillStyle = '#9fd8ff';
  for (let i = 0; i < 5; i++) ctx.fillRect(x + 8 + i * 22, y + 34, 14, 8);
}

function drawGrandstands(ctx, track) {
  // Two grandstands hugging the main straight, packed with crowd dots.
  const spots = [{ x: 480, y: 44, w: 300, h: 34 }, { x: 470, y: 668, w: 320, h: 34 }];
  spots.forEach((sp, si) => {
    ctx.fillStyle = '#232c42'; ctx.fillRect(sp.x - sp.w / 2, sp.y, sp.w, sp.h);
    ctx.fillStyle = '#e10600'; ctx.fillRect(sp.x - sp.w / 2, sp.y, sp.w, 5);
    let seed = 55 + si * 31;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const cols = ['#ffd23f', '#fff', '#37c8ff', '#ff5a5a', '#39d98a'];
    for (let i = 0; i < 130; i++) {
      ctx.fillStyle = cols[Math.floor(rnd() * cols.length)];
      ctx.fillRect(sp.x - sp.w / 2 + 6 + rnd() * (sp.w - 12), sp.y + 8 + rnd() * (sp.h - 12), 3, 3);
    }
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Arial'; ctx.textAlign = 'center';
    ctx.fillText(si === 0 ? 'MAIN GRANDSTAND' : 'BAY GRANDSTAND', sp.x, sp.y + sp.h - 4);
    ctx.textAlign = 'left';
  });
}

function drawTrack(ctx, track, state) {
  // Runoff / gravel ring.
  drawTrackPath(ctx, track);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = track.def.theme === 'night' ? '#232a3d' : '#c9a25e';
  ctx.lineWidth = TRACK_WIDTH + 22; ctx.stroke();
  // Asphalt.
  ctx.strokeStyle = track.def.theme === 'night' ? '#2c3348' : '#3a3f47';
  ctx.lineWidth = TRACK_WIDTH; ctx.stroke();
  // Kerbs: red/white dashes along both edges.
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < track.pts.length; i += 8) {
      const a = track.pts[i], b = track.pts[(i + 4) % track.pts.length];
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const nx = Math.cos(ang + Math.PI / 2) * side, ny = Math.sin(ang + Math.PI / 2) * side;
      ctx.strokeStyle = (Math.floor(i / 8) % 2 === 0) ? '#e10600' : '#f4f4f4';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(a.x + nx * (HALF_WIDTH + 2), a.y + ny * (HALF_WIDTH + 2));
      ctx.lineTo(b.x + nx * (HALF_WIDTH + 2), b.y + ny * (HALF_WIDTH + 2));
      ctx.stroke();
    }
  }
  // Centre dashes.
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.setLineDash([18, 22]);
  drawTrackPath(ctx, track); ctx.stroke(); ctx.setLineDash([]);
  // Start / finish chequered line.
  const p0 = track.pointAt(0);
  ctx.save(); ctx.translate(p0.x, p0.y); ctx.rotate(p0.angle + Math.PI / 2);
  const sq = 8;
  for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) {
    ctx.fillStyle = (r + c) % 2 === 0 ? '#fff' : '#111';
    ctx.fillRect(-32 + c * sq, -sq + r * sq, sq, sq);
  }
  ctx.restore();
  // Boost pads: cyan chevrons on the asphalt.
  track.boostPads.forEach((s) => {
    const p = track.pointAt(s);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
    ctx.fillStyle = '#00e5c7';
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath(); ctx.moveTo(k * 16 - 8, -14); ctx.lineTo(k * 16 + 6, 0); ctx.lineTo(k * 16 - 8, 14); ctx.lineTo(k * 16 - 2, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  });
  // Oil slicks: dark glossy ellipses.
  track.oilSlicks.forEach((s) => {
    const p = track.pointAt(s);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
    ctx.fillStyle = '#12081f'; ctx.beginPath(); ctx.ellipse(0, 0, 26, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(150,80,255,.5)'; ctx.beginPath(); ctx.ellipse(-6, -3, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });
  // Tyre stacks at the hairpins.
  track.corners.forEach((c, i) => {
    const p = track.pointAt(c.s + 40);
    const nx = Math.cos(p.angle + Math.PI / 2), ny = Math.sin(p.angle + Math.PI / 2);
    const side = i % 2 === 0 ? 1 : -1;
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = '#15181d'; ctx.beginPath();
      ctx.arc(p.x + nx * side * (HALF_WIDTH + 16) + k * 4, p.y + ny * side * (HALF_WIDTH + 16) + k * 3, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e10600'; ctx.lineWidth = 2; ctx.stroke();
    }
  });
  // Corner name labels painted beside the track.
  ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center';
  track.corners.forEach((c, i) => {
    const p = track.pointAt(c.s);
    const nx = Math.cos(p.angle + Math.PI / 2), ny = Math.sin(p.angle + Math.PI / 2);
    const side = i % 2 === 0 ? -1 : 1;
    const lx = p.x + nx * side * (HALF_WIDTH + 46), ly = p.y + ny * side * (HALF_WIDTH + 46);
    ctx.fillStyle = 'rgba(8,12,20,.85)'; const w = ctx.measureText(c.name).width + 12;
    ctx.fillRect(lx - w / 2, ly - 10, w, 18);
    ctx.fillStyle = '#ffd23f'; ctx.fillText(c.name.toUpperCase(), lx, ly + 3);
  });
  ctx.textAlign = 'left';
}

function drawSkidMarks(ctx, state) {
  ctx.strokeStyle = 'rgba(10,10,12,.55)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  state.skidMarks.forEach((m) => {
    ctx.beginPath(); ctx.moveTo(m.x1, m.y1); ctx.lineTo(m.x2, m.y2); ctx.stroke();
  });
}

function drawCar(ctx, car, isPlayer, night, hideName) {
  ctx.save(); ctx.translate(car.x, car.y); ctx.rotate(car.angle);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-14, -8, 32, 20);
  const body = car.color;
  ctx.fillStyle = body;
  if (car.shape === 'wedge') {
    ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(10, -9); ctx.lineTo(-14, -10); ctx.lineTo(-16, 0); ctx.lineTo(-14, 10); ctx.lineTo(10, 9); ctx.closePath(); ctx.fill();
  } else if (car.shape === 'sleek') {
    ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(8, -10); ctx.lineTo(-12, -10); ctx.lineTo(-17, -4); ctx.lineTo(-17, 4); ctx.lineTo(-12, 10); ctx.lineTo(8, 10); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillRect(-16, -10, 33, 20);
  }
  // Cockpit + stripe.
  ctx.fillStyle = 'rgba(10,16,28,.9)'; ctx.fillRect(-2, -6, 10, 12);
  if (isPlayer) { ctx.fillStyle = '#fff'; ctx.fillRect(-14, -2, 30, 4); }
  else { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(-14, -2, 30, 2); }
  // Wheels.
  ctx.fillStyle = '#0c0d10';
  [[10, -11], [10, 9], [-11, -11], [-11, 9]].forEach(([wx, wy]) => ctx.fillRect(wx - 3, wy - 2, 7, 4));
  // Number.
  ctx.fillStyle = '#fff'; ctx.font = 'bold 9px Arial'; ctx.textAlign = 'center';
  ctx.fillText(String(car.number), -8, 3);
  ctx.textAlign = 'left';
  // Headlight pools at night.
  if (night) {
    const lg = ctx.createRadialGradient(20, 0, 4, 20, 0, 70);
    lg.addColorStop(0, 'rgba(255,244,180,.5)'); lg.addColorStop(1, 'rgba(255,244,180,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(16, -6); ctx.lineTo(86, -26); ctx.lineTo(86, 26); ctx.lineTo(16, 6); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Name tag above rivals (hidden on the packed starting grid, where tags pile up).
  if (!isPlayer && !hideName) {
    ctx.font = 'bold 10px Arial'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(8,12,20,.8)';
    const w = ctx.measureText(car.name).width + 8;
    ctx.fillRect(car.x - w / 2, car.y - 34, w, 14);
    ctx.fillStyle = '#fff'; ctx.fillText(car.name.toUpperCase(), car.x, car.y - 24);
    ctx.textAlign = 'left';
  }
}

function drawSmoke(ctx, state) {
  state.smoke.forEach((s) => {
    ctx.fillStyle = `rgba(235,235,235,${s.a})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  });
}

function drawRain(ctx, state) {
  if (state.rain <= 0) return;
  ctx.strokeStyle = 'rgba(180,210,255,.35)'; ctx.lineWidth = 1;
  state.rainDrops.forEach((d) => {
    ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 4, d.y + 14); ctx.stroke();
  });
}

function drawSpeedLines(ctx, state) {
  const sp = state.player.speed;
  if (sp < 190) return;
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2;
  const n = Math.min(14, Math.floor((sp - 180) / 8));
  for (let i = 0; i < n; i++) {
    const x = (i * 137 + 40) % 960, y = (i * 211 + 60) % 720;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 34, y + 6); ctx.stroke();
  }
}

function drawScene(ctx, state) {
  const track = state.track;
  ctx.clearRect(0, 0, 960, 720);
  drawTerrain(ctx, track, state);
  drawTrack(ctx, track, state);
  drawGrandstands(ctx, track);
  drawSkidMarks(ctx, state);
  // Rivals first, player on top.
  state.rivals.forEach((r) => drawCar(ctx, r, false, track.def.theme === 'night', state.hideNames));
  drawCar(ctx, state.player, true, track.def.theme === 'night', false);
  drawSmoke(ctx, state);
  drawRain(ctx, state);
  drawSpeedLines(ctx, state);
  // Night floodlight cones.
  if (track.def.theme === 'night') {
    ctx.fillStyle = 'rgba(255,240,170,.05)';
    [[240, 90], [720, 90], [240, 630], [720, 630]].forEach(([x, y]) => {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 90, y + 130); ctx.lineTo(x + 90, y + 130); ctx.closePath(); ctx.fill();
    });
  }
  // Finish-line banner text on the main straight.
  const p0 = track.pointAt(0);
  ctx.save(); ctx.translate(p0.x, p0.y); ctx.rotate(p0.angle);
  ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(8,12,20,.85)';
  const label = 'FINISH — ' + track.def.short.toUpperCase();
  const w = ctx.measureText(label).width + 14;
  ctx.fillRect(-w / 2, 26, w, 20);
  ctx.fillStyle = '#ffd23f'; ctx.fillText(label, 0, 40);
  ctx.restore(); ctx.textAlign = 'left';
}
