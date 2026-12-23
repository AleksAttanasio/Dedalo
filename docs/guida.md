# Guida all'uso

All'apertura scegli che progetto creare:

- **Open world:** disegni le mappe a mano. Un progetto può contenerne più di una, ciascuna con i suoi piani.
- **Procedurale:** definisci classi di stanze e di livelli, le colleghi in un grafo e generi i livelli. Parti da zero o da un template.

Sotto trovi i progetti recenti, **Apri file** e la mappa di esempio, *Cripta di San Vito*. `Esc` torna al progetto su cui stavi lavorando. La stessa schermata si apre con **+** accanto alle schede.

![Scelta iniziale](immagini/inizio.png)

## La finestra

- **A sinistra** ci sono i livelli e gli oggetti che contengono, con la ricerca in alto.
- **Al centro** c'è l'area di disegno, con gli strumenti sul bordo.
- **A destra** ci sono le proprietà di ciò che è selezionato. Senza selezione mostra quelle della mappa e del livello attivo.

In alto a destra passi da una vista all'altra: **Grafo** e **Mappa** nei progetti open world; **Grafo**, **Classi**, **Galleria** ed **Editor** in quelli procedurali.

Il logo in alto a sinistra apre il menu del progetto: nuovo, apri, salva, esporta, elimina. Ogni scheda è un progetto. Chiuderla non lo elimina: lo ritrovi in questo menu.

## Disegnare

| Strumento | Come si usa |
| --- | --- |
| **Stanza** | Scegli una forma e trascina, oppure fai clic per la misura base |
| **Stanza a poligono** | Un clic per ogni angolo, poi clic sul primo punto o Invio per chiudere |
| **Stanza a mano libera** | Tieni premuto e traccia il contorno, curvo o a spigoli |
| **Corridoio**, **Muro interno** | Trascina un tratto, oppure un clic per ogni svolta e Invio per finire |
| **Porta** | Clic su un muro: la porta si aggancia e ne segue la direzione |
| **Finestra o buco nel muro** | Scegli tipo e larghezza, poi clic su un muro |
| **Scala tra livelli** | Scegli tipo e destinazione, poi trascina dall'inizio alla fine |
| **Blocco a caselle** | Scegli il tipo, poi trascina per riempire le caselle; un clic su un blocco lo toglie |
| **Zona di terreno** | Scegli il tipo, poi traccia il contorno a mano libera, a poligono o con una forma |
| **Strada o tracciato** | Scegli il tipo e la larghezza, poi traccia a mano libera o a tratti |
| **Punto** | Scegli il tipo e fai clic sulla mappa |
| **Annotazione** | Clic in un punto qualsiasi, anche fuori dalle stanze, poi scrivi |
| **Testo** | Clic nel punto in cui scrivere |

Scala a chiocciola, scala a pioli, ascensore e botola si piazzano con un solo clic.

Di una finestra o di un buco puoi regolare a destra larghezza, distanza da terra e altezza in metri: la vista esplosa li mostra a quella quota. **Ci si può passare** indica se l'apertura collega le stanze ai suoi lati, nel pannello e nei documenti esportati. È attivo per i buchi e spento per le finestre.

Per cambiare la forma di una stanza fai doppio clic su di essa: trascina i punti bianchi per spostarli e quelli viola per aggiungerne.

Per lavorare su un corridoio selezionalo e fai clic su uno dei suoi vertici:

- **Dirama da qui** inizia un nuovo corridoio da quel punto, con la stessa larghezza: un clic per ogni svolta, Invio per finire. Le pareti si aprono da sole e i due corridoi risultano collegati. Se sposti il corridoio o il vertice, la diramazione resta attaccata.
- **Curva l'angolo** arrotonda la svolta. Trascina il punto viola sulla curva per cambiare il raggio; **Raddrizza l'angolo** la riporta com'era.

A destra, **Angoli curvi** e **Raggio** agiscono su tutte le svolte del corridoio. Se lo spazio non basta, la curva si riduce da sola.

Gli oggetti si agganciano alla griglia ogni mezza cella. Puoi cambiare passo, o disattivare l'aggancio, nella sezione **Disegno** a destra. Lì imposti anche a quanti metri corrisponde una cella.

