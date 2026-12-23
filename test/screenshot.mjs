// Rigenera le immagini della documentazione con Chrome: in italiano per le guide, in inglese per il README. Uso: node test/screenshot.mjs [it|en] [percorso di Chrome]
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { connect, sleep } from './cdp.mjs';

const args = process.argv.slice(2), only = ['it', 'en'].includes(args[0]) && args.shift(), chrome = args[0] || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', url = pathToFileURL('index.html').href;
async function capture(lang) { // un profilo nuovo per lingua: così non restano progetti aperti della precedente
  const dir = mkdtempSync(join(tmpdir(), 'dedalo-')), out = lang === 'it' ? 'docs/immagini' : `docs/immagini/${lang}`; mkdirSync(out, { recursive: true });
  const p = spawn(chrome, ['--headless=new', '--remote-debugging-port=9444', `--user-data-dir=${dir}`, '--window-size=1440,900', '--force-device-scale-factor=2', '--hide-scrollbars', '--no-first-run', `--lang=${lang}`, url], { stdio: 'ignore' });
  try {
    const page = await connect(9444, url), shot = async n => { await sleep(600); writeFileSync(`${out}/${n}.png`, await page.shot()); };
    await page.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false });
    await page.run(`setLang('${lang}'); drawChrome(); openProject(demoProject())`); await sleep(500); await page.run('fit(); select([P().els.find(e => e.name === tr`Navata`).id])'); await shot('pianta');
    await page.run(`select([]); setMode('iso')`); await sleep(400); await page.run('fit()'); await shot('esploso');
    await page.run('exportDialog()'); await shot('esporta');
    await page.run(`dlg.close(); showStart()`); await sleep(900); await shot('inizio');
    await page.run(`hideStart(); createProc('rooms'); makeSet(7, 'Set 1')`); await sleep(400); await shot('grafo');
    await page.run(`setView('classes')`); await shot('classi');
    await page.run(`H.tab = 'inst'; setView('gallery')`); await sleep(500); await shot('galleria');
    if (page.errors.length) throw new Error(page.errors.join('\n')); page.close();
  } finally { p.kill(); await sleep(800); rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); }
}
for (const lang of only ? [only] : ['it', 'en']) await capture(lang);
process.exit(0);
