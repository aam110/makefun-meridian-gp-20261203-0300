// main.js — boot, game loop, player physics, lap/checkpoint counting, race flow.
// Keyboard: Arrows/WASD drive, Space nitro, 1/2/3 power-ups, P pause, M sound.
// Mouse: menu buttons pick championship + circuit and start the race.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const MAX_SPEED = 268; // px/s on the straight

const state = {
  track: TRACKS[0],
  championship: CHAMPIONSHIPS[1],
  round: 3,
  player: makePlayer(),
  rivals: RIVALS.map((r, i) => makeRacer(r, i)),
  phase: 'menu', // menu | countdown | race | finished | paused
  skidMarks: [],
  smoke: [],
  rain: 0,
  rainDrops: [],
  frozen: false,
  raceStartMs: 0,
  raceMs: 0,
  countdownT: 0,
  keys: {},
  selectedTrack: 0,
  selectedChamp: 1,
  shot: null,
};

function resetRace(trackIndex, champIndex) {
  state.track = TRACKS[trackIndex];
  state.championship = CHAMPIONSHIPS[champIndex];
  state.round = 1;
  state.player = makePlayer();
  state.rivals = RIVALS.map((r, i) => makeRacer(r, i));
  state.skidMarks = []; state.smoke = [];
  state.rain = state.track.def.theme === 'night' ? 1 : 0;
  if (state.rain) rainDrops(state, 90); else state.rainDrops = [];
  placeGrid(state.track, state.player, state.rivals);
  rankAll(state.player, state.rivals);
  state.player.sectorStart = 0;
  state.raceMs = 0;
  hideStandings();
  setCallouts([]);
  setLights('off');
  updateHUD(state);
}

function startCountdown() {
  state.phase = 'countdown';
  state.countdownT = 0;
  document.getElementById('menu').classList.add('hidden');
  document.getElementById('results').classList.remove('on');
  setLights('red3');
  showBanner('3', 'GET READY');
  AudioSys.init();
}

function lapTimeNow() { return state.raceMs - state.player.sectorStart; }

function crossCheckpoint(player, track, now) {
  const s = player.s;
  const cps = track.checkpoints;
  player.checkpointsHit.forEach((hit, i) => {
    if (!hit && Math.abs(s - cps[i]) < 26) player.checkpointsHit[i] = true;
  });
  // Sector times at each checkpoint.
  const sectorIdx = player.checkpointsHit.filter(Boolean).length;
  if (sectorIdx > 0 && sectorIdx <= 3 && !player['sectorDone' + sectorIdx]) {
    player['sectorDone' + sectorIdx] = true;
    player.sectors[sectorIdx - 1] = now - player.sectorStart;
    player.sectorStart = now;
  }
}

function checkLap(player, track, now) {
  // Crossing the start line with all three checkpoints hit completes a lap.
  if (player.s < 30 && player.prevS > track.total - 60 && player.checkpointsHit.every(Boolean)) {
    player.lap++;
    const lapMs = now - player.lapStartMs;
    player.lastLapMs = lapMs;
    if (!player.bestLapMs || lapMs < player.bestLapMs) player.bestLapMs = lapMs;
    player.lapStartMs = now;
    player.sectorStart = now;
    player.checkpointsHit = [false, false, false];
    player.sectorDone1 = player.sectorDone2 = player.sectorDone3 = false;
    player.sectors = [0, 0, 0];
    if (player.lap > track.def.laps) finishRace();
    else showBanner('LAP ' + player.lap + '/' + track.def.laps, track.def.short.toUpperCase());
  }
  player.prevS = player.s;
}

function finishRace() {
  state.phase = 'finished';
  state.player.finished = true;
  state.player.finishTime = state.raceMs;
  const ordered = rankAll(state.player, state.rivals);
  const pos = state.player.position;
  const pts = POINTS_TABLE[pos - 1];
  const medal = pos === 1 ? 'GOLD' : pos === 2 ? 'SILVER' : pos === 3 ? 'BRONZE' : 'FINISHER';
  const res = document.getElementById('results');
  res.innerHTML = '<div class="res-card"><h2>RACE COMPLETE — ' + medal + '</h2>' +
    '<div class="sub">' + state.track.def.name + ' · P' + pos + '/12 · +' + pts + ' championship points · Best lap ' + fmtTime(state.player.bestLapMs) + '</div>' +
    '<table><tr><th>POS</th><th>DRIVER</th><th>POINTS</th></tr>' +
    ordered.slice(0, 6).map((c) => '<tr class="' + (c === state.player ? 'me' : '') + '"><td>P' + c.position + '</td><td>' + c.name + '</td><td>' + POINTS_TABLE[c.position - 1] + '</td></tr>').join('') +
    '</table><button class="again" id="again-btn">RACE AGAIN</button></div>';
  res.classList.add('on');
  document.getElementById('again-btn').addEventListener('click', () => { resetRace(state.selectedTrack, state.selectedChamp); startCountdown(); });
  AudioSys.pickup();
}

