'use strict';
/* Generazione di stanze, livelli e set di livelli. Nessun servizio esterno: solo numeri pseudocasuali con un seme, così lo stesso seme dà sempre lo stesso risultato.
   Un livello nasce in tre passi: quali stanze (regole della classe), come si incastrano e si collegano (pianta), che cosa contengono (interni e spawn).
   Se una pianta non rispetta tutte le regole se ne prova un'altra; se nessuna ci riesce si tiene la migliore e si spiega che cosa manca. */

function rng(seed) {
  let a = seed >>> 0; const f = () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.int = (x, y) => y > x ? x + Math.floor(f() * (y - x + 1)) : x; f.pick = l => l[Math.floor(f() * l.length)]; f.chance = p => f() * 100 < p;
  f.shuffle = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = f.int(0, i); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  f.weighted = (l, w = x => x.weight) => { let t = l.reduce((s, x) => s + Math.max(0, w(x)), 0) * f(); if (!l.some(x => w(x) > 0)) return undefined; for (const x of l) if ((t -= Math.max(0, w(x))) < 0) return x; return l.findLast(x => w(x) > 0); };
  return f;
}
const newSeed = () => Math.floor(Math.random() * 1e9);
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const shiftEl = (e, dx, dy) => { if (e.pts && !isBox(e)) e.pts = e.pts.map(([x, y, ...r]) => [x + dx, y + dy, ...r]); else if (e.type === 'stair') for (const k of ['a', 'b']) { e[k].x += dx; e[k].y += dy; } else { e.x += dx; e.y += dy; } return e; };

/* ---------- Stanze disegnate ---------- */
/* Che cosa serve al generatore di una stanza della galleria: ingombro, caselle occupate e uscite. Le porte sul contorno sono le uscite possibili; senza porte vale tutto il contorno. */
function prepLayout(p, cell) {
  const l = p.levels[0].id, els = p.els.filter(e => e.level === l && e.type !== 'stair' && !e.hidden), rooms = els.filter(e => e.type === 'room'); if (!rooms.length) return null;
  const polys = rooms.map(roomPoly), b = boundsOf(polys.flat()), inside = q => polys.some(P => inPoly(q, P)), socks = [], socket = new Set();
  for (const d of els) if (d.type === 'door' && passable(d)) { const [nx, ny] = rotate(0, 1, d.rot * Math.PI / 180), A = inside([d.x + nx * .6, d.y + ny * .6]), B = inside([d.x - nx * .6, d.y - ny * .6]); if (A === B) continue; const s = A ? -1 : 1, v = [nx * s, ny * s]; socks.push({ x: d.x - b.x, y: d.y - b.y, d: DIRS.findIndex(q => q[0] * v[0] + q[1] * v[1] > .7), kind: d.kind }); socket.add(d.id); }
  const W = Math.round(b.w), H = Math.round(b.h), fits = Math.abs(b.w - W) < .01 && Math.abs(b.h - H) < .01 && W % cell.w === 0 && H % cell.h === 0, cells = [];
  if (fits) for (let j = 0; j < H / cell.h; j++) for (let i = 0; i < W / cell.w; i++) if (inside([b.x + (i + .5) * cell.w, b.y + (j + .5) * cell.h])) cells.push([i, j]);
  return { p, els: els.filter(e => !socket.has(e.id)), polys: polys.map(P => P.map(([x, y]) => [x - b.x, y - b.y])), w: b.w, h: b.h, ox: b.x, oy: b.y, cells: cells.length ? cells : null, socks: socks.filter(s => s.d >= 0) };
}
/* Stanze utilizzabili da una classe: le sue o, se non ne ha, quelle dell'antenata più vicina. */
function layoutsFor(w, lib, cls) { for (const c of lineage(w.rooms, cls).reverse()) { const l = lib.filter(x => x.p.cls === c.id); if (l.length) return l; } return []; }

