'use strict';
/* Interfaccia: stato, strumenti, pannelli. */
const $ = s => document.querySelector(s);
const cv = $('#cv'), ctx = cv.getContext('2d'), stage = $('#stage');
const KEY = 'dedalo.v1';
const S = {
  open: [], cur: null, sel: new Set(), tool: 'select', mode: 'plan', edit: null, draft: null, drag: null, hover: null, clip: null, space: false, q: '', closed: new Set(), rename: null, anim: 0,
  opt: { shape: 'rect', width: 2, wall: .25, stair: 'stairs', dest: 'down', stairW: 2, marker: 'enemy', door: 'door', opening: 'window', openingW: 1.5, smooth: true, area: 'water', areaDraw: 'free', areaSmooth: true, path: 'road', pathDraw: 'free', pathSmooth: true, pathW: 2, snap: .5, keep: false },
  ui: {}, hist: {}
};
const P = () => S.open.find(p => p.id === S.cur), U = () => S.ui[S.cur] ||= { active: P().levels.at(-1).id, plan: null, iso: null };
const lvl = () => P().levels.find(l => l.id === U().active) || P().levels[0], byId = id => P().els.find(e => e.id === id), selEls = () => P().els.filter(e => S.sel.has(e.id));
const cam = () => U()[S.mode], usable = e => !e.locked && !e.hidden;

/* ---------- Salvataggio e cronologia ---------- */
const store = {
  get(k, f) { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } },
  set(k, v) { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch { toast('Spazio del browser esaurito: salva la mappa su file.'); return false; } }
};
const index = () => store.get(KEY + '.index', []);
function saveOpen() { store.set(KEY + '.open', { open: S.open.map(p => p.id), cur: S.cur, opt: S.opt }); }
function saveProject(p, json) { store.set(KEY + '.p.' + p.id, json || JSON.stringify(p)); store.set(KEY + '.index', [{ id: p.id, name: p.name, t: Date.now() }, ...index().filter(x => x.id !== p.id)]); }
function commit() {
  const p = P(); ensureSeq(p); const j = JSON.stringify(p), h = S.hist[p.id]; if (h.a[h.i] === j) return;
  h.a.length = h.i + 1; h.a.push(j); if (h.a.length > 120) h.a.shift(); h.i = h.a.length - 1; saveProject(p, j); syncBar();
}
function travel(d) {
  const h = S.hist[S.cur]; if (!h.a[h.i + d]) return; h.i += d; cancelDraft(); S.open[S.open.findIndex(p => p.id === S.cur)] = JSON.parse(h.a[h.i]); fixState(); saveProject(P(), h.a[h.i]); changed();
}
function fixState() { const p = P(); if (!p.levels.some(l => l.id === U().active)) U().active = p.levels.at(-1).id; for (const id of [...S.sel]) if (!byId(id)) S.sel.delete(id); if (S.edit && !byId(S.edit)) S.edit = null; }
function changed(light) { geo.clear(); draw(); if (!light) refresh(); }
function done() { commit(); changed(); }
function openProject(p) {
  if (!S.open.some(x => x.id === p.id)) { ensureSeq(p); S.open.push(p); S.hist[p.id] = { a: [JSON.stringify(p)], i: 0 }; }
  switchTo(p.id);
}
function switchTo(id) { cancelDraft(); S.cur = id; S.sel.clear(); S.edit = null; geo.clear(); U(); if (!U().plan) fit(); if (S.mode === 'iso' && !U().iso) U().iso = isoFit(); saveOpen(); changed(); }
function closeProject(id) {
  const i = S.open.findIndex(p => p.id === id); S.open.splice(i, 1); if (!S.open.length) return createProject();
  if (S.cur === id) switchTo(S.open[Math.max(0, i - 1)].id); else { saveOpen(); refresh(); }
}
function createProject() { const names = new Set(index().map(x => x.name)); let n = 1; while (names.has(`Mappa ${n}`)) n++; const p = newProject(`Mappa ${n}`); saveProject(p); setMode('plan', true); openProject(p); }
function deleteProject(id, name) {
  confirmBox('Eliminare la mappa?', `“${name}” verrà rimossa da questo browser. L'operazione non si può annullare; i file già salvati o esportati restano.`, 'Elimina mappa', () => {
    localStorage.removeItem(KEY + '.p.' + id); store.set(KEY + '.index', index().filter(x => x.id !== id)); if (S.open.some(p => p.id === id)) closeProject(id);
  });
}
async function importFile(f) {
  try {
    const p = sanitizeProject(JSON.parse(await f.text()));
    if (index().some(x => x.id === p.id) || S.open.some(x => x.id === p.id)) { p.id = uid(); p.name += ' (importata)'; }
    saveProject(p); openProject(p); toast(`“${p.name}” aperta.`);
  } catch (e) { toast(e instanceof SyntaxError ? 'Il file non è leggibile: serve un file .dedalo.json.' : e.message); }
}
const saveFile = () => { download(new Blob([projectJson(P())], { type: 'application/json' }), slug(P().name) + '.dedalo.json'); toast('File della mappa pronto.'); };

