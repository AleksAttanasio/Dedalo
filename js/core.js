'use strict';
/* Modello dati, geometria e catalogo. Unità di mondo: 1 = una cella della griglia. */

const uid = () => Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 8);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const clone = o => JSON.parse(JSON.stringify(o));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const round = (v, d = 2) => { const k = 10 ** d; return Math.round(v * k) / k || 0; };
const num = v => String(round(v)).replace('.', DECIMAL());
/* Le scorciatoie sono scritte con i simboli del Mac: altrove diventano Ctrl, Alt, Maiusc e Canc. */
const MAC = /Mac|iPhone|iPad/.test(navigator.platform), KEYNAMES = { '⌘': 'Ctrl', '⌥': 'Alt', '⇧': 'Maiusc' };
const keys = s => MAC ? s : s.replace('⇧⌘', '⌘⇧').replace(/[⌘⌥⇧](?! )/g, k => tr(KEYNAMES[k]) + '+').replace(/[⌘⌥⇧]/g, k => tr(KEYNAMES[k])).replace('⌫', tr('Canc'));

/* ---------- Icone (griglia 24, solo tratto) ---------- */
const ICONS = {
  cursor: 'M5 4l6.5 16 2.3-6.7L20.5 11z',
  hand: 'M8 13V6.5a1.5 1.5 0 0 1 3 0V11m0-6a1.5 1.5 0 0 1 3 0v6m0-4.5a1.5 1.5 0 0 1 3 0V12m0-2a1.5 1.5 0 0 1 3 0v5a6 6 0 0 1-6 6h-1.5a6 6 0 0 1-4.7-2.3L4.4 14.4a1.5 1.5 0 0 1 2.3-1.9L8 14',
  room: 'M7.5 6h9M18 7.5v9M16.5 18h-9M6 16.5v-9M4.5 4.5h3v3h-3zM16.5 4.5h3v3h-3zM16.5 16.5h3v3h-3zM4.5 16.5h3v3h-3z',
  pen: 'M12 19l7-7 3 3-7 7zM18 13l-1.5-7.5L2 2l3.5 14.5L13 18zM2 2l7.6 7.6M11 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  free: 'M3 17c2-8 6-12 8-10s-4 9-1 10 5-8 8-8 0 6 3 7',
  corridor: 'M3 8h13v13M3 14h7v7',
  wall: 'M3 5h18v14H3zM3 12h18M9 5v7M15 12v7',
  door: 'M5 20V4a15 15 0 0 1 15 16M2 20h3M20 20h2',
  window: 'M4 4h16v16H4zM12 4v16M4 12h16',
  area: 'M3 7c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 12.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0',
  path: 'M8 3L4 21M16 3l4 18M12 4v3M12 10.5v3M12 17v3',
  hole: 'M3 5h18v14H3zM8 9l3 1.5L14 8l3 3-1 4-3.5-1L9 16l-2-3z',
  note: 'M4 4h16v12H11l-5 4v-4H4zM8 8.5h8M8 12h5',
  stairs: 'M3 20h5v-4h4v-4h4V8h5',
  pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  text: 'M5 7V5h14v2M12 5v14M9 19h6',
  skull: 'M12 3a8 8 0 0 0-8 8c0 3 1.5 4.8 3.5 6v3h9v-3c2-1.2 3.5-3 3.5-6a8 8 0 0 0-8-8zM9 13a1.6 1.6 0 1 0 0-3.2A1.6 1.6 0 0 0 9 13zM15 13a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2zM12 17v3',
  crown: 'M4 19h16M5 15.5L3.5 7l4.8 3.5L12 5l3.7 5.5L20.5 7 19 15.5z',
  chest: 'M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v9H4zM4 12h16M12 11v3.5',
  flag: 'M6 21V4h12l-3 4 3 4H6',
  star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z',
  tap: 'M10 10l10 4-4.5 1.8L13.5 20.5zM9 3v3M4.5 4.5l2 2M3 9h3M13.5 4.5l-2 2',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  trap: 'M12 4l9 16H3zM12 10v4.5M12 17v.3',
  key: 'M8 19a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM11 12l8-8M16 7l3 3',
  play: 'M7 4l12 8-12 8z',
  exit: 'M14 4h5v16h-5M4 12h11M11 8l4 4-4 4',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  eyeOff: 'M4 4l16 16M9.5 5.9A9 9 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.7M6.3 7.6A16 16 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4-.9M10 10a3 3 0 0 0 4 4',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  unlock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 6.8-1.2',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', x: 'M6 6l12 12M18 6L6 18', check: 'M5 12.5l4.5 4.5L19 7.5',
  right: 'M9 6l6 6-6 6', down: 'M6 9l6 6 6-6', up: 'M6 15l6-6 6 6',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4.5 4.5',
  layers: 'M12 3l9 5-9 5-9-5zM3 12.5l9 5 9-5M3 16.5l9 5 9-5',
  plan: 'M4 4h16v16H4zM4 11h7V4M11 11v3M11 20v-2',
  undo: 'M4 9h10a6 6 0 0 1 0 12h-4M8 5L4 9l4 4', redo: 'M20 9H10a6 6 0 0 0 0 12h4M16 5l4 4-4 4',
  magnet: 'M5 4h4v8a3 3 0 0 0 6 0V4h4v8a7 7 0 0 1-14 0zM5 8h4M15 8h4',
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  download: 'M12 4v11M7 11l5 5 5-5M4 20h16', upload: 'M12 16V5M7 9l5-5 5 5M4 20h16',
  file: 'M6 3h8l5 5v13H6zM14 3v5h5', trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1', help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 16.5v.3',
  sideL: 'M4 5h16v14H4zM9 5v14', sideR: 'M4 5h16v14H4zM15 5v14',
  nodes: 'M5 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM19 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM7 5.2l10 1.5M18 9l-5 8.2M6 7l5 10',
  repeat: 'M4 11V9a3 3 0 0 1 3-3h12M16 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H5M8 21l-3-3 3-3',
  fit: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.1M4.5 12h.1M4.5 18h.1',
  sliders: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM9 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  flip: 'M12 3v18M9 7L3 17h6zM15 7l6 10h-6z',
  cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  block: 'M4 4h7v7H4zM13 13h7v7h-7zM13 4h7v7h-7zM4 13h7v7H4z',
  spawn: 'M12 8v8M8 12h8M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5',
  spawnItem: 'M12 8l4 4-4 4-4-4zM8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5',
  graph: 'M4 4h6v5H4zM14 4h6v5h-6zM9 15h6v5H9zM7 9v3h10V9M12 12v3',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  tree: 'M4 4h6v4H4zM14 10h6v4h-6zM14 17h6v4h-6zM7 8v11h7M7 12h7',
  dice: 'M4 4h16v16H4zM8 8h1v1H8zM15 8h1v1h-1zM11.5 11.5h1v1h-1zM8 15h1v1H8zM15 15h1v1h-1z',
  link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  wand: 'M5 19L15 9M17 3v4M15 5h4M20 11v3M18.5 12.5h3M8 4v3M6.5 5.5h3'
};
const icon = (n, s = 16) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;

