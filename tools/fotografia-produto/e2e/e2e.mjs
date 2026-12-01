// E2E da fotografia Web EXPERIMENTAL no Chromium do contêiner (Playwright). Exporta o harness (tela
// REAL do produto, sessão SIMULADA, repositório em memória), serve com CSP restritiva e substitui
// getUserMedia por um stream de canvas com um visor SINTÉTICO (valores inventados) encaixado na guia.
// Confere: leitura nos dois modelos, campo incerto vazio, escrita única 'photo' só após confirmar,
// cancelamento, nova foto, página oculta, troca de conta, câmera/canvas liberados, zero requisições
// externas, zero escritas HTTP, zero armazenamento e nenhum valor no console. Sem fotos reais.
//
// Uso, a partir da raiz:  node tools/fotografia-produto/e2e/e2e.mjs
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const fail = message => { throw new Error(message); };
const PORT = 8099;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const VALUES = ['146', '85', '64', '142', '91', '77', '118', '76'];

// Desenho do visor sintético e da guia, injetado na página (mesma geometria de web-photo-hseg.web.ts).
function pageHelpers() {
  const ASPECT = { gtech: 1.35, generic: 1.3 };
  const ROWS = { gtech: [[0.05, 0.3], [0.44, 0.3], [0.78, 0.19]], generic: [[0.14, 0.26], [0.47, 0.25], [0.79, 0.18]] };
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  const guide = (fw, fh, device) => {
    let w = 0.5 * fw, h = w * ASPECT[device];
    if (h > 0.9 * fh) { h = 0.9 * fh; w = h / ASPECT[device]; }
    return { x: (fw - w) / 2, y: (fh - h) / 2, width: w, height: h };
  };
  const drawLcd = (ctx, area, device, values) => {
    const lcdH = 400 * ASPECT[device], sx = area.width / 400, sy = area.height / lcdH;
    ctx.fillStyle = 'rgb(190,196,186)'; ctx.fillRect(area.x, area.y, area.width, area.height); ctx.fillStyle = 'rgb(48,52,48)';
    values.forEach((value, row) => {
      const [top, size] = ROWS[device][row], h = size * lcdH, w = 0.5 * h, t = 0.09 * h, gap = 2, half = h / 2, len = half - t / 2 - 2 * gap;
      [...value].reverse().forEach((ch, k) => {
        const x = 380 - (k + 1) * 0.62 * h, y = top * lcdH;
        const b = { a: [x + t / 2, y, w - t, t], g: [x + t / 2, y + half - t / 2, w - t, t], d: [x + t / 2, y + h - t, w - t, t],
          f: [x, y + t / 2 + gap, t, len], b: [x + w - t, y + t / 2 + gap, t, len], e: [x, y + half + gap, t, len], c: [x + w - t, y + half + gap, t, len] };
        for (const s of SEG[ch]) { const [rx, ry, rw, rh] = b[s]; ctx.fillRect(area.x + rx * sx, area.y + ry * sy, rw * sx, rh * sy); }
      });
    });
  };
  window.__check = { canvases: [], streams: [], constraints: [], torchTracks: [] };
  const create = document.createElement.bind(document);
  document.createElement = function (name, ...rest) {
    const element = create(name, ...rest);
    if (String(name).toLowerCase() === 'canvas') window.__check.canvases.push(element);
    return element;
  };
  window.__scene = null;
  window.__torchMode = 'available';
  navigator.mediaDevices.getUserMedia = async constraints => {
    window.__check.constraints.push(JSON.parse(JSON.stringify(constraints)));
    const scene = window.__scene;
    if (!scene) throw new Error('sem-cena');
    const canvas = create('canvas'); canvas.width = 1280; canvas.height = 720;
    const ctx = canvas.getContext('2d');
    const draw = () => {
      ctx.fillStyle = 'rgb(225,226,228)'; ctx.fillRect(0, 0, 1280, 720);
      drawLcd(ctx, guide(1280, 720, scene.device), scene.device, scene.values);
    };
    draw();
    const stream = canvas.captureStream(15);
    const timer = setInterval(draw, 66);
    // Lanterna SIMULADA sobre o track de canvas. O Chromium do teste não tem lanterna física.
    const mode = window.__torchMode;
    for (const track of stream.getVideoTracks()) {
      const light = { isOn: false, commands: [] };
      window.__check.torchTracks.push(light);
      const stop = track.stop.bind(track);
      track.getCapabilities = () => mode === 'missing' ? {} : { torch: true };
      track.applyConstraints = async ({ advanced: [{ torch }] }) => {
        light.commands.push(torch);
        if (mode === 'reject') throw new Error('erro bruto da lanterna simulada');
        light.isOn = torch;
      };
      track.stop = () => { clearInterval(timer); light.isOn = false; stop(); };
    }
    window.__check.streams.push(stream);
    return stream;
  };
}

