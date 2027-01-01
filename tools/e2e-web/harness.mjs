// Base compartilhada por e2e.mjs e touch-targets.mjs: export do app Web real, servidor local, acesso
// administrativo aos emuladores e login sintético. Requisições para fora de 127.0.0.1 são bloqueadas
// e reprovam.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const require = createRequire(import.meta.url);
const PROJECT = 'demo-aferi-e2e';
const PORT = 8097;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const AUTH = `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${PROJECT}`;
export const FIRESTORE = `http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents`;
const TIMEOUT = 15_000;
/** `chromium` ou `webkit`, o motor do Safari e de todo navegador de iPhone. */
export const BROWSER = process.env.E2E_BROWSER ?? 'chromium';
// Sonda de conectividade que o SDK do Firestore dispara quando perde a rede. É a única exceção à
// checagem de requisições externas, e também não sai: nenhum host resolve no Chromium do teste.
const SDK_PROBE = 'https://www.google.com/images/cleardot.gif';
// No Safari, o Firebase Auth baixa isto ao abrir, para o login poder abrir a janela do Google no próprio clique.
const SAFARI_LOGIN = 'https://apis.google.com/js/api.js';

let output;
let server;
let browser;

// ---------- Build e servidor ----------

function exportApp() {
  // Nenhuma EXPO_PUBLIC_* da máquina nem .env.local entra no bundle: só a config fictícia abaixo.
  const inherited = Object.entries(process.env).filter(([name]) => !name.startsWith('EXPO_PUBLIC_'));
  const env = {
    ...Object.fromEntries(inherited),
    EXPO_NO_DOTENV: '1',
    EXPO_NO_TELEMETRY: '1',
    EXPO_OFFLINE: '1',
    EXPO_OVERRIDE_METRO_CONFIG: path.join(here, 'metro.config.js'),
    EXPO_PUBLIC_FIREBASE_API_KEY: 'fixture-api-key',
    EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: `${PROJECT}.invalid`,
    EXPO_PUBLIC_FIREBASE_PROJECT_ID: PROJECT,
    EXPO_PUBLIC_FIREBASE_APP_ID: '1:1234567890:web:0000000000000000',
    EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: '1234567890',
    EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: '1234567890-fixture.apps.googleusercontent.com',
    EXPO_PUBLIC_WEB_PHOTO_ENABLED: 'true',
    EXPO_PUBLIC_WEB_VOICE_ENABLED: 'true',
  };
  const result = spawnSync(process.execPath, [
    require.resolve('expo/bin/cli'), 'export', '-p', 'web', '--output-dir', output,
  ], { cwd: root, env, stdio: ['ignore', 'ignore', 'inherit'] });
  assert.equal(result.status, 0, 'o export Web do e2e deve funcionar');
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png',
  '.json': 'application/json', '.ttf': 'font/ttf',
};

// Os que a Vercel manda em todas as páginas.
const { headers: vercelHeaders } = require('../../vercel.json');
const SITE_HEADERS = Object.fromEntries(vercelHeaders
  .filter(({ source }) => source === '/(.*)')
  .flatMap(({ headers }) => headers.map(({ key, value }) => [key, value])));