/* ---------- Avvisi, menu, finestre ---------- */
let toastT; function toast(s, act, fn) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(s)}</span>`; if (act) { const b = document.createElement('button'); b.textContent = act; b.onclick = () => { t.classList.remove('on'); fn(); }; t.append(b); }
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), act ? 6000 : 3200);
}
const lastPtr = { x: 200, y: 200 }; addEventListener('contextmenu', e => { lastPtr.x = e.clientX; lastPtr.y = e.clientY; }, true);
let menuBack; function menu(x, y, items, from) {
  const m = $('#menu'); m.innerHTML = ''; menuBack = from || null;
  for (const it of items.filter(Boolean)) {
    if (it === '-') { m.append(document.createElement('hr')); continue; }
    if (it.head) { const h = document.createElement('h4'); h.textContent = it.head; m.append(h); continue; }
    const b = document.createElement('button'); b.role = it.on === undefined ? 'menuitem' : 'menuitemcheckbox'; if (it.on !== undefined) b.ariaChecked = it.on; b.disabled = !!it.off; if (it.danger) b.className = 'danger';
    b.innerHTML = `${it.on !== undefined ? `<span style="width:14px">${it.on ? icon('check', 14) : ''}</span>` : it.icon ? icon(it.icon, 14) : ''}<span class="nm">${esc(it.t)}</span>${it.k ? `<kbd>${keys(it.k)}</kbd>` : ''}`;
    b.onclick = () => { closeMenu(); it.fn(); }; m.append(b);
  }
  m.hidden = false; const r = m.getBoundingClientRect(); m.style.left = clamp(x, 6, Math.max(6, innerWidth - r.width - 6)) + 'px'; m.style.top = clamp(y, 6, Math.max(6, innerHeight - r.height - 6)) + 'px'; m.querySelector('button:not(:disabled)')?.focus();
}
const menuAt = (el, items) => { const r = el.getBoundingClientRect(); menu(r.left, r.bottom + 4, items, el); };
function closeMenu() { if ($('#menu').hidden) return false; $('#menu').hidden = true; menuBack?.focus?.(); return true; }
addEventListener('pointerdown', e => { if (!e.target.closest('#menu')) $('#menu').hidden = true; }, true);
$('#menu').addEventListener('keydown', e => {
  const b = [...$('#menu').querySelectorAll('button:not(:disabled)')], i = b.indexOf(document.activeElement); e.stopPropagation();
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); b[(i + (e.key === 'ArrowDown' ? 1 : -1) + b.length) % b.length].focus(); }
  if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); closeMenu(); }
});
const dlg = $('#dlg');
function dialog(title, body, foot) {
  dlg.innerHTML = `<div class="dh"><h2>${esc(title)}</h2><button class="ib" data-x aria-label="Chiudi">${icon('x')}</button></div><div class="db">${body}</div>${foot ? `<div class="df">${foot}</div>` : ''}`;
  dlg.querySelectorAll('[data-x]').forEach(b => b.onclick = () => dlg.close()); dlg.showModal();
}
function confirmBox(t, s, ok, fn) { dialog(t, `<p>${esc(s)}</p>`, `<button class="soft" data-x>Annulla</button><button class="soft danger" id="ok">${esc(ok)}</button>`); $('#ok').onclick = () => { dlg.close(); fn(); }; }

/* ---------- Camera e disegno ---------- */
let VW = 800, VH = 600, raf = 0;
const view = () => makeView(VW, VH, devicePixelRatio || 1, cam());
const isoFit = (base = {}) => { const p = P(), v = p.levels.filter(l => l.visible).map(l => l.id), o = U().iso; return fitCamera(p, v.length ? v : p.levels.map(l => l.id), VW, VH, { yaw: o?.yaw ?? -45, pitch: o?.pitch ?? 32, spread: o?.spread ?? 14, walls: o?.walls ?? 1.1, ...base }, 70); };
function fit() { if (S.mode === 'iso') U().iso = isoFit(); else U().plan = fitCamera(P(), [lvl().id], VW, VH, {}, 80); draw(); syncBar(); }
function draw() { if (!raf) raf = requestAnimationFrame(paint); }
function paint() {
  raf = 0; const p = P(); if (!p || !cam()) return; const v = view(), T = THEMES[p.settings.theme], L = lvl();
  renderView(ctx, p, v, { active: L.id, ghosts: true, grid: p.settings.grid, names: p.settings.names, labels: p.settings.labels, markers: p.settings.markers, codes: false, sel: S.sel });
  if (v.plan) {
    v.apply(ctx); const boxes = S.sel.size > 1;
    if (L.visible) for (const e of selEls()) if (onLevel(e, L.id)) outline(ctx, e, L.id, v);
    if (S.hover && !S.sel.has(S.hover) && S.tool === 'select' && !S.drag) { const e = byId(S.hover); if (e && onLevel(e, L.id)) { ctx.globalAlpha = .55; outline(ctx, e, L.id, v, '#cdbcff'); ctx.globalAlpha = 1; } }
    paintDraft(v, T); if (!boxes) paintHandles(v);
  }
  gizmo(v); $('#zoom').textContent = Math.round(cam().zoom / 32 * 100) + '%';
}
function dimension(v, x, y, s) { v.screen(ctx); ctx.font = `600 11px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const w = ctx.measureText(s).width + 14, [a, b] = v.toScreen(x, y); ctx.fillStyle = ACCENT; ctx.beginPath(); ctx.roundRect(a - w / 2, b + 9, w, 20, 5); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(s, a, b + 19.5); }
function paintDraft(v, T) {
  const d = S.draft, g = S.drag, p = P(), z = v.cam.zoom; ctx.setLineDash([]);
  if (g?.k === 'marquee') { v.screen(ctx); const [a, b] = v.toScreen(...g.w0), [c, e] = v.toScreen(...g.w); ctx.fillStyle = 'rgba(143,92,255,.14)'; ctx.strokeStyle = ACCENT; ctx.lineWidth = 1; ctx.fillRect(a, b, c - a, e - b); ctx.strokeRect(a, b, c - a, e - b); }
  if (g && ['resize', 'move', 'rotate'].includes(g.k) && S.sel.size === 1) { const e = selEls()[0]; if (isBox(e) && g.k !== 'move') { const b = boundsOf(roomPoly(e)); dimension(v, b.x + b.w / 2, b.y + b.h, g.k === 'rotate' ? `${Math.round(e.rot)}°` : sizeLabel(p, e.w, e.h)); } }
  if (g?.k === 'rad') { const c = cornerAt(g.el.pts, g.i); if (c) dimension(v, ...g.el.pts[g.i].slice(0, 2), c.r > 0 ? `Raggio ${num(c.r * p.settings.metres)} m` : 'Angolo vivo'); }
  if (!d) {
    const w = S.pointer; if (!w || S.drag) return; v.apply(ctx);
    if (S.tool === 'door' || S.tool === 'opening') { const n = doorSpot(w), k = S.tool === 'opening' ? S.opt.openingW : 1.5; ctx.save(); ctx.translate(...n.q); ctx.rotate(n.rot * Math.PI / 180); ctx.fillStyle = ACCENT; ctx.globalAlpha = n.d < 1 ? .9 : .4; ctx.fillRect(-k / 2, -.18, k, .36); ctx.restore(); }
    else if (S.tool === 'marker' || S.tool === 'note') { v.screen(ctx); ctx.globalAlpha = .6; drawMarker(ctx, { kind: S.tool === 'note' ? 'note' : S.opt.marker }, ...v.toScreen(...snap(w)), 11, T); ctx.globalAlpha = 1; }
    else if (S.tool !== 'select' && S.tool !== 'hand') { const [x, y] = v.toScreen(...snap(w)); v.screen(ctx); ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 7); ctx.fillStyle = ACCENT; ctx.fill(); }
    return;
  }
  v.apply(ctx); ctx.strokeStyle = ACCENT; ctx.fillStyle = 'rgba(143,92,255,.22)'; ctx.lineWidth = 2 / z; ctx.lineJoin = 'round';
  if (d.k === 'box') { trace(ctx, toWorld(d, SHAPES[boxShape()].pts), true); ctx.fill(); ctx.stroke(); dimension(v, d.x + d.w / 2, d.y + d.h, sizeLabel(p, d.w, d.h)); }
  if (d.k === 'free') { trace(ctx, d.pts, !d.w); if (d.w) { ctx.lineWidth = d.w; ctx.strokeStyle = 'rgba(143,92,255,.35)'; ctx.stroke(); ctx.lineWidth = 2 / z; ctx.strokeStyle = ACCENT; } else ctx.fill(); ctx.stroke(); }
  if (d.k === 'pen') { const P2 = [...d.pts, d.cur]; trace(ctx, d.smooth && P2.length > 2 ? smoothClosed(P2) : P2, P2.length > 2); ctx.fill(); ctx.stroke(); v.screen(ctx); d.pts.forEach((q, i) => knob(...v.toScreen(...q), i ? 3.5 : 5.5)); dimension(v, ...d.cur, `${num(dist(d.pts.at(-1), d.cur) * p.settings.metres)} m`); }
  if (d.k === 'line') { const P2 = [...d.pts, d.cur]; trace(ctx, d.smooth && P2.length > 2 ? smoothOpen(P2) : P2); ctx.lineWidth = d.w; ctx.lineJoin = 'miter'; ctx.strokeStyle = 'rgba(143,92,255,.35)'; ctx.stroke(); ctx.lineWidth = 2 / z; ctx.strokeStyle = ACCENT; ctx.stroke(); v.screen(ctx); d.pts.forEach(q => knob(...v.toScreen(...q), 3.5)); dimension(v, ...d.cur, `${num(dist(d.pts.at(-1), d.cur) * p.settings.metres)} m`); }
  if (d.k === 'stair') {
    const e = { type: 'stair', kind: S.opt.stair, w: S.opt.stairW, a: { x: d.a[0], y: d.a[1] }, b: { x: d.b[0], y: d.b[1] } }; trace(ctx, stairQuad(e), true); ctx.fill(); ctx.stroke(); v.screen(ctx);
    knob(...v.toScreen(...d.a), 5); knob(...v.toScreen(...d.b), 5); dimension(v, ...d.b, `Fine: ${destName()}`);
  }
}
function knob(x, y, r = 4.5, fill = '#fff') { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = '#1b1b20'; ctx.lineWidth = 1.5; ctx.stroke(); }
function handles(v) {
  if (S.tool !== 'select' || S.sel.size !== 1) return []; const e = selEls()[0]; if (!e || !usable(e) || lvl().locked || !lvl().visible || !onLevel(e, lvl().id)) return [];
  const verts = (V, closed) => [...V.slice(0, closed ? undefined : -1).map((q, i) => { const r = V[(i + 1) % V.length]; return { k: 'mid', i, x: (q[0] + r[0]) / 2, y: (q[1] + r[1]) / 2, small: 1 }; }), ...V.map((q, i) => ({ k: 'vert', i, x: q[0], y: q[1] }))];
  if (isBox(e)) {
    if (S.edit === e.id) return verts(roomVerts(e), true);
    const H = []; for (const [hx, hy] of [[0, -1], [1, 0], [0, 1], [-1, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [x, y] = toWorld(e, [[(hx + 1) / 2, (hy + 1) / 2]])[0]; if ((hx && hy) || Math.min(e.w, e.h) * v.cam.zoom > 46) H.push({ k: 'size', hx, hy, x, y }); }
    const o = 24 / v.cam.zoom, [x, y] = toWorld(e, [[.5, -o / e.h]])[0]; H.unshift({ k: 'rot', x, y, rot: 1 }); return H;
  }
  /* Una svolta curva ha in più la maniglia del raggio, sulla curva: si vede solo se non copre quella del vertice. */
  if (e.type === 'corridor') return [...e.pts.flatMap((q, i) => { const c = q[2] > 0 && cornerAt(e.pts, i), d = c && c.r * c.k; return d * v.cam.zoom > 14 ? [{ k: 'rad', i, x: q[0] + c.dir[0] * d, y: q[1] + c.dir[1] * d, rad: 1 }] : []; }), ...verts(e.pts)];
  if (e.type === 'wall' || e.type === 'path') return verts(e.pts);
  if (e.type === 'stair') return (STAIRS[e.kind].run ? ['a', 'b'] : ['a', 'b'].filter(k => e[k].level === lvl().id)).map(k => ({ k: 'end', end: k, x: e[k].x, y: e[k].y }));
  return [];
}
function paintHandles(v) {
  const H = handles(v), e = selEls()[0]; v.screen(ctx); ctx.setLineDash([]);
  if (e && isBox(e) && H.length && S.edit !== e.id && (e.shape !== 'rect' && e.shape !== 'square')) { trace(ctx, toWorld(e, SHAPES.rect.pts).map(q => v.toScreen(...q)), true); ctx.strokeStyle = 'rgba(143,92,255,.7)'; ctx.lineWidth = 1; ctx.stroke(); }
  for (const h of H) { const [x, y] = v.toScreen(h.x, h.y); if (h.rot) { const [a, b] = v.toScreen(...toWorld(e, [[.5, 0]])[0]); trace(ctx, [[a, b], [x, y]]); ctx.strokeStyle = ACCENT; ctx.lineWidth = 1; ctx.stroke(); } if (h.rad) { trace(ctx, [v.toScreen(e.pts[h.i][0], e.pts[h.i][1]), [x, y]]); ctx.strokeStyle = ACCENT; ctx.lineWidth = 1; ctx.stroke(); } knob(x, y, h.small ? 3 : 4.5, h.rot || h.rad ? ACCENT : h.small ? '#b79bff' : '#fff'); }
}
function gizmo(v) {
  const c = v.cam, y = c.yaw * Math.PI / 180, r = 32, ax = [['X', '#ff6166', Math.cos(y), Math.sin(y) * v.sp], ['Y', '#4cd884', -Math.sin(y), Math.cos(y) * v.sp], ['Z', '#6aa6ff', 0, -v.cp]];
  $('#gizmo').innerHTML = `<svg width="96" height="96" aria-hidden="true">${ax.map(([, k, a, b]) => `<circle cx="${48 - a * r}" cy="${48 - b * r}" r="5" fill="#66666f"/><path d="M48 48L${48 + a * r} ${48 + b * r}" stroke="${k}" stroke-width="2"/>`).join('')}${ax.map(([n, k, a, b]) => `<circle cx="${48 + a * r}" cy="${48 + b * r}" r="8" fill="${k}"/><text x="${48 + a * r}" y="${48 + b * r + 3.5}" text-anchor="middle" font-size="10" font-weight="700" fill="#111">${n}</text>`).join('')}</svg>`;
}
function setMode(m, instant) {
  if (S.mode === m && !instant) return; cancelDraft(); const from = S.mode === m ? null : { ...cam() }; S.mode = m; if (!S.cur || instant) { if (S.cur) refresh(); return; }
  if (m === 'iso') { U().iso = isoFit(); S.edit = null; if (S.tool !== 'hand') S.tool = 'select'; }
  const to = { spread: 0, walls: 0, h: 0, ...cam() }; refresh(); if (from) tween({ spread: 0, walls: 0, h: 0, ...from }, to, m); draw();
}
function tween(a, b, m) {
  cancelAnimationFrame(S.anim); if (document.hidden || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const t0 = performance.now(), u = U();
  const f = t => { if (S.mode !== m || U() !== u) { u[m] = b; return; } const k = clamp((t - t0) / 420, 0, 1), e = 1 - (1 - k) ** 3, c = {}; for (const n in b) c[n] = a[n] + (b[n] - a[n]) * e; if (k === 1) u[m] = b; else { u[m] = c; S.anim = requestAnimationFrame(f); } draw(); };
  u[m] = { ...a }; S.anim = requestAnimationFrame(f);
}
function zoomAt(f, x = VW / 2, y = VH / 2) {
  const c = cam(); cancelAnimationFrame(S.anim); const v = view(), h = c.h || 0, w = v.toWorld(x, y, h); c.zoom = clamp(c.zoom * f, .6, 220); const q = view().toWorld(x, y, h); c.x += w[0] - q[0]; c.y += w[1] - q[1]; draw();
}
function pan(dx, dy) { const c = cam(), v = view(), a = v.toWorld(0, 0, c.h || 0), b = v.toWorld(dx, dy, c.h || 0); c.x -= b[0] - a[0]; c.y -= b[1] - a[1]; draw(); }

/* ---------- Interazione ---------- */
const snapV = v => S.opt.snap && !S.alt ? Math.round(v / S.opt.snap) * S.opt.snap : v, snap = w => [snapV(w[0]), snapV(w[1])];
function hit(w, z, lid = lvl().id) {
  const L = levelEls(P(), lid).filter(usable), pick = (t, f) => L.findLast(e => e.type === t && f(e)), r = 14 / z, pt = Math.max(5 / z, .05);
  return (P().settings.markers && pick('marker', e => dist(w, [e.x, e.y]) < r)) || pick('text', e => { const [x, y] = rotate(w[0] - e.x, w[1] - e.y, -(e.rot || 0) * Math.PI / 180); return Math.abs(x) < textWidth(e) / 2 + pt && Math.abs(y) < e.size * .7; })
    || pick('door', e => { const [x, y] = rotate(w[0] - e.x, w[1] - e.y, -e.rot * Math.PI / 180); return Math.abs(x) < e.w / 2 && Math.abs(y) < Math.max(.3, 7 / z); })
    || pick('stair', e => STAIRS[e.kind].run ? inPoly(w, stairQuad(e)) : stairEnds(e, lid).some(q => Math.abs(w[0] - q.x) < e.w / 2 && Math.abs(w[1] - q.y) < e.w / 2))
    || pick('wall', e => lineDist(w, e.pts) < e.w / 2 + pt) || pick('path', e => lineDist(w, pathLine(e)) < e.w / 2 + pt) || pick('area', e => inPoly(w, roomPoly(e))) || pick('room', e => inPoly(w, roomPoly(e))) || pick('corridor', e => corridorDist(P(), e, w) < e.w / 2);
}
function hitIso(x, y) {
  const p = P(), v = view(), hs = levelHeights(p, cam().spread);
  for (let i = p.levels.length - 1; i >= 0; i--) {
    const l = p.levels[i]; if (!l.visible) continue; const m = levelEls(p, l.id).findLast(e => e.type === 'marker' && dist(v.toScreen(e.x, e.y, hs[i] + cam().walls + .7), [x, y]) < 13);
    const e = m || hit(v.toWorld(x, y, hs[i]), cam().zoom, l.id) || hit(v.toWorld(x, y, hs[i] + cam().walls), cam().zoom, l.id); if (e) return { l, e };
  }
}
function doorSpot(w) { const n = nearestWall(P(), lvl().id, w); return n && n.d < 1 ? n : { q: snap(w), rot: 0, d: 9 }; }

/* Ciò che segue una stanza: contenuto, porte e capi dei corridoi collegati. Un corridoio porta con sé i capi delle sue diramazioni. */
const stuck = (el, V) => P().settings.carry ? branchesAt(P(), el, V).map(({ o, i }) => ({ o, k: 'pt', i, p: [o.pts[i][0], o.pts[i][1]] })) : [];
function carried(el, skip) {
  const p = P(), out = []; if (!p.settings.carry) return out; if (el.type === 'corridor') return el.pts.flatMap(V => stuck(el, V)).filter(c => !skip.has(c.o.id)); if (el.type !== 'room') return out; const poly = roomPoly(el), L = el.level;
  for (const o of p.els) {
    if (o === el || skip.has(o.id) || !onLevel(o, L)) continue;
    if ((o.type === 'marker' && spaceAt(p, L, [o.x, o.y]) === el) || (o.type === 'text' && inPoly([o.x, o.y], poly))) out.push({ o, k: 'xy', p: [o.x, o.y] });
    else if (o.type === 'door' && lineDist([o.x, o.y], poly, true) < .3) out.push({ o, k: 'door', p: [o.x, o.y], rot: o.rot });
    else if (o.type === 'corridor') for (const i of [0, o.pts.length - 1]) { if (touches(p, o, o.pts[i], el)) out.push({ o, k: 'pt', i, p: [...o.pts[i]] }); }
    /* Zone e tracciati seguono solo la stanza che li contiene per intero. */
    else if (isGround(o)) { if ((o.type === 'area' ? roomPoly(o) : pathLine(o)).every(q => inPoly(q, poly) || lineDist(q, poly, true) < .3)) out.push({ o, k: 'ground', p: [o.x, o.y], s: clone(o) }); }
    else if (o.type === 'stair') { const k = ['a', 'b'].find(k => o[k].level === L && spaceAt(p, L, [o[k].x, o[k].y]) === el); if (k) out.push({ o, k: 'stair', p: [o[k].x, o[k].y], s: clone(o) }); }
  }
  return out;
}
function carry(list, f, drot = 0) {
  for (const c of list) { if (c.k === 'ground') { carryGround(c.o, c.s, f, drot); continue; } const [x, y] = f(c.p); if (c.k === 'xy') Object.assign(c.o, { x, y }); else if (c.k === 'door') Object.assign(c.o, { x, y, rot: c.rot + drot }); else if (c.k === 'pt') c.o.pts[c.i] = [x, y]; else shift(c.o, c.s, snapV(x - c.p[0]), snapV(y - c.p[1])); }
}
function carryGround(o, s, f, drot) {
  if (o.type === 'path') { o.pts = s.pts.map(f); return; }
  const [c, l, r, t, b] = toWorld(s, [[.5, .5], [0, .5], [1, .5], [.5, 0], [.5, 1]]).map(f); let w = dist(l, r), h = dist(t, b); if (SHAPES[s.shape]?.ratio) w = h = Math.min(w, h);
  Object.assign(o, { x: c[0] - w / 2, y: c[1] - h / 2, w, h, rot: (((s.rot || 0) + drot) % 360 + 360) % 360 });
}
function boxMap(a, b) {
  return q => { const [x, y] = rotate(q[0] - a.x - a.w / 2, q[1] - a.y - a.h / 2, -(a.rot || 0) * Math.PI / 180), [i, j] = rotate(x / a.w * b.w, y / a.h * b.h, (b.rot || 0) * Math.PI / 180); return [b.x + b.w / 2 + i, b.y + b.h / 2 + j]; };
}
function reseat(list) { geo.clear(); for (const c of list) if (c.k === 'door') { const n = nearestWall(P(), c.o.level, [c.o.x, c.o.y]); if (n && n.d < .7) { [c.o.x, c.o.y] = n.q; const d = ((n.rot - c.o.rot) % 180 + 270) % 180 - 90; c.o.rot += d; } } }
function setBox(e, b) { const a = { x: e.x, y: e.y, w: e.w, h: e.h, rot: e.rot }, list = carried(e, new Set()); Object.assign(e, b); carry(list, boxMap(a, e), e.rot - a.rot); reseat(list); }
function shift(e, o, dx, dy) {
  if (e.pts && !isBox(e)) e.pts = o.pts.map(([x, y, ...r]) => [x + dx, y + dy, ...r]);
  else if (e.type === 'stair') for (const k of ['a', 'b']) Object.assign(e[k], { x: o[k].x + dx, y: o[k].y + dy });
  else { e.x = o.x + dx; e.y = o.y + dy; }
}
function moveSet(els) { const ids = new Set(els.map(e => e.id)), seen = new Set(); return { els: els.map(e => ({ e, o: clone(e) })), list: els.flatMap(e => carried(e, ids)).filter(c => { const k = c.o.id + c.k + (c.i ?? ''); return !seen.has(k) && seen.add(k); }) }; }
function applyMove(m, dx, dy) { for (const { e, o } of m.els) shift(e, o, dx, dy); carry(m.list, q => [q[0] + dx, q[1] + dy]); }
const anchorOf = e => e.type === 'stair' ? [e.a.x, e.a.y] : e.pts && !isBox(e) ? e.pts[0] : [e.x, e.y];

function select(ids, add) { if (!add) S.sel.clear(); for (const i of ids) add && S.sel.has(i) ? S.sel.delete(i) : S.sel.add(i); if (S.edit && !(S.sel.size === 1 && S.sel.has(S.edit))) S.edit = null; draw(); refresh(); }
function setTool(t) { cancelDraft(); if (t !== 'select' && t !== 'hand' && S.mode === 'iso') setMode('plan'); S.tool = t; S.edit = null; if (t !== 'select' && t !== 'hand') { if (!lvl().visible) { lvl().visible = true; done(); toast(`“${lvl().name}” era nascosto: ora è visibile.`); } if (lvl().locked) toast(`“${lvl().name}” è bloccato: sbloccalo per disegnare.`); if ((t === 'marker' || t === 'note') && !P().settings.markers) { P().settings.markers = true; done(); toast('I punti erano nascosti: ora sono visibili.'); } } syncTools(); draw(); cv.focus({ preventScroll: true }); cursor(); }
const backToSelect = () => { S.tool = 'select'; syncTools(); cursor(); };
function cancelDraft() { const d = S.draft; S.draft = null; if (d) { if (d.branch) backToSelect(); syncTools(); draw(); } return !!d; }
function add(type, base, o) {
  const p = P(), e = { id: uid(), type, level: lvl().id, name: nextName(p, base), color: null, rot: 0, ...o, ann: newAnn() }; p.els.push(e); S.sel.clear(); S.sel.add(e.id); S.draft = null; if (!S.opt.keep) S.tool = 'select';
  done(); syncTools(); cursor(); return e;
}
const destTarget = () => { const p = P(), i = levelIndex(p, lvl().id), d = S.opt.dest; return d === 'up' ? p.levels[i + 1] : d === 'down' ? p.levels[i - 1] : p.levels.find(l => l.id === d && l.id !== lvl().id) || p.levels[i - 1] || p.levels[i + 1]; };
const destName = () => destTarget()?.name || (S.opt.dest === 'up' ? 'nuovo livello sopra' : 'nuovo livello sotto');
function levelName(up) { const p = P(), names = new Set(p.levels.map(l => l.name)); let n = 1; while (names.has(up ? `Piano ${n}` : `Sotterraneo ${n}`)) n++; return up ? `Piano ${n}` : `Sotterraneo ${n}`; }
function finishStair(a, b) {
  const p = P(); let t = destTarget(); const up = S.opt.dest === 'up';
  if (!t) { t = newLevel(levelName(up)); up ? p.levels.push(t) : p.levels.unshift(t); toast(`Creato il livello “${t.name}”.`, 'Vai al livello', () => activate(t.id)); }
  const k = S.opt.stair; add('stair', STAIRS[k].label, { kind: k, w: S.opt.stairW, a: { level: lvl().id, x: a[0], y: a[1] }, b: { level: t.id, x: b[0], y: b[1] } });
}
/* Come disegna lo strumento attivo: Zona e Tracciato riusano i gesti di stanze e corridoi. */
const drawAs = () => S.tool === 'area' ? (SHAPES[S.opt.areaDraw] ? 'room' : S.opt.areaDraw) : S.tool === 'path' ? S.opt.pathDraw : S.tool === 'corridor' || S.tool === 'wall' ? 'line' : S.tool;
const boxShape = () => S.tool === 'area' ? S.opt.areaDraw : S.opt.shape, lineWidth = () => S.tool === 'path' ? S.opt.pathW : S.tool === 'wall' ? S.opt.wall : S.opt.width;
const addBox = o => S.tool === 'area' ? add('area', AREAS[S.opt.area].label, { kind: S.opt.area, ...o }) : add('room', 'Stanza', o);
const addPath = (pts, smooth) => add('path', PATHS[S.opt.path].label, { kind: S.opt.path, pts, w: S.opt.pathW, smooth: !!smooth });
/* Menu di un vertice del corridoio: diramare e curvare. */
function vertexMenu(el, i) {
  const c = cornerAt(el.pts, i), q = el.pts[i], end = !isCorner(el.pts, i), round = q[2] > 0;
  return [{ head: end ? 'Estremo del corridoio' : 'Vertice del corridoio' }, { t: 'Dirama da qui', icon: 'corridor', fn: () => branch(el, i) },
    c && { t: round ? 'Raddrizza l’angolo' : 'Curva l’angolo', icon: round ? 'nodes' : 'free', fn: () => { el.pts[i] = round ? [q[0], q[1]] : [q[0], q[1], Math.min(cornerRadius(el), c.max)]; done(); } },
    el.pts.length > 2 && '-', el.pts.length > 2 && { t: 'Rimuovi il vertice', icon: 'trash', k: '⌥clic', fn: () => { el.pts.splice(i, 1); done(); } }];
}
/* Il nuovo corridoio parte dal vertice e ne eredita larghezza e colore; Invio o un secondo clic sull'ultimo punto lo chiude. */
function branch(el, i) {
  const q = el.pts[i].slice(0, 2); setTool('corridor'); S.draft = { k: 'line', pts: [q], cur: q, w: el.w, branch: el.color ? { color: el.color } : {} }; syncTools(); draw();
}
function finishDraft() {
  const d = S.draft; if (!d) return;
  if (d.k === 'pen') { if (d.pts.length < 3) return cancelDraft(); const e = { smooth: d.smooth }; setRoomVerts(e, d.pts); addBox(e); }
  if (d.k === 'line') { if (d.pts.length < 2) return cancelDraft(); S.tool === 'path' ? addPath(d.pts, d.smooth) : S.tool === 'wall' ? add('wall', 'Muro', { pts: d.pts, w: d.w }) : add('corridor', 'Corridoio', { pts: d.pts, w: d.w, ...d.branch }); if (d.branch) backToSelect(); }
}
const axis = (a, w) => { const dx = Math.abs(w[0] - a[0]), dy = Math.abs(w[1] - a[1]); if (dx > dy * 2) return [w[0], a[1]]; if (dy > dx * 2) return [a[0], w[1]]; const m = Math.max(dx, dy); return [a[0] + Math.sign(w[0] - a[0]) * m, a[1] + Math.sign(w[1] - a[1]) * m]; };

const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => {
  if (document.activeElement && document.activeElement !== cv) document.activeElement.blur(); cv.focus({ preventScroll: true }); cancelAnimationFrame(S.anim); if (S.mode === 'plan' && U().plan.pitch !== 90) fit();
  const s = pos(e), v = view(), w = v.toWorld(...s, 0), p = P(), L = lvl(); S.alt = e.altKey; if (e.button === 2) return; cv.setPointerCapture(e.pointerId);
  if (e.button === 1 || S.space || S.tool === 'hand') { S.drag = { k: 'pan', s }; return cursor(); }
  if (S.mode === 'iso') { S.drag = { k: e.shiftKey ? 'pan' : 'orbit', s, s0: s }; return; }
  if (S.tool === 'select') {
    const near = handles(v).findLast(h => dist(v.toScreen(h.x, h.y), s) < 9);
    if (near) {
      const el = selEls()[0];
      if (near.k === 'size' || near.k === 'rot') S.drag = { k: near.k === 'rot' ? 'rotate' : 'resize', h: near, el, o: clone(el), list: carried(el, new Set()) };
      else if (near.k === 'end') S.drag = { k: 'end', el, end: near.end };
      else if (near.k === 'rad') S.drag = { k: 'rad', el, i: near.i };
      else { let V = isBox(el) ? roomVerts(el) : clone(el.pts); if (e.altKey && near.k === 'vert') { if (V.length > (isBox(el) ? 3 : 2)) { V.splice(near.i, 1); isBox(el) ? setRoomVerts(el, V) : el.pts = V; done(); } return; } let i = near.i; if (near.k === 'mid') V.splice(++i, 0, [near.x, near.y]); S.drag = { k: 'vert', el, V, i, s0: s, tap: near.k === 'vert', list: el.type === 'corridor' ? stuck(el, V[i]) : [] }; }
      return cursor();
    }
    const h = L.visible && !L.locked && hit(w, v.cam.zoom);
    if (h) {
      if (e.shiftKey) return select([h.id], true); if (!S.sel.has(h.id)) select([h.id]);
      S.drag = { k: 'move', w0: w, s0: s, m: moveSet(selEls().filter(x => usable(x) && onLevel(x, L.id))), a: anchorOf(h), one: h.id };
    } else { if (!e.shiftKey) select([]); S.drag = { k: 'marquee', w0: w, w, base: [...S.sel] }; }
    return;
  }
  if (L.locked) return toast(`“${L.name}” è bloccato: sbloccalo per disegnare.`);
  const q = snap(w), how = drawAs();
  if (how === 'room') S.drag = { k: 'box', a: q };
  if (how === 'free') { S.drag = { k: 'free' }; S.draft = { k: 'free', pts: [w], w: S.tool === 'path' ? S.opt.pathW : 0 }; }
  if (S.tool === 'stair') S.drag = { k: 'stair', a: q };
  if (how === 'pen') {
    const d = S.draft; if (!d) S.draft = { k: 'pen', pts: [q], cur: q, smooth: S.tool === 'area' ? S.opt.areaSmooth : S.opt.penSmooth };
    else { const n = e.shiftKey ? axis(d.pts.at(-1), q) : q; if (dist(v.toScreen(...d.pts[0]), s) < 10 || dist(d.pts.at(-1), n) < .01) return finishDraft(); d.pts.push(n); d.cur = n; }
  }
  if (how === 'line') {
    const d = S.draft; if (!d) { S.draft = { k: 'line', pts: [q], cur: q, w: lineWidth(), smooth: S.tool === 'path' && S.opt.pathSmooth }; S.drag = { k: 'line', a: q }; }
    else { const n = e.shiftKey ? axis(d.pts.at(-1), q) : q; if (dist(d.pts.at(-1), n) < .01) return finishDraft(); d.pts.push(n); d.cur = n; }
  }
  if (S.tool === 'door') { const n = doorSpot(w); if (n.d > 1) return toast('Avvicinati a un muro per inserire la porta.'); add('door', DOORS[S.opt.door], { kind: S.opt.door, x: n.q[0], y: n.q[1], rot: round(n.rot), w: S.opt.door === 'double' ? 2 : 1.5 }); return; }
  if (S.tool === 'opening') { const n = doorSpot(w), k = S.opt.opening; if (n.d > 1) return toast(k === 'hole' ? 'Avvicinati a un muro per aprire il buco.' : 'Avvicinati a un muro per inserire la finestra.'); add('door', DOORS[k], { kind: k, x: n.q[0], y: n.q[1], rot: round(n.rot), w: S.opt.openingW }); return; }
  if (S.tool === 'marker') return void add('marker', MARKERS[S.opt.marker].label, { kind: S.opt.marker, x: q[0], y: q[1] });
  const editName = () => setTimeout(() => { const i = $('#right .title'); i?.focus(); i?.select(); });
  if (S.tool === 'note') { add('marker', 'Annotazione', { kind: 'note', x: q[0], y: q[1], label: true }); return editName(); }
  if (S.tool === 'text') { add('text', 'Testo', { x: q[0], y: q[1], size: .9 }); return editName(); }
  syncTools(); draw();
});
cv.addEventListener('pointermove', e => {
  const s = pos(e), v = view(), w = v.toWorld(...s, 0), g = S.drag, p = P(); S.alt = e.altKey; S.pointer = w;
  if (!g) {
    if (S.draft) { const q = snap(w); S.draft.cur = e.shiftKey ? axis(S.draft.pts.at(-1), q) : q; draw(); }
    else if (S.mode === 'plan') { const h = S.tool === 'select' && lvl().visible && !lvl().locked ? hit(w, v.cam.zoom)?.id : null; if (h !== S.hover || S.tool !== 'select') { S.hover = h; draw(); } cursor(v, s); }
    return;
  }
  if (g.k === 'pan') { pan(s[0] - g.s[0], s[1] - g.s[1]); g.s = s; return; }
  if (g.k === 'orbit') { if (!g.on && dist(s, g.s0) < 4) return; g.on = true; orbit(s[0] - g.s[0], s[1] - g.s[1]); g.s = s; return; }
  if (g.k === 'marquee') { g.w = w; const b = boundsOf([g.w0, w]); S.sel = new Set(g.base); for (const x of levelEls(p, lvl().id)) if (usable(x)) { const r = boundsOf(elPoints(x, lvl().id)); if (r.x >= b.x && r.y >= b.y && r.x + r.w <= b.x + b.w && r.y + r.h <= b.y + b.h) S.sel.add(x.id); } return draw(); }
  if (g.k === 'move') { if (!g.on && dist(s, g.s0) < 4) return; g.on = true; const d = [w[0] - g.w0[0], w[1] - g.w0[1]]; let dx = snapV(g.a[0] + d[0]) - g.a[0], dy = snapV(g.a[1] + d[1]) - g.a[1]; if (e.shiftKey) Math.abs(d[0]) > Math.abs(d[1]) ? dy = 0 : dx = 0;
    const solo = g.m.els.length === 1 && g.m.els[0].e; if (solo?.type === 'door') { const t = [g.a[0] + d[0], g.a[1] + d[1]], n = nearestWall(p, solo.level, t); if (n && n.d < 1.2) { [solo.x, solo.y] = n.q; solo.rot = round(n.rot); } else { [solo.x, solo.y] = snap(t); } } else applyMove(g.m, dx, dy); return changed(true); }
  if (g.k === 'resize') {
    const o = g.o, { hx, hy } = g.h, c = [o.x + o.w / 2, o.y + o.h / 2], a = o.rot * Math.PI / 180, q = o.rot ? w : snap(w), l = rotate(q[0] - c[0], q[1] - c[1], -a), m = .5; let W = o.w, H = o.h;
    if (hx) W = Math.max(m, l[0] * hx + o.w / 2); if (hy) H = Math.max(m, l[1] * hy + o.h / 2); if (o.rot) { W = Math.max(m, snapV(W)); H = Math.max(m, snapV(H)); }
    if (e.shiftKey || SHAPES[o.shape]?.ratio) { const k = hx && hy ? Math.max(W / o.w, H / o.h) : hx ? W / o.w : H / o.h; W = o.w * k; H = o.h * k; }
    const [ox, oy] = rotate(hx * (W - o.w) / 2, hy * (H - o.h) / 2, a); Object.assign(g.el, { w: W, h: H, x: c[0] + ox - W / 2, y: c[1] + oy - H / 2 }); carry(g.list, boxMap(o, g.el)); return changed(true);
  }
  if (g.k === 'rotate') { const o = g.o; let r = Math.atan2(w[1] - o.y - o.h / 2, w[0] - o.x - o.w / 2) * 180 / Math.PI + 90; r = S.alt ? Math.round(r) : Math.round(r / 15) * 15; g.el.rot = ((r % 360) + 360) % 360; carry(g.list, boxMap(o, g.el), g.el.rot - o.rot); return changed(true); }
  if (g.k === 'rad') { const q = g.el.pts[g.i], c = cornerAt(g.el.pts, g.i); if (!c) return; g.on = true; const d = (w[0] - q[0]) * c.dir[0] + (w[1] - q[1]) * c.dir[1], r = clamp(S.alt ? d / c.k : Math.round(d / c.k * 4) / 4, 0, c.max); g.el.pts[g.i] = r > .05 ? [q[0], q[1], r] : [q[0], q[1]]; return changed(true); }
  if (g.k === 'vert') { if (!g.on && g.tap && dist(s, g.s0) < 4) return; const V = g.V, n = V.length; let q = snap(w); if (e.shiftKey) q = axis(V[(g.i + n - 1) % n], q); V[g.i] = [...q, ...V[g.i].slice(2)]; g.on = true; isBox(g.el) ? setRoomVerts(g.el, V) : g.el.pts = clone(V); carry(g.list, () => q); return changed(true); }
  if (g.k === 'end') { let q = snap(w); const o = g.el[g.end === 'a' ? 'b' : 'a']; if (e.shiftKey) q = axis([o.x, o.y], q); if (STAIRS[g.el.kind].run && dist(q, [o.x, o.y]) < 1) return; [g.el[g.end].x, g.el[g.end].y] = q; return changed(true); }
  if (g.k === 'box') { let q = snap(w); let W = q[0] - g.a[0], H = q[1] - g.a[1]; if (e.shiftKey || SHAPES[boxShape()].ratio) { const m = Math.max(Math.abs(W), Math.abs(H)); W = m * (Math.sign(W) || 1); H = m * (Math.sign(H) || 1); } S.draft = { k: 'box', x: Math.min(g.a[0], g.a[0] + W), y: Math.min(g.a[1], g.a[1] + H), w: Math.abs(W), h: Math.abs(H), rot: 0 }; }
  if (g.k === 'free') { if (dist(S.draft.pts.at(-1), w) > 3 / v.cam.zoom) S.draft.pts.push(w); }
  if (g.k === 'line') { const q = snap(w); S.draft.cur = e.shiftKey ? axis(g.a, q) : q; }
  if (g.k === 'stair' && STAIRS[S.opt.stair].run) { const q = snap(w); S.draft = { k: 'stair', a: g.a, b: e.shiftKey ? axis(g.a, q) : q }; }
  draw();
});
function endDrag(e, abort) {
  const g = S.drag; S.drag = null; if (!g) return; const d = S.draft; cursor();
  if (abort) { S.draft = null; if (['move', 'resize', 'rotate', 'vert', 'rad', 'end'].includes(g.k)) { const h = S.hist[S.cur]; S.open[S.open.findIndex(p => p.id === S.cur)] = JSON.parse(h.a[h.i]); fixState(); } return changed(); }
  if (g.k === 'orbit' && !g.on) { const h = hitIso(...pos(e)); if (h) { U().active = h.l.id; select([h.e.id]); } else select([]); }
  if (g.k === 'marquee') refresh();
  if (g.k === 'move') { if (g.on) { reseat(g.m.list); done(); } else if (S.sel.size > 1) select([g.one]); }
  if (g.k === 'resize' || g.k === 'rotate') { reseat(g.list); done(); }
  if (g.k === 'vert' && g.tap && !g.on) { if (g.el.type === 'corridor') menu(e.clientX, e.clientY, vertexMenu(g.el, g.i)); } else if (g.k === 'vert' || g.k === 'rad' || g.k === 'end') done();
  if (g.k === 'box') {
    const s = boxShape(), D = SHAPES[s].def || [6, 6]; let b = d && d.w >= .5 && d.h >= .5 ? { x: d.x, y: d.y, w: d.w, h: d.h } : { x: g.a[0] - D[0] / 2, y: g.a[1] - D[1] / 2, w: D[0], h: D[1] }; addBox({ shape: s, ...b });
  }
  if (g.k === 'free' && S.tool === 'path') {
    const z = cam().zoom, sm = S.opt.pathSmooth; let q = simplify(d.pts, (sm ? 4 : 9) / z); if (!sm) q = q.map(snap).filter((x, i, a) => !i || dist(x, a[i - 1]) > .01);
    if (q.length < 2 || lineLength(d.pts) * z < 14) { S.draft = null; toast('Tieni premuto e traccia il percorso.'); } else addPath(q, sm);
  } else if (g.k === 'free') {
    const z = cam().zoom, sm = S.tool === 'area' ? S.opt.areaSmooth : S.opt.smooth; let q = simplify(d.pts, sm ? 7 / z : 9 / z); if (q.length > 3 && dist(q[0], q.at(-1)) < 14 / z) q.pop(); if (!sm) q = q.map(snap).filter((x, i, a) => !i || dist(x, a[i - 1]) > .01);
    const b = boundsOf(d.pts); if (q.length < 3 || b.w * z < 14 || b.h * z < 14) { S.draft = null; toast(`Tieni premuto e traccia il contorno della ${S.tool === 'area' ? 'zona' : 'stanza'}.`); } else { const r = { smooth: sm }; setRoomVerts(r, q); addBox(r); }
  }
  if (g.k === 'line' && d && dist(d.cur, g.a) >= .5) { d.pts.push(d.cur); finishDraft(); }
  if (g.k === 'stair') { const run = STAIRS[S.opt.stair].run; if (!run) finishStair(g.a, g.a); else if (d && dist(d.a, d.b) >= 1) finishStair(d.a, d.b); else { S.draft = null; toast('Trascina dal punto di inizio al punto di fine della scala.'); } }
  draw();
}
cv.addEventListener('pointerup', e => endDrag(e)); cv.addEventListener('pointercancel', e => endDrag(e, true)); cv.addEventListener('pointerleave', () => { S.pointer = null; S.hover = null; draw(); });
cv.addEventListener('dblclick', e => {
  if (S.tool !== 'select') return; const s = pos(e);
  if (S.mode === 'iso') { const h = hitIso(...s); if (h) { activate(h.l.id); setMode('plan'); } return; }
  const h = lvl().visible && !lvl().locked && hit(view().toWorld(...s, 0), cam().zoom); if (!h) return;
  if (isBox(h)) editVerts(h); else if (h.type === 'stair') { const o = h.a.level === lvl().id ? h.b : h.a; activate(o.level); select([h.id]); } else { const i = $('#right .title'); i?.focus(); i?.select(); }
});
cv.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? .05 : .008)), ...pos(e)); else pan(-(e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * (e.deltaMode ? 20 : 1), -(e.shiftKey && !e.deltaX ? 0 : e.deltaY) * (e.deltaMode ? 20 : 1)); }, { passive: false });
cv.addEventListener('contextmenu', e => {
  e.preventDefault(); if (S.draft) return finishDraft(); const s = pos(e), h = S.mode === 'iso' ? hitIso(...s) : lvl().visible && !lvl().locked && { l: lvl(), e: hit(view().toWorld(...s, 0), cam().zoom) };
  const near = S.mode === 'plan' && handles(view()).findLast(h => dist(view().toScreen(h.x, h.y), s) < 9); if (near?.k === 'vert' && selEls()[0].type === 'corridor') return menu(e.clientX, e.clientY, vertexMenu(selEls()[0], near.i));
  if (h?.e) { if (S.mode === 'iso') U().active = h.l.id; if (!S.sel.has(h.e.id)) select([h.e.id]); menu(e.clientX, e.clientY, elementMenu()); } else menu(e.clientX, e.clientY, [{ t: 'Incolla', k: '⌘V', off: !S.clip, fn: paste }, { t: 'Seleziona tutto', k: '⌘A', fn: selectAll }, '-', { t: 'Adatta alla vista', k: '1', fn: fit }, ...viewItems()]);
});
function cursor(v, s) {
  let c = 'default'; if (S.drag?.k === 'pan') c = 'grabbing'; else if (S.space || S.tool === 'hand') c = 'grab'; else if (S.tool !== 'select') c = 'crosshair'; else if (S.mode === 'iso') c = 'grab';
  else if (v && s) { const h = handles(v).findLast(h => dist(v.toScreen(h.x, h.y), s) < 9); if (h) c = h.k === 'size' && !selEls()[0].rot ? (h.hx && h.hy ? (h.hx === h.hy ? 'nwse-resize' : 'nesw-resize') : h.hx ? 'ew-resize' : 'ns-resize') : 'move'; else if (S.hover) c = 'move'; }
  cv.style.cursor = c;
}
function orbit(dx, dy) { const c = cam(); cancelAnimationFrame(S.anim); const p = P(), all = levelBounds(p, p.levels.map(l => l.id)); if (all && !c.piv) { const v = view(), q = v.toScreen(all.x + all.w / 2, all.y + all.h / 2, c.h); pan(VW / 2 - q[0], VH / 2 - q[1]); c.piv = 1; pan(-(VW / 2 - q[0]), -(VH / 2 - q[1])); } c.yaw = ((c.yaw + dx * .4 + 540) % 360) - 180; c.pitch = clamp(c.pitch + dy * .3, 12, 85); draw(); }

