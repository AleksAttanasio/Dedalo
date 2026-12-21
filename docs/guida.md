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

## Nomi sulla mappa

I nomi di stanze e corridoi sono visibili da subito. Per nemici, oggetti, porte, scale, muri e ogni altro elemento scegli tu:

- **Tutti insieme:** premi `N`, oppure **Vista → Nomi di tutti gli oggetti**. Premi di nuovo per spegnerli.
- **Uno per uno:** seleziona uno o più oggetti e spunta **Mostra il nome sulla mappa**, a destra o nel menu del tasto destro. Il nome resta visibile anche quando gli altri sono spenti.

Con tutti i nomi accesi, la stessa casella nasconde quelli che non ti servono. Funziona anche per stanze e corridoi, che hanno la loro voce nel menu **Vista**.

I nomi compaiono anche nella vista esplosa e nelle immagini esportate. I nomi dei punti si vedono solo se in **Vista** è attiva la voce **Punti**.

## Livelli

**+** accanto a *Livelli* ne aggiunge uno. Dal menu di ciascun livello puoi rinominarlo, duplicarlo, spostarlo o eliminarlo. Eliminare un livello elimina anche le scale collegate, ma puoi annullare.

Il pulsante **Esploso** mostra i livelli uno sopra l'altro. Trascina per ruotare; con i cursori in basso regoli la distanza tra i livelli e l'altezza dei muri. Un doppio clic torna alla pianta del livello scelto.

## Annotare

Seleziona una stanza e compila il pannello a destra: ambiente, tag, descrizione, nemici, oggetti, eventi e campi liberi. Il segnaposto accanto a una voce la colloca sulla mappa.

Ogni stanza ha un codice come `3.01`: il primo numero è il livello, contato dal basso, il secondo l'ordine di creazione. Lo stesso codice compare nelle immagini e nei documenti esportati.

### Asset di gioco

In **Asset di gioco** inserisci i nomi completi degli asset, uno per riga, per esempio `SM_Crypt_Wall_Broken_01`. Poi scrivi `@` in un testo per richiamarli con un tag breve. Nei documenti esportati al posto del tag compare il nome completo.

Nella stessa finestra puoi importare i nomi da un progetto di Unreal Engine:

- **Importa cartella Unreal** legge i nomi di tutti i file `.uasset` e `.umap` della cartella scelta e delle sue sottocartelle. Scegli `Content` o una sua parte.
- **Importa file Unreal** accetta singoli `.uasset` e `.umap`, elenchi `.txt` (anche riferimenti copiati dal Content Browser), tabelle `.csv` e `.json`.

Prima di importare puoi filtrare per prefisso, per esempio solo `BP_`, e togliere la spunta a ciò che non serve. Dedalo legge soltanto i nomi: modelli e texture restano nel progetto. Se due asset in cartelle diverse hanno lo stesso nome, in libreria entra il percorso completo.

### Asset dei nemici

Ogni nemico può avere un asset: nel pannello della stanza usa il campo **Asset del nemico** sotto la voce, per un punto Nemico o Boss il campo **Asset**. L'elenco mostra la libreria e si filtra mentre scrivi. Il segnaposto porta con sé l'asset quando colloca il nemico sulla mappa.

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
