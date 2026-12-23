// Prove di diramazioni e angoli curvi dei corridoi, senza browser. Uso: node test/corridoi.mjs
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import assert from 'node:assert/strict';

const ctx = createContext({ navigator: { platform: 'MacIntel' }, TextEncoder, console });
for (const f of ['i18n', 'core', 'render', 'export']) runInContext(readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8'), ctx); runInContext("setLang('it')", ctx); // le attese sono in italiano
/* Un corridoio a L largo 2, con la svolta in (10, 0), e un secondo che parte dalla svolta. */
const run = code => JSON.parse(runInContext(`JSON.stringify((() => { geo.clear(); const p = newProject('x'), l = p.levels[0].id, add = o => { const e = { id: 'e' + p.els.length, level: l, color: null, rot: 0, name: o.type, ann: newAnn(), ...o }; p.els.push(e); return e; };
  const a = add({ type: 'corridor', name: 'Tronco', pts: [[0, 0], [10, 0], [10, 10]], w: 2 }), b = add({ type: 'corridor', name: 'Ramo', pts: [[10, 0], [20, 0]], w: 2 }), near = (x, y) => Math.abs(x - y) < 1e-6; ensureSeq(p); ${code} })())`, ctx));
const eq = (what, a, b) => { assert.deepEqual(a, b, what); console.log('OK  ' + what); };

eq('senza raggio la mezzeria resta quella dei vertici', run('return corridorLine(a)'), [[0, 0], [10, 0], [10, 10]]);
eq('curva tangente ai due tratti, a distanza pari al raggio dal centro', run('a.pts[1][2] = 3; const L = corridorLine(a).slice(1, -1); return [near(L[0][0], 7), near(L.at(-1)[1], 3), L.every(q => near(dist(q, [7, 3]), 3))]'), [true, true, true]);
eq('raggio troppo grande ridotto allo spazio disponibile', run('a.pts[1][2] = 99; return near(cornerAt(a.pts, 1).r, 10) && corridorLine(a).every(q => q.every(Number.isFinite))'), true);
eq('due svolte vicine si dividono il tratto', run('a.pts = [[0, 0], [10, 0, 9], [10, 4, 9], [0, 4]]; return [1, 2].map(i => near(cornerAt(a.pts, i).r, 2))'), [true, true]);
eq('vertice allineato, estremi e punti doppi non si curvano', run('return [cornerAt([[0, 0], [5, 0, 2], [9, 0]], 1), cornerAt(a.pts, 0), cornerAt([[0, 0], [0, 0, 2], [9, 0]], 1)]'), [null, null, null]);
eq('lunghezza misurata sulla curva', run('a.pts[1][2] = 4; return Math.abs(lineLength(corridorLine(a)) - (12 + Math.PI * 2)) < .02'), true);
eq('raggi conservati nel file, quelli non validi scartati', run(`a.pts = [[0, 0], [5, 0, 2], [5, 5, -1], [9, 5, 'x'], [9, 9]]; return sanitizeProject(JSON.parse(projectJson(p))).els[0].pts`), [[0, 0], [5, 0, 2], [5, 5], [9, 5], [9, 9]]);

eq('la diramazione è collegata al tronco', run('return [connections(p, a), connections(p, b)].map(c => c.map(x => x.el.name))'), [['Ramo'], ['Tronco']]);
eq('resta collegata anche se la svolta si allontana curvandosi', run('a.pts[1][2] = 8; return [connections(p, a).length, corridorDist(p, a, [10, 0]), corridorLines(p, a).length]'), [1, 0, 2]);
eq('senza diramazione l’angolo curvo non ha spigoli', run('a.pts[1][2] = 8; p.els.pop(); return [corridorLines(p, a).length, corridorDist(p, a, [10, 0]) > 3]'), [1, true]);
eq('due corridoi sullo stesso estremo formano un angolo', run('b.pts = [[10, 10], [20, 10]]; b.w = 1; return corridorJoins(p, l).map(j => [j.pts, j.w])'), [[[[10, 0], [10, 10], [20, 10]], 1]]);
eq('dentro una stanza l’angolo non serve', run(`b.pts = [[10, 10], [20, 10]]; add({ type: 'room', shape: 'rect', x: 8, y: 8, w: 4, h: 4 }); return corridorJoins(p, l).length`), 0);