/* ---------- Quali stanze ---------- */
function drawRooms(w, L, rnd, warn) {
  let rules = L.rules.filter(r => classIn(w.rooms, r.cls)); if (!rules.length) { rules = w.rooms.map(c => newRule(c.id, { sub: false })); if (!rules.length) rules = [newRule(null)]; else warn.add(tw`La classe non elenca stanze: uso tutte quelle del progetto.`); }
  const own = new Set(rules.map(r => r.cls)), R = rules.filter(r => rnd.chance(r.chance)).map(r => { const c = resolved(w, 'rooms', r.cls), place = r.place ?? c.place; return { r, place, n: 0, max: r.max ?? (place === 'start' || place === 'end' ? 1 : Infinity) }; });
  const goal = rnd.int(L.roomMin, L.roomMax), out = [], take = x => {
    x.n++; const kids = x.r.sub ? descendants(w.rooms, x.r.cls).filter(c => !own.has(c.id)).map(c => c.id) : [], id = rnd.pick([x.r.cls, ...kids]), c = resolved(w, 'rooms', id);
    out.push({ c, rule: x.r, place: x.r.place ?? c.place, near: x.r.near ?? c.near, cap: ['end', 'deadend'].includes(x.place) ? 1 : x.r.doorMax ?? c.doorMax });
  };
  for (const x of R) while (x.n < Math.min(x.r.min, x.max)) take(x);
  while (out.length < goal) { const x = rnd.weighted(R.filter(x => x.n < x.max && x.place !== 'start' && x.place !== 'end'), x => x.r.weight) || rnd.weighted(R.filter(x => x.n < x.max), x => x.r.weight); if (!x) { warn.add(tw`Le regole permettono solo ${out.length} stanze su ${goal}.`); break; } take(x); }
  return out;
}
const mayTouch = (w, a, b) => [[a, b], [b, a]].every(([x, y]) => !x.near.length || x.near.some(id => isA(w.rooms, y.c.id, id)));
/* Prima l'ingresso, poi le stanze con più uscite, quindi i vicoli ciechi e in fondo la fine. Chi ha vicini obbligati viene dopo di loro. */
function roomOrder(w, list, rnd) {
  const s = list.find(r => r.place === 'start') || rnd.shuffle(list.filter(r => r.place === 'any' && !r.near.length))[0] || list[0], rank = r => r === s ? 0 : r.place === 'end' ? 3 : r.cap === 1 ? 2 : 1;
  return rnd.shuffle(list).map(r => [rank(r) + (r.near.length && rank(r) === 1 ? .5 : 0), r]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
/* Fa crescere la pianta una stanza alla volta. place(r, rooms) la colloca e la collega, o restituisce false: allora si riprova dopo le altre. */
function grow(order, place) { const rooms = []; let wait = order, stuck = 0; while (wait.length && stuck < wait.length) { const r = wait.shift(); if (!rooms.length || wait.length === 0 || !(r.place === 'end' && wait.some(x => x.place !== 'end') && stuck < wait.length) ? place(r, rooms) : false) { rooms.push(r); stuck = 0; } else { wait.push(r); stuck++; } } return { rooms, left: wait }; }

/* ---------- Pianta a caselle ---------- */
function planGrid(w, L, list, lib, rnd) {
  const { w: W, h: H } = w.cell, occ = new Map(), links = [], key = (x, y) => x + ',' + y;
  for (const r of list) {
    const opts = layoutsFor(w, lib, r.c.id).filter(x => x.cells); r.lay = rnd.chance(r.c.drawn) && opts.length ? rnd.pick(opts) : null; r.links = 0; r.depth = 0; r.used = new Set();
    if (r.lay) r.cells = r.lay.cells; else { let c = FOOTPRINTS[r.c.foot.length ? rnd.pick(r.c.foot) : '1x1']; if (c.length === 3) { const fx = rnd() < .5, fy = rnd() < .5; c = c.map(([i, j]) => [fx ? 1 - i : i, fy ? 1 - j : j]); } r.cells = c; }
    const has = new Set(r.cells.map(c => key(...c))); r.edges = r.cells.flatMap(([i, j]) => DIRS.map(([dx, dy], d) => ({ i, j, d, out: !has.has(key(i + dx, j + dy)) }))).filter(e => e.out);
    if (r.lay?.socks.length) r.edges = r.edges.filter(e => r.lay.socks.some(s => { const [dx, dy] = DIRS[e.d], mx = (e.i + .5 + dx / 2) * W, my = (e.j + .5 + dy / 2) * H; return s.d === e.d && Math.abs(dx ? s.x - mx : s.y - my) < .7 && Math.abs(dx ? s.y - my : s.x - mx) < (dx ? H : W) / 2; }));
  }
  const at = (r, e) => [r.gx + e.i, r.gy + e.j], put = (r, x, y) => { r.gx = x; r.gy = y; for (const [i, j] of r.cells) occ.set(key(x + i, y + j), r); };
  const join = (a, ea, b, eb) => { a.links++; b.links++; a.used.add(ea); b.used.add(eb); const [x, y] = at(a, ea), [dx, dy] = DIRS[ea.d]; links.push({ a, b, x: (x + .5 + dx / 2) * W, y: (y + .5 + dy / 2) * H, rot: dx ? 90 : 0 }); };
  const { rooms, left } = grow(roomOrder(w, list, rnd), (r, rooms) => {
    if (!rooms.length) { put(r, 0, 0); return true; } let best = null;
    rooms.forEach((a, n) => {
      if (a.links >= a.cap || !mayTouch(w, a, r)) return;
      for (const ea of a.edges) { if (a.used.has(ea)) continue; const [cx, cy] = at(a, ea), [dx, dy] = DIRS[ea.d], tx = cx + dx, ty = cy + dy; if (occ.has(key(tx, ty))) continue;
        for (const eb of r.edges) {
          if (eb.d !== (ea.d + 2) % 4) continue; const gx = tx - eb.i, gy = ty - eb.j; if (r.cells.some(([i, j]) => occ.has(key(gx + i, gy + j)))) continue;
          /* Una pianta leggibile: poche stanze addossate, ramificazione regolabile, fine lontana dall'inizio. */
          const crowd = r.edges.filter(e => { const [ex, ey] = DIRS[e.d]; return occ.has(key(gx + e.i + ex, gy + e.j + ey)); }).length - 1, s = rnd() * 1.2 + (1 - L.branch / 100) * 3 * (n + 1) / rooms.length - crowd * (.9 - L.loops / 160) + (r.place === 'end' ? a.depth * 3 : 0);
          if (!best || s > best.s) best = { s, a, ea, eb, gx, gy };
        } }
    });
    if (!best) return false; put(r, best.gx, best.gy); r.depth = best.a.depth + 1; join(best.a, best.ea, r, best.eb); return true;
  });
  /* Passaggi in più tra stanze già vicine: creano percorsi ad anello. */
  for (const a of rooms) for (const ea of a.edges) {
    const [cx, cy] = at(a, ea), [dx, dy] = DIRS[ea.d], b = occ.get(key(cx + dx, cy + dy)); if (ea.d === 0 || ea.d === 3 || !b || a.used.has(ea) || a.links >= a.cap || b.links >= b.cap || a.place === 'end' || b.place === 'end' || !mayTouch(w, a, b) || links.some(l => l.a === a && l.b === b || l.a === b && l.b === a) || !rnd.chance(L.loops)) continue;
    const eb = b.edges.find(e => e.d === (ea.d + 2) % 4 && !b.used.has(e) && at(b, e).join() === [cx + dx, cy + dy].join()); if (eb) join(a, ea, b, eb);
  }
  for (const r of rooms) { r.x = r.gx * W; r.y = r.gy * H; r.w = (Math.max(...r.cells.map(c => c[0])) + 1) * W; r.h = (Math.max(...r.cells.map(c => c[1])) + 1) * H; r.outline = cellOutline(r.cells); }
  return { rooms, left, links };
}
/* Contorno di un ingombro, in frazioni del riquadro; null se è un rettangolo pieno. */
function cellOutline(cells) {
  const has = (i, j) => cells.some(c => c[0] === i && c[1] === j), n = Math.max(...cells.map(c => c[0])) + 1, m = Math.max(...cells.map(c => c[1])) + 1; if (cells.length === n * m) return null; const next = new Map();
  for (const [i, j] of cells) { if (!has(i, j - 1)) next.set(i + ',' + j, [i + 1, j]); if (!has(i + 1, j)) next.set(i + 1 + ',' + j, [i + 1, j + 1]); if (!has(i, j + 1)) next.set(i + 1 + ',' + (j + 1), [i, j + 1]); if (!has(i - 1, j)) next.set(i + ',' + (j + 1), [i, j]); }
  const first = [...next.keys()][0], out = []; let q = first.split(',').map(Number); do { out.push(q); q = next.get(q.join()); } while (q && q.join() !== first && out.length < 99);
  return out.filter((q, i) => { const a = out.at(i - 1), b = out[(i + 1) % out.length]; return !(a[0] === q[0] && q[0] === b[0] || a[1] === q[1] && q[1] === b[1]); }).map(([x, y]) => [x / n, y / m]);
}

/* ---------- Pianta libera ---------- */
/* Punto più esterno del contorno lungo una direzione, a una data ascissa (o ordinata) del riquadro. */
function castExit(polys, d, lane) {
  const v = d % 2 === 0, k = v ? 0 : 1, hits = []; for (const P of polys) P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if (a[k] > lane !== b[k] > lane) hits.push(a[1 - k] + (b[1 - k] - a[1 - k]) * (lane - a[k]) / (b[k] - a[k])); });
  if (!hits.length) return null; const t = d === 0 || d === 3 ? Math.min(...hits) : Math.max(...hits); return v ? { x: lane, y: t, d } : { x: t, y: lane, d };
}
function planFree(w, L, list, lib, rnd) {
  const links = [], boxes = [], cw = L.corW, G = [L.gapMin, Math.max(L.gapMin, L.gapMax)];
  for (const r of list) {
    const opts = layoutsFor(w, lib, r.c.id); r.lay = rnd.chance(r.c.drawn) && opts.length ? rnd.pick(opts) : null; r.links = 0; r.depth = 0; r.used = [];
    if (r.lay) { r.w = r.lay.w; r.h = r.lay.h; r.polys = r.lay.polys; } else { r.shape = r.c.shapes.length ? rnd.pick(r.c.shapes) : 'rect'; r.w = rnd.int(r.c.wMin, r.c.wMax); r.h = rnd.int(r.c.hMin, r.c.hMax); if (SHAPES[r.shape].ratio) r.w = r.h = Math.max(4, Math.round((r.w + r.h) / 2)); r.polys = [SHAPES[r.shape].pts.map(([x, y]) => [x * r.w, y * r.h])]; }
  }
  const far = (r, q) => r.used.every(u => dist([u.x, u.y], [q.x, q.y]) > cw + 1);
  const exits = (r, d) => { if (r.lay?.socks.length) return r.lay.socks.filter(s => s.d === d && far(r, s)); const side = d % 2 ? r.h : r.w, m = cw / 2 + .5, n = []; for (let k = 0; k < 3; k++) { const lane = Math.floor(k ? m + rnd() * (side - 2 * m) : side / 2) + .5; if (lane > m - .01 && lane < side - m + .01) { const q = castExit(r.polys, d, lane); if (q && far(r, q)) n.push(q); } } return n; };
  const box = (r, m) => [r.x - m, r.y - m, r.x + r.w + m, r.y + r.h + m], segs = pts => pts.slice(1).map((b, i) => { const a = pts[i], m = cw / 2 + .6; return [Math.min(a[0], b[0]) - m, Math.min(a[1], b[1]) - m, Math.max(a[0], b[0]) + m, Math.max(a[1], b[1]) + m]; });
  const clear = (pts, rooms, a, b) => segs(pts).every(s => rooms.every(o => o === a || o === b || !hits(s, box(o, 0))) && boxes.every(o => !hits(s, o)));
  const join = (a, qa, b, qb, pts) => { a.links++; b.links++; a.used.push(qa); b.used.push(qb); boxes.push(...segs(pts)); links.push({ a, b, pts, ends: [qa.d, qb.d] }); };
  const { rooms, left } = grow(roomOrder(w, list, rnd), (r, rooms) => {
    if (!rooms.length) { r.x = r.y = 0; return true; } let best = null;
    rooms.forEach((a, n) => {
      if (a.links >= a.cap || !mayTouch(w, a, r)) return;
      for (let d = 0; d < 4; d++) for (const qa of exits(a, d)) for (const qb of exits(r, (d + 2) % 4)) {
        const [dx, dy] = DIRS[d], gap = rnd.int(...G), bend = gap >= cw + 2 && rnd() < .35 ? rnd.pick([-1, 1]) * rnd.int(Math.ceil(cw), Math.ceil(cw) + 3) : 0; let x = a.x + qa.x + dx * gap + dy * bend - qb.x, y = a.y + qa.y + dy * gap + dx * bend - qb.y; if (dx) x = Math.round(x); else y = Math.round(y);
        const me = { x, y, w: r.w, h: r.h }, A = [a.x + qa.x, a.y + qa.y], B = [x + qb.x, y + qb.y]; if ((B[0] - A[0]) * dx + (B[1] - A[1]) * dy < 1 || rooms.some(o => hits(box(me, 1), box(o, 0))) || boxes.some(o => hits(box(me, 0), o))) continue;
        const mid = dx ? Math.round(A[0] + B[0]) / 2 : Math.round(A[1] + B[1]) / 2, pts = bend ? (dx ? [A, [mid, A[1]], [mid, B[1]], B] : [A, [A[0], mid], [B[0], mid], B]) : [A, B]; if (!clear(pts, rooms, a, null)) continue;
        /* Punteggio: ramificazione regolabile, pianta raccolta attorno al centro, fine lontana dall'inizio. */
        const s = rnd() * 1.2 + (1 - L.branch / 100) * 3 * (n + 1) / rooms.length - Math.hypot(x + r.w / 2, y + r.h / 2) * .012 + (r.place === 'end' ? a.depth * 3 : 0); if (!best || s > best.s) best = { s, a, qa, qb, x, y, pts };
      }
    });
    if (!best) return false; r.x = best.x; r.y = best.y; r.depth = best.a.depth + 1; join(best.a, best.qa, r, best.qb, best.pts); return true;
  });
  for (const a of rooms) for (const b of rooms) {
    if (a === b || a.links >= a.cap || b.links >= b.cap || a.place === 'end' || b.place === 'end' || !mayTouch(w, a, b) || links.some(l => l.a === a && l.b === b || l.a === b && l.b === a)) continue;
    const d = b.x > a.x + a.w ? 1 : b.y > a.y + a.h ? 2 : -1; if (d < 0 || !rnd.chance(L.loops)) continue; const v = d === 2, k = v ? 'x' : 'y', s = v ? 'w' : 'h', lo = Math.max(a[k], b[k]) + cw / 2 + .5, hi = Math.min(a[k] + a[s], b[k] + b[s]) - cw / 2 - .5;
    for (let t = 0; t < 5 && hi >= lo; t++) {
      const lane = Math.floor(lo + rnd() * (hi - lo)) + .5; if (lane < lo - .01 || lane > hi + .01) continue; const pickEnd = (r, dir) => r.lay?.socks.length ? r.lay.socks.find(q => q.d === dir && Math.abs(r[k] + q[k] - lane) < .01) : castExit(r.polys, dir, lane - r[k]), qa = pickEnd(a, d), qb = pickEnd(b, (d + 2) % 4); if (!qa || !qb || !far(a, qa) || !far(b, qb)) continue;
      const pts = [[a.x + qa.x, a.y + qa.y], [b.x + qb.x, b.y + qb.y]], len = dist(...pts); if (len < 1 || len > G[1] * 3 || !clear(pts, rooms, a, b)) continue; join(a, qa, b, qb, pts); break;
    }
  }
  return { rooms, left, links };
}

