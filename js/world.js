'use strict';
/* Progetti: più mappe unite da un grafo. In un progetto open world i nodi sono mappe; in uno procedurale sono classi di livello o mappe uniche,
   e il progetto ha anche classi di stanza, classi di livello e set di livelli generati. Ogni mappa resta un documento a sé (vedi core.js):
   il campo role dice se è una stanza della galleria ('room') o un livello ('level'), cls la sua classe. */

const PLACES = { any: 'Ovunque', start: 'All’inizio', end: 'Alla fine', deadend: 'Nei vicoli ciechi' };
const LAYOUTS = { grid: 'A caselle', free: 'Libero' };
/* Ingombri nei livelli a caselle: le caselle occupate, [colonna, riga]. */
const FOOTPRINTS = { '1x1': [[0, 0]], '2x1': [[0, 0], [1, 0]], '1x2': [[0, 0], [0, 1]], '2x2': [[0, 0], [1, 0], [0, 1], [1, 1]], L: [[0, 0], [0, 1], [1, 1]] };
const ROOM_SHAPES = ['rect', 'square', 'circle', 'ellipse', 'hex', 'oct', 'L', 'T', 'cross'];
for (const C of [PLACES, LAYOUTS]) localized(C, Object.keys(C), tw);

/* Parametri delle classi: tipo, valore di partenza, limiti o scelte. Un parametro assente in una classe si eredita dal genitore. */
const ROOM_PARAMS = {
  color: ['color', null], place: ['enum', 'any', PLACES], near: ['ids', []], doorMax: ['int', 4, 1, 12], door: ['enum', 'door', DOORS],
  foot: ['multi', ['1x1'], FOOTPRINTS], shapes: ['multi', ['rect'], SHAPES], wMin: ['int', 8, 4, 80], wMax: ['int', 12, 4, 80], hMin: ['int', 6, 4, 80], hMax: ['int', 9, 4, 80],
  drawn: ['int', 50, 0, 100], interior: ['enum', 'grid', LAYOUTS], density: ['int', 30, 0, 100], blocks: ['multi', ['rock'], BLOCKS],
  enemies: ['pool', []], eMin: ['int', 0, 0, 50], eMax: ['int', 3, 0, 50], items: ['loot', []]
};
const LEVEL_PARAMS = {
  color: ['color', null], layout: ['enum', 'grid', LAYOUTS], roomMin: ['int', 8, 1, 80], roomMax: ['int', 12, 1, 80], branch: ['int', 50, 0, 100], loops: ['int', 15, 0, 100],
  gapMin: ['int', 3, 2, 40], gapMax: ['int', 6, 2, 40], corW: ['num', 2, 1, 8], rules: ['rules', []], enemies: ['pool', []], eMul: ['num', 1, 0, 10], items: ['loot', []]
};
const paramsOf = kind => kind === 'rooms' ? ROOM_PARAMS : LEVEL_PARAMS;
/* Nomi dei parametri, uguali nel pannello delle classi e nei documenti esportati. */
const PARAM_LABELS = {
  color: 'Colore', place: 'Posizione nel livello', near: 'Stanze vicine ammesse', doorMax: 'Uscite massime', door: 'Tipo di porta', foot: 'Ingombro a caselle', shapes: 'Forme nei livelli liberi', wMin: 'Larghezza minima', wMax: 'Larghezza massima', hMin: 'Profondità minima', hMax: 'Profondità massima',
  drawn: 'Uso delle stanze disegnate (%)', interior: 'Interno generato', density: 'Densità degli ostacoli (%)', blocks: 'Ostacoli', enemies: 'Nemici', eMin: 'Nemici minimi', eMax: 'Nemici massimi', items: 'Oggetti',
  layout: 'Disposizione', roomMin: 'Stanze minime', roomMax: 'Stanze massime', branch: 'Ramificazione (%)', loops: 'Percorsi ad anello (%)', gapMin: 'Corridoio minimo', gapMax: 'Corridoio massimo', corW: 'Larghezza dei corridoi', rules: 'Stanze del livello', eMul: 'Moltiplicatore dei nemici'
};
localized(PARAM_LABELS, Object.keys(PARAM_LABELS), tw);
const baseOf = P => Object.fromEntries(Object.entries(P).map(([k, d]) => [k, d[1]]));