/** Serve o app numa porta. O teste que derruba o servidor usa a sua: a outra é de todos. */
export async function serveApp(port) {
  const appServer = createServer(async (request, response) => {
    const pathname = decodeURIComponent(new URL(request.url ?? '/', ORIGIN).pathname);
    // Como o rewrite do vercel.json: rota do app sem extensão devolve o index.html.
    const file = path.join(output, path.extname(pathname) ? pathname : 'index.html');
    try {
      if (!file.startsWith(output + path.sep)) throw new Error('fora-do-export');
      const content = await readFile(file);
      response.writeHead(200, { ...SITE_HEADERS, 'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
      response.end(content);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) => {
    appServer.once('error', reject);
    appServer.listen(port, '127.0.0.1', resolve);
  });
  return {
    origin: `http://127.0.0.1:${port}`,
    stop: () => {
      appServer.close();
      appServer.closeAllConnections();
    },
  };
}

// ---------- Emuladores (acesso administrativo, ignora as rules) ----------

export async function admin(url, init = {}) {
  const response = await fetch(url, {
    ...init,
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
  });
  if (response.status === 404) return null;
  assert.ok(response.ok, `emulador respondeu ${response.status}`);
  return response.json();
}

export const getDocument = documentPath => admin(`${FIRESTORE}/${documentPath}`);
export const listDocuments = async collectionPath => (await admin(`${FIRESTORE}/${collectionPath}`))?.documents ?? [];

export async function findUid(email) {
  const { userInfo = [] } = await admin(`${AUTH}/accounts:query`, { method: 'POST', body: '{}' });
  return userInfo.find(user => user.email === email)?.localId;
}

export const deleteAuthAccount = uid => admin(`${AUTH}/accounts:delete`, { method: 'POST', body: JSON.stringify({ localId: uid }) });

export async function waitUntil(condition, description, timeout = TIMEOUT) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (await condition()) return;
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  assert.fail(`tempo esgotado: ${description}`);
}

// ---------- App ----------

export const button = (page, name) => page.getByRole('button', { name, exact: true });
export const visible = (page, text) => page.getByText(text).filter({ visible: true }).first().waitFor({ timeout: TIMEOUT });
export const openTab = (page, name) => page.getByRole('tab', { name }).click();
// Conta também cópias escondidas (display: none), por isso não usa getByRole.
export const registerForms = page => page.getByLabel('Sistólica', { exact: true });

/** Guarda em `errors` as exceções do app nesta aba. */
export function collectPageErrors(page, errors) {
  page.on('pageerror', error => {
    // O WebKit também anuncia assim cada conexão cortada, ao recarregar ou sem rede: não é exceção do app.
    if (BROWSER !== 'webkit' || !error.message.endsWith('due to access control checks.')) errors.push(error.message);
  });
}

/**
 * Abre um perfil de navegador novo, entra com uma conta sintética e passa por aceite e boas-vindas.
 * `contextOptions` troca opções do contexto do Playwright, como o viewport. `origin` é para quem serve o próprio app.
 * No WebKit do Playwright, `route` não corta os pedidos de uma página com service worker, que o app liga 10 s depois
 * de abrir: ele fica de fora, menos nos testes que o pedem com `serviceWorkers: 'allow'`.
 */
export async function withSignedInPage(name, run, { origin = ORIGIN, ...contextOptions } = {}) {
  const account = { sub: `e2e-${name}`, email: `${name}@example.com`, name: `Conta ${name}` };
  const context = await browser.newContext({ viewport: { width: 412, height: 915 }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', serviceWorkers: BROWSER === 'webkit' ? 'block' : 'allow', ...contextOptions });
  try {
    context.setDefaultTimeout(TIMEOUT);
    const external = [];
    const errors = [];
    context.on('request', request => {
      const url = new URL(request.url());
      const address = url.origin + url.pathname;
      if (/^(https?|wss?):$/.test(url.protocol) && url.hostname !== '127.0.0.1' && address !== SDK_PROBE
        && !(BROWSER === 'webkit' && address === SAFARI_LOGIN)) external.push(address);
    });
    await context.addInitScript(value => { globalThis.__aferiE2EAccount = value; }, account);
    await context.addInitScript(fakeVoice);
    const page = await context.newPage();
    collectPageErrors(page, errors);

    await page.goto(origin);
    await button(page, 'Entrar com Google').click();
    await page.getByRole('checkbox').click();
    await button(page, 'Continuar').click();
    await button(page, 'Pular apresentação').click();
    await button(page, 'Salvar medição').waitFor();
    assert.equal(await registerForms(page).count(), 1, 'uma só tela Registrar montada');

    await run({ context, page, uid: await findUid(account.email), account });

    assert.deepEqual(external, [], 'nenhuma requisição pode sair de 127.0.0.1');
    assert.deepEqual(errors, [], 'nenhuma exceção não tratada na página');
  } finally {
    await context.close();
  }
}

/** Perfil de navegador vazio, sem o app: para conferir uma peça isolada. */
export async function withEmptyContext(run) {
  const context = await browser.newContext();
  try {
    await run(context);
  } finally {
    await context.close();
  }
}

/**
 * Voz SIMULADA, posta antes de a página carregar: consultar a real derruba o Chromium sem tela. Ao terminar,
 * "reconhece" sempre a mesma medição.
 */
export function fakeVoice() {
  const soon = action => setTimeout(action, 20);
  globalThis.SpeechRecognition = class {
    static available = async () => 'available';

    // No protótipo, como no navegador: é ali que o app procura a opção.
    get processLocally() { return this.isLocal ?? false; }

    set processLocally(value) { this.isLocal = value; }

    start() { soon(() => this.onstart?.()); }

    stop() {
      soon(() => {
        const result = Object.assign([{ transcript: 'doze por oito, pulso setenta' }], { isFinal: true });
        this.onresult?.({ resultIndex: 0, results: [result] });
        this.onend?.();
      });
    }

    abort() { soon(() => this.onend?.()); }
  };
}

/** Câmera SIMULADA por um canvas escuro e uniforme, como lente coberta. `torch` simula a luz de apoio. */
export const fakeCamera = (page, { torch = false } = {}) => page.evaluate(hasTorch => {
  // No protótipo: o WebKit descarta e recria `navigator.mediaDevices`, e a troca se perderia com ele.
  MediaDevices.prototype.getUserMedia = async () => {
    // Como numa câmera de verdade. Respondendo na hora em que o vídeo aparece, o WebKit às vezes nunca recebe a imagem.
    await new Promise(resolve => { setTimeout(resolve, 300); });
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    const context = canvas.getContext('2d');
    const draw = () => { context.fillStyle = 'rgb(12,12,12)'; context.fillRect(0, 0, 1280, 720); };
    draw();
    setInterval(draw, 66);
    const stream = canvas.captureStream(15);
    if (hasTorch) stream.getVideoTracks()[0].getCapabilities = () => ({ torch: true });
    return stream;
  };
}, torch);

// ---------- Ciclo de vida ----------

export async function startApp() {
  assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8080', 'rode pelo script npm, que sobe os emuladores');
  assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1:9099', 'rode pelo script npm, que sobe os emuladores');
  output = mkdtempSync(path.join(tmpdir(), 'aferi-e2e-web-'));
  exportApp();
  server = await serveApp(PORT);
  browser = await require('playwright')[BROWSER].launch({
    executablePath: process.env.E2E_BROWSER_EXECUTABLE_PATH ?? (BROWSER === 'chromium' ? process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH : undefined),
    // Segunda barreira: nada fora de 127.0.0.1 é alcançado, nem por requisições fora da página.
    ...(BROWSER === 'chromium'
      ? { args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] }
      : { proxy: { server: 'http://127.0.0.1:9', bypass: '127.0.0.1' } }),
  });
}

export async function stopApp() {
  await browser?.close();
  server?.stop();
  if (output) rmSync(output, { recursive: true, force: true });
}
