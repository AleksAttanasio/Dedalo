// Collegamento minimo a una pagina Chromium (Chrome o WebView2) avviata con --remote-debugging-port.
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function until(what, f, ms = 30000) {
  const end = Date.now() + ms; let last;
  while (Date.now() < end) { try { const v = await f(); if (v) return v; } catch (e) { last = e; } await sleep(250); }
  throw new Error(`Tempo scaduto: ${what}${last ? ` (${last.message})` : ''}`);
}
export async function connect(port, prefix) {
  const t = await until('pagina dell’editor', async () => (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page' && t.url.startsWith(prefix)));
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0; const wait = new Map(), errors = [];
  ws.onmessage = m => {
    const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    const w = wait.get(d.id); if (w) { wait.delete(d.id); d.error ? w[1](new Error(d.error.message)) : w[0](d.result); }
  };
  const send = (method, params = {}) => new Promise((ok, no) => { wait.set(++id, [ok, no]); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (expression, userGesture = false) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value;
  };
  await send('Runtime.enable'); await until('avvio dell’editor', () => run('document.readyState === "complete" && typeof S !== "undefined" && !!S.wui'));
  return { send, run, errors, shot: async () => Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'), close: () => ws.close() };
}