const newWorld = (mode, name = null) => ({ format: 'dedalo-project', version: 1, id: uid(), name, mode, desc: '', maps: [], graph: { nodes: [], links: [] }, cell: { w: 13, h: 9 }, rooms: [], levels: [], sets: [] });
const newClass = (name, parent = null, own = {}) => ({ id: uid(), name, parent, desc: '', ...own });
const newRule = (cls, own = {}) => ({ cls, chance: 100, weight: 1, min: 0, max: null, sub: true, eMul: 1, ...own });
const newLink = (a, b, own = {}) => ({ id: uid(), a, b, kind: 'both', name: '', chance: 100, ...own });

/* ---------- Alberi di classi ---------- */
const classIn = (list, id) => list.find(c => c.id === id);
/* Dalla radice alla classe. */
function lineage(list, id) { const out = []; for (let c = classIn(list, id); c && !out.includes(c); c = classIn(list, c.parent)) out.unshift(c); return out; }
const isA = (list, id, ancestor) => lineage(list, id).some(c => c.id === ancestor);
const descendants = (list, id) => list.filter(c => c.id !== id && isA(list, c.id, id));
/* Tutti i parametri di una classe, propri o ereditati. La descrizione è sempre la sua. */
function resolved(w, kind, id) {
  const L = lineage(w[kind], id), own = L.at(-1), out = baseOf(paramsOf(kind)); for (const c of L) for (const k in out) if (c[k] !== undefined) out[k] = c[k];
  return { ...out, id: own?.id || null, name: own?.name || '', desc: own?.desc || '', parent: own?.parent || null };
}
/* Da dove arriva un parametro: la classe che lo definisce, o null se è il valore di partenza. */
const originOf = (w, kind, id, k) => lineage(w[kind], id).findLast(c => c[k] !== undefined) || null;
/* Radici e figli nell'ordine dell'albero: [{ c, depth }] */
function classTree(list) { const out = [], walk = (p, d) => { for (const c of list) if ((classIn(list, c.parent) ? c.parent : null) === p && !out.some(x => x.c === c)) { out.push({ c, depth: d }); walk(c.id, d + 1); } }; walk(null, 0); return out; }
/* Toglie una classe: i figli passano al genitore, tenendo i parametri che ereditavano da lei. */
function removeClass(w, kind, id, maps = []) {
  const gone = classIn(w[kind], id); if (!gone) return;
  for (const c of w[kind]) if (c.parent === id) { for (const k in paramsOf(kind)) if (c[k] === undefined && gone[k] !== undefined) c[k] = clone(gone[k]); c.parent = gone.parent; }
  w[kind] = w[kind].filter(c => c !== gone);
  if (kind === 'rooms') { for (const c of w.rooms) if (c.near) c.near = c.near.filter(x => x !== id); for (const l of w.levels) if (l.rules) { l.rules = l.rules.filter(r => r.cls !== id); for (const r of l.rules) if (r.near) r.near = r.near.filter(x => x !== id); } }
  else dropNodes(w, n => n.cls === id);
  for (const p of maps) if (kind === 'levels' ? p.role === 'level' : p.role === 'room') { if (p.cls === id) delete p.cls; }
}

