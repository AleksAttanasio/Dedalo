'use strict';
/* Disegno della mappa. Un'unica camera ortografica: la pianta è la vista con inclinazione 90°. */

const THEMES = {
  dark: { label: 'Scuro', bg: '#000000', grid: 'rgba(255,255,255,.085)', major: 'rgba(255,255,255,.17)', floor: '#3b3b42', corridor: '#2c2c32', wall: '#d9d9df', side: '#7d7d88', ink: '#ffffff', dim: '#a6a6b0', stair: '#8a8a94', stairInk: '#141416', plate: 'rgba(255,255,255,.035)', plateLine: 'rgba(255,255,255,.2)', axisX: '#ef4a50', axisY: '#33c46b' },
  blueprint: { label: 'Blueprint', bg: '#0f2f57', grid: 'rgba(190,220,255,.1)', major: 'rgba(190,220,255,.2)', floor: '#1d4677', corridor: '#183d6a', wall: '#e6f1ff', side: '#7fa3cf', ink: '#ffffff', dim: '#b8d0ec', stair: '#9dbde2', stairInk: '#0f2f57', plate: 'rgba(200,225,255,.05)', plateLine: 'rgba(200,225,255,.35)', axisX: '#ff8d8d', axisY: '#8ce0b0' },
  paper: { label: 'Carta', bg: '#ffffff', grid: 'rgba(0,0,0,.08)', major: 'rgba(0,0,0,.16)', floor: '#e6e6ea', corridor: '#f1f1f4', wall: '#1b1b20', side: '#6c6c76', ink: '#111114', dim: '#5b5b65', stair: '#c6c6ce', stairInk: '#1b1b20', plate: 'rgba(0,0,0,.03)', plateLine: 'rgba(0,0,0,.28)', axisX: '#d6353b', axisY: '#1f9a50' }
};
for (const T of Object.values(THEMES)) localized(T, ['label']);
const ACCENT = '#8f5cff', FONT = 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const lum = hex => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114) / 255; };
const inkOn = hex => lum(hex) > .55 ? '#111114' : '#ffffff';
const iconPaths = {}; const iconPath = n => iconPaths[n] ||= new Path2D(ICONS[n]);

function levelHeights(p, spread) {
  let h = 0; return p.levels.map((l, i) => { const v = h + i * spread; h += l.height / p.settings.metres; return v; });
}
function makeView(W, H, S, cam) {
  const y = cam.yaw * Math.PI / 180, pt = cam.pitch * Math.PI / 180, c = Math.cos(y), s = Math.sin(y), sp = Math.sin(pt), cp = Math.cos(pt), z = cam.zoom, ch = cam.h || 0;
  return {
    W, H, S, cam, sp, cp, plan: cam.pitch > 89.9 && Math.abs(cam.yaw) < .01,
    toScreen(x, yy, h = 0) { const dx = x - cam.x, dy = yy - cam.y; return [W / 2 + (dx * c - dy * s) * z, H / 2 + ((dx * s + dy * c) * sp - (h - ch) * cp) * z]; },
    toWorld(sx, sy, h = 0) { const rx = (sx - W / 2) / z, ry = ((sy - H / 2) / z + (h - ch) * cp) / sp; return [cam.x + rx * c + ry * s, cam.y - rx * s + ry * c]; },
    apply(ctx, h = 0, up = 0) { const [e, f] = this.toScreen(0, 0, h + up); ctx.setTransform(S * z * c, S * z * s * sp, -S * z * s, S * z * c * sp, S * e, S * f); },
    screen(ctx) { ctx.setTransform(S, 0, 0, S, 0, 0); }
  };
}

const buffers = {};
function buffer(name, w, h) {
  const c = buffers[name] ||= document.createElement('canvas'); w = Math.max(1, Math.ceil(w)); h = Math.max(1, Math.ceil(h));
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, w, h); return x;
}
function trace(ctx, pts, close) { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); if (close) ctx.closePath(); }
function extended(pts, a, b) {
  const P = pts.map(q => [...q]), push = (q, r, d) => { const L = dist(q, r) || 1; q[0] += (q[0] - r[0]) / L * d; q[1] += (q[1] - r[1]) / L * d; };
  const first = [...pts[1]], last = [...pts.at(-2)]; push(P[0], first, a); push(P.at(-1), last, b); return P;
}

const corridorPaths = (p, e, a, b) => corridorLines(p, e).map((l, i) => i ? l : extended(l, a, b));

