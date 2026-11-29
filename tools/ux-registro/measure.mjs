// Medição de UX do registro (manual, fotografia e voz Web) no Chromium do contêiner (Playwright).
// Exporta o harness (home REAL; sessão, repositório e roteador SIMULADOS), serve localmente e mede,
// por viewport: posição do "Capturar" e da guia sobre o vídeo, rolagem necessária, toques e tempo
// estimado do registro manual, posição do "Confirmar e salvar medição" e falhas de acessibilidade
// detectáveis por script (alvo < 48 px, nome acessível ausente, texto < 16 px).
// Câmera: stream de canvas SINTÉTICO (getUserMedia substituído; equivale a --use-fake-device-for-
// media-stream, mas com visor desenhado na guia para a leitura funcionar). Voz: SpeechRecognition
// SIMULADO com transcrição sintética. Nenhuma foto, áudio ou medição real. Não é teste em aparelho.
//
// Uso, a partir da raiz:  node tools/ux-registro/measure.mjs [--out arquivo.json] [--shots pasta]
// (--shots salva capturas de tela dos estados medidos, só com dados sintéticos; --escuro usa o tema escuro.)
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const outArg = process.argv.indexOf('--out');
const OUT = outArg > 0 ? process.argv[outArg + 1] : null;
const shotsArg = process.argv.indexOf('--shots');
const SHOTS = shotsArg > 0 ? process.argv[shotsArg + 1] : null;
const DARK = process.argv.includes('--escuro');
const PORT = 8097;
const ORIGIN = `http://127.0.0.1:${PORT}`;

// Viewports pedidos (CSS px). "zoom200" = 390x844 com zoom de 200% (viewport CSS efetivo 195x422).
const VIEWPORTS = [
  { name: '360x640', width: 360, height: 640, stream: [720, 1280] },
  { name: '390x844', width: 390, height: 844, stream: [720, 1280] },
  { name: '390x844 (stream paisagem)', width: 390, height: 844, stream: [1280, 720] },
  { name: '412x915', width: 412, height: 915, stream: [720, 1280] },
  { name: '640x360 (paisagem)', width: 640, height: 360, stream: [1280, 720] },
  { name: '915x412 (paisagem)', width: 915, height: 412, stream: [1280, 720] },
  { name: '768x1024', width: 768, height: 1024, stream: [720, 1280] },
  { name: '1280x800 (desktop)', width: 1280, height: 800, stream: [1280, 720] },
  { name: '390x844 zoom 200%', width: 195, height: 422, stream: [720, 1280], scale: 2 },
];

// Injetado na página: câmera e voz simuladas, visor sintético desenhado na guia do quadro.
function pageHelpers() {
  const ASPECT = { gtech: 1.35, generic: 1.3 };
  const ROWS = { gtech: [[0.05, 0.3], [0.44, 0.3], [0.78, 0.19]], generic: [[0.14, 0.26], [0.47, 0.25], [0.79, 0.18]] };
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  const guide = (fw, fh, device) => {
    let w = 0.5 * fw, h = w * ASPECT[device];
    if (h > 0.9 * fh) { h = 0.9 * fh; w = h / ASPECT[device]; }
    return { x: (fw - w) / 2, y: (fh - h) / 2, width: w, height: h };
  };
  window.__guide = guide;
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
  window.__stream = [720, 1280];
  navigator.mediaDevices.getUserMedia = async () => {
    const [fw, fh] = window.__stream;
    const canvas = document.createElement('canvas'); canvas.width = fw; canvas.height = fh;
    const ctx = canvas.getContext('2d');
    // Valores SINTÉTICOS fixos (não são medição de ninguém).
    const draw = () => { ctx.fillStyle = 'rgb(225,226,228)'; ctx.fillRect(0, 0, fw, fh); drawLcd(ctx, guide(fw, fh, 'gtech'), 'gtech', ['118', '76', '64']); };
    draw();
    const stream = canvas.captureStream(15);
    const timer = setInterval(draw, 66);
    const stop = MediaStreamTrack.prototype.stop;
    for (const track of stream.getTracks()) track.stop = function () { clearInterval(timer); stop.call(this); };
    return stream;
  };
  // SpeechRecognition SIMULADO: local, pt-BR, devolve transcrição sintética ao "Terminar fala".
  class FakeSpeech {
    constructor() { this.processLocally = false; this.lang = ''; this.continuous = true; this.interimResults = true; this.maxAlternatives = 1;
      this.onstart = this.onspeechend = this.onaudioend = this.onresult = this.onerror = this.onend = null; }
    start() { setTimeout(() => this.onstart?.(), 50); }
    stop() {
      setTimeout(() => {
        this.onspeechend?.();
        const alt = { transcript: 'doze por oito' };
        const result = { isFinal: true, length: 1, 0: alt };
        this.onresult?.({ resultIndex: 0, results: { length: 1, 0: result } });
        this.onend?.();
      }, 150);
    }
    abort() { setTimeout(() => this.onend?.(), 20); }
  }
  FakeSpeech.prototype.processLocally = false;
  FakeSpeech.available = async () => window.__voiceAvailability ?? 'available';
  FakeSpeech.install = async () => { window.__voiceAvailability = 'available'; return true; };
  window.SpeechRecognition = FakeSpeech;
}