/* ---------- Interni ---------- */
/* Caselle calpestabili della stanza, in coordinate di mondo. */
function floorCells(polys) { const b = boundsOf(polys.flat()), out = []; for (let y = Math.floor(b.y); y < b.y + b.h; y++) for (let x = Math.floor(b.x); x < b.x + b.w; x++) { const q = [x + .5, y + .5]; if (polys.some(P => inPoly(q, P) && lineDist(q, P, true) > .49)) out.push(q); } return out; }
/* Caselle raggiungibili dalla prima porta: ferme davanti a tutto ciò che è pieno. */
function reachable(cells, blocked, from) {
  const free = new Map(cells.map(q => [q.join(), q]).filter(([k]) => !blocked.has(k))); if (!free.size) return new Set(); const start = from ? [...free.values()].reduce((a, b) => dist(b, from) < dist(a, from) ? b : a) : [...free.values()][0], seen = new Set([start.join()]), q = [start];
  while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of DIRS) { const k = [x + dx, y + dy].join(); if (free.has(k) && !seen.has(k)) { seen.add(k); q.push(free.get(k)); } } } return seen;
}
const nearCell = (cells, q) => cells.reduce((a, b) => dist(b, q) < dist(a, q) ? b : a);
/* Riempie una stanza con un disegno riconoscibile e simmetrico, poi toglie ostacoli finché ogni porta raggiunge le altre e quasi tutto il pavimento. */
function furnish(c, polys, doors, rnd, keep = []) {
  const cells = floorCells(polys), b = boundsOf(polys.flat()), cx = b.x + b.w / 2, cy = b.y + b.h / 2, has = new Map(cells.map(q => [q.join(), q])); if (!cells.length || !c.density || !c.blocks.length) return { cells, blocked: new Set(), els: [] };
  const ok = q => has.has(q.join()) && doors.every(d => dist(d, q) > 2.3) && keep.every(k => dist(k, q) > 1.6), mirrors = rnd() < .7 ? [[1, 1], [-1, 1], [1, -1], [-1, -1]] : rnd() < .5 ? [[1, 1], [-1, 1]] : [[1, 1], [-1, -1]], goal = cells.length * c.density / 100 * .42;
  const orbit = q => { const out = new Map(); for (const [i, j] of mirrors) { const r = [cx + (q[0] - cx) * i, cy + (q[1] - cy) * j]; if (ok(r)) out.set(r.join(), r); } return [...out.values()]; };
  const style = rnd.pick(c.interior === 'free' ? ['pillars', 'walls', 'mixed'] : ['scatter', 'pillars', 'island', 'corners', 'lanes']), step = rnd.pick([2, 3]), wish = rnd.shuffle(cells).map(q => {
    const dx = Math.abs(q[0] - cx), dy = Math.abs(q[1] - cy), i = Math.floor(dx + .01), j = Math.floor(dy + .01), edge = Math.max(dx / (b.w / 2), dy / (b.h / 2));
    return [{ scatter: rnd(), mixed: rnd(), walls: rnd(), pillars: i % step === 1 && j % 2 === 1 ? -1 : 9, island: Math.hypot(dx, dy * 1.2) + rnd() * .5, corners: -(dx / b.w + dy / b.h) * 4 + rnd() * .4, lanes: j % 2 === 1 && edge < .8 ? i % 5 === 4 ? 9 : -1 : 9 }[style], q];
  }).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  let groups = [], used = new Set(), n = 0; const kinds = rnd.shuffle(c.blocks).slice(0, 2);
  if (c.interior === 'free' && style !== 'pillars') for (let t = 0; t < 3 + c.density / 20 && n < goal; t++) {
    /* Tramezzi: partono dal contorno e si fermano prima del centro. */
    const q = rnd.pick(cells), v = rnd() < .5, len = rnd.int(2, Math.max(2, Math.floor((v ? b.h : b.w) / 3))), line = []; for (let k = 0; k < len; k++) { const p = v ? [q[0], q[1] + k] : [q[0] + k, q[1]]; if (!ok(p) || used.has(p.join())) break; line.push(p); } if (line.length < 2) continue;
    line.forEach(p => used.add(p.join())); n += line.length; groups.push({ cells: line, wall: 1 });
  }
  if (style !== 'walls') for (const q of wish) { if (n >= goal) break; const o = orbit(q).filter(p => !used.has(p.join())); if (!o.length) continue; o.forEach(p => used.add(p.join())); n += o.length; groups.push({ cells: o, kind: rnd() < .75 ? kinds[0] : kinds.at(-1), round: c.interior === 'free' }); }
  const from = doors[0] || [cx, cy]; for (;;) {
    const blocked = new Set(groups.filter(g => g.wall || !BLOCKS[g.kind].pass).flatMap(g => g.cells.map(q => q.join()))), seen = reachable(cells, blocked, from), open = cells.length - blocked.size, good = doors.every(d => seen.has(nearCell(cells, d).join())) && seen.size >= open;
    if (good || !groups.length) { const taken = new Set(groups.flatMap(g => g.cells.map(q => q.join()))); return { cells: cells.filter(q => !taken.has(q.join())), blocked, els: groups.flatMap(g => blockEls(g)) }; }
    /* Prima si tolgono gli ostacoli che chiudono una zona irraggiungibile. */
    const shut = cells.filter(q => !seen.has(q.join()) && !blocked.has(q.join())), bad = groups.filter(g => (g.wall || !BLOCKS[g.kind].pass) && g.cells.some(q => shut.some(s => dist(s, q) < 1.1))); const gone = rnd.pick(bad.length ? bad : groups); groups = groups.filter(g => g !== gone);
  }
}
/* Oggetti della mappa per un gruppo di caselle; quelle affiancate diventano un blocco solo. */
function blockEls(g) {
  if (g.wall) { const a = g.cells[0], b = g.cells.at(-1); return [{ type: 'wall', name: TYPES.wall, pts: [a, b], w: .4 }]; } const kind = g.kind, name = BLOCKS[kind].label;
  if (g.round && BLOCKS[kind].solid) return g.cells.map(q => ({ type: 'block', kind, name, shape: 'circle', x: q[0] - .45, y: q[1] - .45, w: .9, h: .9 }));
  return g.cells.map(q => ({ type: 'block', kind, name, shape: 'rect', x: q[0] - .5, y: q[1] - .5, w: 1, h: 1 }));
}
function mergeBlocks(els) {
  const flat = els.filter(e => e.type === 'block' && e.shape === 'rect').sort((a, b) => a.kind.localeCompare(b.kind) || a.y - b.y || a.x - b.x), out = []; for (const e of flat) { const l = out.at(-1); if (l && l.kind === e.kind && l.y === e.y && Math.abs(l.x + l.w - e.x) < .01) l.w += e.w; else out.push({ ...e }); }
  return [...els.filter(e => !flat.includes(e)), ...out];
}
/* Sceglie n caselle lontane dalle porte e tra loro. */
function spread(cells, n, away, rnd, min = 3) {
  const out = [], pool = cells.filter(q => away.every(d => dist(d, q) >= min)), src = pool.length >= n ? pool : cells, has = new Set(cells.map(String)), tight = q => DIRS.some(([x, y]) => !has.has([q[0] + x, q[1] + y].join())) ? 6 : 0; while (out.length < n && out.length < src.length) { let best = null, bs = -9; for (let k = 0; k < 14; k++) { const q = rnd.pick(src); if (out.includes(q)) continue; const s = Math.min(9, ...out.map(o => dist(o, q)), ...away.map(o => dist(o, q) * .8)) - tight(q); if (s > bs) { bs = s; best = q; } } if (!best) best = src.find(q => !out.includes(q)); out.push(best); } return out;
}

