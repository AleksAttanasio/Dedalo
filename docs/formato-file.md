# Formato dei file

Una mappa è un file JSON con estensione `.dedalo.json`, in UTF-8. All'apertura Dedalo controlla la struttura, completa i campi mancanti e scarta gli oggetti non validi.

## Mappa

| Campo | Contenuto |
| --- | --- |
| `format` | Sempre `"dedalo"`: senza, il file viene rifiutato |
| `id`, `name` | Identificativo e nome |
| `settings` | Tra gli altri: `metres` (metri per cella), `wall` (spessore dei muri), `ghost` (visibilità degli altri livelli), `theme` (`dark`, `blueprint`, `paper`), `names` (nomi di stanze e corridoi), `labels` (nomi di tutti gli altri oggetti) |
| `levels` | Livelli, **dal più basso al più alto** |
| `els` | Oggetti di tutti i livelli |
| `assets` | Libreria degli asset: `name` completo e `tag` |

Le coordinate sono in celle: `x` cresce verso destra, `y` verso il basso. Le rotazioni sono in gradi.

## Livelli

`id`, `name`, `desc`, `height` (metri), `opacity`, `visible`, `locked`.

## Oggetti

Tutti hanno `id`, `type`, `level`, `name`, `color` (`#rrggbb` o `null`), `rot` e `ann`. `hidden` e `locked` sono facoltativi; `seq` è l'ordine di creazione, usato per i codici.

Anche `label` e `noLabel` sono facoltativi: `label` mostra il nome dell'oggetto quando `names` o `labels` è spento, `noLabel` lo nasconde quando è acceso.

| `type` | Campi propri |
| --- | --- |
| `room` | `x`, `y`, `w`, `h`, `shape`; per le forme libere `pts` (da 0 a 1 rispetto al riquadro) e `smooth` |
| `area` | `kind` e gli stessi campi di `room` |
| `path` | `kind`, `pts`, `w`, `smooth`; il verso di `pts` è quello della freccia |
| `corridor`, `wall` | `pts` (elenco di `[x, y]`), `w`; nei corridoi una svolta curva è `[x, y, raggio]`, con il raggio in celle misurato sulla mezzeria |
| `door` | `kind`, `x`, `y`, `w`; per `window` e `hole` anche `sill`, `tall` e `pass` |
| `stair` | `kind`, `w`, estremi `a` e `b` con `level`, `x`, `y` |
| `marker` | `kind`, `x`, `y` |
| `text` | `x`, `y`, `size`; il testo è `name` |
| `block` | `kind` e gli stessi campi di `room` |

Valori ammessi:

- `shape`: `square`, `rect`, `circle`, `ellipse`, `semi`, `tri`, `hex`, `oct`, `L`, `T`, `cross`, `free`
- `kind` delle porte: `door`, `double`, `locked`, `secret`, `gate`, `open`, `window`, `hole`
- `kind` delle scale: `stairs`, `ramp`, `spiral`, `ladder`, `lift`, `hatch`
- `kind` delle zone (`area`): `water`, `grass`, `sand`, `mud`, `rock`, `ice`, `lava`, `hazard`, `zone`
- `kind` dei tracciati (`path`): `road`, `trail`, `stream`, `rail`, `fence`, `route`, `line`
- `kind` dei punti: `enemy`, `boss`, `item`, `key`, `checkpoint`, `poi`, `interact`, `npc`, `trap`, `start`, `exit`, `note`, `spawnEnemy`, `spawnItem`
- `kind` dei blocchi (`block`): `wall`, `rock`, `crate`, `pit`, `spikes`

Per finestre e buchi `sill` è la distanza da terra e `tall` l'altezza, in metri; `pass` indica se ci si può passare. Sono facoltativi: senza, una finestra sta a 1 m da terra, è alta 1,2 m e non è attraversabile; un buco parte da terra, è alto 1,8 m ed è attraversabile.

I punti `spawnEnemy` e `spawnItem` hanno `spawn`: `chance` (da 0 a 100), `min`, `max` e `list`, con `name`, `weight` e, facoltativo, `asset`.

Le versioni che non conoscono `area`, `path` o `block` scartano questi oggetti all'apertura.

## Annotazioni

`ann` contiene i testi `setting`, `desc` e `tags`, e gli elenchi `enemies`, `items`, `events` e `fields`. Le voci degli elenchi hanno `name`, `note` e, tranne in `fields`, `qty`.

L'asset di un nemico è il campo facoltativo `asset`, scritto come `@tag`: nelle voci di `enemies` e, per i punti `enemy` e `boss`, direttamente in `ann`.

Nei testi gli asset compaiono come `@tag`. In livelli e oggetti il campo `assets` ripete i nomi completi degli asset citati: serve a chi legge il file e viene ricalcolato all'apertura.

## Progetti

Un progetto con più mappe, o procedurale, ha `format: "dedalo-project"`:

| Campo | Contenuto |
| --- | --- |
| `mode` | `open` o `proc` |
| `name`, `desc` | Nome e note |
| `maps` | Mappe complete, nel formato descritto sopra |
| `graph` | `nodes` (`id`, `x`, `y`, con `map` oppure `cls`, `min`, `max`, `start`) e `links` (`a`, `b`, `kind` `both` o `one`, `name`, `chance`, `from`, `to`) |
| `cell` | Misura di una casella, `w` e `h` |
| `rooms`, `levels` | Classi di stanza e di livello: `id`, `name`, `parent`, `desc` e i soli parametri propri; gli altri vengono dalla classe `parent` |
| `sets` | Set generati: `name`, `seed`, `nodes`, `links` |

Le mappe di un progetto procedurale hanno anche `role` (`room` o `level`), `cls`, `layout` (`grid` o `free`) e, se generate, `origin: "gen"`, `seed` e `set`. Anche le stanze disegnate possono avere `cls`.

## Esempio

```json
{
  "format": "dedalo",
  "name": "Prova",
  "levels": [{ "id": "terra", "name": "Piano terra" }],
  "els": [
    { "id": "r1", "type": "room", "level": "terra", "name": "Atrio", "shape": "rect", "x": 0, "y": 0, "w": 8, "h": 5 }
  ]
}
```
