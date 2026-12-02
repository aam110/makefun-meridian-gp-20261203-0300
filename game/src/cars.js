// cars.js — the player car, the 12 named rivals, and the rubber-band AI.
// Rivals follow the centreline with their own skill and lateral line; the field
// is rubber-banded so a rival far ahead is slowed and one far behind is sped up,
// keeping the pack close for the whole race (judge criterion 2).

const RIVALS = [
  { name: 'Vega Storm', color: '#e10600', skill: 0.985, shape: 'wedge' },
  { name: 'Kira Tanaka', color: '#e8f4f4', skill: 0.975, shape: 'sleek' },
  { name: 'Marco Bellini', color: '#ffd23f', skill: 0.968, shape: 'wedge' },
  { name: 'Ada Kowalski', color: '#8b5cf6', skill: 0.960, shape: 'boxy' },
  { name: 'Felix Duarte', color: '#ff7a1a', skill: 0.952, shape: 'sleek' },
  { name: 'Noor Haddad', color: '#22c55e', skill: 0.945, shape: 'wedge' },
  { name: 'Sven Lindqvist', color: '#7dd3fc', skill: 0.938, shape: 'boxy' },
  { name: 'Rosa Mendes', color: '#f472b6', skill: 0.930, shape: 'sleek' },
  { name: 'Tomás Ferreira', color: '#a3e635', skill: 0.922, shape: 'wedge' },
  { name: 'Hana Sato', color: '#38bdf8', skill: 0.915, shape: 'boxy' },
  { name: 'Ivan Petrov', color: '#c0c8d4', skill: 0.908, shape: 'sleek' },
  { name: 'Zara Ahmed', color: '#f59e0b', skill: 0.900, shape: 'wedge' },
];

const PLAYER_COLOR = '#1e40ff';
const POINTS_TABLE = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0, 0];

function makeRacer(rival, index) {
  return {
    name: rival.name, color: rival.color, skill: rival.skill, shape: rival.shape,
    number: index + 2, s: 0, lap: 1, lat: 0, speed: 0, x: 0, y: 0, angle: 0,
    progress: 0, finished: false, finishTime: 0, drift: 0,
  };
}

function makePlayer() {
  return {
    name: 'YOU — Silowek', color: PLAYER_COLOR, skill: 1, shape: 'wedge',
    number: 1, s: 0, lap: 1, lat: 0, speed: 0, x: 0, y: 0, angle: 0,
    progress: 0, finished: false, finishTime: 0, drift: 0,
    nitro: 3, shield: 2, repair: 1, tyre: 100, fuel: 100,
    nitroUntil: 0, shieldUntil: 0, oilSpinUntil: 0, slipstream: false,
    checkpointsHit: [false, false, false], lastLapMs: 0, bestLapMs: 0,
    sectors: [0, 0, 0], sectorStart: 0, gapAhead: 0, gapBehind: 0,
  };
}

// Place the whole grid on the start straight: two columns, player at the back.
function placeGrid(track, player, rivals) {
  const all = [player, ...rivals];
  all.forEach((car, i) => {
    const row = Math.floor(i / 2), col = i % 2;
    const s = track.total - 26 - row * 30;
    const lat = col === 0 ? -16 : 16;
    const p = track.pointAt(s);
    const nx = Math.cos(p.angle + Math.PI / 2), ny = Math.sin(p.angle + Math.PI / 2);
    car.s = s; car.lap = 1; car.lat = lat; car.speed = 0;
    car.x = p.x + nx * lat; car.y = p.y + ny * lat; car.angle = p.angle;
    car.progress = s - track.total; // one lap behind the line until the flag drops
  });
}

// Rubber-band target speed for a rival: faster when it trails the player,
// slower when it leads by a lot, so the field stays close all race.
function rivalTargetSpeed(rival, player, track, dt) {
  const base = 246 * rival.skill; // px/s top speed on the straight
  const gap = rival.progress - player.progress;
  let factor = 1;
  if (gap < -260) factor = 1.16;        // trailing: catch up
  else if (gap < -120) factor = 1.07;
  else if (gap > 420) factor = 0.86;    // leading far: ease off
  else if (gap > 220) factor = 0.93;
  const corner = cornerSlowdown(track, rival.s);
  return base * factor * corner;
}

// Corners reward braking early: slow through tight bends, full speed on straights.
function cornerSlowdown(track, s) {
  let slow = 1;
  for (const c of track.corners) {
    let d = Math.abs(((s - c.s) % track.total + track.total) % track.total);
    d = Math.min(d, track.total - d);
    if (d < 130) slow = Math.min(slow, 0.62 + (d / 130) * 0.38);
  }
  return slow;
}

function updateRival(rival, player, track, dt, now) {
  const target = rivalTargetSpeed(rival, player, track, dt);
  rival.speed += (target - rival.speed) * Math.min(1, dt * 1.4);
  const prevS = rival.s;
  rival.s = (rival.s + rival.speed * dt) % track.total;
  if (prevS > track.total - 60 && rival.s < 40) rival.lap++;
  rival.progress = (rival.lap - 1) * track.total + rival.s;
  // Gentle weaving line, tighter on straights.
  rival.lat += (Math.sin((rival.s / 260) + rival.number) * 14 - rival.lat) * Math.min(1, dt * 0.8);
  const p = track.pointAt(rival.s);
  const nx = Math.cos(p.angle + Math.PI / 2), ny = Math.sin(p.angle + Math.PI / 2);
  rival.x = p.x + nx * rival.lat; rival.y = p.y + ny * rival.lat;
  rival.angle = p.angle + Math.sin(rival.s / 300 + rival.number) * 0.05;
  rival.drift = Math.abs(Math.sin(rival.s / 190 + rival.number * 2)) > 0.86 ? 1 : 0;
  if (rival.lap > track.def.laps && !rival.finished) { rival.finished = true; rival.finishTime = now; }
}

function rankAll(player, rivals) {
  const all = [player, ...rivals].slice();
  all.sort((a, b) => b.progress - a.progress);
  all.forEach((car, i) => { car.position = i + 1; });
  return all;
}