/* ---------- Livello ---------- */
const marker = (kind, name, q, own = {}, asset) => ({ type: 'marker', kind, name: name || MARKERS[kind].label, x: q[0], y: q[1], ...own, ann: { ...newAnn(), ...(asset && { asset }) } });
/* Estrae ciò che un punto di spawn produce; con roll spento il punto resta, da risolvere nel gioco. */
function rollSpawn(s, kind, q, rnd) {
  if (!rnd.chance(s.chance) || !s.list.length) return []; const n = rnd.int(s.min, s.max), out = kind === 'spawnEnemy' ? 'enemy' : 'item';
  return Array.from({ length: n }, (_, i) => { const r = rnd.weighted(s.list) || s.list[0], a = i * 2.4, k = i ? .7 : 0; return marker(out, r.name, [q[0] + Math.cos(a) * k, q[1] + Math.sin(a) * k], {}, r.asset); });
}
const libraryOf = (w, maps) => maps.filter(p => p.role === 'room' && p.world === w.id).map(p => prepLayout(p, w.cell)).filter(Boolean);
/* Restituisce { map, warnings }. o: name, roll (estrae subito nemici e oggetti), set. */
function genLevel(w, cls, seed, maps = [], o = {}) {
  geo.clear(); const roll = o.roll !== false, L = resolved(w, 'levels', cls), warn = new Set(), rnd = rng(seed), lib = libraryOf(w, maps), list = drawRooms(w, L, rnd, warn); let plan = null;
  for (let t = 0; t < 40; t++) { const q = (L.layout === 'free' ? planFree : planGrid)(w, L, list.map(r => ({ ...r })), lib, rnd); if (!plan || q.left.length < plan.left.length) plan = q; if (!plan.left.length) break; }
  if (plan.left.length) warn.add(tw`Non ho trovato posto per: ${[...new Set(plan.left.map(r => r.c.name))].join(', ')}. Controlla vicini ammessi e uscite massime.`);
  const p = newProject(o.name || L.name || tw`Livello`), lid = p.levels[0].id, E = [], names = {}, add = e => { const x = { id: uid(), level: lid, color: null, rot: 0, ann: newAnn(), ...e }; E.push(x); return x; };
  p.levels[0].name = p.name; Object.assign(p, { role: 'level', origin: 'gen', cls: cls || undefined, seed, layout: L.layout, world: w.id, ...(o.set && { set: o.set }) });
  const { rooms, links } = plan, total = {}; for (const r of rooms) total[r.c.name] = (total[r.c.name] || 0) + 1;
  const first = rooms.find(r => r.place === 'start') || rooms[0], deep = r => r.depth * 10 - r.links, last = rooms.find(r => r.place === 'end') || rooms.filter(r => r !== first).sort((a, b) => deep(b) - deep(a))[0] || first;
  /* Porte e corridoi */
  const RANK = ['open', 'door', 'double', 'gate', 'locked', 'secret'], mouths = new Map(rooms.map(r => [r, []])), door = (kind, x, y, rot) => add({ type: 'door', kind, name: DOORS[kind], x, y, rot, w: Math.min(kind === 'double' ? 2.5 : 1.5, L.layout === 'free' ? L.corW : 9) });
  for (const l of links) {
    if (!l.pts) { const kind = [l.a, l.b].map(r => r.c.door).sort((a, b) => RANK.indexOf(b) - RANK.indexOf(a))[0]; door(kind, l.x, l.y, l.rot); for (const r of [l.a, l.b]) mouths.get(r).push([l.x, l.y]); }
    else { add({ type: 'corridor', name: TYPES.corridor, pts: l.pts, w: L.corW }); [l.a, l.b].forEach((r, i) => { const q = l.pts[i ? l.pts.length - 1 : 0], square = r.lay || ['rect', 'square', 'cross', 'L', 'T'].includes(r.shape); mouths.get(r).push(q); if (r.c.door !== 'open' && (square || r.c.door !== 'door')) door(r.c.door, q[0], q[1], l.ends[i] % 2 ? 90 : 0); }); }
  }
  const out = [];
  for (const r of rooms) {
    const c = r.c, n = names[c.name] = (names[c.name] || 0) + 1, name = (c.name || TYPES.room) + (total[c.name] > 1 ? ' ' + n : ''), D = mouths.get(r), info = { r, spawns: false }; let polys, cells;
    if (r.lay) {
      const dx = r.x - r.lay.ox, dy = r.y - r.lay.oy, blocked = new Set(); let main = null, area = -1; polys = r.lay.polys.map(P => P.map(([x, y]) => [x + r.x, y + r.y])); cells = floorCells(polys); const tags = new Map(r.lay.p.assets.map(a => [a.tag, a.name]));
      for (const s of r.lay.els) {
        const e = shiftEl(clone(s), dx, dy); delete e.seq; mapTexts(e, t => replaceTags(t, x => tags.has(x) ? '@' + addAsset(p, tags.get(x), x).tag : null)); e.id = uid(); e.level = lid;
        if (isSpawn(e)) { info.spawns = true; if (roll) { rollSpawn(e.spawn, e.kind, [e.x, e.y], rnd).forEach(m => add(m)); continue; } }
        if (e.type === 'room') { if (c.id) e.cls = c.id; if (e.w * e.h > area) { area = e.w * e.h; main = e; } if (!e.color) e.color = c.color; }
        if (e.type === 'block' && !BLOCKS[e.kind].pass) { const P = roomPoly(e); for (const q of cells) if (inPoly(q, P)) blocked.add(q.join()); } if (e.type === 'wall') for (const q of cells) if (lineDist(q, e.pts) < .5) blocked.add(q.join());
        E.push(e);
      }
      main.name = name; main.lay = r.lay.p.id; info.el = main; const seen = reachable(cells, blocked, D[0]); if (D.some(d => !seen.has(nearCell(cells, d).join()))) warn.add(tw`In “${r.lay.p.name}” gli ostacoli chiudono un’uscita.`); cells = cells.filter(q => seen.has(q.join()));
    } else {
      const free = r.shape && r.shape !== 'rect' ? { shape: r.shape } : r.outline ? { shape: 'free', pts: r.outline } : { shape: 'rect' };
      info.el = add({ type: 'room', name, ...free, x: r.x, y: r.y, w: r.w, h: r.h, color: c.color, ...(c.id && { cls: c.id }) }); polys = [roomPoly(info.el)]; const mid = [r.x + r.w / 2, r.y + r.h / 2], f = furnish(c, polys, D, rnd, r === first || r === last ? [mid] : []); mergeBlocks(f.els).forEach(add); cells = f.cells;
    }
    const solid = E.filter(e => e.type === 'marker').map(e => [e.x, e.y]); info.cells = cells.filter(q => solid.every(s => dist(s, q) > .9)); info.doors = D; out.push(info);
  }
  const place = (i, q) => { i.cells = i.cells.filter(c => dist(c, q) > .9); }, center = i => { const e = i.el, m = [e.x + e.w / 2, e.y + e.h / 2]; return i.cells.length ? nearCell(i.cells, m) : m; };
  const A = out.find(i => i.r === first), Z = out.find(i => i.r === last); if (A) { const q = center(A); add(marker('start', '', q)); place(A, q); } if (Z && Z !== A) { const q = center(Z); add(marker('exit', '', q)); place(Z, q); }
  const tag = r => r.asset ? { ...r, asset: '@' + addAsset(p, r.asset).tag } : r;
  const drop = (i, x, q) => { if (roll) { add(marker('item', x.name, q, {}, tag(x).asset)); } else add(marker('spawnItem', '', q, { spawn: { chance: x.sure ? 100 : x.chance, min: 1, max: 1, list: [{ name: x.name, weight: 1, ...(x.asset && { asset: tag(x).asset }) }] } })); place(i, q); };
  /* Quante unità: il minimo sempre, le altre una per una con la loro probabilità. */
  const units = x => Array.from({ length: x.max }, (_, k) => ({ ...x, sure: k < x.min })).filter(u => u.sure || !roll || rnd.chance(x.chance));
  for (const i of out) {
    const c = i.r.c, pool = (c.enemies.length ? c.enemies : L.enemies).filter(x => x.name), calm = i.r === first && !c.enemies.length;
    if (!i.spawns && pool.length && !calm) { const n = Math.round(rnd.int(c.eMin, c.eMax) * L.eMul * i.r.rule.eMul); for (const q of spread(i.cells, n, i.doors, rnd)) { const s = newSpawn(pool.map(tag)); if (roll) rollSpawn(s, 'spawnEnemy', q, rnd).forEach(m => add(m)); else add(marker('spawnEnemy', '', q, { spawn: s })); place(i, q); } }
    if (!i.spawns) for (const x of c.items) if (x.name) for (const u of units(x)) { const q = spread(i.cells, 1, i.doors, rnd, 2)[0]; if (q) drop(i, u, q); }
  }
  for (const x of L.items) if (x.name) for (const u of units(x)) { const S = out.filter(i => i.cells.length && i !== A), i = rnd.pick(S.length ? S : out); const q = i && spread(i.cells, 1, i.doors, rnd, 2)[0]; if (q) drop(i, u, q); }
  p.els = E; ensureSeq(p); geo.clear(); return { map: p, warnings: [...warn] };
}