/* ---------- Catalogo ---------- */
const regular = (n, off = 0) => Array.from({ length: n }, (_, i) => {
  const a = off + i / n * Math.PI * 2; return [.5 + Math.cos(a) / 2, .5 + Math.sin(a) / 2];
});
const SHAPES = {
  square: { label: 'Quadrata', ratio: 1, pts: [[0, 0], [1, 0], [1, 1], [0, 1]] },
  rect: { label: 'Rettangolare', pts: [[0, 0], [1, 0], [1, 1], [0, 1]], def: [8, 5] },
  circle: { label: 'Tonda', ratio: 1, round: 1, pts: regular(56) },
  ellipse: { label: 'Ovale', round: 1, pts: regular(56), def: [9, 6] },
  semi: { label: 'Abside', pts: [[0, 1], ...Array.from({ length: 25 }, (_, i) => { const a = Math.PI + i / 24 * Math.PI; return [.5 + Math.cos(a) / 2, .6 + Math.sin(a) * .6]; }), [1, 1]] },
  tri: { label: 'Triangolare', pts: [[.5, 0], [1, 1], [0, 1]] },
  hex: { label: 'Esagonale', pts: [[.25, 0], [.75, 0], [1, .5], [.75, 1], [.25, 1], [0, .5]] },
  oct: { label: 'Ottagonale', pts: [[.3, 0], [.7, 0], [1, .3], [1, .7], [.7, 1], [.3, 1], [0, .7], [0, .3]] },
  L: { label: 'A L', pts: [[0, 0], [.5, 0], [.5, .5], [1, .5], [1, 1], [0, 1]], def: [8, 8] },
  T: { label: 'A T', pts: [[0, 0], [1, 0], [1, .5], [.75, .5], [.75, 1], [.25, 1], [.25, .5], [0, .5]], def: [8, 6] },
  cross: { label: 'A croce', pts: [[.3, 0], [.7, 0], [.7, .3], [1, .3], [1, .7], [.7, .7], [.7, 1], [.3, 1], [.3, .7], [0, .7], [0, .3], [.3, .3]], def: [10, 10] }
};
const MARKERS = {
  enemy: { label: 'Nemico', plural: 'Nemici', color: '#f2555a', icon: 'skull' },
  boss: { label: 'Boss', plural: 'Boss', color: '#e879c9', icon: 'crown' },
  item: { label: 'Oggetto', plural: 'Oggetti', color: '#f5c542', icon: 'chest' },
  key: { label: 'Chiave', plural: 'Chiavi', color: '#f59e42', icon: 'key' },
  checkpoint: { label: 'Checkpoint', plural: 'Checkpoint', color: '#3ecf7a', icon: 'flag' },
  poi: { label: 'Punto saliente', plural: 'Punti salienti', color: '#5aa2ff', icon: 'star' },
  interact: { label: 'Interazione', plural: 'Interazioni', color: '#38cfd6', icon: 'tap' },
  npc: { label: 'PNG', plural: 'PNG', color: '#b9a2ff', icon: 'user' },
  trap: { label: 'Trappola', plural: 'Trappole', color: '#ff8a5c', icon: 'trap' },
  spawnEnemy: { label: 'Spawn nemici', plural: 'Spawn nemici', color: '#ff7d9c', icon: 'spawn' },
  spawnItem: { label: 'Spawn oggetti', plural: 'Spawn oggetti', color: '#ffd98a', icon: 'spawnItem' },
  start: { label: 'Inizio', plural: 'Inizio', color: '#e9e9ee', icon: 'play' },
  exit: { label: 'Uscita', plural: 'Uscite', color: '#a3d65c', icon: 'exit' },
  note: { label: 'Annotazione', plural: 'Annotazioni', color: '#ffe08a', icon: 'note' }
};
const DOORS = { door: 'Porta', double: 'Porta doppia', locked: 'Porta chiusa a chiave', secret: 'Passaggio segreto', gate: 'Grata', open: 'Varco aperto', window: 'Finestra', hole: 'Buco nel muro' };
/* Finestre e buchi occupano solo una parte dell'altezza del muro: misure in metri, proprie o predefinite. */
const OPENINGS = { window: { sill: 1, tall: 1.2 }, hole: { sill: 0, tall: 1.8 } };
const isOpening = e => e.type === 'door' && !!OPENINGS[e.kind];
const openingSize = e => ({ sill: e.sill ?? OPENINGS[e.kind].sill, tall: e.tall ?? OPENINGS[e.kind].tall });
const passable = e => isOpening(e) ? e.pass ?? e.kind === 'hole' : true;
const STAIRS = {
  stairs: { label: 'Scala', run: true }, ramp: { label: 'Rampa', run: true }, spiral: { label: 'Scala a chiocciola' },
  ladder: { label: 'Scala a pioli' }, lift: { label: 'Ascensore' }, hatch: { label: 'Botola' }
};
/* Terreno: zone (superfici) e tracciati (linee), disegnati sul pavimento e sotto i muri. w è la larghezza proposta. */
const AREAS = {
  water: { label: 'Acqua', color: '#3b86c8' }, grass: { label: 'Vegetazione', color: '#4f8a45' }, sand: { label: 'Sabbia', color: '#c9ab6a' },
  mud: { label: 'Fango', color: '#6e5136' }, rock: { label: 'Rocce e macerie', color: '#7d7a78' }, ice: { label: 'Neve e ghiaccio', color: '#b4d8e8' },
  lava: { label: 'Lava', color: '#d9481c' }, hazard: { label: 'Zona pericolosa', color: '#a3b52c' }, zone: { label: 'Zona generica', color: '#8d78c9' }
};
const PATHS = {
  road: { label: 'Strada', color: '#85807a', w: 2 }, trail: { label: 'Sentiero', color: '#a5835a', w: .8 }, stream: { label: 'Corso d’acqua', color: '#3b86c8', w: 1.5 },
  rail: { label: 'Binari', color: '#b0a59a', w: 1.2 }, fence: { label: 'Recinzione', color: '#b58a55', w: .4 }, route: { label: 'Percorso', color: '#f5c542', w: .2 }, line: { label: 'Linea', color: '#d0d0d8', w: .15 }
};
const isGround = e => e.type === 'area' || e.type === 'path', groundKind = e => (e.type === 'area' ? AREAS : PATHS)[e.kind];
/* Blocchi: caselle piene o vuote dentro le stanze. solid = si vede in altezza; pass = ci si cammina sopra. */
const BLOCKS = {
  wall: { label: 'Muro pieno', color: '#c9c9d1', solid: 1 }, rock: { label: 'Roccia', color: '#8b867f', solid: 1 }, crate: { label: 'Cassa', color: '#a97b48', solid: 1 },
  pit: { label: 'Fossa', color: '#0b0b0e' }, spikes: { label: 'Spine', color: '#8f3d43', pass: 1 }
};
/* Punti di spawn: probabilità in %, quantità e voci tra cui estrarre, ognuna con il suo peso. */
const isSpawn = e => e.type === 'marker' && (e.kind === 'spawnEnemy' || e.kind === 'spawnItem');
const newSpawn = (list = []) => ({ chance: 100, min: 1, max: 1, list });
function cleanSpawn(s) {
  const n = (v, f, a, b) => clamp(Number.isFinite(+v) && v !== null && v !== '' ? +v : f, a, b), min = Math.round(n(s?.min, 1, 0, 99));
  return { chance: n(s?.chance, 100, 0, 100), min, max: Math.max(min, Math.round(n(s?.max, 1, 0, 99))), list: cleanPool(s?.list) };
}
const cleanPool = l => (Array.isArray(l) ? l : []).filter(r => r && typeof r === 'object').map(r => ({ name: String(r.name ?? ''), weight: clamp(Number.isFinite(+r.weight) ? +r.weight : 1, 0, 1000), ...(typeof r.asset === 'string' && r.asset && { asset: r.asset }) }));
/* Stanze, zone e blocchi hanno la stessa geometria: riquadro, forma e rotazione. */
const isBox = e => e.type === 'room' || e.type === 'area' || e.type === 'block';
const TYPES = { room: 'Stanza', corridor: 'Corridoio', wall: 'Muro', door: 'Porta', stair: 'Scala', marker: 'Punto', text: 'Testo', area: 'Zona', path: 'Tracciato', block: 'Blocco' };
const typeName = e => isGround(e) ? groundKind(e).label : isSpawn(e) ? MARKERS[e.kind].label : isOpening(e) || e.type === 'marker' && e.kind === 'note' ? (DOORS[e.kind] || MARKERS[e.kind].label) : TYPES[e.type];
const SETTINGS_LIST = ['Atrio', 'Armeria', 'Biblioteca', 'Caverna', 'Cripta', 'Cucina', 'Dormitorio', 'Esterno', 'Foresta', 'Giardino', 'Hangar', 'Laboratorio', 'Magazzino', 'Mensa', 'Miniera', 'Prigione', 'Rovine', 'Sala del trono', 'Santuario', 'Sala macchine', 'Ufficio'];
const SWATCHES = ['#55565e', '#6b5f55', '#7a4a45', '#76623a', '#4e6a4a', '#3f6a6a', '#456087', '#5b5089', '#7a4c74'];