/* ---------- Strati in coordinate di mondo ---------- */
function paintFloors(ctx, p, lid, T) {
  const L = levelEls(p, lid); ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
  for (const e of L) if (e.type === 'corridor') { const o = corridorOpen(p, e); ctx.strokeStyle = e.color || T.corridor; ctx.lineWidth = e.w; corridorPaths(p, e, o[0], o[1]).forEach(l => { trace(ctx, l); ctx.stroke(); }); }
  for (const j of corridorJoins(p, lid)) { trace(ctx, j.pts); ctx.strokeStyle = j.a.color || T.corridor; ctx.lineWidth = j.w; ctx.stroke(); }
  for (const e of L) if (e.type === 'room') { trace(ctx, roomPoly(e), true); ctx.fillStyle = e.color || T.floor; ctx.fill(); }
  paintGround(ctx, p, lid, T); paintBlocks(ctx, p, lid, T);
}
/* Blocchi visti dall'alto; in pianta i muri pieni sono disegnati con i muri. */
function paintBlocks(ctx, p, lid, T) {
  for (const e of levelEls(p, lid)) if (e.type === 'block') {
    if (e.kind === 'wall') continue; const col = e.color || BLOCKS[e.kind].color, ink = groundInk(col), P = roomPoly(e), b = { x: e.x, y: e.y, w: e.w, h: e.h };
    ctx.save(); trace(ctx, P, true); ctx.fillStyle = col; ctx.fill(); ctx.clip(); ctx.strokeStyle = ink; ctx.lineCap = 'round'; ctx.lineWidth = .07;
    for (let y = 0; y < b.h - .01; y++) for (let x = 0; x < b.w - .01; x++) {
      const w = Math.min(1, b.w - x), h = Math.min(1, b.h - y), X = b.x + x, Y = b.y + y;
      if (e.kind === 'crate') { ctx.strokeRect(X + .1, Y + .1, w - .2, h - .2); trace(ctx, [[X + .1, Y + .1], [X + w - .1, Y + h - .1]]); ctx.stroke(); }
      if (e.kind === 'rock') { trace(ctx, [[X + w * .2, Y + h * .65], [X + w * .4, Y + h * .25], [X + w * .75, Y + h * .35], [X + w * .82, Y + h * .7]]); ctx.stroke(); }
      if (e.kind === 'spikes') for (const [i, j] of [[.28, .4], [.72, .4], [.5, .8]]) { trace(ctx, [[X + w * (i - .13), Y + h * j], [X + w * i, Y + h * (j - .28)], [X + w * (i + .13), Y + h * j]]); ctx.stroke(); }
    }
    ctx.restore(); trace(ctx, P, true); ctx.strokeStyle = e.kind === 'pit' ? mix(T.wall, T.floor, .5) : ink; ctx.lineWidth = .08; if (e.kind === 'pit') ctx.setLineDash([.25, .15]); ctx.stroke(); ctx.setLineDash([]);
  }
}
/* Rocce e casse arrivano a poco più di metà muro. */
const LOW_BLOCK = .55;
/* ---------- Terreno: zone e tracciati ---------- */
const mix = (a, b, t) => { const [x, y] = [a, b].map(h => parseInt(h.slice(1), 16)); return '#' + [16, 8, 0].map(s => Math.round((x >> s & 255) * (1 - t) + (y >> s & 255) * t).toString(16).padStart(2, '0')).join(''); };
/* I colori si avvicinano a quello del pavimento, così restano leggibili in ogni tema. */
const groundColor = (e, T) => mix(e.color || groundKind(e).color, T.floor, T === THEMES.paper ? .4 : .25);
/* Le linee sottili non si schiariscono: sul tema Carta sparirebbero. */
const lineColor = (e, T) => e.kind === 'line' && !e.color ? T.ink : T === THEMES.paper && !e.color ? mix(groundKind(e).color, '#000000', .28) : e.color || groundKind(e).color;
const groundInk = col => lum(col) > .5 ? mix(col, '#000000', .38) : mix(col, '#ffffff', .38);
/* Trama di una zona: segni ancorati alla griglia di mondo, più radi quando la zona è molto grande. */
const groundTexture = e => geo.memo('t' + e.id, () => {
  const P = new Path2D(), b = boundsOf(roomPoly(e)), k = Math.max(1, Math.sqrt(b.w * b.h / 2500)), rnd = (i, j, n) => { const v = Math.sin(i * 127.1 + j * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v); };
  const poly = (x, y, r, n, a) => { for (let i = 0; i <= n; i++) { const t = a + i / n * Math.PI * 2; P[i ? 'lineTo' : 'moveTo'](x + Math.cos(t) * r, y + Math.sin(t) * r); } };
  if (e.kind === 'hazard' || e.kind === 'zone') { const s = (e.kind === 'hazard' ? .9 : .6) * k; for (let c = Math.floor((b.x + b.y) / s) * s; c < b.x + b.y + b.w + b.h; c += s) { P.moveTo(c - b.y, b.y); P.lineTo(c - b.y - b.h, b.y + b.h); } return P; }
  const s = { water: 1.1, grass: .8, sand: .5, mud: .9, rock: 1, ice: 1.2, lava: 1.1 }[e.kind] * k;
  for (let j = Math.floor(b.y / s); j <= (b.y + b.h) / s; j++) for (let i = Math.floor(b.x / s); i <= (b.x + b.w) / s; i++) {
    const x = (i + rnd(i, j, 1) * .8) * s, y = (j + rnd(i, j, 2) * .8) * s, r = rnd(i, j, 3);
    if (e.kind === 'water' || e.kind === 'lava') { const w = .2 + r * .12; P.moveTo(x - w * 2, y); P.quadraticCurveTo(x - w, y - .16, x, y); P.quadraticCurveTo(x + w, y + .16, x + w * 2, y); if (e.kind === 'lava' && r > .5) poly(x, y + .4, .09, 6, 0); }
    if (e.kind === 'grass') { P.moveTo(x - .14, y - .16); P.lineTo(x, y); P.lineTo(x + .14, y - .16); P.moveTo(x, y); P.lineTo(x, y - .24); }
    if (e.kind === 'sand') poly(x, y, .025, 4, 0);
    if (e.kind === 'mud') { P.moveTo(x - .22, y); P.lineTo(x + .22, y); if (r > .4) { P.moveTo(x - .08, y + .15); P.lineTo(x + .1, y + .15); } }
    if (e.kind === 'rock') poly(x, y, .1 + r * .17, 5, r * 6);
    if (e.kind === 'ice') { P.moveTo(x - .22, y + .22); P.lineTo(x + .22, y - .22); if (r > .4) { P.moveTo(x + .02, y + .24); P.lineTo(x + .26, y); } }
  }
  return P;
});
function sideLine(pts, d) {
  return pts.map((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = dist(a, b) || 1; return [q[0] - (b[1] - a[1]) / L * d, q[1] + (b[0] - a[0]) / L * d]; });
}
/* I tracciati si disegnano a passate: così gli incroci tra strade si fondono e i corsi d'acqua restano sotto. */
function paintGround(ctx, p, lid, T, only) {
  const G = only || levelEls(p, lid).filter(isGround); if (!G.length) return; ctx.save(); ctx.setLineDash([]); ctx.lineJoin = 'round'; ctx.miterLimit = 6;
  const stroke = (pts, col, w, dash = [], cap = 'butt') => { trace(ctx, pts); ctx.strokeStyle = col; ctx.lineWidth = Math.max(.02, w); ctx.lineCap = cap; ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]); };
  for (const e of G) if (e.type === 'area') {
    const col = groundColor(e, T), ink = groundInk(col); trace(ctx, roomPoly(e), true); ctx.fillStyle = col;
    if (e.kind === 'zone') { const a = ctx.globalAlpha; ctx.globalAlpha = a * .35; ctx.fill(); ctx.globalAlpha = a; } else ctx.fill();
    ctx.save(); ctx.clip(); ctx.strokeStyle = e.kind === 'zone' ? col : ink; ctx.lineCap = 'round'; ctx.lineWidth = e.kind === 'hazard' ? .2 : .05; ctx.stroke(groundTexture(e)); ctx.restore();
    trace(ctx, roomPoly(e), true); ctx.strokeStyle = e.kind === 'zone' ? col : ink; ctx.lineWidth = .07; ctx.lineCap = 'butt'; if (e.kind === 'zone') ctx.setLineDash([.4, .25]); ctx.stroke(); ctx.setLineDash([]);
  }
  const L = G.filter(e => e.type === 'path'), of = (...k) => L.filter(e => k.includes(e.kind)).map(e => { const col = ['fence', 'route', 'line'].includes(e.kind) ? lineColor(e, T) : groundColor(e, T); return { col, ink: groundInk(col), P: pathLine(e), w: e.w }; });
  const water = of('stream'), trails = of('trail'), roads = of('road');
  for (const { P, w, ink } of water) stroke(P, ink, w + .1, [], 'round');
  for (const { P, w, col } of water) stroke(P, col, w, [], 'round');
  for (const { P, w, ink } of water) { stroke(sideLine(P, w * .2), ink, .05, [.7, .9], 'round'); stroke(sideLine(P, -w * .2), ink, .05, [.5, 1.2], 'round'); }
  for (const { P, w, col } of trails) stroke(P, col, w, [], 'round');
  for (const { P, w, ink } of trails) stroke(P, ink, Math.min(.16, w * .22), [.01, .5], 'round');
  for (const { P, w, ink } of roads) stroke(P, ink, w);
  for (const { P, w, col } of roads) stroke(P, col, w - Math.min(.2, w * .2));
  for (const { P, w, ink } of roads) stroke(P, ink, Math.min(.12, w * .1), [.6, .45]);
  for (const { P, w, col, ink } of of('rail')) { stroke(P, col, w, [.16, .34]); for (const s of [-1, 1]) stroke(sideLine(P, s * w * .32), ink, Math.min(.1, w * .15)); }
  for (const { P, w, col } of of('fence')) { stroke(P, col, w * .25); stroke(P, col, w, [.14, .86]); }
  for (const { P, w, col } of of('line')) stroke(P, col, w, [], 'round');
  for (const { P, w, col } of of('route')) {
    /* La freccia segue la direzione dell'ultimo tratto, misurata poco prima della fine. */
    const end = P.at(-1), r = Math.max(.55, w * 2.8), from = P.findLast(q => dist(q, end) > r) || P[0], a = Math.atan2(end[1] - from[1], end[0] - from[0]), at = (x, y) => { const q = rotate(x, y, a); return [end[0] + q[0], end[1] + q[1]]; };
    stroke([...P.filter(q => dist(q, end) > r), at(-r * .8, 0)], col, w, [w * 2.4, w * 1.6]); trace(ctx, [[0, 0], [-r, r * .55], [-r, -r * .55]].map(q => at(...q)), true); ctx.fillStyle = col; ctx.fill();
  }
  ctx.restore();
}
/* I muri nascono su uno strato trasparente: i corridoi e le porte lo "bucano" dove serve.
   In pianta si vedono tutte le aperture; at (da 0 a 1) limita a quelle aperte a quell'altezza. */