/* ---------- Grafo ---------- */
function dropNodes(w, f) { const gone = new Set(w.graph.nodes.filter(f).map(n => n.id)); w.graph.nodes = w.graph.nodes.filter(n => !gone.has(n.id)); w.graph.links = w.graph.links.filter(l => !gone.has(l.a) && !gone.has(l.b)); }
/* Nodi da cui si parte: quelli indicati o, se mancano, quelli in cui non entra nessun collegamento. */
function startNodes(G) { const s = G.nodes.filter(n => n.start); if (s.length) return s; const into = new Set(G.links.map(l => l.b)), r = G.nodes.filter(n => !into.has(n.id)); return r.length ? r : G.nodes.slice(0, 1); }
const stepsFrom = (G, id) => G.links.flatMap(l => l.a === id ? [l.b] : l.b === id && l.kind === 'both' ? [l.a] : []);
/* Distanza di ogni nodo dalle partenze: Map id → passi. Mancano quelli irraggiungibili. */
function graphDepth(G) { const d = new Map(startNodes(G).map(n => [n.id, 0])), q = [...d.keys()]; while (q.length) { const a = q.shift(); for (const b of stepsFrom(G, a)) if (!d.has(b)) { d.set(b, d.get(a) + 1); q.push(b); } } return d; }
/* Disposizione a colonne, da sinistra a destra. Dentro una colonna i nodi seguono l'altezza media di chi li precede. */
function arrangeGraph(G, dx = 370, dy = 210) {
  const d = graphDepth(G), far = Math.max(0, ...d.values()) + 1, cols = []; for (const n of G.nodes) (cols[d.get(n.id) ?? far] ||= []).push(n);
  const y = new Map(); cols.forEach((c, i) => {
    const pull = n => { const v = G.links.flatMap(l => l.a === n.id ? [y.get(l.b)] : l.b === n.id ? [y.get(l.a)] : []).filter(v => v !== undefined); return v.length ? v.reduce((a, b) => a + b) / v.length : 0; };
    c.map(n => [pull(n), n]).sort((a, b) => a[0] - b[0]).forEach(([, n], j) => { n.x = i * dx; n.y = (j - (c.length - 1) / 2) * dy; y.set(n.id, n.y); });
  }); return G;
}