/* Le etichette dei cataloghi seguono la lingua scelta. */
for (const C of [SHAPES, MARKERS, STAIRS, AREAS, PATHS, BLOCKS]) Object.values(C).forEach(o => localized(o, ['label', 'plural']));
for (const C of [DOORS, TYPES]) localized(C, Object.keys(C));

const newAnn = () => ({ setting: '', desc: '', enemies: [], items: [], events: [], tags: '', fields: [] });
const newLevel = name => ({ id: uid(), name, visible: true, locked: false, opacity: 1, height: 3, desc: '' });
const newProject = name => ({
  format: 'dedalo', version: 1, id: uid(), name, levels: [newLevel(tr`Piano terra`)], els: [], assets: [],
  settings: { theme: 'dark', wall: .25, metres: 1, ghost: .35, grid: true, names: true, labels: false, markers: true, carry: true }
});

/* ---------- Nomi sulla mappa ----------
   names vale per stanze e corridoi, labels per tutti gli altri oggetti. Se attivi mostrano tutti i nomi tranne quelli esclusi (noLabel);
   se spenti, solo quelli scelti uno per uno (label). I testi non hanno etichetta: il nome è il testo stesso. */
const labelsAll = (e, o) => !!(e.type === 'room' || e.type === 'corridor' ? o.names : o.labels);
const labelShown = (e, o) => labelsAll(e, o) ? !e.noLabel : !!e.label;
function setLabel(e, o, on) {
  if (e.type === 'text') return; const all = labelsAll(e, o);
  if (on) { delete e.noLabel; if (!all) e.label = true; } else { delete e.label; if (all) e.noLabel = true; }
}

/* ---------- Asset di gioco ----------
   La mappa ha una libreria { name: nome completo, tag }. Nei testi si scrive @tag; l'esportazione lo sostituisce con il nome completo. */