// 1) Export do harness.
const output = mkdtempSync(path.join(tmpdir(), 'aferi-photo-e2e-'));
const exported = spawnSync(process.execPath, [require.resolve('expo/bin/cli'), 'export', '--platform', 'web', '--output-dir', output, '--max-workers', '2'], {
  cwd: here, stdio: 'inherit', env: { ...process.env, EXPO_NO_TELEMETRY: '1', EXPO_OFFLINE: '1', EXPO_NO_DOTENV: '1' },
});
if (exported.status !== 0) fail('export-do-harness');

// 2) Servidor estático local com CSP restritiva, sem gravação.
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.ttf': 'font/ttf' };
const server = createServer(async (req, res) => {
  res.setHeader('Content-Security-Policy', "default-src 'self'; connect-src 'self'; worker-src 'none'; script-src 'self'; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'");
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=()');
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
  try {
    const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
    const file = path.resolve(output, `.${pathname === '/' ? '/index.html' : pathname}`);
    if (!file.startsWith(output)) { res.writeHead(403).end(); return; }
    const content = await readFile(file);
    res.setHeader('Content-Type', mime[path.extname(file)] ?? 'application/octet-stream');
    res.writeHead(200).end(req.method === 'HEAD' ? undefined : content);
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(PORT, '127.0.0.1', resolve));

const { chromium } = require('playwright');
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
const results = {};
try {
  const context = await browser.newContext({ viewport: { width: 900, height: 1600 } });
  const requests = [];
  context.on('request', request => requests.push({ url: request.url(), method: request.method() }));
  await context.addInitScript(pageHelpers);
  const page = await context.newPage();
  const errors = [];
  const consoleText = [];
  page.on('pageerror', () => errors.push('runtime-exception'));
  page.on('console', message => consoleText.push(message.text()));
  await page.goto(`${ORIGIN}/`);
  const button = name => page.getByRole('button', { name, exact: true });
  const radio = name => page.getByRole('radio', { name, exact: true });
  const read = () => Promise.all(['Sistólica', 'Diastólica', 'Pulso'].map(label => page.locator(`input[aria-label="${label}"]`).inputValue()));
  const waitReview = () => page.locator('input[aria-label="Sistólica"]').waitFor({ timeout: 30000 });
  const waitText = text => page.getByText(text, { exact: false }).first().waitFor({ timeout: 30000 });
  const writes = () => page.evaluate(() => window.__aferiE2E?.writes ?? []);
  const scene = (device, values) => page.evaluate(next => { window.__scene = next; }, { device, values });
  const released = () => page.evaluate(() => ({
    tracksEnded: window.__check.streams.every(s => s.getTracks().every(t => t.readyState === 'ended')),
    videoCleared: [...document.querySelectorAll('video')].every(v => v.srcObject === null),
    canvasesCleared: window.__check.canvases.every(c => c.width === 0 && c.height === 0),
  }));
  const allTrue = value => Object.values(value).every(Boolean);
  // Com a câmera aberta, o visor em tela cheia cobre o botão do harness: aciona pelo teclado.
  async function switchAccount() {
    await button('Simular troca de conta (harness)').focus();
    await page.keyboard.press('Enter');
  }
  async function openCamera(device, values, label = 'G-Tech BSPII') {
    await scene(device, values);
    await radio(label).click();
    await button('Abrir câmera').click();
    await button('Capturar').waitFor();
  }

  const torchOn = button('Ligar luz de apoio');
  const torchOff = button('Desligar luz de apoio');
  const shutter = button('Capturar');
  const sameBox = (first, second) => JSON.stringify(first) === JSON.stringify(second);
  const torchTrack = () => page.evaluate(() => window.__check.torchTracks.at(-1));

  // A) Leitura no modelo G-Tech, revisão sem escrita, confirmação única com origem photo.
  await button('Abrir fotografia (harness)').click();
  await waitText('Fotografia (homologação, experimental)');
  await page.setViewportSize({ width: 390, height: 844 });
  await openCamera('gtech', ['146', '85', '64']);
  await button('Cancelar').focus();
  await page.keyboard.press('Tab');
  const torchHasFocus = await torchOn.evaluate(el => el === document.activeElement && getComputedStyle(el).outlineStyle === 'solid');
  if (!torchHasFocus) fail('foco-visivel-luz');
  for (const viewport of [{ width: 390, height: 844 }, { width: 640, height: 360 }]) {
    await page.setViewportSize(viewport);
    const lightBox = await torchOn.boundingBox();
    const shutterBox = await shutter.boundingBox();
    if (!lightBox || !shutterBox || lightBox.width < 48 || lightBox.height < 48 || lightBox.x + lightBox.width > shutterBox.x
      || shutterBox.y + shutterBox.height > viewport.height) fail('layout-luz');
    await torchOn.click();
    const litLightBox = await torchOff.boundingBox(), litShutterBox = await shutter.boundingBox();
    if (!sameBox(lightBox, litLightBox) || !sameBox(shutterBox, litShutterBox)) {
      fail(`salto-ao-ligar-luz ${JSON.stringify({ viewport, lightBox, litLightBox, shutterBox, litShutterBox })}`);
    }
    await torchOff.click();
  }
  await torchOn.click();
  if (!(await torchTrack()).isOn) fail('luz-simulada-acesa');
  await shutter.click();
  await waitReview();
  const capturedTrack = await torchTrack();
  if (capturedTrack.isOn || capturedTrack.commands.join(',') !== 'true,false,true,false,true,false') fail('luz-apagada-na-captura');
  results.torch = { simulated: true, focusVisible: true, portraitAndLandscape: true, extinguishedOnCapture: true };
  await page.setViewportSize({ width: 900, height: 1600 });
  results.gtech = { read: (await read()).join('/') === '146/85/64', ...(await released()) };
  if (!allTrue(results.gtech)) fail('leitura-gtech');
  if ((await writes()).length !== 0) fail('escrita-antes-de-confirmar');
  if (!(await page.getByText('Fotografia (homologação, experimental)').first().isVisible())) fail('aviso-experimental-na-revisao');
  await button('Confirmar e salvar medição').click();
  await waitText('Medições salvas: 1');
  const [write] = await writes();
  results.confirm = { count: (await writes()).length, source: write.source, uid: write.uid, keys: write.keys.join(',') };
  if (results.confirm.count !== 1 || write.source !== 'photo' || write.uid !== 'alice-e2e'
    || results.confirm.keys !== 'diastolic,measuredAt,note,pulse,sessionReadings,source,systolic') fail('confirmacao');

  // B) Modelo genérico e campo incerto vazio (pulso sem dígitos).
  await button('Abrir fotografia (harness)').click();
  await openCamera('generic', ['142', '91', ''], 'Aparelho de braço genérico (SYS/DIA/PUL à direita)');
  await button('Capturar').click();
  await waitReview();
  results.genericUncertain = (await read()).join('/') === '142/91/';
  if (!results.genericUncertain) fail('generico-incerto');

  // C) Tirar outra fotografia: descarta candidatos e reabre a câmera; cancelar com a câmera aberta.
  await scene('gtech', ['118', '76', '64']);
  await button('Tirar outra fotografia').click();
  await waitText('Encaixe as bordas do visor na guia');
  if (await page.locator('input[aria-label="Sistólica"]').count()) fail('candidatos-nao-descartados');
  await button('Cancelar').click();
  await page.waitForTimeout(500);
  results.cancelCamera = { ...(await released()), noReview: !(await page.locator('input[aria-label="Sistólica"]').count()),
    closed: await button('Abrir fotografia (harness)').isVisible() };
  if (!allTrue(results.cancelCamera)) fail('cancelar-camera');

  // D) Cancelar a revisão.
  await button('Abrir fotografia (harness)').click();
  await openCamera('gtech', ['118', '76', '64']);
  await button('Capturar').click();
  await waitReview();
  await button('Cancelar').click();
  results.cancelReview = !(await page.locator('input[aria-label="Sistólica"]').count());

  // E) Página oculta durante a revisão descarta o rascunho.
  await button('Abrir fotografia (harness)').click();
  await openCamera('gtech', ['118', '76', '64']);
  await button('Capturar').click();
  await waitReview();
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(300);
  results.hidden = !(await page.locator('input[aria-label="Sistólica"]').count());
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
  });
  await button('Cancelar').click();

  // F) Troca de conta com a câmera aberta e depois na revisão.
  await button('Abrir fotografia (harness)').click();
  await openCamera('gtech', ['118', '76', '64']);
  await switchAccount();
  await page.waitForTimeout(500);
  results.switchCamera = await released();
  await openCamera('gtech', ['118', '76', '64']);
  await button('Capturar').click();
  await waitReview();
  await switchAccount();
  await page.waitForTimeout(300);
  results.switchReview = !(await page.locator('input[aria-label="Sistólica"]').count());
  if (!results.cancelReview || !results.hidden || !allTrue(results.switchCamera) || !results.switchReview) fail('descarte');
  if ((await writes()).length !== 1) fail('escrita-fora-da-confirmacao');

  // G) Diagnósticos da lanterna SIMULADA, incluindo rejeição sem expor texto bruto.
  const url = page.url();
  await page.evaluate(() => { window.__torchMode = 'missing'; });
  await openCamera('gtech', ['118', '76', '64']);
  await waitText('Luz de apoio indisponível neste navegador.');
  await waitText('Código: torch-missing');
  await button('Cancelar').click();
  await button('Abrir fotografia (harness)').click();
  await page.evaluate(() => { window.__torchMode = 'reject'; });
  await openCamera('gtech', ['118', '76', '64']);
  const beforeError = await shutter.boundingBox();
  await torchOn.click();
  await waitText('Não foi possível ajustar a luz de apoio.');
  await waitText('Código: torch-apply-failed');
  if (!sameBox(beforeError, await shutter.boundingBox())) fail('salto-no-diagnostico-luz');
  await button('Cancelar').click();
  if (page.url() !== url || consoleText.some(text => /erro bruto da lanterna simulada|torch-apply-failed|torch-missing/.test(text))) fail('url-ou-console-luz');
  results.torch.diagnostics = true;

  // H) Privacidade: getUserMedia sem áudio, nada armazenado, nada externo, nenhum valor no console.
  const constraints = await page.evaluate(() => window.__check.constraints);
  results.noAudio = constraints.length > 0 && constraints.every(c => c.audio === false);
  const storage = await page.evaluate(async () => ({ indexedDb: (await indexedDB.databases()).length, caches: (await caches.keys()).length,
    serviceWorkers: (await navigator.serviceWorker.getRegistrations()).length, localStorage: localStorage.length, sessionStorage: sessionStorage.length }));
  const external = requests.filter(r => !r.url.startsWith(ORIGIN) && !r.url.startsWith('blob:') && !r.url.startsWith('data:'));
  const httpWrites = requests.filter(r => !['GET', 'HEAD'].includes(r.method));
  const leakedValues = consoleText.filter(text => VALUES.some(value => text.includes(value)));
  if (!results.noAudio) fail('audio');
  if (Object.values(storage).some(Boolean)) fail('armazenamento');
  if (external.length || httpWrites.length) fail('rede');
  if (leakedValues.length) fail('valor-no-console');
  if (errors.length) fail('excecao-de-runtime');
  process.stdout.write(JSON.stringify({ ...results, storage, externalRequests: external.length, httpWrites: httpWrites.length,
    consoleWithValues: leakedValues.length, runtimeErrors: errors.length, physicalCamera: 'not-tested',
    note: 'Câmera substituída por stream de canvas com visor SINTÉTICO; sessão e repositório simulados; não é teste de aparelho.' }) + '\n');
} finally {
  await browser.close();
  server.close();
  rmSync(output, { recursive: true, force: true });
}