function paintWalls(ctx, p, lid, color, at = null) {
  const L = levelEls(p, lid), t = p.settings.wall, cor = L.filter(e => e.type === 'corridor'), rooms = L.filter(e => e.type === 'room'), joins = corridorJoins(p, lid);
  const cut = f => { ctx.globalCompositeOperation = 'destination-out'; f(); ctx.globalCompositeOperation = 'source-over'; };
  ctx.strokeStyle = ctx.fillStyle = color; ctx.lineJoin = 'miter'; ctx.miterLimit = 6; ctx.lineCap = 'butt';
  for (const e of cor) { const o = corridorOpen(p, e); ctx.lineWidth = e.w + t; corridorPaths(p, e, o[0] || t / 2, o[1] || t / 2).forEach(l => { trace(ctx, l); ctx.stroke(); }); }
  for (const j of joins) { trace(ctx, j.pts); ctx.lineWidth = j.w + t; ctx.stroke(); }
  for (const e of rooms) { trace(ctx, roomPoly(e), true); cut(() => ctx.fill()); ctx.lineWidth = t; ctx.stroke(); }
  for (const e of cor) { const o = corridorOpen(p, e); ctx.lineWidth = Math.max(.01, e.w - t); corridorPaths(p, e, o[0] || -t / 2, o[1] || -t / 2).forEach(l => { trace(ctx, l); cut(() => ctx.stroke()); }); }
  for (const j of joins) { trace(ctx, j.pts); ctx.lineWidth = Math.max(.01, j.w - t); cut(() => ctx.stroke()); }
  for (const e of L) if (e.type === 'wall') { trace(ctx, e.pts); ctx.lineWidth = e.w; ctx.lineCap = 'square'; ctx.stroke(); ctx.lineCap = 'butt'; }
  for (const e of L) if (e.type === 'block' && (at === null ? e.kind === 'wall' : BLOCKS[e.kind].solid && (e.kind === 'wall' || at < LOW_BLOCK))) { trace(ctx, roomPoly(e), true); ctx.fill(); }
  for (const e of L) if (e.type === 'door' && (at === null || openAt(p, e, at))) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot * Math.PI / 180);
    trace(ctx, openingShape(e, doorDepth(p, e) + t * .5), true); cut(() => ctx.fill()); ctx.restore();
  }
}
function paintDoors(ctx, p, lid, T) {
  const t = p.settings.wall;
  for (const e of levelEls(p, lid)) if (e.type === 'door') {
    const w = e.w, col = e.color || T.wall, D = doorDepth(p, e), f = D / 2 - t * .1;
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot * Math.PI / 180); if (!isOpening(e)) { if (e.flip) ctx.scale(1, -1); if (e.hinge) ctx.scale(-1, 1); }
    ctx.fillStyle = T.corridor; trace(ctx, openingShape(e, D + t * .1), true); ctx.fill();
    /* Strade e zone proseguono attraverso le aperture. */
    if (e.kind !== 'window') { const r = w / 2 + D, near = levelEls(p, lid).filter(g => { if (!isGround(g)) return false; const b = boundsOf(elPoints(g, lid)); return hits([e.x - r, e.y - r, e.x + r, e.y + r], [b.x, b.y, b.x + b.w, b.y + b.h]); }); if (near.length) { ctx.save(); ctx.clip(); if (!isOpening(e)) { if (e.hinge) ctx.scale(-1, 1); if (e.flip) ctx.scale(1, -1); } ctx.rotate(-e.rot * Math.PI / 180); ctx.translate(-e.x, -e.y); paintGround(ctx, p, lid, T, near); ctx.restore(); } }
    ctx.strokeStyle = ctx.fillStyle = col; ctx.lineWidth = .07; ctx.lineCap = 'butt'; ctx.setLineDash([]);
    const leaf = (x, dir, r) => { ctx.lineWidth = .11; trace(ctx, [[x, 0], [x, -r]]); ctx.stroke(); ctx.lineWidth = .05; ctx.beginPath(); ctx.arc(x, 0, r, -Math.PI / 2, dir > 0 ? 0 : -Math.PI, dir < 0); ctx.stroke(); };
    const rect = () => ctx.strokeRect(-w / 2, -f, w, f * 2);
    if (e.kind === 'door') leaf(-w / 2, 1, w);
    if (e.kind === 'double') { leaf(-w / 2, 1, w / 2); leaf(w / 2, -1, w / 2); }
    if (e.kind === 'locked') { ctx.fillStyle = '#f5c542'; ctx.fillRect(-w / 2, -f, w, f * 2); ctx.fillStyle = '#111114'; ctx.beginPath(); ctx.arc(0, 0, t * .28, 0, 7); ctx.fill(); }
    if (e.kind === 'secret') { ctx.setLineDash([.16, .12]); rect(); ctx.setLineDash([]); ctx.font = `700 .62px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.translate(0, -.62); if (e.hinge) ctx.scale(-1, 1); if (e.flip) ctx.scale(1, -1); ctx.rotate((e.flip ? 1 : -1) * (e.hinge ? -1 : 1) * e.rot * Math.PI / 180); ctx.fillStyle = T.ink; ctx.fillText('S', 0, 0); }
    if (e.kind === 'gate') { for (let i = 0, n = Math.max(3, Math.round(w / .3)); i <= n; i++) { ctx.beginPath(); ctx.arc(-w / 2 + w * i / n, 0, .065, 0, 7); ctx.fill(); } trace(ctx, [[-w / 2, 0], [w / 2, 0]]); ctx.lineWidth = .03; ctx.stroke(); }
    if (e.kind === 'window') { rect(); trace(ctx, [[-w / 2, 0], [w / 2, 0]]); ctx.stroke(); }
    /* Macerie ai lati del buco */
    if (e.kind === 'hole') for (const [x, y, r] of [[-.3, .5, .1], [-.12, .8, .06], [.28, .62, .08], [.1, -.6, .09], [-.34, -.75, .06], [.36, -.85, .05]]) { ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.257 + x * 9, k = r * (i % 2 ? .75 : 1.1); ctx.lineTo(x * w + Math.cos(a) * k, Math.sign(y) * (D / 2 + Math.abs(y) * .4) + Math.sin(a) * k); } ctx.fill(); }
    ctx.restore();
  }
}
/* Vetri nella vista esplosa, uno strato per volta come i muri. */
function paintGlass(ctx, p, lid, at) {
  for (const e of levelEls(p, lid)) if (e.type === 'door' && e.kind === 'window' && openAt(p, e, at)) { ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot * Math.PI / 180); ctx.fillStyle = 'rgba(120,190,255,.3)'; ctx.fillRect(-e.w / 2, -.03, e.w, .06); ctx.restore(); }
}
function paintStairs(ctx, p, lid, T) {
  for (const e of levelEls(p, lid)) if (e.type === 'stair') {
    const own = stairEnds(e, lid), fill = e.color || T.stair, ink = e.color ? inkOn(e.color) : T.stairInk; ctx.lineWidth = .05; ctx.lineCap = 'butt'; ctx.setLineDash([]);
    if (STAIRS[e.kind].run) {
      const here = own[0] === e.a ? 0 : 1, L = dist([e.a.x, e.a.y], [e.b.x, e.b.y]);
      ctx.save(); ctx.translate(e.a.x, e.a.y); ctx.rotate(Math.atan2(e.b.y - e.a.y, e.b.x - e.a.x));
      const h = e.w / 2, mid = L * .55;
      /* La metà lontana appartiene all'altro livello: si vede attenuata, oltre la linea di taglio. */
      for (const [a, b, al] of here ? [[L - mid, L, 1], [0, L - mid, .4]] : [[0, mid, 1], [mid, L, .4]]) { ctx.globalAlpha *= al; ctx.fillStyle = fill; ctx.fillRect(a, -h, b - a, e.w); ctx.globalAlpha /= al; }
      ctx.strokeStyle = ink; ctx.strokeRect(0, -h, L, e.w);
      if (e.kind === 'stairs') for (let i = 1, n = Math.max(2, Math.round(L / .42)); i < n; i++) { trace(ctx, [[L * i / n, -h], [L * i / n, h]]); ctx.stroke(); }
      const c = here ? L - mid : mid; ctx.lineWidth = .08; trace(ctx, [[c - .2, h], [c, .15], [c + .12, -.15], [c + .2, -h]]); ctx.stroke();
      const [s, f] = !here ? [.3, L - .3] : [L - .3, .3], d = Math.sign(f - s); trace(ctx, [[s, 0], [f, 0]]); ctx.stroke(); trace(ctx, [[f - d * .35, -.25], [f, 0], [f - d * .35, .25]]); ctx.stroke();
      ctx.restore();
    } else for (const q of own) {
      const r = e.w / 2; ctx.save(); ctx.translate(q.x, q.y); ctx.fillStyle = fill; ctx.strokeStyle = ink; ctx.beginPath();
      if (e.kind === 'spiral') {
        ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.stroke();
        for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; trace(ctx, [[Math.cos(a) * r * .22, Math.sin(a) * r * .22], [Math.cos(a) * r, Math.sin(a) * r]]); ctx.stroke(); }
        ctx.beginPath(); ctx.arc(0, 0, r * .22, 0, 7); ctx.fillStyle = ink; ctx.fill();
      } else {
        ctx.rect(-r, -r, e.w, e.w); ctx.fill(); ctx.stroke();
        if (e.kind === 'ladder') { const k = r * .5; trace(ctx, [[-k, -r], [-k, r]]); ctx.stroke(); trace(ctx, [[k, -r], [k, r]]); ctx.stroke(); for (let i = 1; i < 6; i++) { const y = -r + e.w * i / 6; trace(ctx, [[-k, y], [k, y]]); ctx.stroke(); } }
        if (e.kind === 'lift') { trace(ctx, [[-r, -r], [r, r]]); ctx.stroke(); trace(ctx, [[r, -r], [-r, r]]); ctx.stroke(); }
        if (e.kind === 'hatch') { const k = r * .65; ctx.setLineDash([.18, .12]); ctx.strokeRect(-k, -k, k * 2, k * 2); ctx.setLineDash([]); }
      }
      ctx.restore();
    }
  }
}
function paintGrid(ctx, v, T, h) {
  const z = v.cam.zoom, cs = [[0, 0], [v.W, 0], [v.W, v.H], [0, v.H]].map(q => v.toWorld(...q, h)), b = boundsOf(cs);
  const lines = step => { ctx.beginPath(); for (let x = Math.floor(b.x / step) * step; x <= b.x + b.w; x += step) { ctx.moveTo(x, b.y); ctx.lineTo(x, b.y + b.h); } for (let y = Math.floor(b.y / step) * step; y <= b.y + b.h; y += step) { ctx.moveTo(b.x, y); ctx.lineTo(b.x + b.w, y); } };
  ctx.save(); v.apply(ctx, h); ctx.lineCap = 'butt'; ctx.lineWidth = 1 / z;
  if (z >= 9) { lines(1); ctx.strokeStyle = T.grid; ctx.setLineDash([1.5 / z, 2.5 / z]); ctx.stroke(); ctx.setLineDash([]); }
  lines(z < 2.5 ? 25 : 5); ctx.strokeStyle = T.major; ctx.stroke();
  ctx.globalAlpha = .55; ctx.strokeStyle = T.axisX; trace(ctx, [[b.x, 0], [b.x + b.w, 0]]); ctx.stroke(); ctx.strokeStyle = T.axisY; trace(ctx, [[0, b.y], [0, b.y + b.h]]); ctx.stroke();
  ctx.restore();
}

/* ---------- Etichette e punti, in pixel di schermo ---------- */
function drawMarker(ctx, m, x, y, r, T) {
  const M = MARKERS[m.kind], col = m.color || M.color; ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r + 1.5, 0, 7); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = col; ctx.fill();
  const k = r * 1.35 / 24; ctx.translate(x - 12 * k, y - 12 * k); ctx.scale(k, k); ctx.strokeStyle = inkOn(col); ctx.lineWidth = 2.1; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(iconPath(M.icon)); ctx.restore();
}
function haloText(ctx, s, x, y, ink, halo) { if (halo) { ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.strokeStyle = halo; ctx.strokeText(s, x, y); } ctx.fillStyle = ink; ctx.fillText(s, x, y); }
function wrap(ctx, s, max) {
  const out = []; let l = '';
  for (const w of s.split(/\s+/)) { const t = l ? l + ' ' + w : w; if (ctx.measureText(t).width > max && l) { out.push(l); l = w; } else l = t; }
  out.push(l); if (out.length > 3) { out.length = 3; out[2] += '…'; }
  return out.map(q => { if (ctx.measureText(q).width <= max) return q; while (q.length > 2 && ctx.measureText(q + '…').width > max) q = q.slice(0, -1); return q + '…'; });
}
/* Metà del tratto più lungo di una linea spezzata */
function midOf(pts) { let bi = 1; for (let i = 1; i < pts.length; i++) if (dist(pts[i], pts[i - 1]) > dist(pts[bi], pts[bi - 1]) + .01) bi = i; const [a, b] = [pts[bi - 1], pts[bi]]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
const hits = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

function paintLabels(ctx, p, lid, v, T, o, h = 0) {
  const L = levelEls(p, lid), z = v.cam.zoom, k = o.labelScale || 1, busy = [], C = o.codeMap || codes(p), wallH = v.plan ? 0 : o.wallH || 0;
  const mr = clamp(z * .42, 7, 13) * k; v.screen(ctx); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.setLineDash([]);
  const pins = o.markers === false ? [] : L.filter(e => e.type === 'marker').map(m => {
    const [x, y0] = v.toScreen(m.x, m.y, h), y = v.plan ? y0 : v.toScreen(m.x, m.y, h + wallH + .7)[1]; busy.push([x - mr - 3, y - mr - 3, x + mr + 3, Math.max(y, y0) + mr + 3]); return { m, x, y, y0 };
  });
  /* Destinazione delle scale */
  if (z > 7) for (const e of L) if (e.type === 'stair') for (const q of stairEnds(e, lid)) {
    const other = q === e.a ? e.b : e.a, j = levelIndex(p, other.level); if (j < 0) continue;
    const s = (j > levelIndex(p, lid) ? '↑ ' : '↓ ') + p.levels[j].name, fs = clamp(z * .34, 9, 12) * k; ctx.font = `600 ${fs}px ${FONT}`;
    const w = ctx.measureText(s).width + 10 * k, dy = other.y - q.y, dx = other.x - q.x, run = STAIRS[e.kind].run;
    let [x, y] = v.toScreen(q.x, q.y, h); const gap = run ? 0 : e.w / 2 * z;
    if (v.plan && run && Math.abs(dx) > Math.abs(dy)) y += e.w / 2 * z + fs; else y += (run && dy > 0 ? -1 : 1) * (gap + fs);
    const b = [x - w / 2, y - fs * .8, x + w / 2, y + fs * .8]; busy.push(b);
    ctx.fillStyle = T.stairInk; ctx.strokeStyle = T.stair; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(b[0], b[1], w, fs * 1.6, 4 * k); ctx.fill(); ctx.stroke(); ctx.fillStyle = lum(T.stairInk) > .55 ? '#111114' : '#fff'; ctx.fillText(s, x, y + .5);
    const f = boundsOf((run ? stairQuad(e) : elPoints(e, lid)).map(c => v.toScreen(...c, h))); busy.push([f.x - 5, f.y - 3, f.x + f.w + 5, f.y + f.h + 3]);
  }
  /* Nomi di punti, porte, scale e muri: accanto all'oggetto, sul primo lato libero; se non ce n'è, sotto. */
  const tags = [], tf = clamp(z * .34, 10, 12) * k; ctx.font = `500 ${tf}px ${FONT}`;
  const tag = (e, b) => {
    if (z <= 7 && !e.label) return; const w = ctx.measureText(e.name).width, g = 3 * k + .5, gx = 5 * k + .5, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, at = (x, y) => [x - w / 2 - 2, y - tf * .45, x + w / 2 + 2, y + tf * .45];
    const spots = [[cx, b[3] + g + tf * .6], [cx, b[1] - g - tf * .6], [b[2] + gx + w / 2 + 2, cy], [b[0] - gx - w / 2 - 2, cy], [cx, b[3] + g + tf * 1.9], [cx, b[1] - g - tf * 1.9], ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([i, j]) => [i > 0 ? b[2] + w / 2 : b[0] - w / 2, j > 0 ? b[3] + g + tf * .6 : b[1] - g - tf * .6])], s = spots.find(q => !busy.some(r => hits(r, at(...q)))) || spots[0];
    busy.push(at(...s)); tags.push([e.name, ...s]);
  };
  for (const { m, x, y } of pins) if (labelShown(m, o)) tag(m, [x - mr, y - mr, x + mr, y + mr]);
  for (const e of L) if (['door', 'stair', 'wall'].includes(e.type) && labelShown(e, o)) {
    let q, up = 0;
    if (e.type === 'stair') q = STAIRS[e.kind].run ? stairQuad(e) : elPoints(e, lid);
    else { up = wallH; const [x, y, r] = e.type === 'door' ? [e.x, e.y, .3] : [...midOf(e.pts), e.w / 2], [dx, dy] = e.type === 'door' ? rotate(e.w / 2, 0, e.rot * Math.PI / 180) : [0, 0]; q = [[x - dx, y - dy], [x + dx, y + dy]].flatMap(([a, c]) => [[a - r, c - r], [a + r, c + r]]); }
    const f = boundsOf(q.map(c => v.toScreen(...c, h + up))); tag(e, [f.x, f.y, f.x + f.w, f.y + f.h]);
  }
  /* Zone e tracciati: nome al centro, spostato in verticale se il posto è occupato. */
  for (const e of L) if (isGround(e) && labelShown(e, o) && (z > 7 || e.label)) {
    const G = e.type === 'path' && pathLine(e), [x, y] = v.toScreen(...(G ? (G.length > 2 ? G[G.length >> 1] : midOf(G)) : roomCenter(e)), h), w = ctx.measureText(e.name).width, at = d => [x - w / 2 - 2, y + d - tf * .6, x + w / 2 + 2, y + d + tf * .6];
    const d = [0, 1, -1, 2, -2, 3, -3].map(i => i * tf * 1.3).find(d => !busy.some(r => hits(r, at(d)))) ?? 0; busy.push(at(d)); tags.push([e.name, x, y + d]);
  }
  for (const e of L) if (e.type === 'room' && labelShown(e, o)) {
    const P = roomPoly(e), c = roomCenter(e), sb = boundsOf(P.map(q => v.toScreen(...q, h))), fs = clamp(z * .5, 8, 15) * k; if (sb.w < 22 || sb.h < 12) continue;
    ctx.font = `600 ${fs}px ${FONT}`; const max = Math.max(26, sb.w * .86), lines = wrap(ctx, e.name, max), code = o.codes && C[e.id], w = Math.max(...lines.map(s => ctx.measureText(s).width)), H = (lines.length + (code ? .85 : 0)) * fs * 1.2;
    const [cx, cy] = v.toScreen(...c, h); let at = null, st = fs * .8;
    const tries = [[0, 0]]; for (let i = 1; i < 14; i++) for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) tries.push([a * i, b * i]);
    for (const [i, j] of tries) {
      const x = cx + i * st, y = cy + j * st, b = [x - w / 2, y - H / 2, x + w / 2, y + H / 2];
      if (busy.some(q => hits(q, b))) continue;
      if ((i || j) && ![[x - w * .45, b[1]], [x + w * .45, b[1]], [x - w * .45, b[3]], [x + w * .45, b[3]]].every(q => inPoly(v.toWorld(...q, h), P))) continue;
      at = [x, y]; busy.push(b); break;
    }
    const f = e.color || T.floor, ink = inkOn(f); const lx = at ? at[0] : cx; let y = (at ? at[1] : cy) - H / 2 + fs * .6;
    if (code) { ctx.font = `500 ${fs * .8}px ${FONT}`; ctx.globalAlpha = .85; haloText(ctx, code, lx, y, ink, f); ctx.globalAlpha = 1; y += fs * 1.02; ctx.font = `600 ${fs}px ${FONT}`; }
    for (const s of lines) { haloText(ctx, s, lx, y, ink, f); y += fs * 1.2; }
  }
  for (const e of L) if (e.type === 'corridor' && labelShown(e, o)) {
    const [A, B] = corridorRuns(e).reduce((m, s) => dist(...s) > dist(...m) + .01 ? s : m), a = v.toScreen(A[0], A[1], h), b = v.toScreen(B[0], B[1], h), len = dist(a, b), fs = clamp(z * .36, 7.5, 12) * k; ctx.font = `500 ${fs}px ${FONT}`;
    const code = o.codes ? C[e.id] : ''; if (e.w * z * v.sp < fs) continue;
    let r = Math.atan2(b[1] - a[1], b[0] - a[0]); if (r > Math.PI / 2 + .01 || r <= -Math.PI / 2 + .01) r += Math.PI;
    /* Il nome scorre lungo il tratto finché trova posto; se non c'è, resta il solo codice. */
    let put = null; for (const s of code ? [code + '  ' + e.name, code] : [e.name]) {
      const w = ctx.measureText(s).width, room = len - w - 6; if (room < 0) continue;
      for (const t of [.5, .35, .65, .2, .8, 0, 1]) {
        const d = (w / 2 + 3 + room * t) / len, x = a[0] + (b[0] - a[0]) * d, y = a[1] + (b[1] - a[1]) * d, bw = (Math.abs(Math.cos(r)) * w + Math.abs(Math.sin(r)) * fs) / 2, bh = (Math.abs(Math.sin(r)) * w + Math.abs(Math.cos(r)) * fs) / 2;
        if (!busy.some(q => hits(q, [x - bw, y - bh, x + bw, y + bh]))) { put = [s, x, y]; break; }
      } if (put) break;
    }
    if (!put) continue; const f = e.color || T.corridor; ctx.save(); ctx.translate(put[1], put[2]); ctx.rotate(r); haloText(ctx, put[0], 0, 0, inkOn(f), f); ctx.restore();
  }
  for (const e of L) if (e.type === 'text') { const [x, y] = v.toScreen(e.x, e.y, h), fs = e.size * z; if (fs < 3) continue; ctx.save(); ctx.translate(x, y); ctx.rotate((e.rot || 0) * Math.PI / 180); ctx.font = `600 ${fs}px ${FONT}`; haloText(ctx, e.name, 0, 0, e.color || T.ink, T.bg); ctx.restore(); }
  for (const { m, x, y, y0 } of pins) { if (!v.plan) { ctx.strokeStyle = m.color || MARKERS[m.kind].color; ctx.lineWidth = 1.5; trace(ctx, [[x, y0], [x, y]]); ctx.stroke(); } drawMarker(ctx, m, x, y, mr, T); }
  ctx.font = `500 ${tf}px ${FONT}`; for (const [s, x, y] of tags) haloText(ctx, s, x, y, T.ink, T.bg);
}

/* ---------- Vista completa ---------- */
function renderView(ctx, p, v, o) {
  const T = THEMES[o.theme || p.settings.theme], { W, H, S } = v;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, W * S, H * S);
  if (!o.transparent) { ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W * S, H * S); }
  const shown = p.levels.filter(l => o.levels ? o.levels.includes(l.id) : l.visible);
  if (v.plan) {
    if (o.grid !== false) paintGrid(ctx, v, T, 0);
    const draw = (l, alpha) => {
      ctx.save(); ctx.globalAlpha = alpha; v.apply(ctx); paintFloors(ctx, p, l.id, T); if (alpha === 1) paintStairs(ctx, p, l.id, T);
      const w = buffer('plan', W * S, H * S); v.apply(w); paintWalls(w, p, l.id, T.wall);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(w.canvas, 0, 0); ctx.restore();
      if (alpha === 1) { v.apply(ctx); paintDoors(ctx, p, l.id, T); }
    };
    if (o.ghosts) for (const l of shown) if (l.id !== o.active) draw(l, p.settings.ghost * l.opacity * .6);
    const a = p.levels.find(l => l.id === o.active);
    if (a && shown.includes(a)) { draw(a, 1); paintLabels(ctx, p, a.id, v, T, o); }
    return;
  }
  const hs = levelHeights(p, v.cam.spread || 0), wallH = v.cam.walls ?? 1; o = { ...o, wallH };
  if (o.grid !== false) paintGrid(ctx, v, T, hs[0]);
  const all = levelBounds(p, shown.map(l => l.id)) || { x: -5, y: -5, w: 10, h: 10 }, pad = 1.5, B = { x: all.x - pad, y: all.y - pad, w: all.w + pad * 2, h: all.h + pad * 2 };
  shown.forEach(l => {
    const i = levelIndex(p, l.id), h = hs[i], fade = l.opacity < 1, c = fade ? buffer('level', W * S, H * S) : ctx, act = l.id === o.active;
    v.apply(c, h); c.fillStyle = T.plate; c.fillRect(B.x, B.y, B.w, B.h); c.strokeStyle = act && !o.export ? ACCENT : T.plateLine; c.lineWidth = (act && !o.export ? 1.8 : 1) / v.cam.zoom; c.strokeRect(B.x, B.y, B.w, B.h);
    paintFloors(c, p, l.id, T); paintDoors(c, p, l.id, T); paintStairs(c, p, l.id, T);
    /* Estrusione: lo strato dei muri è ripetuto in altezza, dal basso verso l'alto. */
    const res = Math.min(v.cam.zoom * S, 3000 / Math.max(B.w, B.h)), px = wallH * v.cam.zoom * v.cp * S, n = Math.min(60, Math.ceil(px / 1.2));
    const layer = (name, col, at) => { const w = buffer(name, B.w * res, B.h * res); w.setTransform(res, 0, 0, res, -B.x * res, -B.y * res); paintWalls(w, p, l.id, col, at); return w.canvas; };
    /* Lo strato si ridisegna solo dove finestre e buchi iniziano o finiscono. */
    const cuts = levelEls(p, l.id).filter(isOpening), low = levelEls(p, l.id).some(e => e.type === 'block' && BLOCKS[e.kind].solid); let side, was;
    for (let k = 0; k < n; k++) { const f = k / n, key = cuts.map(e => +openAt(p, e, f)).join('') + (low && f < LOW_BLOCK ? 'b' : ''); if (key !== was) { side = layer('side', T.side, f); was = key; } v.apply(c, h, wallH * f); c.drawImage(side, B.x, B.y, side.width / res, side.height / res); if (cuts.length) paintGlass(c, p, l.id, f); }
    const top = layer('top', T.wall, n > 0 ? 1 : null); v.apply(c, h, wallH); c.drawImage(top, B.x, B.y, top.width / res, top.height / res);
    if (o.sel) for (const e of levelEls(p, l.id)) if (o.sel.has(e.id)) { v.apply(c, h, wallH); outline(c, e, l.id, v); }
    paintLabels(c, p, l.id, v, T, o, h);
    v.screen(c); const cs = [[B.x, B.y], [B.x + B.w, B.y], [B.x + B.w, B.y + B.h], [B.x, B.y + B.h]].map(q => v.toScreen(...q, h)), lc = cs.reduce((a, b) => b[0] < a[0] ? b : a);
    c.font = `600 ${12 * (o.labelScale || 1)}px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; const tx = Math.max(12, lc[0]); haloText(c, `${o.num ? o.num[l.id] : i + 1}  ${l.name}`, tx, lc[1] - 14, act && !o.export ? '#b79bff' : T.ink, T.bg);
    if (fade) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = l.opacity; ctx.drawImage(c.canvas, 0, 0); ctx.restore(); }
    for (const e of levelEls(p, l.id)) if (e.type === 'stair') { const [lo, hi] = levelIndex(p, e.a.level) < levelIndex(p, e.b.level) ? [e.a, e.b] : [e.b, e.a]; if (lo.level === l.id && shown.some(q => q.id === hi.level)) stairs3D(ctx, e, lo, hi, hs[i], hs[levelIndex(p, hi.level)], v, T, p); }
  });
  /* Congiunzioni sempre leggibili, anche dietro ai livelli superiori */
  v.screen(ctx); const done = new Set();
  for (const l of shown) for (const e of levelEls(p, l.id)) if (e.type === 'stair' && !done.has(e.id) && [e.a, e.b].every(q => shown.some(s => s.id === q.level))) {
    done.add(e.id); const [A, B2] = [e.a, e.b].map(q => v.toScreen(q.x, q.y, hs[levelIndex(p, q.level)])); const col = e.color || ACCENT;
    ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]); trace(ctx, [A, B2]); ctx.stroke(); ctx.setLineDash([]);
    for (const q of [A, B2]) { ctx.beginPath(); ctx.arc(...q, 4, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); }
  }
}
function stairs3D(ctx, e, lo, hi, h0, h1, v, T, p) {
  const run = STAIRS[e.kind].run, dh = h1 - h0, n = clamp(Math.round(dh / .45), 8, 48), fill = e.color || T.stair;
  v.screen(ctx); ctx.lineWidth = 1; ctx.strokeStyle = T.stairInk; ctx.fillStyle = fill; ctx.lineJoin = 'round';
  if (e.kind === 'lift' || e.kind === 'hatch') return;
  const L = dist([lo.x, lo.y], [hi.x, hi.y]) || 1, nx = -(hi.y - lo.y) / L * e.w / 2, ny = (hi.x - lo.x) / L * e.w / 2, at = t => [lo.x + (hi.x - lo.x) * t, lo.y + (hi.y - lo.y) * t];
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, h = h0 + dh * t1; let q;
    if (e.kind === 'spiral') { const a = i * .5, b = a + .5, [x, y] = at(t0), r = e.w / 2; q = [[x, y], [x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(b) * r, y + Math.sin(b) * r]]; }
    else if (run && L > .5) { const [a, b] = [at(t0), at(t1)]; q = [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]; }
    else { const [x, y] = at(t0), r = e.w * .3; q = [[x - r, y - .08], [x + r, y - .08], [x + r, y + .08], [x - r, y + .08]]; }
    trace(ctx, q.map(([x, y]) => v.toScreen(x, y, h)), true); ctx.fill(); ctx.stroke();
  }
}
/* Contorno di selezione, in coordinate di mondo */
function outline(ctx, e, lid, v, col = ACCENT) {
  const z = v.cam.zoom; ctx.save(); ctx.setLineDash([]); ctx.strokeStyle = col; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const both = close => { ctx.globalAlpha = .3; ctx.lineWidth = 7 / z; ctx.stroke(); ctx.globalAlpha = 1; ctx.lineWidth = 2 / z; ctx.stroke(); };
  if (isBox(e)) { trace(ctx, roomPoly(e), true); both(); }
  else if (e.type === 'corridor' || e.type === 'wall' || e.type === 'path') { trace(ctx, e.type === 'path' ? pathLine(e) : e.type === 'corridor' ? corridorLine(e) : e.pts); ctx.globalAlpha = .3; ctx.lineWidth = e.w + 6 / z; ctx.lineJoin = 'miter'; ctx.lineCap = 'butt'; ctx.stroke(); ctx.globalAlpha = 1; ctx.lineWidth = 2 / z; ctx.stroke(); }
  else if (e.type === 'stair' && STAIRS[e.kind].run) { trace(ctx, stairQuad(e), true); both(); }
  else if (e.type === 'stair') { for (const q of stairEnds(e, lid)) { ctx.beginPath(); ctx.rect(q.x - e.w / 2, q.y - e.w / 2, e.w, e.w); both(); } }
  else if (e.type === 'door') { ctx.translate(e.x, e.y); ctx.rotate(e.rot * Math.PI / 180); ctx.beginPath(); ctx.rect(-e.w / 2, -.25, e.w, .5); both(); }
  else if (e.type === 'marker') { ctx.beginPath(); ctx.arc(e.x, e.y, (clamp(z * .42, 7, 13) + 4) / z, 0, 7); both(); }
  else if (e.type === 'text') { const w = textWidth(e); ctx.translate(e.x, e.y); ctx.rotate((e.rot || 0) * Math.PI / 180); ctx.beginPath(); ctx.rect(-w / 2 - .2, -e.size * .7, w + .4, e.size * 1.4); both(); }
  ctx.restore();
}
function textWidth(e) { const c = buffers.measure ||= document.createElement('canvas'), x = c.getContext('2d'); x.font = `600 100px ${FONT}`; return x.measureText(e.name).width / 100 * e.size; }