const TAG_RE = /(^|[^\p{L}\p{N}_@])@([\p{L}\p{N}]+(?:[_-]+[\p{L}\p{N}]+)*)/gu;
const tagify = s => String(s ?? '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}_-]+/gu, '-').slice(0, 40).replace(/^[_-]+|[_-]+$/g, '');
/* Tag proposto: senza percorso, estensione e prefissi tecnici (SM_, BP_, T_…). */
const autoTag = name => tagify(name.split(/[\\/]/).pop().replace(/(.)\..*$/, '$1').replace(/^(SM|SK|SKM|BP|WBP|ABP|MI|M|T|NS|PF|P|S|A)_(?=.)/, '').replace(/_/g, '-')) || tagify(name) || 'asset';
const findAsset = (p, tag) => p.assets.find(a => a.tag === tag.toLowerCase());
function uniqueTag(p, base, self, used = new Set(p.assets.filter(a => a !== self).map(a => a.tag))) { let t = tagify(base) || 'asset', n = 2; const b = t; while (used.has(t)) t = `${b}-${n++}`; return t; }
/* Aggiunge più asset [{ name, tag? }] in un solo passaggio; per ognuno restituisce quello nuovo o quello che ha già lo stesso nome completo. */
function addAssets(p, list) {
  const names = new Map(p.assets.map(a => [a.name, a])), used = new Set(p.assets.map(a => a.tag));
  return list.map(({ name, tag }) => {
    name = String(name).replace(/\s+/g, ' ').trim(); if (!name) return null; const old = names.get(name); if (old) return old;
    const a = { name, tag: uniqueTag(p, tag || autoTag(name), null, used) }; p.assets.push(a); names.set(name, a); used.add(a.tag); return a;
  });
}
const addAsset = (p, name, tag) => addAssets(p, [{ name, tag }])[0];
const replaceTags = (s, f) => typeof s === 'string' ? s.replace(TAG_RE, (all, pre, tag) => { const r = f(tag.toLowerCase()); return r == null ? all : pre + r; }) : s;
/* Applica f a tutti i testi di un oggetto o di un livello. */
function mapTexts(o, f) {
  o.name = f(o.name); if ('desc' in o) o.desc = f(o.desc); const a = o.ann; if (!a) return;
  for (const k of ['setting', 'desc', 'tags']) a[k] = f(a[k]); if (a.asset) a.asset = f(a.asset);
  for (const k of ['enemies', 'items', 'events', 'fields']) for (const r of a[k]) { r.name = f(r.name); r.note = f(r.note); if (r.asset) r.asset = f(r.asset); }
  for (const r of o.spawn?.list || []) { r.name = f(r.name); if (r.asset) r.asset = f(r.asset); }
}
function assetsIn(p, ...objs) {
  const out = new Set(); if (p.assets.length) for (const o of objs) mapTexts(clone(o), s => replaceTags(s, t => { const a = findAsset(p, t); if (a) out.add(a); return null; })); return [...out];
}
/* L'asset assegnato a un nemico è scritto come @tag nel campo asset: segue rinomine, copie ed esportazione come i tag nei testi. */
const assignedAsset = (p, o) => replaceTags(o.asset || '', t => findAsset(p, t)?.name);
const retag = (p, f) => { for (const o of [...p.levels, ...p.els]) mapTexts(o, s => replaceTags(s, f)); };

/* Toglie più asset dalla libreria: il tag lascia il posto al nome completo, così nessuna annotazione perde informazioni. */
function removeAssets(p, list) {
  const gone = new Set(list), names = new Map(list.map(a => [a.tag, a.name])); retag(p, t => names.get(t)); p.assets = p.assets.filter(a => !gone.has(a));
}
/* Un asset tolto e poi rimesso in libreria torna collegato ai nemici che ne conservano il nome. */
function relinkEnemies(p) {
  const by = new Map(p.assets.map(a => [a.name, a.tag])); for (const e of p.els) for (const o of [e.ann, ...e.ann.enemies, ...e.spawn?.list || []]) if (by.has(o.asset)) o.asset = '@' + by.get(o.asset);
}
/* Sostituisce un testo nei nomi o nei tag (field) di più asset. Restituisce quanti sono cambiati e quanti no perché il risultato è vuoto o già usato. */
function replaceInAssets(p, list, field, find, to) {
  const used = new Set(p.assets.map(a => a[field])), tags = new Map(); let done = 0, skipped = 0;
  for (const a of list) {
    const old = a[field]; if (!find || !old.includes(find)) continue; const s = old.replaceAll(find, () => to), v = field === 'tag' ? tagify(s) : s.replace(/\s+/g, ' ').trim(); if (v === old) continue;
    if (!v || used.has(v)) { skipped++; continue; } used.delete(old); used.add(v); a[field] = v; done++; if (field === 'tag') tags.set(old, '@' + v);
  }
  if (tags.size) retag(p, t => tags.get(t)); return { done, skipped };
}

/* ---------- Asset da Unreal Engine ----------
   Ogni funzione restituisce percorsi come /Game/Nemici/BP_Scheletro (o il solo nome, se il percorso non è noto). Dei file .uasset si usa solo il nome. */
/* Percorso su disco → percorso Unreal: la cartella Content è /Game, quella di un plugin prende il nome del plugin. */
function uePath(file) {
  const s = file.trim().split(/[\\/]+/).filter(Boolean), m = /^(.+)\.(uasset|umap)$/i.exec(s.at(-1) || ''); if (!m) return null;
  const i = s.findIndex(x => x.toLowerCase() === 'content'), out = i < 0 ? s.slice(0, -1) : s.slice(0, i);
  if (s.some(x => /^__External(Actors|Objects)__$/i.test(x)) || out.some(x => /^(Saved|Intermediate|DerivedDataCache)$/i.test(x))) return null;
  if (i < 0) return [...out.filter(x => !/^([a-z]:|\.+)$/i.test(x)), m[1]].join('/');
  const root = out.some(x => x.toLowerCase() === 'plugins') ? out.at(-1) : out.at(-1)?.toLowerCase() === 'engine' ? 'Engine' : 'Game'; return '/' + [root, ...s.slice(i + 1, -1), m[1]].join('/');
}
const ueDisk = s => [...s.matchAll(/[^\r\n"',;|\t]+\.(?:uasset|umap)(?![\p{L}\p{N}_])/giu)].map(m => uePath(m[0])).filter(Boolean);
/* Riferimenti copiati dal Content Browser: certi se ripetono il nome (/Game/X/BP_A.BP_A), altrimenti possono essere anche cartelle. */
function ueRefs(s) {
  const sure = [], maybe = [];
  for (const [, , path, dot] of s.matchAll(/(^|[^\p{L}\p{N}_:.\\/-])((?:\/[\p{L}\p{N}_+-]+){2,})(?:\.([\p{L}\p{N}_+-]+))?/gu)) {
    const root = path.split('/')[1], name = path.split('/').at(-1); if (/^(Script|Temp|Memory)$/i.test(root)) continue;
    if (dot && (dot === name || dot === name + '_C')) sure.push(path); else if (!dot && /^(Game|Engine)$/i.test(root)) maybe.push(path);
  } return { sure, maybe };
}
function csvRows(s, sep) {
  const rows = [[]]; let v = '', q = false; const cell = () => { rows.at(-1).push(v.trim()); v = ''; };
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c !== '"') v += c; else if (s[i + 1] === '"') { v += c; i++; } else q = false; } else if (c === '"') q = true; else if (c === sep) cell(); else if (c === '\n') { cell(); rows.push([]); } else if (c !== '\r') v += c; }
  cell(); return rows.filter(r => r.some(Boolean));
}
const UE_NAME = /^(asset ?name|object ?name|asset|name|nome)$/i;
/* Testo esportato o copiato da Unreal: elenco .txt, tabella .csv/.tsv, DataTable .json, attori copiati. */
function parseUnreal(text, ext) {
  text = text.replace(/^\uFEFF/, '');
  if (ext === 'txt') return text.split(/\r?\n/).flatMap(l => { const d = ueDisk(l); if (d.length) return d; const r = ueRefs(l); return r.sure.length ? r.sure : r.maybe.length ? r.maybe : l.trim() ? [l.trim()] : []; });
  const r = ueRefs(text), sure = [...ueDisk(text), ...r.sure]; if (sure.length) return sure;
  if (ext === 'csv' || ext === 'tsv') {
    const head = text.split('\n', 1)[0], sep = ext === 'tsv' || head.includes('\t') ? '\t' : head.split(';').length > head.split(',').length ? ';' : ',', rows = csvRows(text, sep), i = rows.length ? rows[0].findIndex(c => UE_NAME.test(c)) : -1;
    return i >= 0 ? rows.slice(1).map(x => x[i]).filter(Boolean) : r.maybe.length ? r.maybe : rows.map(x => x[0]).filter(Boolean);
  }
  if (ext === 'json') {
    const out = [], walk = v => { if (Array.isArray(v)) v.forEach(x => typeof x === 'string' ? out.push(x) : walk(x)); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (typeof x === 'string') { if (UE_NAME.test(k)) out.push(x); } else walk(x); };
    const d = JSON.parse(text); walk(d?.format === 'dedalo' ? d.assets : d); return r.maybe.length ? r.maybe : out.map(s => s.trim()).filter(Boolean);
  }
  return r.maybe;
}
/* Nomi da mettere in libreria: il nome breve, o il percorso intero quando due asset in cartelle diverse si chiamano allo stesso modo. */
function ueAssets(paths) {
  const by = new Map(); for (const p of new Set(paths)) { const n = p.startsWith('/') || /^[^\s]+\/[^\s]+$/.test(p) ? p.split('/').at(-1) : p; by.set(n, [...by.get(n) || [], p]); }
  return [...by].flatMap(([n, ps]) => ps.length > 1 ? ps.map(p => ({ name: p, path: p, short: n })) : [{ name: n, path: ps[0], short: n }]).sort((a, b) => a.short.localeCompare(b.short, LANG, { numeric: true }) || a.path.localeCompare(b.path));
}
const uePrefix = a => /^([A-Z]{1,4})_./.exec(a.short)?.[1] || '';

/* Accetta un file esterno: controlla la struttura e completa i campi mancanti. */
function sanitizeProject(d) {
  if (!d || d.format !== 'dedalo' || !Array.isArray(d.levels) || !d.levels.length || !Array.isArray(d.els)) throw new Error(tr`Il file non è una mappa di Dedalo.`);
  const base = newProject(String(d.name || tr`Mappa importata`));
  const S = { ...base.settings, ...d.settings }, fin = (v, f) => Number.isFinite(+v) && v !== null && v !== '' ? +v : f;
  if (!THEMES[S.theme]) S.theme = 'dark';
  S.wall = clamp(fin(S.wall, .25), .05, 1); S.metres = clamp(fin(S.metres, 1), .01, 1000); S.ghost = clamp(fin(S.ghost, .35), 0, 1);
  const p = { ...base, id: String(d.id || base.id).replace(/[^\w-]/g, ''), settings: S };
  /* Posto della mappa nel suo progetto: vedi world.js. */
  for (const k of ['world', 'cls', 'set']) if (typeof d[k] === 'string') p[k] = d[k].replace(/[^\w-]/g, '');
  if (['room', 'level'].includes(d.role)) p.role = d.role; if (['grid', 'free'].includes(d.layout)) p.layout = d.layout; if (d.origin === 'gen') p.origin = 'gen'; if (Number.isFinite(d.seed)) p.seed = d.seed;
  p.levels = d.levels.map(l => { const n = { ...newLevel(tr`Livello`), ...l }; n.id = String(n.id); n.name = String(n.name); n.opacity = clamp(fin(n.opacity, 1), .1, 1); n.height = clamp(fin(n.height, 3), .5, 100); return n; });
  /* Le mappe create prima degli asset non hanno la libreria: parte vuota e i loro testi restano intatti. */
  addAssets(p, (Array.isArray(d.assets) ? d.assets : []).filter(a => a && typeof a.name === 'string'));
  for (const l of p.levels) delete l.assets;
  const ids = new Set(p.levels.map(l => l.id)), seen = new Set();
  const pt = q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]);
  p.els = d.els.filter(e => {
    if (!e || !TYPES[e.type] || !ids.has(String(e.level))) return false;
    if (e.color && !/^#[0-9a-f]{6}$/i.test(e.color)) e.color = null;
    if (e.type === 'corridor' && Array.isArray(e.pts) && e.pts.every(pt)) e.pts = e.pts.map(([x, y, r]) => Number.isFinite(r) && r > 0 ? [x, y, r] : [x, y]);
    if (isGround(e) && !Object.hasOwn(e.type === 'area' ? AREAS : PATHS, e.kind)) return false;
    if (e.type === 'block' && !Object.hasOwn(BLOCKS, e.kind)) return false;
    if (isBox(e)) return [e.x, e.y, e.w, e.h].every(Number.isFinite) && e.w > 0 && e.h > 0 && (SHAPES[e.shape] || (Array.isArray(e.pts) && e.pts.length > 2 && e.pts.every(pt)));
    if (e.type === 'corridor' || e.type === 'wall' || e.type === 'path') return Array.isArray(e.pts) && e.pts.length > 1 && e.pts.every(pt) && e.w > 0;
    if (e.type === 'stair') return STAIRS[e.kind] && e.w > 0 && [e.a, e.b].every(k => k && ids.has(k.level) && Number.isFinite(k.x) && Number.isFinite(k.y));
    if (e.type === 'door' && !DOORS[e.kind]) return false;
    if (e.type === 'marker' && !MARKERS[e.kind]) return false;
    return Number.isFinite(e.x) && Number.isFinite(e.y);
  }).map(e => {
    let id = String(e.id || uid()).replace(/[^\w-]/g, ''); if (!id || seen.has(id)) id = uid(); seen.add(id);
    const ann = { ...newAnn(), ...e.ann };
    for (const k of ['enemies', 'items', 'events', 'fields']) if (!Array.isArray(ann[k])) ann[k] = [];
    for (const o of [ann, ...ann.enemies]) if (o && 'asset' in o && (typeof o.asset !== 'string' || !o.asset)) delete o.asset;
    for (const [k, min] of [['sill', 0], ['tall', .1]]) if (k in e && !(Number.isFinite(e[k]) && e[k] >= min)) delete e[k];
    if ('pass' in e && typeof e.pass !== 'boolean') delete e.pass;
    if (!Number.isFinite(e.seq)) delete e.seq; delete e.assets;
    if (isSpawn(e)) e.spawn = cleanSpawn(e.spawn); else delete e.spawn; for (const k of ['cls', 'lay']) if (k in e) { if (typeof e[k] === 'string') e[k] = e[k].replace(/[^\w-]/g, ''); else delete e[k]; }
    return { rot: 0, color: null, ...e, id, name: String(e.name || typeName(e)), ann };
  });
  return p;
}