/* ---------- Apertura di un file ---------- */
const cleanId = v => typeof v === 'string' ? v.replace(/[^\w-]/g, '') : '';
function cleanLoot(l) { return (Array.isArray(l) ? l : []).filter(r => r && typeof r === 'object').map(r => { const n = (v, f, b) => Number.isFinite(+v) && v !== null && v !== '' ? clamp(+v, 0, b) : f, min = Math.round(n(r.min, 0, 99)); return { name: String(r.name ?? ''), chance: n(r.chance, 100, 100), min, max: Math.max(min, Math.round(n(r.max, 1, 99))), ...(typeof r.asset === 'string' && r.asset && { asset: r.asset }) }; }); }
function cleanParam([type, def, a, b], v) {
  if (type === 'int' || type === 'num') { if (!Number.isFinite(+v) || v === null || v === '') return undefined; v = clamp(+v, a, b); return type === 'int' ? Math.round(v) : v; }
  if (type === 'enum') return Object.hasOwn(a, v) ? v : undefined;
  if (type === 'multi') { const l = Array.isArray(v) ? [...new Set(v)].filter(x => typeof x === 'string' && Object.hasOwn(a, x)) : []; return l.length ? l : undefined; }
  if (type === 'color') return v === null || /^#[0-9a-f]{6}$/i.test(v) ? v : undefined;
  if (type === 'ids') return Array.isArray(v) ? v.map(cleanId).filter(Boolean) : undefined;
  if (type === 'pool') return Array.isArray(v) ? cleanPool(v) : undefined; if (type === 'loot') return Array.isArray(v) ? cleanLoot(v) : undefined;
  if (type === 'rules') return Array.isArray(v) ? v.filter(r => r && cleanId(r.cls)).map(r => {
    const n = (k, f, b) => cleanParam(['num', 0, 0, b], r[k]) ?? f, o = newRule(cleanId(r.cls), { chance: n('chance', 100, 100), weight: n('weight', 1, 1000), min: Math.round(n('min', 0, 80)), max: r.max === null || r.max === undefined || r.max === '' ? null : Math.round(n('max', 1, 80)), sub: r.sub !== false, eMul: n('eMul', 1, 10) });
    for (const k of ['place', 'near', 'doorMax']) if (r[k] !== undefined) { const x = cleanParam(ROOM_PARAMS[k], r[k]); if (x !== undefined) o[k] = x; } return o;
  }) : undefined;
}
/* Restituisce { w, maps }. Accetta anche una sola mappa, che diventa un progetto open world. */
function sanitizeWorld(d) {
  if (d?.format === 'dedalo') { const p = sanitizeProject(d), w = newWorld('open'); delete p.role; delete p.cls; delete p.set; p.world = w.id; w.maps = [p.id]; return { w, maps: [p] }; }
  if (!d || d.format !== 'dedalo-project' || !Array.isArray(d.maps)) throw new Error(tw`Il file non è una mappa o un progetto di Dedalo.`);
  const w = newWorld(d.mode === 'proc' ? 'proc' : 'open', d.name ? String(d.name) : null), maps = [], seen = new Set(); w.id = cleanId(d.id) || w.id; w.desc = String(d.desc || '');
  for (const m of d.maps) { if (!m || typeof m !== 'object') continue; const p = sanitizeProject(m); if (seen.has(p.id)) continue; seen.add(p.id); p.world = w.id; maps.push(p); }
  return { w: cleanWorld(w, d, maps), maps };
}
/* Controlla classi, grafo e set di d e li mette in w. maps sono le mappe disponibili. */
function cleanWorld(w, d, maps) {
  const ids = new Set(maps.map(p => p.id)); w.maps = maps.map(p => p.id);
  w.cell = { w: cleanParam(['int', 13, 5, 60], d.cell?.w) ?? 13, h: cleanParam(['int', 9, 5, 60], d.cell?.h) ?? 9 };
  for (const kind of ['rooms', 'levels']) {
    const seen = new Set(); w[kind] = (Array.isArray(d[kind]) ? d[kind] : []).filter(c => c && cleanId(c.id) && !seen.has(cleanId(c.id)) && seen.add(cleanId(c.id))).map(c => {
      const o = newClass(String(c.name || tw`Classe`), cleanId(c.parent) || null); o.id = cleanId(c.id); o.desc = String(c.desc || ''); for (const [k, P] of Object.entries(paramsOf(kind))) if (c[k] !== undefined) { const v = cleanParam(P, c[k]); if (v !== undefined) o[k] = v; } return o;
    });
    for (const c of w[kind]) if (c.parent && (!seen.has(c.parent) || lineage(w[kind], c.parent).includes(c))) c.parent = null;
  }
  const RC = new Set(w.rooms.map(c => c.id)), LC = new Set(w.levels.map(c => c.id)); for (const c of w.rooms) if (c.near) c.near = c.near.filter(x => RC.has(x));
  for (const l of w.levels) if (l.rules) { l.rules = l.rules.filter(r => RC.has(r.cls)); for (const r of l.rules) if (r.near) r.near = r.near.filter(x => RC.has(x)); }
  const graph = (g, ok) => {
    const N = new Set(), G = { nodes: [], links: [] }; for (const n of Array.isArray(g?.nodes) ? g.nodes : []) {
      const id = cleanId(n?.id); if (!id || N.has(id) || !ok(n)) continue; N.add(id); const min = cleanParam(['int', 1, 1, 20], n.min) ?? 1;
      G.nodes.push({ id, x: Number.isFinite(n.x) ? n.x : 0, y: Number.isFinite(n.y) ? n.y : 0, ...(n.map ? { map: cleanId(n.map) } : { cls: cleanId(n.cls), min, max: Math.max(min, cleanParam(['int', 1, 1, 20], n.max) ?? 1) }), ...(n.start && { start: true }), ...(n.node && { node: cleanId(n.node) }) });
    }
    for (const l of Array.isArray(g?.links) ? g.links : []) if (l && N.has(l.a) && N.has(l.b) && l.a !== l.b) G.links.push(newLink(l.a, l.b, { id: cleanId(l.id) || uid(), kind: l.kind === 'one' ? 'one' : 'both', name: String(l.name || ''), chance: cleanParam(['int', 100, 0, 100], l.chance) ?? 100, ...(cleanId(l.from) && { from: cleanId(l.from) }), ...(cleanId(l.to) && { to: cleanId(l.to) }) }));
    return G;
  };
  w.graph = graph(d.graph, n => n.map ? ids.has(n.map) : LC.has(n.cls)); if (d.mode !== 'proc') for (const p of maps) if (!w.graph.nodes.some(n => n.map === p.id) && maps.length > 1) addMapNode(w, p.id);
  w.sets = (Array.isArray(d.sets) ? d.sets : []).filter(s => s && cleanId(s.id)).map(s => ({ id: cleanId(s.id), name: String(s.name || tw`Set`), seed: +s.seed || 0, ...graph(s, n => n.map && ids.has(n.map)) }));
  return w;
}
/* Posto libero a destra dell'ultimo nodo. */
function addNode(w, o, at) { const N = w.graph.nodes, last = N.at(-1), n = { id: uid(), x: at ? at[0] : last ? last.x + 370 : 0, y: at ? at[1] : last ? last.y : 0, ...o }; N.push(n); return n; }
const addMapNode = (w, map, at) => addNode(w, { map }, at), addClassNode = (w, cls, at) => addNode(w, { cls, min: 1, max: 1 }, at);

