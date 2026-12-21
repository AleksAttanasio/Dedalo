# Guida all'uso

Al primo avvio si apre una mappa di esempio, *Cripta di San Vito*. Per iniziarne una vuota premi **+** accanto alle schede.

## La finestra

- **A sinistra** ci sono i livelli e gli oggetti che contengono, con la ricerca in alto.
- **Al centro** c'è l'area di disegno, con gli strumenti sul bordo.
- **A destra** ci sono le proprietà di ciò che è selezionato. Senza selezione mostra quelle della mappa e del livello attivo.

Il logo in alto a sinistra apre il menu delle mappe: nuova, apri, salva, esporta, elimina. Chiudere una scheda non elimina la mappa: la ritrovi in questo menu.

## Disegnare

| Strumento | Come si usa |
| --- | --- |
| **Stanza** | Scegli una forma e trascina, oppure fai clic per la misura base |
| **Stanza a poligono** | Un clic per ogni angolo, poi clic sul primo punto o Invio per chiudere |
| **Stanza a mano libera** | Tieni premuto e traccia il contorno, curvo o a spigoli |
| **Corridoio**, **Muro interno** | Trascina un tratto, oppure un clic per ogni svolta e Invio per finire |
| **Porta** | Clic su un muro: la porta si aggancia e ne segue la direzione |
| **Scala tra livelli** | Scegli tipo e destinazione, poi trascina dall'inizio alla fine |
| **Punto** | Scegli il tipo e fai clic sulla mappa |
| **Testo** | Clic nel punto in cui scrivere |

Scala a chiocciola, scala a pioli, ascensore e botola si piazzano con un solo clic.

Per cambiare la forma di una stanza fai doppio clic su di essa: trascina i punti bianchi per spostarli e quelli viola per aggiungerne.

Gli oggetti si agganciano alla griglia ogni mezza cella. Puoi cambiare passo, o disattivare l'aggancio, nella sezione **Disegno** a destra. Lì imposti anche a quanti metri corrisponde una cella.

Spostando una stanza si spostano anche le porte e i punti al suo interno. Per evitarlo togli la spunta a **Le stanze trascinano contenuto e porte**.

## Livelli

**+** accanto a *Livelli* ne aggiunge uno. Dal menu di ciascun livello puoi rinominarlo, duplicarlo, spostarlo o eliminarlo. Eliminare un livello elimina anche le scale collegate, ma puoi annullare.

Il pulsante **Esploso** mostra i livelli uno sopra l'altro. Trascina per ruotare; con i cursori in basso regoli la distanza tra i livelli e l'altezza dei muri. Un doppio clic torna alla pianta del livello scelto.

## Annotare

Seleziona una stanza e compila il pannello a destra: ambiente, tag, descrizione, nemici, oggetti, eventi e campi liberi. Il segnaposto accanto a una voce la colloca sulla mappa.

Ogni stanza ha un codice come `3.01`: il primo numero è il livello, contato dal basso, il secondo l'ordine di creazione. Lo stesso codice compare nelle immagini e nei documenti esportati.

### Asset di gioco

In **Asset di gioco** inserisci i nomi completi degli asset, uno per riga, per esempio `SM_Crypt_Wall_Broken_01`. Poi scrivi `@` in un testo per richiamarli con un tag breve. Nei documenti esportati al posto del tag compare il nome completo.

## Salvare ed esportare

Le mappe si salvano da sole. **Salva file** ne crea una copia `.dedalo.json`, che riapri con **Apri file** o trascinandola nell'area di disegno.

**Esporta** crea uno ZIP con questa struttura:

```text
cripta-di-san-vito/
├── mappa/                         un PNG per livello e la vista esplosa
├── stanze/                        un file Markdown per stanza e corridoio
├── annotazioni.md                 tutte le annotazioni, con le immagini
└── cripta-di-san-vito.dedalo.json la mappa, riapribile in Dedalo
```

Prima di esportare scegli livelli, tema (Scuro, Blueprint o Carta), risoluzione e contenuti. **Solo questa immagine** salva il PNG dell'anteprima.

![Finestra di esportazione](immagini/esporta.png)
