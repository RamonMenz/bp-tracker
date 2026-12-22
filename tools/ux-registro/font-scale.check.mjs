// Uso: node tools/ux-registro/font-scale.check.mjs <export Web do harness>
// Playwright e Chromium do contêiner. Sessão e persistência simuladas pelo harness.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const [exportDir] = process.argv.slice(2);
assert(exportDir, 'Informe o diretório do export Web do harness');
const root = path.resolve(exportDir);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  const file = path.resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);
  try {
    assert(file.startsWith(`${root}${path.sep}`));
    const data = await readFile(file);
    response.setHeader('Content-Type', mime[path.extname(file)] ?? 'application/octet-stream');
    response.end(data);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;

// Mede a fonte original antes de sobrescrever tamanho e entrelinha por CSS, mantendo o viewport.
async function scaleText(page, scale) {
  await page.evaluate((factor) => {
    document.querySelector('#ux-font-scale')?.remove();
    const elements = [...document.querySelectorAll('div[dir], span, input, textarea')].filter(
      (element) => element.matches('input, textarea') || [...element.childNodes].some(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim(),
      ),
    );
    const rules = elements.map((element, index) => {
      const { fontSize, lineHeight } = getComputedStyle(element);
      element.dataset.uxScale = index;
      const leading = lineHeight === 'normal' ? 'normal' : `${parseFloat(lineHeight) * factor}px`;
      return `[data-ux-scale="${index}"] { font-size: ${parseFloat(fontSize) * factor}px !important; line-height: ${leading} !important; }`;
    });
    const sheet = document.createElement('style');
    sheet.id = 'ux-font-scale';
    sheet.textContent = rules.join('\n');
    document.head.append(sheet);
  }, scale);
}

async function measure(target) {
  return target.evaluate((element) => {
    const round = (value) => Math.round(value * 10) / 10;
    const box = element.getBoundingClientRect();
    const inset = (edge) => parseFloat(getComputedStyle(element)[edge]) || 0;
    const left = box.left + inset('borderLeftWidth') + inset('paddingLeft');
    const right = box.right - inset('borderRightWidth') - inset('paddingRight');
    const icon = element.querySelector('svg')?.getBoundingClientRect();
    let font;
    let overflow;
    if (element instanceof HTMLInputElement) {
      const style = getComputedStyle(element);
      const probe = document.createElement('span');
      Object.assign(probe.style, {
        position: 'absolute', visibility: 'hidden', whiteSpace: 'pre',
        fontFamily: style.fontFamily, fontWeight: style.fontWeight, fontSize: style.fontSize,
        fontVariantNumeric: style.fontVariantNumeric, letterSpacing: style.letterSpacing,
      });
      probe.textContent = element.value;
      document.body.append(probe);
      overflow = probe.getBoundingClientRect().width - (right - left);
      font = parseFloat(style.fontSize);
      probe.remove();
    } else {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      font = Infinity;
      overflow = 0;
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!node.textContent.trim()) continue;
        font = Math.min(font, parseFloat(getComputedStyle(node.parentElement).fontSize));
        range.selectNodeContents(node);
        for (const line of range.getClientRects()) {
          const overlapsIcon = icon && line.top < icon.bottom && line.bottom > icon.top;
          overflow = Math.max(overflow, (overlapsIcon ? Math.max(left, icon.right) : left) - line.left, line.right - right);
        }
      }
    }
    return { width: round(box.width), height: round(box.height), bottom: round(box.bottom), font, overflow: round(Math.max(0, overflow)) };
  });
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium' });
const failures = [];
try {
  for (const [width, height] of [[360, 640], [412, 915]]) {
    for (const theme of ['claro', 'escuro']) {
      for (const scale of [1, 2]) {
        const label = `${width}×${height} ${theme} ${scale * 100}%`;
        const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, locale: 'pt-BR', timezoneId: 'UTC' });
        await context.route('**/*', (route) => route.request().url().startsWith(origin) ? route.continue() : route.abort());
        await context.addInitScript(() => {
          localStorage.setItem('bp-tracker:disclaimer-dismissed', 'true');
          class SilentSpeechRecognition { static async available() { return 'unavailable'; } }
          window.SpeechRecognition = SilentSpeechRecognition;
          window.webkitSpeechRecognition = SilentSpeechRecognition;
        });
        const page = await context.newPage();
        page.on('pageerror', (error) => failures.push(`${label}: ${error.message}`));
        await page.clock.setFixedTime(new Date('2026-12-22T12:00:00Z'));
        await page.goto(`${origin}/?tema=${theme}`);
        const systolic = page.getByRole('textbox', { name: 'Sistólica' });
        const diastolic = page.getByRole('textbox', { name: 'Diastólica' });
        const save = page.getByRole('button', { name: 'Salvar medição', exact: true });
        await systolic.waitFor();
        await scaleText(page, scale);
        await systolic.tap();
        await page.keyboard.type('118');
        assert(await diastolic.evaluate((element) => document.activeElement === element), label);
        assert.equal(await systolic.getAttribute('inputmode'), 'numeric', label);
        await page.keyboard.type('76');
        await scaleText(page, scale);
        const manual = { systolic: await measure(systolic), diastolic: await measure(diastolic), save: await measure(save) };
        const horizontal = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        const homeScroll = await horizontal();
        await save.tap();
        await page.waitForFunction(() => window.__aferiUx?.writes.length === 1 && window.__aferiUx.writes[0].source === 'manual');

        await page.goto(`${origin}/?tela=historico&tema=${theme}`);
        await page.getByRole('button', { name: 'Gerar relatório PDF' }).tap();
        const dialog = page.locator('[aria-modal="true"]');
        const radios = dialog.getByRole('radio');
        const custom = dialog.getByRole('radio', { name: 'Personalizado' });
        await dialog.getByText('Período do relatório').waitFor();
        assert.equal(await radios.count(), 4, label);
        await scaleText(page, scale);
        const pdf = {};
        for (const radio of await radios.all()) {
          pdf[await radio.getAttribute('aria-label')] = await measure(radio);
        }
        await custom.tap();
        assert.equal(await custom.getAttribute('aria-checked'), 'true', label);
        const start = dialog.getByRole('button', { name: /^Início do período:/ });
        const end = dialog.getByRole('button', { name: /^Fim do período:/ });
        await start.waitFor();
        await scaleText(page, scale);
        pdf.Início = await measure(start);
        pdf.Fim = await measure(end);
        const prepare = dialog.getByRole('button', { name: 'Preparar relatório' });
        const cancel = dialog.getByRole('button', { name: 'Cancelar' });
        pdf.Preparar = await measure(prepare);
        pdf.Cancelar = await measure(cancel);
        await prepare.scrollIntoViewIfNeeded();
        assert((await measure(prepare)).bottom <= height, label);
        const pdfScroll = await horizontal();

        process.stdout.write(`${JSON.stringify({ label, manual, pdf, homeScroll, pdfScroll })}\n`);
        for (const [name, metric] of Object.entries({ ...manual, ...pdf })) {
          if (metric.overflow > 1 || metric.width < 48 || metric.height < 48 || metric.font < 16 * scale) {
            failures.push(`${label} ${name}: ${JSON.stringify(metric)}`);
          }
        }
        if (homeScroll > 0 || pdfScroll > 0) failures.push(`${label}: rolagem horizontal`);
        await context.close();
      }
    }
  }
  assert.equal(failures.length, 0, failures.join('\n'));
} finally {
  await browser.close();
  server.close();
}