// Auditoria por script dos elementos visíveis (o que precisa de olho humano fica no documento).
function audit() {
  const visible = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const interactive = [...document.querySelectorAll('[role="button"],[role="radio"],[role="switch"],button,input,textarea,a[href]')].filter(visible);
  const small = interactive.filter(el => { const r = el.getBoundingClientRect(); return r.width < 47.5 || r.height < 47.5; })
    .map(el => `${el.getAttribute('aria-label') ?? el.textContent?.trim().slice(0, 40)} (${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)})`);
  const unnamed = interactive.filter(el => !(el.getAttribute('aria-label') || el.textContent?.trim() || el.getAttribute('aria-labelledby')))
    .map(el => el.tagName.toLowerCase());
  const texts = [...document.querySelectorAll('div[dir],span')].filter(el => visible(el) && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
  const smallText = [...new Set(texts.filter(el => parseFloat(getComputedStyle(el).fontSize) < 16)
    .map(el => `${Math.round(parseFloat(getComputedStyle(el).fontSize))}px: ${el.textContent.trim().slice(0, 50)}`))];
  return { interactive: interactive.length, smallTargets: small, unnamed, smallText };
}

const exportDir = mkdtempSync(path.join(tmpdir(), 'aferi-ux-'));
const exported = spawnSync(process.execPath, [require.resolve('expo/bin/cli'), 'export', '--platform', 'web', '--output-dir', exportDir, '--max-workers', '2'], {
  cwd: here, stdio: 'inherit', env: { ...process.env, EXPO_NO_TELEMETRY: '1', EXPO_OFFLINE: '1', EXPO_NO_DOTENV: '1' },
});
if (exported.status !== 0) throw new Error('export-do-harness');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.ttf': 'font/ttf' };
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
    const file = path.resolve(exportDir, `.${pathname === '/' ? '/index.html' : pathname}`);
    if (!file.startsWith(exportDir)) { res.writeHead(403).end(); return; }
    const content = await readFile(file);
    res.setHeader('Content-Type', mime[path.extname(file)] ?? 'application/octet-stream');
    res.writeHead(200).end(content);
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(PORT, '127.0.0.1', resolve));

