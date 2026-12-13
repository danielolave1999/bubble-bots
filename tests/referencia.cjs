// Node 22+ · Ejecutar desde la raíz con node tests/referencia.cjs
const fs = require('node:fs');
const path = require('node:path');
const { tmpdir } = require('node:os');
const { pathToFileURL } = require('node:url');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const browser = [process.env.BOTS_BROWSER,
  path.join(process.env.ProgramFiles || '', 'Google/Chrome/Application/chrome.exe'),
  path.join(process.env['ProgramFiles(x86)'] || '', 'Microsoft/Edge/Application/msedge.exe'),
  '/usr/bin/chromium', '/usr/bin/google-chrome'].find(file => file && fs.existsSync(file));
if (!browser) throw Error('Indica la ruta de Chrome o Edge con BOTS_BROWSER.');

// El perfil temporal aísla los récords y los ajustes del jugador.
const dir = fs.mkdtempSync(path.join(tmpdir(), 'bots-test-'));
try {
  const page = path.join(dir, 'referencia.html');
  const base = pathToFileURL(root + path.sep).href;
  const test = fs.readFileSync(path.join(__dirname, 'referencia.js'), 'utf8');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
    .replace('<head>', () => '<head><base href="' + base + '">')
    .replace('</body>', () => '<script>' + test + '</script></body>');
  fs.writeFileSync(page, html);
  const result = spawnSync(browser, ['--headless', '--no-first-run', '--disable-background-networking',
    '--user-data-dir=' + path.join(dir, 'perfil'), '--virtual-time-budget=1500', '--dump-dom', pathToFileURL(page).href],
    { encoding: 'utf8', windowsHide: true, timeout: 60000 });
  if (result.error) throw result.error;
  const log = result.stdout.match(/<pre id="resultado">([\s\S]*?)<\/pre>/)?.[1];
  if (!log || result.status !== 0) throw Error(result.stderr || 'No se recibió el informe.');
  console.log(log);
  if (!log.endsWith('OK')) process.exitCode = 1;
} finally {
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
