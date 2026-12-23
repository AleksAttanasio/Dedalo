// Prove della lingua, senza browser: nessuna traduzione mancante, segnaposto coerenti, documenti esportati in inglese. Uso: node test/lingua.mjs
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import assert from 'node:assert/strict';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), ok = s => console.log('OK  ' + s);
const ctx = createContext({ navigator: { platform: 'MacIntel', language: 'fr-FR' }, TextEncoder, console });
for (const f of ['i18n', 'core', 'render', 'export', 'world', 'gen']) runInContext(read(`js/${f}.js`), ctx);
const run = code => JSON.parse(runInContext(`JSON.stringify((() => { ${code} })()) ?? 'null'`, ctx));

/* Chiavi usate: tr`…` e tw`…` (anche annidati) e tr('…') nel codice, cataloghi, testi fissi della pagina. */
function tagged(src) {
  const out = [];
  const skip = i => { const q = src[i++]; while (src[i] !== q) i += src[i] === '\\' ? 2 : 1; return i + 1; };
  const template = i => { // i: subito dopo il primo `; restituisce [testo con segnaposto, fine]
    let s = '', n = 0;
    while (src[i] !== '`') {
      if (src[i] === '\\') { s += src.slice(i, i + 2); i += 2; }
      else if (src.startsWith('${', i)) { s += `{${n++}}`; i += 2; for (let d = 1; d;) { const c = src[i]; if (c === '`') { i = open(i); continue; } if (c === "'" || c === '"') { i = skip(i); continue; } if (c === '/' && /[(,=]\s*$/.test(src.slice(i - 3, i))) { i = skip(i); continue; } if (c === '{') d++; if (c === '}') d--; i++; } }
      else s += src[i++];
    } return [s, i + 1];
  };
  const open = i => { const tag = /\bt[rw]$/.test(src.slice(Math.max(0, i - 3), i)), [s, end] = template(i + 1); if (tag) out.push(s.replace(/\\n/g, '\n').replace(/\\(.)/g, '$1')); return end; };
  for (const m of src.matchAll(/\bt[rw]`/g)) open(m.index + 2);
  return [...out, ...[...src.matchAll(/\btr\('([^']+)'\)/g)].map(m => m[1])];
}
const used = new Set(['core', 'render', 'export', 'world', 'gen', 'app', 'hub'].flatMap(f => tagged(read(`js/${f}.js`)))), html = read('index.html').split('<body>')[1];
for (const m of html.matchAll(/(?:title|aria-label|placeholder)="([^"]+)"|>([^<>\n]*[a-zà-ù]{2}[^<>\n]*)</gi)) used.add(m[1] || m[2]);
for (const m of read('js/app.js').match(/const TOOLS = .*/)[0].matchAll(/\['\w+', '\w+', '([^']+)'/g)) used.add(m[1]);
runInContext(`setLang('it')`, ctx); for (const s of run(`return [...[SHAPES, MARKERS, STAIRS, AREAS, PATHS, THEMES].flatMap(C => Object.values(C).flatMap(o => [o.label, o.plural])), ...Object.values(DOORS), ...Object.values(TYPES), ...Object.values(PLACES), ...Object.values(LAYOUTS), ...Object.values(PARAM_LABELS), ...Object.values(BLOCKS).map(b => b.label), ...Object.values(TEMPLATES).flatMap(t => [t.label, t.text]), ...Object.values(KEYNAMES), ...SETTINGS_LIST].filter(Boolean)`)) used.add(s);
used.delete('Ctrl'); used.delete('Alt'); assert.ok(used.size > 450, `solo ${used.size} testi trovati`);

for (const lang of run('return Object.keys(DICT)')) {
  const D = run(`return DICT['${lang}']`), holes = s => [...new Set(s.match(/\{\d\}/g))].sort();
  assert.deepEqual([...used].filter(k => !(k in D)), [], `traduzioni mancanti (${lang})`);
  assert.deepEqual(Object.keys(D).filter(k => !used.has(k)), [], `traduzioni non usate (${lang})`);
  assert.deepEqual(Object.entries(D).filter(([k, v]) => !v || holes(k).join() !== holes(v).join() || /"/.test(v)).map(x => x[0]), [], `segnaposto o virgolette (${lang})`);
  ok(`${lang}: ${used.size} testi tradotti`);
}

assert.equal(run(`setLang('auto'); return LANG`), 'en'); ok('lingua del sistema non disponibile: inglese');
const first = (saved, language = 'it-IT') => { const m = new Map(Object.entries(saved)), c = createContext({ navigator: { language }, localStorage: { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) } }); runInContext(read('js/i18n.js'), c); return [runInContext('LANG', c), m.get('dedalo.language')]; };
assert.deepEqual([first({}), first({ 'dedalo.v1.index': '[]', 'dedalo.lang': 'it' })], [['en', undefined], ['en', undefined]]); ok('senza una scelta la lingua è l’inglese, anche con il sistema in italiano');
assert.deepEqual([first({ 'dedalo.language': 'it' }, 'en-US'), first({ 'dedalo.language': 'auto' })], [['it', 'it'], ['it', 'auto']]); ok('la lingua scelta resta al riavvio');
assert.deepEqual(run(`setLang('en'); return [MARKERS.npc.label, DOORS.locked, typeName({ type: 'wall' }), num(1.5), newProject('x').levels[0].name]`), ['NPC', 'Locked door', 'Wall', '1.5', 'Ground floor']);
assert.deepEqual(run(`setLang('it'); return [MARKERS.npc.label, DOORS.locked, typeName({ type: 'wall' }), num(1.5), newProject('x').levels[0].name]`), ['PNG', 'Porta chiusa a chiave', 'Muro', '1,5', 'Piano terra']); ok('cataloghi e numeri seguono la lingua');
const md = lang => run(`setLang('${lang}'); geo.clear(); const p = demoProject(); ensureSeq(p); return buildMarkdown(p, p.levels.map(l => l.id), {})`);
const en = md('en'), it = md('it'); assert.match(en, /- \*\*Type:\*\* Rectangular room/); assert.match(it, /- \*\*Tipo:\*\* Stanza rettangolare/); assert.doesNotMatch(en, /[àèéìòù]|\b(della|stanza|livello|punti|scala|nel)\b/i); ok('documenti esportati nella lingua scelta');
