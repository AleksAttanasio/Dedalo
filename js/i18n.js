'use strict';
/* Lingua dell'interfaccia. L'italiano è scritto nel codice e fa da chiave: tr`Livello “${nome}” eliminato` cerca 'Livello “{0}” eliminato'
   nel dizionario della lingua scelta. Un suffisso come |finestra distingue due usi della stessa parola e non si vede mai.
   Per aggiungere una lingua: una voce in LANGS e il suo dizionario in DICT. test/lingua.mjs segnala le traduzioni mancanti. */
const LANGS = { it: 'Italiano', en: 'English' }, LANG_KEY = 'dedalo.language'; // 'dedalo.lang' è delle versioni di prova, che vi salvavano anche lingue mai scelte
const DICT = { en: {
  /* Tasti */
  'Maiusc': 'Shift', 'Canc': 'Del', '⌥clic': '⌥click', 'doppio clic': 'double-click', 'Doppio clic': 'Double-click', 'Pag↑ Pag↓': 'PgUp PgDn', 'Spazio + trascina': 'Space + drag', '⌘ + rotella': '⌘ + wheel',
  '⌥ mentre trascini': '⌥ while dragging', '⇧ mentre trascini': '⇧ while dragging', 'Clic su un vertice': 'Click a vertex', '@ in un testo': '@ in any text',

  /* Cataloghi */
  'Quadrata': 'Square', 'Rettangolare': 'Rectangular', 'Tonda': 'Round', 'Ovale': 'Oval', 'Abside': 'Apse', 'Triangolare': 'Triangular', 'Esagonale': 'Hexagonal', 'Ottagonale': 'Octagonal', 'A L': 'L-shaped', 'A T': 'T-shaped', 'A croce': 'Cross-shaped',
  'Nemico': 'Enemy', 'Nemici': 'Enemies', 'Boss': 'Boss', 'Oggetto': 'Item', 'Oggetti': 'Items', 'Chiave': 'Key', 'Chiavi': 'Keys', 'Checkpoint': 'Checkpoint', 'Punto saliente': 'Point of interest', 'Punti salienti': 'Points of interest',
  'Interazione': 'Interaction', 'Interazioni': 'Interactions', 'PNG': 'NPC', 'Trappola': 'Trap', 'Trappole': 'Traps', 'Inizio': 'Start', 'Uscita': 'Exit', 'Uscite': 'Exits', 'Annotazione': 'Note', 'Annotazioni': 'Notes',
  'Porta': 'Door', 'Porta doppia': 'Double door', 'Porta chiusa a chiave': 'Locked door', 'Passaggio segreto': 'Secret passage', 'Grata': 'Gate', 'Varco aperto': 'Open doorway', 'Finestra': 'Window', 'Buco nel muro': 'Hole in the wall',
  'A chiave': 'Locked', 'Segreto': 'Secret', 'Varco': 'Doorway',
  'Scala': 'Stairs', 'Rampa': 'Ramp', 'Scala a chiocciola': 'Spiral staircase', 'Scala a pioli': 'Ladder', 'Ascensore': 'Elevator', 'Botola': 'Trapdoor',
  'Acqua': 'Water', 'Vegetazione': 'Vegetation', 'Sabbia': 'Sand', 'Fango': 'Mud', 'Rocce e macerie': 'Rocks and rubble', 'Neve e ghiaccio': 'Snow and ice', 'Lava': 'Lava', 'Zona pericolosa': 'Hazard area', 'Zona generica': 'Generic area',
  'Strada': 'Road', 'Sentiero': 'Trail', 'Corso d’acqua': 'Stream', 'Binari': 'Rails', 'Recinzione': 'Fence', 'Percorso': 'Route', 'Linea': 'Line',
  'Stanza': 'Room', 'Corridoio': 'Corridor', 'Muro': 'Wall', 'Punto': 'Marker', 'Testo': 'Text', 'Zona': 'Area', 'Tracciato': 'Path',
  'Atrio': 'Atrium', 'Armeria': 'Armory', 'Biblioteca': 'Library', 'Caverna': 'Cave', 'Cripta': 'Crypt', 'Cucina': 'Kitchen', 'Dormitorio': 'Dormitory', 'Esterno': 'Outdoors', 'Foresta': 'Forest', 'Giardino': 'Garden', 'Hangar': 'Hangar',
  'Laboratorio': 'Laboratory', 'Magazzino': 'Storeroom', 'Mensa': 'Mess hall', 'Miniera': 'Mine', 'Prigione': 'Prison', 'Rovine': 'Ruins', 'Sala del trono': 'Throne room', 'Santuario': 'Sanctuary', 'Sala macchine': 'Engine room', 'Ufficio': 'Office',
  'Scuro': 'Dark', 'Blueprint': 'Blueprint', 'Carta': 'Paper',

  /* Nomi predefiniti */
  'Piano terra': 'Ground floor', 'Piano {0}': 'Floor {0}', 'Sotterraneo {0}': 'Basement {0}', 'Livello': 'Level', 'Mappa {0}': 'Map {0}', 'Mappa importata': 'Imported map', 'Mappa senza nome': 'Untitled map', ' (importata)': ' (imported)', ' copia': ' copy', 'senza-nome': 'untitled',

  /* Struttura della pagina */
  'Mappe e file': 'Maps and files', 'Nuova mappa': 'New map', 'Livelli e oggetti': 'Levels and objects', 'Cerca': 'Search', 'Cerca stanze, punti, tag': 'Search rooms, markers, tags', 'Livelli': 'Levels', 'Aggiungi livello': 'Add level',
  'Area di disegno della mappa': 'Map drawing area', 'Mostra o nascondi livelli': 'Show or hide levels', 'Annulla (⌘Z)': 'Undo (⌘Z)', 'Annulla': 'Undo', 'Ripeti (⇧⌘Z)': 'Redo (⇧⌘Z)', 'Ripeti': 'Redo', 'Vista': 'View', 'Pianta': 'Plan', 'Esploso': 'Exploded',
  'Zoom': 'Zoom', 'Esporta': 'Export', 'Mostra o nascondi proprietà': 'Show or hide properties', 'Strumenti': 'Tools', 'Trascina per ruotare, clic per cambiare vista': 'Drag to rotate, click to switch view',
  'Orientamento: clic per passare da pianta a vista esplosa': 'Orientation: click to switch between plan and exploded view', 'Proprietà': 'Properties', 'Asset': 'Assets',

  /* Mappe e avvisi */
  'Il file non è una mappa di Dedalo.': 'This file is not a Dedalo map.', 'Spazio del browser esaurito: salva la mappa su file.': 'Browser storage is full: save the map to a file.',
  '“{0}” aperta.': '“{0}” opened.', 'Il file non è leggibile: serve un file .dedalo.json.': 'The file cannot be read: choose a .dedalo.json file.', 'File della mappa pronto.': 'Map file ready.',
  'Chiudi': 'Close', 'Annulla|finestra': 'Cancel', 'Fine|finestra': 'Done',
  '“{0}” era nascosto: ora è visibile.': '“{0}” was hidden: it is now visible.', '“{0}” è bloccato: sbloccalo per disegnare.': '“{0}” is locked: unlock it to draw.', 'I punti erano nascosti: ora sono visibili.': 'Markers were hidden: they are now visible.',
  'Creato il livello “{0}”.': 'Level “{0}” created.', 'Vai al livello': 'Go to level', 'Avvicinati a un muro per inserire la porta.': 'Move closer to a wall to place the door.', 'Avvicinati a un muro per aprire il buco.': 'Move closer to a wall to open the hole.',
  'Avvicinati a un muro per inserire la finestra.': 'Move closer to a wall to place the window.', 'Tieni premuto e traccia il percorso.': 'Hold and draw the path.', 'Tieni premuto e traccia il contorno della {0}.': 'Hold and draw the outline of the {0}.', 'zona': 'area', 'stanza': 'room',
  'Trascina dal punto di inizio al punto di fine della scala.': 'Drag from where the stairs start to where they end.', '“{0}” eliminato.': '“{0}” deleted.', '{0} oggetti eliminati.': '{0} objects deleted.', 'Copiato.': 'Copied.', '{0} oggetti copiati.': '{0} objects copied.',
  'Livello “{0}” eliminato, con le scale collegate.': 'Level “{0}” deleted, along with its connected stairs.', 'Nomi di tutti gli oggetti visibili.': 'Names of all objects are visible.', 'Visibili solo i nomi scelti oggetto per oggetto.': 'Only names chosen object by object are visible.',
  '“{0}” aggiunto alla mappa: trascinalo dove serve.': '“{0}” added to the map: drag it where you need it.',

  /* Disegno sulla mappa */
  'Raggio {0} m': 'Radius {0} m', 'Angolo vivo': 'Sharp corner', 'Fine: {0}': 'End: {0}', 'nuovo livello sopra': 'new level above', 'nuovo livello sotto': 'new level below',

  /* Menu */
  'Estremo del corridoio': 'Corridor end', 'Vertice del corridoio': 'Corridor vertex', 'Dirama da qui': 'Branch from here', 'Raddrizza l’angolo': 'Make the corner sharp', 'Curva l’angolo': 'Curve the corner', 'Rimuovi il vertice': 'Remove vertex',
  'Incolla': 'Paste', 'Seleziona tutto': 'Select all', 'Adatta alla vista': 'Fit to view', 'Rinomina': 'Rename', 'Modifica vertici': 'Edit vertices', 'Vai all’altro livello': 'Go to the other level', 'Seleziona simili…': 'Select similar…', 'Seleziona i nemici ({0})': 'Select enemies ({0})',
  'Copia': 'Copy', 'Duplica': 'Duplicate', 'Porta avanti': 'Bring forward', 'Porta in primo piano': 'Bring to front', 'Porta indietro': 'Send backward', 'Porta in fondo': 'Send to back', 'Sposta su un altro livello…': 'Move to another level…', 'Sposta in': 'Move to',
  'Mostra il nome sulla mappa': 'Show name on the map', 'Mostra i nomi sulla mappa': 'Show names on the map', 'Sblocca': 'Unlock', 'Blocca': 'Lock', 'Mostra': 'Show', 'Nascondi': 'Hide', 'Elimina': 'Delete',
  'Duplica livello': 'Duplicate level', 'Mostra solo questo': 'Show only this one', 'Aggiungi livello sopra': 'Add level above', 'Aggiungi livello sotto': 'Add level below', 'Sposta su': 'Move up', 'Sposta giù': 'Move down', 'Elimina livello': 'Delete level',
  'Griglia': 'Grid', 'Punti': 'Markers', 'Nomi di stanze e corridoi': 'Room and corridor names', 'Nomi di tutti gli oggetti': 'Names of all objects', 'Tracce degli altri livelli': 'Traces of other levels', 'Tema {0}': '{0} theme',
  'Ingrandisci': 'Zoom in', 'Riduci': 'Zoom out', 'Sopra “{0}”': 'Above “{0}”', 'Sotto “{0}”': 'Below “{0}”', 'Duplica “{0}”': 'Duplicate “{0}”', 'Livello attivo': 'Active level', 'Apri file…': 'Open file…', 'Salva file': 'Save file', 'Apri file': 'Open file',
  'Esporta pacchetto…': 'Export package…', 'Apri la mappa di esempio': 'Open the sample map', 'Elimina “{0}”…': 'Delete “{0}”…', 'Asset di gioco': 'Game assets', 'Scorciatoie': 'Shortcuts',

  /* Strumenti e opzioni */
  'Seleziona': 'Select', 'Sposta la vista': 'Pan the view', 'Stanza a poligono': 'Polygon room', 'Stanza a mano libera': 'Freehand room', 'Muro interno': 'Inner wall', 'Finestra o buco nel muro': 'Window or hole in the wall', 'Scala tra livelli': 'Stairs between levels',
  'Zona di terreno': 'Terrain area', 'Strada o tracciato': 'Road or path', 'Trascina per ruotare, doppio clic per modificare un livello': 'Drag to rotate, double-click to edit a level', 'Distanza': 'Distance', 'Altezza muri': 'Wall height', 'Reimposta vista': 'Reset view',
  'Trascina un punto per spostarlo, un punto viola per aggiungerne, ⌥clic per rimuoverlo': 'Drag a point to move it, a purple point to add one, ⌥click to remove it', 'Trascina per disegnare, clic per la misura base': 'Drag to draw, click for the default size',
  'Curva': 'Curved', 'Contorno curvo': 'Curved outline', 'Spigoli': 'Angular', 'Contorno a spigoli': 'Angular outline', 'Tieni premuto e traccia il contorno': 'Hold and draw the outline', 'Tieni premuto e traccia il percorso': 'Hold and draw the path',
  'Clic sul primo punto o Invio per chiudere': 'Click the first point or press Enter to close', 'Clic per ogni angolo della stanza': 'Click each corner of the room', 'Clic per ogni angolo della zona': 'Click each corner of the area', 'Larghezza': 'Width', 'Spessore': 'Thickness',
  'Diramazione: clic per ogni svolta, Invio per finire': 'Branch: click at each turn, Enter to finish', 'Clic per ogni svolta, Invio per finire': 'Click at each turn, Enter to finish', 'Trascina un tratto, oppure clic per ogni svolta': 'Drag a segment, or click at each turn',
  'Clic su un muro': 'Click a wall', 'A mano libera': 'Freehand', 'A tratti': 'Segments', 'A poligono': 'Polygon', 'Clic in un punto qualsiasi della mappa, poi scrivi': 'Click anywhere on the map, then type',
  'Tipo': 'Type', 'Porta a': 'Leads to', 'Livello sopra': 'Level above', 'Livello sotto': 'Level below', 'Trascina dall’inizio alla fine: {0}': 'Drag from start to end: {0}', 'Clic per collegare: {0}': 'Click to connect: {0}',
  'Lo strumento resta attivo dopo ogni inserimento': 'The tool stays active after each insertion', 'Ripeti|strumento': 'Repeat', 'Stanze: {0}': 'Rooms: {0}', 'Corridoi: {0}': 'Corridors: {0}', 'Punti: {0}': 'Markers: {0}',

  /* Schede e albero */
  'Doppio clic per rinominare': 'Double-click to rename', 'Chiudi (resta salvata)': 'Close (it stays saved)', 'Chiudi {0}': 'Close {0}', 'Nuovo nome': 'New name', 'Espandi': 'Expand', 'Comprimi': 'Collapse', 'Altre azioni': 'More actions', 'Azioni per {0}': 'Actions for {0}',
  'Sblocca livello': 'Unlock level', 'Blocca livello': 'Lock level', 'Nascondi livello': 'Hide level', 'Mostra livello': 'Show level', 'Livello vuoto. Premi R per disegnare una stanza.': 'Empty level. Press R to draw a room.',
  'Nessun risultato. La ricerca include nomi, tag e annotazioni.': 'No results. Search covers names, tags and notes.',

  /* Pannello proprietà */
  'Colore {0}': 'Color {0}', 'Colore del tema': 'Theme color', 'Colore personalizzato': 'Custom color', 'Asset diversi': 'Different assets', 'Asset del nemico': 'Enemy asset', 'Dettagli': 'Details', 'Dettagli di {0}': 'Details of {0}', 'Nome ({0})': 'Name ({0})',
  'Vai al punto sulla mappa': 'Go to the marker on the map', 'Vai a {0}': 'Go to {0}', 'Campo': 'Field', 'Nome del campo': 'Field name', 'Valore': 'Value', 'Rimuovi': 'Remove', 'Quantità': 'Quantity', 'Nome': 'Name', 'Aggiungi come punto sulla mappa': 'Add as a marker on the map',
  'Aggiungi': 'Add', 'Aggiungi a {0}': 'Add to {0}', 'Nomi diversi': 'Different names', 'Nome per tutti': 'Name for all', 'Tipi diversi': 'Different types', 'Tipo per tutti': 'Type for all', 'Dettagli, comportamento, ricompense': 'Details, behavior, rewards',
  'Dettagli diversi: ciò che scrivi li sostituisce tutti': 'Different details: what you type replaces them all', 'Dettagli per tutti': 'Details for all', 'Con lo stesso nome': 'With the same name', '{0} in “{1}”': '{0} in “{1}”', '{0} del livello': '{0} on this level',
  'Tagga un asset nelle note': 'Tag an asset in the notes', 'Scrivi @ in qualsiasi testo per taggare un asset.': 'Type @ in any text to tag an asset.', 'Nome del livello': 'Level name', 'Altezza': 'Height', 'Opacità': 'Opacity', 'Opacità del livello': 'Level opacity',
  'Aggancio': 'Snap', '1 cella': '1 cell', 'Mezza cella': 'Half a cell', 'Un quarto': 'A quarter', 'Libero': 'Free', 'Aggancio alla griglia': 'Snap to grid', 'Una cella': 'One cell', 'Muri': 'Walls', 'Spessore dei muri': 'Wall thickness', 'Altri livelli': 'Other levels',
  'Visibilità delle tracce degli altri livelli': 'Visibility of the traces of other levels', 'Tema': 'Theme', 'Le stanze trascinano contenuto e porte': 'Rooms carry their contents and doors', 'Nome della mappa': 'Map name', 'Mappa': 'Map', 'Note sul livello': 'Notes on the level', 'Disegno': 'Drawing',
  'Collegamenti tra livelli': 'Connections between levels', '{0} {1} selezionati': '{0} {1} selected', 'nemici': 'enemies', 'oggetti': 'objects', 'Colore': 'Color', 'Bloccato': 'Locked', 'Ambiente': 'Setting', 'Es. Cripta': 'E.g. Crypt', 'Tipo di ambientazione': 'Type of setting',
  'Tag': 'Tags', 'Separati da virgola': 'Separated by commas', 'Tipo di nemico': 'Enemy type', 'Eventi e interazioni': 'Events and interactions', 'Evento': 'Event', 'Altri campi': 'Other fields',
  'Descrizione, atmosfera, note di design. @ per taggare un asset': 'Description, mood, design notes. @ to tag an asset', 'Descrizione': 'Description', 'Testo dell’annotazione. @ per taggare un asset': 'Note text. @ to tag an asset', 'Note': 'Notes',
  'Punti nella stanza': 'Markers in the room', 'Punti nel corridoio': 'Markers in the corridor', 'Collegata a': 'Connected to', 'Collegato a': 'Connected to', 'Geometria': 'Geometry', 'Tipo di zona': 'Area type', 'Tipo di tracciato': 'Path type', 'Posizione': 'Position', 'Misure': 'Size',
  'L|misura': 'W', 'P|misura': 'D', 'Rotazione': 'Rotation', 'Forma': 'Shape', 'Disegnata a mano': 'Hand-drawn', 'Linea curva': 'Curved line', 'Lunghezza {0} m': 'Length {0} m', 'Tipo di scala': 'Stairs type', 'Fine': 'End', 'Livello di inizio': 'Start level', 'Livello di fine': 'End level',
  'Tipo di punto': 'Marker type', 'Tipo di porta o apertura': 'Door or opening type', 'Da terra': 'From floor', 'Ci si può passare': 'Can be passed through', 'Apri dall’altro lato': 'Open on the other side', 'Cardini a destra': 'Hinges on the right', 'Dimensione': 'Size',
  'Angoli curvi': 'Curved corners', 'Raggio': 'Radius',

  /* Asset */
  '“{0}” non è nella libreria: scegli un asset dall’elenco.': '“{0}” is not in the library: choose an asset from the list.', 'Nessun asset': 'No asset', 'Nuovo asset': 'New asset', ', oppure importalo da Unreal in Asset di gioco': ', or import it from Unreal in Game assets',
  'Scrivi il nome completo di un asset per aggiungerlo{0}.': 'Type the full name of an asset to add it{0}.', 'Altri {0} non mostrati: usa la ricerca per trovarli.': '{0} more not shown: use the search to find them.',
  'Aggiungi i nomi completi degli asset, poi richiamali nelle annotazioni con @ e il tag. Nell’esportazione compare il nome completo.': 'Add the full names of your assets, then reference them in notes with @ and the tag. Exports show the full name.',
  'Un nome completo per riga, es. SM_Crypt_Wall_Broken_01': 'One full name per line, e.g. SM_Crypt_Wall_Broken_01', 'Nuovi asset, uno per riga': 'New assets, one per line', 'File .uasset e .umap, elenchi .txt, tabelle .csv e .json': '.uasset and .umap files, .txt lists, .csv and .json tables',
  'Importa file Unreal…': 'Import Unreal files…', 'La cartella Content del progetto, o una sua sottocartella': 'The project’s Content folder, or one of its subfolders', 'Importa cartella Unreal…': 'Import Unreal folder…', 'Filtra gli asset': 'Filter assets', 'Cerca asset': 'Search assets',
  'Sostituisci testo…': 'Replace text…', 'Dove sostituire': 'Where to replace', 'Nel nome': 'In the name', 'Nel tag': 'In the tag', 'Trova, es. SM_Old_': 'Find, e.g. SM_Old_', 'Testo da trovare': 'Text to find', 'Sostituisci con': 'Replace with', 'Testo sostitutivo': 'Replacement text', 'Applica': 'Apply',
  '1 selezionato': '1 selected', '{0} selezionati': '{0} selected', 'Seleziona tutti ({0})': 'Select all ({0})', 'Seleziona tutti': 'Select all', 'Elimina {0} asset': 'Delete assets ({0})', 'Tutti ({0})': 'All ({0})', 'Non usati ({0})': 'Unused ({0})', 'Senza prefisso': 'No prefix',
  '1 uso': '1 use', ' usi': ' uses', 'Seleziona {0}': 'Select {0}', 'Nome completo': 'Full name', 'Rimuovi dalla libreria': 'Remove from the library', 'Rimuovi {0}': 'Remove {0}', 'Nessun asset trovato.': 'No assets found.', 'La libreria è vuota.': 'The library is empty.',
  'Importa 1 asset': 'Import 1 asset', 'Importa {0} asset': 'Import {0} assets', ' File non leggibili: {0}.': ' Unreadable files: {0}.', 'Tutti gli asset trovati sono già in libreria.': 'All the assets found are already in the library.', 'Nessun asset di Unreal trovato.': 'No Unreal assets found.',
  '1 asset nuovo trovato': '1 new asset found', '{0} asset nuovi trovati': '{0} new assets found', ', {0} già in libreria': ', {0} already in the library', '. Filtra per prefisso o per nome e importa quelli che ti servono.': '. Filter by prefix or name and import the ones you need.',
  'Prefisso': 'Prefix', 'Cerca per nome o cartella': 'Search by name or folder', 'Cerca tra gli asset trovati': 'Search the assets found', 'Lettura in corso…': 'Reading…', '“{0}” rimosso': '“{0}” removed', '{0} asset rimossi': '{0} assets removed',
  ': nelle annotazioni resta il nome completo.': ': the full name stays in the notes.', 'Esiste già un asset con questo nome.': 'An asset with this name already exists.', 'Il nome completo non può essere vuoto.': 'The full name cannot be empty.', 'Nome aggiornato.': 'Name updated.',
  'Tag aggiornato in @{0}, anche nelle annotazioni.': 'Tag changed to @{0}, in the notes too.', '1 asset importato da Unreal.': '1 asset imported from Unreal.', '{0} asset importati da Unreal.': '{0} assets imported from Unreal.', '1 asset aggiunto.': '1 asset added.', '{0} asset aggiunti.': '{0} assets added.',
  'Nessun nuovo asset da aggiungere.': 'No new assets to add.', 'Modifica annullata.': 'Change undone.', ' {0} lasciati com’erano: il risultato è vuoto o già usato.': ' {0} left unchanged: the result is empty or already in use.', 'Scrivi il testo da trovare.': 'Type the text to find.',
  '1 asset aggiornato.': '1 asset updated.', '{0} asset aggiornati.': '{0} assets updated.', 'Nessun asset aggiornato.': 'No assets updated.', ' Il testo non compare tra quelli selezionati.': ' The text does not appear in the selected ones.',

  /* Finestra di esportazione, scorciatoie, impostazioni */
  'Esporta mappa': 'Export map', 'Vista esplosa': 'Exploded view', 'Risoluzione': 'Resolution', 'Normale': 'Standard', 'Alta (2×)': 'High (2×)', 'Stampa (4×)': 'Print (4×)', 'Codici delle stanze': 'Room codes', 'Titolo, legenda e scala': 'Title, legend and scale', 'Sfondo trasparente': 'Transparent background',
  'Immagine': 'Image', 'Contenuto': 'Content', 'Anteprima': 'Preview', 'Immagine in anteprima': 'Previewed image',
  'Il pacchetto contiene le immagini PNG, un documento con tutte le annotazioni e i nomi completi degli asset, un file di testo per ogni stanza e la mappa riapribile in Dedalo.': 'The package contains the PNG images, a document with all notes and full asset names, a text file for each room, and the map file you can reopen in Dedalo.',
  'Solo questa immagine': 'This image only', 'Scarica pacchetto ZIP': 'Download ZIP package', 'Scegli almeno un livello.': 'Choose at least one level.', 'Immagine pronta.': 'Image ready.', 'Immagine {0} di {1}…': 'Image {0} of {1}…', 'Pacchetto pronto.': 'Package ready.', 'Esportazione non riuscita: ': 'Export failed: ',
  'Immagine troppo grande: riduci la risoluzione.': 'Image too large: lower the resolution.', 'Pianta / Esploso': 'Plan / Exploded', 'Livello sopra / sotto': 'Level above / below', 'Senza aggancio': 'Without snapping', 'Proporzioni, angoli a 45°': 'Proportions, 45° angles',
  'Dirama o curva un corridoio': 'Branch or curve a corridor', 'Copia, incolla': 'Copy, paste', 'Annulla, ripeti': 'Undo, redo', 'Tagga un asset': 'Tag an asset',
  'Le mappe si salvano da sole in questo browser. Usa “Salva file” per conservarne una copia o spostarla su un altro computer.': 'Maps are saved automatically in this browser. Use “Save file” to keep a copy or move it to another computer.',
  'Impostazioni': 'Settings', 'Impostazioni…': 'Settings…', 'Lingua': 'Language', 'Automatica ({0})': 'Automatic ({0})', 'Automatica segue la lingua del sistema. I nomi e i testi già scritti nelle mappe non cambiano.': 'Automatic follows the system language. Names and text already written in your maps do not change.',

  /* Documenti esportati */
  'Livello {0}': 'Level {0}', '## Asset\n\n| Nome completo | Tag | Usato in |\n| --- | --- | --- |\n{0}\n\n': '## Assets\n\n| Full name | Tag | Used in |\n| --- | --- | --- |\n{0}\n\n', 'tag: {0}': 'tags: {0}', 'lunghezza {0} m, larghezza {1} m': 'length {0} m, width {1} m',
  'Stanza {0}': '{0} room', 'disegnata a mano': 'Hand-drawn', 'Dimensioni': 'Dimensions', 'Ambientazione': 'Setting', 'Collegamenti': 'Connections', ' (tramite {0})': ' (via {0})', 'Terreno': 'Terrain', '**Punti sulla mappa**\n\n{0}\n\n': '**Markers on the map**\n\n{0}\n\n', '**Asset**\n\n{0}\n\n': '**Assets**\n\n{0}\n\n',
  'livello': 'level', 'livelli': 'levels', '# {0}\n\n{1} {2}, {3} stanze, {4} corridoi, {5} scale, {6} punti.\n\n': '# {0}\n\n{1} {2}. Rooms: {3}, corridors: {4}, stairs: {5}, markers: {6}.\n\n', '![Vista esplosa]({0})\n\n': '![Exploded view]({0})\n\n', '## Livello {0} — {1}\n\n': '## Level {0} — {1}\n\n',
  '_Nessuna stanza su questo livello._\n\n': '_No rooms on this level._\n\n', '### Scale e passaggi verticali\n\n': '### Stairs and vertical passages\n\n', '### Punti fuori dalle stanze\n\n{0}\n\n': '### Markers outside rooms\n\n{0}\n\n', '### Porte, aperture e muri annotati\n\n{0}\n\n': '### Annotated doors, openings and walls\n\n{0}\n\n',
  '### Terreno e tracciati\n\n{0}\n\n': '### Terrain and paths\n\n{0}\n\n', 'mappa/{0}-{1}.png': 'map/{0}-{1}.png', 'mappa/vista-esplosa.png': 'map/exploded-view.png', 'vista-esplosa': 'exploded-view', 'annotazioni.md': 'notes.md', '{0}stanze/{1}-{2}.md': '{0}rooms/{1}-{2}.md',

  /* Mappa di esempio */
  'Cripta di San Vito': 'Crypt of Saint Vitus', 'Cappella': 'Chapel', 'Caverne': 'Caves', 'Navata': 'Nave', 'Panche rovesciate e vetrate infrante. La luce della luna indica l’altare.': 'Overturned pews and shattered stained glass. Moonlight points to the altar.',
  'Accolito': 'Acolyte', 'pattugliano in cerchio': 'patrol in a circle', 'Candela benedetta': 'Blessed candle', 'introduzione, stealth': 'introduction, stealth', 'Dietro l’altare si apre la scala per la cripta.': 'Behind the altar, stairs lead down to the crypt.', 'Sagrestia': 'Sacristy',
  'Chiave della cripta': 'Crypt key', 'nel cassetto della scrivania': 'in the desk drawer', 'Campanile': 'Bell tower', 'Punto panoramico, scorciatoia sbloccabile.': 'Vantage point, unlockable shortcut.', 'Passaggio est': 'East passage', 'Passaggio ovest': 'West passage', 'Portone': 'Main door',
  'Varco absidale': 'Apse doorway', 'Ingresso': 'Entrance', 'Altare': 'Altar', 'Accolito capo': 'Head acolyte', 'Campana': 'Bell', 'Ossario': 'Ossuary', 'Teschi impilati fino al soffitto.': 'Skulls stacked to the ceiling.', 'Scheletro': 'Skeleton', 'si rialzano dopo 20 secondi': 'rise again after 20 seconds',
  'Sala dei sarcofagi': 'Hall of sarcophagi', 'Quattro sarcofagi, uno è vuoto e nasconde una leva.': 'Four sarcophagi; one is empty and hides a lever.', 'Cavaliere caduto': 'Fallen knight', 'miniboss': 'miniboss', 'Leva del sarcofago': 'Sarcophagus lever', 'apre il passaggio segreto': 'opens the secret passage',
  'puzzle, combattimento': 'puzzle, combat', 'Cappella murata': 'Walled-up chapel', 'Reliquiario': 'Reliquary', 'raro': 'rare', 'Galleria': 'Gallery', 'Cunicolo': 'Tunnel', 'Leva': 'Lever', 'Lame a scatto': 'Spring blades', 'Lago sotterraneo': 'Underground lake',
  'Acqua bassa, rallenta il movimento. Eco costante.': 'Shallow water, slows movement. Constant echo.', 'Larva cieca': 'Blind larva', 'Tana': 'Den', 'Madre delle larve': 'Mother of larvae', 'boss finale': 'final boss', 'Fenditura': 'Fissure', 'Riva': 'Shore', 'Sbocco': 'Way out', 'Relitto': 'Wreck',
  'Acqua bassa': 'Shallow water', 'Profonda 40 cm, rallenta il movimento.': '40 cm deep, slows movement.', 'Strada del sagrato': 'Churchyard road', 'Sentiero della riva': 'Shore trail', 'Scala dell’abside': 'Apse stairs', 'Pozzo': 'Well',

  /* Progetti, grafo, classi e generazione */
  'probabilità {0}%': 'probability {0}%', 'quantità {0}': 'quantity {0}', 'quantità da {0} a {1}': 'quantity {0} to {1}', 'possibili: {0}': 'possible: {0}', 'Classe': 'Class', 'Blocchi': 'Blocks', 'Origine': 'Origin',
  'generata, seme {0}': 'generated, seed {0}', 'progetto.md': 'project.md', 'tutte': 'all', 'propria': 'own', 'ereditata da {0}': 'inherited from {0}', 'predefinita': 'default', 'Parametro': 'Parameter', 'Regole delle stanze': 'Room rules',
  'Presenza': 'Presence', 'Peso': 'Weight', 'Minimo': 'Minimum', 'Massimo': 'Maximum', 'Nemici ×': 'Enemies ×', 'Sottoclassi': 'Subclasses', 'sì': 'yes', 'no': 'no', 'Nodo': 'Node', 'Partenza': 'Start', 'livello generato': 'generated level',
  'mappa unica': 'unique map', 'classe di livello': 'level class', 'Da': 'From', 'A': 'To', 'Direzione': 'Direction', 'Probabilità': 'Probability', 'solo andata': 'one way', 'andata e ritorno': 'both ways', 'Progetto': 'Project',
  'Progetto procedurale': 'Procedural project', 'Progetto open world': 'Open world project', 'mappe: {0}': 'maps: {0}', 'Mappa dei collegamenti': 'Connection map', 'Classi di livello': 'Level classes', 'Classi di stanza': 'Room classes',
  'Stanze della galleria': 'Gallery rooms', 'Punti di spawn': 'Spawn points', 'generata': 'generated', 'disegnata': 'drawn', 'Seme {0}': 'Seed {0}', 'grafo.png': 'graph.png', 'galleria': 'gallery', 'mappe': 'maps',
  'Il file non è una mappa o un progetto di Dedalo.': 'This file is not a Dedalo map or project.', 'Set': 'Set',

  /* Contenuto dei template */
  'Ragno': 'Spider', 'Larva': 'Larva', 'Teschio volante': 'Flying skull', 'Stanza comune': 'Common room', 'Moneta': 'Coin', 'Sala grande': 'Great hall', 'Sala delle spine': 'Spike hall', 'Tesoro': 'Treasure', 'Reliquia': 'Relic',
  'Negozio': 'Shop', 'Merce': 'Goods', 'Stanza segreta': 'Secret room', 'Bomba': 'Bomb', 'Tana del boss': 'Boss lair', 'Guardiano': 'Guardian', 'Sotterraneo': 'Basement', 'Profondità|classe': 'Depths', 'Profondità': 'Depth',
  'Cripta nascosta': 'Hidden crypt', 'Passaggio nascosto': 'Hidden passage', 'Quattro pilastri': 'Four pillars', 'Isola centrale': 'Central island', 'Corridoio di spine': 'Spike corridor', 'Altare del tesoro': 'Treasure altar',
  'Reliquia maledetta': 'Cursed relic', 'Spettro': 'Specter', 'Sala della cripta': 'Crypt hall', 'Scala d’ingresso': 'Entrance stairs', 'Camera funeraria': 'Burial chamber', 'Cella murata': 'Walled-up cell', 'Catacombe': 'Catacombs',
  'Fantasma': 'Ghost', 'Bambola': 'Doll', 'Stanza della casa': 'House room', 'Salone': 'Parlor', 'Disimpegno': 'Hallway', 'Coltello': 'Knife', 'Fiammiferi': 'Matches', 'Cucina abbandonata': 'Abandoned kitchen', 'Dispensa': 'Pantry',
  'Provviste': 'Supplies', 'Camera da letto': 'Bedroom', 'Diario': 'Diary', 'Bagno': 'Bathroom', 'Stanza proibita': 'Forbidden room', 'Padrone di casa': 'Master of the house', 'Piano della casa': 'House floor',
  'Chiave arrugginita': 'Rusty key', 'Cantina': 'Cellar',

  /* Generazione */
  'La classe non elenca stanze: uso tutte quelle del progetto.': 'The class lists no rooms: using all the rooms in the project.', 'Le regole permettono solo {0} stanze su {1}.': 'The rules allow only {0} of {1} rooms.',
  'Non ho trovato posto per: {0}. Controlla vicini ammessi e uscite massime.': 'No place found for: {0}. Check allowed neighbors and maximum exits.', 'In “{0}” gli ostacoli chiudono un’uscita.': 'In “{0}” obstacles block an exit.',
  'Set {0}': 'Set {0}', 'Eliminare il progetto?': 'Delete this project?',
  '“{0}” verrà rimosso con tutte le sue mappe. L\'operazione non si può annullare; i file già salvati o esportati restano.': '“{0}” will be removed with all its maps. This cannot be undone; files you already saved or exported are kept.',
  'Elimina progetto': 'Delete project', 'File del progetto pronto.': 'Project file ready.', 'Trascina per riempire le caselle, clic su un blocco per toglierlo': 'Drag to fill cells, click a block to remove it',
  'Nuovo progetto…': 'New project…', 'Aggiungi una mappa al progetto': 'Add a map to the project', 'Esporta tutto il progetto': 'Export the whole project', 'Progetti chiusi': 'Closed projects',
  'Questo progetto non è più disponibile.': 'This project is no longer available.', 'Tipo di blocco': 'Block type', 'Torna al progetto': 'Back to the project',

  /* Scelta iniziale */
  'Che mappa vuoi': 'What map will you', 'costruire?': 'build?', 'Open world': 'Open world',
  'Disegni ogni mappa a mano, con piani, stanze e percorsi, e le colleghi in un mondo.': 'Draw every map by hand, with floors, rooms and paths, and connect them into a world.', 'Crea mappa': 'Create map', 'Procedurale': 'Procedural',
  'Punto di partenza': 'Starting point', 'Crea progetto': 'Create project', 'Continua': 'Continue', 'Oppure': 'Or',

  /* Viste */
  'Grafo': 'Graph', 'Classi': 'Classes', 'Editor': 'Editor', 'Apri una stanza o un livello dalla galleria': 'Open a room or a level from the gallery', 'Rinomina il progetto': 'Rename the project', 'Nome del progetto': 'Project name',
  'Un progetto open world ha almeno una mappa.': 'An open world project has at least one map.', 'Che cosa mostra il grafo': 'What the graph shows', 'Piani: {0}': 'Floors: {0}', 'Mappa unica': 'Unique map',
  'Classe · {0} livelli': 'Class · {0} levels', 'Trascina su un altro nodo per collegarlo': 'Drag onto another node to connect it', 'Aggiungi nodo': 'Add node', 'Aggiungi mappa': 'Add map', 'Disponi': 'Arrange',
  'Genera set di livelli': 'Generate level set', 'Il grafo è vuoto. Aggiungi un nodo per iniziare.': 'The graph is empty. Add a node to get started.', 'Livello generato': 'Generated level', 'Classe di livello': 'Level class',
  'Livelli minimi': 'Minimum levels', 'Livelli massimi': 'Maximum levels', 'Apri': 'Open', 'Modifica la classe': 'Edit the class', 'Nessun collegamento.': 'No connections.', 'Collega a…': 'Connect to…', 'Punto in {0}': 'Point in {0}',
  'Non indicato': 'Not set', 'Collegamento': 'Connection', 'Es. Botola': 'E.g. Trapdoor', 'Andata e ritorno': 'Both ways', 'Solo andata': 'One way', 'Probabilità (%)': 'Probability (%)', 'Inverti': 'Reverse', 'Livelli: {0}': 'Levels: {0}',
  'Rigenera': 'Regenerate', 'Doppio clic su un livello per aprirlo nell’editor.': 'Double-click a level to open it in the editor.', 'Note sul progetto': 'Project notes', 'Come funziona': 'How it works',
  'Ogni nodo è una classe di livello o una mappa unica. Trascina il punto sul bordo destro di un nodo verso un altro per collegarli, poi genera il set.': 'Each node is a level class or a unique map. Drag the dot on a node’s right edge onto another node to connect them, then generate the set.',
  'Ogni nodo è una mappa. Trascina il punto sul bordo destro di un nodo verso un altro per collegarli; doppio clic per aprire una mappa.': 'Each node is a map. Drag the dot on a node’s right edge onto another node to connect them; double-click to open a map.',
  'Mappe uniche': 'Unique maps', 'Nuova mappa unica': 'New unique map', 'Copia da un altro progetto': 'Copy from another project', 'Seme': 'Seed', 'Altro seme': 'Another seed', 'Estrai subito nemici e oggetti': 'Roll enemies and items now',
  'Senza spunta restano i punti di spawn con le loro probabilità, da risolvere nel gioco.': 'When unchecked, spawn points keep their probabilities, to be resolved in the game.', 'Genera': 'Generate',
  'Generazione completata con avvisi': 'Generation finished with warnings', 'Ho capito': 'Got it', 'Aggiungi almeno un nodo al grafo.': 'Add at least one node to the graph.', 'Genera un set di livelli': 'Generate a level set',
  'Percorre il grafo e crea un livello per ogni classe, con gli stessi collegamenti. Le mappe uniche restano come le hai disegnate.': 'Follows the graph and creates a level for each class, with the same connections. Unique maps stay as you drew them.',
  'Livelli generati: {0}.': 'Levels generated: {0}.', 'Crea prima una classe di stanza.': 'Create a room class first.', 'Genera stanze per la galleria': 'Generate rooms for the gallery', 'Quante': 'How many',
  'Stanze aggiunte alla galleria: {0}.': 'Rooms added to the gallery: {0}.', 'Crea prima una classe di livello.': 'Create a level class first.', 'Genera livelli': 'Generate levels', 'Quanti': 'How many',

  /* Classi */
  'Aspetto e posizione': 'Look and position', 'Interno': 'Interior', 'Nemici e oggetti': 'Enemies and items', 'Struttura': 'Structure', 'Stanze del livello': 'Rooms in the level', 'Nuova classe': 'New class',
  'Nuova classe di stanza': 'New room class', 'Nuova classe di livello': 'New level class', 'Nessuna classe.': 'No classes.', 'Casella dei livelli a caselle': 'Cell size for grid levels',
  'Una stanza 1x1 occupa una casella.': 'A 1x1 room takes up one cell.', 'Aggiungi da un template': 'Add from a template', 'Crea una classe per iniziare.': 'Create a class to get started.', 'Esempio': 'Example',
  'Altro esempio': 'Another example', 'Esempio generato dalla classe': 'Example generated from the class', 'Genera stanze…': 'Generate rooms…', 'Genera livelli…': 'Generate levels…', 'Disegna una stanza': 'Draw a room',
  'Regole proprie': 'Own rules', 'Regole ereditate': 'Inherited rules', 'Torna al valore ereditato': 'Back to the inherited value', 'Torna al valore predefinito': 'Back to the default value', 'Ripristina {0}': 'Reset {0}',
  'da {0}': 'from {0}', 'Nome della classe': 'Class name', 'Crea sottoclasse': 'Create subclass', 'Eredita da': 'Inherits from', 'Nessuna classe': 'No class', 'Sottoclassi che ereditano: {0}': 'Inheriting subclasses: {0}',
  'Descrizione, atmosfera, note di design': 'Description, mood, design notes', 'Nessuna scelta: può stare accanto a tutte.': 'None selected: it can sit next to any room.', 'Facoltativo': 'Optional', 'Aggiungi nemico': 'Add enemy',
  'Prob. %': 'Chance %', 'Aggiungi oggetto': 'Add item', 'Presenza %': 'Presence %', 'Dalla classe: {0}': 'From the class: {0}', 'Usa anche le sottoclassi': 'Use subclasses too', 'Torna ai vicini della classe': 'Back to the class neighbors',
  'Apri la classe {0}': 'Open the {0} class', 'Aggiungi una classe di stanza': 'Add a room class', 'Aggiungi una classe di stanza…': 'Add a room class…', 'Nuova stanza': 'New room', 'Nuovo livello': 'New level',
  'Serve almeno una scelta.': 'At least one option is required.', 'Riempi le caselle con rocce, fosse e spine. Adatta a tutti i livelli.': 'Fill the cells with rocks, pits and spikes. Works in every level.',
  'Muri, forme ed elementi dove vuoi. Solo per i livelli liberi.': 'Walls, shapes and elements anywhere. For freeform levels only.', 'Disegna': 'Draw',

  /* Galleria */
  'Stanze': 'Rooms', 'Stanze nei livelli': 'Rooms in levels', 'Numero di stanze': 'Number of rooms', 'Nessun gruppo': 'No grouping', 'Senza classe': 'No class', 'In nessun livello': 'In no level', 'Generate': 'Generated',
  'Disegnate': 'Drawn', 'Libere': 'Anywhere', 'Dalla galleria': 'From the gallery', 'Fuori dai set': 'Outside sets', 'Generati': 'Generated', 'Che cosa mostrare': 'What to show', 'Filtra per classe': 'Filter by class',
  'Tutte le classi': 'All classes', 'Raggruppa per': 'Group by', 'Nessun risultato.': 'No results.', 'Le stanze compaiono qui dopo aver generato un livello.': 'Rooms appear here after you generate a level.',
  'Nessun livello. Generane uno da una classe o disegna una mappa unica.': 'No levels. Generate one from a class or draw a unique map.',
  'Nessuna stanza. Disegnane una o falla generare da una classe.': 'No rooms. Draw one or generate it from a class.', 'Assegna una classe': 'Assign a class', 'Assegna una classe…': 'Assign a class…', 'Salva in galleria': 'Save to gallery',
  'Deseleziona': 'Deselect', 'Classe assegnata.': 'Class assigned.', 'Apri nell’editor': 'Open in the editor', 'Aggiungi al grafo come mappa unica': 'Add to the graph as a unique map', 'Nodo aggiunto al grafo.': 'Node added to the graph.',
  '{0} variante': '{0} variant', 'Template “{0}” aggiunto.': 'Template “{0}” added.',
  'È la partenza perché nessun collegamento ci arriva. Indica un altro nodo per cambiarla.': 'This is the start because no connection leads here. Mark another node to change it.',

  /* Nell'editor */
  'Stanza della galleria': 'Gallery room', 'Nel progetto': 'In the project', 'Apri la classe': 'Open the class',
  'Le porte sul contorno indicano dove la stanza può collegarsi. Senza porte, ovunque.': 'Doors on the outline mark where the room can connect. With no doors, anywhere.', 'Classe della stanza': 'Room class', 'Spawn': 'Spawn',
  'Probabilità di spawn': 'Spawn probability', 'Quantità minima': 'Minimum quantity', 'Quantità massima': 'Maximum quantity', 'Nemici possibili': 'Possible enemies', 'Oggetti possibili': 'Possible items',
  'Aggiungi un nemico possibile': 'Add a possible enemy', 'Aggiungi un oggetto possibile': 'Add a possible item',
  'Aggiungi almeno una voce: a ogni spawn ne viene estratta una, in base al peso.': 'Add at least one entry: each spawn draws one of them, based on weight.', '“{0}” salvata in galleria.': '“{0}” saved to the gallery.',
  'Livello rigenerato.': 'Level regenerated.', 'Rigenerato con il seme {0}.': 'Regenerated with seed {0}.',
  'Il pacchetto contiene il documento del progetto con grafo, classi, regole e probabilità, una cartella per ogni mappa con immagini e annotazioni, e il file riapribile in Dedalo.': 'The package contains the project document with graph, classes, rules and probabilities, a folder for each map with images and notes, and the file you can reopen in Dedalo.',
  'Mappa {0} di {1}…': 'Map {0} of {1}…', 'Progetti aperti': 'Open projects', 'Nuovo progetto': 'New project', 'Viste del progetto': 'Project views', 'Blocco a caselle': 'Grid block', 'Spawn nemici': 'Enemy spawn',
  'Spawn oggetti': 'Item spawn', 'Blocco': 'Block',

  /* Parametri delle classi */
  'Ovunque': 'Anywhere', 'All’inizio': 'At the start', 'Alla fine': 'At the end', 'Nei vicoli ciechi': 'In dead ends', 'A caselle': 'Grid', 'Posizione nel livello': 'Position in the level',
  'Stanze vicine ammesse': 'Allowed neighboring rooms', 'Uscite massime': 'Maximum exits', 'Tipo di porta': 'Door type', 'Ingombro a caselle': 'Grid footprint', 'Forme nei livelli liberi': 'Shapes in freeform levels',
  'Larghezza minima': 'Minimum width', 'Larghezza massima': 'Maximum width', 'Profondità minima': 'Minimum depth', 'Profondità massima': 'Maximum depth', 'Uso delle stanze disegnate (%)': 'Use of drawn rooms (%)',
  'Interno generato': 'Generated interior', 'Densità degli ostacoli (%)': 'Obstacle density (%)', 'Ostacoli': 'Obstacles', 'Nemici minimi': 'Minimum enemies', 'Nemici massimi': 'Maximum enemies', 'Disposizione': 'Layout',
  'Stanze minime': 'Minimum rooms', 'Stanze massime': 'Maximum rooms', 'Ramificazione (%)': 'Branching (%)', 'Percorsi ad anello (%)': 'Loops (%)', 'Corridoio minimo': 'Minimum corridor', 'Corridoio massimo': 'Maximum corridor',
  'Larghezza dei corridoi': 'Corridor width', 'Moltiplicatore dei nemici': 'Enemy multiplier', 'Muro pieno': 'Solid wall', 'Roccia': 'Rock', 'Cassa': 'Crate', 'Fossa': 'Pit', 'Spine': 'Spikes', 'Da zero': 'From scratch',
  'Una classe di stanza e una di livello da cui partire.': 'One room class and one level class to start from.', 'Sotterranei a stanze': 'Room dungeon',
  'Stanze a caselle collegate da porte: tesoro, negozio, stanza segreta e boss in fondo.': 'Grid rooms connected by doors: treasure, shop, secret room and a boss at the end.', 'Cripta con corridoi': 'Crypt with corridors',
  'Stanze libere di forme diverse unite da corridoi, con cappelle e una camera funeraria.': 'Freeform rooms of different shapes joined by corridors, with chapels and a burial chamber.', 'Casa infestata': 'Haunted house',
  'Stanze che scelgono i vicini: la dispensa sta solo accanto alla cucina, il bagno accanto alla camera.': 'Rooms that choose their neighbors: the pantry only sits next to the kitchen, the bathroom next to the bedroom.'
} };