function updatePlayer(dt, now) {
  const p = state.player, track = state.track, keys = state.keys;
  const up = keys['arrowup'] || keys['w'], down = keys['arrowdown'] || keys['s'];
  const left = keys['arrowleft'] || keys['a'], right = keys['arrowright'] || keys['d'];
  // Steering: sharper at low speed, drift at high speed.
  const steer = (left ? -1 : 0) + (right ? 1 : 0);
  const grip = p.speed > 200 ? 0.75 : 1;
  p.angle += steer * 2.4 * grip * dt * (p.speed / 120 + 0.25) * (p.speed >= 0 ? 1 : -1);
  // Throttle / brake.
  if (up) p.speed += 190 * dt * (p.speed < MAX_SPEED ? 1 : 0.2);
  else if (down) p.speed -= 260 * dt;
  else p.speed -= 34 * dt; // coast drag
  if (p.speed < 0) p.speed = 0;
  if (p.speed > MAX_SPEED) p.speed = MAX_SPEED;
  // Nitro.
  if (p.nitroUntil > now) p.speed = Math.min(MAX_SPEED * 1.35, p.speed + 120 * dt);
  // Oil spin: brief loss of control.
  if (p.oilSpinUntil > now) { p.angle += 1.8 * dt; p.speed *= (1 - 0.4 * dt); }
  // Move.
  p.x += Math.cos(p.angle) * p.speed * dt;
  p.y += Math.sin(p.angle) * p.speed * dt;
  // Track position: nearest centreline point.
  const near = track.nearest(p.x, p.y);
  const prevS = p.s;
  // Advance s only forward (no rewinding past the line).
  let ds = near.s - prevS;
  if (ds > track.total / 2) ds -= track.total;
  if (ds < -track.total / 2) ds += track.total;
  if (ds > -5) p.s = (prevS + Math.max(0, ds)) % track.total;
  // Off-track: gravel slows the car and wears tyres.
  if (near.dist > HALF_WIDTH) {
    p.speed *= (1 - 0.55 * dt);
    p.tyre = Math.max(0, p.tyre - 1.2 * dt);
    if (p.speed > 120) AudioSys.skid();
  } else {
    p.tyre = Math.max(0, p.tyre - 0.25 * dt);
  }
  p.fuel = Math.max(0, p.fuel - 0.55 * dt);
  // Boost pads.
  track.boostPads.forEach((bs) => {
    if (Math.abs(p.s - bs) < 18 && near.dist < HALF_WIDTH) { p.speed = Math.min(MAX_SPEED * 1.3, p.speed + 60 * dt); }
  });
  // Oil slicks.
  track.oilSlicks.forEach((os) => {
    if (Math.abs(p.s - os) < 16 && near.dist < 14 && p.oilSpinUntil <= now && p.shieldUntil <= now) {
      p.oilSpinUntil = now + 700; AudioSys.skid();
    }
  });
  // Skid marks + smoke when drifting hard.
  const drifting = Math.abs(steer) > 0 && p.speed > 170;
  if (drifting) {
    state.skidMarks.push({ x1: p.x - Math.cos(p.angle) * 12, y1: p.y - Math.sin(p.angle) * 12 + 7, x2: p.x - Math.cos(p.angle) * 20, y2: p.y - Math.sin(p.angle) * 20 + 7 });
    if (state.skidMarks.length > 220) state.skidMarks.splice(0, 40);
    if (Math.random() < 0.5) state.smoke.push({ x: p.x - Math.cos(p.angle) * 18, y: p.y - Math.sin(p.angle) * 18, r: 5 + Math.random() * 8, a: 0.4 });
  }
  // Smoke fades.
  state.smoke.forEach((s) => { s.a -= dt * 0.5; s.r += dt * 6; });
  state.smoke = state.smoke.filter((s) => s.a > 0);
  // Slipstream: close behind a rival on the straight.
  p.slipstream = false;
  state.rivals.forEach((r) => {
    const gap = r.progress - p.progress;
    if (gap > 0 && gap < 90) { p.slipstream = true; p.speed = Math.min(MAX_SPEED * 1.06, p.speed + 26 * dt); }
  });
  // Progress + lap.
  p.progress = (p.lap - 1) * track.total + p.s;
  crossCheckpoint(p, track, now);
  checkLap(p, track, now);
  // Gaps to the cars directly ahead / behind.
  const ordered = rankAll(p, state.rivals);
  const idx = ordered.indexOf(p);
  p.gapAhead = idx > 0 ? (ordered[idx - 1].progress - p.progress) / 240 : 0;
  p.gapBehind = idx < ordered.length - 1 ? (p.progress - ordered[idx + 1].progress) / 240 : 0;
  AudioSys.engine(p.speed, MAX_SPEED);
}