/* ---------- Comandi ---------- */
function activate(id) { cancelDraft(); U().active = id; S.edit = null; S.sel.clear(); draw(); refresh(); }
function editVerts(e) { S.sel = new Set([e.id]); if (SHAPES[e.shape]) { if (SHAPES[e.shape].round) { const n = 8, keep = { ...e }; setRoomVerts(e, toWorld(keep, regular(n))); e.smooth = true; } else setRoomVerts(e, roomVerts(e)); } else if (e.rot) setRoomVerts(e, roomVerts(e)); S.edit = e.id; done(); syncTools(); }
function removeSel() { const n = S.sel.size; if (!n) return; const p = P(), names = selEls(); p.els = p.els.filter(e => !S.sel.has(e.id)); S.sel.clear(); done(); toast(n === 1 ? `“${names[0].name}” eliminato.` : `${n} oggetti eliminati.`, 'Annulla', () => travel(-1)); }
function copySel() { if (S.sel.size) { S.clip = clone(selEls()); S.clipAssets = clone(assetsIn(P(), ...S.clip)); toast(S.sel.size === 1 ? 'Copiato.' : `${S.sel.size} oggetti copiati.`); } }
function pasteEls(src, off, to) {
  const p = P(); S.sel.clear();
  for (const s of src) {
    const e = clone(s); delete e.seq; e.id = uid(); e.name = nextName(p, s.name.replace(/ \d+$/, '')); if (e.type === 'stair') { if (![e.a, e.b].every(q => p.levels.some(l => l.id === q.level))) continue; } else e.level = to || lvl().id;
    shift(e, clone(e), off, off); p.els.push(e); S.sel.add(e.id);
  } done();
}
/* Incollando in un'altra mappa gli asset citati la seguono; se il tag è già di un altro asset, i testi incollati usano quello nuovo. */
function clipWithAssets() {
  const m = new Map(S.clipAssets.map(a => [a.tag, '@' + addAsset(P(), a.name, a.tag).tag])), c = clone(S.clip); for (const e of c) mapTexts(e, s => replaceTags(s, t => m.get(t))); return c;
}
const paste = () => S.clip && pasteEls(clipWithAssets(), S.clip.some(e => onLevel(e, lvl().id)) ? 1 : 0), duplicate = () => S.sel.size && pasteEls(clone(selEls()), 1);
const selectAll = () => select(levelEls(P(), lvl().id).filter(usable).map(e => e.id));
function order(d) { const p = P(), s = selEls(), rest = p.els.filter(e => !S.sel.has(e.id)); if (d === 9) p.els = [...rest, ...s]; else if (d === -9) p.els = [...s, ...rest]; else { const a = p.els, I = a.map((e, i) => S.sel.has(e.id) ? i : -1).filter(i => i >= 0); for (const i of d > 0 ? I.reverse() : I) { let j = i + d; while (a[j] && (a[j].type !== a[i].type || a[j].level !== a[i].level)) j += d; if (a[j] && !S.sel.has(a[j].id)) a.splice(j, 0, a.splice(i, 1)[0]); } } done(); }
function toLevel(id) { const p = P(), src = lvl().id, s = selEls(), skip = new Set(S.sel), mv = new Set(s); for (const e of s) for (const c of carried(e, skip)) if (['xy', 'door', 'ground'].includes(c.k)) mv.add(c.o); for (const e of mv) if (e.type === 'stair') { for (const k of ['a', 'b']) if (e[k].level === src && e[k === 'a' ? 'b' : 'a'].level !== id) e[k].level = id; e.level = e.a.level; } else e.level = id; const keep = [...S.sel]; activate(id); select(keep); done(); }
function addLevel(where) { const p = P(), i = levelIndex(p, lvl().id), up = where !== 'below', l = newLevel(levelName(up)); p.levels.splice(up ? i + 1 : i, 0, l); activate(l.id); if (S.mode === 'plan' && !p.els.some(e => onLevel(e, l.id))) draw(); done(); if (S.mode === 'iso') fit(); }
function dupLevel(l) { const p = P(), n = { ...clone(l), id: uid(), name: l.name + ' copia' }; p.levels.splice(levelIndex(p, l.id) + 1, 0, n); for (const e of p.els.filter(e => e.type !== 'stair' && e.level === l.id)) p.els.push({ ...clone(e), id: uid(), level: n.id, seq: 0 }); activate(n.id); done(); }
function delLevel(l) { const p = P(); if (p.levels.length < 2) return; p.levels = p.levels.filter(x => x !== l); p.els = p.els.filter(e => !onLevel(e, l.id)); fixState(); done(); toast(`Livello “${l.name}” eliminato, con le scale collegate.`, 'Annulla', () => travel(-1)); }
function moveLevel(l, d) { const a = P().levels, i = a.indexOf(l); if (!a[i + d]) return; a.splice(i + d, 0, a.splice(i, 1)[0]); done(); }
function solo(l) { const a = P().levels, only = a.every(x => x.visible === (x === l)); a.forEach(x => x.visible = only || x === l); done(); if (S.mode === 'iso') fit(); }
function goto(e) { const l = onLevel(e, lvl().id) ? lvl().id : e.level; if (S.mode === 'plan') { if (U().active !== l) activate(l); if (!lvl().visible) lvl().visible = true; const b = boundsOf(elPoints(e, l)), c = cam(), v = view(), [x, y] = v.toScreen(b.x + b.w / 2, b.y + b.h / 2); if (x < 80 || y < 90 || x > VW - 80 || y > VH - 90) { c.x = b.x + b.w / 2; c.y = b.y + b.h / 2; } } else U().active = l; select([e.id]); }
function nudge(dx, dy) { const s = selEls().filter(usable); if (!s.length || lvl().locked) return; const m = moveSet(s), k = S.opt.snap || .1; applyMove(m, dx * k, dy * k); changed(true); clearTimeout(nudge.t); nudge.t = setTimeout(done, 250); }

