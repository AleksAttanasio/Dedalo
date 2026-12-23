# Dedalo

Editor di mappe a più livelli per il level design: disegna stanze, corridoi e scale, annota nemici, oggetti ed eventi, poi esporta immagini e documenti pronti per il team. Oppure definisci classi di stanze e di livelli e genera interi set di mappe procedurali.

## Scarica

| Sistema | Download | Requisiti |
| --- | --- | --- |
| **Mac** | [**Dedalo-macOS.zip**](https://github.com/AleksAttanasio/Dedalo/releases/latest/download/Dedalo-macOS.zip) | macOS 13 o successivo, Apple Silicon o Intel |
| **Windows** | [**Dedalo-Windows.exe**](https://github.com/AleksAttanasio/Dedalo/releases/latest/download/Dedalo-Windows.exe) | Windows 10 o 11 a 64 bit |

I link portano sempre all'ultima versione. Le precedenti, con le novità di ciascuna, sono nella [pagina delle release](https://github.com/AleksAttanasio/Dedalo/releases).

Al primo avvio il sistema chiede una conferma, perché l'app non è firmata con un certificato a pagamento: vedi [come aprirla su Mac e Windows](docs/installazione.md).

![Pianta di un livello, con stanze, punti e annotazioni](docs/immagini/pianta.png)

![Scelta iniziale tra open world e procedurale](docs/immagini/inizio.png)

## Cosa fa

- **Open world o procedurale:** all'apertura scegli il tipo di progetto. Ogni progetto può contenere più mappe, collegate in un grafo a nodi.
- **Generazione procedurale:** livelli a caselle o liberi, da classi di stanze e livelli con ereditarietà, regole di vicinato, probabilità e spawn point. Tutto in locale: lo stesso seme dà sempre lo stesso risultato.
- **Galleria:** stanze e livelli da aprire, modificare e raggruppare per classe, livello, dimensioni, origine e uscite.
- **Disegno su griglia:** stanze in undici forme, a poligono o a mano libera, corridoi, muri interni, porte, finestre, buchi nei muri e testi.
- **Terreno:** acqua, vegetazione, lava e altre zone, strade, sentieri e corsi d'acqua, con forme o a mano libera.
- **Più livelli collegati:** scale, rampe, ascensori e botole uniscono i piani. La vista esplosa li mostra tutti insieme.
- **Annotazioni:** ambientazione, descrizione, nemici, oggetti, eventi e campi liberi per ogni stanza, più note in qualsiasi punto della mappa.
- **Punti sulla mappa:** nemici, boss, chiavi, checkpoint, trappole, PNG, inizio e uscita.
- **Asset di gioco:** una libreria di nomi completi, da richiamare nei testi con `@` e assegnare ai nemici, importabile da Unreal Engine.
- **Esportazione:** un pacchetto ZIP con immagini PNG, annotazioni in Markdown e la mappa riapribile, con classi, regole, spawn point e grafo del progetto.

![Vista esplosa di una mappa a tre livelli](docs/immagini/esploso.png)

L'interfaccia è in italiano e in inglese. L'app funziona senza connessione e le mappe restano sul tuo computer.

## Documentazione

- [Installazione](docs/installazione.md): primo avvio, aggiornamento, dove sono le mappe
- [Guida all'uso](docs/guida.md): strumenti, livelli, annotazioni, esportazione
- [Scorciatoie](docs/scorciatoie.md): tastiera e mouse, su Mac e Windows
- [Formato dei file](docs/formato-file.md): struttura di `.dedalo.json`
- [Sviluppo](docs/sviluppo.md): codice, compilazione, nuove release
- [Novità](CHANGELOG.md)
