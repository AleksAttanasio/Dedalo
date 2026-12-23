// Prove di asset, nemici e importazione da Unreal, senza browser. Uso: node test/asset.mjs
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import assert from 'node:assert/strict';

const ctx = createContext({ navigator: { platform: 'MacIntel' }, TextEncoder, console });
for (const f of ['i18n', 'core', 'render', 'export']) runInContext(readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8'), ctx); runInContext("setLang('it')", ctx); // le attese sono in italiano
const run = (code, vars = {}) => { Object.assign(ctx, vars); return JSON.parse(runInContext(`JSON.stringify((() => { ${code} })()) ?? 'null'`, ctx)); };
const path = s => run('return uePath(x)', { x: s }), parse = (s, ext) => run('return parseUnreal(x, y)', { x: s, y: ext });
const eq = (what, a, b) => { assert.deepEqual(a, b, what); console.log('OK  ' + what); };

eq('cartella Content', path('Content/Nemici/BP_Scheletro.uasset'), '/Game/Nemici/BP_Scheletro');
eq('cartella di progetto Windows', path('C:\\Giochi\\Cripta\\Content\\Mappe\\L_Cripta.umap'), '/Game/Mappe/L_Cripta');
eq('plugin', path('Cripta/Plugins/Mostri/Content/BP_Larva.uasset'), '/Mostri/BP_Larva');
eq('sottocartella', path('Nemici/BP_Larva.uasset'), 'Nemici/BP_Larva');
eq('file da ignorare', ['Content/__ExternalActors__/A/B/X.uasset', 'Cripta/Saved/Autosaves/Game/BP_A_Auto1.uasset', 'Content/BP_A.uexp'].map(path), [null, null, null]);
eq('cartella Saved dentro Content', path('Content/Saved/BP_A.uasset'), '/Game/Saved/BP_A');

eq('elenco di testo misto', parse(`BP_Boss\r\n\r\n/Script/Engine.Blueprint'/Game/N/BP_A.BP_A'\nBlueprint'/Game/N/BP_B.BP_B_C'\n/Game/N/BP_C\nC:\\P\\Content\\N\\BP_D.uasset\n`, 'txt'), ['BP_Boss', '/Game/N/BP_A', '/Game/N/BP_B', '/Game/N/BP_C', '/Game/N/BP_D']);
eq('DataTable CSV', parse(`---,Name,Mesh\nRiga,"Lo ""Zoppo"", primo","/Script/Engine.SkeletalMesh'/Game/N/SK_A.SK_A'"`, 'csv'), ['/Game/N/SK_A']);
eq('CSV con nome e cartella', parse('Path;Asset Name\n/Game/N;BP_A\n/Game/N;BP_B\n', 'csv'), ['BP_A', 'BP_B']);
eq('CSV con virgolette', parse('Name,Note\n"BP_A","uno, ""due"""\nBP_B,\n', 'csv'), ['BP_A', 'BP_B']);
eq('CSV senza intestazione', parse('BP_A,1\nBP_B,2', 'csv'), ['BP_A', 'BP_B']);
eq('DataTable JSON', parse('[{"Name":"Riga","Classe":"/Script/Engine.BlueprintGeneratedClass\'/Game/N/BP_A.BP_A_C\'","Web":"https://a.it/b/c.c"}]', 'json'), ['/Game/N/BP_A']);
eq('JSON con nomi', parse('{"assets":[{"name":"BP_A"},{"name":"BP_B"}],"altri":["SM_C"]}', 'json'), ['BP_A', 'BP_B', 'SM_C']);
eq('attori copiati', parse(`Begin Actor Class=/Script/Engine.StaticMeshActor Name=X\n StaticMesh="/Script/Engine.StaticMesh'/Game/A/SM_Muro.SM_Muro'"\nEnd Actor`, 'copy'), ['/Game/A/SM_Muro']);

eq('omonimi con il percorso', run(`return ueAssets(['/Game/A/Idle', '/Game/B/Idle', '/Game/A/BP_X', '/Game/A/BP_X']).map(a => a.name)`), ['BP_X', '/Game/A/Idle', '/Game/B/Idle']);
eq('10.000 asset, tag tutti diversi', run(`const p = newProject('x'); addAssets(p, Array.from({ length: 10000 }, (_, i) => ({ name: 'T_' + i }))); addAssets(p, [{ name: 'T_5' }]); return [p.assets.length, new Set(p.assets.map(a => a.tag)).size]`), [10000, 10000]);

const enemy = `const p = newProject('x'), l = p.levels[0].id; addAssets(p, [{ name: 'BP_Scheletro' }]);
  p.els.push({ id: 'r', type: 'room', level: l, name: 'Sala', shape: 'rect', x: 0, y: 0, w: 8, h: 8, seq: 1, ann: { ...newAnn(), enemies: [{ name: 'Scheletro', qty: 2, note: 'lento', asset: '@scheletro' }] } },
    { id: 'm', type: 'marker', kind: 'boss', level: l, name: 'Capo', x: 2, y: 2, seq: 2, ann: { ...newAnn(), asset: '@scheletro' } });`;
const md = run(enemy + `return buildMarkdown(p, [l], {})`);
assert.match(md, /- 2× Scheletro \(`BP_Scheletro`\) — lento/); assert.match(md, /Boss: Capo \(`BP_Scheletro`\)/); console.log('OK  asset dei nemici nel Markdown');
eq('salvataggio e riapertura', run(enemy + `const q = sanitizeProject(JSON.parse(projectJson(p))); return [q.els[0].ann.enemies[0].asset, q.els[1].ann.asset, assetsIn(q, q.els[1]).length]`), ['@scheletro', '@scheletro', 1]);
eq('cambio di tag', run(enemy + `retag(p, t => t === 'scheletro' ? '@osso' : null); return [p.els[0].ann.enemies[0].asset, p.els[1].ann.asset]`), ['@osso', '@osso']);
eq('eliminazione di gruppo e nuova importazione', run(enemy + `addAssets(p, [{ name: 'SM_Muro' }]); removeAssets(p, [...p.assets]); const v = p.els[1].ann.asset, n = p.assets.length; addAssets(p, [{ name: 'BP_Scheletro' }]); relinkEnemies(p); return [n, v, p.els[1].ann.asset, p.els[0].ann.enemies[0].asset]`), [0, 'BP_Scheletro', '@scheletro', '@scheletro']);
eq('sostituzione nei nomi, senza doppioni', run(`const p = newProject('x'); addAssets(p, ['SM_Old_A', 'SM_Old_B', 'SM_B', 'Old_'].map(name => ({ name }))); const r = replaceInAssets(p, p.assets, 'name', 'Old_', ''); return [r, p.assets.map(a => a.name)]`), [{ done: 1, skipped: 2 }, ['SM_A', 'SM_Old_B', 'SM_B', 'Old_']]);
eq('sostituzione nei tag', run(enemy + `const r = replaceInAssets(p, p.assets, 'tag', 'schel', 'sk'); return [r.done, p.els[1].ann.asset]`), [1, '@sketro']);