/* Una stanza per la galleria. grid: misura a caselle del progetto; altrimenti misure e forme libere della classe. Restano i punti di spawn, non le estrazioni. */
function genRoom(w, cls, seed, o = {}) {
  geo.clear(); const c = resolved(w, 'rooms', cls), rnd = rng(seed), p = newProject(o.name || c.name || TYPES.room), lid = p.levels[0].id, add = e => p.els.push({ id: uid(), level: lid, color: null, rot: 0, ann: newAnn(), ...e }), grid = o.layout !== 'free'; let box;
  p.levels[0].name = p.name; Object.assign(p, { role: 'room', origin: 'gen', cls: cls || undefined, seed, layout: grid ? 'grid' : 'free', world: w.id });
  if (grid) { let cells = FOOTPRINTS[c.foot.length ? rnd.pick(c.foot) : '1x1']; if (cells.length === 3) { const fx = rnd() < .5, fy = rnd() < .5; cells = cells.map(([i, j]) => [fx ? 1 - i : i, fy ? 1 - j : j]); } const pts = cellOutline(cells); box = { cells, shape: pts ? 'free' : 'rect', ...(pts && { pts }), x: 0, y: 0, w: (Math.max(...cells.map(q => q[0])) + 1) * w.cell.w, h: (Math.max(...cells.map(q => q[1])) + 1) * w.cell.h }; }
  else { const shape = c.shapes.length ? rnd.pick(c.shapes) : 'rect'; let W = rnd.int(c.wMin, c.wMax), H = rnd.int(c.hMin, c.hMax); if (SHAPES[shape].ratio) W = H = Math.round((W + H) / 2); box = { shape, x: 0, y: 0, w: W, h: H }; }
  const { cells, ...geom } = box; add({ type: 'room', name: p.name, ...geom, color: c.color, ...(cls && { cls }) }); const poly = roomPoly(p.els[0]);
  /* Ogni possibile uscita resta libera, qualunque sia quella che il livello userà. */
  const key = (cells || []).map(String), doors = grid ? cells.flatMap(([i, j]) => DIRS.filter(([x, y]) => !key.includes([i + x, j + y].join())).map(([x, y]) => [(i + .5 + x / 2) * w.cell.w, (j + .5 + y / 2) * w.cell.h])) : [0, 1, 2, 3].map(d => castExit([poly], d, (d % 2 ? box.h : box.w) / 2)).filter(Boolean).map(q => [q.x, q.y]);
  const f = furnish(c, [poly], doors, rnd); mergeBlocks(f.els).forEach(add); let free = f.cells; const tag = r => r.asset ? { ...r, asset: '@' + addAsset(p, r.asset).tag } : r, pool = c.enemies.filter(x => x.name).map(tag);
  if (pool.length) for (const q of spread(free, rnd.int(c.eMin, c.eMax), doors, rnd)) { add(marker('spawnEnemy', '', q, { spawn: newSpawn(clone(pool)) })); free = free.filter(x => dist(x, q) > .9); }
  for (const x of c.items) if (x.name) for (let k = 0; k < x.max; k++) { const q = spread(free, 1, doors, rnd, 2)[0]; if (!q) break; add(marker('spawnItem', '', q, { spawn: { ...newSpawn([{ name: x.name, weight: 1, ...(x.asset && { asset: tag(x).asset }) }]), chance: k < x.min ? 100 : x.chance } })); free = free.filter(y => dist(y, q) > .9); }
  ensureSeq(p); geo.clear(); return p;
}

