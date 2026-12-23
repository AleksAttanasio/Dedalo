# Sviluppo

L'editor è una pagina HTML con CSS e JavaScript, senza dipendenze né passaggi di compilazione. Le app per Mac e Windows sono contenitori nativi che mostrano la stessa pagina.

| Percorso | Contenuto |
| --- | --- |
| `index.html`, `css/` | Struttura e stile |
| `js/i18n.js` | Lingue e traduzioni |
| `js/core.js` | Modello dati, geometria, cataloghi, mappa di esempio |
| `js/render.js` | Disegno su canvas, pianta e vista esplosa |
| `js/export.js` | PNG, Markdown e ZIP |
| `js/world.js` | Progetti: classi, ereditarietà, grafo, template, controllo dei file |
| `js/gen.js` | Generazione di stanze, livelli e set |
| `js/app.js` | Stato, strumenti, pannelli, tastiera |
| `js/hub.js` | Scelta iniziale, grafo, classi, galleria |
| `macos/` | App Mac in Swift con WKWebView |
| `windows/` | App Windows in C# con WebView2 |
| `test/` | Prove delle traduzioni, dell'importazione da Unreal, delle aperture nei muri, del terreno, dei corridoi e della generazione, collaudo dell'app Windows e immagini della documentazione |

I file JavaScript condividono lo stesso spazio dei nomi e vanno caricati nell'ordine della tabella.

## Provare nel browser

```bash
python3 -m http.server 4173
```

Poi apri <http://localhost:4173>. Le mappe salvate nel browser sono separate da quelle delle app.

Le prove su lingua, asset, aperture nei muri, annotazioni, terreno, corridoi e generazione richiedono solo Node:

```bash
node test/lingua.mjs && node test/asset.mjs && node test/aperture.mjs && node test/terreno.mjs && node test/corridoi.mjs && node test/generazione.mjs
```

## Testi e traduzioni

I testi si scrivono in italiano, dentro ``tr`…` ``, oppure ``tw`…` `` quando “Livello” indica un livello di gioco: nei progetti procedurali `tr` lo trasforma in “Piano”. La chiave è il testo italiano e il dizionario inglese è in `js/i18n.js`. `test/lingua.mjs` segnala i testi senza traduzione e quelli non più usati. Per aggiungere una lingua servono una voce in `LANGS` e il suo dizionario in `DICT`. Menu e avvisi delle app sono tradotti in `macos/main.swift` e `windows/Program.cs`.

## Compilare

**Mac**, con gli strumenti da riga di comando di Xcode. Crea `dist/Dedalo.app`, universale:

```bash
bash macos/build.sh
```

**Windows**, con .NET SDK 8 o successivo. Crea `windows/bin/release/Dedalo.exe`, un solo file con pagina e librerie incorporate:

```bash
dotnet build windows/Dedalo.csproj -c Release -o windows/bin/release
```

Il collaudo avvia il vero eseguibile e ne controlla avvio, salvataggio su file e conservazione delle mappe. Modifica le mappe salvate dell'app, quindi non eseguirlo dove tieni il tuo lavoro. Serve Node 22 o successivo:

```bash
node test/windows.mjs windows/bin/release/Dedalo.exe
```

Per rigenerare le immagini della documentazione serve Chrome:

```bash
node test/screenshot.mjs
```

Le immagini in italiano vanno in `docs/immagini`, quelle in inglese del README in `docs/immagini/en`. Per una sola lingua aggiungi `it` o `en` al comando. I pulsanti del README sono gli SVG in `docs/immagini/pulsanti`, con i colori di `css/style.css`.

L'icona è disegnata da `macos/icon.swift`: `build.sh` la genera per Mac, mentre quella per Windows va rigenerata a mano se il disegno cambia:

```bash
xcrun swiftc -O macos/icon.swift -o /tmp/icona && /tmp/icona windows/Dedalo.ico
```

## Pubblicare una release

A ogni push su `main` GitHub Actions compila entrambe le app e collauda quella per Windows. Un tag `v*` crea anche la release con i file da scaricare.

1. Aggiorna il numero in `VERSION`.
2. Aggiungi in `CHANGELOG.md` una sezione `## <versione>`: diventa il testo della release.
3. Fai commit e push su `main`, e attendi l'esito positivo.
4. Crea il tag con lo stesso numero e invialo:

```bash
git tag v1.0.1 && git push origin v1.0.1
```

I nomi `Dedalo-macOS.zip` e `Dedalo-Windows.exe` non devono cambiare: i link del README puntano a quelli.
