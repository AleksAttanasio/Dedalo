'use strict';
/* Esportazione: immagini PNG, annotazioni Markdown, dati riapribili, tutto in uno ZIP senza compressione. */

const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || tr('senza-nome');
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n; });
const crc32 = b => { let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ c >>> 8; return (c ^ -1) >>> 0; };
/* files: [{name, data: string|Uint8Array}] */
function makeZip(files, date = new Date()) {
  const E = new TextEncoder(), parts = [], dir = []; let off = 0;
  const tm = date.getHours() << 11 | date.getMinutes() << 5 | date.getSeconds() >> 1, dt = date.getFullYear() - 1980 << 9 | date.getMonth() + 1 << 5 | date.getDate();
  const rec = (sig, f, central) => {
    const v = new DataView(new ArrayBuffer(central ? 46 : 30)); let i = 0; const u4 = n => { v.setUint32(i, n, true); i += 4; }, u2 = n => { v.setUint16(i, n, true); i += 2; };
    u4(sig); if (central) u2(20); u2(20); u2(0x800); u2(0); u2(tm); u2(dt); u4(f.crc); u4(f.b.length); u4(f.b.length); u2(f.n.length); u2(0);
    if (central) { u2(0); u2(0); u2(0); u4(0); u4(f.off); } return new Uint8Array(v.buffer);
  };
  for (const { name, data } of files) {
    const b = typeof data === 'string' ? E.encode(data) : data, f = { n: E.encode(name), b, crc: crc32(b), off };
    const h = rec(0x04034b50, f); parts.push(h, f.n, b); off += h.length + f.n.length + b.length; dir.push(rec(0x02014b50, f, true), f.n);
  }
  const size = dir.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...dir, new Uint8Array(e.buffer)], { type: 'application/zip' });
}