Spostando una stanza si spostano anche le porte e i punti al suo interno. Per evitarlo togli la spunta a **Le stanze trascinano contenuto e porte**, che vale anche per le diramazioni dei corridoi.

## Terreno, strade e altri dettagli

Zone e tracciati si disegnano sopra il pavimento e sotto i muri, dentro o fuori dalle stanze. Compaiono anche nella vista esplosa e nelle immagini esportate, con la loro voce nella legenda.

- **Zona di terreno** (`Z`): acqua, vegetazione, sabbia, fango, rocce e macerie, neve e ghiaccio, lava, zona pericolosa, zona generica.
- **Strada o tracciato** (`L`): strada, sentiero, corso d'acqua, binari, recinzione, percorso con freccia, linea.

Nella barra in basso scegli il tipo e il modo di disegnare. **Curva** arrotonda il contorno o la linea; **Ripeti** tiene attivo lo strumento per disegnarne più di uno. Il percorso ha la freccia nel verso in cui lo tracci.

Dopo averli disegnati puoi cambiare tipo, misure, colore e note a destra. Trascina i punti di un tracciato per correggerlo; di una zona modifichi il contorno con un doppio clic, come per le stanze.

Se una zona o un tracciato sta tutto dentro una stanza, la segue quando la sposti. Se ne attraversa più di una, resta fermo. Per selezionare una stanza coperta da una zona usa l'elenco a sinistra.

Dove si sovrappongono, le zone restano sotto i tracciati e i corsi d'acqua sotto le strade. Tra due zone decidi tu con **Porta avanti** e **Porta indietro**.

I documenti esportati elencano il terreno di ogni livello, con misure e note, e quello che tocca ciascuna stanza.

## Nomi sulla mappa

I nomi di stanze e corridoi sono visibili da subito. Per nemici, oggetti, porte, scale, muri e ogni altro elemento scegli tu:

- **Tutti insieme:** premi `N`, oppure **Vista → Nomi di tutti gli oggetti**. Premi di nuovo per spegnerli.
- **Uno per uno:** seleziona uno o più oggetti e spunta **Mostra il nome sulla mappa**, a destra o nel menu del tasto destro. Il nome resta visibile anche quando gli altri sono spenti.

Con tutti i nomi accesi, la stessa casella nasconde quelli che non ti servono. Funziona anche per stanze e corridoi, che hanno la loro voce nel menu **Vista**.

I nomi compaiono anche nella vista esplosa e nelle immagini esportate. I nomi dei punti si vedono solo se in **Vista** è attiva la voce **Punti**.

## Livelli

**+** accanto a *Livelli* ne aggiunge uno. Dal menu di ciascun livello puoi rinominarlo, duplicarlo, spostarlo o eliminarlo. Eliminare un livello elimina anche le scale collegate, ma puoi annullare.

Il pulsante **Esploso** mostra i livelli uno sopra l'altro. Trascina per ruotare; con i cursori in basso regoli la distanza tra i livelli e l'altezza dei muri. Un doppio clic torna alla pianta del livello scelto.

## Collegare più mappe

Nel **Grafo** di un progetto open world ogni nodo è una mappa intera. **Aggiungi mappa** ne crea una nuova o ne copia una da un altro progetto.

- Trascina il punto sul bordo destro di un nodo verso un altro per collegarli.
- Seleziona un collegamento per dargli un nome, renderlo di sola andata e indicare la porta o il punto di ciascuna mappa da cui si passa.
- Doppio clic su un nodo apre la mappa. **Disponi** riordina il grafo.

Nella mappa, senza selezione, a destra trovi i suoi collegamenti.

## Progetti procedurali

In un progetto procedurale **Livello** indica il livello di gioco. I piani di una singola mappa si chiamano **Piani**.

### Classi

![Classi di stanza e di livello](immagini/classi.png)

La vista **Classi** elenca le classi di livello e di stanza. Una sottoclasse eredita tutti i valori della classe da cui deriva e cambia solo quelli che modifichi: sono evidenziati in viola e la freccia accanto li riporta al valore ereditato. A destra un esempio si aggiorna a ogni modifica.