/* ---------- Geometria ---------- */
const rotate = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function nearestOnSeg(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
  const t = L ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L, 0, 1) : 0;
  const q = [a[0] + dx * t, a[1] + dy * t]; return { q, d: dist(p, q), t };
}
const lineDist = (p, pts, closed) => {
  let m = Infinity;
  for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) m = Math.min(m, nearestOnSeg(p, pts[i], pts[(i + 1) % pts.length]).d);
  return m;
};
function inPoly(p, poly) {
  let r = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) r = !r;
  }
  return r;
}
function boundsOf(pts) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const [x, y] of pts) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
  return { x: a, y: b, w: c - a, h: d - b };
}
function simplify(pts, eps) {
  if (pts.length < 3) return pts;
  let k = 0, m = 0;
  for (let i = 1; i < pts.length - 1; i++) { const d = nearestOnSeg(pts[i], pts[0], pts.at(-1)).d; if (d > m) { m = d; k = i; } }
  if (m <= eps) return [pts[0], pts.at(-1)];
  return [...simplify(pts.slice(0, k + 1), eps).slice(0, -1), ...simplify(pts.slice(k), eps)];
}
function smoothClosed(P) {
  const n = P.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n];
    for (let k = 0; k < 8; k++) {
      const t = k / 8, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
    }
  }
  return out;
}
/* Curva aperta che passa per tutti i punti. */
function smoothOpen(P) {
  const out = [];
  for (let i = 0; i < P.length - 1; i++) out.push(...smoothClosed([P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]).slice(8, 16));
  return [...out, P.at(-1)];
}

/* Valori derivati, svuotati a ogni modifica della mappa. */
const geo = {
  map: new Map(), rev: 0,
  clear() { this.map.clear(); this.rev++; },
  memo(k, f) { let v = this.map.get(k); if (v === undefined) this.map.set(k, v = f()); return v; }
};
const unitPts = el => el.pts && !SHAPES[el.shape] ? el.pts : SHAPES[el.shape].pts;
function toWorld(el, pts) {
  const cx = el.x + el.w / 2, cy = el.y + el.h / 2, a = (el.rot || 0) * Math.PI / 180;
  return pts.map(([u, v]) => { const [x, y] = rotate((u - .5) * el.w, (v - .5) * el.h, a); return [cx + x, cy + y]; });
}
const roomVerts = el => toWorld(el, unitPts(el));
const roomPoly = el => geo.memo('p' + el.id, () => { const v = roomVerts(el); return el.smooth ? smoothClosed(v) : v; });
const pathLine = el => geo.memo('q' + el.id, () => el.smooth && el.pts.length > 2 ? smoothOpen(el.pts) : el.pts);
/* ---------- Corridoi ----------
   Il terzo valore facoltativo di un vertice, [x, y, r], è il raggio con cui il corridoio lo curva. Gli estremi non si curvano. */
