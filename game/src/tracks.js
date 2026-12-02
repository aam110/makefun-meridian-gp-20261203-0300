// tracks.js — the 5 circuits of Meridian Grand Prix: centreline, corners, checkpoints.
// Every track is a closed Catmull-Rom loop sampled into a dense polyline so the
// game can measure distance along the track, find the nearest point, and rank cars.

const TRACK_WIDTH = 64;
const HALF_WIDTH = TRACK_WIDTH / 2;

const TRACK_DEFS = [
  {
    id: 0, name: 'MERIDIAN BAY CIRCUIT', short: 'Meridian Bay', theme: 'coast',
    desc: 'Coastal grand prix · harbour hairpin', laps: 3,
    corners: [
      { name: 'Harbour Hairpin', at: 0.18 }, { name: 'Lighthouse Bend', at: 0.42 },
      { name: 'Bay Straight', at: 0.58 }, { name: 'Dock Chicane', at: 0.82 },
    ],
    boost: [0.55, 0.90], oil: [0.33, 0.72],
    pts: [[480,110],[640,110],[760,160],[820,260],[780,380],[700,470],[640,560],[520,610],[380,600],[260,540],[170,440],[150,320],[210,200],[330,130]],
  },
  {
    id: 1, name: 'EMBER RIDGE CIRCUIT', short: 'Ember Ridge', theme: 'sunset',
    desc: 'Mountain climb · sunset esses', laps: 3,
    corners: [
      { name: 'Ash Hairpin', at: 0.22 }, { name: 'Ridge Esses', at: 0.47 },
      { name: 'Lava Loop', at: 0.74 }, { name: 'Ember Straight', at: 0.90 },
    ],
    boost: [0.48, 0.88], oil: [0.30, 0.66],
    pts: [[480,100],[620,130],[740,220],[700,340],[790,430],[700,540],[560,600],[400,580],[280,520],[180,430],[210,300],[300,190],[380,130]],
  },
  {
    id: 2, name: 'NEON HARBOR CIRCUIT', short: 'Neon Harbor', theme: 'night',
    desc: 'Night city · wet streets, rain', laps: 3,
    corners: [
      { name: 'Neon Chicane', at: 0.26 }, { name: 'Dockside Hairpin', at: 0.55 },
      { name: 'Harbour Lights Bend', at: 0.78 },
    ],
    boost: [0.40, 0.82], oil: [0.24, 0.60],
    pts: [[300,120],[650,110],[800,180],[820,360],[760,520],[620,600],[420,610],[220,560],[150,420],[180,250],[240,160]],
  },
  {
    id: 3, name: 'DUNE VALLEY CIRCUIT', short: 'Dune Valley', theme: 'desert',
    desc: 'Desert valley · mirage bends', laps: 3,
    corners: [
      { name: 'Mirage Bend', at: 0.20 }, { name: 'Oasis Hairpin', at: 0.52 },
      { name: 'Dune Straight', at: 0.80 },
    ],
    boost: [0.45, 0.86], oil: [0.35, 0.68],
    pts: [[480,120],[680,150],[790,280],[720,420],[780,540],[600,610],[420,580],[250,560],[160,430],[200,280],[320,160]],
  },
  {
    id: 4, name: 'FROSTPINE CIRCUIT', short: 'Frostpine', theme: 'snow',
    desc: 'Snow forest · glacier hairpin', laps: 3,
    corners: [
      { name: 'Pine Esses', at: 0.24 }, { name: 'Glacier Hairpin', at: 0.58 },
      { name: 'Frost Straight', at: 0.85 },
    ],
    boost: [0.50, 0.87], oil: [0.28, 0.64],
    pts: [[480,100],[660,140],[760,260],[700,400],[800,500],[620,600],[450,620],[280,560],[170,450],[180,300],[300,150]],
  },
];

function catmullRomLoop(pts, perSeg) {
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let j = 0; j < perSeg; j++) {
      const t = j / perSeg, t2 = t * t, t3 = t2 * t;
      out.push({
        x: 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        y: 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      });
    }
  }
  return out;
}

function buildTrack(def) {
  const pts = catmullRomLoop(def.pts, 26);
  const cum = [0];
  for (let i = 1; i <= pts.length; i++) {
    const a = pts[i - 1], b = pts[i % pts.length];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = cum[pts.length];
  const angleAt = (s) => {
    const i = Math.floor(((s % total) / total) * pts.length) % pts.length;
    const a = pts[i], b = pts[(i + 1) % pts.length];
    return Math.atan2(b.y - a.y, b.x - a.x);
  };
  const pointAt = (s) => {
    const wrapped = ((s % total) + total) % total;
    let lo = 0, hi = pts.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid + 1] < wrapped) lo = mid + 1; else hi = mid; }
    const i = Math.min(lo, pts.length - 1);
    const segLen = cum[i + 1] - cum[i] || 1;
    const t = (wrapped - cum[i]) / segLen;
    const a = pts[i], b = pts[(i + 1) % pts.length];
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle: Math.atan2(b.y - a.y, b.x - a.x) };
  };
  const nearest = (x, y) => {
    let best = 0, bd = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const dx = pts[i].x - x, dy = pts[i].y - y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
    return { index: best, s: cum[best], dist: Math.sqrt(bd) };
  };
  return {
    def, pts, cum, total, pointAt, angleAt, nearest,
    corners: def.corners.map((c) => ({ name: c.name, s: c.at * total })),
    boostPads: def.boost.map((f) => f * total),
    oilSlicks: def.oil.map((f) => f * total),
    checkpoints: [0.25, 0.5, 0.75].map((f) => f * total),
  };
}

const TRACKS = TRACK_DEFS.map(buildTrack);
