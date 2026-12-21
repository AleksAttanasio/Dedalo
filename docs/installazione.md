# Installazione

## Mac

Serve macOS 13 o successivo. La stessa app funziona su Apple Silicon e Intel.

1. Scarica [Dedalo-macOS.zip](https://github.com/AleksAttanasio/Dedalo/releases/latest/download/Dedalo-macOS.zip) e aprilo con un doppio clic.
2. Trascina `Dedalo.app` nella cartella Applicazioni.
3. Apri Dedalo. macOS lo blocca, perché l'app non è autenticata da Apple: chiudi l'avviso.
4. Vai in **Impostazioni di Sistema › Privacy e sicurezza**, scorri fino a **Sicurezza** e premi **Apri comunque**.

La conferma serve solo la prima volta.

## Windows

Serve Windows 10 o 11 a 64 bit. Non c'è nulla da installare: l'app è un solo file.

1. Scarica [Dedalo-Windows.exe](https://github.com/AleksAttanasio/Dedalo/releases/latest/download/Dedalo-Windows.exe) e spostalo dove preferisci.
2. Aprilo con un doppio clic.
3. Se compare «PC protetto da Windows», premi **Ulteriori informazioni**, poi **Esegui comunque**.

Dedalo usa Microsoft Edge WebView2, già presente in Windows 11 e in quasi tutti i Windows 10. Se manca, l'app propone di aprire la pagina di Microsoft per scaricarlo.

## Controllare il file scaricato

Ogni release contiene `SHA256SUMS.txt` con le impronte dei file. Confrontale con quella del file scaricato.

Mac:

```bash
shasum -a 256 ~/Downloads/Dedalo-macOS.zip
```

Windows (PowerShell):

```powershell
Get-FileHash "$HOME\Downloads\Dedalo-Windows.exe"
```

## Aggiornare

Scarica la nuova versione e sostituisci il vecchio file. Le mappe non sono nell'app, quindi restano al loro posto.

## Dove sono le mappe

Dedalo salva da solo a ogni modifica, nei dati dell'app:

| Sistema | Cartella |
| --- | --- |
| Mac | `~/Library/WebKit/local.dedalo.mapeditor` |
| Windows | `%LOCALAPPDATA%\Dedalo` |

Cancellare questa cartella elimina le mappe. Per farne una copia o spostarle su un altro computer usa **Salva file**, che crea un `.dedalo.json` apribile su entrambi i sistemi.