const isCorner = (pts, i) => i > 0 && i < pts.length - 1;
const cornerRadius = e => Math.max(1, e.w * 1.5);
/* Geometria di una svolta: raggio effettivo e massimo, punti di tangenza, distanza dal vertice alla curva (k per unità di raggio). null se il corridoio lì è dritto. */
function cornerAt(pts, i) {
  if (!isCorner(pts, i)) return null;
  const V = pts[i], arm = j => { const L = dist(pts[j], V); return { u: [(pts[j][0] - V[0]) / L, (pts[j][1] - V[1]) / L], L: isCorner(pts, j) && pts[j][2] > 0 ? L / 2 : L }; };
  if (dist(pts[i - 1], V) < 1e-6 || dist(pts[i + 1], V) < 1e-6) return null;
  const a = arm(i - 1), b = arm(i + 1), half = Math.acos(clamp(a.u[0] * b.u[0] + a.u[1] * b.u[1], -1, 1)) / 2; if (half < .02 || half > Math.PI / 2 - .01) return null;
  const max = Math.min(a.L, b.L) * Math.tan(half), r = Math.min(V[2] || 0, max), t = r / Math.tan(half), m = Math.hypot(a.u[0] + b.u[0], a.u[1] + b.u[1]);
  return { r, max, half, k: 1 / Math.sin(half) - 1, dir: [(a.u[0] + b.u[0]) / m, (a.u[1] + b.u[1]) / m], from: [V[0] + a.u[0] * t, V[1] + a.u[1] * t], to: [V[0] + b.u[0] * t, V[1] + b.u[1] * t] };
}
/* Mezzeria del corridoio, con le svolte curvate. */
const corridorLine = el => geo.memo('k' + el.id, () => {
  if (!el.pts.some(q => q[2] > 0)) return el.pts; const out = [], push = q => { if (!out.length || dist(q, out.at(-1)) > 1e-6) out.push(q); };
  el.pts.forEach((V, i) => {
    const c = V[2] > 0 && cornerAt(el.pts, i); if (!c || c.r < .01) return push([V[0], V[1]]);
    const d = c.r / Math.sin(c.half), o = [V[0] + c.dir[0] * d, V[1] + c.dir[1] * d], a = [c.from[0] - o[0], c.from[1] - o[1]], turn = Math.PI - 2 * c.half, side = Math.sign(a[0] * (c.to[1] - o[1]) - a[1] * (c.to[0] - o[0])), n = Math.max(3, Math.ceil(turn / .12));
    push(c.from); for (let j = 1; j < n; j++) { const [x, y] = rotate(...a, side * turn * j / n); push([o[0] + x, o[1] + y]); } push(c.to);
  });
  return out;
});
/* Tratti dritti del corridoio, senza le curve. */
const corridorRuns = el => el.pts.slice(1).map((b, i) => { const a = el.pts[i], c = a[2] > 0 && cornerAt(el.pts, i), d = b[2] > 0 && cornerAt(el.pts, i + 1); return [c ? c.to : a, d ? d.from : b]; });
/* Estremi di altri corridoi appoggiati su un vertice o su un estremo: [{o, i}] */
const branchesAt = (p, el, V) => levelEls(p, el.level).filter(o => o.type === 'corridor' && o !== el).flatMap(o => [0, o.pts.length - 1].filter(i => dist(o.pts[i], V) < 1e-3).map(i => ({ o, i })));
/* Linee che formano il corridoio: la mezzeria e, dove una svolta curva ha una diramazione, anche l'angolo vivo da cui questa parte. */
const corridorLines = (p, el) => geo.memo('j' + el.id, () => [corridorLine(el), ...el.pts.flatMap((V, i) => { const c = V[2] > 0 && cornerAt(el.pts, i); return c && c.r >= .01 && branchesAt(p, el, V).length ? [[c.from, V, c.to]] : []; })]);
const corridorDist = (p, el, q) => Math.min(...corridorLines(p, el).map(l => lineDist(q, l)));
/* Due corridoi che condividono un estremo formano un angolo continuo: [{a, b, pts, w}]. Dentro una stanza non serve. */
const corridorJoins = (p, lid) => geo.memo('J' + lid, () => {
  const out = [], E = levelEls(p, lid).filter(e => e.type === 'corridor').flatMap(e => { const l = corridorLine(e); return l.length < 2 ? [] : [{ e, q: l[0], r: l[1] }, { e, q: l.at(-1), r: l.at(-2) }]; });
  E.forEach((a, i) => { for (const b of E.slice(i + 1)) if (dist(a.q, b.q) < 1e-3 && !levelEls(p, lid).some(o => o.type === 'room' && touches(p, a.e, a.q, o))) out.push({ a: a.e, b: b.e, pts: [a.r, a.q, b.r], w: Math.min(a.e.w, b.e.w) }); });
  return out;
});
const lineLength = pts => pts.reduce((s, q, i) => i ? s + dist(q, pts[i - 1]) : 0, 0);
/* Punto interno più "largo": serve per piazzare il nome anche in stanze concave. */
const roomCenter = el => geo.memo('c' + el.id, () => {
  const P = roomPoly(el), b = boundsOf(P), mid = [b.x + b.w / 2, b.y + b.h / 2];
  let best = mid, bd = inPoly(mid, P) ? lineDist(mid, P, true) * 1.35 : -1;
  for (let i = 1; i < 14; i++) for (let j = 1; j < 14; j++) {
    const q = [b.x + b.w * i / 14, b.y + b.h * j / 14];
    if (inPoly(q, P)) { const d = lineDist(q, P, true); if (d > bd) { bd = d; best = q; } }
  }
  return best;
});
/* Converte i vertici di mondo in riquadro + punti normalizzati. */
function setRoomVerts(el, V) {
  const b = boundsOf(V); b.w = Math.max(b.w, .1); b.h = Math.max(b.h, .1);
  Object.assign(el, { x: b.x, y: b.y, w: b.w, h: b.h, rot: 0, shape: 'free', pts: V.map(([x, y]) => [(x - b.x) / b.w, (y - b.y) / b.h]) });
}
const onLevel = (el, lid) => el.type === 'stair' ? el.a.level === lid || el.b.level === lid : el.level === lid;
const levelEls = (p, lid) => geo.memo('l' + lid, () => p.els.filter(e => onLevel(e, lid) && !e.hidden));
const levelIndex = (p, lid) => p.levels.findIndex(l => l.id === lid);

function elPoints(el, lid) {
  if (isBox(el)) return roomPoly(el);
  if (el.pts) return (el.type === 'path' ? pathLine(el) : el.pts).flatMap(([x, y]) => [[x - el.w / 2, y - el.w / 2], [x + el.w / 2, y + el.w / 2]]);
  if (el.type === 'stair') {
    const r = el.w / 2, ends = STAIRS[el.kind].run || !lid ? [el.a, el.b] : [el.a.level === lid ? el.a : null, el.b.level === lid ? el.b : null].filter(Boolean);
    return ends.flatMap(e => [[e.x - r, e.y - r], [e.x + r, e.y + r]]);
  }
  const r = el.type === 'door' ? el.w / 2 : .5; return [[el.x - r, el.y - r], [el.x + r, el.y + r]];
}
function levelBounds(p, lids) {
  const pts = lids.flatMap(l => levelEls(p, l).flatMap(e => elPoints(e, l)));
  return pts.length ? boundsOf(pts) : null;
}
/* Quadrilatero di una scala lineare. */
function stairQuad(el) {
  const dx = el.b.x - el.a.x, dy = el.b.y - el.a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L * el.w / 2, ny = dx / L * el.w / 2;
  return [[el.a.x + nx, el.a.y + ny], [el.b.x + nx, el.b.y + ny], [el.b.x - nx, el.b.y - ny], [el.a.x - nx, el.a.y - ny]];
}
const stairEnds = (el, lid) => [el.a, el.b].filter(e => e.level === lid);

