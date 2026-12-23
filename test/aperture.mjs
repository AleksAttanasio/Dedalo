// Prove di finestre, buchi nei muri e annotazioni sui punti, senza browser. Uso: node test/aperture.mjs
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import assert from 'node:assert/strict';

const ctx = createContext({ navigator: { platform: 'MacIntel' }, TextEncoder, console });
for (const f of ['i18n', 'core', 'render', 'export']) runInContext(readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8'), ctx); runInContext("setLang('it')", ctx); // le attese sono in italiano
/* Due stanze affiancate con il muro in comune a x = 4; d è l'apertura su quel muro. */
const run = (code, d = {}) => {
  ctx.d = d; return JSON.parse(runInContext(`JSON.stringify((() => { geo.clear(); const p = newProject('x'), l = p.levels[0].id, add = o => { const e = { id: 'e' + p.els.length, level: l, color: null, rot: 0, name: o.type, ann: newAnn(), ...o }; p.els.push(e); return e; };
    const a = add({ type: 'room', shape: 'rect', name: 'A', x: 0, y: 0, w: 4, h: 4 }), b = add({ type: 'room', shape: 'rect', name: 'B', x: 4, y: 0, w: 4, h: 4 }), o = add({ type: 'door', kind: 'window', name: 'Apertura', x: 4, y: 2, w: 1.5, rot: 90, ...d }); ensureSeq(p); ${code} })())`, ctx));
};
const eq = (what, a, b) => { assert.deepEqual(a, b, what); console.log('OK  ' + what); };

const linked = 'return connections(p, a).map(c => c.el.name)';
eq('la finestra non collega le stanze', run(linked), []);
eq('la finestra attraversabile le collega', run(linked, { pass: true }), ['B']);
eq('il buco le collega', run(linked, { kind: 'hole' }), ['B']);
eq('il buco non attraversabile no', run(linked, { kind: 'hole', pass: false }), []);
eq('la porta le collega sempre', run(linked, { kind: 'door', pass: false }), ['B']);

const open = 'return [0, .2, .5, .8, 1].map(f => +openAt(p, o, f))';
eq('altezza della finestra', run(open), [0, 0, 1, 0, 0]);
eq('altezza del buco', run(open, { kind: 'hole' }), [1, 1, 1, 0, 0]);
eq('buco fino in cima', run(open, { kind: 'hole', sill: 1, tall: 9 }), [0, 0, 1, 1, 1]);
eq('apertura sopra il muro', run(open, { sill: 5 }), [0, 0, 0, 0, 0]);
eq('porta a tutta altezza', run(open, { kind: 'door' }), [1, 1, 1, 1, 1]);
eq('muro interno spesso', run(`add({ type: 'wall', pts: [[4, 0], [4, 4]], w: 1 }); return doorDepth(p, o)`), 1);

const reopen = `const e = sanitizeProject(JSON.parse(projectJson(p))).els[2]; return [e.kind, e.sill ?? null, e.tall ?? null, e.pass ?? null]`;
eq('salvataggio e riapertura', run(reopen, { kind: 'hole', sill: .5, tall: 2, pass: false }), ['hole', .5, 2, false]);
eq('misure non valide', run(reopen, { sill: -1, tall: 'x', pass: 'si' }), ['window', null, null, null]);

eq('punti nelle liste della stanza', run(`const m = (kind, name, x = 2) => add({ type: 'marker', kind, name, x, y: 2 }); a.ann.enemies.push({ name: 'Zombi', qty: 2 });
  m('enemy', 'zombi '); m('enemy', 'Ratto'); m('boss', 'Capo'); m('key', 'Chiave'); m('trap', 'Lame'); m('note', 'Nota'); m('enemy', 'Altrove', 6);
  return ['enemies', 'items', 'events', 'fields'].map(k => placedIn(p, a, k).map(x => x.name))`), [['Ratto', 'Capo'], ['Chiave'], ['Lame'], []]);

const note = pos => `add({ type: 'marker', kind: 'note', name: 'Vista', ${pos}, ann: { ...newAnn(), desc: 'Si vede\\nla torre', tags: 'ritmo', fields: [{ name: 'Priorità', note: 'alta' }] } }); ensureSeq(p); return sanitizeProject(JSON.parse(projectJson(p))).els.length === 4 && buildMarkdown(p, [l], {})`;
const line = '- Annotazione: Vista — Si vede la torre; Priorità: alta; tag: ritmo';
assert.ok(run(note('x: 2, y: 2')).includes(`**Punti sulla mappa**\n\n${line}`)); console.log('OK  annotazione in una stanza');
assert.ok(run(note('x: 20, y: 2')).includes(`### Punti fuori dalle stanze\n\n${line}`)); console.log('OK  annotazione fuori dalle stanze');