/* 'auto' segue il sistema, se la sua lingua è disponibile; altrimenti inglese. */
const autoLang = () => { const l = (navigator.language || 'it').slice(0, 2).toLowerCase(); return LANGS[l] ? l : 'en'; };
/* Si parte in inglese, qualunque sia il sistema. Si salva solo la lingua scelta in Impostazioni. */
let langPref = 'en', LANG; try { const l = localStorage.getItem(LANG_KEY); if (LANGS[l] || l === 'auto') langPref = l; } catch { /* memoria non disponibile */ }
function setLang(pref, save = true) {
  langPref = LANGS[pref] ? pref : 'auto'; LANG = langPref === 'auto' ? autoLang() : langPref;
  if (save) try { localStorage.setItem(LANG_KEY, langPref); } catch { /* vale fino alla chiusura */ }
}
setLang(langPref, false);
const textOf = s => { const k = typeof s === 'string' ? s : s.reduce((a, x, i) => `${a}{${i - 1}}${x}`); return (DICT[LANG]?.[k] ?? k).replace(/\|[a-z]+$/, ''); };
const fillIn = (t, v) => v.length ? t.replace(/\{(\d)\}/g, (_, i) => v[i]) : t;
/* Nei progetti procedurali “Livello” è il livello di gioco (il floor): i livelli sovrapposti di una mappa si chiamano allora “Piani”. */
let storeys = false; const setStoreys = on => { storeys = on; };
const STOREYS = { it: [[/livell(?=[oi])/g, 'pian'], [/Livell(?=[oi])/g, 'Pian']], en: [[/level(?=s?\b)/g, 'floor'], [/Level(?=s?\b)/g, 'Floor']] };
const tr = (s, ...v) => fillIn(storeys ? (STOREYS[LANG] || []).reduce((t, [a, b]) => t.replace(a, b), textOf(s)) : textOf(s), v);
/* Come tr, ma “Livello” resta sempre il livello di gioco: per grafo, classi, galleria e generazione. */
const tw = (s, ...v) => fillIn(textOf(s), v);
/* Rende traducibili le proprietà di un oggetto che contengono testo italiano. */
function localized(o, props, f = tr) { for (const p of props) if (p in o) { const it = o[p]; Object.defineProperty(o, p, { get: () => f(it), enumerable: true }); } }
/* Minuscolo dentro una frase italiana; in inglese quelle etichette aprono la frase. */
const low = s => LANG === 'it' ? s.toLowerCase() : s;
const DECIMAL = () => LANG === 'it' ? ',' : '.';
