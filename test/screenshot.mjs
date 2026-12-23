// Rigenera le immagini della documentazione con Chrome. Uso: node test/screenshot.mjs [percorso di Chrome]
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { connect, sleep } from './cdp.mjs';

const chrome = process.argv[2] || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', dir = mkdtempSync(join(tmpdir(), 'dedalo-')), url = pathToFileURL('index.html').href;
const p = spawn(chrome, ['--headless=new', '--remote-debugging-port=9444', `--user-data-dir=${dir}`, '--window-size=1440,900', '--force-device-scale-factor=2', '--hide-scrollbars', '--no-first-run', '--lang=it', url], { stdio: 'ignore' });
try {
  const page = await connect(9444, url), shot = async n => { await sleep(600); writeFileSync(`docs/immagini/${n}.png`, await page.shot()); };
  await page.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false });
  await page.run(`setLang('it'); drawChrome(); openProject(demoProject())`); await sleep(500); await page.run(`fit(); select([P().els.find(e => e.name === 'Navata').id])`); await shot('pianta');
  await page.run(`select([]); setMode('iso')`); await sleep(400); await page.run('fit()'); await shot('esploso');
  await page.run('exportDialog()'); await shot('esporta');
  await page.run(`dlg.close(); showStart()`); await sleep(900); await shot('inizio');
  await page.run(`hideStart(); createProc('rooms'); makeSet(7, 'Set 1')`); await sleep(400); await shot('grafo');
  await page.run(`setView('classes')`); await shot('classi');
  await page.run(`H.tab = 'inst'; setView('gallery')`); await sleep(500); await shot('galleria');
  if (page.errors.length) throw new Error(page.errors.join('\n')); page.close();
} finally { p.kill(); await sleep(800); rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); }
process.exit(0);
