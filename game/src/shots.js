// shots.js — the 4 staged screenshot states, rendered by the game's own code.
// ?shot=cover | start | night | ridge. Every value is fixed so a re-render is
// byte-identical: no clock, no random, no input. All four shots are gameplay.

function placeCarAt(car, track, lap, sFrac, lat, speed) {
  const s = sFrac * track.total;
  const p = track.pointAt(s);
  const nx = Math.cos(p.angle + Math.PI / 2), ny = Math.sin(p.angle + Math.PI / 2);
  car.s = s; car.lap = lap; car.lat = lat; car.speed = speed;
  car.x = p.x + nx * lat; car.y = p.y + ny * lat; car.angle = p.angle;
  car.progress = (lap - 1) * track.total + s;
}

function skidArc(state, x, y, angle, len, count) {
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const bx = x - Math.cos(angle) * t * len + Math.sin(angle) * Math.sin(t * 3) * 8;
    const by = y - Math.sin(angle) * t * len - Math.cos(angle) * Math.sin(t * 3) * 8;
    const nx = bx - Math.cos(angle) * 14, ny = by - Math.sin(angle) * 14;
    state.skidMarks.push({ x1: bx, y1: by + 7, x2: nx, y2: ny + 7 });
    state.skidMarks.push({ x1: bx, y1: by - 7, x2: nx, y2: ny - 7 });
  }
}

function smokePuff(state, x, y, n, spread) {
  let seed = 4242;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < n; i++) {
    state.smoke.push({ x: x + (rnd() - 0.5) * spread, y: y + (rnd() - 0.5) * spread, r: 6 + rnd() * 14, a: 0.25 + rnd() * 0.3 });
  }
}

function rainDrops(state, n) {
  let seed = 777;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  state.rainDrops = [];
  for (let i = 0; i < n; i++) state.rainDrops.push({ x: rnd() * 960, y: rnd() * 720 });
}

