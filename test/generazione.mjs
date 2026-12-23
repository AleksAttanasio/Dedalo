// Prove della generazione, senza browser: stesso seme stesso risultato, stanze tutte collegate, regole ed eredità rispettate. Uso: node test/generazione.mjs
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import assert from 'node:assert/strict';

const ctx = createContext({ navigator: { platform: 'MacIntel', language: 'it' }, TextEncoder, console }), ok = s => console.log('OK  ' + s);
for (const f of ['i18n', 'core', 'world', 'gen', 'render', 'export']) runInContext(readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8'), ctx); runInContext("setLang('it')", ctx); // le attese sono in italiano
const run = code => JSON.parse(runInContext(`JSON.stringify((() => { ${code} })()) ?? 'null'`, ctx));

/* Il contenuto di una mappa, senza gli identificativi casuali. */
runInContext(`const bare = p => p.els.map(e => [e.type, e.kind, e.name, e.x, e.y, e.w, e.h, e.shape]);
const reach = p => { geo.clear(); const R = p.els.filter(e => e.type === 'room'), seen = new Set([R[0].id]), q = [R[0]]; while (q.length) for (const c of connections(p, q.pop())) if (!seen.has(c.el.id)) { seen.add(c.el.id); q.push(c.el); } return R.every(r => seen.has(r.id)); };`, ctx);

for (const key of ['empty', 'rooms', 'crypt', 'house']) {
  const r = run(`const { w, maps } = fromTemplate('${key}', 'x'), bad = []; let n = 0;
    for (const l of w.levels) { const L = resolved(w, 'levels', l.id); for (let s = 1; s <= 25; s++) { n++; const { map, warnings } = genLevel(w, l.id, s, maps), R = map.els.filter(e => e.type === 'room');
      if (warnings.length) bad.push([l.name, s, warnings]); if (!reach(map)) bad.push([l.name, s, 'scollegato']); if (R.length < L.roomMin || R.length > L.roomMax) bad.push([l.name, s, 'stanze ' + R.length]);
      for (const x of L.rules) { const k = R.filter(e => e.cls === x.cls || x.sub && isA(w.rooms, e.cls, x.cls) && !L.rules.some(y => y !== x && isA(w.rooms, e.cls, y.cls) && y.cls !== x.cls && isA(w.rooms, y.cls, x.cls))).length; if (x.max !== null && k > x.max) bad.push([l.name, s, 'troppe ' + classIn(w.rooms, x.cls).name]); if (x.chance === 100 && k < x.min) bad.push([l.name, s, 'mancano ' + classIn(w.rooms, x.cls).name]); }
      for (const m of map.els.filter(e => e.type === 'marker')) if (!R.some(q => inPoly([m.x, m.y], roomPoly(q)))) bad.push([l.name, s, 'marker fuori']);
    } } return { n, bad: bad.slice(0, 8) };`);
  assert.deepEqual(r.bad, []); ok(`${key}: ${r.n} livelli collegati e dentro le regole`);
}
assert.ok(run(`const { w, maps } = fromTemplate('rooms', 'x'), g = s => JSON.stringify(bare(genLevel(w, w.levels[0].id, s, maps).map)); return g(5) === g(5) && g(5) !== g(6)`)); ok('stesso seme, stesso livello');

const near = run(`const { w, maps } = fromTemplate('house', 'x'), bad = []; let n = 0; for (const l of w.levels) for (let s = 1; s <= 30; s++) { const p = genLevel(w, l.id, s, maps).map; geo.clear();
  for (const e of p.els.filter(e => e.type === 'room')) { const N = resolved(w, 'rooms', e.cls).near; if (!N.length) continue; for (const c of connections(p, e)) for (const o of c.el.type === 'room' ? [c.el] : connections(p, c.el).map(x => x.el)) if (o.type === 'room' && o !== e) { n++; if (!N.some(x => isA(w.rooms, o.cls, x))) bad.push([l.name, s, e.name, o.name]); } } } return { n, bad };`);
assert.ok(near.n > 20); assert.deepEqual(near.bad, []); ok(`vicini ammessi rispettati (${near.n} collegamenti)`);

assert.deepEqual(run(`const w = newWorld('proc', 'x'), a = newClass('A', null, { eMin: 2, eMax: 5 }), b = newClass('B', a.id, { eMax: 9 }); w.rooms.push(a, b); const r = resolved(w, 'rooms', b.id), o = [r.eMin, r.eMax, originOf(w, 'rooms', b.id, 'eMin').name]; a.eMin = 3; return [...o, resolved(w, 'rooms', b.id).eMin, isA(w.rooms, b.id, a.id), isA(w.rooms, a.id, b.id)]`), [2, 9, 'A', 3, true, false]); ok('le sottoclassi ereditano e ridefiniscono');

const sp = run(`const { w, maps } = fromTemplate('rooms', 'x'), a = genLevel(w, w.levels[0].id, 3, maps, { roll: false }).map, b = genLevel(w, w.levels[0].id, 3, maps).map, S = a.els.filter(e => e.spawn); return { spawn: S.length, more: S.some(e => e.kind === 'spawnEnemy' && e.spawn.list.length > 1), left: b.els.filter(e => e.spawn).length, foes: b.els.filter(e => e.type === 'marker' && ['enemy', 'boss'].includes(e.kind)).length }`);
assert.ok(sp.spawn > 5 && sp.more && !sp.left && sp.foes > 3); ok('spawn point conservati oppure risolti');

const set = run(`const { w, maps } = fromTemplate('rooms', 'x'), { set, maps: M, warnings } = genSet(w, 9, maps), ids = new Set(set.nodes.map(n => n.id)); return { warnings, ok: set.nodes.every(n => M.some(m => m.id === n.map)) && set.links.every(l => ids.has(l.a) && ids.has(l.b)), n: set.nodes.length }`);
assert.deepEqual(set.warnings, []); assert.ok(set.ok && set.n >= 3); ok('set di livelli con gli stessi collegamenti del grafo');

/* File di progetto: andata e ritorno, file rovinati, mappe singole di prima. */
const file = run(`const { w, maps } = fromTemplate('rooms', 'x'), r = genSet(w, 9, maps); w.sets.push(r.set); maps.push(...r.maps); w.maps = maps.map(p => p.id); const j = JSON.parse(worldJson(w, maps)), s = sanitizeWorld(j), old = [...w.maps]; const same = [s.w.rooms.length === w.rooms.length, s.w.levels.length === w.levels.length, s.w.sets.length, s.maps.length === maps.length, JSON.stringify(s.maps.map(bare)) === JSON.stringify(maps.map(bare))]; reId(s.w, s.maps); return { same, fresh: s.w.maps.every(id => !old.includes(id)), nodes: s.w.sets[0].nodes.every(n => s.w.maps.includes(n.map)) }`);
assert.deepEqual(file, { same: [true, true, 1, true, true], fresh: true, nodes: true }); ok('progetto salvato e riaperto senza perdite');
assert.deepEqual(run(`const { w, maps } = fromTemplate('rooms', 'x'), j = JSON.parse(worldJson(w, maps)); j.rooms[0].parent = j.rooms[1].id; j.rooms[1].parent = j.rooms[0].id; j.levels[0].roomMin = 'tanti'; j.levels[0].rules.push({ cls: 'assente' }, null); j.graph.links.push({ a: 'x', b: 'y' }); j.graph.nodes.push({ cls: 'assente' }); const s = sanitizeWorld(j), L = resolved(s.w, 'levels', s.w.levels[0].id); return [Number.isFinite(L.roomMin), L.rules.every(r => classIn(s.w.rooms, r.cls)), s.w.graph.links.length === w.graph.links.length, s.w.graph.nodes.length === w.graph.nodes.length, lineage(s.w.rooms, s.w.rooms[0].id).length < 3]`), [true, true, true, true, true]); ok('file rovinati corretti');
assert.deepEqual(run(`const p = JSON.parse(JSON.stringify(demoProject())), s = sanitizeWorld(p); return [s.w.mode, s.maps.length, s.maps[0].name, s.maps[0].els.length === p.els.length]`), ['open', 1, 'Cripta di San Vito', true]); ok('mappe di prima aperte come progetto');

/* Tutto arriva nelle annotazioni. */
const md = lang => run(`setLang('${lang}'); geo.clear(); const { w, maps } = fromTemplate('rooms', 'x'), r = genSet(w, 9, maps); w.sets.push(r.set); maps.push(...r.maps); w.maps = maps.map(p => p.id); maps.forEach(ensureSeq); const p = maps.find(p => p.role === 'room' && p.els.some(e => e.spawn)); return { w: worldMd(w, maps), p: buildMarkdown(p, p.levels.map(l => l.id), {}), names: [...w.rooms, ...w.levels].map(c => c.name), map: r.maps[0].name }`);
const it = md('it'), en = md('en');
for (const n of [...it.names, it.map]) assert.ok(it.w.includes(n), n); assert.match(it.w, /ereditata da/); assert.match(it.w, /Presenza/); assert.match(it.w, /Passaggio nascosto/); assert.match(it.p, /possibili: .*Ragno.*Larva/); ok('classi, regole, grafo e spawn nelle annotazioni');
assert.doesNotMatch(en.w + en.p, /[àèéìòù]|\b(della|stanza|livello|punti|scala|nel)\b/i); ok('annotazioni del progetto in inglese');