Una **classe di stanza** definisce posizione nel livello, stanze vicine ammesse, uscite, porte, ingombro, forme e misure, ostacoli, nemici e oggetti. **Uso delle stanze disegnate** stabilisce quanto spesso il generatore usa una stanza della galleria invece di crearne una.

Una **classe di livello** definisce disposizione, numero minimo e massimo di stanze, ramificazione, percorsi ad anello e oggetti del livello. In **Stanze del livello** elenchi le classi ammesse:

| Campo | Significato |
| --- | --- |
| **Presenza %** | Probabilità che la classe sia usata in un livello |
| **Peso** | Quanto spesso viene scelta rispetto alle altre |
| **Minimo**, **Massimo** | Quante stanze di quella classe |

La freccia accanto al nome apre ciò che vale solo in quel livello: posizione, vicini, uscite massime, moltiplicatore dei nemici. Da qui puoi anche creare una nuova classe di stanza o aprire quella esistente.

### Disposizione

- **A caselle:** le stanze occupano una o più caselle uguali e si collegano con porte sui lati comuni. La misura della casella si imposta in **Classi**, in basso a sinistra.
- **Libero:** stanze di forme e misure diverse, unite da corridoi, con muri e ostacoli in qualsiasi punto.

### Galleria

![Galleria delle stanze](immagini/galleria.png)

Tre schede: **Stanze** (disegnate o generate, usate dal generatore), **Stanze nei livelli** e **Livelli**. Puoi cercare, filtrare per classe e raggruppare per classe, livello, dimensioni, origine o uscite. Doppio clic apre l'editor; con la selezione multipla assegni una classe, duplichi o elimini.

**Disegna una stanza** ne apre una vuota della misura giusta. Le frecce viola indicano dove può collegarsi; se metti delle porte sul contorno, il generatore usa solo quelle. **Salva in galleria**, nel pannello di una stanza di un livello, la rende riutilizzabile.

### Spawn point

Con lo strumento **Punto** scegli **Spawn nemici** o **Spawn oggetti**. A destra imposti probabilità, quantità e l'elenco delle voci possibili: a ogni spawn ne viene estratta una in base al peso. Ogni nemico può avere il suo asset.

### Generare i livelli

![Grafo di un set generato](immagini/grafo.png)

1. Nel **Grafo** aggiungi un nodo per ogni classe di livello, o una **mappa unica** disegnata a mano. Un nodo può valere più livelli di fila.
2. Collega i nodi. Un collegamento può avere una probabilità: a volte ci sarà, a volte no.
3. Premi **Genera set di livelli**.

Il set compare nel menu in alto a sinistra e i suoi livelli nella galleria: puoi aprirli e modificarli come qualsiasi mappa. Lo stesso **seme**, con le stesse classi e le stesse stanze in galleria, produce sempre lo stesso set.

Con **Estrai subito nemici e oggetti** il livello contiene già il risultato; senza, conserva gli spawn point con le loro probabilità. Se una regola non si può rispettare, un avviso dice quale.

La generazione avviene sul computer, senza connessione.

## Annotare

Seleziona una stanza e compila il pannello a destra: ambiente, tag, descrizione, nemici, oggetti, eventi e campi liberi. Il segnaposto accanto a una voce la colloca sulla mappa.

Le liste mostrano anche i punti già collocati nella stanza, con la loro icona: nemici e boss in **Nemici**, oggetti e chiavi in **Oggetti**, interazioni, trappole, PNG e checkpoint in **Eventi e interazioni**. Nome, dettagli e asset che cambi qui sono quelli del punto; la freccia lo seleziona sulla mappa. Un punto con lo stesso nome di una voce non viene ripetuto. **Punti nella stanza** li elenca tutti.

Ogni stanza ha un codice come `3.01`: il primo numero è il livello, contato dal basso, il secondo l'ordine di creazione. Lo stesso codice compare nelle immagini e nei documenti esportati.

### Annotare un punto

Per una nota su un punto preciso, dentro o fuori dalle stanze, usa lo strumento **Annotazione** (`I`). Il nome compare sulla mappa; a destra aggiungi testo, tag e campi liberi. Nei documenti esportati la trovi tra i punti della stanza che la contiene, oppure tra i **Punti fuori dalle stanze**.

