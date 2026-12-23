// Prove di zone di terreno e tracciati, senza browser. Uso: node test/terreno.mjs
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import assert from 'node:assert/strict';

const ctx = createContext({ navigator: { platform: 'MacIntel' }, TextEncoder, console });
for (const f of ['i18n', 'core', 'render', 'export']) runInContext(readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8'), ctx); runInContext("setLang('it')", ctx); // le attese sono in italiano
/* Una stanza 10 × 10 con uno stagno, e una strada che la attraversa da fuori a fuori. */
const run = code => JSON.parse(runInContext(`JSON.stringify((() => { geo.clear(); const p = newProject('x'), l = p.levels[0].id, add = o => { const e = { id: 'e' + p.els.length, level: l, color: null, rot: 0, name: o.type, ann: newAnn(), ...o }; p.els.push(e); return e; };
  const r = add({ type: 'room', shape: 'rect', name: 'Sala', x: 0, y: 0, w: 10, h: 10 }), a = add({ type: 'area', kind: 'water', shape: 'rect', name: 'Stagno', x: 2, y: 2, w: 4, h: 3 }), s = add({ type: 'path', kind: 'road', name: 'Via', pts: [[-5, 5], [15, 5]], w: 2 }); ensureSeq(p); ${code} })())`, ctx));
const eq = (what, a, b) => { assert.deepEqual(a, b, what); console.log('OK  ' + what); };

const reopen = 'const n = sanitizeProject(JSON.parse(projectJson(p))).els;';
eq('salvataggio e riapertura', run(`${reopen} return n.slice(1).map(e => [e.type, e.kind, e.w])`), [['area', 'water', 4], ['path', 'road', 2]]);
eq('tipi sconosciuti scartati', run(`a.kind = 'boh'; s.kind = 'toString'; ${reopen} return n.length`), 1);
eq('zona a mano libera senza punti scartata', run(`a.shape = 'free'; ${reopen} return n.length`), 2);
eq('tracciato con un solo punto scartato', run(`s.pts = [[0, 0]]; ${reopen} return n.length`), 2);

eq('la curva passa per tutti i punti', run('const P = [[0, 0], [3, 1], [5, 6], [9, 2]], L = smoothOpen(P); return P.every(q => L.some(x => dist(x, q) < 1e-9)) && dist(L[0], P[0]) + dist(L.at(-1), P[3]) < 1e-9'), true);
eq('terreno della stanza', run(`add({ type: 'area', kind: 'sand', name: 'Lontana', shape: 'rect', x: 30, y: 30, w: 2, h: 2 }); geo.clear(); return groundIn(p, r).map(e => e.name)`), ['Stagno', 'Via']);
eq('stanza dentro una zona più grande', run(`Object.assign(a, { x: -20, y: -20, w: 50, h: 50 }); geo.clear(); return groundIn(p, r).map(e => e.name)`), ['Stagno', 'Via']);
eq('terreno e stanze non si collegano', run('return connections(p, r).length'), 0);
eq('le zone contano nell’inquadratura', run('return levelBounds(p, [l])'), { x: -6, y: 0, w: 22, h: 10 });

const md = run(`a.ann.desc = 'Rallenta\\nil passo'; return buildMarkdown(p, [l], {})`);
assert.ok(md.includes('### Terreno e tracciati\n\n- Acqua: Stagno (4 × 3 m) — Rallenta il passo\n- Strada: Via (lunghezza 20 m, larghezza 2 m)')); console.log('OK  terreno nel documento del livello');
assert.ok(md.includes('- **Terreno:** Stagno, Via')); console.log('OK  terreno nella scheda della stanza');