/* ---------- Template ---------- */
/* Stanza della galleria scritta a caselle: # roccia, W muro, C cassa, o fossa, ^ spine, E spawn nemici, I spawn oggetti. */
function sketch(w, cls, name, rows, pools = {}) {
  const p = newProject(name), l = p.levels[0].id, add = (type, nm, o) => p.els.push({ id: uid(), type, level: l, name: nm, color: null, rot: 0, ...o, ann: newAnn() }), K = { '#': 'rock', W: 'wall', C: 'crate', o: 'pit', '^': 'spikes' };
  Object.assign(p, { role: 'room', cls, layout: 'grid', world: w.id }); add('room', name, { shape: 'rect', x: 0, y: 0, w: rows[0].length, h: rows.length });
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const k = K[r[x]]; if (k) { let n = 1; while (r[x + n] === r[x]) n++; add('block', BLOCKS[k].label, { kind: k, shape: 'rect', x, y, w: n, h: 1 }); x += n - 1; } else if ('EI'.includes(r[x])) { const e = r[x] === 'E', kind = e ? 'spawnEnemy' : 'spawnItem'; add('marker', MARKERS[kind].label, { kind, x: x + .5, y: y + .5, spawn: newSpawn(clone(pools[r[x]] || [])) }); } } });
  ensureSeq(p); return p;
}
const row = (name, weight = 1) => ({ name, weight }), loot = (name, chance, min = 0, max = 1) => ({ name, chance, min, max });
/* Ogni template aggiunge classi, stanze disegnate e nodi al progetto w e restituisce le stanze create. */
const TEMPLATES = {
  empty: { label: 'Da zero', text: 'Una classe di stanza e una di livello da cui partire.', icon: 'plus', build(w) {
    const r = newClass(tw`Stanza`), l = newClass(tw`Livello`, null, { rules: [newRule(r.id, { min: 1 })] }); w.rooms.push(r); w.levels.push(l); addClassNode(w, l.id); return [];
  } },
  rooms: { label: 'Sotterranei a stanze', text: 'Stanze a caselle collegate da porte: tesoro, negozio, stanza segreta e boss in fondo.', icon: 'grid', build(w) {
    const R = (n, p, o) => { const c = newClass(n, p?.id || null, o); w.rooms.push(c); return c; }, foes = [row(tw`Ragno`, 3), row(tw`Larva`, 2), row(tw`Teschio volante`, 1)];
    const base = R(tw`Stanza comune`, null, { color: '#55565e', enemies: foes, eMin: 2, eMax: 5, density: 35, blocks: ['rock', 'crate'], items: [loot(tw`Moneta`, 35)] }), big = R(tw`Sala grande`, base, { foot: ['2x1', '1x2', '2x2', 'L'], eMin: 4, eMax: 8 }), trap = R(tw`Sala delle spine`, base, { color: '#7a4a45', blocks: ['spikes', 'pit'], density: 45 });
    const start = R(tw`Ingresso`, null, { color: '#4e6a4a', place: 'start', eMax: 0, density: 0, drawn: 0 }), gold = R(tw`Tesoro`, null, { color: '#76623a', place: 'deadend', door: 'locked', eMax: 0, items: [loot(tw`Reliquia`, 100, 1, 1)], density: 20 });
    const shop = R(tw`Negozio`, gold, { color: '#3f6a6a', door: 'double', items: [loot(tw`Merce`, 100, 3, 3)] }), secret = R(tw`Stanza segreta`, null, { color: '#5b5089', place: 'deadend', door: 'secret', eMax: 0, items: [loot(tw`Bomba`, 80, 1, 3)] }), boss = R(tw`Tana del boss`, null, { color: '#7a4c74', place: 'end', door: 'double', enemies: [row(tw`Guardiano`)], eMin: 1, eMax: 1, density: 10 });
    const L = (n, p, o) => { const c = newClass(n, p?.id || null, o); w.levels.push(c); return c; }, rules = [newRule(start.id, { min: 1, max: 1 }), newRule(base.id, { weight: 6, sub: false }), newRule(big.id, { weight: 1, max: 2 }), newRule(trap.id, { weight: 1, max: 2 }), newRule(gold.id, { min: 1, max: 1, sub: false }), newRule(shop.id, { chance: 60, min: 1, max: 1 }), newRule(secret.id, { chance: 70, min: 1, max: 1 }), newRule(boss.id, { min: 1, max: 1 })];
    const cellar = L(tw`Sotterraneo`, null, { color: '#456087', roomMin: 9, roomMax: 13, rules, items: [loot(tw`Chiave`, 60, 1, 2)] }), caves = L(tw`Caverne`, cellar, { color: '#3f6a6a', roomMin: 12, roomMax: 16, eMul: 1.3 }), deep = L(tw`Profondità|classe`, caves, { color: '#7a4a45', roomMin: 14, roomMax: 18, eMul: 1.6, branch: 70 }), vault = L(tw`Cripta nascosta`, cellar, { color: '#5b5089', roomMin: 5, roomMax: 7, branch: 20 });
    const a = addClassNode(w, cellar.id), b = addClassNode(w, caves.id), c = addClassNode(w, vault.id), d = addClassNode(w, deep.id); a.max = 2; w.graph.links.push(newLink(a.id, b.id, { kind: 'one' }), newLink(a.id, c.id, { chance: 50, name: tw`Passaggio nascosto` }), newLink(b.id, d.id, { kind: 'one' })); arrangeGraph(w.graph);
    if (w.cell.w !== 13 || w.cell.h !== 9) return []; const P = { E: foes, I: [row(tw`Moneta`, 4), row(tw`Bomba`)] };
    return [
      sketch(w, base.id, tw`Quattro pilastri`, ['.............', '.............', '..##.....##..', '..#...E...#..', '......I......', '..#...E...#..', '..##.....##..', '.............', '.............'], P),
      sketch(w, base.id, tw`Isola centrale`, ['.............', '..E.......E..', '.............', '....ooooo....', '....ooooo....', '....ooooo....', '.............', '..E.......E..', '.............'], P),
      sketch(w, trap.id, tw`Corridoio di spine`, ['CC.........CC', 'C...........C', '...^^...^^...', '...^..E..^...', '......I......', '...^..E..^...', '...^^...^^...', 'C...........C', 'CC.........CC'], P),
      sketch(w, gold.id, tw`Altare del tesoro`, ['#...........#', '.............', '....WW.WW....', '....W...W....', '......I......', '....W...W....', '....WW.WW....', '.............', '#...........#'], { I: [row(tw`Reliquia`, 3), row(tw`Reliquia maledetta`)] })
    ];
  } },
  crypt: { label: 'Cripta con corridoi', text: 'Stanze libere di forme diverse unite da corridoi, con cappelle e una camera funeraria.', icon: 'corridor', build(w) {
    const R = (n, p, o) => { const c = newClass(n, p?.id || null, o); w.rooms.push(c); return c; }, foes = [row(tw`Scheletro`, 3), row(tw`Accolito`, 2), row(tw`Spettro`)];
    const hall = R(tw`Sala della cripta`, null, { color: '#55565e', shapes: ['rect', 'oct', 'cross'], wMin: 8, wMax: 13, hMin: 7, hMax: 11, interior: 'free', density: 30, blocks: ['rock'], enemies: foes, eMin: 1, eMax: 4, door: 'open' }), chapel = R(tw`Cappella`, hall, { color: '#5b5089', shapes: ['circle', 'oct'], wMin: 8, wMax: 10, items: [loot(tw`Candela benedetta`, 60, 0, 2)] });
    const bones = R(tw`Ossario`, hall, { color: '#6b5f55', shapes: ['circle', 'ellipse'], density: 45, eMin: 2, eMax: 5 }), entry = R(tw`Scala d’ingresso`, null, { color: '#4e6a4a', place: 'start', wMin: 6, wMax: 8, hMin: 5, hMax: 7, density: 0, eMax: 0 }), tomb = R(tw`Camera funeraria`, hall, { color: '#7a4c74', place: 'end', door: 'double', wMin: 13, wMax: 16, hMin: 11, hMax: 13, enemies: [row(tw`Cavaliere caduto`)], eMin: 1, eMax: 1, items: [loot(tw`Reliquiario`, 100, 1, 1)] }), cell = R(tw`Cella murata`, null, { color: '#7a4a45', place: 'deadend', door: 'secret', wMin: 5, wMax: 6, hMin: 5, hMax: 6, density: 10, eMax: 0, items: [loot(tw`Reliquia`, 70)] });
    const base = newClass(tw`Cripta`, null, { color: '#5b5089', layout: 'free', roomMin: 7, roomMax: 10, branch: 45, loops: 30, rules: [newRule(entry.id, { min: 1, max: 1 }), newRule(hall.id, { weight: 4, sub: false }), newRule(chapel.id, { weight: 1, min: 1, max: 2 }), newRule(bones.id, { weight: 2, near: [hall.id] }), newRule(cell.id, { chance: 60, min: 1, max: 1 }), newRule(tomb.id, { min: 1, max: 1 })], items: [loot(tw`Chiave della cripta`, 100, 1, 1)] }), low = newClass(tw`Catacombe`, base.id, { color: '#6b5f55', roomMin: 10, roomMax: 14, loops: 45, eMul: 1.4 });
    w.levels.push(base, low); const a = addClassNode(w, base.id), b = addClassNode(w, low.id); b.max = 2; w.graph.links.push(newLink(a.id, b.id, { name: tw`Pozzo` })); arrangeGraph(w.graph); return [];
  } },
  house: { label: 'Casa infestata', text: 'Stanze che scelgono i vicini: la dispensa sta solo accanto alla cucina, il bagno accanto alla camera.', icon: 'home', build(w) {
    const R = (n, p, o) => { const c = newClass(n, p?.id || null, o); w.rooms.push(c); return c; }, foes = [row(tw`Fantasma`, 2), row(tw`Bambola`, 1)];
    const room = R(tw`Stanza della casa`, null, { color: '#6b5f55', wMin: 6, wMax: 10, hMin: 6, hMax: 8, density: 25, blocks: ['crate'], enemies: foes, eMax: 2, drawn: 50 }), hall = R(tw`Salone`, room, { color: '#55565e', place: 'start', wMin: 11, wMax: 14, hMin: 8, hMax: 10, doorMax: 6, eMax: 0 }), passage = R(tw`Disimpegno`, room, { color: '#456087', wMin: 5, wMax: 6, hMin: 5, hMax: 10, density: 0, doorMax: 6 });
    const kitchen = R(tw`Cucina`, room, { color: '#76623a', items: [loot(tw`Coltello`, 70), loot(tw`Fiammiferi`, 40)] }), old = R(tw`Cucina abbandonata`, kitchen, { density: 50, eMin: 1, eMax: 3 }), pantry = R(tw`Dispensa`, room, { color: '#4e6a4a', place: 'deadend', near: [kitchen.id], wMin: 5, wMax: 6, hMin: 5, hMax: 6, items: [loot(tw`Provviste`, 90, 1, 3)] }), bed = R(tw`Camera da letto`, room, { color: '#5b5089', items: [loot(tw`Diario`, 30)] }), bath = R(tw`Bagno`, room, { color: '#3f6a6a', place: 'deadend', near: [bed.id, passage.id], wMin: 5, wMax: 6, hMin: 5, hMax: 6, density: 10 }), attic = R(tw`Stanza proibita`, room, { color: '#7a4c74', place: 'end', door: 'locked', wMin: 9, wMax: 12, hMin: 8, hMax: 10, enemies: [row(tw`Padrone di casa`)], eMin: 1, eMax: 1 });
    const l = newClass(tw`Piano della casa`, null, { color: '#76623a', layout: 'free', roomMin: 9, roomMax: 12, gapMin: 2, gapMax: 3, corW: 1.5, branch: 70, loops: 25, rules: [newRule(hall.id, { min: 1, max: 1 }), newRule(passage.id, { min: 1, weight: 2, max: 3 }), newRule(kitchen.id, { min: 1, max: 1 }), newRule(pantry.id, { chance: 80, min: 1, max: 1 }), newRule(bed.id, { min: 1, weight: 3, max: 4 }), newRule(bath.id, { min: 1, max: 2 }), newRule(attic.id, { min: 1, max: 1 })], items: [loot(tw`Chiave arrugginita`, 100, 1, 1)] }), cellar = newClass(tw`Cantina`, l.id, { color: '#4e6a4a', roomMin: 7, roomMax: 9, eMul: 1.5 });
    w.levels.push(l, cellar); const a = addClassNode(w, l.id), b = addClassNode(w, cellar.id); w.graph.links.push(newLink(a.id, b.id, { name: tw`Botola` })); arrangeGraph(w.graph); return [];
  } }
};
for (const T of Object.values(TEMPLATES)) localized(T, ['label', 'text'], tw);
function fromTemplate(key, name) { const w = newWorld('proc', name), maps = TEMPLATES[key].build(w); w.maps = maps.map(p => p.id); return { w, maps }; }
/* Nuovi identificativi per un progetto già presente: i riferimenti tra mappe, nodi e stanze restano validi. */
function reId(w, maps) {
  const m = new Map(maps.map(p => [p.id, uid()])); w.id = uid(); for (const p of maps) { p.id = m.get(p.id); p.world = w.id; for (const e of p.els) if (m.has(e.lay)) e.lay = m.get(e.lay); }
  w.maps = w.maps.map(id => m.get(id)); for (const n of [w.graph, ...w.sets].flatMap(G => G.nodes)) if (n.map) n.map = m.get(n.map);
}
/* Toglie una mappa dal progetto e dal grafo. Un set rimasto senza livelli sparisce. */
function dropMap(w, id) {
  w.maps = w.maps.filter(x => x !== id); dropNodes(w, n => n.map === id); for (const s of w.sets) { const g = new Set(s.nodes.filter(n => n.map === id).map(n => n.id)); s.nodes = s.nodes.filter(n => !g.has(n.id)); s.links = s.links.filter(l => !g.has(l.a) && !g.has(l.b)); } w.sets = w.sets.filter(s => s.nodes.length);
}