/* ---------- Immagini ---------- */
function exportCanvas(p, lid, o) {
  const T = THEMES[o.theme], cell = 40, iso = lid === 'iso', lids = iso ? o.levels : [lid], b = levelBounds(p, lids) || { x: -5, y: -5, w: 10, h: 10 };
  let W, H, cam; const head = o.legend ? 74 : 0;
  if (iso) { W = 1600; H = Math.min(2400, 760 + lids.length * 260); cam = { yaw: -45, pitch: 32, spread: 14, walls: 1.1, ...o.isoCam }; }
  else { W = Math.max(560, (b.w + 3) * cell); H = Math.max(300, (b.h + 3) * cell); const k = Math.min(1, 5200 / Math.max(W, H)); W = Math.ceil(W * k); H = Math.ceil(H * k); cam = { x: b.x + b.w / 2, y: b.y + b.h / 2, zoom: cell * k, yaw: 0, pitch: 90, h: 0 }; }
  /* La sola vista esplosa ignora i livelli non inclusi anche per le quote. */
  const q = iso ? { ...p, levels: p.levels.filter(l => lids.includes(l.id)) } : p;
  const codeMap = codes(p), numOf = Object.fromEntries(p.levels.map((l, i) => [l.id, i + 1]));
  if (iso) { geo.clear(); cam = fitCamera(q, lids, W, H, cam, 70); }
  const kinds = o.markers ? Object.keys(MARKERS).filter(k => p.els.some(e => e.type === 'marker' && e.kind === k && lids.includes(e.level) && !e.hidden)) : [];
  /* Nella legenda: tipi di punto, poi zone e tracciati presenti. */
  const ground = ['area', 'path'].flatMap(type => Object.keys(type === 'area' ? AREAS : PATHS).filter(kind => p.els.some(e => e.type === type && e.kind === kind && lids.includes(e.level) && !e.hidden)).map(kind => ({ type, kind })));
  const keysOf = [...kinds.map(kind => ({ type: 'marker', kind })), ...ground], keyName = k => k.type === 'marker' ? MARKERS[k.kind].label : groundKind(k).label;
  const m = document.createElement('canvas').getContext('2d'); m.font = `500 13px ${FONT}`; const rows = [[]]; let x = 32;
  if (o.legend) for (const k of keysOf) { const w = m.measureText(keyName(k)).width + 52; if (x + w > W - 20 && rows.at(-1).length) { rows.push([]); x = 32; } rows.at(-1).push([k, x]); x += w; }
  const foot = o.legend ? 28 + (keysOf.length ? rows.length * 30 : 0) + 26 : 0, S = Math.min(o.scale, 12000 / Math.max(W, H + head + foot), Math.sqrt(9e7 / (W * (H + head + foot))));
  const cv = document.createElement('canvas'); cv.width = Math.round(W * S); cv.height = Math.round((H + head + foot) * S); const c = cv.getContext('2d');
  const map = document.createElement('canvas'); map.width = Math.round(W * S); map.height = Math.round(H * S);
  renderView(map.getContext('2d'), q, makeView(W, H, S, cam), { ...o, codeMap, num: numOf, levels: lids, active: lid, export: true, labelScale: iso ? 1.5 : 1 }); if (iso) geo.clear();
  if (!o.transparent) { c.fillStyle = T.bg; c.fillRect(0, 0, cv.width, cv.height); }
  c.drawImage(map, 0, Math.round(head * S)); c.setTransform(S, 0, 0, S, 0, 0);
  if (o.legend) {
    const l = p.levels.find(l => l.id === lid), i = levelIndex(p, lid); c.textBaseline = 'alphabetic';
    c.fillStyle = T.ink; c.font = `700 22px ${FONT}`; c.fillText(iso ? tr`Vista esplosa` : `${i + 1}  ${l.name}`, 32, 42, W - 64); c.fillStyle = T.dim; c.font = `500 13px ${FONT}`; c.fillText(p.name, 32, 62, W - 64);
    c.textBaseline = 'middle'; let y = head + H + 16;
    if (keysOf.length) for (const r of rows) { for (const [k, x] of r) { k.type === 'marker' ? drawMarker(c, k, x + 9, y, 10, T) : groundKey(c, k, x, y, T, S); c.font = `500 13px ${FONT}`; c.textAlign = 'left'; c.fillStyle = T.ink; c.fillText(keyName(k), x + 26, y + .5); } y += 30; }
    if (!iso) { const w = 5 * cam.zoom; c.strokeStyle = T.ink; c.lineWidth = 1.5; trace(c, [[32, y - 3], [32, y + 4], [32 + w, y + 4], [32 + w, y - 3]]); c.stroke(); c.fillStyle = T.dim; c.font = `500 12px ${FONT}`; c.fillText(`${num(5 * p.settings.metres)} m`, 42 + w, y + 2); }
  }
  return cv;
}
/* Campione di una zona o di un tracciato, disegnato come sulla mappa in un riquadro di 20 pixel. */
function groundKey(c, k, x, y, T, S) {
  const u = 13, e = k.type === 'area' ? { ...k, id: 'key-' + k.kind, shape: 'rect', x: 0, y: 0, w: 20 / u, h: 18 / u } : { ...k, id: 'key-' + k.kind, w: Math.min(1, PATHS[k.kind].w), pts: [[0, 9 / u], [20 / u, 9 / u]] };
  c.save(); c.setTransform(S * u, 0, 0, S * u, S * (x - 1), S * (y - 9)); c.beginPath(); c.rect(0, 0, 20 / u, 18 / u); c.clip(); paintGround(c, null, null, T, [e]); c.restore();
}
const toBytes = cv => new Promise((ok, no) => cv.toBlob(async b => b ? ok(new Uint8Array(await b.arrayBuffer())) : no(new Error(tr`Immagine troppo grande: riduci la risoluzione.`)), 'image/png'));

