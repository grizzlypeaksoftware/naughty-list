/* Naughty List — game, art and input. Everything on screen is drawn with code. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const VERSION = 'v' + ((document.currentScript && document.currentScript.src.match(/[?&]v=(\d+)/)) || [0, '?'])[1];   // the ?v= number in index.html
const cv = $('c'), ctx = cv.getContext('2d');
const app = $('app'), controls = $('controls');
const btnCoal = $('btnCoal'), btnGift = $('btnGift');
let fontsReady = false;
const FONT = '"Fredoka",ui-rounded,"Arial Rounded MT Bold","Trebuchet MS","Segoe UI",system-ui,sans-serif';
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- names ---------- */
const EASY = ['Jane', 'Tim', 'Olga', 'Boris', 'Pedro', 'Wendy', 'Hugo', 'Zelda', 'Marcus', 'Fiona', 'Gus', 'Ingrid',
              'Kofi', 'Priya', 'Luca', 'Yuki', 'Omar', 'Bella', 'Chuck', 'Sven', 'Agnes', 'Felix'];
const FAMS = [
  ['Tim', 'Tom', 'Tam', 'Jim', 'Kim', 'Tia'],
  ['Jane', 'June', 'Joan', 'Jan', 'Jean', 'Jade'],
  ['Holly', 'Molly', 'Polly', 'Dolly', 'Hollis'],
  ['Nick', 'Rick', 'Mick', 'Vick', 'Nico'],
  ['Noel', 'Joel', 'Neil', 'Nell', 'Noah'],
  ['Eve', 'Eva', 'Ava', 'Evie', 'Ivy'],
  ['Dan', 'Dana', 'Dane', 'Don', 'Dean'],
  ['Mary', 'Marty', 'Mark', 'Mara', 'Merry'],
  ['Ella', 'Elle', 'Ellie', 'Elsa', 'Etta'],
  ['Carol', 'Carl', 'Coral', 'Cara', 'Karl'],
  ['Bob', 'Rob', 'Bub', 'Deb', 'Bo'],
  ['Ben', 'Ken', 'Len', 'Jen', 'Bea'],
];
const HOUSE_COLS = [['#c2413b', '#5a2a2a'], ['#3f7fb5', '#27405e'], ['#d9a441', '#6e4a1e'], ['#5fa66a', '#2c5236'],
                    ['#8e6bbf', '#43305f'], ['#d97f9c', '#6b3246'], ['#4fb0a5', '#25524d'], ['#c9743a', '#5e3015']];

/* ---------- state ---------- */
let W = 390, H = 844, DPR = 1, S = 1;
const L = {};
let best = 0;
try { best = +localStorage.getItem('naughtylist.best') || 0; } catch (e) {}
const G = {
  mode: 'title', t: 0, score: 0, spirit: 100, shownSpirit: 100, level: 1, streak: 0, mult: 1,
  list: ['Tim', 'Olga'], decoys: [], nice: EASY.filter(n => n !== 'Tim' && n !== 'Olga'), decoyChance: 0,
  houses: [], items: [], parts: [], floats: [], toSpawn: 0, spawnDelay: 0, speed: 60, scroll: 0,
  shake: 0, flash: 0, flashCol: '255,40,60', banner: null, listPop: 0, inter: 0, kick: 0, lastDrop: -1,
  overT: 0, overShown: false, hints: 0, lastName: '', runKind: 0, runLen: 0, colIdx: 0, target: null, scorePop: 0, used: new Set(),
  snowCover: 0, sinceSnow: 0, snowSeen: 0, balls: [], rush: 0, rushCd: 20, swapped: false, levelCount: 6, punch: 0, rings: [], freeze: { coal: 0, gift: 0 }, dread: 0, delivered: 0, bestMult: 1, smashed: 0, startedAt: -9,
};
let stars = [], flakes = [], shooting = null;

/* ---------- layout ---------- */
function resize() {
  const r = app.getBoundingClientRect();
  W = Math.max(240, Math.round(r.width)); H = Math.max(320, Math.round(r.height));
  DPR = Math.min(window.devicePixelRatio || 1, 3);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  S = clamp(Math.min(W / 390, H / 760), 0.7, 1.5);
  const btnH = controls.getBoundingClientRect().height;
  const safeTop = Math.max(0, $('mute').offsetTop - 4);
  L.top = safeTop;
  L.groundY = H - btnH - 8 * S;
  L.scrollY = L.top + 50 * S;
  L.scrollH = clamp(H * 0.125, 76, 124);
  L.houseW = Math.min(W * 0.46, 240);
  L.bodyH = clamp(H * 0.13, 64, 128);
  L.roofH = L.bodyH * 0.55;
  L.chimTop = L.groundY - L.bodyH - L.roofH - 8 * S;
  const skyTop = L.scrollY + L.scrollH;
  L.sleighX = W * 0.3;
  L.sleighY = Math.max(skyTop + (L.chimTop - skyTop) * 0.3, Math.min(skyTop + 108 * S, L.chimTop - 120 * S)); L.dropY = L.sleighY + 30 * S;   // sleigh sits low enough to leave room under the list for the coaching banner
  L.spacing = Math.max(W * 0.64, L.houseW * 1.38);
  L.win = L.houseW * 0.5; L.perfect = L.houseW * 0.13;
  stars = [];
  for (let i = 0; i < 70; i++) stars.push({ x: Math.random() * W, y: Math.random() * L.groundY * 0.9, r: rand(0.5, 1.7), p: rand(0, TAU), s: rand(1, 3.5) });
  flakes = [];
  for (let i = 0; i < 90; i++) flakes.push({ x: Math.random() * W, y: Math.random() * H, z: rand(0.3, 1), p: rand(0, TAU) });
}

/* ---------- little drawing helpers ---------- */
function rr(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function ell(x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU); ctx.fill(); }
function line(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function glow(x, y, r, col, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function outlined(txt, x, y, size, fill, stroke, lw) {
  ctx.font = fontsReady ? `400 ${size}px "Lilita One",${FONT}` : `900 ${size}px ${FONT}`; ctx.lineJoin = 'round';
  ctx.lineWidth = lw || size * 0.22; ctx.strokeStyle = stroke || '#0a1030';
  ctx.strokeText(txt, x, y); ctx.fillStyle = fill; ctx.fillText(txt, x, y);
}

/* a lump of coal and a wrapped present — used for drops, buttons and the how-to */
function drawCoal(c, x, y, s, rot) {
  c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s, s);
  c.fillStyle = '#17181d'; c.beginPath();
  c.moveTo(-10, -4); c.lineTo(-4, -10); c.lineTo(6, -9); c.lineTo(11, -2); c.lineTo(8, 8); c.lineTo(-3, 10); c.lineTo(-10, 5); c.closePath(); c.fill();
  c.fillStyle = '#3a3d48'; c.beginPath(); c.moveTo(-4, -10); c.lineTo(6, -9); c.lineTo(2, -3); c.lineTo(-6, -3); c.closePath(); c.fill();
  c.fillStyle = '#2a2c35'; c.beginPath(); c.moveTo(2, -3); c.lineTo(6, -9); c.lineTo(11, -2); c.lineTo(6, 3); c.closePath(); c.fill();
  c.fillStyle = '#6d7282'; c.beginPath(); c.moveTo(-3, -8); c.lineTo(1, -8); c.lineTo(-1, -5.5); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,120,40,.85)'; circ(c, -4, 4, 1.3); circ(c, 4, 6, 1);
  c.restore();
}
function drawPresent(c, x, y, s, rot, col) {
  c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s, s);
  c.fillStyle = col || '#e0283f'; c.fillRect(-9, -6, 18, 15);
  c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(-9, 4, 18, 5);
  c.fillStyle = col ? '#fff' : '#ffd166'; c.fillRect(-2, -6, 4, 15); c.fillRect(-10.5, -8, 21, 4);
  c.strokeStyle = col ? '#fff' : '#ffd166'; c.lineWidth = 2.4; c.lineCap = 'round';
  c.beginPath(); c.ellipse(-4, -11, 4, 2.6, -0.5, 0, TAU); c.stroke();
  c.beginPath(); c.ellipse(4, -11, 4, 2.6, 0.5, 0, TAU); c.stroke();
  c.restore();
}