function applyShot(state, name) {
  state.frozen = true;
  state.hideNames = false;
  state.phase = 'race';
  const P = state.player;
  if (name === 'cover') {
    state.track = TRACKS[0];
    state.championship = CHAMPIONSHIPS[1]; state.round = 3;
    P.lap = 2; P.tyre = 82; P.fuel = 61; P.nitro = 3; P.shield = 2; P.repair = 1;
    P.sectors = [32410, 31880, 0]; P.lastLapMs = 96480; P.bestLapMs = 94820;
    P.gapAhead = 0.42; P.gapBehind = 1.18; P.slipstream = true;
    placeCarAt(P, state.track, 2, 0.965, -8, 238);
    const ahead = [[0, 2, 0.992, 14, 241], [1, 2, 0.985, -18, 240]];
    const behind = [[2, 2, 0.93, 12, 236], [3, 2, 0.88, -14, 235], [4, 2, 0.81, 16, 233], [5, 2, 0.74, -10, 232],
      [6, 1, 0.96, 10, 228], [7, 1, 0.88, -12, 226], [8, 1, 0.79, 14, 224], [9, 1, 0.68, -16, 222],
      [10, 1, 0.55, 12, 220], [11, 1, 0.42, -10, 218]];
    ahead.concat(behind).forEach(([i, lap, f, lat, sp]) => placeCarAt(state.rivals[i], state.track, lap, f, lat, sp));
    rankAll(P, state.rivals);
    skidArc(state, P.x, P.y, P.angle, 90, 10);
    smokePuff(state, P.x - 30, P.y + 10, 6, 40);
    smokePuff(state, state.rivals[2].x - 24, state.rivals[2].y, 4, 30);
    setCallouts([
      { x: 22, y: 30, tag: 'BRAKING ZONE', text: 'Harbour Hairpin — brake here', cls: 'red' },
      { x: 62, y: 72, tag: 'POWER-UP', text: 'Boost pad', cls: 'green' },
      { x: 88, y: 88, tag: 'STRATEGY', text: 'Pit entry', cls: 'blue' },
      { x: 46, y: 12, tag: 'SECTOR 1', text: 'Lighthouse Bend', cls: '' },
    ]);
  } else if (name === 'start') {
    state.track = TRACKS[1];
    state.hideNames = true; // packed grid: name tags would pile up into one blob
    state.championship = CHAMPIONSHIPS[0]; state.round = 1;
    placeGrid(state.track, P, state.rivals);
    P.tyre = 100; P.fuel = 100; P.nitro = 3; P.shield = 2; P.repair = 1;
    P.sectors = [0, 0, 0]; P.lastLapMs = 0; P.bestLapMs = 0;
    P.gapAhead = 0.00; P.gapBehind = 0.00; P.slipstream = false;
    P.speed = 42; state.rivals.forEach((r) => { r.speed = 38 + r.number; });
    rankAll(P, state.rivals);
    state.rivals.forEach((r) => smokePuff(state, r.x - 20, r.y + 6, 3, 26));
    smokePuff(state, P.x - 20, P.y + 6, 4, 26);
    setLights('green');
    showBanner('LIGHTS OUT!', 'RACE 1 · EMBER RIDGE CIRCUIT');
    setCallouts([
      { x: 50, y: 58, tag: 'START', text: 'Full 13-car grid — lights out', cls: 'green' },
      { x: 24, y: 26, tag: 'BRAKING ZONE', text: 'Ash Hairpin — brake early', cls: 'red' },
      { x: 74, y: 40, tag: 'SECTOR 2', text: 'Ridge Esses', cls: 'blue' },
    ]);
  } else if (name === 'night') {
    state.track = TRACKS[2];
    state.championship = CHAMPIONSHIPS[1]; state.round = 4;
    state.rain = 1; rainDrops(state, 90);
    P.lap = 3; P.tyre = 64; P.fuel = 44; P.nitro = 2; P.shield = 1; P.repair = 1;
    P.sectors = [31880, 32410, 0]; P.lastLapMs = 97830; P.bestLapMs = 94820;
    P.gapAhead = 0.87; P.gapBehind = 0.53; P.slipstream = true;
    placeCarAt(P, state.track, 3, 0.60, 10, 208);
    P.angle += 0.35; // mid-drift through Dockside Hairpin
    const near = [[0, 3, 0.63, -14, 210], [1, 3, 0.57, 18, 205], [2, 2, 0.98, -10, 202], [3, 2, 0.92, 12, 200]];
    const far = [[4, 2, 0.85, -14, 198], [5, 2, 0.76, 10, 196], [6, 2, 0.66, -12, 194], [7, 1, 0.95, 14, 192],
      [8, 1, 0.84, -10, 190], [9, 1, 0.71, 12, 188], [10, 1, 0.58, -14, 186], [11, 1, 0.44, 10, 184]];
    near.concat(far).forEach(([i, lap, f, lat, sp]) => placeCarAt(state.rivals[i], state.track, lap, f, lat, sp));
    rankAll(P, state.rivals);
    skidArc(state, P.x, P.y, P.angle, 120, 14);
    smokePuff(state, P.x - 26, P.y + 12, 10, 60);
    smokePuff(state, state.rivals[0].x - 22, state.rivals[0].y, 5, 40);
    setCallouts([
      { x: 30, y: 62, tag: 'HAZARD', text: 'Oil slick — avoid it', cls: 'red' },
      { x: 66, y: 30, tag: 'POWER-UP', text: 'Boost pad', cls: 'green' },
      { x: 52, y: 78, tag: 'DRIFT', text: 'Dockside Hairpin — wet drift', cls: 'blue' },
      { x: 78, y: 12, tag: 'WEATHER', text: 'Rain — wet grip', cls: '' },
    ]);
  } else if (name === 'ridge') {
    state.track = TRACKS[1];
    state.championship = CHAMPIONSHIPS[1]; state.round = 3;
    P.lap = 3; P.tyre = 71; P.fuel = 52; P.nitro = 1; P.shield = 2; P.repair = 0;
    P.sectors = [31940, 0, 0]; P.lastLapMs = 95210; P.bestLapMs = 94820;
    P.gapAhead = 1.04; P.gapBehind = 2.31; P.slipstream = false;
    placeCarAt(P, state.track, 3, 0.22, 6, 173);
    P.angle += 0.42; // drifting through Ash Hairpin
    const near = [[0, 3, 0.25, -16, 176], [1, 3, 0.19, 14, 171], [2, 2, 0.97, -12, 168]];
    const far = [[3, 2, 0.90, 12, 166], [4, 2, 0.82, -14, 164], [5, 2, 0.73, 10, 162], [6, 2, 0.64, -12, 160],
      [7, 1, 0.96, 14, 158], [8, 1, 0.87, -10, 156], [9, 1, 0.75, 12, 154], [10, 1, 0.62, -14, 152], [11, 1, 0.48, 10, 150]];
    near.concat(far).forEach(([i, lap, f, lat, sp]) => placeCarAt(state.rivals[i], state.track, lap, f, lat, sp));
    rankAll(P, state.rivals);
    skidArc(state, P.x, P.y, P.angle, 140, 16);
    smokePuff(state, P.x - 28, P.y + 14, 12, 70);
    showStandings(state, [
      { pos: 1, name: 'Vega Storm', pts: 68, me: false },
      { pos: 2, name: 'YOU — Silowek', pts: 61, me: true },
      { pos: 3, name: 'Kira Tanaka', pts: 55, me: false },
      { pos: 4, name: 'Marco Bellini', pts: 47, me: false },
      { pos: 5, name: 'Ada Kowalski', pts: 39, me: false },
    ]);
    setCallouts([
      { x: 26, y: 30, tag: 'DRIFT ZONE', text: 'Ash Hairpin — drift it', cls: 'red' },
      { x: 70, y: 44, tag: 'SECTOR 2', text: 'Ridge Esses', cls: 'blue' },
      { x: 52, y: 84, tag: 'SECTOR 3', text: 'Lava Loop', cls: 'green' },
    ]);
  }
  updateHUD(state);
}