/* ---------- Testi ---------- */
const assetMd = a => '`' + a.name.replace(/`/g, "'") + '`';
const expandAssets = (p, s) => p.assets.length ? replaceTags(s, t => { const a = findAsset(p, t); return a ? assetMd(a) : null; }) : s;
/* File riapribile: ogni oggetto riporta anche i nomi completi degli asset che cita (ricalcolati all'apertura). */
function projectJson(p) {
  const full = o => { const a = assetsIn(p, o); return a.length ? { ...o, assets: a.map(x => x.name) } : o; };
  return JSON.stringify({ ...p, levels: p.levels.map(full), els: p.els.map(full) }, null, 2);
}
function assetTable(p, lids) {
  if (!p.assets.length) return ''; const C = codes(p), use = new Map(p.assets.map(a => [a, []])), cell = s => s.replace(/\|/g, '\\|');
  for (const l of p.levels) if (lids.includes(l.id)) for (const a of assetsIn(p, l)) use.get(a).push(tr`Livello ${l.name}`);
  for (const e of p.els) if (lids.some(l => onLevel(e, l))) for (const a of assetsIn(p, e)) use.get(a).push((C[e.id] ? C[e.id] + ' ' : '') + e.name);
  return tr`## Asset\n\n| Nome completo | Tag | Usato in |\n| --- | --- | --- |\n${p.assets.map(a => `| ${cell(assetMd(a))} | @${a.tag} | ${cell(expandAssets(p, use.get(a).join(', '))) || '—'} |`).join('\n')}\n\n`;
}
/* Il @tag diventa il nome completo con expandAssets, come nei testi. */
const assetNote = o => o.asset ? ` (${o.asset})` : '';
const listMd = (t, a) => { const r = a.filter(x => x.name?.trim()); return r.length ? `**${t}**\n\n${r.map(x => `- ${x.qty > 1 ? x.qty + '× ' : ''}${x.name}${assetNote(x)}${x.note ? ` — ${x.note}` : ''}`).join('\n')}\n\n` : ''; };
/* Un punto su una riga: nota, campi liberi e tag. */
/* Peso di ogni voce in percentuale sul totale. */
const poolMd = l => { const L = l.filter(r => r.name?.trim()), t = L.reduce((s, r) => s + r.weight, 0); return L.map(r => `${r.name}${assetNote(r)} ${num(t ? r.weight / t * 100 : 100 / L.length)}%`).join(', '); };
const spawnMd = s => [tr`probabilità ${num(s.chance)}%`, s.min === s.max ? tr`quantità ${s.min}` : tr`quantità da ${s.min} a ${s.max}`, poolMd(s.list) && tr`possibili: ${poolMd(s.list)}`].filter(Boolean).join('; ');
/* Progetto a cui appartiene la mappa in esportazione: serve ai nomi delle classi. */
let mdWorld = null;
const classPath = (w, kind, id) => lineage(w[kind], id).map(c => c.name).join(' → ');
const markerMd = m => { const a = m.ann, x = [isSpawn(m) && m.spawn && spawnMd(m.spawn), a.desc?.trim().replace(/\n+/g, ' '), ...a.fields.filter(f => f.name?.trim()).map(f => `${f.name}: ${f.note || '—'}`), a.tags && tr`tag: ${a.tags}`].filter(Boolean); return `- ${MARKERS[m.kind].label}: ${m.name}${assetNote(a)}${x.length ? ` — ${x.join('; ')}` : ''}`; };
const groundMd = (p, e) => { const b = e.type === 'area' && (e.rot ? e : boundsOf(roomPoly(e))), k = p.settings.metres, d = e.ann.desc?.trim().replace(/\n+/g, ' '); return `- ${typeName(e)}: ${e.name} (${b ? sizeLabel(p, b.w, b.h) : tr`lunghezza ${num(lineLength(pathLine(e)) * k)} m, larghezza ${num(e.w * k)} m`})${d ? ` — ${d}` : ''}`; };
/* Caselle occupate dai blocchi di una stanza, per tipo. */
function blocksIn(p, el) {
  if (el.type !== 'room') return ''; const n = {}, P = roomPoly(el); for (const b of levelEls(p, el.level)) if (b.type === 'block' && inPoly([b.x + b.w / 2, b.y + b.h / 2], P)) n[b.kind] = (n[b.kind] || 0) + Math.max(1, Math.round(b.w * b.h)); return Object.entries(n).map(([k, v]) => `${BLOCKS[k].label} × ${v}`).join(', ');
}
function elementMd(p, e, h = '###') {
  const a = e.ann, k = p.settings.metres, C = codes(p), code = C[e.id]; let s = `${h} ${code ? code + ' — ' : ''}${e.name}\n\n`;
  const facts = [[tr`Tipo`, e.type === 'room' ? tr`Stanza ${low(SHAPES[e.shape]?.label || tr`disegnata a mano`)}` : e.type === 'stair' ? STAIRS[e.kind].label : TYPES[e.type]]];
  if (e.type === 'room') { const b = e.rot ? e : boundsOf(roomPoly(e)); facts.push([tr`Dimensioni`, sizeLabel(p, b.w, b.h)]); }
  if (e.type === 'corridor') { facts.push([tr`Dimensioni`, tr`lunghezza ${num(lineLength(corridorLine(e)) * k)} m, larghezza ${num(e.w * k)} m`]); }
  if (e.type === 'stair') { const n = q => { const l = p.levels.find(l => l.id === q.level), r = spaceAt(p, q.level, [q.x, q.y]); return l.name + (r ? ` (${C[r.id]} ${r.name})` : ''); }; facts.push([tr`Inizio`, n(e.a)], [tr`Fine`, n(e.b)]); }
  if (a.setting) facts.push([tr`Ambientazione`, a.setting]); if (e.cls && mdWorld && classIn(mdWorld.rooms, e.cls)) facts.push([tr`Classe`, classPath(mdWorld, 'rooms', e.cls)]);
  if (a.tags) facts.push([tr`Tag`, a.tags]);
  for (const f of a.fields) if (f.name?.trim()) facts.push([f.name, f.note || '—']);
  if (e.type === 'room' || e.type === 'corridor') { const c = connections(p, e); if (c.length) facts.push([tr`Collegamenti`, c.map(x => (C[x.el.id] ? C[x.el.id] + ' ' : '') + x.el.name + (['diretto', 'scala'].includes(x.via) ? '' : tr` (tramite ${x.via})`)).join(', ')]); const g = groundIn(p, e); if (g.length) facts.push([tr`Terreno`, g.map(x => x.name).join(', ')]); const b = blocksIn(p, e); if (b) facts.push([tr`Blocchi`, b]); }
  s += facts.map(([n, v]) => `- **${n}:** ${v}`).join('\n') + '\n\n';
  if (a.desc) s += a.desc.trim() + '\n\n';
  s += listMd(tr`Nemici`, a.enemies) + listMd(tr`Oggetti`, a.items) + listMd(tr`Eventi e interazioni`, a.events);
  if (e.type === 'room' || e.type === 'corridor') { const m = markersIn(p, e); if (m.length) s += tr`**Punti sulla mappa**\n\n${m.map(markerMd).join('\n')}\n\n`; }
  const used = assetsIn(p, e, ...(e.type === 'room' || e.type === 'corridor' ? markersIn(p, e) : [])); s = expandAssets(p, s);
  if (used.length) s += tr`**Asset**\n\n${used.map(x => `- ${assetMd(x)}`).join('\n')}\n\n`;
  return s;
}
function buildMarkdown(p, lids, img) {
  const L = p.levels.filter(l => lids.includes(l.id)), n = t => p.els.filter(e => e.type === t && lids.includes(e.type === 'stair' ? e.a.level : e.level)).length;
  const X = s => expandAssets(p, s); let s = tr`# ${p.name}\n\n${L.length} ${L.length === 1 ? tr`livello` : tr`livelli`}, ${n('room')} stanze, ${n('corridor')} corridoi, ${n('stair')} scale, ${n('marker')} punti.\n\n`;
  if (img.iso) s += tr`![Vista esplosa](${img.iso})\n\n`;
  if (p.role) s += [`- **${tr`Classe`}:** ${mdWorld && p.cls && classPath(mdWorld, p.role === 'room' ? 'rooms' : 'levels', p.cls) || '—'}`, `- **${tr`Origine`}:** ${p.origin === 'gen' ? tr`generata, seme ${p.seed}` : tr`disegnata a mano`}`].join('\n') + '\n\n';
  for (const l of L) {
    s += X(tr`## Livello ${levelIndex(p, l.id) + 1} — ${l.name}\n\n`); if (l.desc) s += X(l.desc.trim()) + '\n\n'; if (img[l.id]) s += `![${l.name}](${img[l.id]})\n\n`;
    const C = codes(p), E = p.els.filter(e => e.level === l.id).sort((a, b) => (C[a.id] || '').localeCompare(C[b.id] || '', LANG, { numeric: true })), sp = [...E.filter(e => e.type === 'room'), ...E.filter(e => e.type === 'corridor')];
    if (!sp.length) s += tr`_Nessuna stanza su questo livello._\n\n`;
    for (const e of sp) s += elementMd(p, e);
    const st = p.els.filter(e => e.type === 'stair' && onLevel(e, l.id)); if (st.length) { s += tr`### Scale e passaggi verticali\n\n`; for (const e of st) s += elementMd(p, e, '####'); }
    const rest = E.filter(e => e.type === 'marker' && !spaceAt(p, l.id, [e.x, e.y])); if (rest.length) s += X(tr`### Punti fuori dalle stanze\n\n${rest.map(markerMd).join('\n')}\n\n`);
    const other = E.filter(e => ['door', 'wall'].includes(e.type) && e.ann.desc); if (other.length) s += X(tr`### Porte, aperture e muri annotati\n\n${other.map(x => `- ${x.name}: ${x.ann.desc.replace(/\n+/g, ' ')}`).join('\n')}\n\n`);
    const gr = E.filter(isGround); if (gr.length) s += X(tr`### Terreno e tracciati\n\n${gr.map(e => groundMd(p, e)).join('\n')}\n\n`);
  }
  s += assetTable(p, lids); return s.trimEnd() + '\n';
}
/* Una mappa di un progetto porta con sé anche il documento del progetto: classi, grafo e set. */
async function buildPackage(p, o, w, maps, progress) {
  const root = slug(p.name) + '/', files = await mapFiles(p, o, root, w, progress); if (w && (w.mode === 'proc' || maps.length > 1)) files.push({ name: root + tw`progetto.md`, data: worldMd(w, maps) }); return makeZip(files);
}
async function mapFiles(p, o, root, w = null, progress = () => {}) {
  geo.clear(); mdWorld = w; const files = [], img = {}; let i = 0; const L = p.levels.filter(l => o.levels.includes(l.id)), tot = L.length + (o.iso ? 1 : 0);
  for (const l of L) { progress(++i, tot); const n = tr`mappa/${String(levelIndex(p, l.id) + 1).padStart(2, '0')}-${slug(l.name)}.png`; files.push({ name: root + n, data: await toBytes(exportCanvas(p, l.id, o)) }); img[l.id] = n; }
  if (o.iso) { progress(++i, tot); files.push({ name: root + tr`mappa/vista-esplosa.png`, data: await toBytes(exportCanvas(p, 'iso', o)) }); img.iso = tr`mappa/vista-esplosa.png`; }
  files.push({ name: root + tr`annotazioni.md`, data: buildMarkdown(p, o.levels, img) }); const C = codes(p);
  for (const e of p.els) if ((e.type === 'room' || e.type === 'corridor') && o.levels.includes(e.level)) files.push({ name: tr`${root}stanze/${C[e.id]}-${slug(e.name)}.md`, data: elementMd(p, e, '#').trimEnd() + '\n' });
  files.push({ name: root + slug(p.name) + '.dedalo.json', data: projectJson(p) }); geo.clear();
  return files;
}
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 600000); }