/* ---------- scene ---------- */
function drawSky(t) {
  const g = ctx.createLinearGradient(0, 0, 0, L.groundY);
  g.addColorStop(0, '#040820'); g.addColorStop(0.45, '#0c1a4c'); g.addColorStop(0.82, '#2b2a72'); g.addColorStop(1, '#5a4186');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 3; k++) {                      // aurora ribbons
    const by = L.scrollY + L.scrollH * 0.6 + k * 26 * S;
    ctx.beginPath(); ctx.moveTo(0, by);
    for (let x = 0; x <= W + 16; x += 16) ctx.lineTo(x, by + Math.sin(x * 0.012 + t * 0.35 + k * 2) * 18 * S + Math.sin(x * 0.031 - t * 0.22 + k) * 8 * S);
    ctx.lineTo(W, by + 130 * S); ctx.lineTo(0, by + 130 * S); ctx.closePath();
    const ag = ctx.createLinearGradient(0, by - 20, 0, by + 130 * S);
    ag.addColorStop(0, `rgba(${k === 1 ? '120,160,255' : '70,255,170'},${0.17 - k * 0.035})`); ag.addColorStop(1, 'rgba(60,110,255,0)');
    ctx.fillStyle = ag; ctx.fill();
  }
  ctx.restore();
  for (const s of stars) {
    ctx.globalAlpha = 0.45 + 0.55 * Math.sin(t * s.s + s.p) ** 2;
    ctx.fillStyle = '#fff'; ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  // moon
  const mx = W * 0.83, my = L.scrollY + L.scrollH + 46 * S, mr = 27 * S;
  glow(mx, my, mr * 3.4, '255,244,200', 0.3);
  ctx.fillStyle = '#fff6d6'; circ(ctx, mx, my, mr);
  ctx.fillStyle = 'rgba(214,196,150,.55)'; circ(ctx, mx - mr * 0.3, my - mr * 0.2, mr * 0.2); circ(ctx, mx + mr * 0.3, my + mr * 0.32, mr * 0.14); circ(ctx, mx + mr * 0.1, my - mr * 0.5, mr * 0.1);
  // shooting star
  if (!shooting && Math.random() < 0.003) shooting = { x: rand(W * 0.3, W), y: rand(L.scrollY, L.sleighY), l: 0 };
  if (shooting) {
    shooting.l += 0.03; shooting.x -= 7 * S; shooting.y += 3 * S;
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 1 - shooting.l)})`; ctx.lineWidth = 2;
    line(shooting.x, shooting.y, shooting.x + 40 * S, shooting.y - 17 * S);
    if (shooting.l >= 1) shooting = null;
  }
}
function drawHills() {
  const gy = L.groundY;
  // far mountains
  ctx.fillStyle = '#232a63'; ctx.beginPath(); ctx.moveTo(0, gy);
  for (let x = 0; x <= W + 8; x += 8) { const wx = x + G.scroll * 0.06; ctx.lineTo(x, gy - L.bodyH * 0.95 - (Math.sin(wx * 0.009 + 1) * 34 + Math.sin(wx * 0.023) * 15 + Math.sin(wx * 0.057) * 5) * S); }
  ctx.lineTo(W, gy); ctx.closePath(); ctx.fill();
  // snowy hills
  ctx.fillStyle = '#5d6bb0'; ctx.beginPath(); ctx.moveTo(0, gy);
  for (let x = 0; x <= W + 8; x += 8) { const wx = x + G.scroll * 0.16; ctx.lineTo(x, gy - L.bodyH * 0.5 - (Math.sin(wx * 0.012) * 20 + Math.sin(wx * 0.031 + 2) * 8) * S); }
  ctx.lineTo(W, gy); ctx.closePath(); ctx.fill();
  // pines
  const gap = 58 * S, off = G.scroll * 0.34, first = Math.floor(off / gap) - 1;
  for (let i = first; i < first + W / gap + 3; i++) {
    const x = i * gap - off + hash(i) * 26 * S, hgt = (34 + hash(i + 9) * 40) * S, by = gy - L.bodyH * 0.12;
    ctx.fillStyle = '#16334a';
    for (let k = 0; k < 3; k++) { const w = hgt * (0.42 - k * 0.1), y0 = by - hgt * (k * 0.3); ctx.beginPath(); ctx.moveTo(x - w, y0); ctx.lineTo(x, y0 - hgt * 0.46); ctx.lineTo(x + w, y0); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = 'rgba(235,244,255,.85)'; ctx.beginPath(); ctx.moveTo(x - hgt * 0.1, by - hgt * 0.83); ctx.lineTo(x, by - hgt * 1.06); ctx.lineTo(x + hgt * 0.1, by - hgt * 0.83); ctx.closePath(); ctx.fill();
  }
}
function drawGround() {
  const gy = L.groundY;
  const g = ctx.createLinearGradient(0, gy - 10, 0, H);
  g.addColorStop(0, '#f7fbff'); g.addColorStop(0.35, '#cfdcf7'); g.addColorStop(1, '#7f8fc9');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, gy);
  for (let x = 0; x <= W + 8; x += 8) { const wx = x + G.scroll; ctx.lineTo(x, gy - 5 * S + Math.sin(wx * 0.02) * 4 * S + Math.sin(wx * 0.053) * 2 * S); }
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff';                               // snow sparkle
  for (let i = 0; i < 16; i++) {
    const gx = ((i * 97.3 - G.scroll) % (W + 40) + W + 40) % (W + 40) - 20, yy = gy + 4 * S + hash(i) * 22 * S;
    const a = Math.max(0, Math.sin(G.t * (2 + hash(i + 5) * 3) + i * 2.1)), r = (1 + hash(i + 2) * 2) * S * a;
    ctx.globalAlpha = a; ctx.fillRect(gx - r * 2.2, yy - r * 0.35, r * 4.4, r * 0.7); ctx.fillRect(gx - r * 0.35, yy - r * 2.2, r * 0.7, r * 4.4);
  }
  ctx.globalAlpha = 1;
}
function drawSnow(t, dt) {
  ctx.fillStyle = '#fff';
  for (const f of flakes) {
    f.y += (26 + 70 * f.z) * dt * S; f.x -= (G.speed * 0.5 * f.z + 14) * dt; f.p += dt * 2;
    if (f.y > H) { f.y = -4; f.x = Math.random() * W * 1.3; }
    if (f.x < -4) f.x += W + 8;
    ctx.globalAlpha = 0.35 + f.z * 0.6;
    circ(ctx, f.x + Math.sin(f.p) * 5, f.y, (0.8 + f.z * 2) * S);
  }
  ctx.globalAlpha = 1;
}

/* ---------- houses: every one is built a little differently ---------- */
const ROOFS = {
  gable: [[-1, 0], [0, 1], [1, 0]],
  hip: [[-1, 0], [-0.42, 1], [0.42, 1], [1, 0]],
  barn: [[-1, 0], [-0.68, 0.62], [0, 1], [0.68, 0.62], [1, 0]],
};
function geo(h) {
  const w = L.houseW * h.ws, bh = L.bodyH * h.bhs, rh = L.roofH * h.rhs;
  return { w, bh, rh, top: L.groundY - bh, half: w / 2 + 10 * S };
}
function roofY(h, x) {                                // y of the roof surface at screen x, or null off the house
  const g = geo(h), u = (x - h.x) / g.half; if (u < -1 || u > 1) return null;
  const P = ROOFS[h.roofT];
  for (let i = 1; i < P.length; i++) if (u <= P[i][0]) { const a = P[i - 1], b = P[i]; return g.top - g.rh * lerp(a[1], b[1], (u - a[0]) / (b[0] - a[0])); }
  return g.top;
}
const aimX = h => h.x + h.chimOff;
const aimY = h => h.kind === 'snowman' ? L.groundY - 84 * S : L.groundY - L.bodyH * h.bhs - L.roofH * h.rhs - h.chimUp * S;
const tolFor = () => (G.level <= 1 ? 38 : G.level <= 3 ? 32 : 28) * S;   // how forgiving the chimney is
function leadFor(h) {                                 // how far ahead of the sleigh the chimney must be when you let go
  const d = Math.max(10, aimY(h) - L.dropY), v0 = 80 * S, g = 1500 * S;
  return G.speed * (-v0 + Math.sqrt(v0 * v0 + 2 * g * d)) / g;
}
function winShape(wx, wy, ww, wh, style) {
  ctx.beginPath();
  if (style === 1) ctx.arc(wx, wy + wh / 2, Math.min(ww, wh) * 0.6, 0, TAU);
  else if (style === 2) { ctx.moveTo(wx - ww / 2, wy + wh); ctx.lineTo(wx - ww / 2, wy + ww / 2); ctx.arc(wx, wy + ww / 2, ww / 2, Math.PI, 0); ctx.lineTo(wx + ww / 2, wy + wh); ctx.closePath(); }
  else ctx.rect(wx - ww / 2, wy, ww, wh);
}
function drawHouse(h, t) {
  const { w, bh, rh, top, half } = geo(h), x = h.x, gy = L.groundY;
  const cx = aimX(h), cw = 30 * S, ct = aimY(h);
  const done = h.state === 'right' || h.state === 'demo', sad = h.state === 'wrong' || h.state === 'missed';
  // chimney (brick or stone, tall or stubby)
  ctx.fillStyle = h.chimT ? '#8891a6' : '#96483a'; ctx.fillRect(cx - cw / 2, ct, cw, top - ct);
  ctx.fillStyle = h.chimT ? '#5b6377' : '#62291e';
  for (let y = ct + 11 * S, k = 0; y < top - rh * 0.15; y += 7 * S, k++) { ctx.fillRect(cx - cw / 2, y, cw, 1.4 * S); ctx.fillRect(cx - cw / 4 + (k % 2) * cw / 2, y - 7 * S, 1.4 * S, 7 * S); }
  ctx.fillStyle = 'rgba(0,0,20,.25)'; ctx.fillRect(cx + cw * 0.2, ct, cw * 0.3, top - ct);
  ctx.fillStyle = h.chimT ? '#3d4456' : '#4a1f16'; ctx.fillRect(cx - cw / 2 - 4 * S, ct, cw + 8 * S, 7 * S);
  ctx.fillStyle = '#0d0505'; ctx.fillRect(cx - cw / 2 + 3 * S, ct, cw - 6 * S, 3.5 * S);
  ctx.fillStyle = '#f4f8ff'; ell(cx - cw * 0.48, ct, 6 * S, 4 * S); ell(cx + cw * 0.48, ct, 6 * S, 4 * S);
  // body
  ctx.fillStyle = h.col; ctx.fillRect(x - w / 2, top, w, bh);
  ctx.fillStyle = 'rgba(0,0,30,.14)';
  if (h.wall === 1) for (let y = top + 7 * S; y < gy; y += 8 * S) ctx.fillRect(x - w / 2, y, w, 1.5 * S);
  else if (h.wall === 2) for (let y = top + 9 * S, k = 0; y < gy; y += 9 * S, k++) { ctx.fillRect(x - w / 2, y, w, 1.5 * S); for (let bx = x - w / 2 + (k % 2 ? 9 : 18) * S; bx < x + w / 2; bx += 18 * S) ctx.fillRect(bx, y - 9 * S, 1.5 * S, 9 * S); }
  else if (h.wall === 3) for (let bx = x - w / 2 + 10 * S; bx < x + w / 2; bx += 11 * S) ctx.fillRect(bx, top, 1.5 * S, bh);
  const sg = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  sg.addColorStop(0, 'rgba(255,255,255,.12)'); sg.addColorStop(1, 'rgba(0,0,30,.34)');
  ctx.fillStyle = sg; ctx.fillRect(x - w / 2, top, w, bh);
  if (sad) { ctx.fillStyle = 'rgba(10,14,50,.45)'; ctx.fillRect(x - w / 2, top, w, bh); }
  // roof + snow
  const P = ROOFS[h.roofT];
  ctx.fillStyle = h.roof; ctx.beginPath(); P.forEach(([u, v], i) => { const px = x + u * half, py = top + 2 - v * rh; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.closePath(); ctx.fill();
  if (h.attic && h.roofT !== 'hip') {
    const ar = rh * 0.17, ay = top - rh * 0.36;
    if (!sad) glow(x, ay, ar * 2.4, '255,214,110', 0.3);
    ctx.fillStyle = sad ? '#1b2444' : '#ffd36e'; circ(ctx, x, ay, ar);
    ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1.6 * S; ctx.beginPath(); ctx.arc(x, ay, ar, 0, TAU); ctx.moveTo(x - ar, ay); ctx.lineTo(x + ar, ay); ctx.moveTo(x, ay - ar); ctx.lineTo(x, ay + ar); ctx.stroke();
  }
  ctx.strokeStyle = '#f4f8ff'; ctx.lineWidth = 9 * S; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath(); P.forEach(([u, v], i) => { const px = x + u * half, py = top - v * rh; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.stroke();
  if (h.deco === 'star' && h.roofT !== 'hip') {         // a glowing star on the peak
    const sy0 = top - rh - 12 * S; glow(x, sy0, 22 * S, '255,230,120', 0.6 + 0.3 * Math.sin(t * 5 + h.seed));
    ctx.fillStyle = '#ffe066'; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const r = (i % 2 ? 4 : 9.5) * S, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(x + Math.cos(a) * r, sy0 + Math.sin(a) * r); }
    ctx.closePath(); ctx.fill();
  }
  // string lights along the eaves
  const cols = h.mono ? [h.mono] : ['#ff4d5e', '#ffd166', '#4dd599', '#5bc0ff'];
  for (let i = 1; i < 14; i++) {
    const lx = lerp(x - half + 5 * S, x + half - 5 * S, i / 14), ly = roofY(h, lx) + 8.5 * S + Math.sin(i * 2.4) * 1.5;
    const on = sad ? 0.15 : 0.5 + 0.5 * Math.sin(t * (done ? 14 : 4) + i * 1.9 + h.seed);
    ctx.globalAlpha = 0.25 + 0.75 * on; ctx.fillStyle = cols[(i + h.ci) % cols.length]; circ(ctx, lx, ly, 2.8 * S);
  }
  ctx.globalAlpha = 1;
  // windows + door
  const wy = top + bh * 0.5, wh = bh * 0.3, ww = w * 0.15;
  const flick = done ? 0.75 + 0.25 * Math.sin(t * 18 + h.seed) : 0.8;
  for (const sx of [-1, 1]) {
    const wx = x + sx * w * 0.3;
    if (!sad) glow(wx, wy + wh / 2, ww * (done ? 2.6 : 1.7), '255,214,110', done ? 0.5 * flick : 0.25);
    ctx.fillStyle = sad ? '#1b2444' : done ? `rgba(255,${228 + 20 * flick | 0},150,1)` : '#ffd36e';
    winShape(wx, wy, ww, wh, h.win); ctx.fill();
    ctx.strokeStyle = h.roof; ctx.lineWidth = 2 * S; ctx.stroke();
    line(wx, wy + (h.win === 1 ? wh / 2 - Math.min(ww, wh) * 0.6 : 0), wx, wy + (h.win === 1 ? wh / 2 + Math.min(ww, wh) * 0.6 : wh)); line(wx - ww / 2, wy + wh / 2, wx + ww / 2, wy + wh / 2);
    if (h.win !== 1) { ctx.fillStyle = '#f4f8ff'; ctx.fillRect(wx - ww / 2 - 2 * S, wy + wh - 1, ww + 4 * S, 3 * S); }
    if (h.shutters && h.win === 0) { ctx.fillStyle = h.roof; ctx.fillRect(wx - ww / 2 - 6 * S, wy, 5 * S, wh); ctx.fillRect(wx + ww / 2 + 1 * S, wy, 5 * S, wh); }
  }
  const dw = w * 0.15, dh = bh * 0.44;
  ctx.fillStyle = h.door; ctx.beginPath();
  if (h.win === 2) { ctx.moveTo(x - dw / 2, gy); ctx.lineTo(x - dw / 2, gy - dh + dw / 2); ctx.arc(x, gy - dh + dw / 2, dw / 2, Math.PI, 0); ctx.lineTo(x + dw / 2, gy); } else ctx.rect(x - dw / 2, gy - dh, dw, dh);
  ctx.fill();
  ctx.fillStyle = '#ffd166'; circ(ctx, x + dw * 0.28, gy - dh * 0.42, 1.6 * S);
  ctx.strokeStyle = '#2f8f4e'; ctx.lineWidth = 3 * S; ctx.beginPath(); ctx.arc(x, gy - dh * 0.7, dw * 0.24, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#ff4d5e'; circ(ctx, x, gy - dh * 0.7 + dw * 0.24, 1.8 * S);
  // yard decorations
  if (h.deco === 'tree') {
    const tx = x + h.side * (w / 2 - 4 * S), th = bh * 0.62;
    ctx.fillStyle = '#1f6b3c';
    for (let k = 0; k < 3; k++) { const tw = th * (0.4 - k * 0.09), y0 = gy - 3 * S - th * k * 0.28; ctx.beginPath(); ctx.moveTo(tx - tw, y0); ctx.lineTo(tx, y0 - th * 0.46); ctx.lineTo(tx + tw, y0); ctx.closePath(); ctx.fill(); }
    for (let k = 0; k < 6; k++) { ctx.fillStyle = ['#ff4d5e', '#ffd166', '#5bc0ff'][k % 3]; ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 3 + k * 1.7)); circ(ctx, tx + (hash(k + h.seed) - 0.5) * th * 0.42, gy - th * (0.12 + k * 0.13), 2.2 * S); }
    ctx.globalAlpha = 1; ctx.fillStyle = '#ffe066'; circ(ctx, tx, gy - th * 1.02, 3 * S);
  } else if (h.deco === 'canes') {
    for (const sx of [-1, 1]) {
      const kx = x + sx * dw * 1.05; ctx.lineWidth = 3.4 * S; ctx.lineCap = 'round'; ctx.strokeStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(kx, gy - 2 * S); ctx.lineTo(kx, gy - dh * 0.6); ctx.arc(kx + sx * 4 * S, gy - dh * 0.6, 4 * S, sx > 0 ? Math.PI : 0, sx > 0 ? 0 : Math.PI, sx < 0); ctx.stroke();
      ctx.strokeStyle = '#e0283f'; ctx.setLineDash([4 * S, 5 * S]); ctx.stroke(); ctx.setLineDash([]);
    }
  } else if (h.deco === 'gifts') {
    drawPresent(ctx, x + h.side * w * 0.36, gy - 9 * S, S * 0.9, 0, '#3aa0e0'); drawPresent(ctx, x + h.side * w * 0.36 + 15 * S, gy - 7 * S, S * 0.7, 0.1, '#8e6bbf');
  }
  // name sign — the important bit
  const pop = h.state === 'open' && G.target === h ? 1 + 0.05 * Math.sin(t * 12) : 1;
  const sw = w * 0.84 * pop, sh = Math.min(bh * 0.36, 34 * S) * pop, sy = top + bh * 0.08;
  ctx.fillStyle = 'rgba(0,0,20,.3)'; rr(x - sw / 2 + 2, sy + 3, sw, sh, 6 * S); ctx.fill();
  ctx.fillStyle = done ? '#c9f5cf' : sad ? '#ffc9c9' : '#fdf1cd'; rr(x - sw / 2, sy, sw, sh, 6 * S); ctx.fill();
  ctx.strokeStyle = done ? '#1f8a44' : sad ? '#c0242f' : '#6b4423'; ctx.lineWidth = 2.5 * S; ctx.stroke();
  let fs = sh * 0.74; ctx.font = `900 ${fs}px ${FONT}`;
  const tw = ctx.measureText(h.name).width; if (tw > sw * 0.86) { fs *= sw * 0.86 / tw; ctx.font = `900 ${fs}px ${FONT}`; }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#2a1608';
  ctx.fillText(h.name, x, sy + sh / 2 + fs * 0.05);
  if (h.state === 'right' || sad) {                   // verdict stamp
    const k = Math.min(1, h.anim * 6), bx = x + sw / 2 - 2 * S, byy = sy + 2 * S, r = 11 * S * (2 - k);
    ctx.fillStyle = sad ? '#d81f3c' : '#1fa650'; circ(ctx, bx, byy, r);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3 * S; ctx.lineCap = 'round'; ctx.beginPath();
    if (sad) { ctx.moveTo(bx - r * 0.4, byy - r * 0.4); ctx.lineTo(bx + r * 0.4, byy + r * 0.4); ctx.moveTo(bx + r * 0.4, byy - r * 0.4); ctx.lineTo(bx - r * 0.4, byy + r * 0.4); }
    else { ctx.moveTo(bx - r * 0.45, byy); ctx.lineTo(bx - r * 0.1, byy + r * 0.38); ctx.lineTo(bx + r * 0.5, byy - r * 0.35); }
    ctx.stroke();
  }
  if (G.mode === 'play' && G.target === h) drawTarget(h, t);
}
/* No auto-aim: cargo falls straight down. The ghost ring shows where the chimney must be when you let go. */
function drawTarget(h, t) {
  const cx = aimX(h), ct = aimY(h), gx = L.sleighX + leadFor(h), p = 0.5 + 0.5 * Math.sin(t * 10);
  const inZone = Math.abs(cx - gx) <= tolFor(), col = inZone ? '140,255,170' : '255,226,130', fade = G.level <= 2 ? 1 : 0.6;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (inZone) glow(cx, ct, 44 * S, col, 0.45 + 0.3 * p);
  ctx.strokeStyle = `rgba(${col},${(inZone ? 0.95 : 0.5) * fade})`; ctx.lineWidth = (inZone ? 4.5 : 2.5) * S;
  ctx.beginPath(); ctx.ellipse(gx, ct, tolFor() * 0.8, 8 * S, 0, 0, TAU); ctx.stroke();
  ctx.strokeStyle = `rgba(${col},${0.3 * fade})`; ctx.setLineDash([3 * S, 9 * S]); ctx.lineDashOffset = -t * 50; ctx.lineWidth = 2 * S;
  line(L.sleighX, L.dropY, L.sleighX, L.groundY - 8 * S);
  ctx.restore();
  if (inZone && G.hints > 0) { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; outlined('DROP!', gx, ct - 24 * S, (19 + 3 * p) * S, '#8dffb0', '#0a1030', 5); }
}
/* the villain: an evil snowman. He hurls a freezing snowball at the sleigh, and buries your list if you let him pass. */
function drawSnowman(h, t) {
  const gy = L.groundY;
  if (h.state === 'right') {                       // smashed: slush, a broken hat, two dying embers
    ctx.fillStyle = '#e6eeff'; ell(h.x, gy - 5 * S, 40 * S, 10 * S); ctx.fillStyle = '#cfdcf7'; ell(h.x - 12 * S, gy - 10 * S, 14 * S, 8 * S); ell(h.x + 16 * S, gy - 8 * S, 11 * S, 6 * S);
    ctx.save(); ctx.translate(h.x + 10 * S, gy - 16 * S); ctx.rotate(0.6);
    ctx.fillStyle = '#15161c'; ctx.fillRect(-12 * S, -18 * S, 24 * S, 19 * S); ctx.fillRect(-18 * S, 0, 36 * S, 4 * S); ctx.fillStyle = '#9b3bff'; ctx.fillRect(-12 * S, -6 * S, 24 * S, 4 * S); ctx.restore();
    const e = Math.max(0, 1 - h.anim * 0.8); ctx.fillStyle = `rgba(255,40,50,${e})`; circ(ctx, h.x - 14 * S, gy - 10 * S, 3 * S); circ(ctx, h.x - 4 * S, gy - 13 * S, 3 * S);
    return;
  }
  const laugh = h.state === 'wrong' || h.state === 'missed', wind = h.threw ? 0 : (h.wind || 0);
  const b = Math.sin(t * (laugh ? 20 : 5) + h.seed) * (laugh ? 2.5 : 1.2), wv = Math.sin(t * 7 + h.seed) * 3;
  const pulse = 0.5 + 0.5 * Math.sin(t * 6 + h.seed);
  ctx.save(); ctx.translate(h.x, gy + 3 * S); ctx.scale(S * 1.62, S * 1.62); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(0, -42, 78, '160,50,255', 0.42 + 0.2 * pulse); ctx.restore();
  ctx.fillStyle = 'rgba(30,0,70,.45)'; ell(0, -1, 27, 5);
  ctx.translate(0, b);
  // jagged ice growing out of his back
  ctx.fillStyle = '#7fc4ff';
  for (const [x1, y1, x2, y2, x3, y3] of [[10, -26, 30, -40, 16, -14], [12, -10, 34, -12, 14, -2], [8, -44, 24, -60, 14, -36], [-12, -8, -30, -4, -12, 0]]) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(10, -26); ctx.lineTo(30, -40); ctx.lineTo(13, -22); ctx.closePath(); ctx.fill();
  // clawed stick arms — the left one winds up and throws
  const claw = (ax, ay, hx, hy) => { ctx.strokeStyle = '#1d120a'; ctx.lineWidth = 4.4; line(ax, ay, hx, hy); ctx.strokeStyle = '#4a2f1a'; ctx.lineWidth = 2.8; line(ax, ay, hx, hy);
    const an = Math.atan2(hy - ay, hx - ax); ctx.lineWidth = 1.8; for (const d of [-0.6, 0, 0.6]) line(hx, hy, hx + Math.cos(an + d) * 7, hy + Math.sin(an + d) * 7); };
  claw(11, -38, 29, -50 - wv);
  const hxL = -30 + wind * 10, hyL = -50 + wv - wind * 16; claw(-11, -38, hxL, hyL);
  if (!h.threw && !laugh) {                           // the snowball charging up in his claw
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(hxL - 3, hyL - 6, 12 + wind * 14, '140,210,255', 0.4 + wind * 0.6); ctx.restore();
    ctx.fillStyle = '#fff'; circ(ctx, hxL - 3, hyL - 6, 6 + wind * 2.5); ctx.fillStyle = 'rgba(110,160,240,.5)'; circ(ctx, hxL - 1, hyL - 4, 3.6);
  }
  // body: three snowballs with cold purple shading
  for (const [cy, r] of [[-15, 19], [-40, 14.5], [-60, 11.5]]) {
    const g = ctx.createRadialGradient(-r * 0.35, cy - r * 0.4, r * 0.1, 0, cy, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#dfe8ff'); g.addColorStop(1, '#8f8ad8');
    ctx.fillStyle = g; circ(ctx, 0, cy, r); ctx.strokeStyle = '#3d3578'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, cy, r, 0, TAU); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(70,60,150,.65)'; ctx.lineWidth = 1;         // cracks
  ctx.beginPath(); ctx.moveTo(-8, -24); ctx.lineTo(-3, -18); ctx.lineTo(-7, -11); ctx.lineTo(-2, -5); ctx.moveTo(7, -46); ctx.lineTo(4, -41); ctx.lineTo(8, -36); ctx.stroke();
  ctx.fillStyle = '#16121f'; circ(ctx, 0, -44, 2); circ(ctx, 0, -36.5, 2); circ(ctx, 0, -21, 2.2);
  // tattered scarf
  ctx.fillStyle = '#7a1fd6'; ctx.beginPath(); ctx.moveTo(-11, -53); ctx.quadraticCurveTo(0, -48, 11, -53); ctx.lineTo(11, -49); ctx.quadraticCurveTo(0, -44, -11, -49); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(7, -50); ctx.lineTo(17 + wv, -42); ctx.lineTo(13 + wv, -40); ctx.lineTo(18 + wv, -34); ctx.lineTo(9, -41); ctx.closePath(); ctx.fill();
  // face: burning eyes, heavy brows, a mouth full of icicle teeth
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(-4.5, -63, 9, '255,30,40', 0.6 + 0.4 * pulse); glow(4.5, -63, 9, '255,30,40', 0.6 + 0.4 * pulse); ctx.restore();
  ctx.fillStyle = '#ff1f33';
  ctx.beginPath(); ctx.moveTo(-8, -65.5); ctx.lineTo(-1.5, -62.5); ctx.lineTo(-6, -60.5); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(8, -65.5); ctx.lineTo(1.5, -62.5); ctx.lineTo(6, -60.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe066'; circ(ctx, -4.8, -62.8, 1); circ(ctx, 4.8, -62.8, 1);
  ctx.strokeStyle = '#16121f'; ctx.lineWidth = 2.6; line(-10, -68.5, -1.5, -64.5); line(10, -68.5, 1.5, -64.5);
  const open = laugh ? 4.5 + Math.abs(Math.sin(t * 20)) * 2.5 : 2.6 + wind * 2.5;
  ctx.fillStyle = '#16121f'; ctx.beginPath(); ctx.moveTo(-7.5, -56.5); ctx.quadraticCurveTo(0, -54.5, 7.5, -56.5); ctx.quadraticCurveTo(0, -56.5 + open * 2.2, -7.5, -56.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 5; i++) { const tx = -6 + i * 3; ctx.beginPath(); ctx.moveTo(tx - 1.3, -56.2); ctx.lineTo(tx + 1.3, -56.2); ctx.lineTo(tx, -56.2 + Math.min(open, 3.2)); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.moveTo(-1.5, -61); ctx.lineTo(-13, -57); ctx.lineTo(-1.5, -57.5); ctx.closePath(); ctx.fill();
  // crooked top hat
  ctx.save(); ctx.translate(0, -70); ctx.rotate(-0.16);
  ctx.fillStyle = '#16121f'; ctx.fillRect(-9.5, -17, 19, 17); ctx.fillRect(-14.5, -1.5, 29, 3.6);
  ctx.fillStyle = '#9b3bff'; ctx.fillRect(-9.5, -6.5, 19, 3.6); ctx.fillStyle = `rgba(220,170,255,${0.4 + 0.6 * pulse})`; ctx.fillRect(-2, -6.5, 4, 3.6);
  ctx.fillStyle = '#16121f'; ctx.beginPath(); ctx.moveTo(-9.5, -17); ctx.lineTo(-6, -20.5); ctx.lineTo(-2, -17); ctx.lineTo(3, -21); ctx.lineTo(9.5, -17); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
  if (G.mode === 'play' && G.target === h) drawTarget(h, t);
}

/* ---------- Santa's rig ---------- */
function leg(x, y, a) {
  const kx = x + Math.sin(a) * 7, ky = y + Math.cos(a) * 7;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(kx, ky); ctx.lineTo(kx + Math.sin(a * 0.4 - 0.5) * 6, ky + 6); ctx.stroke();
}
function drawDeer(x, y, s, ph, lead) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const a = Math.sin(ph) * 0.8, b = Math.sin(ph + 1.5) * 0.8;
  ctx.strokeStyle = '#5b3a1e'; ctx.lineWidth = 3;
  leg(-9, 4, a); leg(-6, 4, b); leg(8, 4, -a); leg(11, 4, -b);
  ctx.fillStyle = '#2b1a10'; for (const hx of [[-9, a], [-6, b], [8, -a], [11, -b]]) { const kx = hx[0] + Math.sin(hx[1]) * 7, ky = 4 + Math.cos(hx[1]) * 7; circ(ctx, kx + Math.sin(hx[1] * 0.4 - 0.5) * 6, ky + 6.5, 1.9); }
  ctx.strokeStyle = '#3b2412'; ctx.lineWidth = 1.2;
  const dg = ctx.createLinearGradient(0, -8, 0, 8); dg.addColorStop(0, '#c98a4b'); dg.addColorStop(1, '#8a5628');
  ctx.fillStyle = dg; ell(0, 0, 14, 7.5); ctx.stroke();
  ctx.fillStyle = '#fff4e0'; ell(-14, -3, 3.2, 3.2); ell(1, 4.2, 8, 2.8);
  ctx.fillStyle = 'rgba(255,255,255,.28)'; ell(-2, -4, 8, 2.2);
  ctx.strokeStyle = '#3b2412'; ctx.lineWidth = 8.5; line(10, -3, 16, -13);
  ctx.strokeStyle = '#b87a40'; ctx.lineWidth = 6.5; line(10, -3, 16, -13);
  ctx.strokeStyle = '#3b2412'; ctx.lineWidth = 1.2;
  ctx.fillStyle = '#b87a40'; ell(13.5, -19, 2.2, 3.6, -0.6); ell(19.5, -15, 6.4, 4.4, 0.15); ctx.stroke();
  ctx.fillStyle = '#f0d9b5'; ell(23, -13.6, 3, 2.4, 0.15);
  ctx.fillStyle = '#2b1a10'; circ(ctx, 25.4, -14.4, 1.8);
  ctx.fillStyle = '#fff'; circ(ctx, 19.6, -16.6, 1.7); ctx.fillStyle = '#16100a'; circ(ctx, 20, -16.5, 1);
  ctx.strokeStyle = '#f0dcae'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(16, -19); ctx.lineTo(13, -29); ctx.moveTo(14.5, -24); ctx.lineTo(10, -26); ctx.moveTo(13.6, -27); ctx.lineTo(17, -30);
  ctx.moveTo(18, -19); ctx.lineTo(19, -28); ctx.moveTo(18.6, -24); ctx.lineTo(22.5, -26.5); ctx.stroke();
  ctx.strokeStyle = '#ff3b4e'; ctx.lineWidth = 3; line(7, -7, 6, 7); line(-7, -6.5, -8, 6);
  ctx.fillStyle = '#ffd166'; circ(ctx, 6.4, 7.5, 2.5); circ(ctx, -8, 6.5, 2); ctx.fillStyle = '#fff'; circ(ctx, 5.8, 6.8, 0.9);
  if (lead) { ctx.globalCompositeOperation = 'lighter'; glow(6.4, 7.5, 12, '255,220,110', 0.7 + 0.3 * Math.sin(ph * 2)); }
  ctx.restore();
}
function drawSleigh(t) {
  const bob = Math.sin(t * 2.2) * 4 * S, x = L.sleighX, y = L.sleighY + bob + G.kick * 5 * S;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(x + 70 * S, y, 170 * S, '255,225,150', 0.16); ctx.restore();
  // reins
  ctx.strokeStyle = 'rgba(255,209,102,.9)'; ctx.lineWidth = 2 * S;
  ctx.beginPath(); ctx.moveTo(x + 14 * S, y - 16 * S);
  for (let i = 0; i < 3; i++) ctx.lineTo(x + (92 + i * 46) * S, L.sleighY + Math.sin(t * 2.2 + 0.7 + i * 0.6) * 4 * S - (8 + i * 3) * S);
  ctx.stroke();
  for (let i = 2; i >= 0; i--) drawDeer(x + (86 + i * 46) * S, L.sleighY + Math.sin(t * 2.2 + 0.7 + i * 0.6) * 4 * S - (2 + i * 3) * S, S * 1.24, t * 11 + i * 1.3, i === 2);
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2.2 + 1) * 0.04 - G.kick * 0.08); ctx.scale(S * 1.42, S * 1.42);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // runners
  ctx.strokeStyle = '#7a4a00'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-36, 21); ctx.lineTo(22, 21); ctx.quadraticCurveTo(38, 21, 38, 7); ctx.stroke();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-36, 21); ctx.lineTo(22, 21); ctx.quadraticCurveTo(38, 21, 38, 7); ctx.stroke();
  ctx.lineWidth = 2; line(-22, 13, -22, 21); line(12, 13, 12, 21);
  // sack with goodies
  drawPresent(ctx, -16, -24, 0.7, -0.3, '#3aa0e0'); drawPresent(ctx, -28, -20, 0.62, 0.4, '#e0a030');
  ctx.fillStyle = '#4f9a48'; ctx.beginPath(); ctx.ellipse(-22, -9, 14, 13, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(-25, -6, 9, 9, 0, 0, TAU); ctx.fill();
  // Santa
  ctx.strokeStyle = '#5a0a18'; ctx.lineWidth = 1.2;
  ctx.fillStyle = '#f03048'; ell(2, -10, 10.5, 11); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(0.5, -20, 3.4, 13);
  ctx.fillStyle = '#1c1c22'; ctx.fillRect(-8, -7, 20, 3.5); ctx.fillStyle = '#ffd166'; ctx.fillRect(3, -8, 5, 5.5);
  ctx.fillStyle = '#f7cfa6'; circ(ctx, 5, -24, 6.2);
  ctx.fillStyle = '#fff'; ell(7, -19.5, 6.5, 5.5); ell(5, -27.5, 6.6, 2.2, -0.15);
  ctx.fillStyle = '#e88'; circ(ctx, 10, -23.5, 1.5); ctx.fillStyle = '#222'; circ(ctx, 7.5, -25.3, 0.9);
  const hs = Math.sin(t * 5) * 2;
  ctx.fillStyle = '#e0283f'; ctx.beginPath(); ctx.moveTo(-1, -28.5); ctx.quadraticCurveTo(2, -39, 10, -29.5); ctx.quadraticCurveTo(0, -36, -9 + hs * 0.4, -32 + hs); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; circ(ctx, -9.5 + hs * 0.4, -31.5 + hs, 2.8);
  // sleigh body
  const bg = ctx.createLinearGradient(0, -14, 0, 14); bg.addColorStop(0, '#ff5468'); bg.addColorStop(1, '#a50f27');
  ctx.fillStyle = bg; ctx.beginPath();
  ctx.moveTo(-38, -9); ctx.lineTo(-38, 6); ctx.quadraticCurveTo(-38, 14, -29, 14); ctx.lineTo(18, 14);
  ctx.quadraticCurveTo(36, 14, 36, -4); ctx.quadraticCurveTo(36, -15, 27, -15); ctx.quadraticCurveTo(24, -2, 11, -2);
  ctx.lineTo(-26, -2); ctx.quadraticCurveTo(-31, -9, -38, -9); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5a0a18'; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ell(-8, 2.5, 22, 2.2, 0.03);
  ctx.fillStyle = '#ffd166'; for (const sxx of [-24, -8, 8]) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 1.3 : 3, an = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(sxx + Math.cos(an) * r, 9.5 + Math.sin(an) * r); } ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(-30, 6); ctx.quadraticCurveTo(-6, 11, 20, 5); ctx.globalAlpha = 0; ctx.stroke(); ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffd166'; circ(ctx, 28, -8, 2.5);
  ctx.restore();
  // combo aura
  if (G.mode === 'play' && G.mult > 1) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    outlined(`x${G.mult}`, x - 62 * S, y - 40 * S, (20 + Math.sin(t * 9) * 2) * S, ['#fff', '#ffd166', '#ff9f43', '#ff6b6b', '#ff3bd4'][G.mult - 1]);
  }
}

/* ---------- particles & floaty words ---------- */
function burst(x, y, n, kind, o) {
  o = o || {};
  for (let i = 0; i < n && G.parts.length < 420; i++) {
    const a = o.up ? rand(-Math.PI * 0.95, -Math.PI * 0.05) : rand(0, TAU), sp = rand(o.s0 || 40, o.s1 || 260) * S;
    G.parts.push({ kind, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: rand(0.5, o.life || 1.2),
      size: rand(2, 5.5) * S, rot: rand(0, TAU), vr: rand(-10, 10),
      col: o.col ? pick(o.col) : kind === 'confetti' ? pick(['#ff4d5e', '#ffd166', '#4dd599', '#5bc0ff', '#fff', '#ff8bd0']) : kind === 'soot' ? pick(['#1b1c22', '#34363f', '#4b4e5a']) : pick(['#fff7c2', '#ffd166', '#fff']) });
  }
}
function floater(text, x, y, col, size, life) {
  G.floats.push({ text, x: clamp(x, 70 * S, W - 70 * S), y, col, size: (size || 20) * S, life: 0, max: life || 1.3 });
}
function drawParts(dt) {
  for (let i = G.parts.length - 1; i >= 0; i--) {
    const p = G.parts[i]; p.life += dt;
    if (p.life >= p.max) { G.parts.splice(i, 1); continue; }
    const k = 1 - p.life / p.max;
    p.x += p.vx * dt - (p.kind === 'trail' ? 0 : p.kind === 'smoke' ? G.speed * dt : G.speed * dt * 0.5); p.y += p.vy * dt; p.rot += p.vr * dt;
    if (p.kind === 'confetti') { p.vy += 420 * S * dt; p.vx *= 0.985; }
    else if (p.kind === 'soot' || p.kind === 'smoke') { p.vy -= 60 * S * dt; p.vx *= 0.94; p.vy *= 0.96; }
    else if (p.kind === 'spark') { p.vy += 200 * S * dt; }
    ctx.globalAlpha = Math.min(1, k * 1.6);
    if (p.kind === 'confetti') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size); ctx.restore(); }
    else if (p.kind === 'soot') { ctx.fillStyle = p.col; circ(ctx, p.x, p.y, p.size * (1.2 + (1 - k) * 3)); }
    else if (p.kind === 'smoke') { ctx.globalAlpha = k * 0.3; ctx.fillStyle = p.col; circ(ctx, p.x, p.y, p.size * (1.2 + (1 - k) * 3.5)); }
    else { ctx.fillStyle = p.col; const s = p.size * k * (p.kind === 'trail' ? 0.8 : 1); ctx.fillRect(p.x - s / 2, p.y - s * 1.6, s, s * 3.2); ctx.fillRect(p.x - s * 1.6, p.y - s / 2, s * 3.2, s); }
  }
  ctx.globalAlpha = 1;
}
function drawFloats(dt) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = G.floats.length - 1; i >= 0; i--) {
    const f = G.floats[i]; f.life += dt;
    if (f.life >= f.max) { G.floats.splice(i, 1); continue; }
    const k = f.life / f.max, pop = k < 0.12 ? 0.5 + k / 0.12 * 0.7 : k < 0.2 ? 1.2 - (k - 0.12) / 0.08 * 0.2 : 1;
    ctx.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1;
    outlined(f.text, f.x, f.y - k * 46 * S, f.size * pop, f.col);
  }
  ctx.globalAlpha = 1;
}

/* ---------- HUD ---------- */
function drawHUD(t) {
  const y0 = L.top;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left'; ctx.font = `800 ${10 * S}px ${FONT}`; ctx.fillStyle = '#9fb4e8'; ctx.fillText('SCORE', 12, y0 + 9 * S);
  const sp = 1 + G.scorePop * 0.35;
  outlined(String(G.score), 12, y0 + 24 * S, 19 * S * sp, G.scorePop > 0.05 ? '#ffd166' : '#fff', '#0a1030', 4);
  ctx.textAlign = 'right'; ctx.font = `800 ${10 * S}px ${FONT}`; ctx.fillStyle = '#9fb4e8'; ctx.fillText('TOP', W - 48, y0 + 9 * S);
  outlined(String(Math.max(best, G.score)), W - 48, y0 + 24 * S, 19 * S, '#ffd166', '#0a1030', 4);
  ctx.textAlign = 'center'; ctx.font = `800 ${10 * S}px ${FONT}`; ctx.fillStyle = '#9fb4e8'; ctx.fillText('LEVEL ' + G.level, W / 2, y0 + 9 * S);
  // spirit meter
  const bx = W * 0.27, bw = W * 0.46, bh = 13 * S, by = y0 + 17 * S, v = clamp(G.shownSpirit / 100, 0, 1), low = G.spirit <= 40;
  ctx.fillStyle = 'rgba(4,8,32,.75)'; rr(bx - 2, by - 2, bw + 4, bh + 4, bh / 2 + 2); ctx.fill();
  if (v > 0.01) {
    ctx.save(); rr(bx, by, Math.max(bh, bw * v), bh, bh / 2); ctx.clip();
    ctx.fillStyle = low ? (Math.sin(t * 14) > 0 ? '#ff3b4e' : '#b3122a') : '#e8334a'; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = low ? 'rgba(255,255,255,.55)' : '#fff';
    for (let sx = bx - bh - ((t * 16) % (14 * S)); sx < bx + bw; sx += 14 * S) { ctx.beginPath(); ctx.moveTo(sx, by + bh); ctx.lineTo(sx + bh, by); ctx.lineTo(sx + bh + 6 * S, by); ctx.lineTo(sx + 6 * S, by + bh); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(bx, by, bw, bh * 0.35);
    ctx.restore();
  }
  ctx.strokeStyle = low ? '#ff8a96' : '#fff'; ctx.lineWidth = 1.5; rr(bx - 2, by - 2, bw + 4, bh + 4, bh / 2 + 2); ctx.stroke();
  ctx.font = `800 ${9 * S}px ${FONT}`; ctx.fillStyle = low ? '#ff8a96' : '#cfe0ff'; ctx.fillText('CHRISTMAS SPIRIT', W / 2, by + bh + 9 * S);
}
function drawList(t) {
  const pop = G.listPop, x = 10, w = W - 20, y = L.scrollY + (pop > 0 ? Math.sin(pop * 30) * pop * 6 : 0), h = L.scrollH;
  const rw = 12 * S;
  ctx.fillStyle = 'rgba(0,0,20,.35)'; rr(x + 3, y + 5, w, h, 8); ctx.fill();
  const pg = ctx.createLinearGradient(0, y, 0, y + h); pg.addColorStop(0, '#fff6dc'); pg.addColorStop(1, '#ecd6a4');
  ctx.fillStyle = pg; rr(x + rw * 0.5, y, w - rw, h, 5); ctx.fill();
  if (pop > 0) { ctx.fillStyle = `rgba(255,240,150,${pop * 0.8})`; rr(x + rw * 0.5, y, w - rw, h, 5); ctx.fill(); }
  for (const rx of [x, x + w - rw]) {                 // rolled ends
    const rg = ctx.createLinearGradient(rx, 0, rx + rw, 0); rg.addColorStop(0, '#b98a4a'); rg.addColorStop(0.45, '#f6dfa8'); rg.addColorStop(1, '#a37438');
    ctx.fillStyle = rg; rr(rx, y - 4 * S, rw, h + 8 * S, rw / 2); ctx.fill();
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = fontsReady ? `400 ${14 * S}px "Lilita One",${FONT}` : `900 ${12 * S}px ${FONT}`; ctx.fillStyle = '#c0182e';
  ctx.fillText('✶  N A U G H T Y   L I S T  ✶', W / 2, y + 13 * S);
  ctx.strokeStyle = 'rgba(192,24,46,.45)'; ctx.lineWidth = 1.2; line(x + rw + 12, y + 23 * S, x + w - rw - 12, y + 23 * S);
  const n = G.list.length, rows = n > 3 ? 2 : 1, per = Math.ceil(n / rows);
  const ax = x + rw + 4, aw = w - rw * 2 - 8, ay = y + 25 * S, ah = h - 28 * S, rh = ah / rows;
  const maxLen = Math.max(...G.list.map(s => s.length), 3);
  const fs = Math.min(rh * 0.8, 30 * S, (aw / per) / (maxLen * 0.6));
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / per), inRow = r === rows - 1 ? n - per * (rows - 1) : per, c = i - r * per;
    const cxp = ax + aw * (c + 0.5) / inRow, cyp = ay + rh * (r + 0.5);
    const k = pop > 0 ? 1 + Math.max(0, Math.sin((pop * 2 - i * 0.12) * Math.PI)) * 0.25 : 1;
    ctx.font = `900 ${fs * k}px ${FONT}`;
    const tw = ctx.measureText(G.list[i]).width;
    if (coaching() && G.target.name === G.list[i]) {     // tutorial: this is the name on the house below
      ctx.fillStyle = `rgba(255,205,40,${0.6 + 0.3 * Math.sin(t * 10)})`; rr(cxp - tw / 2 - 7 * S, cyp - fs * 0.6, tw + 14 * S, fs * 1.2, 7 * S); ctx.fill();
      ctx.strokeStyle = '#c0182e'; ctx.lineWidth = 2.5 * S; ctx.stroke();
    }
    ctx.fillStyle = '#2a1608'; ctx.fillText(G.list[i], cxp, cyp);
    ctx.strokeStyle = '#c0182e'; ctx.lineWidth = 2 * S; ctx.beginPath();
    for (let u = 0; u <= 1.001; u += 0.1) { const px = cxp - tw / 2 + tw * u, py = cyp + fs * 0.52 + Math.sin(u * 14 + i) * 1.5 * S; u ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.stroke();
  }
  if (G.snowCover > 0) {                              // snowballed! the list is buried until it melts
    const a = Math.min(1, G.snowCover / 0.9), m = 1 - a;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#f2f7ff';
    rr(x + rw, y + 20 * S + m * h * 0.5, w - rw * 2, h - 22 * S - m * h * 0.5, 14 * S); ctx.fill();
    for (let i = 0; i < 9; i++) circ(ctx, x + rw + (w - rw * 2) * (i + 0.5) / 9, y + 22 * S + m * h * 0.5 + hash(i) * 6 * S, (15 + hash(i + 3) * 9) * S);
    ctx.fillStyle = 'rgba(150,180,240,.5)';
    for (let i = 0; i < 7; i++) circ(ctx, x + rw + (w - rw * 2) * hash(i + 20), y + h * (0.5 + hash(i + 30) * 0.35), (4 + hash(i + 40) * 6) * S);
    ctx.globalAlpha = a * (0.7 + 0.3 * Math.sin(t * 10));
    outlined('SNOWED IN!  ' + Math.ceil(G.snowCover), W / 2, y + h * 0.62, 17 * S, '#3a6fd8', '#fff', 5);
    ctx.restore();
  }
}
/* the first few houses of every game spell the rule out: is this name on the list or not? */
const coaching = () => G.mode === 'play' && G.hints > 0 && G.target && G.target.kind !== 'snowman';
function drawCoach(t) {
  if (!coaching() || G.snowCover > 0) return;
  const h = G.target, txt = h.naughty ? `${h.name} is ON the list  →  COAL` : `${h.name} is NOT on the list  →  PRESENT`;
  let fs = 15 * S; ctx.font = `700 ${fs}px ${FONT}`;
  const maxW = W - 30 - fs * 2.6; let tw = ctx.measureText(txt).width;
  if (tw > maxW) { fs *= maxW / tw; ctx.font = `700 ${fs}px ${FONT}`; tw = ctx.measureText(txt).width; }
  const ic = fs * 1.5, pw = tw + ic + fs * 1.9, ph = fs * 2.1, x = W / 2 - pw / 2, y = L.scrollY + L.scrollH + 9 * S;
  ctx.fillStyle = 'rgba(0,0,20,.4)'; rr(x + 2, y + 3, pw, ph, ph / 2); ctx.fill();
  ctx.fillStyle = h.naughty ? '#2b2f40' : '#12703a'; rr(x, y, pw, ph, ph / 2); ctx.fill();
  ctx.strokeStyle = h.naughty ? `rgba(255,209,102,${0.7 + 0.3 * Math.sin(t * 8)})` : `rgba(141,255,176,${0.7 + 0.3 * Math.sin(t * 8)})`; ctx.lineWidth = 2.5 * S; ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(txt, x + fs * 0.8, y + ph / 2 + fs * 0.05);
  const s = ic / 24, ix = x + pw - fs * 0.6 - ic / 2, iy = y + ph / 2;
  h.naughty ? drawCoal(ctx, ix, iy + s, s * 0.95, 0) : drawPresent(ctx, ix, iy + s * 2.4, s * 0.86, 0);
}
function drawBanner(dt) {
  const b = G.banner; if (!b) return;
  b.t += dt; if (b.t > b.max) { G.banner = null; return; }
  const k = b.t / b.max, sc = k < 0.15 ? 0.3 + (k / 0.15) * 0.85 : k < 0.22 ? 1.15 - (k - 0.15) / 0.07 * 0.15 : 1;
  ctx.globalAlpha = k > 0.8 ? (1 - k) / 0.2 : 1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const y = L.sleighY + (L.chimTop - L.sleighY) * 0.55;
  let size = 50 * S * sc; ctx.font = fontsReady ? `400 ${size}px "Lilita One",${FONT}` : `900 ${size}px ${FONT}`;
  const tw = ctx.measureText(b.big).width; if (tw > W * 0.92) size *= W * 0.92 / tw;
  ctx.save(); ctx.translate(W / 2, y); ctx.rotate(-0.05);
  outlined(b.big, 0, 0, size, b.col || '#ffd166', '#7a0f20', size * 0.2);
  if (b.small) outlined(b.small, 0, size * 0.85, Math.min(17 * S, W * 0.92 / (b.small.length * 0.56)), '#fff', '#0a1030', 5);
  ctx.restore(); ctx.globalAlpha = 1;
}

/* ---------- rules ---------- */
function makeList(lv) {
  G.used = new Set(G.houses.map(h => h.name));          // fresh town each level (minus houses still on screen)
  const n = Math.min(3 + Math.floor(lv / 2), 8);         // 3 names on level 1, growing to 8
  if (lv < 3) {
    const s = shuffle(EASY);
    G.list = s.slice(0, n); G.decoys = []; G.nice = s.slice(n); G.decoyChance = 0;
  } else {
    const fc = Math.max(1, Math.ceil(n / 2)), fams = shuffle(FAMS).slice(0, fc).map(shuffle);
    G.list = []; G.decoys = [];
    for (let i = 0; i < n; i++) G.list.push(fams[i % fc].pop());
    fams.forEach(f => G.decoys.push(...f));
    G.list = shuffle(G.list);
    G.nice = EASY.filter(e => !G.list.includes(e) && !G.decoys.includes(e));
    G.decoyChance = Math.min(0.55 + 0.08 * (lv - 3), 0.92);
  }
}
function spawnHouse(x) {
  if (G.mode === 'play' && G.level >= 2 && G.sinceSnow >= 4 && Math.random() < 0.34) {
    G.sinceSnow = 0; G.snowSeen++;
    G.houses.push({ kind: 'snowman', x, name: 'Snowman', naughty: true, state: 'open', anim: 0, chimOff: 0, seed: rand(0, 9) });
    AudioSys.evil(); setBanner('EVIL SNOWMAN!', 'Block his snowball, then COAL him!', '#d7a8ff', 2);
    G.flash = 0.7; G.flashCol = '150,40,255'; G.shake = 0.5;
    if (navigator.vibrate) navigator.vibrate([30, 40, 30, 40, 120]);
    return;
  }
  G.sinceSnow++;
  // one household per name: nobody appears twice in the same level
  const unused = pool => pool.filter(n => !G.used.has(n));
  const title = G.mode !== 'play', left = unused(G.list);
  // each name on the list gets exactly one house, spread evenly through the level
  let naughty = left.length > 0 && Math.random() < (title ? 0.4 : left.length / Math.max(left.length, G.toSpawn));
  let name;
  if (naughty) name = pick(left);
  else {
    const decoys = unused(G.decoys), nice = unused(G.nice);
    if (decoys.length && (Math.random() < G.decoyChance || !nice.length)) name = pick(decoys);
    else if (nice.length) name = pick(nice);
    else {                                              // ran out of neighbours: borrow from anyone not on the list
      const spare = unused(EASY.concat(...FAMS)).filter(n => !G.list.includes(n));
      if (!spare.length) G.used = new Set(G.houses.map(h => h.name).concat(title ? [] : G.list.filter(n => G.used.has(n))));
      name = spare.length ? pick(spare) : pick(G.nice.concat(G.decoys).filter(n => !G.used.has(n)).concat(G.nice).slice(0, 1).concat(G.nice.filter(n => !G.used.has(n))));
    }
  }
  if (title && !left.length && unused(G.nice).length < 3) G.used = new Set(G.houses.map(h => h.name));   // the title screen loops forever
  G.used.add(name);
  const c = HOUSE_COLS[G.colIdx++ % HOUSE_COLS.length];
  const style = pick(['gable', 'gable', 'hip', 'barn', 'steep', 'cottage']), side = Math.random() < 0.5 ? -1 : 1;
  const ws = style === 'steep' ? rand(0.8, 0.88) : style === 'cottage' ? rand(1, 1.08) : rand(0.88, 1.04);
  G.houses.push({ x, name, naughty, state: 'open', anim: 0, col: c[0], roof: c[1], seed: rand(0, 9), ci: (Math.random() * 4) | 0,
    roofT: style === 'hip' || style === 'barn' ? style : 'gable', ws,
    bhs: style === 'cottage' ? rand(0.82, 0.9) : style === 'steep' ? rand(1, 1.15) : rand(0.9, 1.12),
    rhs: style === 'steep' ? rand(1.25, 1.4) : style === 'hip' ? rand(0.7, 0.85) : style === 'cottage' ? rand(0.8, 0.95) : rand(0.92, 1.1),
    chimUp: rand(4, 30), chimT: Math.random() < 0.4 ? 1 : 0, wall: (Math.random() * 4) | 0, win: (Math.random() * 3) | 0,
    attic: Math.random() < 0.5, shutters: Math.random() < 0.5, side: -side,
    door: pick([c[1], '#7a2a2a', '#2c5236', '#3a3f6b', '#5a3a1e']), mono: Math.random() < 0.3 ? pick(['#fff7c2', '#5bc0ff', '#ff4d5e']) : null,
    deco: pick(['none', 'tree', 'canes', 'star', 'gifts', 'tree']),
    chimOff: side * L.houseW * ws * rand(0.2, 0.27) });
  if (G.mode === 'play') { G.toSpawn--; if (G.level >= 3 && !G.swapped && G.toSpawn <= G.levelCount / 2 && G.toSpawn >= 2) swapName(); }
}
function swapName() {                                 // the list changes mid-flight: one name off, one name on
  const onScreen = G.houses.filter(h => h.state === 'open' || h.state === 'pending').map(h => h.name);
  const outs = G.list.filter(n => !onScreen.includes(n)), pool = G.decoys.length ? G.decoys : G.nice;
  const ins = pool.filter(n => !onScreen.includes(n) && !G.used.has(n));
  if (!outs.length || !ins.length) return;
  const off = pick(outs), on = pick(ins);
  G.list[G.list.indexOf(off)] = on; pool.splice(pool.indexOf(on), 1); G.decoys.push(off);
  if (G.decoyChance < 0.5) G.decoyChance = 0.5;
  G.swapped = true; G.listPop = 1; G.snowCover = 0; G.spawnDelay = 0.9;
  setBanner('LIST UPDATE!', `${off} is OFF  ·  ${on} is ON`, '#ffb03b', 2.1);
  G.flash = 0.3; G.flashCol = '255,190,80'; AudioSys.fanfare();
}
function targetHouse() {                              // the next chimney you could still hit
  let bestH = null, bd = 1e9;
  for (const h of G.houses) {
    if (h.state !== 'open') continue;
    const d = aimX(h) - (L.sleighX + leadFor(h));
    if (d >= -tolFor() && d < bd && aimX(h) < W + 20 * S) { bd = d; bestH = h; }
  }
  return bestH;
}
function drop(type, auto) {
  if (G.mode !== 'play' && !auto) return;
  if (!auto) {
    if (G.freeze[type] > 0) { AudioSys.clink(); floater('FROZEN!', type === 'coal' ? W * 0.27 : W * 0.73, L.groundY - 20 * S, '#9fe8ff', 20, 0.6); return; }
    if (G.t - G.lastDrop < 0.22) return; G.lastDrop = G.t;
  }
  G.items.push({ type, x: L.sleighX, y: L.dropY, t: 0, rot: rand(0, TAU), vr: rand(-9, 9), vy: 80 * S });
  G.kick = 1;
  if (!auto) {
    type === 'gift' ? AudioSys.jingle() : AudioSys.tok();
    if (navigator.vibrate) navigator.vibrate(12);
  }
}
function land(it, h) {
  const cx = aimX(h), ct = aimY(h), perfect = Math.abs(it.x - cx) < 9 * S;
  h.anim = 0;
  if (h.kind === 'snowman') {
    if (it.type === 'coal') { h.state = 'right'; smash(h); }
    else { h.state = 'wrong'; AudioSys.chime(); floater('HE ATE IT!', h.x, ct - 30 * S, '#ff6b7a', 20); snowAttack(h); }
    return;
  }
  if (it.type === 'coal') burst(cx, ct, 16, 'soot', { up: true, s0: 20, s1: 120, life: 1.1 });
  else burst(cx, ct, 14, 'spark', { up: true, s0: 60, s1: 220, life: 0.8 });
  if (G.mode !== 'play') { h.state = 'demo'; burst(h.x, ct + 30 * S, 10, 'confetti', { up: true }); return; }
  it.type === 'coal' ? AudioSys.thunk() : AudioSys.chime();
  if ((it.type === 'coal') === h.naughty) { h.state = 'right'; good(h, it.type, perfect); }
  else { h.state = 'wrong'; bad(h, it.type); }
}
function bonk(it, y, onRoof) {                        // cargo that didn't find a chimney
  burst(it.x, y, 10, 'spark', { up: true, s0: 30, s1: 170, life: 0.6 });
  if (G.mode !== 'play') return;
  onRoof ? AudioSys.tok() : AudioSys.plop();
  floater(onRoof ? pick(['BONK!', 'OFF THE ROOF!', 'MISSED THE CHIMNEY!']) : pick(['NOBODY HOME!', 'SPLAT!', 'INTO THE SNOW!']), it.x, y - 26 * S, '#cfe0ff', 16, 0.9);
  G.streak = 0; G.mult = 1; G.spirit -= onRoof ? 2 : 1;
  if (G.spirit <= 0) { G.spirit = 0; gameOver(); }
}
function smash(h) {
  G.streak++; G.mult = Math.min(5, 1 + Math.floor(G.streak / 5)); G.smashed++; G.bestMult = Math.max(G.bestMult, G.mult);
  const pts = 50 * G.mult, y = aimY(h); G.score += pts; G.scorePop = 1; G.spirit = Math.min(100, G.spirit + 5);
  burst(h.x, y + 20 * S, 46, 'confetti', { s0: 120, s1: 480, life: 1.4, col: ['#fff', '#e6eeff', '#bcd0ff'] });
  burst(h.x, y, 18, 'soot', { up: true, s0: 30, s1: 160 }); burst(h.x, y, 16, 'spark', { s0: 100, s1: 380 });
  floater('SMASHED!', h.x, y - 30 * S, '#9fe8ff', 30, 1.5); floater('+' + pts, h.x, y - 62 * S, '#ffd166', 24, 1.5);
  G.shake = 0.6; G.flash = 0.5; G.flashCol = '170,220,255'; G.punch = 2; G.rings.push({ x: h.x, y: y, t: 0, col: '170,220,255' });
  AudioSys.smash(); AudioSys.cheer(true);
  if (navigator.vibrate) navigator.vibrate(40);
}
function snowAttack(h) {
  G.balls.push({ sx: h.x - 30 * S, sy: aimY(h) - 30 * S, t: 0, dur: 0.55 });
  floater('MWAHAHA!', h.x, aimY(h) - 34 * S, '#c79bff', 24, 1.4);
  AudioSys.evil();
}
function ballPos(b) {
  const p = Math.min(1, b.t / b.dur), toSleigh = b.kind === 'sleigh';
  const tx = toSleigh ? L.sleighX : W / 2, ty = toSleigh ? L.dropY + 4 * S : L.scrollY + L.scrollH / 2;
  return { p, x: lerp(b.sx, tx, p), y: lerp(b.sy, ty, p) - Math.sin(p * Math.PI) * (toSleigh ? 46 : 50) * S };
}
function sleighHit() {                                // the freezing snowball lands: one thumb is iced over
  const type = Math.random() < 0.6 ? 'gift' : 'coal';
  G.freeze[type] = 2; G.streak = 0; G.mult = 1; G.spirit -= 4;
  G.shake = 1; G.flash = 0.6; G.flashCol = '150,210,255'; G.kick = 2;
  burst(L.sleighX, L.sleighY, 44, 'confetti', { s0: 100, s1: 460, life: 1.2, col: ['#fff', '#e6eeff', '#9fd8ff'] });
  floater(type === 'gift' ? 'PRESENTS FROZEN!' : 'COAL FROZEN!', W / 2, L.sleighY + 62 * S, '#9fe8ff', 26, 1.6);
  AudioSys.freeze();
  if (navigator.vibrate) navigator.vibrate([80, 30, 80]);
  if (G.spirit <= 0) { G.spirit = 0; gameOver(); }
}
function snowHit() {
  G.snowCover = 4; G.streak = 0; G.mult = 1; G.spirit -= 7;
  G.shake = 0.9; G.flash = 0.5; G.flashCol = '200,225,255';
  burst(W / 2, L.scrollY + L.scrollH / 2, 50, 'confetti', { s0: 80, s1: 420, life: 1.3, col: ['#fff', '#e6eeff', '#bcd0ff'] });
  floater('LIST SNOWED IN!', W / 2, L.scrollY + L.scrollH + 26 * S, '#9fe8ff', 24, 1.6);
  floater('−7 SPIRIT', W / 2, L.scrollY + L.scrollH + 54 * S, '#ff6b7a', 16, 1.3);
  AudioSys.splat();
  if (navigator.vibrate) navigator.vibrate([50, 30, 90]);
  if (G.spirit <= 0) { G.spirit = 0; gameOver(); }
}
function good(h, type, perfect) {
  G.streak++;
  const m = Math.min(5, 1 + Math.floor(G.streak / 5)), up = m > G.mult; G.mult = m; G.delivered++; G.bestMult = Math.max(G.bestMult, m);
  const pts = 10 * m * (perfect ? 2 : 1); G.score += pts; G.scorePop = 1; G.punch = perfect ? 1.6 : 1;
  G.rings.push({ x: aimX(h), y: aimY(h), t: 0, col: perfect ? '140,255,170' : type === 'coal' ? '200,210,235' : '255,220,120' });
  if (perfect) { burst(aimX(h), aimY(h), 22, 'spark', { s0: 120, s1: 420, life: 1 }); AudioSys.perfect(); G.flash = Math.max(G.flash, 0.22); G.flashCol = '140,255,170'; }
  G.spirit = Math.min(100, G.spirit + (perfect ? 9 : 5));
  const y = aimY(h) + 8 * S;
  burst(h.x, y + L.roofH, 26 + m * 6, 'confetti', { up: true, s0: 120, s1: 380, life: 1.5 });
  burst(h.x, y, 10, 'spark', { up: true });
  floater(perfect ? 'PERFECT!' : type === 'coal' ? pick(['BUSTED!', 'COAL!', 'NAUGHTY!', 'GOTCHA!']) : pick(['YAY!', 'MERRY!', 'HO HO HO!', 'NICE!']), h.x, y - 6 * S, perfect ? '#8dffb0' : type === 'coal' ? '#c9d2e6' : '#7dffb0', perfect ? 30 : 24);
  floater('+' + pts, h.x, y - 34 * S, '#ffd166', 20);
  if (up) { AudioSys.combo(m); AudioSys.cheer(true); floater(`COMBO x${m}!`, W / 2, L.sleighY + 60 * S, '#ff9f43', 34, 1.6); G.flash = 0.5; G.flashCol = '255,220,120'; burst(L.sleighX, L.sleighY, 40, 'confetti', { s0: 100, s1: 420, life: 1.6 }); }
  else AudioSys.cheer(false);
  if (G.hints > 0) G.hints--;
}
function bad(h, why) {
  G.streak = 0; G.mult = 1; G.spirit -= why === 'miss' ? 12 : 16;
  G.shake = 1; G.flash = 0.6; G.flashCol = '255,30,50';
  const y = aimY(h) + 8 * S;
  const msg = why === 'miss' ? `MISSED ${h.name.toUpperCase()}!` : why === 'coal' ? `${h.name.toUpperCase()} ISN'T ON THE LIST!` : `${h.name.toUpperCase()} IS ON THE LIST!`;
  floater(msg, why === 'miss' ? h.x : W / 2, y - 8 * S, '#ff6b7a', why === 'miss' ? 22 : 18, 1.9);
  if (why !== 'miss') floater(why === 'coal' ? 'They wanted a PRESENT' : 'That one gets COAL', W / 2, y + 16 * S, '#fff', 15, 1.9);
  floater(why === 'miss' ? '−12 SPIRIT' : '−16 SPIRIT', W / 2, L.top + 62 * S, '#ff6b7a', 16, 1.2);
  burst(h.x, y + L.roofH, 12, 'soot', { up: true, s0: 20, s1: 100 });
  AudioSys.wail();
  if (navigator.vibrate) navigator.vibrate([70, 40, 140]);
  if (G.hints > 0) G.hints--;
  if (G.spirit <= 0) { G.spirit = 0; gameOver(); }
}
function setBanner(big, small, col, max) { G.banner = { big, small, col, t: 0, max: max || 1.9 }; }
function startGame() {
  if (G.mode === 'play' && G.t - G.startedAt < 0.6) return;      // a tap and a key press can both fire
  AudioSys.init();
  Object.assign(G, { mode: 'play', score: 0, spirit: 100, shownSpirit: 100, level: 1, streak: 0, mult: 1, houses: [], items: [], floats: [],
    toSpawn: 6, spawnDelay: 1.5, inter: 0, overT: 0, overShown: false, hints: 6, lastName: '', runLen: 0, flash: 0, shake: 0, listPop: 1,
    snowCover: 0, sinceSnow: 0, snowSeen: 0, balls: [], rush: 0, rushCd: 16, swapped: false, levelCount: 6, freeze: { coal: 0, gift: 0 }, dread: 0, rings: [], delivered: 0, bestMult: 1, smashed: 0, startedAt: G.t, parts: [] });
  makeList(1);
  $('title').classList.add('hidden'); $('over').classList.add('hidden');
  setBanner('CHRISTMAS EVE!', 'Name on the list? COAL. If not, PRESENT.', '#ffd166', 2.2);
  AudioSys.setLevel(1); AudioSys.musicStart(); AudioSys.fanfare();
}
function nextLevel() {
  G.level++; G.inter = 0; G.snowCover = 0; G.sinceSnow = Math.min(G.sinceSnow, 2);
  makeList(G.level);
  G.toSpawn = Math.min(6 + (G.level - 1) * 2, 16); G.spawnDelay = 1.3; G.listPop = 1;
  const bonus = 25 * (G.level - 1); G.score += bonus; G.scorePop = 1; G.spirit = Math.min(100, G.spirit + 18); G.swapped = false; G.levelCount = G.toSpawn;
  setBanner('NEW LIST!', `Level ${G.level}  ·  +${bonus} bonus`, '#7dffb0');
  G.flash = 0.35; G.flashCol = '120,255,180';
  burst(W / 2, L.scrollY + L.scrollH, 40, 'confetti', { s0: 80, s1: 360, life: 1.5 });
  AudioSys.setLevel(G.level); AudioSys.fanfare();
}
function gameOver() {
  G.mode = 'over'; G.overT = 0; G.overShown = false; G.target = null;
  for (const bt of [btnCoal, btnGift]) bt.classList.remove('hint', 'frozen');
  AudioSys.musicStop(); AudioSys.gameOver();
  G.newBest = G.score > best;
  if (G.newBest) { best = G.score; try { localStorage.setItem('naughtylist.best', String(best)); } catch (e) {} }
  setBanner('OH NO!', 'The spirit is gone…', '#ff6b7a', 1.6);
}
function showOver() {
  G.overShown = true;
  $('finalScore').textContent = G.score; $('finalBest').textContent = best; $('bestTitle').textContent = best;
  $('newBest').classList.toggle('hidden', !G.newBest);
  const s = G.score, rank = s < 100 ? 'Elf Intern' : s < 300 ? 'Sleigh Trainee' : s < 700 ? 'Chimney Sniper' : s < 1500 ? 'List Legend' : "Santa's Favourite";
  $('rank').innerHTML = `You reached level ${G.level}. Rank: <b>${rank}</b>`;
  $('stats').textContent = `${G.delivered} deliveries  ·  best combo x${G.bestMult}  ·  ${G.smashed} snowm${G.smashed === 1 ? 'a' : 'e'}n smashed`;
  $('over').classList.remove('hidden');
}

