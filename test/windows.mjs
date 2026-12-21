// Collauda il vero Dedalo.exe: avvio, scorciatoie, salvataggio su file, memoria tra un avvio e l'altro.
// Uso (Windows, Node 22+): node test/windows.mjs dist/Dedalo.exe
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { connect, until } from './cdp.mjs';

const exe = resolve(process.argv[2]), out = resolve('test/output'), ORIGIN = 'https://dedalo.invalid/';
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
// Se il collaudo gira da amministratore WebView2 ignora la variabile: serve la chiave di registro impostata in build.yml.
const PORT = 9333, start = () => spawn(exe, [], { stdio: 'inherit', env: { ...process.env, WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${PORT}` } });
const ended = p => until('chiusura dell’app', () => p.exitCode !== null, 30000);
const quit = async p => { execFileSync('taskkill', ['/PID', String(p.pid)]); await ended(p); }; // chiusura normale, come dalla X
const ok = s => console.log('OK  ' + s);
const running = [];
try {
  let app = start(); running.push(app); let page = await connect(PORT, ORIGIN);
  // Il collaudo parte da zero e in italiano, qualunque sia la lingua del computer.
  await page.run(`setLang('it'); drawChrome(); { const p = demoProject(); saveProject(p); openProject(p); }`);
  assert.equal(await page.run('document.title'), 'Cripta di San Vito — Dedalo');
  assert.equal(await page.run('P().name'), 'Cripta di San Vito'); ok('avvio con la mappa di esempio');
  assert.equal(await page.run(`$('#redo').title`), 'Ripeti (Ctrl+Maiusc+Z)'); ok('scorciatoie di Windows');
  await page.run(`setLang('en'); drawChrome(); refresh()`); assert.equal(await page.run(`$('#redo').title`), 'Redo (Ctrl+Shift+Z)'); await page.run(`setLang('it'); drawChrome(); refresh()`); ok('cambio di lingua');
  assert.equal(await page.run(`fetch('/js/assente.js').then(r => r.status)`), 404); ok('risorse incorporate');
  writeFileSync(`${out}/pianta.png`, await page.shot());
  await page.run(`setMode('iso')`); writeFileSync(`${out}/esploso.png`, await page.shot());

  const second = start(); await ended(second); assert.equal(second.exitCode, 0); assert.equal(app.exitCode, null); ok('una sola istanza');

  const file = `${out}\\mappa.dedalo.json`; await page.run('saveFile()', true);
  execFileSync('powershell', ['-NoProfile', '-Command', `
    Add-Type -AssemblyName System.Windows.Forms, UIAutomationClient, UIAutomationTypes
    $A = [Windows.Automation.AutomationElement]; $T = [Windows.Automation.TreeScope]
    $c = New-Object Windows.Automation.PropertyCondition($A::ClassNameProperty, '#32770')
    for ($i = 0; $i -lt 60; $i++) { $d = $A::RootElement.FindFirst($T::Descendants, $c); if ($d) { break }; Start-Sleep -Milliseconds 500 }
    if (-not $d) { throw 'La finestra di salvataggio non si e aperta' }
    Start-Sleep 2; [Windows.Forms.SendKeys]::SendWait('^a' + '${file}' + '{ENTER}')`], { stdio: 'inherit', timeout: 90000 });
  const saved = await until('file salvato', () => existsSync(file) && JSON.parse(readFileSync(file, 'utf8')), 30000);
  assert.equal(saved.name, 'Cripta di San Vito'); assert.equal(saved.levels.length, 3); ok('salvataggio su file');

  await page.run(`P().name = 'Collaudo'; done()`); assert.deepEqual(page.errors, []); page.close(); await quit(app);
  app = start(); running.push(app); page = await connect(PORT, ORIGIN);
  assert.equal(await page.run('P().name'), 'Collaudo'); ok('mappe conservate al riavvio');
  assert.deepEqual(page.errors, []); page.close(); await quit(app); ok('nessun errore');
} catch (e) {
  // Che cosa vedeva l'utente al momento dell'errore
  for (const p of running) console.log(`Dedalo ${p.pid}: codice di uscita ${p.exitCode}`);
  try {
    console.log(execFileSync('powershell', ['-NoProfile', '-Command', `
      Get-Process Dedalo*, msedgewebview2 -ErrorAction SilentlyContinue | Format-Table Id, ProcessName, MainWindowTitle | Out-String
      Get-CimInstance Win32_Process -Filter "Name='msedgewebview2.exe'" | Select-Object -First 1 -ExpandProperty CommandLine
      Get-WinEvent -FilterHashtable @{ LogName='Application'; ProviderName='.NET Runtime','Application Error' } -MaxEvents 3 -ErrorAction SilentlyContinue | Format-List Message | Out-String
      Add-Type -AssemblyName System.Windows.Forms, System.Drawing
      $r = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $b = New-Object Drawing.Bitmap $r.Width, $r.Height
      [Drawing.Graphics]::FromImage($b).CopyFromScreen(0, 0, 0, 0, $b.Size); $b.Save('${out}\\errore.png')`], { encoding: 'utf8', timeout: 30000 }));
  } catch (x) { console.log('Diagnosi non riuscita: ' + x.message); }
  throw e;
} finally { for (const p of running) if (p.exitCode === null) p.kill(); }
process.exit(0);