/* Muro più vicino, per agganciare le porte. */
function nearestWall(p, lid, pt) {
  let best = null;
  const seg = (a, b) => { const n = nearestOnSeg(pt, a, b); if (!best || n.d < best.d - 1e-6) best = { ...n, rot: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI }; };
  for (const e of levelEls(p, lid)) {
    if (e.type === 'room') { const P = roomPoly(e); P.forEach((a, i) => seg(a, P[(i + 1) % P.length])); }
    else if (e.type === 'wall') for (let i = 1; i < e.pts.length; i++) seg(e.pts[i - 1], e.pts[i]);
    else if (e.type === 'corridor') {
      for (const l of corridorLines(p, e)) for (let i = 1; i < l.length; i++) {
        const [a, b] = [l[i - 1], l[i]], L = dist(a, b) || 1, nx = -(b[1] - a[1]) / L * e.w / 2, ny = (b[0] - a[0]) / L * e.w / 2;
        seg([a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny]); seg([a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny]);
      }
      for (const [a, b] of lineEnds(corridorLine(e))) {
        const L = dist(a, b) || 1, nx = -(b[1] - a[1]) / L * e.w / 2, ny = (b[0] - a[0]) / L * e.w / 2; seg([a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny]);
      }
    }
  }
  return best;
}
/* Spessore da forare: i muri interni possono essere più spessi di quelli delle stanze. */
const doorDepth = (p, e) => geo.memo('d' + e.id, () => levelEls(p, e.level).reduce((m, w) => w.type === 'wall' && lineDist([e.x, e.y], w.pts) < w.w / 2 ? Math.max(m, w.w) : m, p.settings.wall));
/* Tratto d'altezza aperto, da 0 (pavimento) a 1 (cima del muro). Le porte lo aprono tutto. */
function openBand(p, e) {
  if (!isOpening(e)) return [0, 1]; const H = p.levels.find(l => l.id === e.level).height, { sill, tall } = openingSize(e); return [sill / H, Math.min(1, (sill + tall) / H)];
}
const openAt = (p, e, f) => { const [a, b] = openBand(p, e); return f >= a && a < 1 && (f < b || b >= 1); };
/* Contorno forato, centrato sull'origine: i buchi hanno i bordi spezzati. */
function openingShape(e, depth) {
  const x = e.w / 2, y = depth / 2; if (e.kind !== 'hole') return [[-x, -y], [x, -y], [x, y], [-x, y]];
  const j = Math.min(.22, e.w * .12); return [[-x, -y], [x - j, -y], [x, -y * .4], [x - j * .8, y * .15], [x - j * .1, y * .6], [x - j * .6, y], [-x + j * .9, y], [-x + j * .2, y * .45], [-x + j, 0], [-x + j * .3, -y * .5]];
}
const roomAt = (p, lid, pt) => levelEls(p, lid).findLast(e => e.type === 'room' && inPoly(pt, roomPoly(e)));
const spaceAt = (p, lid, pt) => roomAt(p, lid, pt) || levelEls(p, lid).findLast(e => e.type === 'corridor' && corridorDist(p, e, pt) <= e.w / 2);
const markersIn = (p, el) => levelEls(p, el.level).filter(m => m.type === 'marker' && spaceAt(p, el.level, [m.x, m.y]) === el);
/* Zone e tracciati che toccano una stanza o un corridoio. */
const groundIn = (p, el) => levelEls(p, el.level).filter(isGround).filter(g => {
  const inside = q => el.type === 'room' ? inPoly(q, roomPoly(el)) : corridorDist(p, el, q) <= el.w / 2;
  if (g.type === 'path') { const L = pathLine(g); return L.some((q, i) => { if (!i) return inside(q); const a = L[i - 1], n = Math.ceil(dist(a, q) / .5); for (let k = 1; k <= n; k++) if (inside([a[0] + (q[0] - a[0]) * k / n, a[1] + (q[1] - a[1]) * k / n])) return true; return false; }); }
  return inside(roomCenter(g)) || roomPoly(g).some(inside) || (el.type === 'room' ? inPoly(roomCenter(el), roomPoly(g)) : corridorLine(el).some(q => inPoly(q, roomPoly(g))));
});

/* Punti della stanza da mostrare in ciascuna lista. Quelli con lo stesso nome di una voce della lista sono la voce stessa, già collocata: non si ripetono. */
const LIST_KINDS = { enemies: ['enemy', 'boss'], items: ['item', 'key'], events: ['interact', 'trap', 'npc', 'checkpoint'] };
function placedIn(p, el, k) {
  const norm = s => String(s ?? '').trim().toLowerCase(), names = new Set(el.ann[k].map(r => norm(r.name)));
  return LIST_KINDS[k] ? markersIn(p, el).filter(m => LIST_KINDS[k].includes(m.kind) && !names.has(norm(m.name))) : [];
}

/* L'estremo del corridoio tocca una stanza o un altro corridoio? In caso contrario è un vicolo cieco. */
function touches(p, el, pt, other) {
  const t = p.settings.wall;
  if (other.type === 'room') { const P = roomPoly(other); return inPoly(pt, P) || lineDist(pt, P, true) <= t; }
  return other.type === 'corridor' && corridorDist(p, other, pt) <= other.w / 2 + t;
}
/* 0 = chiuso, anche quando parte dalla mezzeria di un altro corridoio, che ne apre da sé il muro; altrimenti quanto prolungare il corridoio perché entrambi i lati raggiungano lo spazio collegato, anche in diagonale. */
const lineEnds = l => [[l[0], l[1]], [l.at(-1), l.at(-2)]];
const corridorOpen = (p, el) => geo.memo('o' + el.id, () => lineEnds(corridorLine(el)).map(([q, r]) => {
  const T = levelEls(p, el.level).filter(o => o !== el && touches(p, el, q, o)), o = T.at(-1); if (!o || (T.every(o => o.type === 'corridor') && T.some(o => corridorDist(p, o, q) < 1e-3))) return 0;
  const t = p.settings.wall, L = dist(q, r) || 1, ux = (q[0] - r[0]) / L, uy = (q[1] - r[1]) / L, h = el.w / 2;
  const inside = d => [-h, h].every(s => { const c = [q[0] + ux * d - uy * s, q[1] + uy * d + ux * s]; return o.type === 'room' ? inPoly(c, roomPoly(o)) : corridorDist(p, o, c) <= o.w / 2; });
  for (let d = 0; d <= el.w * 2; d += .1) if (inside(d)) return d + t; return t;
}));

/* Spazi collegati a una stanza o a un corridoio: [{el, via}] */
function connections(p, el) {
  const out = new Map(), add = (o, via) => { if (o && o !== el && !out.has(o.id)) out.set(o.id, { el: o, via }); };
  const near = (s, pt) => s.type === 'room' ? inPoly(pt, roomPoly(s)) || lineDist(pt, roomPoly(s), true) < .3 : corridorDist(p, s, pt) < s.w / 2 + .3;
  const L = levelEls(p, el.level), spaces = L.filter(e => e.type === 'room' || e.type === 'corridor');
  for (const o of spaces) {
    if (o === el) continue;
    if (el.type === 'corridor' && [el.pts[0], el.pts.at(-1)].some(q => touches(p, el, q, o))) add(o, 'diretto');
    if (o.type === 'corridor' && [o.pts[0], o.pts.at(-1)].some(q => touches(p, o, q, el))) add(o, 'diretto');
  }
  for (const d of L) if (d.type === 'door' && passable(d) && near(el, [d.x, d.y])) for (const o of spaces) if (near(o, [d.x, d.y])) add(o, d.name);
  for (const s of L) if (s.type === 'stair') for (const [e, f] of [[s.a, s.b], [s.b, s.a]])
    if (e.level === el.level && spaceAt(p, e.level, [e.x, e.y]) === el) {
      const o = spaceAt(p, f.level, [f.x, f.y]); if (o) add(o, s.name); else out.set(s.id, { el: s, via: 'scala' });
    }
  return [...out.values()];
}
/* Numero d'ordine di creazione: i codici non cambiano quando si riordina la profondità. */
function ensureSeq(p) { let m = 0; for (const e of p.els) m = Math.max(m, e.seq || 0); for (const e of p.els) if (!e.seq) e.seq = ++m; }
/* Codice per mappa e annotazioni: livello.numero */
const codes = p => geo.memo('codes', () => {
  const m = {}, S = [...p.els].sort((a, b) => (a.seq || 1e9) - (b.seq || 1e9));
  p.levels.forEach((l, i) => { let n = 0; for (const t of ['room', 'corridor']) for (const e of S) if (e.level === l.id && e.type === t) m[e.id] = `${i + 1}.${String(++n).padStart(2, '0')}`; });
  return m;
});
function nextName(p, base) {
  let m = 0; const re = new RegExp('^' + base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' (\\d+)$');
  for (const e of p.els) { const k = re.exec(e.name); if (k) m = Math.max(m, +k[1]); }
  return `${base} ${m + 1}`;
}
const sizeLabel = (p, w, h) => { const k = p.settings.metres; return `${num(w * k)} × ${num(h * k)} m`; };