function elementMenu() {
  const s = selEls(), e = s[0], one = s.length === 1, p = P(); if (!e) return [];
  return [one && { head: `${typeName(e)} · ${e.name}` }, one && { t: 'Rinomina', icon: 'text', k: 'F2', fn: () => rename(e.id) }, one && isBox(e) && { t: 'Modifica vertici', icon: 'nodes', k: 'doppio clic', fn: () => { if (S.mode === 'iso') setMode('plan'); editVerts(e); } },
    one && e.type === 'stair' && { t: 'Vai all’altro livello', icon: 'layers', fn: () => { const o = e.a.level === lvl().id ? e.b : e.a; activate(o.level); select([e.id]); } }, '-',
    one && e.type === 'marker' && { t: 'Seleziona simili…', fn: () => menu(lastPtr.x, lastPtr.y, similarItems(e)) }, one && enemiesIn(e).length && { t: `Seleziona i nemici (${enemiesIn(e).length})`, fn: () => select(enemiesIn(e).map(x => x.id)) }, one && (e.type === 'marker' || enemiesIn(e).length) && '-',
    { t: 'Copia', k: '⌘C', fn: copySel }, { t: 'Duplica', k: '⌘D', fn: duplicate }, '-', { t: 'Porta avanti', k: ']', fn: () => order(1) }, { t: 'Porta in primo piano', k: '⇧]', fn: () => order(9) }, { t: 'Porta indietro', k: '[', fn: () => order(-1) }, { t: 'Porta in fondo', k: '⇧[', fn: () => order(-9) },
    p.levels.length > 1 && '-', p.levels.length > 1 && { t: 'Sposta su un altro livello…', fn: () => { menu(lastPtr.x, lastPtr.y, [{ head: 'Sposta in' }, ...p.levels.toReversed().map(l => ({ t: l.name, off: l.id === lvl().id, fn: () => toLevel(l.id) }))]); } }, '-',
    labelled(s).length && { t: 'Mostra il nome sulla mappa', on: allLabelled(s), fn: () => { const v = !allLabelled(s); s.forEach(x => setLabel(x, p.settings, v)); done(); } }, { t: s.every(x => x.locked) ? 'Sblocca' : 'Blocca', icon: 'lock', fn: () => { const v = !s.every(x => x.locked); s.forEach(x => x.locked = v); done(); } }, { t: 'Nascondi', icon: 'eyeOff', fn: () => { s.forEach(x => x.hidden = true); S.sel.clear(); done(); } }, { t: 'Elimina', icon: 'trash', k: '⌫', danger: 1, fn: removeSel }];
}
function levelMenu(l) {
  const a = P().levels, i = a.indexOf(l); return [{ head: l.name }, { t: 'Rinomina', icon: 'text', fn: () => rename(l.id) }, { t: 'Duplica livello', icon: 'copy', fn: () => dupLevel(l) }, { t: 'Mostra solo questo', icon: 'eye', fn: () => { activate(l.id); solo(l); } }, '-',
    { t: 'Aggiungi livello sopra', icon: 'plus', fn: () => { activate(l.id); addLevel('above'); } }, { t: 'Aggiungi livello sotto', icon: 'plus', fn: () => { activate(l.id); addLevel('below'); } }, { t: 'Sposta su', icon: 'up', off: i === a.length - 1, fn: () => moveLevel(l, 1) }, { t: 'Sposta giù', icon: 'down', off: !i, fn: () => moveLevel(l, -1) }, '-', { t: 'Elimina livello', icon: 'trash', danger: 1, off: a.length < 2, fn: () => delLevel(l) }];
}
function viewItems() { const s = P().settings, t = (k, n) => ({ t: n, on: !!s[k], fn: () => { s[k] = !s[k]; done(); } }); return ['-', t('grid', 'Griglia'), t('markers', 'Punti'), t('names', 'Nomi di stanze e corridoi'), { t: 'Nomi di tutti gli oggetti', k: 'N', on: !!s.labels, fn: toggleLabels }, { t: 'Tracce degli altri livelli', on: s.ghost > 0, fn: () => { s.ghost = s.ghost ? 0 : .35; done(); } }, '-', ...Object.entries(THEMES).map(([k, T]) => ({ t: 'Tema ' + T.label.toLowerCase(), on: s.theme === k, fn: () => { s.theme = k; done(); } }))]; }
function toggleLabels() { const s = P().settings; s.labels = !s.labels; done(); toast(s.labels ? 'Nomi di tutti gli oggetti visibili.' : 'Visibili solo i nomi scelti oggetto per oggetto.'); }
const labelled = els => els.filter(e => e.type !== 'text'), allLabelled = els => labelled(els).every(e => labelShown(e, P().settings));
function rename(id) { S.rename = id; document.body.classList.remove('noL'); const e = byId(id); if (e) S.closed.delete(e.level); refresh(); const i = $('#tree input'); i?.focus(); i?.select(); }

