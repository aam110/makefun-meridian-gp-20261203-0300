// hud.js — the full side panel: position tower, lap, speed, minimap, sectors,
// gaps, slipstream, tyre/fuel, power-ups with counts, standings, legend, callouts.

const CHAMPIONSHIPS = [
  { name: 'ROOKIE CUP', rounds: 3 },
  { name: 'PRO SERIES', rounds: 5 },
  { name: 'GRAND CHAMPIONSHIP', rounds: 5 },
];

function fmtTime(ms) {
  if (!ms || ms <= 0) return '--:--.---';
  const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000), mm = Math.floor(ms % 1000);
  return m + ':' + String(s).padStart(2, '0') + '.' + String(mm).padStart(3, '0');
}

function buildTower(state) {
  const el = document.getElementById('p-tower');
  const ordered = rankAll(state.player, state.rivals);
  el.innerHTML = ordered.map((car) => {
    const gap = car === state.player ? '' : (car.progress > state.player.progress ? '+' : '−') + (Math.abs(car.progress - state.player.progress) / 240).toFixed(2) + 's';
    return '<div class="row' + (car === state.player ? ' me' : '') + '"><span>P' + car.position + ' · ' + car.name + '</span><span class="gap">' + gap + '</span></div>';
  }).join('');
}

function drawMinimap(state) {
  const cv = document.getElementById('minimap');
  const ctx = cv.getContext('2d');
  const track = state.track;
  ctx.clearRect(0, 0, 280, 110);
  ctx.fillStyle = '#0a0f1c'; ctx.fillRect(0, 0, 280, 110);
  const sx = 280 / 960, sy = 110 / 720;
  ctx.strokeStyle = '#5a6b8c'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
  ctx.beginPath();
  track.pts.forEach((p, i) => { const x = p.x * sx, y = p.y * sy; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = '#e8ecf4'; ctx.lineWidth = 2; ctx.stroke();
  // Start line.
  const p0 = track.pointAt(0);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(p0.x * sx - 3, p0.y * sy - 3, 6, 6);
  state.rivals.forEach((r) => {
    ctx.fillStyle = r.color; ctx.beginPath(); ctx.arc(r.x * sx, r.y * sy, 3, 0, Math.PI * 2); ctx.fill();
  });
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(state.player.x * sx, state.player.y * sy, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1e40ff'; ctx.lineWidth = 1.5; ctx.stroke();
}

function updateHUD(state) {
  const p = state.player;
  document.getElementById('p-champ').textContent = state.championship.name;
  document.getElementById('p-round').textContent = 'R' + state.round + '/' + state.championship.rounds;
  document.getElementById('p-track').textContent = state.track.def.name;
  document.getElementById('p-posbig').textContent = 'P' + p.position;
  document.getElementById('p-posof').textContent = '/ ' + (1 + state.rivals.length);
  document.getElementById('p-lap').textContent = Math.min(p.lap, state.track.def.laps) + '/' + state.track.def.laps;
  document.getElementById('p-speed').textContent = String(Math.round(p.speed * 0.9));
  buildTower(state);
  drawMinimap(state);
  const s = p.sectors;
  document.getElementById('p-sectors').innerHTML =
    'SECTOR <b>S1 ' + fmtTime(s[0]) + '</b> · S2 ' + fmtTime(s[1]) + ' · S3 ' + fmtTime(s[2]) + '<br>' +
    'LAST LAP <b>' + fmtTime(p.lastLapMs) + '</b> &nbsp; BEST LAP <b>' + fmtTime(p.bestLapMs) + '</b>';
  document.getElementById('p-gaps').innerHTML =
    'GAP AHEAD <b>+' + p.gapAhead.toFixed(2) + 's</b> &nbsp; BEHIND <b>−' + p.gapBehind.toFixed(2) + 's</b>';
  const slip = document.getElementById('p-slip');
  slip.textContent = p.slipstream ? 'SLIPSTREAM ACTIVE — +8 km/h' : 'SLIPSTREAM —';
  slip.className = 'p-slip' + (p.slipstream ? '' : ' off');
  document.getElementById('m-tyre').style.width = p.tyre + '%';
  document.getElementById('m-tyre-v').textContent = Math.round(p.tyre) + '%';
  document.getElementById('m-fuel').style.width = p.fuel + '%';
  document.getElementById('m-fuel-v').textContent = Math.round(p.fuel) + '%';
  document.getElementById('p-power').innerHTML =
    '<div class="pw"><b>NITRO ×' + p.nitro + '</b><span>SPACE</span></div>' +
    '<div class="pw"><b>SHIELD ×' + p.shield + '</b><span>KEY 2</span></div>' +
    '<div class="pw"><b>REPAIR ×' + p.repair + '</b><span>KEY 3</span></div>';
  const lg = document.getElementById('p-legend');
  lg.innerHTML = '<b>LEGEND</b> — ' + state.track.def.corners.map((c) => c.name).join(' · ') +
    '<br><span class="dot" style="background:#00e5c7"></span>Boost pad &nbsp; ' +
    '<span class="dot" style="background:#12081f;border:1px solid #9650ff"></span>Oil slick &nbsp; ' +
    '<span class="dot" style="background:#e10600"></span>Kerb &nbsp; ' +
    '<span class="dot" style="background:#fff;border:1px solid #111"></span>Finish line';
}

function setCallouts(list) {
  document.getElementById('callouts').innerHTML = list.map((c) =>
    '<div class="callout ' + (c.cls || '') + '" style="left:' + c.x + '%;top:' + c.y + '%">' +
    (c.tag ? '<small>' + c.tag + '</small>' : '') + c.text + '</div>').join('');
}

function showStandings(state, rows) {
  const el = document.getElementById('p-stand');
  el.classList.add('on');
  document.getElementById('p-legend').style.display = 'none'; // standings take the legend's space so the panel fits
  el.innerHTML = '<h3>CHAMPIONSHIP STANDINGS — AFTER RACE 3/5</h3><table>' +
    rows.map((r) => '<tr class="' + (r.me ? 'me' : '') + '"><td>' + r.pos + '</td><td>' + r.name + '</td><td>' + r.pts + ' PTS</td></tr>').join('') +
    '</table>';
}

function hideStandings() {
  const el = document.getElementById('p-stand');
  el.classList.remove('on'); el.innerHTML = '';
  document.getElementById('p-legend').style.display = '';
}

function showBanner(text, sub) {
  const b = document.getElementById('banner');
  b.innerHTML = text + (sub ? '<small>' + sub + '</small>' : '');
  b.style.display = 'block';
  if (showBanner._t) clearTimeout(showBanner._t);
  showBanner._t = setTimeout(() => { b.style.display = 'none'; }, 2600);
}

function setLights(mode) {
  const el = document.getElementById('lights');
  if (mode === 'off') { el.className = ''; el.innerHTML = ''; return; }
  el.className = 'on';
  const n = mode === 'green' ? 5 : 5;
  let html = '';
  for (let i = 0; i < n; i++) html += '<div class="lamp ' + (mode === 'green' ? 'green' : (i < (mode === 'red3' ? 3 : mode === 'red5' ? 5 : 0) ? 'red' : '')) + '"></div>';
  el.innerHTML = html;
}