Anche porte, finestre, buchi, muri e scale hanno un campo per le note.

### Asset di gioco

In **Asset di gioco** inserisci i nomi completi degli asset, uno per riga, per esempio `SM_Crypt_Wall_Broken_01`. Poi scrivi `@` in un testo per richiamarli con un tag breve. Nei documenti esportati al posto del tag compare il nome completo.

Nella stessa finestra puoi importare i nomi da un progetto di Unreal Engine:

- **Importa cartella Unreal** legge i nomi di tutti i file `.uasset` e `.umap` della cartella scelta e delle sue sottocartelle. Scegli `Content` o una sua parte.
- **Importa file Unreal** accetta singoli `.uasset` e `.umap`, elenchi `.txt` (anche riferimenti copiati dal Content Browser), tabelle `.csv` e `.json`.

Prima di importare puoi filtrare per prefisso, per esempio solo `BP_`, e togliere la spunta a ciò che non serve. Dedalo legge soltanto i nomi: modelli e texture restano nel progetto. Se due asset in cartelle diverse hanno lo stesso nome, in libreria entra il percorso completo.

Per gestire più asset insieme, spunta quelli che ti interessano o usa **Seleziona tutti**. Il filtro mostra un solo prefisso oppure gli asset **Non usati**; le azioni valgono per gli asset spuntati tra quelli filtrati:

- **Elimina** li toglie dalla libreria. Nelle annotazioni resta il nome completo, e se reimporti un asset i nemici che lo usavano tornano collegati.
- **Sostituisci testo** cambia una parte del nome o del tag, per esempio `SM_Old_` in `SM_`.

Dopo ogni azione di gruppo puoi scegliere **Annulla**.

### Asset dei nemici

Ogni nemico può avere un asset: nel pannello della stanza usa il campo **Asset del nemico** sotto la voce, per un punto Nemico o Boss il campo **Asset**. L'elenco mostra la libreria e si filtra mentre scrivi. Il segnaposto porta con sé l'asset quando colloca il nemico sulla mappa.

### Modificare più nemici insieme

Seleziona i nemici sulla mappa o nell'elenco a sinistra con `Maiusc` e clic, oppure usa **Seleziona simili…** nel pannello di un nemico: prende quelli con lo stesso nome, della stessa stanza o di tutto il livello. Dal pannello di una stanza, **Seleziona i nemici** prende tutti quelli collocati al suo interno.

Nel pannello a destra **Nome**, **Tipo**, **Asset** e dettagli valgono per tutti i nemici selezionati. Un campo con valori diversi resta vuoto e non cambia nulla finché non lo compili. Se la selezione contiene anche altri oggetti, questi campi modificano solo i nemici; senza nemici, valgono per i punti selezionati.

## Salvare ed esportare

I progetti si salvano da soli. **Salva file** ne crea una copia `.dedalo.json`, che riapri con **Apri file** o trascinandola nell'area di disegno.

**Esporta** crea uno ZIP con questa struttura:

```text
cripta-di-san-vito/
├── mappa/                         un PNG per livello e la vista esplosa
├── stanze/                        un file Markdown per stanza e corridoio
├── annotazioni.md                 tutte le annotazioni, con le immagini
└── cripta-di-san-vito.dedalo.json la mappa, riapribile in Dedalo
```

Per un progetto con più mappe, o procedurale, **Esporta tutto il progetto** aggiunge `progetto.md`, con le immagini dei grafi e una cartella per ogni mappa. Il documento elenca classi con i parametri propri ed ereditati, regole delle stanze, spawn point, nodi e collegamenti.

Prima di esportare scegli livelli, tema (Scuro, Blueprint o Carta), risoluzione e contenuti. **Solo questa immagine** salva il PNG dell'anteprima.

![Finestra di esportazione](immagini/esporta.png)

## Cambiare lingua

Dedalo parte in inglese. Per passare all'italiano apri **Settings** (Impostazioni), in basso a sinistra, e cambia **Language**. **Automatica** segue la lingua del sistema, e usa l'inglese se non è tra quelle disponibili. Cambiano l'interfaccia, i nomi proposti per i nuovi oggetti e i documenti esportati. I nomi e i testi già scritti nelle mappe restano come sono.