function usePowerup(n) {
  const p = state.player, now = state.raceMs;
  if (state.phase !== 'race') return;
  if (n === 1 && p.nitro > 0) { p.nitro--; p.nitroUntil = now + 1500; AudioSys.pickup(); }
  else if (n === 2 && p.shield > 0) { p.shield--; p.shieldUntil = now + 8000; AudioSys.pickup(); }
  else if (n === 3 && p.repair > 0) { p.repair--; p.tyre = 100; AudioSys.pickup(); }
}

function buildMenu() {
  const grid = document.getElementById('track-grid');
  grid.innerHTML = TRACKS.map((t, i) =>
    '<button class="track-btn' + (i === state.selectedTrack ? ' sel' : '') + '" data-i="' + i + '"><b>' + t.def.name + '</b><span>' + t.def.desc + ' · ' + t.def.laps + ' laps</span></button>').join('');
  grid.querySelectorAll('.track-btn').forEach((b) => b.addEventListener('click', () => {
    state.selectedTrack = +b.dataset.i;
    buildMenu();
  }));
  const row = document.getElementById('champ-row');
  row.innerHTML = CHAMPIONSHIPS.map((c, i) =>
    '<button class="champ-btn' + (i === state.selectedChamp ? ' sel' : '') + '" data-i="' + i + '">' + c.name + ' · ' + c.rounds + ' RACES</button>').join('');
  row.querySelectorAll('.champ-btn').forEach((b) => b.addEventListener('click', () => {
    state.selectedChamp = +b.dataset.i;
    buildMenu();
  }));
  document.getElementById('start-btn').addEventListener('click', () => {
    resetRace(state.selectedTrack, state.selectedChamp);
    startCountdown();
  });
}

function loop(ts) {
  requestAnimationFrame(loop);
  const now = performance.now();
  const dt = Math.min(0.05, (loop._last ? (now - loop._last) / 1000 : 0.016));
  loop._last = now;
  if (state.frozen) {
    drawScene(ctx, state);
    return;
  }
  if (state.phase === 'countdown') {
    state.countdownT += dt;
    if (state.countdownT > 1 && state.countdownT <= 2 && !loop._c1) { loop._c1 = true; setLights('red5'); showBanner('2', ''); }
    if (state.countdownT > 2 && !loop._c2) { loop._c2 = true; showBanner('1', ''); }
    if (state.countdownT > 3) {
      loop._c1 = loop._c2 = false;
      state.phase = 'race';
      state.raceStartMs = now;
      state.player.lapStartMs = 0; state.player.sectorStart = 0;
      setLights('green');
      showBanner('GO!', 'LIGHTS OUT');
      setTimeout(() => setLights('off'), 1200);
    }
  }
  if (state.phase === 'race') {
    state.raceMs += dt * 1000;
    updatePlayer(dt, state.raceMs);
    state.rivals.forEach((r) => updateRival(r, state.player, state.track, dt, state.raceMs));
    if (state.rain) state.rainDrops.forEach((d) => { d.y += 420 * dt; d.x -= 60 * dt; if (d.y > 720) { d.y = -10; d.x = Math.random() * 960; } });
  }
  drawScene(ctx, state);
  if (state.phase !== 'menu') updateHUD(state);
}

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  state.keys[k] = true;
  AudioSys.init();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k === ' ') usePowerup(1);
  if (k === '2') usePowerup(2);
  if (k === '3') usePowerup(3);
  if (k === 'm') AudioSys.toggleMute();
  if (k === 'p' && (state.phase === 'race' || state.phase === 'paused')) {
    state.phase = state.phase === 'race' ? 'paused' : 'race';
    showBanner(state.phase === 'paused' ? 'PAUSED' : 'GO!', '');
  }
  if (k === 'enter' && state.phase === 'menu') { resetRace(state.selectedTrack, state.selectedChamp); startCountdown(); }
});
window.addEventListener('keyup', (e) => { state.keys[e.key.toLowerCase()] = false; });

// Boot.
(function boot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  buildMenu();
  resetRace(0, 1);
  state.phase = 'menu';
  if (shot) {
    state.shot = shot;
    document.getElementById('menu').classList.add('hidden');
    applyShot(state, shot);
    drawScene(ctx, state);
  } else {
    requestAnimationFrame(loop);
  }
  if (state.frozen) { drawScene(ctx, state); updateHUD(state); }
})();