const { chromium } = require('playwright');
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const rect = async locator => { const box = await locator.boundingBox(); return box && { y: Math.round(box.y), bottom: Math.round(box.y + box.height), height: Math.round(box.height), width: Math.round(box.width) }; };
const results = [];
try {
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.scale ?? 1, hasTouch: true });
    await context.addInitScript(pageHelpers);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(String(error).slice(0, 120)));
    await page.goto(`${ORIGIN}/${DARK ? '?tema=escuro' : ''}`);
    await page.evaluate(stream => { window.__stream = stream; }, vp.stream);
    const button = name => page.getByRole('button', { name, exact: true });
    const shot = async step => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${vp.name.replace(/[^a-z0-9]+/gi, '-')}-${step}.png`) }); };
    const row = { viewport: vp.name, stream: vp.stream.join('x') };

    // ---- Manual: posição dos campos e do Salvar; toques; avanço automático. ----
    await page.locator('input[aria-label="Sistólica"]').waitFor({ timeout: 30000 });
    const save = button('Salvar medição');
    row.manual = { saveButton: await rect(save), viewportHeight: vp.height, homeAudit: await page.evaluate(audit) };
    await shot('0-home');
    row.manual.saveVisibleWithoutScroll = row.manual.saveButton.bottom <= vp.height;
    const photoEntry = button('Registrar por fotografia');
    const voiceEntry = button('Registrar por voz');
    await voiceEntry.waitFor({ timeout: 15000 }).catch(() => undefined);
    row.entries = { photo: await rect(photoEntry), voice: await voiceEntry.count() ? await rect(voiceEntry) : null };
    const started = Date.now();
    let taps = 0;
    await page.locator('input[aria-label="Sistólica"]').tap(); taps++;
    await page.keyboard.type('118');
    const advancedToDiastolic = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Diastólica');
    await page.keyboard.type('76');
    // Teclado virtual não existe no Chromium de teste: o Salvar é tocado onde estiver (rolando se preciso).
    const saveBeforeTap = await rect(save);
    await save.tap(); taps++;
    await page.waitForFunction(() => (window.__aferiUx?.writes.length ?? 0) === 1, null, { timeout: 10000 });
    row.manual.flow = { tapsOutsideKeyboard: taps, keystrokes: 5, advancedToDiastolic, saveYWhenTapped: saveBeforeTap?.y,
      scriptMs: Date.now() - started, writes: await page.evaluate(() => window.__aferiUx.writes.map(w => w.source)) };
    // Fecha o convite de 2ª medição, se aparecer, para voltar à home.
    const decline = page.getByRole('button', { name: 'Não, obrigado', exact: true });
    await decline.waitFor({ timeout: 5000 }).then(() => decline.tap(), () => undefined);
    await button('Registrar por fotografia').waitFor({ timeout: 10000 });

    // ---- Fotografia: abrir câmera e medir "Capturar", vídeo e guia. ----
    await button('Registrar por fotografia').tap();
    await button('Abrir câmera').waitFor({ timeout: 30000 });
    row.photo = { openCameraButton: await rect(button('Abrir câmera')), preCameraAudit: await page.evaluate(audit) };
    await shot('1-foto-preparo');
    await button('Abrir câmera').tap();
    const capture = button('Capturar');
    await capture.waitFor({ timeout: 30000 });
    await page.waitForFunction(() => [...document.querySelectorAll('video')].some(v => v.videoWidth > 0), null, { timeout: 10000 });
    await page.waitForTimeout(300);
    const geometry = await page.evaluate(() => {
      const video = [...document.querySelectorAll('video')].find(v => v.videoWidth > 0);
      const v = video.getBoundingClientRect();
      const overlay = [...video.parentElement.querySelectorAll('div')].find(d => getComputedStyle(d).borderTopStyle === 'solid');
      const o = overlay.getBoundingClientRect();
      const g = window.__guide(video.videoWidth, video.videoHeight, 'gtech');
      // Guia desenhada (fração do vídeo exibido) x guia lida (fração do quadro em pixels).
      const drawn = { x: (o.left - v.left) / v.width, y: (o.top - v.top) / v.height, w: o.width / v.width, h: o.height / v.height };
      const read = { x: g.x / video.videoWidth, y: g.y / video.videoHeight, w: g.width / video.videoWidth, h: g.height / video.videoHeight };
      const maxError = Math.max(...['x', 'y', 'w', 'h'].map(k => Math.abs(drawn[k] - read[k])));
      const scroller = [...document.querySelectorAll('div')].find(d => d.scrollHeight > d.clientHeight + 1 && getComputedStyle(d).overflowY !== 'visible');
      return { video: { y: Math.round(v.top), height: Math.round(v.height), width: Math.round(v.width), bottom: Math.round(v.bottom) },
        videoAspectDisplayed: +(v.width / v.height).toFixed(3), videoAspectStream: +(video.videoWidth / video.videoHeight).toFixed(3),
        guideMaxErrorFraction: +maxError.toFixed(4), pageScrollable: Boolean(scroller), scrollTop: scroller?.scrollTop ?? 0 };
    });
    const cap = await rect(capture);
    await shot('2-foto-camera');
    const cancel = await rect(button('Cancelar'));
    row.photo.camera = { capture: cap, cancel, ...geometry, captureVisibleWithoutScroll: cap.y >= 0 && cap.bottom <= vp.height,
      captureYFraction: +(cap.y / vp.height).toFixed(2), cameraAudit: await page.evaluate(audit) };
    // Visor e obturador cabem juntos? E onde fica o "Capturar" quando o topo do visor está no topo da tela.
    row.photo.camera.captureYWithViewerAtTop = cap.y - geometry.video.y;
    row.photo.camera.viewerAndCaptureFitTogether = cap.bottom - Math.min(geometry.video.y, cap.y) <= vp.height;
    row.photo.camera.viewerFullyVisible = geometry.video.y >= 0 && geometry.video.bottom <= vp.height;
    if (row.photo.camera.captureVisibleWithoutScroll === false) {
      // Quanto falta rolar para o Capturar entrar na tela.
      row.photo.camera.scrollNeededPx = Math.max(0, cap.bottom - vp.height);
    }
    // Estado "lendo": o botão de captura não pode pular.
    await capture.tap();
    await page.waitForTimeout(30);
    const capDuring = await rect(capture).catch(() => null);
    row.photo.camera.captureShiftOnReadPx = capDuring ? Math.abs(capDuring.y - cap.y) : 'oculto';
    const confirm = button('Confirmar e salvar medição');
    await confirm.waitFor({ timeout: 30000 });
    await page.waitForTimeout(200);
    row.photo.review = { confirm: await rect(confirm), confirmVisibleWithoutScroll: (await rect(confirm)).bottom <= vp.height,
      values: await Promise.all(['Sistólica', 'Diastólica', 'Pulso'].map(label => page.locator(`input[aria-label="${label}"]`).last().inputValue())),
      reviewAudit: await page.evaluate(audit) };
    await shot('3-foto-revisao');
    row.photo.review.readsSyntheticValues = row.photo.review.values.join('/') === '118/76/64';
    await button('Cancelar').last().tap();
    await page.waitForTimeout(300);

    // ---- Voz Web: entrada, tela de fala e revisão (SpeechRecognition simulado). ----
    if (await button('Registrar por voz').count()) {
      await button('Registrar por voz').tap();
      await button('Começar a falar').waitFor({ timeout: 15000 });
      const startRect = await rect(button('Começar a falar'));
      await button('Começar a falar').tap();
      await button('Terminar fala').waitFor({ timeout: 15000 });
      const finishRect = await rect(button('Terminar fala'));
      await shot('5-voz-ouvindo');
      row.voice = { start: startRect, finish: finishRect, startToFinishShiftPx: Math.abs(finishRect.y - startRect.y), listeningAudit: await page.evaluate(audit) };
      await button('Terminar fala').tap();
      await confirm.waitFor({ timeout: 15000 });
      row.voice.reviewConfirm = await rect(confirm);
      await shot('6-voz-revisao');
      row.voice.confirmVisibleWithoutScroll = row.voice.reviewConfirm.bottom <= vp.height;
      await button('Cancelar').last().tap();
    }
    row.runtimeErrors = errors;
    results.push(row);
    await context.close();
    process.stdout.write(`medido ${vp.name}\n`);
  }
} finally {
  await browser.close();
  server.close();
  rmSync(exportDir, { recursive: true, force: true });
}
const json = JSON.stringify(results, null, 2);
if (OUT) writeFileSync(OUT, json + '\n'); else process.stdout.write(json + '\n');