/* ---------- Progetto ---------- */
const worldJson = (w, maps) => JSON.stringify({ ...w, maps: maps.map(p => JSON.parse(projectJson(p))) }, null, 2);
const mdCell = s => String(s).replace(/\|/g, '\\|').replace(/\n+/g, ' '), mdTable = (head, rows) => `| ${head.join(' | ')} |\n|${' --- |'.repeat(head.length)}\n${rows.map(r => `| ${r.map(mdCell).join(' | ')} |`).join('\n')}\n\n`;
/* Valore di un parametro di classe, in parole. */
function paramText(w, kind, k, v) {
  const [type, , opts] = paramsOf(kind)[k], nm = id => classIn(w.rooms, id)?.name || '?';
  if (type === 'enum') return opts[v]; if (type === 'multi') return v.map(x => opts === FOOTPRINTS ? x : opts[x].label).join(', '); if (type === 'color') return v || '—'; if (type === 'ids') return v.length ? v.map(nm).join(', ') : tw`tutte`;
  if (type === 'pool') return poolMd(v) || '—'; if (type === 'loot') return v.filter(x => x.name).map(x => `${x.name}${x.asset ? ` (${x.asset})` : ''}: ${num(x.chance)}%, ${x.min}–${x.max}`).join('; ') || '—'; if (type === 'rules') return v.length ? v.map(r => nm(r.cls)).join(', ') : '—'; return num(v);
}
function classMd(w, kind, id) {
  const L = lineage(w[kind], id), c = L.at(-1), R = resolved(w, kind, id); let s = `### ${L.map(x => x.name).join(' → ')}\n\n${c.desc ? c.desc.trim() + '\n\n' : ''}`;
  const from = k => { const o = originOf(w, kind, id, k); return o === c ? tw`propria` : o ? tw`ereditata da ${o.name}` : tw`predefinita`; }; s += mdTable([tw`Parametro`, tw`Valore`, tw`Origine`], Object.keys(paramsOf(kind)).map(k => [PARAM_LABELS[k], paramText(w, kind, k, R[k]), from(k)]));
  if (kind === 'levels' && R.rules.length) s += `**${tw`Regole delle stanze`}**\n\n` + mdTable([tw`Classe`, tw`Presenza`, tw`Peso`, tw`Minimo`, tw`Massimo`, PARAM_LABELS.place, PARAM_LABELS.near, PARAM_LABELS.doorMax, tw`Nemici ×`, tw`Sottoclassi`], R.rules.map(r => { const q = resolved(w, 'rooms', r.cls); return [q.name, num(r.chance) + '%', num(r.weight), r.min, r.max ?? '∞', PLACES[r.place ?? q.place], paramText(w, 'rooms', 'near', r.near ?? q.near), r.doorMax ?? q.doorMax, num(r.eMul), r.sub ? tw`sì` : tw`no`]; }));
  return s;
}
const nodeName = (w, maps, n) => n.map ? maps.find(p => p.id === n.map)?.name || '?' : classIn(w.levels, n.cls)?.name || '?';
function graphMd(w, G, maps) {
  const by = new Map(G.nodes.map(n => [n.id, n])), start = new Set(startNodes(G)), nm = id => nodeName(w, maps, by.get(id)), pin = (id, m) => { const e = m && maps.find(p => p.id === by.get(id).map)?.els.find(e => e.id === m); return e ? ` (${e.name})` : ''; };
  let s = mdTable([tw`Nodo`, tw`Tipo`, tw`Partenza`, tw`Quantità`], G.nodes.map(n => [nodeName(w, maps, n), n.map ? (maps.find(p => p.id === n.map)?.origin === 'gen' ? tw`livello generato` : tw`mappa unica`) : tw`classe di livello`, start.has(n) ? tw`sì` : '', n.map ? 1 : n.min === n.max ? n.min : `${n.min}–${n.max}`]));
  if (G.links.length) s += mdTable([tw`Da`, tw`A`, tw`Direzione`, tw`Nome`, tw`Probabilità`], G.links.map(l => [nm(l.a) + pin(l.a, l.from), nm(l.b) + pin(l.b, l.to), l.kind === 'one' ? tw`solo andata` : tw`andata e ritorno`, l.name || '—', num(l.chance) + '%'])); return s;
}
/* Documento del progetto: collegamenti, classi con tutti i parametri, galleria e set generati. img: { graph, sets: { id } } */
function worldMd(w, maps, img = {}) {
  const name = w.name || maps[0]?.name || tw`Progetto`; let s = `# ${name}\n\n${w.mode === 'proc' ? tw`Progetto procedurale` : tw`Progetto open world`}, ${tw`mappe: ${maps.length}`}.\n\n${w.desc ? w.desc.trim() + '\n\n' : ''}`;
  if (w.graph.nodes.length) s += `## ${tw`Mappa dei collegamenti`}\n\n${img.graph ? `![${tw`Mappa dei collegamenti`}](${img.graph})\n\n` : ''}${graphMd(w, w.graph, maps)}`;
  if (w.mode === 'proc') {
    if (w.levels.length) s += `## ${tw`Classi di livello`}\n\n${classTree(w.levels).map(({ c }) => classMd(w, 'levels', c.id)).join('')}`; if (w.rooms.length) s += `## ${tw`Classi di stanza`}\n\n${classTree(w.rooms).map(({ c }) => classMd(w, 'rooms', c.id)).join('')}`;
    const R = maps.filter(p => p.role === 'room'); if (R.length) s += `## ${tw`Stanze della galleria`}\n\n` + mdTable([tw`Stanza`, tw`Classe`, tw`Origine`, tw`Punti di spawn`], R.map(p => [p.name, classPath(w, 'rooms', p.cls) || '—', p.origin === 'gen' ? tw`generata` : tw`disegnata`, p.els.filter(isSpawn).map(e => `${e.name}: ${spawnMd(e.spawn)}`).map(t => expandAssets(p, t)).join(' · ') || '—']));
    for (const g of w.sets) s += `## ${g.name}\n\n${tw`Seme ${g.seed}`}\n\n${img.sets?.[g.id] ? `![${g.name}](${img.sets[g.id]})\n\n` : ''}${graphMd(w, g, maps)}`;
  }
  return s.trimEnd() + '\n';
}
/* Il grafo come immagine: un riquadro per nodo, frecce dove si va solo in un verso. */
function graphCanvas(w, G, maps, T) {
  const W = 200, H = 64, pad = 60, S = 2, b = boundsOf(G.nodes.flatMap(n => [[n.x, n.y], [n.x + W, n.y + H]])), cv = document.createElement('canvas'); cv.width = Math.min(12000, (b.w + pad * 2) * S); cv.height = Math.min(12000, (b.h + pad * 2) * S); const c = cv.getContext('2d'), by = new Map(G.nodes.map(n => [n.id, n]));
  c.fillStyle = T.bg; c.fillRect(0, 0, cv.width, cv.height); const k = Math.min(cv.width / (b.w + pad * 2), cv.height / (b.h + pad * 2)); c.setTransform(k, 0, 0, k, (pad - b.x) * k, (pad - b.y) * k); c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const l of G.links) { const q = linkCurve(by.get(l.a), by.get(l.b), W, H); c.strokeStyle = T.dim; c.lineWidth = 2; if (l.chance < 100) c.setLineDash([6, 5]); c.beginPath(); c.moveTo(...q[0]); c.bezierCurveTo(...q[1], ...q[2], ...q[3]); c.stroke(); c.setLineDash([]); if (l.kind === 'one') { const a = Math.atan2(q[3][1] - q[2][1], q[3][0] - q[2][0]); trace(c, [[0, 0], [-11, 6], [-11, -6]].map(p => { const [x, y] = rotate(...p, a); return [q[3][0] + x, q[3][1] + y]; }), true); c.fillStyle = T.dim; c.fill(); } if (l.name) { c.font = `500 12px ${FONT}`; haloText(c, l.name, (q[0][0] + 3 * q[1][0] + 3 * q[2][0] + q[3][0]) / 8, (q[0][1] + 3 * q[1][1] + 3 * q[2][1] + q[3][1]) / 8, T.ink, T.bg); } }
  for (const n of G.nodes) { const col = (n.cls && resolved(w, 'levels', n.cls).color) || (n.map && w.mode === 'proc' && resolved(w, 'levels', maps.find(p => p.id === n.map)?.cls).color) || T.floor; c.beginPath(); c.roundRect(n.x, n.y, W, H, 12); c.fillStyle = col; c.fill(); c.strokeStyle = T.wall; c.lineWidth = 1.5; c.stroke(); c.font = `600 15px ${FONT}`; c.fillStyle = inkOn(col); c.fillText(nodeName(w, maps, n), n.x + W / 2, n.y + H / 2, W - 20); }
  return cv;
}
/* Curva tra due nodi: esce dal lato rivolto verso l'altro. Restituisce i quattro punti di una Bézier. */
function linkCurve(a, b, W, H) {
  const A = [a.x + W / 2, a.y + H / 2], B = [b.x + W / 2, b.y + H / 2], dx = B[0] - A[0], dy = B[1] - A[1], v = Math.abs(dx) < W * .9 && Math.abs(dy) > H, k = v ? 1 : 0, s = Math.sign(v ? dy : dx) || 1, h = (v ? H : W) / 2, p = [...A], q = [...B]; p[k] += s * h; q[k] -= s * h; const m = Math.max(24, Math.abs(q[k] - p[k]) / 2), c = [...p], d = [...q]; c[k] += s * m; d[k] -= s * m; return [p, c, d, q];
}
/* Tutto il progetto in uno ZIP: documento e file riapribile, più una cartella per ogni mappa. */
async function buildWorldPackage(w, maps, o, progress = () => {}) {
  const name = w.name || maps[0]?.name || tw`Progetto`, root = slug(name) + '/', files = [], img = { sets: {} }, G = async (g, n) => { files.push({ name: root + n, data: await toBytes(graphCanvas(w, g, maps, THEMES[o.theme])) }); return n; };
  if (w.graph.nodes.length) img.graph = await G(w.graph, tw`grafo.png`); for (const s of w.sets) img.sets[s.id] = await G(s, `${slug(s.name)}-${s.id}.png`); let i = 0; const used = new Set();
  for (const p of maps) { progress(++i, maps.length); let d = slug(p.name), n = 2; const base = d, dir = p.role === 'room' ? tw`galleria` : p.set ? slug(w.sets.find(s => s.id === p.set)?.name || p.set) : tw`mappe`; while (used.has(dir + d)) d = `${base}-${n++}`; used.add(dir + d); files.push(...await mapFiles(p, { ...o, levels: p.levels.map(l => l.id), iso: o.iso && p.levels.length > 1 }, `${root}${dir}/${d}/`, w)); }
  files.push({ name: root + tw`progetto.md`, data: worldMd(w, maps, img) }, { name: root + slug(name) + '.dedalo.json', data: worldJson(w, maps) }); return makeZip(files);
}