/* ---------- Set di livelli ---------- */
/* Percorre il grafo: estrae i collegamenti incerti, ripete i nodi quanto richiesto e genera un livello per ogni classe raggiunta. Le mappe uniche restano quelle disegnate. */
function genSet(w, seed, maps, o = {}) {
  const rnd = rng(seed), set = { id: uid(), name: o.name || tw`Set ${w.sets.length + 1}`, seed, nodes: [], links: [] }, G = { nodes: w.graph.nodes, links: w.graph.links.filter(l => rnd.chance(l.chance)) }, first = new Map(), last = new Map(), made = [], warnings = [];
  const starts = startNodes(w.graph), live = graphDepth({ nodes: G.nodes.map(n => ({ ...n, start: starts.includes(n) })), links: G.links }), nodes = G.nodes.filter(n => live.has(n.id)), total = {}, count = {}; const jobs = nodes.flatMap(n => { const k = n.map ? 1 : rnd.int(n.min, n.max), name = n.map ? '' : classIn(w.levels, n.cls)?.name; if (name) total[name] = (total[name] || 0) + k; return Array.from({ length: k }, (_, i) => ({ n, i, k, name, seed: Math.floor(rnd() * 1e9) })); });
  for (const { n, i, k, name, seed: s } of jobs) {
    let map = n.map; if (!map) { const c = count[name] = (count[name] || 0) + 1, r = genLevel(w, n.cls, s, maps, { roll: o.roll, set: set.id, name: name + (total[name] > 1 ? ' ' + c : '') }); made.push(r.map); map = r.map.id; for (const t of r.warnings) warnings.push(`${r.map.name}: ${t}`); }
    const x = { id: uid(), node: n.id, map, x: 0, y: 0, ...(starts.includes(n) && !i && { start: true }) }; set.nodes.push(x); if (!i) first.set(n.id, x.id); else set.links.push(newLink(last.get(n.id), x.id, { kind: 'one' })); last.set(n.id, x.id);
  }
  for (const l of G.links) if (first.has(l.a) && first.has(l.b)) set.links.push(newLink(last.get(l.a), first.get(l.b), { kind: l.kind, name: l.name })); arrangeGraph(set); return { set, maps: made, warnings };
}
/* Copia una stanza di un livello in una mappa a sé, con tutto ciò che contiene e le porte sul suo contorno. */
function roomFromLevel(w, src, room) {
  geo.clear(); const P = roomPoly(room), b = boundsOf(P), p = newProject(room.name), lid = p.levels[0].id, tags = new Map(src.assets.map(a => [a.tag, a.name]));
  const inside = e => e === room || e.type === 'door' ? e === room || lineDist([e.x, e.y], P, true) < .3 : isBox(e) ? e.type !== 'room' && roomPoly(e).every(q => inPoly(q, P) || lineDist(q, P, true) < .3) : e.type === 'marker' || e.type === 'text' ? inPoly([e.x, e.y], P) : ['wall', 'path'].includes(e.type) && e.pts.every(q => inPoly(q, P) || lineDist(q, P, true) < .3);
  p.els = src.els.filter(e => e.level === room.level && e.type !== 'stair' && inside(e)).map(s => { const e = shiftEl(clone(s), -b.x, -b.y); mapTexts(e, t => replaceTags(t, x => tags.has(x) ? '@' + addAsset(p, tags.get(x), x).tag : null)); delete e.lay; return Object.assign(e, { id: uid(), level: lid, seq: 0 }); });
  p.levels[0].name = p.name; Object.assign(p, { role: 'room', cls: room.cls, layout: Math.abs(b.w % w.cell.w) < .01 && Math.abs(b.h % w.cell.h) < .01 ? 'grid' : 'free', world: w.id }); ensureSeq(p); geo.clear(); return p;
}