/* ---------- frame ---------- */
function update(dt) {
  G.t += dt;
  const play = G.mode === 'play', title = G.mode === 'title';
  let ts = 1;
  if (G.mode === 'over') { G.overT += dt; ts = Math.max(0.1, 1 - G.overT * 1.1); if (G.overT > 1.7 && !G.overShown) showOver(); }
  if (play && G.level >= 3) {
    G.rushCd -= dt;
    if (G.rushCd <= 0 && G.rush <= 0 && G.toSpawn > 3) { G.rush = 5; G.rushCd = rand(16, 26); setBanner('BLIZZARD!', 'Hold on tight!', '#bfe6ff', 1.5); AudioSys.gust(); }
  }
  G.rush = Math.max(0, G.rush - dt);
  const want = title ? W * 0.17 : W * Math.min(0.2 + 0.03 * (G.level - 1), 0.52) * (G.rush > 0 ? 1.3 : 1);
  G.speed = lerp(G.speed, want * ts, 1 - Math.exp(-dt * 2.5));
  const dx = G.speed * dt; G.scroll += dx;
  for (const h of G.houses) { h.x -= dx; h.anim += dt; }
  while (G.houses.length && G.houses[0].x < -L.houseW) G.houses.shift();
  G.spawnDelay -= dt;
  if ((title || (play && G.toSpawn > 0)) && G.spawnDelay <= 0) {
    const last = G.houses[G.houses.length - 1], edge = W + L.houseW * 0.7;
    if (!last || last.x <= edge - L.spacing) spawnHouse(edge);
  }
  for (const h of G.houses) {
    if (h.state !== 'open') continue;
    const cx = aimX(h);
    if (title) { if (!h.auto && cx <= L.sleighX + leadFor(h)) { h.auto = true; drop(h.naughty ? 'coal' : 'gift', true); } }
    else if (play && cx < L.sleighX - tolFor()) { h.state = 'missed'; h.anim = 0; h.kind === 'snowman' ? snowAttack(h) : bad(h, 'miss'); }
  }
  G.target = play ? targetHouse() : null;
  G.aimDx = G.target ? aimX(G.target) - (L.sleighX + leadFor(G.target)) : null;
  if (play) {
    const hintOn = G.target && Math.abs(G.aimDx) <= tolFor() && (G.hints > 0 || (G.target.kind === 'snowman' && G.snowSeen <= 2));
    btnCoal.classList.toggle('hint', !!(hintOn && G.target.naughty));
    btnGift.classList.toggle('hint', !!(hintOn && !G.target.naughty));
    if (G.toSpawn <= 0 && !G.houses.some(h => h.state === 'open') && !G.items.length) { G.inter += dt; if (G.inter > 0.8) nextLevel(); }
  }
  // falling things: straight down from the sleigh — the chimney has to be there when it lands
  items: for (let i = G.items.length - 1; i >= 0; i--) {
    const it = G.items[i], py = it.y; it.t += dt; it.rot += it.vr * dt; it.vy += 1500 * S * dt; it.y += it.vy * dt;
    for (const h of G.houses) {
      if (h.state !== 'open') continue;
      const ay = aimY(h);
      if (py < ay && it.y >= ay && Math.abs(it.x - aimX(h)) <= tolFor()) { G.items.splice(i, 1); land(it, h); continue items; }
    }
    for (const h of G.houses) {
      const ry = h.kind === 'snowman' ? null : roofY(h, it.x);
      if (ry !== null && it.y >= ry) { G.items.splice(i, 1); bonk(it, ry, true); continue items; }
    }
    if (it.y >= L.groundY - 4 * S) { G.items.splice(i, 1); bonk(it, L.groundY - 4 * S, false); }
  }
  for (let i = G.balls.length - 1; i >= 0; i--) {      // snowballs flying at the list
    const b = G.balls[i]; b.t += dt;
    if (b.kind === 'sleigh' && G.mode === 'play') {     // any cargo you drop into its path swats it out of the air
      const q = ballPos(b), k = G.items.findIndex(it => Math.hypot(it.x - q.x, it.y - q.y) < 64 * S);
      if (k >= 0) {
        G.items.splice(k, 1); G.balls.splice(i, 1); G.score += 15 * G.mult; G.scorePop = 1; G.punch = 1.4;
        burst(q.x, q.y, 34, 'confetti', { s0: 80, s1: 420, life: 1, col: ['#fff', '#e6eeff', '#9fd8ff'] });
        G.rings.push({ x: q.x, y: q.y, t: 0, col: '170,220,255' });
        floater('BLOCKED!', q.x + 40 * S, q.y + 30 * S, '#8dffb0', 26, 1.1); floater('+' + 15 * G.mult, q.x + 40 * S, q.y + 4 * S, '#ffd166', 18, 1.1);
        AudioSys.block(); continue;
      }
    }
    if (b.t >= b.dur) { G.balls.splice(i, 1); if (G.mode === 'play') (b.kind === 'sleigh' ? sleighHit : snowHit)(); }
  }
  // the snowman winds up and throws as soon as he is on screen
  let dread = 0;
  for (const h of G.houses) {
    if (h.kind !== 'snowman' || h.state !== 'open') continue;
    dread = 1;
    if (play && !h.threw && h.x < W * 0.97) {
      h.wind = (h.wind || 0) + dt / 0.6;
      if (h.wind >= 1) { h.threw = true; G.balls.push({ kind: 'sleigh', sx: h.x - 40 * S, sy: aimY(h) - 40 * S, t: 0, dur: 1.15 }); AudioSys.throwS(); floater('INCOMING!', L.sleighX + 70 * S, L.sleighY + 70 * S, '#ff6b7a', 20, 0.9); }
    }
  }
  G.dread = lerp(G.dread, dread, 1 - Math.exp(-dt * 5));
  for (const k of ['coal', 'gift']) G.freeze[k] = Math.max(0, G.freeze[k] - dt);
  btnCoal.classList.toggle('frozen', G.freeze.coal > 0 && G.mode === 'play'); btnGift.classList.toggle('frozen', G.freeze.gift > 0 && G.mode === 'play');
  if (G.snowCover > 0) G.snowCover = Math.max(0, G.snowCover - dt);
  // sleigh sparkle trail
  const hot = G.mode === 'play' && G.mult >= 3;
  if (Math.random() < dt * (hot ? 70 : 28)) G.parts.push({ kind: 'trail', x: L.sleighX - 54 * S, y: L.sleighY + rand(-6, 28) * S, vx: -rand(60, 150) * S, vy: rand(-12, 26) * S, life: 0, max: rand(0.4, 0.9), size: rand(1.5, 3.4) * S * (hot ? 1.5 : 1), rot: 0, vr: 0, col: pick(hot ? ['#ff9f43', '#ff5e3a', '#ffd166', '#fff'] : ['#fff7c2', '#ffd166', '#fff', '#9fe8ff']) });
  for (const h of G.houses) if (h.kind !== 'snowman' && Math.random() < dt * 5) G.parts.push({ kind: 'smoke', x: aimX(h) + rand(-5, 5) * S, y: aimY(h) - 2 * S, vx: rand(-8, 8) * S, vy: -rand(18, 40) * S, life: 0, max: rand(0.9, 1.6), size: rand(3, 5) * S, rot: 0, vr: 0, col: '#c9d2ea' });
  for (let i = G.rings.length - 1; i >= 0; i--) { const r = G.rings[i]; r.t += dt; r.x -= G.speed * dt; if (r.t > 0.5) G.rings.splice(i, 1); }
  G.punch = Math.max(0, G.punch - dt * 6);
  G.kick = Math.max(0, G.kick - dt * 5); G.shake = Math.max(0, G.shake - dt * 2.6); G.flash = Math.max(0, G.flash - dt * 1.5);
  G.listPop = Math.max(0, G.listPop - dt * 0.9); G.scorePop = Math.max(0, G.scorePop - dt * 4);
  G.shownSpirit = lerp(G.shownSpirit, G.spirit, 1 - Math.exp(-dt * 8));
  // the spirit fades on its own — only deliveries keep Christmas alive
  if (G.mode === 'play' && G.houses.some(h => h.state === 'open')) {
    G.spirit -= (G.level <= 1 ? 0.25 : 0.35 + 0.1 * G.level) * dt;   // level 1 is for learning
    if (G.spirit <= 0) { G.spirit = 0; gameOver(); }
  }
}
function render(dt) {
  const t = G.t;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.save();
  if (G.shake > 0) ctx.translate(rand(-1, 1) * G.shake * 12 * S, rand(-1, 1) * G.shake * 12 * S);
  if (G.punch > 0) { const z = 1 + Math.min(1.6, G.punch) * 0.022; ctx.translate(W / 2, H * 0.6); ctx.scale(z, z); ctx.translate(-W / 2, -H * 0.6); }
  drawSky(t); drawHills();
  for (const h of G.houses) h.kind === 'snowman' ? drawSnowman(h, t) : drawHouse(h, t);
  drawGround();
  drawSleigh(t);
  for (const it of G.items) {
    const sc = S * 1.7;
    it.type === 'coal' ? drawCoal(ctx, it.x, it.y, sc, it.rot) : drawPresent(ctx, it.x, it.y, sc, it.rot * 0.4);
  }
  for (const b of G.balls) {
    const q = ballPos(b), r = b.kind === 'sleigh' ? 12 * S : (7 + q.p * 22) * S;
    if (b.kind === 'sleigh') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(q.x, q.y, 34 * S, '140,210,255', 0.75);
      ctx.strokeStyle = `rgba(255,80,90,${0.5 + 0.5 * Math.sin(t * 30)})`; ctx.lineWidth = 3 * S; ctx.beginPath(); ctx.arc(q.x, q.y, 20 * S, 0, TAU); ctx.stroke(); ctx.restore();
      if (Math.random() < 0.7) G.parts.push({ kind: 'trail', x: q.x, y: q.y, vx: rand(-30, 30) * S, vy: rand(-30, 30) * S, life: 0, max: 0.4, size: rand(2, 4) * S, rot: 0, vr: 0, col: '#bfe6ff' });
    }
    ctx.fillStyle = '#fff'; circ(ctx, q.x, q.y, r); ctx.fillStyle = 'rgba(130,160,235,.45)'; circ(ctx, q.x + r * 0.25, q.y + r * 0.25, r * 0.62);
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const r of G.rings) { const k = r.t / 0.5; ctx.strokeStyle = `rgba(${r.col},${1 - k})`; ctx.lineWidth = (7 - k * 6) * S; ctx.beginPath(); ctx.arc(r.x, r.y, (12 + k * 95) * S, 0, TAU); ctx.stroke(); }
  ctx.restore();
  drawParts(dt); drawSnow(t, dt);
  const vg = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.32, W / 2, H * 0.5, H * 0.78);   // soft vignette
  vg.addColorStop(0, 'rgba(2,4,20,0)'); vg.addColorStop(1, 'rgba(2,4,20,.5)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, L.groundY);
  if (G.rush > 0) {
    ctx.strokeStyle = `rgba(255,255,255,${0.35 * Math.min(1, G.rush)})`; ctx.lineWidth = 2 * S;
    for (let i = 0; i < 22; i++) { const yy = hash(i + Math.floor(t * 14) * 7.3) * L.groundY, xx = hash(i * 3.1 + Math.floor(t * 14)) * W * 1.3; line(xx, yy, xx - 70 * S, yy + 12 * S); }
  }
  if (G.dread > 0.02) {
    const dg = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.2, W / 2, H * 0.5, H * 0.75);
    dg.addColorStop(0, 'rgba(60,0,110,0)'); dg.addColorStop(1, `rgba(70,0,130,${(0.5 + 0.12 * Math.sin(t * 7)) * G.dread})`);
    ctx.fillStyle = dg; ctx.fillRect(0, 0, W, H);
  }
  if (G.mode === 'over') { ctx.fillStyle = `rgba(3,5,24,${Math.min(0.55, G.overT * 0.5)})`; ctx.fillRect(0, 0, W, H); }
  drawFloats(dt);
  ctx.restore();
  if (G.mode !== 'title') { drawHUD(t); drawList(t); drawCoach(t); }
  drawBanner(dt);
  if (G.flash > 0) { ctx.fillStyle = `rgba(${G.flashCol},${G.flash * 0.45})`; ctx.fillRect(0, 0, W, H); }
  if (G.mode === 'play' && G.spirit <= 40) {           // danger vignette
    const a = (0.25 + 0.15 * Math.sin(t * 6)) * (1 - G.spirit / 60);
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.7);
    g.addColorStop(0, 'rgba(255,0,30,0)'); g.addColorStop(1, `rgba(255,0,30,${a})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
}
let lastTs = 0;
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016); lastTs = ts;
  update(dt); render(dt);
  requestAnimationFrame(frame);
}

/* ---------- input ---------- */
function press(btn, type, e) {
  if (e) e.preventDefault();
  btn.classList.add('down'); setTimeout(() => btn.classList.remove('down'), 110);
  drop(type);
}
btnCoal.addEventListener('pointerdown', e => press(btnCoal, 'coal', e));
btnGift.addEventListener('pointerdown', e => press(btnGift, 'gift', e));
for (const ev of ['contextmenu', 'dblclick', 'gesturestart']) document.addEventListener(ev, e => e.preventDefault());
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
for (const id of ['play', 'again']) {
  $(id).addEventListener('touchend', () => AudioSys.init(), { passive: true });   // create + unlock audio inside the touch itself
  $(id).addEventListener('click', startGame);
}
$('share').addEventListener('click', async () => {
  const url = location.href.split('#')[0], text = `I scored ${G.score} on Naughty List before Christmas got cancelled. Beat that!`;
  try {
    if (navigator.share) await navigator.share({ title: 'Naughty List', text, url });
    else { await navigator.clipboard.writeText(`${text} ${url}`); $('share').textContent = 'Copied! Paste it anywhere'; setTimeout(() => { $('share').textContent = 'Challenge a friend'; }, 2200); }
  } catch (e) {}
});
const muteBtn = $('mute');
const syncMute = () => muteBtn.classList.toggle('off', AudioSys.isMuted());
// if the phone still hasn't let audio start, the sound button flashes until a tap wakes it
setInterval(() => { const st = AudioSys.state(); muteBtn.classList.toggle('asleep', G.mode === 'play' && st !== 'running'); if (location.hash === '#debug') $('dbg').textContent = AudioSys.debug(); }, 400);
muteBtn.addEventListener('click', () => { const asleep = AudioSys.state() !== 'running'; AudioSys.init(); if (asleep && !AudioSys.isMuted()) { AudioSys.jingle(); return; } AudioSys.setMuted(!AudioSys.isMuted()); syncMute(); if (!AudioSys.isMuted()) AudioSys.jingle(); });
syncMute();
window.addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'a' || k === 'arrowleft' || k === 'f') { press(btnCoal, 'coal'); e.preventDefault(); }
  else if (k === 'd' || k === 'arrowright' || k === 'j') { press(btnGift, 'gift'); e.preventDefault(); }
  else if (k === ' ' || k === 'enter') { if (G.mode === 'title' || (G.mode === 'over' && G.overShown)) { startGame(); e.preventDefault(); } }
  else if (k === 'm') muteBtn.click();
});
document.addEventListener('visibilitychange', () => { document.hidden ? AudioSys.suspend() : AudioSys.resume(); lastTs = performance.now(); });
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));

/* ---------- boot ---------- */
function icon(cvs, fn) { const c = cvs.getContext('2d'), s = cvs.width / 24; fn(c, cvs.width / 2, cvs.height / 2 + s, s * 0.95, 0); }
icon(btnCoal.querySelector('canvas'), drawCoal); icon(btnGift.querySelector('canvas'), (c, x, y, s) => drawPresent(c, x, y + s * 1.5, s * 0.9, 0));
icon($('howCoal'), drawCoal); icon($('howGift'), (c, x, y, s) => drawPresent(c, x, y + s * 1.5, s * 0.9, 0));
$('bestTitle').textContent = best;
for (const el of document.querySelectorAll('.ver')) el.textContent = VERSION;
resize();
if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('700 20px Fredoka'), document.fonts.load('400 20px "Lilita One"')]).then(() => { fontsReady = document.fonts.check('400 20px "Lilita One"'); }).catch(() => {});
if (location.hash === '#debug') window.__NL = G;
requestAnimationFrame(frame);
})();