/* ---------- Barra e strumenti ---------- */
const TOOLS = [['select', 'cursor', 'Seleziona', 'V'], ['hand', 'hand', 'Sposta la vista', 'H'], '-', ['room', 'room', 'Stanza', 'R'], ['pen', 'pen', 'Stanza a poligono', 'P'], ['free', 'free', 'Stanza a mano libera', 'F'], ['corridor', 'corridor', 'Corridoio', 'C'], ['wall', 'wall', 'Muro interno', 'W'], ['door', 'door', 'Porta', 'D'], ['opening', 'window', 'Finestra o buco nel muro', 'O'], ['stair', 'stairs', 'Scala tra livelli', 'S'], '-', ['area', 'area', 'Zona di terreno', 'Z'], ['path', 'path', 'Strada o tracciato', 'L'], '-', ['marker', 'pin', 'Punto', 'M'], ['note', 'note', 'Annotazione', 'I'], ['text', 'text', 'Testo', 'T']];
$('#tools').innerHTML = TOOLS.map(t => t === '-' ? '<hr>' : `<button data-t="${t[0]}" title="${t[2]} (${t[3]})" aria-label="${t[2]}">${icon(t[1], 18)}</button>`).join('');
$('#tools').onclick = e => { const b = e.target.closest('[data-t]'); if (b) setTool(b.dataset.t); };
const shapeSvg = k => `<svg class="shape" width="20" height="16" viewBox="-1 -1 22 18" aria-hidden="true"><path d="M${SHAPES[k].pts.map(([x, y]) => { const w = SHAPES[k].ratio || ['oct', 'cross', 'L'].includes(k) ? 16 : 20; return `${(x * w + (20 - w) / 2).toFixed(1)} ${(y * (k === 'ellipse' || k === 'rect' ? 12 : 16) + (k === 'ellipse' || k === 'rect' ? 2 : 0)).toFixed(1)}`; }).join('L')}Z"/></svg>`;
function syncTools() {
  document.querySelectorAll('#tools button').forEach(b => { const on = b.dataset.t === S.tool; b.classList.toggle('on', on); b.ariaPressed = on; });
  const o = S.opt, op = (k, v, h, t) => `<button class="op ${o[k] === v ? 'on' : ''}" data-o="${k}" data-v="${v}" title="${t}" aria-label="${t}" aria-pressed="${o[k] === v}">${h}</button>`, hint = s => `<span class="hint">${s}</span>`, n = (k, t, st = .5) => `<label>${t}<input type="number" data-n="${k}" value="${o[k]}" min="${k === 'wall' || k === 'pathW' ? .05 : .5}" max="50" step="${st}"></label>`;
  let h = ''; const t = S.tool;
  if (S.mode === 'iso') { const c = cam() || {}; h = `<label>Distanza<input type="range" data-c="spread" min="0" max="40" step=".5" value="${c.spread}"></label><label>Altezza muri<input type="range" data-c="walls" min="0" max="4" step=".1" value="${c.walls}"></label><button class="soft" data-a="reset">Reimposta vista</button>${hint('Trascina per ruotare, doppio clic per modificare un livello')}`; }
  else if (S.edit) h = hint(keys('Trascina un punto per spostarlo, un punto viola per aggiungerne, ⌥clic per rimuoverlo')) + '<button class="soft" data-a="endedit">Fine</button>';
  else if (t === 'room') h = `<div class="grp">${Object.entries(SHAPES).map(([k, s]) => op('shape', k, shapeSvg(k), s.label)).join('')}</div>${hint('Trascina per disegnare, clic per la misura base')}`;
  else if (t === 'free') h = `<div class="grp">${op('smooth', true, 'Curva', 'Contorno curvo')}${op('smooth', false, 'Spigoli', 'Contorno a spigoli')}</div>${hint('Tieni premuto e traccia il contorno')}`;
  else if (t === 'pen') h = `<label><input type="checkbox" data-b="penSmooth" ${o.penSmooth ? 'checked' : ''}>Curva</label>${hint(S.draft ? 'Clic sul primo punto o Invio per chiudere' : 'Clic per ogni angolo della stanza')}`;
  else if (t === 'corridor') h = n('width', 'Larghezza') + hint(S.draft?.branch ? 'Diramazione: clic per ogni svolta, Invio per finire' : S.draft ? 'Clic per ogni svolta, Invio per finire' : 'Trascina un tratto, oppure clic per ogni svolta');
  else if (t === 'wall') h = n('wall', 'Spessore', .05) + hint(S.draft ? 'Clic per ogni svolta, Invio per finire' : 'Trascina un tratto, oppure clic per ogni svolta');
  else if (t === 'door') h = `<div class="grp">${Object.entries(DOORS).filter(([k]) => !OPENINGS[k]).map(([k, l]) => op('door', k, l.replace('Porta chiusa a chiave', 'A chiave').replace('Passaggio segreto', 'Segreto').replace('Varco aperto', 'Varco'), l)).join('')}</div>${hint('Clic su un muro')}`;
  else if (t === 'opening') h = `<div class="grp">${Object.keys(OPENINGS).map(k => op('opening', k, icon(k) + DOORS[k], DOORS[k])).join('')}</div>${n('openingW', 'Larghezza')}${hint('Clic su un muro')}`;
  else if (t === 'area' || t === 'path') {
    const K = t === 'area' ? AREAS : PATHS, how = drawAs(), draw = t === 'area' ? 'areaDraw' : 'pathDraw';
    h = `<div class="grp">${Object.entries(K).map(([k, m]) => op(t, k, `<span class="dot" style="background:${m.color}"></span>`, m.label)).join('')}</div><b class="hint">${K[o[t]].label}</b><div class="grp">${op(draw, 'free', icon('free'), 'A mano libera')}${t === 'path' ? op(draw, 'line', icon('nodes'), 'A tratti') : op(draw, 'pen', icon('pen'), 'A poligono') + ['rect', 'circle', 'ellipse', 'tri', 'hex'].map(k => op(draw, k, shapeSvg(k), SHAPES[k].label)).join('')}</div>`;
    if (how !== 'room') h += `<label><input type="checkbox" data-b="${t}Smooth" ${o[t + 'Smooth'] ? 'checked' : ''}>Curva</label>`; if (t === 'path') h += n('pathW', 'Larghezza', .1);
    h += hint({ room: 'Trascina per disegnare, clic per la misura base', free: t === 'area' ? 'Tieni premuto e traccia il contorno' : 'Tieni premuto e traccia il percorso', pen: S.draft ? 'Clic sul primo punto o Invio per chiudere' : 'Clic per ogni angolo della zona', line: S.draft ? 'Clic per ogni svolta, Invio per finire' : 'Trascina un tratto, oppure clic per ogni svolta' }[how]);
  }
  else if (t === 'note') h = hint('Clic in un punto qualsiasi della mappa, poi scrivi');
  else if (t === 'stair') { const p = P(); h = `<label>Tipo<select data-s="stair">${Object.entries(STAIRS).map(([k, s]) => `<option value="${k}" ${o.stair === k ? 'selected' : ''}>${s.label}</option>`).join('')}</select></label><label>Porta a<select data-s="dest"><option value="up" ${o.dest === 'up' ? 'selected' : ''}>Livello sopra</option><option value="down" ${o.dest === 'down' ? 'selected' : ''}>Livello sotto</option>${p.levels.filter(l => l.id !== lvl().id).toReversed().map(l => `<option value="${l.id}" ${o.dest === l.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>${n('stairW', 'Larghezza')}${hint(STAIRS[o.stair].run ? `Trascina dall’inizio alla fine: ${esc(destName())}` : `Clic per collegare: ${esc(destName())}`)}`; }
  else if (t === 'marker') h = `<div class="grp">${Object.entries(MARKERS).filter(([k]) => k !== 'note').map(([k, m]) => op('marker', k, `<span class="dot" style="background:${m.color};color:#111">${icon(m.icon, 14)}</span>`, m.label)).join('')}</div>${hint(MARKERS[o.marker].label)}`;
  if (h && !['select', 'hand'].includes(t) && S.mode !== 'iso') h += `<label title="Lo strumento resta attivo dopo ogni inserimento"><input type="checkbox" data-b="keep" ${o.keep ? 'checked' : ''}>Ripeti</label>`;
  $('#opts').innerHTML = h;
}
$('#opts').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.o) { if (d.o === 'areaDraw' || d.o === 'pathDraw') cancelDraft(); if (d.o === 'path') { S.opt.pathW = PATHS[d.v].w; if (S.draft) S.draft.w = S.opt.pathW; } S.opt[d.o] = d.v === 'true' ? true : d.v === 'false' ? false : d.v; saveOpen(); syncTools(); } if (d.a === 'reset') { U().iso = null; fit(); syncTools(); } if (d.a === 'endedit') { S.edit = null; syncTools(); draw(); refresh(); } };
$('#opts').oninput = e => { const d = e.target.dataset, v = e.target.value; if (d.n && +v > 0) S.opt[d.n] = +v; if (d.b) { S.opt[d.b] = e.target.checked; if (S.draft && d.b.endsWith('Smooth')) S.draft.smooth = e.target.checked; } if (d.c) { const c = cam(), k = isoFit({ spread: d.c === 'spread' ? +v : c.spread, walls: d.c === 'walls' ? +v : c.walls, yaw: c.yaw, pitch: c.pitch }); U().iso = k; } saveOpen(); draw(); };
$('#opts').onchange = e => { const d = e.target.dataset; if (d.s) { S.opt[d.s] = e.target.value; saveOpen(); syncTools(); draw(); } };

for (const [i, n] of [['#newTab', 'plus'], ['#addLevel', 'plus'], ['#tL', 'sideL'], ['#tR', 'sideR'], ['#undo', 'undo'], ['#redo', 'redo'], ['#searchIc', 'search']]) $(i).innerHTML = icon(n);
$('#viewMenu').innerHTML = 'Vista' + icon('down', 12);
$('#leftFoot').innerHTML = `<button id="fOpen">${icon('upload')}Apri file</button><button id="fSave">${icon('download')}Salva file</button><button id="fAssets">${icon('cube')}Asset di gioco</button><button id="fHelp">${icon('help')}Scorciatoie</button>`;
$('#fOpen').onclick = () => $('#file').click(); $('#fSave').onclick = saveFile; $('#fAssets').onclick = () => assetsDialog(); $('#fHelp').onclick = help; $('#file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) importFile(f); };
$('#newTab').onclick = createProject; $('#undo').onclick = () => travel(-1); $('#redo').onclick = () => travel(1);
$('#tL').onclick = () => document.body.classList.toggle('noL'); $('#tR').onclick = () => document.body.classList.toggle('noR');
$('#mode').onclick = e => e.target.dataset.m && setMode(e.target.dataset.m); $('#export').onclick = exportDialog;
$('#viewMenu').onclick = e => menuAt(e.currentTarget, viewItems().slice(1));
$('#zoom').onclick = e => menuAt(e.currentTarget, [{ t: 'Ingrandisci', k: '+', fn: () => zoomAt(1.25) }, { t: 'Riduci', k: '−', fn: () => zoomAt(.8) }, { t: 'Adatta alla vista', k: '1', fn: fit }, { t: '100%', k: '0', fn: () => zoomAt(32 / cam().zoom) }]);
$('#addLevel').onclick = e => menuAt(e.currentTarget, [{ t: `Sopra “${lvl().name}”`, icon: 'up', fn: () => addLevel('above') }, { t: `Sotto “${lvl().name}”`, icon: 'down', fn: () => addLevel('below') }, { t: `Duplica “${lvl().name}”`, icon: 'copy', fn: () => dupLevel(lvl()) }]);
$('#crumb').onclick = e => menuAt(e.currentTarget, [{ head: 'Livello attivo' }, ...P().levels.toReversed().map(l => ({ t: l.name, on: l.id === lvl().id, fn: () => activate(l.id) }))]);
$('#home').onclick = e => { const open = new Set(S.open.map(p => p.id)), old = index().filter(x => !open.has(x.id)); menuAt(e.currentTarget, [{ t: 'Nuova mappa', icon: 'plus', fn: createProject }, { t: 'Apri file…', icon: 'upload', fn: () => $('#file').click() }, { t: 'Salva file', icon: 'download', k: '⌘S', fn: saveFile }, { t: 'Esporta pacchetto…', icon: 'layers', k: '⌘E', fn: exportDialog }, { t: 'Apri la mappa di esempio', icon: 'star', fn: () => { const p = demoProject(); saveProject(p); openProject(p); } }, old.length && '-', old.length && { head: 'Mappe chiuse' }, ...old.slice(0, 12).map(x => ({ t: x.name, icon: 'file', fn: () => loadProject(x.id) })), '-', { t: `Elimina “${P().name}”…`, icon: 'trash', danger: 1, fn: () => deleteProject(S.cur, P().name) }]); };
function loadProject(id) { try { const raw = store.get(KEY + '.p.' + id), p = sanitizeProject(raw); openProject(p); return true; } catch { toast('Questa mappa non è più disponibile nel browser.'); return false; } }
{ const g = $('#gizmo'); let d = null; g.onpointerdown = e => { d = { x: e.clientX, y: e.clientY, m: 0 }; g.setPointerCapture(e.pointerId); }; g.onpointermove = e => { if (!d) return; const x = e.clientX - d.x, y = e.clientY - d.y; if (!d.m && Math.hypot(x, y) < 4) return; d.m = 1; if (S.mode !== 'iso') { setMode('iso'); cancelAnimationFrame(S.anim); U().iso = isoFit(); } orbit(x * 1.4, y * 1.4); d.x = e.clientX; d.y = e.clientY; }; g.onpointerup = () => { g.moved = d?.m; d = null; }; g.onclick = () => { if (!g.moved) setMode(S.mode === 'iso' ? 'plan' : 'iso'); g.moved = 0; }; }

function syncBar() {
  const p = P(), h = S.hist[p.id], L = levelEls(p, lvl().id), n = t => L.filter(e => e.type === t).length; $('#undo').disabled = !h.i; $('#redo').disabled = h.i >= h.a.length - 1;
  $('#crumb').innerHTML = `<span>${esc(p.name)} /</span><b>${esc(lvl().name)}</b>${icon('down', 12)}`; document.querySelectorAll('#mode button').forEach(b => { b.classList.toggle('on', b.dataset.m === S.mode); b.ariaPressed = b.dataset.m === S.mode; });
  $('#stats').innerHTML = `<span>Stanze: ${n('room')}</span><span>Corridoi: ${n('corridor')}</span><span>Punti: ${n('marker')}</span>`; stage.className = p.settings.theme === 'paper' ? 'light' : p.settings.theme === 'blueprint' ? 'blue' : ''; document.title = `${p.name} — Dedalo`;
}
function renderTabs() {
  $('#tabs').innerHTML = S.open.map(p => `<div class="tab ${p.id === S.cur ? 'on' : ''}"><button role="tab" aria-selected="${p.id === S.cur}" data-id="${p.id}" title="Doppio clic per rinominare">${esc(p.name)}</button><button class="ib" data-close="${p.id}" title="Chiudi (resta salvata)" aria-label="Chiudi ${esc(p.name)}">${icon('x', 12)}</button></div>`).join('');
}
$('#tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.close) closeProject(b.dataset.close); else if (b.dataset.id !== S.cur) switchTo(b.dataset.id); };
$('#tabs').ondblclick = e => { if (e.target.dataset.id) { select([]); document.body.classList.remove('noR'); const i = $('#right .title'); i?.focus(); i?.select(); } };

/* ---------- Albero dei livelli ---------- */
const typeIcon = e => e.type === 'marker' ? MARKERS[e.kind].icon : isOpening(e) ? e.kind : { room: 'room', corridor: 'corridor', wall: 'wall', door: 'door', stair: 'stairs', text: 'text', area: 'area', path: 'path' }[e.type];
const haystack = e => [e.name, typeName(e), e.kind && (MARKERS[e.kind]?.label || DOORS[e.kind]), e.ann.setting, e.ann.desc, e.ann.tags, ...['enemies', 'items', 'events', 'fields'].flatMap(k => e.ann[k].flatMap(x => [x.name, x.note])), ...assetsIn(P(), e).map(a => a.name)].join(' ').toLowerCase();
function renderTree() {
  const p = P(), q = S.q.trim().toLowerCase(), C = codes(p), act = lvl().id; let h = '', found = 0;
  const name = (id, n) => S.rename === id ? `<input value="${esc(n)}" data-rn="${id}" aria-label="Nuovo nome">` : `<span class="nm">${esc(n)}</span>`;
  const row = (e, d, tw = '') => { found++; const M = e.type === 'marker' ? e.color || MARKERS[e.kind].color : isGround(e) && (e.color || groundKind(e).color); return `<div class="row ${S.sel.has(e.id) ? 'sel' : ''} ${e.hidden ? 'off' : ''}" data-el="${e.id}" tabindex="0" style="padding-left:${d}px">${tw || '<span class="tw"></span>'}${M ? `<span style="color:${M}">${icon(typeIcon(e), 14)}</span>` : icon(typeIcon(e), 14)}${name(e.id, e.name)}${C[e.id] ? `<span class="cd">${C[e.id]}</span>` : ''}<button class="ib ${e.locked ? 'keep' : ''}" data-lock title="${e.locked ? 'Sblocca' : 'Blocca'}" aria-label="${e.locked ? 'Sblocca' : 'Blocca'}">${icon(e.locked ? 'lock' : 'unlock', 13)}</button><button class="ib ${e.hidden ? 'keep' : ''}" data-eye title="${e.hidden ? 'Mostra' : 'Nascondi'}" aria-label="${e.hidden ? 'Mostra' : 'Nascondi'}">${icon(e.hidden ? 'eyeOff' : 'eye', 13)}</button></div>`; };
  for (let i = p.levels.length - 1; i >= 0; i--) {
    const l = p.levels[i], shut = !q && S.closed.has(l.id), all = p.els.filter(e => onLevel(e, l.id)), match = e => !q || haystack(e).includes(q); if (q && !all.some(match)) continue;
    h += `<div class="row lvl ${l.id === act ? 'act' : ''} ${l.visible ? '' : 'off'}" data-l="${l.id}" tabindex="0"><button class="tw" data-tw aria-label="${shut ? 'Espandi' : 'Comprimi'} ${esc(l.name)}" aria-expanded="${!shut}">${icon(shut ? 'right' : 'down', 12)}</button>${icon('layers', 14)}${name(l.id, l.name)}<button class="ib" data-more title="Altre azioni" aria-label="Azioni per ${esc(l.name)}">${icon('list', 13)}</button><button class="ib ${l.locked ? 'keep' : ''}" data-lock title="${l.locked ? 'Sblocca livello' : 'Blocca livello'}" aria-label="${l.locked ? 'Sblocca livello' : 'Blocca livello'}">${icon(l.locked ? 'lock' : 'unlock', 13)}</button><button class="ib keep" data-eye title="${l.visible ? 'Nascondi livello' : 'Mostra livello'}" aria-label="${l.visible ? 'Nascondi livello' : 'Mostra livello'}">${icon(l.visible ? 'eye' : 'eyeOff', 13)}</button></div>`;
    if (shut) continue; const own = new Map(), loose = []; for (const m of all.filter(e => e.type === 'marker')) { const s = spaceAt(p, l.id, [m.x, m.y]); s ? own.set(s.id, [...own.get(s.id) || [], m]) : loose.push(m); }
    const hid = new Set(); for (const t of ['room', 'corridor', 'stair', 'door', 'wall', 'area', 'path', 'text']) for (const e of all.filter(e => e.type === t)) {
      const kids = (own.get(e.id) || []).filter(match), show = match(e); (own.get(e.id) || []).forEach(m => hid.add(m.id)); if (!show && !kids.length) continue; const c = !q && S.closed.has(e.id);
      h += row(e, 16, kids.length ? `<button class="tw" data-tw aria-label="${c ? 'Espandi' : 'Comprimi'} ${esc(e.name)}" aria-expanded="${!c}">${icon(c ? 'right' : 'down', 12)}</button>` : ''); if (!c) h += kids.map(m => row(m, 32)).join('');
    }
    h += loose.filter(match).map(m => row(m, 16)).join(''); if (!all.length) h += '<div class="none">Livello vuoto. Premi R per disegnare una stanza.</div>';
  }
  if (q && !found) h = '<div class="none" style="padding-left:10px">Nessun risultato. La ricerca include nomi, tag e annotazioni.</div>'; const t = $('#tree'), y = t.scrollTop; t.innerHTML = h; t.scrollTop = y;
}
$('#q').oninput = e => { S.q = e.target.value; renderTree(); };
$('#tree').onclick = e => {
  const r = e.target.closest('.row'); if (!r || e.target.matches('input')) return; const b = e.target.closest('button'), el = r.dataset.el && byId(r.dataset.el), l = r.dataset.l && P().levels.find(x => x.id === r.dataset.l), id = (el || l).id;
  if (b && 'tw' in b.dataset) { S.closed.has(id) ? S.closed.delete(id) : S.closed.add(id); return renderTree(); }
  if (b && 'more' in b.dataset) return menuAt(b, levelMenu(l)); if (b && 'lock' in b.dataset) { (el || l).locked = !(el || l).locked; return done(); }
  if (b && 'eye' in b.dataset) { if (l) { if (e.altKey) return solo(l); l.visible = !l.visible; } else { el.hidden = !el.hidden; } return done(); }
  if (l) return activate(l.id); if (e.shiftKey || e.metaKey || e.ctrlKey) return select([el.id], true); goto(el); $(`#tree [data-el="${el.id}"]`)?.focus({ preventScroll: true });
};
$('#tree').ondblclick = e => { const r = e.target.closest('.row'); if (r && !e.target.closest('button,input')) rename(r.dataset.el || r.dataset.l); };
$('#tree').oncontextmenu = e => { const r = e.target.closest('.row'); if (!r) return; e.preventDefault(); if (r.dataset.l) return menu(e.clientX, e.clientY, levelMenu(P().levels.find(l => l.id === r.dataset.l))); if (!S.sel.has(r.dataset.el)) goto(byId(r.dataset.el)); menu(e.clientX, e.clientY, elementMenu()); };
$('#tree').onkeydown = e => { const i = e.target; if (i.matches('input')) { e.stopPropagation(); if (e.key === 'Enter') i.blur(); if (e.key === 'Escape') { S.rename = null; renderTree(); } } else if (e.key === 'Enter' && i.matches('.row')) { e.preventDefault(); i.click(); } };
$('#tree').addEventListener('focusout', e => { const i = e.target; if (!i.dataset.rn || S.rename !== i.dataset.rn) return; const o = byId(i.dataset.rn) || P().levels.find(l => l.id === i.dataset.rn); S.rename = null; if (i.value.trim()) o.name = i.value.trim(); setTimeout(done); });

/* ---------- Pannello proprietà ---------- */
const F = {
  fr: (n, v) => `<div class="fr"><span>${n}</span><div class="v">${v}</div></div>`,
  num: (k, v, pre, a = '') => `<div class="pre"><i>${pre}</i><input type="number" data-k="${k}" value="${v === '' ? '' : round(v)}" step="${S.opt.snap || .1}" aria-label="${pre}" ${a}></div>`,
  sel: (k, v, o, lab = '') => `<select data-k="${k}" aria-label="${lab}">${o.map(([a, b]) => `<option value="${esc(a)}" ${a === v ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>`,
  chk: (k, v, n) => `<label class="chk"><input type="checkbox" data-k="${k}" ${v ? 'checked' : ''}>${n}</label>`,
  range: (k, v, a, b, s, n) => `<input type="range" data-k="${k}" value="${v}" min="${a}" max="${b}" step="${s}" aria-label="${n}">`,
  color: c => `<div class="sw"><button class="auto ${c ? '' : 'on'}" data-col="" title="Colore del tema" aria-label="Colore del tema"></button>${SWATCHES.map(s => `<button class="${s === c ? 'on' : ''}" style="background:${s}" data-col="${s}" title="${s}" aria-label="Colore ${s}"></button>`).join('')}<label class="${c && !SWATCHES.includes(c) ? 'on' : ''}" title="Colore personalizzato"><input type="color" data-k="el.color" value="${c || '#55565e'}" aria-label="Colore personalizzato"></label></div>`,
  /* Campo collegato alla libreria: mostra il nome completo, nella mappa resta il @tag. */
  asset: (at, o, of = selEls()[0].id, mixed) => `<input class="note" type="text" data-ak="${at}" data-of="${of}" value="${esc(assignedAsset(P(), o))}" title="${esc(assignedAsset(P(), o))}" placeholder="${mixed ? 'Asset diversi' : 'Asset del nemico'}" aria-label="Asset del nemico" autocomplete="off">`,
  /* Punto già sulla mappa: nome e dettagli sono quelli del punto stesso. */
  placed: m => { const M = MARKERS[m.kind], d = m.ann.desc, at = `data-k="mk.${m.id}.desc" placeholder="Dettagli" aria-label="Dettagli di ${esc(m.name)}"`; return `<div class="item"><span class="mk" style="color:${m.color || M.color}" title="${M.label}">${icon(M.icon, 15)}</span><input type="text" data-k="mk.${m.id}.name" value="${esc(m.name)}" aria-label="Nome (${M.label})"><button class="ib go" data-go="${m.id}" title="Vai al punto sulla mappa" aria-label="Vai a ${esc(m.name)}">${icon('right', 13)}</button>${/\n/.test(d) ? `<textarea class="note" ${at}>${esc(d)}</textarea>` : `<input class="note" type="text" ${at} value="${esc(d)}">`}${LIST_KINDS.enemies.includes(m.kind) ? F.asset('ann', m.ann, m.id) : ''}</div>`; },
  list: (k, t, rows, ph, pin, marks = []) => `<div class="sec"><h3>${t}<button class="ib" data-add="${k}" title="Aggiungi" aria-label="Aggiungi a ${t}">${icon('plus')}</button></h3>${rows.length ? rows.map((r, i) => k === 'fields' ? `<div class="item f"><input type="text" data-k="ann.fields.${i}.name" value="${esc(r.name)}" placeholder="Campo" aria-label="Nome del campo"><input type="text" data-k="ann.fields.${i}.note" value="${esc(r.note)}" placeholder="Valore" aria-label="Valore"><button class="ib" data-del="${k}.${i}" aria-label="Rimuovi">${icon('x', 13)}</button></div>` : `<div class="item"><input type="number" min="1" step="1" data-k="ann.${k}.${i}.qty" value="${+r.qty || 1}" aria-label="Quantità"><input type="text" data-k="ann.${k}.${i}.name" value="${esc(r.name)}" placeholder="${ph}" aria-label="Nome"><button class="ib" data-pin="${pin}.${k}.${i}" title="Aggiungi come punto sulla mappa" aria-label="Aggiungi come punto sulla mappa">${icon('pin', 13)}</button><button class="ib" data-del="${k}.${i}" title="Rimuovi" aria-label="Rimuovi">${icon('x', 13)}</button><input class="note" type="text" data-k="ann.${k}.${i}.note" value="${esc(r.note)}" placeholder="Dettagli" aria-label="Dettagli">${k === 'enemies' ? F.asset(`ann.${k}.${i}`, r) : ''}</div>`).join('') : ''}${marks.map(F.placed).join('')}</div>`
};
/* Proprietà comuni di più punti: valgono per i nemici selezionati o, se non ce ne sono, per tutti i punti. Un valore non uguale per tutti resta vuoto finché non se ne sceglie uno. */
const isEnemy = e => e.type === 'marker' && LIST_KINDS.enemies.includes(e.kind);
const groupOf = s => { const E = s.filter(isEnemy); return E.length ? E : s.filter(e => e.type === 'marker'); };
function groupSec(s) {
  const g = groupOf(s); if (!g.length) return ''; const E = isEnemy(g[0]), all = f => g.every(e => f(e) === f(g[0])), name = all(e => e.name), kind = all(e => e.kind), desc = all(e => e.ann.desc), same = all(e => e.ann.asset || '');
  return `<div class="sec"><h3>${E ? 'Nemici' : 'Punti'} (${g.length})</h3>${F.fr('Nome', `<input type="text" data-k="grp.name" value="${name ? esc(g[0].name) : ''}" placeholder="${name ? '' : 'Nomi diversi'}" aria-label="Nome per tutti">`)}${F.fr('Tipo', F.sel('grp.kind', kind ? g[0].kind : '', [...(kind ? [] : [['', 'Tipi diversi']]), ...Object.entries(MARKERS).map(([a, b]) => [a, b.label])], 'Tipo per tutti'))}${E ? F.fr('Asset', F.asset('ann', same ? g[0].ann : {}, g.map(e => e.id).join(' '), !same)) : ''}<textarea data-k="grp.desc" placeholder="${desc ? 'Dettagli, comportamento, ricompense' : 'Dettagli diversi: ciò che scrivi li sostituisce tutti'}" aria-label="Dettagli per tutti">${desc ? esc(g[0].ann.desc) : ''}</textarea></div>`;
}
/* Selezione rapida di punti simili: stesso nome, stessa stanza o tutto il livello. */
function similarItems(e) {
  const p = P(), E = isEnemy(e), like = x => x.type === 'marker' && usable(x) && (E ? isEnemy(x) : x.kind === e.kind), L = levelEls(p, e.level).filter(like), r = spaceAt(p, e.level, [e.x, e.y]), what = E ? 'Nemici' : MARKERS[e.kind].plural || MARKERS[e.kind].label;
  const it = (t, a) => ({ t: `${t} (${a.length})`, off: a.length < 2, fn: () => select(a.map(x => x.id)) });
  return [{ head: 'Seleziona' }, it(`Con lo stesso nome`, L.filter(x => x.name === e.name)), r && it(`${what} in “${r.name}”`, markersIn(p, r).filter(like)), it(`${what} del livello`, L)];
}
const enemiesIn = e => ['room', 'corridor'].includes(e.type) ? markersIn(P(), e).filter(x => isEnemy(x) && usable(x)) : [];
const assetRows = (p, o) => assetsIn(p, o).map(a => `<button data-asset="${esc(a.tag)}" title="${esc(a.name)}">${icon('cube', 14)}<span class="full">${esc(a.name)}</span></button>`).join('');
const assetSec = (p, e) => `<div class="sec"><h3>Asset${e.type === 'text' ? '' : `<button class="ib" data-tagin title="Tagga un asset nelle note" aria-label="Tagga un asset nelle note">${icon('plus')}</button>`}</h3><div class="links" id="elAssets">${assetRows(p, e)}</div><p class="empty">Scrivi @ in qualsiasi testo per taggare un asset.</p></div>`;
const levelOpts = () => P().levels.toReversed().map(l => [l.id, l.name]);
function renderPanel() {
  acClose();
  const p = P(), s = selEls(), C = codes(p), k = p.settings.metres; let h = '';
  if (!s.length) {
    const l = lvl(), g = p.settings;
    h = `<div class="sec"><input type="text" class="title" data-k="prj.name" value="${esc(p.name)}" aria-label="Nome della mappa"><div class="meta">Mappa</div></div>
    <div class="sec"><h3>Livello attivo</h3>${F.fr('Nome', `<input type="text" data-k="lvl.name" value="${esc(l.name)}" aria-label="Nome del livello">`)}${F.fr('Altezza', F.num('lvl.height', l.height, 'm', 'min=".5"'))}${F.fr('Opacità', F.range('lvl.opacity', l.opacity, .1, 1, .05, 'Opacità del livello'))}<textarea data-k="lvl.desc" placeholder="Note sul livello" aria-label="Note sul livello">${esc(l.desc)}</textarea></div>
    <div class="sec"><h3>Disegno</h3>${F.fr('Aggancio', F.sel('opt.snap', String(S.opt.snap), [['1', '1 cella'], ['0.5', 'Mezza cella'], ['0.25', 'Un quarto'], ['0', 'Libero']], 'Aggancio alla griglia'))}${F.fr('Una cella', F.num('set.metres', g.metres, 'm', 'min=".01"'))}${F.fr('Muri', F.range('set.wall', g.wall, .1, .6, .05, 'Spessore dei muri'))}${F.fr('Altri livelli', F.range('set.ghost', g.ghost, 0, 1, .05, 'Visibilità delle tracce degli altri livelli'))}${F.fr('Tema', F.sel('set.theme', g.theme, Object.entries(THEMES).map(([a, t]) => [a, t.label]), 'Tema'))}${F.chk('set.carry', g.carry, 'Le stanze trascinano contenuto e porte')}</div>`;
    const st = p.els.filter(e => e.type === 'stair'); if (st.length) h += `<div class="sec"><h3>Collegamenti tra livelli</h3><div class="links">${st.map(e => `<button data-go="${e.id}">${icon('stairs', 14)}<span class="nm">${esc(e.name)}</span><span class="cd">${esc(p.levels[levelIndex(p, e.a.level)].name)} → ${esc(p.levels[levelIndex(p, e.b.level)].name)}</span></button>`).join('')}</div></div>`;
  } else if (s.length > 1) {
    h = `<div class="sec"><h2 style="font-size:15px;padding:5px 0">${s.length} ${s.every(isEnemy) ? 'nemici' : 'oggetti'} selezionati</h2></div>${groupSec(s)}<div class="sec"><h3>Colore</h3>${F.color(s.every(e => e.color === s[0].color) ? s[0].color : null)}</div>${p.levels.length > 1 ? `<div class="sec">${F.fr('Livello', F.sel('multi.level', lvl().id, levelOpts(), 'Livello'))}</div>` : ''}${labelled(s).length ? `<div class="sec">${F.chk('el.showLabel', allLabelled(s), 'Mostra i nomi sulla mappa')}</div>` : ''}<div class="acts"><button class="soft" data-act="dup">Duplica</button><button class="soft danger" data-act="del">Elimina</button></div>`;
  } else {
    const e = s[0], a = e.ann, space = e.type === 'room' || e.type === 'corridor';
    h = `<div class="sec"><input type="text" class="title" data-k="el.name" value="${esc(e.name)}" aria-label="${e.type === 'text' ? 'Testo' : 'Nome'}"><div class="meta">${C[e.id] ? `<span>${C[e.id]}</span>` : ''}<span>${e.type === 'marker' ? MARKERS[e.kind].label : e.type === 'door' ? DOORS[e.kind] : e.type === 'stair' ? STAIRS[e.kind].label : typeName(e)}</span>${e.locked ? '<span>Bloccato</span>' : ''}</div></div>`;
    if (space) h += `<div class="sec"><h3>Annotazioni</h3>${F.fr('Ambiente', `<input type="text" list="amb" data-k="ann.setting" value="${esc(a.setting)}" placeholder="Es. Cripta" aria-label="Tipo di ambientazione">`)}<datalist id="amb">${SETTINGS_LIST.map(x => `<option value="${x}">`).join('')}</datalist>${F.fr('Tag', `<input type="text" data-k="ann.tags" value="${esc(a.tags)}" placeholder="Separati da virgola" aria-label="Tag">`)}<textarea data-k="ann.desc" placeholder="Descrizione, atmosfera, note di design. @ per taggare un asset" aria-label="Descrizione">${esc(a.desc)}</textarea></div>${assetSec(p, e)}${F.list('enemies', 'Nemici', a.enemies, 'Tipo di nemico', 'enemy', placedIn(p, e, 'enemies'))}${F.list('items', 'Oggetti', a.items, 'Oggetto', 'item', placedIn(p, e, 'items'))}${F.list('events', 'Eventi e interazioni', a.events, 'Evento', 'interact', placedIn(p, e, 'events'))}${F.list('fields', 'Altri campi', a.fields)}`;
    else if (e.type !== 'text') h += `<div class="sec"><h3>Annotazioni</h3>${e.type === 'marker' && (['enemy', 'boss'].includes(e.kind) || a.asset) ? F.fr('Asset', F.asset('ann', a)) : ''}${e.kind === 'note' ? F.fr('Tag', `<input type="text" data-k="ann.tags" value="${esc(a.tags)}" placeholder="Separati da virgola" aria-label="Tag">`) : ''}<textarea data-k="ann.desc" placeholder="${e.kind === 'note' ? 'Testo dell’annotazione. @ per taggare un asset' : e.type === 'marker' ? 'Dettagli, comportamento, ricompense' : 'Note'}" aria-label="Note">${esc(a.desc)}</textarea></div>${assetSec(p, e)}${e.type === 'marker' || e.type === 'stair' ? F.list('fields', 'Altri campi', a.fields) : ''}`;
    if (space) {
      const m = markersIn(p, e), c = connections(p, e); if (m.length) h += `<div class="sec"><h3>Punti nella stanza</h3><div class="links">${m.map(x => `<button data-go="${x.id}"><span style="color:${x.color || MARKERS[x.kind].color}">${icon(typeIcon(x), 14)}</span><span class="nm">${esc(x.name)}</span></button>`).join('')}</div></div>`.replace('nella stanza', e.type === 'room' ? 'nella stanza' : 'nel corridoio');
      if (c.length) h += `<div class="sec"><h3>Collegata a</h3><div class="links">${c.map(x => `<button data-go="${x.el.id}">${icon(typeIcon(x.el), 14)}<span class="nm">${esc(x.el.name)}</span><span class="cd">${['diretto', 'scala'].includes(x.via) ? '' : esc(x.via)}</span></button>`).join('')}</div></div>`.replace('Collegata', e.type === 'room' ? 'Collegata' : 'Collegato');
    }
    h += (e.type === 'text' ? assetSec(p, e) : '') + '<div class="sec"><h3>Geometria</h3>';
    if (isGround(e)) h += F.fr('Tipo', F.sel('el.kind', e.kind, Object.entries(e.type === 'area' ? AREAS : PATHS).map(([a, b]) => [a, b.label]), e.type === 'area' ? 'Tipo di zona' : 'Tipo di tracciato'));
    if (isBox(e)) h += F.fr('Posizione', F.num('box.x', e.x, 'X') + F.num('box.y', e.y, 'Y')) + F.fr('Misure', F.num('box.w', e.w, 'L', 'min=".5"') + F.num('box.h', e.h, 'P', 'min=".5"')) + F.fr('Rotazione', F.num('box.rot', e.rot, '°')) + F.fr('Forma', F.sel('shape', SHAPES[e.shape] ? e.shape : 'free', [...Object.entries(SHAPES).map(([a, b]) => [a, b.label]), ...(SHAPES[e.shape] ? [] : [['free', 'Disegnata a mano']])], 'Forma')) + (SHAPES[e.shape]?.round ? '' : F.chk('el.smooth', e.smooth, 'Contorno curvo')) + `<p class="empty">${sizeLabel(p, e.w, e.h)}</p>`;
    else if (e.type === 'path') h += F.fr('Larghezza', F.num('el.w', e.w, '↔', 'min=".05"')) + F.chk('el.smooth', e.smooth, 'Linea curva') + `<p class="empty">Lunghezza ${num(lineLength(pathLine(e)) * k)} m</p>`;
    else if (e.type === 'corridor' || e.type === 'wall') h += F.fr(e.type === 'wall' ? 'Spessore' : 'Larghezza', F.num('el.w', e.w, '↔', 'min=".05"')) + (e.type === 'corridor' ? cornerFields(e) + `<p class="empty">Lunghezza ${num(lineLength(corridorLine(e)) * k)} m</p>` : '');
    else if (e.type === 'stair') h += F.fr('Tipo', F.sel('el.kind', e.kind, Object.entries(STAIRS).map(([a, b]) => [a, b.label]), 'Tipo di scala')) + F.fr('Larghezza', F.num('el.w', e.w, '↔', 'min=".5"')) + ['a', 'b'].map(q => `${F.fr(q === 'a' ? 'Inizio' : 'Fine', F.sel(`end.${q}.level`, e[q].level, levelOpts(), q === 'a' ? 'Livello di inizio' : 'Livello di fine'))}${F.fr('', F.num(`end.${q}.x`, e[q].x, 'X') + F.num(`end.${q}.y`, e[q].y, 'Y'))}`).join('');
    else { h += F.fr('Posizione', F.num('el.x', e.x, 'X') + F.num('el.y', e.y, 'Y')); if (e.type === 'marker') h += F.fr('Tipo', F.sel('el.kind', e.kind, Object.entries(MARKERS).map(([a, b]) => [a, b.label]), 'Tipo di punto')); if (e.type === 'door') h += F.fr('Tipo', F.sel('el.kind', e.kind, Object.entries(DOORS), 'Tipo di porta o apertura')) + F.fr('Larghezza', F.num('el.w', e.w, '↔', 'min=".3"')) + F.fr('Rotazione', F.num('el.rot', e.rot, '°')) + (isOpening(e) ? F.fr('Da terra', F.num('el.sill', openingSize(e).sill, 'm', 'min="0"')) + F.fr('Altezza', F.num('el.tall', openingSize(e).tall, 'm', 'min=".1"')) + F.chk('el.pass', passable(e), 'Ci si può passare') : F.chk('el.flip', e.flip, 'Apri dall’altro lato') + F.chk('el.hinge', e.hinge, 'Cardini a destra')); if (e.type === 'text') h += F.fr('Dimensione', F.num('el.size', e.size, 'T', 'min=".2"')) + F.fr('Rotazione', F.num('el.rot', e.rot, '°')); }
    if (e.type !== 'text') h += F.chk('el.showLabel', labelShown(e, p.settings), 'Mostra il nome sulla mappa');
    if (e.type !== 'stair' && p.levels.length > 1) h += F.fr('Livello', F.sel('multi.level', e.level, levelOpts(), 'Livello'));
    h += `</div><div class="sec"><h3>Colore</h3>${F.color(e.color)}</div><div class="acts">${isBox(e) ? '<button class="soft" data-act="verts">Modifica vertici</button>' : ''}${e.type === 'stair' ? '<button class="soft" data-act="other">Vai all’altro livello</button>' : ''}${e.type === 'marker' ? '<button class="soft" data-act="similar" aria-haspopup="menu">Seleziona simili…</button>' : ''}${enemiesIn(e).length ? `<button class="soft" data-act="enemies">Seleziona i nemici (${enemiesIn(e).length})</button>` : ''}<button class="soft" data-act="dup">Duplica</button><button class="soft danger" data-act="del">Elimina</button></div>`;
  }
  const r = $('#right'), key = [...S.sel].join() + '|' + (s.length ? '' : lvl().id), y = r.dataset.key === key ? r.scrollTop : 0; r.innerHTML = h; if (innerWidth < 980 && r.dataset.key && r.dataset.key !== key) document.body.classList.toggle('noR', !s.length); r.dataset.key = key; r.scrollTop = y;
}
/* Angoli curvi per tutto il corridoio. Con raggi diversi il campo resta vuoto: scrivendo un valore si uniformano. */
function cornerFields(e) {
  const R = e.pts.slice(1, -1).map(q => q[2] || 0); if (!R.length) return ''; const same = R.every(r => r === R[0]);
  return F.chk('cor.curve', R.every(r => r > 0), 'Angoli curvi') + (R.some(r => r > 0) ? F.fr('Raggio', F.num('cor.r', same ? R[0] : '', '◜', 'min="0"')) : '');
}
function setField(k, v, input) {
  const p = P(), e = selEls()[0], [a, ...r] = k.split('.'); if (input.type === 'number') { if (v === '' || !Number.isFinite(+v)) return; v = +v; if (input.min !== '' && v < +input.min) return; } if (input.type === 'range') v = +v; if (input.type === 'checkbox') v = input.checked;
  if (a === 'prj') p.name = v; else if (a === 'lvl') lvl()[r[0]] = v; else if (a === 'set') p.settings[r[0]] = v; else if (a === 'opt') { S.opt[r[0]] = +v; saveOpen(); return; }
  else if (a === 'mk') { const m = byId(r[0]); if (!m) return; if (r[1] === 'name') m.name = v; else m.ann.desc = v; }
  else if (a === 'grp') { if (!v && r[0] !== 'desc') return; for (const m of groupOf(selEls())) if (r[0] === 'desc') m.ann.desc = v; else m[r[0]] = v; }
  else if (a === 'multi') return; else if (a === 'ann') { const o = r.slice(0, -1).reduce((o, x) => o[x], e.ann); o[r.at(-1)] = v; }
  else if (a === 'box') { const b = { [r[0]]: v }; if (SHAPES[e.shape]?.ratio && (r[0] === 'w' || r[0] === 'h')) b.w = b.h = v; setBox(e, b); }
  else if (a === 'shape') { if (v === 'free') return; delete e.pts; e.shape = v; e.smooth = false; if (SHAPES[v].ratio) setBox(e, { w: Math.max(e.w, e.h), h: Math.max(e.w, e.h) }); }
  else if (a === 'cor') { const n = r[0] === 'curve' ? (v ? cornerRadius(e) : 0) : v; e.pts = e.pts.map((q, i) => n > 0 && isCorner(e.pts, i) ? [q[0], q[1], r[0] === 'curve' && q[2] > 0 ? q[2] : n] : [q[0], q[1]]); }
  else if (a === 'end') { if (r[1] === 'level') { const o = e[r[0] === 'a' ? 'b' : 'a']; if (o.level === v) o.level = e[r[0]].level; } e[r[0]][r[1]] = v; e.level = e.a.level; }
  else if (r[0] === 'showLabel') selEls().forEach(x => setLabel(x, p.settings, v)); else if (r[0] === 'color') selEls().forEach(x => x.color = v); else e[r[0]] = v;
  changed(true);
}
$('#right').oninput = e => { const k = e.target.dataset.k; if (k && e.target.tagName !== 'SELECT') { setField(k, e.target.value, e.target); syncAssets(); if (['el.name', 'grp.name', 'lvl.name', 'prj.name'].includes(k) || /^mk\..+\.name$/.test(k)) { renderTree(); renderTabs(); syncBar(); } } };
$('#right').onchange = e => {
  const i = e.target, k = i.dataset.k; if (i.dataset.ak) return typedAsset(i); if (!k) return; if (k === 'multi.level') return toLevel(i.value); if (i.tagName === 'SELECT') setField(k, i.value, i);
  if (/^(el|lvl|prj)\.name$/.test(k) && !i.value.trim()) { setField(k, k === 'prj.name' ? 'Mappa senza nome' : k === 'lvl.name' ? 'Livello' : typeName(selEls()[0]), i); }
  if (/^mk\..+\.name$/.test(k) && !i.value.trim()) setField(k, MARKERS[byId(k.split('.')[1]).kind].label, i);
  commit(); renderTree(); renderTabs(); syncBar(); if (i.tagName === 'SELECT' || i.type === 'number' || i.type === 'color' || i.type === 'checkbox' || k.endsWith('.name')) { const next = () => { const { k: f, ak, of } = document.activeElement?.dataset || {}; renderPanel(); if (f || ak) $(f ? `#right [data-k="${f}"]` : `#right [data-ak="${ak}"][data-of="${of}"]`)?.focus(); }; setTimeout(next); } draw();
};
$('#right').onkeydown = e => { if (e.key === 'Enter' && e.target.matches('input')) e.target.blur(); if (e.key === 'Escape') { e.stopPropagation(); e.target.blur(); cv.focus(); } };
$('#right').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, el = selEls()[0];
  if (d.asset) return assetsDialog(d.asset); if ('tagin' in d) { const t = $('#right [data-k="ann.desc"]'); t.focus(); return typeIn(t, t.value && !/\s$/.test(t.value) ? ' @' : '@', t.value.length, t.value.length); }
  if (d.go) return goto(byId(d.go)); if (d.col !== undefined) { selEls().forEach(x => x.color = d.col || null); return done(); }
  if (d.add) { el.ann[d.add].push(d.add === 'fields' ? { name: '', note: '' } : { name: '', qty: 1, note: '' }); changed(); return $(`#right [data-k="ann.${d.add}.${el.ann[d.add].length - 1}.name"]`)?.focus(); }
  if (d.del) { const [k, i] = d.del.split('.'); el.ann[k].splice(+i, 1); return done(); }
  if (d.pin) { const [kind, k, i] = d.pin.split('.'), r = el.ann[k][+i], c = el.type === 'room' ? roomCenter(el) : el.pts.some(q => q[2] > 0) ? corridorLine(el)[corridorLine(el).length >> 1] : [(el.pts[0][0] + el.pts[1][0]) / 2, (el.pts[0][1] + el.pts[1][1]) / 2], n = markersIn(P(), el).length, id = uid(); let q = [c[0] + (n % 4 - 1.5) * 1.2, c[1] + 1.5 + Math.floor(n / 4) * 1.2]; if (spaceAt(P(), el.level, q) !== el) q = c; P().els.push({ id, type: 'marker', kind, level: el.level, name: r.name || MARKERS[kind].label, color: null, rot: 0, x: q[0], y: q[1], ann: { ...newAnn(), desc: r.note || '', ...(r.asset && { asset: r.asset }) } }); done(); return toast(`“${r.name || MARKERS[kind].label}” aggiunto alla mappa: trascinalo dove serve.`); }
  if (d.act === 'similar') return menuAt(b, similarItems(el)); if (d.act === 'enemies') return select(enemiesIn(el).map(x => x.id));
  ({ del: removeSel, dup: duplicate, verts: () => { if (S.mode === 'iso') setMode('plan'); editVerts(el); }, other: () => { const o = el.a.level === lvl().id ? el.b : el.a; activate(o.level); select([el.id]); } })[d.act]?.();
};
/* ---------- Asset: tag nei testi e libreria ---------- */
function syncAssets() { const s = selEls(), box = $('#elAssets'); if (box && s.length === 1) box.innerHTML = assetRows(P(), s[0]); }
const ac = { el: null, at: 0, items: [], i: 0 }, acBox = $('#ac');
/* Inserisce testo come se fosse digitato: il campo registra la modifica e la salva all'uscita. */
function typeIn(el, s, a, b) { el.setSelectionRange(a, b); if (!document.execCommand('insertText', false, s)) { el.setRangeText(s, a, b, 'end'); el.dispatchEvent(new Event('input', { bubbles: true })); } }
function acClose() { ac.el = null; acBox.hidden = true; }
const acFind = (q, max) => { const l = q.toLowerCase(), rank = a => a.tag.startsWith(l) ? 0 : a.name.toLowerCase().startsWith(l) ? 1 : a.tag.includes(l) || a.name.toLowerCase().includes(l) ? 2 : 9; return P().assets.map(a => [rank(a), a]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1].tag.localeCompare(b[1].tag, 'it')).slice(0, max).map(x => x[1]); };
const acKnown = q => P().assets.find(a => a.name.toLowerCase() === q.toLowerCase() || a.tag === q.toLowerCase().replace(/^@/, ''));
function acOpen(el) {
  if (el.dataset.ak) return acAssign(el);
  if (!el.matches('#right textarea, #right input[type=text]') || el.dataset.k === 'prj.name' || el.dataset.k === 'lvl.name') return acClose();
  const c = el.selectionStart, m = /(?:^|[^\p{L}\p{N}_@])@([^\s@]*)$/u.exec(el.value.slice(0, c)); if (!m || /[.,;:!?)]$/.test(m[1])) return acClose();
  const q = m[1]; ac.el = el; ac.at = c - q.length - 1; ac.i = 0; ac.items = acFind(q, 8);
  if (q && !acKnown(q)) ac.items.push({ create: q }); acDraw();
}
/* Campo Asset di un nemico: elenca la libreria e filtra mentre si scrive. Senza testo nuovo nessuna voce è preselezionata. */
const akOwners = el => el.dataset.of.split(' ').map(byId).map(e => e && el.dataset.ak.split('.').reduce((o, k) => o?.[k], e)).filter(Boolean);
const akCurrent = O => O.every(o => (o.asset || '') === (O[0].asset || '')) ? assignedAsset(P(), O[0]) : '';
function acAssign(el) {
  const O = akOwners(el); if (!O.length) return acClose(); const cur = akCurrent(O), q = el.value.trim() === cur ? '' : el.value.trim().replace(/^@/, '');
  ac.el = el; ac.i = q ? 0 : -1; ac.items = acFind(q, 60); if (!q && O.some(o => o.asset)) ac.items.unshift({ none: true }); if (q && !acKnown(q)) ac.items.push({ create: q }); acDraw();
}
function setAsset(el, a) {
  const O = akOwners(el); if (!O.length) return; for (const o of O) if (a) o.asset = '@' + a.tag; else delete o.asset; el.value = el.title = a ? a.name : ''; el.placeholder = 'Asset del nemico'; commit(); renderTree(); syncAssets();
}
/* Testo confermato senza scegliere dall'elenco: vale solo se indica un asset della libreria. */
function typedAsset(el) {
  const O = akOwners(el), q = el.value.trim(); if (!O.length || q === akCurrent(O)) return; const a = q && acKnown(q); if (a || !q) return setAsset(el, a);
  el.value = akCurrent(O); toast(`“${q}” non è nella libreria: scegli un asset dall’elenco.`);
}
function acDraw() {
  acBox.innerHTML = ac.items.map((a, i) => `<div role="option" class="${i === ac.i ? 'on' : ''}" aria-selected="${i === ac.i}" data-i="${i}">${a.none ? '<b>Nessun asset</b>' : a.create ? `<b>${icon('plus', 12)} Nuovo asset</b><span>${esc(a.create)}</span>` : `<b>@${esc(a.tag)}</b><span>${esc(a.name)}</span>`}</div>`).join('') || `<p>Scrivi il nome completo di un asset per aggiungerlo${ac.el.dataset.ak ? ', oppure importalo da Unreal in Asset di gioco' : ''}.</p>`;
  acBox.hidden = false; const r = ac.el.getBoundingClientRect(), b = acBox.getBoundingClientRect(); acBox.style.left = clamp(r.left, 6, Math.max(6, innerWidth - b.width - 6)) + 'px'; acBox.style.top = (r.bottom + b.height + 8 > innerHeight ? Math.max(6, r.top - b.height - 4) : r.bottom + 4) + 'px';
  acBox.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
}
function acPick(i) {
  const { el, at } = ac, it = ac.items[i]; if (el.dataset.ak) { acClose(); return setAsset(el, it.none ? null : it.create ? addAsset(P(), it.create) : it); }
  const a = it.create ? addAsset(P(), it.create) : it; if (!a) return acClose(); const c = el.selectionStart, next = el.value[c];
  typeIn(el, '@' + a.tag + (el.tagName === 'TEXTAREA' && !(next && /[\s.,;:!?)]/.test(next)) ? ' ' : ''), at, c); acClose(); commit(); renderTree();
}
$('#right').addEventListener('input', e => { if (e.target.dataset.k || e.target.dataset.ak) acOpen(e.target); });
$('#right').addEventListener('focusin', e => { if (e.target.dataset.ak) { e.target.select(); acOpen(e.target); } });
$('#right').addEventListener('click', e => { if (e.target.dataset.ak && !ac.el) acOpen(e.target); });
$('#right').addEventListener('focusout', acClose); $('#right').addEventListener('scroll', acClose);
acBox.onpointerdown = e => { e.preventDefault(); const b = e.target.closest('[data-i]'); if (b) acPick(+b.dataset.i); };
addEventListener('keydown', e => {
  if (!ac.el || e.target !== ac.el || e.isComposing) return; const n = ac.items.length, stop = () => { e.preventDefault(); e.stopPropagation(); };
  if (e.key === 'Escape') { stop(); acClose(); } else if (!n) return;
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { stop(); ac.i = e.key === 'ArrowDown' ? (ac.i + 1) % n : ac.i > 0 ? ac.i - 1 : n - 1; acDraw(); }
  else if ((e.key === 'Enter' || e.key === 'Tab') && ac.i < 0) acClose();
  else if (e.key === 'Enter' || e.key === 'Tab') { stop(); acPick(ac.i); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End') acClose();
}, true);

function assetsDialog(tag) {
  const MAX = 200, sel = new Set(); let p = P(), q = '', kind = '*', imp = null, uses = new Map();
  const count = () => { uses = new Map(); for (const o of [...p.levels, ...p.els]) for (const a of assetsIn(p, o)) uses.set(a, (uses.get(a) || 0) + 1); }, more = n => n > MAX ? `<p class="empty">Altri ${n - MAX} non mostrati: usa la ricerca per trovarli.</p>` : '';
  dialog('Asset di gioco', `<div id="aMain"><p>Aggiungi i nomi completi degli asset, poi richiamali nelle annotazioni con @ e il tag. Nell’esportazione compare il nome completo.</p><textarea id="aNew" placeholder="Un nome completo per riga, es. SM_Crypt_Wall_Broken_01" aria-label="Nuovi asset, uno per riga"></textarea><div class="aadd"><button class="primary" id="aAdd">Aggiungi</button><button class="soft" id="ueF" title="File .uasset e .umap, elenchi .txt, tabelle .csv e .json">Importa file Unreal…</button><button class="soft" id="ueD" title="La cartella Content del progetto, o una sua sottocartella">Importa cartella Unreal…</button></div><div class="aadd"><span class="meta" id="aMsg" role="status"></span></div><div class="uef" id="aFil"><select id="aKind" aria-label="Filtra gli asset"></select><input type="text" id="aQ" placeholder="Cerca asset" aria-label="Cerca asset"></div><div class="abar" id="aBar"><label class="chk"><input type="checkbox" id="aAll"><span id="aSel"></span></label><span class="grow"></span><button class="soft" id="aRep" aria-expanded="false" aria-controls="aRepF">Sostituisci testo…</button><button class="soft danger" id="aDel"></button></div><div class="uef" id="aRepF" hidden><select id="aRepK" aria-label="Dove sostituire"><option value="name">Nel nome</option><option value="tag">Nel tag</option></select><input type="text" id="aFind" placeholder="Trova, es. SM_Old_" aria-label="Testo da trovare"><input type="text" id="aTo" placeholder="Sostituisci con" aria-label="Testo sostitutivo"><button class="soft" id="aRepGo">Applica</button></div><div id="aList"></div></div><div id="aImp" hidden></div><input type="file" id="ueFile" multiple accept=".uasset,.umap,.txt,.csv,.tsv,.json,.copy,.t3d" hidden><input type="file" id="ueDir" webkitdirectory multiple hidden>`, '<button class="soft" data-x>Fine</button>');
  /* Le azioni di gruppo valgono per gli asset spuntati tra quelli filtrati, anche oltre i primi MAX mostrati. */
  const prefix = a => uePrefix({ short: a.name.split('/').at(-1) }), rowsOf = () => p.assets.map((a, i) => ({ a, i })).filter(({ a }) => (kind === '*' || (kind === '-' ? !uses.get(a) : prefix(a) === kind.slice(1))) && (!q || (a.name + ' @' + a.tag).toLowerCase().includes(q))), picked = () => rowsOf().map(r => r.a).filter(a => sel.has(a));
  const selSync = () => {
    const s = rowsOf().length, n = picked().length, c = $('#aAll'); c.checked = n > 0 && n === s; c.indeterminate = n > 0 && n < s; c.disabled = !s; $('#aSel').textContent = n ? (n === 1 ? '1 selezionato' : `${n} selezionati`) : `Seleziona tutti (${s})`;
    $('#aDel').disabled = $('#aRep').disabled = $('#aRepGo').disabled = !n; $('#aDel').textContent = n ? `Elimina ${n} asset` : 'Elimina'; if (!n) repOpen(false);
  };
  const repOpen = on => { $('#aRepF').hidden = !on; $('#aRep').ariaExpanded = on; if (on) $('#aFind').focus(); };
  const filters = () => {
    const N = new Map(); let free = 0; for (const a of p.assets) { N.set(prefix(a), (N.get(prefix(a)) || 0) + 1); if (!uses.get(a)) free++; } if (kind[0] === '=' && !N.has(kind.slice(1))) kind = '*';
    $('#aKind').innerHTML = [['*', `Tutti (${p.assets.length})`], ['-', `Non usati (${free})`], ...[...N].sort((a, b) => b[1] - a[1]).map(([k, n]) => ['=' + k, `${k ? k + '_' : 'Senza prefisso'} (${n})`])].map(([v, t]) => `<option value="${v}" ${v === kind ? 'selected' : ''}>${t}</option>`).join('');
  };
  const list = () => {
    count(); filters(); const rows = rowsOf(); $('#aFil').hidden = p.assets.length < 6 && !q && kind === '*'; $('#aBar').hidden = !p.assets.length; selSync(); $('#aList').innerHTML = rows.slice(0, MAX).map(({ a, i }) => { const n = uses.get(a) || 0; return `<div class="arow"><input type="checkbox" data-as="${i}" ${sel.has(a) ? 'checked' : ''} aria-label="Seleziona ${esc(a.name)}"><input type="text" data-an="${i}" value="${esc(a.name)}" title="${esc(a.name)}" aria-label="Nome completo"><div class="pre"><i>@</i><input type="text" data-at="${i}" value="${esc(a.tag)}" aria-label="Tag"></div><span class="meta">${n === 1 ? '1 uso' : n + ' usi'}</span><button class="ib" data-ad="${i}" title="Rimuovi dalla libreria" aria-label="Rimuovi ${esc(a.name)}">${icon('x', 13)}</button></div>`; }).join('') || `<p class="empty">${p.assets.length ? 'Nessun asset trovato.' : 'La libreria è vuota.'}</p>`; $('#aList').insertAdjacentHTML('beforeend', more(rows.length));
  };
  /* Importazione da Unreal: prima si sceglie che cosa tenere, poi i nomi entrano in libreria. Si importano le voci spuntate tra quelle filtrate. */
  const shown = () => imp.items.filter(a => (imp.kind === '*' || uePrefix(a) === imp.kind) && (!imp.q || a.path.toLowerCase().includes(imp.q))), chosen = () => shown().filter(a => !imp.off.has(a));
  const impSync = () => { const s = shown(), n = chosen().length, b = $('#ueGo'), c = $('#ueAll'); b.disabled = !n; b.textContent = n === 1 ? 'Importa 1 asset' : `Importa ${n} asset`; c.checked = n > 0 && n === s.length; c.indeterminate = n > 0 && n < s.length; c.disabled = !s.length; };
  const impList = () => { const s = shown(); $('#ueList').innerHTML = s.slice(0, MAX).map(a => `<label class="chk" title="${esc(a.path)}"><input type="checkbox" data-ue="${imp.items.indexOf(a)}" ${imp.off.has(a) ? '' : 'checked'}><span class="nm">${esc(a.short)}</span><span class="cd">${esc(a.path === a.short ? '' : a.path.slice(0, -a.short.length - 1))}</span></label>`).join('') + more(s.length) || '<p class="empty">Nessun asset trovato.</p>'; impSync(); };
  const impClose = s => { imp = null; $('#aImp').hidden = true; $('#aImp').innerHTML = ''; $('#aMain').hidden = false; save(s); };
  const impOpen = (paths, bad) => {
    const all = ueAssets(paths), have = new Set(p.assets.map(a => a.name)), items = all.filter(a => !have.has(a.name)), old = all.length - items.length, fail = bad.length ? ` File non leggibili: ${bad.join(', ')}.` : '';
    if (!items.length) { $('#aMsg').textContent = (all.length ? 'Tutti gli asset trovati sono già in libreria.' : 'Nessun asset di Unreal trovato.') + fail; return; }
    imp = { items, kind: '*', q: '', off: new Set() }; const N = new Map(); for (const a of items) N.set(uePrefix(a), (N.get(uePrefix(a)) || 0) + 1);
    $('#aMain').hidden = true; $('#aImp').hidden = false;
    $('#aImp').innerHTML = `<p>${items.length === 1 ? '1 asset nuovo trovato' : `${items.length} asset nuovi trovati`}${old ? `, ${old} già in libreria` : ''}. Filtra per prefisso o per nome e importa quelli che ti servono.${esc(fail)}</p><div class="uef"><select id="ueKind" aria-label="Prefisso"><option value="*">Tutti (${items.length})</option>${[...N].sort((a, b) => b[1] - a[1]).map(([k, n]) => `<option value="${k}">${k ? k + '_' : 'Senza prefisso'} (${n})</option>`).join('')}</select><input type="text" id="ueQ" placeholder="Cerca per nome o cartella" aria-label="Cerca tra gli asset trovati"></div><label class="chk"><input type="checkbox" id="ueAll">Seleziona tutti</label><div id="ueList"></div><div class="aadd"><button class="primary" id="ueGo"></button><button class="soft" id="ueNo">Annulla</button></div>`;
    impList(); $('#ueQ').focus();
  };
  const readUnreal = async input => {
    const files = [...input.files], paths = [], bad = []; input.value = ''; if (!files.length) return; $('#aMsg').textContent = 'Lettura in corso…';
    for (const f of files) {
      const ext = f.name.split('.').pop().toLowerCase(); if (ext === 'uasset' || ext === 'umap') { const u = uePath(f.webkitRelativePath || f.name); if (u) paths.push(u); continue; } if (input.id === 'ueDir') continue;
      /* Unreal scrive in UTF-16 i file con caratteri non ASCII. */
      try { const b = new Uint8Array(await f.arrayBuffer()), enc = b[0] === 0xff && b[1] === 0xfe ? 'utf-16le' : b[0] === 0xfe && b[1] === 0xff ? 'utf-16be' : 'utf-8'; paths.push(...parseUnreal(new TextDecoder(enc).decode(b), ext)); } catch { bad.push(f.name); }
    }
    if (dlg.open && $('#ueFile')) impOpen(paths, bad);
  };
  const save = (s, undo) => { relinkEnemies(p); commit(); list(); $('#aMsg').textContent = s; if (undo) $('#aMsg').insertAdjacentHTML('beforeend', '<button class="soft" id="aUndo">Annulla</button>'); };
  const remove = L => { const n = L.filter(a => uses.get(a)).length, one = L.length === 1; removeAssets(p, L); L.forEach(a => sel.delete(a)); save((one ? `“${L[0].name}” rimosso` : `${L.length} asset rimossi`) + (n ? ': nelle annotazioni resta il nome completo.' : '.'), true); };
  const showAll = () => { q = $('#aQ').value = ''; kind = '*'; };
  dlg.oninput = e => { if (e.target.id === 'aQ') { q = e.target.value.trim().toLowerCase(); list(); } if (e.target.id === 'ueQ') { imp.q = e.target.value.trim().toLowerCase(); impList(); } };
  dlg.onchange = e => {
    const t = e.target; if (t.id === 'aKind') { kind = t.value; return list(); } if (t.id === 'aRepK') return;
    if (t.id === 'aAll') { for (const { a } of rowsOf()) t.checked ? sel.add(a) : sel.delete(a); return list(); } if (t.dataset.as) { const a = p.assets[+t.dataset.as]; t.checked ? sel.add(a) : sel.delete(a); return selSync(); }
    if (t.id === 'ueFile' || t.id === 'ueDir') return readUnreal(t); if (t.id === 'ueKind') { imp.kind = t.value; return impList(); }
    if (t.id === 'ueAll') { for (const a of shown()) t.checked ? imp.off.delete(a) : imp.off.add(a); return impList(); } if (t.dataset.ue) { const a = imp.items[+t.dataset.ue]; t.checked ? imp.off.delete(a) : imp.off.add(a); return impSync(); }
    const i = e.target, d = i.dataset, v = i.value.trim(), a = p.assets[d.an ?? d.at]; if (!a) return;
    if (d.an) { const nm = v.replace(/\s+/g, ' '); if (!nm || p.assets.some(x => x !== a && x.name === nm)) { i.value = a.name; $('#aMsg').textContent = nm ? 'Esiste già un asset con questo nome.' : 'Il nome completo non può essere vuoto.'; return; } a.name = nm; i.value = nm; }
    else { const old = a.tag, t = tagify(v) ? uniqueTag(p, v, a) : old; i.value = t; if (t === old) return; a.tag = t; retag(p, x => x === old ? '@' + t : null); }
    commit(); $('#aMsg').textContent = d.an ? 'Nome aggiornato.' : `Tag aggiornato in @${a.tag}, anche nelle annotazioni.`;
  };
  dlg.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'ueF') $('#ueFile').click(); if (b.id === 'ueD') $('#ueDir').click(); if (b.id === 'ueNo') impClose('');
    if (b.id === 'ueGo') { const n = addAssets(p, chosen()).length; showAll(); impClose(n === 1 ? '1 asset importato da Unreal.' : `${n} asset importati da Unreal.`); }
    if (b.id === 'aAdd') { const n = p.assets.length; addAssets(p, $('#aNew').value.split('\n').map(name => ({ name }))); const k = p.assets.length - n; if (k) { $('#aNew').value = ''; showAll(); } save(k ? (k === 1 ? '1 asset aggiunto.' : `${k} asset aggiunti.`) : 'Nessun nuovo asset da aggiungere.'); $('#aNew').focus(); }
    if (b.dataset.ad) remove([p.assets[+b.dataset.ad]]); if (b.id === 'aDel') remove(picked()); if (b.id === 'aRep') repOpen($('#aRepF').hidden);
    /* Annullare sostituisce la mappa con la versione precedente: la finestra riparte da quella. */
    if (b.id === 'aUndo') { travel(-1); p = P(); sel.clear(); list(); $('#aMsg').textContent = 'Modifica annullata.'; }
    if (b.id === 'aRepGo') {
      const f = $('#aFind').value, k = $('#aRepK').value, r = replaceInAssets(p, picked(), k, k === 'tag' ? f.toLowerCase() : f, $('#aTo').value), skip = r.skipped ? ` ${r.skipped} lasciati com’erano: il risultato è vuoto o già usato.` : '';
      if (!f) { $('#aMsg').textContent = 'Scrivi il testo da trovare.'; return $('#aFind').focus(); } save((r.done ? (r.done === 1 ? '1 asset aggiornato.' : `${r.done} asset aggiornati.`) : 'Nessun asset aggiornato.') + (skip || (r.done ? '' : ' Il testo non compare tra quelli selezionati.')), r.done > 0);
    }
  };
  dlg.onclose = () => { dlg.oninput = dlg.onchange = dlg.onclick = dlg.onclose = null; changed(); };
  if (tag && p.assets.findIndex(a => a.tag === tag) >= MAX) q = $('#aQ').value = tag;
  list(); const i = tag && $(`#aList [data-an="${p.assets.findIndex(a => a.tag === tag)}"]`); if (i) { i.focus(); i.scrollIntoView({ block: 'center' }); } else $('#aNew').focus();
}
function refresh() { if (!P()) return; renderTabs(); renderTree(); renderPanel(); syncBar(); syncTools(); }