/* Inquadra i livelli indicati */
function fitCamera(p, lids, W, H, base, pad = 60) {
  const cam = { yaw: 0, pitch: 90, h: 0, spread: 0, ...base }, b = levelBounds(p, lids); if (!b) return { ...cam, x: 0, y: 0, zoom: 28 };
  const hs = levelHeights(p, cam.spread), v = makeView(0, 0, 1, { ...cam, x: 0, y: 0, h: 0, zoom: 1 }), pts = [];
  for (const l of lids) { const h = hs[levelIndex(p, l)]; for (const [x, y] of [[b.x - 1, b.y - 1], [b.x + b.w + 1, b.y - 1], [b.x - 1, b.y + b.h + 1], [b.x + b.w + 1, b.y + b.h + 1]]) pts.push(v.toScreen(x, y, cam.pitch > 89 ? 0 : h), v.toScreen(x, y, cam.pitch > 89 ? 0 : h + 1.5)); }
  const s = boundsOf(pts), zoom = clamp(Math.min((W - pad * 2) / s.w, (H - pad * 2) / s.h), .5, cam.pitch > 89 ? 60 : 200);
  cam.x = b.x + b.w / 2; cam.y = b.y + b.h / 2; const q = v.toScreen(cam.x, cam.y, 0);
  cam.h = cam.pitch > 89 ? 0 : -((s.y + s.h / 2) - q[1]) / v.cp; cam.zoom = zoom; return cam;
}