/* ---------- Mappa di esempio ---------- */
function demoProject() {
  const p = newProject(tr`Cripta di San Vito`), [g] = p.levels; g.name = tr`Cappella`;
  const c1 = newLevel(tr`Cripta`), c2 = newLevel(tr`Caverne`); p.levels = [c2, c1, g];
  const add = (type, level, name, o, ann) => { const e = { id: uid(), type, level: level.id, name, color: null, rot: 0, ...o, ann: { ...newAnn(), ...ann } }; p.els.push(e); return e; };
  const row = (name, qty, note = '') => ({ name, qty, note });
  add('room', g, tr`Navata`, { shape: 'rect', x: -5, y: -8, w: 10, h: 14, color: '#55565e' }, { setting: tr`Santuario`, desc: tr`Panche rovesciate e vetrate infrante. La luce della luna indica l’altare.`, enemies: [row(tr`Accolito`, 3, tr`pattugliano in cerchio`)], items: [row(tr`Candela benedetta`, 2)], tags: tr`introduzione, stealth` });
  add('room', g, tr`Abside`, { shape: 'semi', x: -4, y: -13, w: 8, h: 5, color: '#5b5089' }, { setting: tr`Santuario`, desc: tr`Dietro l’altare si apre la scala per la cripta.` });
  add('room', g, tr`Sagrestia`, { shape: 'square', x: 9, y: -6, w: 6, h: 6, color: '#6b5f55' }, { setting: tr`Magazzino`, items: [row(tr`Chiave della cripta`, 1, tr`nel cassetto della scrivania`)] });
  add('room', g, tr`Campanile`, { shape: 'oct', x: -14, y: -5, w: 6, h: 6 }, { setting: tr`Rovine`, desc: tr`Punto panoramico, scorciatoia sbloccabile.` });
  add('corridor', g, tr`Passaggio est`, { pts: [[5, -3], [9, -3]], w: 2 });
  add('corridor', g, tr`Passaggio ovest`, { pts: [[-8, -2], [-5, -2]], w: 2 });
  add('door', g, tr`Portone`, { kind: 'double', x: 0, y: 6, w: 2.5 }); add('door', g, tr`Varco absidale`, { kind: 'open', x: 0, y: -8, w: 3 });
  add('marker', g, tr`Ingresso`, { kind: 'start', x: 0, y: 4 }); add('marker', g, tr`Altare`, { kind: 'checkpoint', x: -2.5, y: -10 });
  add('marker', g, tr`Accolito`, { kind: 'enemy', x: -3, y: -5 }); add('marker', g, tr`Accolito capo`, { kind: 'enemy', x: 3, y: 1 });
  add('marker', g, tr`Chiave della cripta`, { kind: 'key', x: 13, y: -1.5 }); add('marker', g, tr`Campana`, { kind: 'interact', x: -11, y: -4 });
  add('room', c1, tr`Ossario`, { shape: 'circle', x: -4, y: -14, w: 8, h: 8, color: '#6b5f55' }, { setting: tr`Cripta`, desc: tr`Teschi impilati fino al soffitto.`, enemies: [row(tr`Scheletro`, 4, tr`si rialzano dopo 20 secondi`)] });
  add('room', c1, tr`Sala dei sarcofagi`, { shape: 'cross', x: -6, y: -2, w: 12, h: 10, color: '#456087' }, { setting: tr`Cripta`, desc: tr`Quattro sarcofagi, uno è vuoto e nasconde una leva.`, enemies: [row(tr`Cavaliere caduto`, 1, tr`miniboss`)], events: [row(tr`Leva del sarcofago`, 1, tr`apre il passaggio segreto`)], tags: tr`puzzle, combattimento` });
  add('room', c1, tr`Cappella murata`, { shape: 'hex', x: 10, y: 0, w: 7, h: 6, color: '#7a4c74' }, { setting: tr`Santuario`, items: [row(tr`Reliquiario`, 1, tr`raro`)] });
  add('corridor', c1, tr`Galleria`, { pts: [[0, -6], [0, -2]], w: 2 }); add('corridor', c1, tr`Cunicolo`, { pts: [[6, 3], [10, 3]], w: 1.5 });
  add('door', c1, tr`Passaggio segreto`, { kind: 'secret', x: 6, y: 3, w: 1.5, rot: 90 });
  add('marker', c1, tr`Cavaliere caduto`, { kind: 'boss', x: 0, y: 5.5 }); add('marker', c1, tr`Leva`, { kind: 'interact', x: -4.5, y: 3 });
  add('marker', c1, tr`Reliquiario`, { kind: 'item', x: 14.5, y: 1.5 }); add('marker', c1, tr`Lame a scatto`, { kind: 'trap', x: 0, y: -4 });
  const cave = add('room', c2, tr`Lago sotterraneo`, { shape: 'free', smooth: true, x: 0, y: 0, w: 1, h: 1, pts: [], color: '#3f6a6a' }, { setting: tr`Caverna`, desc: tr`Acqua bassa, rallenta il movimento. Eco costante.`, enemies: [row(tr`Larva cieca`, 6)] });
  setRoomVerts(cave, [[-10, -6], [-3, -9], [4, -7], [8, -2], [5, 4], [-1, 5], [-4, 9], [-11, 7], [-13, 0]]);
  const den = add('room', c2, tr`Tana`, { shape: 'free', smooth: true, x: 0, y: 0, w: 1, h: 1, pts: [], color: '#7a4a45' }, { setting: tr`Caverna`, enemies: [row(tr`Madre delle larve`, 1, tr`boss finale`)] });
  setRoomVerts(den, [[14, -4], [19, -6], [23, -2], [21, 4], [15, 4]]);
  add('corridor', c2, tr`Fenditura`, { pts: [[7, -1], [14, -1]], w: 1.5 });
  add('marker', c2, tr`Madre delle larve`, { kind: 'boss', x: 20.5, y: 1.5 }); add('marker', c2, tr`Riva`, { kind: 'checkpoint', x: -10, y: 4 }); add('marker', c2, tr`Sbocco`, { kind: 'exit', x: 20.5, y: -3.5 }); add('marker', c2, tr`Relitto`, { kind: 'poi', x: -6, y: -4 });
  const pool = add('area', c2, tr`Acqua bassa`, { kind: 'water', shape: 'free', smooth: true, pts: [] }, { desc: tr`Profonda 40 cm, rallenta il movimento.` });
  setRoomVerts(pool, [[-8, -3], [-3, -5], [3, -3], [3.5, .5], [0, 2], [-4, 3.5], [-8.5, 2.5]]);
  add('path', g, tr`Strada del sagrato`, { kind: 'road', smooth: true, w: 2, pts: [[0, 6], [0, 9], [-4, 11], [-11, 11]] });
  add('path', c2, tr`Sentiero della riva`, { kind: 'trail', smooth: true, w: .7, pts: [[13.5, -1], [7, -1], [5.5, 1.5], [1.5, 3.4], [-2.2, 4.4], [-5, 6.5], [-9, 5.5]] });
  add('stair', g, tr`Scala dell’abside`, { kind: 'stairs', w: 2, a: { level: g.id, x: 1.5, y: -8.8 }, b: { level: c1.id, x: 1.5, y: -12 } });
  add('stair', c1, tr`Pozzo`, { kind: 'spiral', w: 2, a: { level: c1.id, x: -2.5, y: -8.5 }, b: { level: c2.id, x: -2.5, y: -6 } });
  return p;
}