/* ---------- Esportazione ---------- */
function exportDialog() {
  const p = P(), o = S.exp ||= { theme: null, scale: 2, names: true, labels: null, codes: true, markers: true, grid: true, legend: true, transparent: false, iso: true }; let cur = lvl().id;
  const c = (k, n) => `<label class="chk"><input type="checkbox" data-e="${k}" ${o[k] ?? p.settings[k] ? 'checked' : ''}>${n}</label>`;
  dialog('Esporta mappa', `<div class="ex"><div><h3>Livelli</h3><div class="exl">${p.levels.toReversed().map(l => `<label class="chk"><input type="checkbox" data-lv="${l.id}" checked>${esc(l.name)}</label>`).join('')}</div>${c('iso', 'Vista esplosa')}<h3>Immagine</h3>${F.fr('Tema', `<select id="eT" aria-label="Tema">${Object.entries(THEMES).map(([k, t]) => `<option value="${k}" ${(o.theme || p.settings.theme) === k ? 'selected' : ''}>${t.label}</option>`).join('')}</select>`)}${F.fr('Risoluzione', `<select id="eS" aria-label="Risoluzione">${[[1, 'Normale'], [2, 'Alta (2×)'], [4, 'Stampa (4×)']].map(([v, t]) => `<option value="${v}" ${o.scale === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`)}<h3>Contenuto</h3>${c('names', 'Nomi di stanze e corridoi')}${c('codes', 'Codici delle stanze')}${c('labels', 'Nomi di tutti gli oggetti')}${c('markers', 'Punti')}${c('grid', 'Griglia')}${c('legend', 'Titolo, legenda e scala')}${c('transparent', 'Sfondo trasparente')}</div><div><div class="fr"><span>Anteprima</span><div class="v"><select id="eV" aria-label="Immagine in anteprima">${p.levels.toReversed().map(l => `<option value="${l.id}" ${l.id === cur ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}<option value="iso" ${S.mode === 'iso' ? 'selected' : ''}>Vista esplosa</option></select></div></div><div class="pv" id="pv"></div><p style="max-width:62ch;margin-top:12px">Il pacchetto contiene le immagini PNG, un documento con tutte le annotazioni e i nomi completi degli asset, un file di testo per ogni stanza e la mappa riapribile in Dedalo.</p></div></div>`,
    `<span class="meta" id="eP" role="status"></span><span class="grow"></span><button class="soft" id="ePng">Solo questa immagine</button><button class="primary" id="eZip">Scarica pacchetto ZIP</button>`);
  const get = () => ({ ...o, theme: o.theme || p.settings.theme, labels: o.labels ?? p.settings.labels, isoCam: U().iso ? { yaw: U().iso.yaw, pitch: U().iso.pitch, spread: U().iso.spread, walls: U().iso.walls } : null, levels: p.levels.filter(l => dlg.querySelector(`[data-lv="${l.id}"]`).checked).map(l => l.id) });
  const prev = () => { const x = get(), v = $('#eV').value, bad = !x.levels.length; $('#eZip').disabled = bad; $('#ePng').disabled = bad && v === 'iso'; $('#pv').classList.toggle('t', o.transparent); $('#pv').replaceChildren(bad && v === 'iso' ? Object.assign(document.createElement('span'), { textContent: 'Scegli almeno un livello.' }) : exportCanvas(p, v, { ...x, scale: 1 })); $('#eP').textContent = bad ? 'Scegli almeno un livello.' : ''; };
  dlg.onchange = e => { const d = e.target.dataset; if (d.e) o[d.e] = e.target.checked; if (e.target.id === 'eT') o.theme = e.target.value; if (e.target.id === 'eS') o.scale = +e.target.value; prev(); }; dlg.onclose = () => { dlg.onchange = dlg.onclose = null; draw(); };
  $('#ePng').onclick = async () => { try { const v = $('#eV').value, b = await toBytes(exportCanvas(p, v, get())); download(new Blob([b], { type: 'image/png' }), `${slug(p.name)}-${v === 'iso' ? 'vista-esplosa' : slug(p.levels.find(l => l.id === v).name)}.png`); $('#eP').textContent = 'Immagine pronta.'; } catch (e) { $('#eP').textContent = e.message; } };
  $('#eZip').onclick = async () => { const b = $('#eZip'); b.disabled = true; try { const z = await buildPackage(p, get(), (i, n) => { if ($('#eP')) $('#eP').textContent = `Immagine ${i} di ${n}…`; }); download(z, slug(p.name) + '.zip'); if ($('#eP')) $('#eP').textContent = 'Pacchetto pronto.'; } catch (e) { $('#eP').textContent = 'Esportazione non riuscita: ' + e.message; } b.disabled = false; };
  prev();
}
function help() {
  const K = [...TOOLS.filter(t => t !== '-').map(t => [t[2], t[3]]), ['Pianta / Esploso', 'E'], ['Livello sopra / sotto', 'Pag↑ Pag↓'], ['Sposta la vista', 'Spazio + trascina'], ['Zoom', '⌘ + rotella'], ['Adatta alla vista', '1'], ['Senza aggancio', '⌥ mentre trascini'], ['Proporzioni, angoli a 45°', '⇧ mentre trascini'], ['Modifica vertici', 'Doppio clic'], ['Dirama o curva un corridoio', 'Clic su un vertice'], ['Duplica', '⌘D'], ['Copia, incolla', '⌘C ⌘V'], ['Annulla, ripeti', '⌘Z ⇧⌘Z'], ['Elimina', '⌫'], ['Esporta', '⌘E'], ['Nomi di tutti gli oggetti', 'N'], ['Asset di gioco', 'A'], ['Tagga un asset', '@ in un testo']];
  dialog('Scorciatoie', `<div class="keys">${K.map(([a, b]) => `<div><span>${a}</span><b>${keys(b)}</b></div>`).join('')}</div><p style="margin-top:14px">Le mappe si salvano da sole in questo browser. Usa “Salva file” per conservarne una copia o spostarla su un altro computer.</p>`);
}

/* ---------- Tastiera ---------- */
addEventListener('keydown', e => {
  if (dlg.open || e.target.matches('input,textarea,select')) return; const m = e.metaKey || e.ctrlKey, k = e.key.toLowerCase(), go = f => { e.preventDefault(); f(); };
  if (m) { if (k === 'z') go(() => travel(e.shiftKey ? 1 : -1)); else if (k === 'y') go(() => travel(1)); else if (k === 'd') go(duplicate); else if (k === 'c' && S.sel.size) go(copySel); else if (k === 'x' && S.sel.size) go(() => { copySel(); removeSel(); }); else if (k === 'v') go(paste); else if (k === 'a') go(selectAll); else if (k === 's') go(saveFile); else if (k === 'e') go(exportDialog); else if (k === 'o') go(() => $('#file').click()); else if (k === '=' || k === '+') go(() => zoomAt(1.25)); else if (k === '-') go(() => zoomAt(.8)); return; }
  if (k === ' ') { if (e.target === cv || e.target === document.body) { e.preventDefault(); S.space = true; cursor(); } return; }
  if (k === 'escape') { if (closeMenu()) return; if (S.drag) return endDrag(e, true); if (cancelDraft()) return; if (S.edit) { S.edit = null; syncTools(); return draw(); } if (S.tool !== 'select') return setTool('select'); return select([]); }
  if (k === 'enter' && e.target === cv) { if (S.draft) return finishDraft(); if (S.edit) { S.edit = null; syncTools(); draw(); } return; }
  if (k === 'backspace' || k === 'delete') { if (S.draft?.pts?.length > 1) { S.draft.pts.pop(); return draw(); } return go(removeSel); }
  if (k.startsWith('arrow') && S.sel.size && !e.target.closest('#menu')) { const s = e.shiftKey ? 4 : 1; return go(() => nudge(...{ arrowleft: [-s, 0], arrowright: [s, 0], arrowup: [0, -s], arrowdown: [0, s] }[k])); }
  if (k === 'f2' && S.sel.size === 1) return go(() => rename([...S.sel][0])); if (k === 'pageup' || k === 'pagedown') { const l = P().levels[levelIndex(P(), lvl().id) + (k === 'pageup' ? 1 : -1)]; return go(() => l && activate(l.id)); }
  if (e.key === ']' || e.key === '}') return order(e.shiftKey ? 9 : 1); if (e.key === '[' || e.key === '{') return order(e.shiftKey ? -9 : -1);
  if (k === '1') return fit(); if (k === '0') return zoomAt(32 / cam().zoom); if (k === '+' || k === '=') return zoomAt(1.25); if (k === '-') return zoomAt(.8); if (k === 'e') return setMode(S.mode === 'iso' ? 'plan' : 'iso'); if (k === 'n' && !e.altKey) return go(toggleLabels); if (k === '?') return help(); if (k === 'a' && !e.altKey) return go(() => assetsDialog());
  const t = !e.altKey && TOOLS.find(t => t !== '-' && t[3].toLowerCase() === k); if (t) go(() => setTool(t[0]));
});
addEventListener('keyup', e => { if (e.key === ' ') { S.space = false; cursor(); } }); addEventListener('blur', () => { S.space = false; });
stage.addEventListener('dragover', e => e.preventDefault()); stage.addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) importFile(f); });

/* ---------- Avvio ---------- */
$('#undo').title = keys($('#undo').title); $('#redo').title = keys($('#redo').title);
function resize() { const r = stage.getBoundingClientRect(), d = devicePixelRatio || 1; VW = Math.max(50, r.width); VH = Math.max(50, r.height); cv.width = Math.round(VW * d); cv.height = Math.round(VH * d); draw(); }
if (innerWidth < 980) document.body.classList.add('noL'); if (innerWidth < 980) document.body.classList.add('noR');
resize(); new ResizeObserver(resize).observe(stage);
{
  const st = store.get(KEY + '.open', null); if (st?.opt) Object.assign(S.opt, st.opt); if (OPENINGS[S.opt.door]) S.opt.door = 'door';
  for (const id of st?.open || []) { try { const p = sanitizeProject(store.get(KEY + '.p.' + id)); ensureSeq(p); S.open.push(p); S.hist[p.id] = { a: [JSON.stringify(p)], i: 0 }; } catch { /* mappa rimossa dal browser */ } }
  if (S.open.length) switchTo(S.open.some(p => p.id === st.cur) ? st.cur : S.open[0].id); else { const p = demoProject(); saveProject(p); openProject(p); }
}
