// Mede a área clicável efetiva dos controles do app Web REAL (CLAUDE.md §4.7: alvos ≥ 48×48) contra os
// emuladores, com contas e medições sintéticas. Imprime uma tabela Markdown e sai com erro se algo reprovar.
//
// Uso, a partir da raiz:  npm run check:touch-targets
// TOUCH_TARGETS_JSON=<arquivo> grava também as medidas em JSON, para comparar duas execuções.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';

import { admin, button, fakeCamera, FIRESTORE, openTab, startApp, stopApp, withSignedInPage } from './harness.mjs';

const MIN_SIZE = 48;
const INTERACTIVE = [
  ...['button', 'link', 'radio', 'checkbox', 'switch', 'tab', 'textbox'].map(role => `[role="${role}"]`),
  'a[href]', 'button', 'input', 'textarea', 'select',
].join(',');
// O zoom do navegador divide o viewport em px CSS e multiplica a densidade; é assim que ele é simulado.
const CONFIGS = [[360, 740], [1280, 800]].flatMap(([width, height]) => [1, 2].map(zoom => ({
  label: `${width}×${height} ${zoom * 100}%`,
  options: { viewport: { width: width / zoom, height: height / zoom }, deviceScaleFactor: zoom },
})));

// ---------- Medida ----------

/**
 * Roda na página. `box` é o getBoundingClientRect. `hit` parte do centro e anda nos dois eixos enquanto
 * elementFromPoint ainda cai no controle: desconta o que está cortado ou coberto por outro elemento e
 * soma área de toque que passe da caixa (hitSlop, pseudo-elemento).
 */
async function measureElement(element) {
  element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  // Abas inativas continuam montadas atrás da atual, dentro de um ancestral aria-hidden.
  if (element.closest('[aria-hidden="true"]')) return null;
  if (!element.isConnected || !element.checkVisibility({ visibilityProperty: true })) return null;
  const rect = element.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return null;
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const isHit = (x, y) => element.contains(document.elementFromPoint(x, y));
  const reach = (dx, dy, half) => {
    let distance = 0;
    while (distance < half + 48 && isHit(centerX + dx * distance, centerY + dy * distance)) distance += 1;
    // O passo é de 1 px e o navegador arredonda a caixa ao pixel: junto da borda, vale a borda exata.
    return distance >= half - 0.5 && distance <= half + 1.5 ? half : Math.max(0, distance - 1);
  };
  const isDisabled = element.matches(':disabled,[aria-disabled="true"]');
  const round = value => Math.round(value * 10) / 10;
  const box = [round(rect.width), round(rect.height)];
  const hit = [
    round(reach(-1, 0, rect.width / 2) + reach(1, 0, rect.width / 2)),
    round(reach(0, -1, rect.height / 2) + reach(0, 1, rect.height / 2)),
  ];
  return {
    name: element.getAttribute('aria-label') || element.textContent.trim() || element.getAttribute('placeholder') || element.tagName,
    // Desabilitado não recebe o toque; só a caixa diz o tamanho que ele terá.
    size: isDisabled ? box : hit,
    box,
    isDisabled,
    kind: element.matches('input[type^="date"],input[type="time"]') ? 'navegador' : element.getAttribute('role'),
  };
}

/** Nome estável entre execuções: sem os valores da medição nem datas. */
function controlName({ name, kind }) {
  if (/^\d+ por \d+/.test(name)) {
    if (name.includes('média de 2')) return 'Linha da medição (editar), sessão de duas';
    return `Linha da medição (editar)${name.includes('observação') ? ', com observação' : ''}`;
  }
  const label = name.replace(/: \d.*/, '');
  if (kind === 'tab') return `Aba ${label}`;
  return kind === 'navegador' ? `${label} (seletor do navegador)` : label;
}

async function measureAll(page, screen, results, selector = INTERACTIVE, scope = page) {
  for (const element of await scope.locator(selector).filter({ visible: true }).elementHandles()) {
    // A lista do Histórico recicla linhas ao rolar: um elemento pode sair da página antes da vez dele.
    const measure = await element.evaluate(measureElement);
    if (!measure) continue;
    const control = controlName(measure);
    const key = `${screen}|${control}`;
    const passes = measure.size.every(side => side >= MIN_SIZE);
    const shortest = size => Math.min(...size);
    const previous = results.get(key);
    // Controles repetidos (linhas, lixeiras) viram uma linha só, com o pior caso.
    if (!previous || shortest(measure.size) < shortest(previous.size)) results.set(key, { screen, control, ...measure, passes });
  }
}

/**
 * A altura do texto muda com a fonte do sistema. Fixa as métricas verticais da Roboto, a do Android, para
 * um alvo não passar só porque a fonte desta máquina é mais alta.
 */
async function applyAndroidFontMetrics(page) {
  await page.addStyleTag({ content: `
    @font-face { font-family: AferiAndroid; src: local('Roboto'), local('Liberation Sans'), local('Arial');
      ascent-override: 92.77%; descent-override: 24.41%; line-gap-override: 0%; }
    div[dir], span, a, input, textarea { font-family: AferiAndroid !important; }` });
  const loaded = await page.evaluate(async () => (await document.fonts.load('16px AferiAndroid')).length);
  assert.ok(loaded > 0, 'instale Roboto, Liberation Sans ou Arial para medir');
}

// ---------- Dados sintéticos ----------

const integer = value => ({ integerValue: String(value) });
const session = (systolic, diastolic) => ({ mapValue: { fields: {
  systolic: integer(systolic), diastolic: integer(diastolic), pulse: { nullValue: null },
} } });

async function seedReadings(uid) {
  const readings = [
    { systolic: 118, diastolic: 76, pulse: null, note: null },
    { systolic: 134, diastolic: 86, pulse: 72, note: 'Observação sintética' },
    { systolic: 124, diastolic: 79, pulse: null, note: null, sessionReadings: { arrayValue: { values: [session(126, 80), session(122, 78)] } } },
    { systolic: 116, diastolic: 74, pulse: 68, note: null },
  ];
  for (const [index, { systolic, diastolic, pulse, note, sessionReadings }] of readings.entries()) {
    const at = { timestampValue: new Date(Date.now() - (index + 1) * 20 * 60 * 60 * 1000).toISOString() };
    await admin(`${FIRESTORE}/users/${uid}/readings/sintetica-${index}`, { method: 'PATCH', body: JSON.stringify({ fields: {
      systolic: integer(systolic),
      diastolic: integer(diastolic),
      pulse: pulse === null ? { nullValue: null } : integer(pulse),
      note: note === null ? { nullValue: null } : { stringValue: note },
      measuredAt: at,
      createdAt: at,
      source: { stringValue: 'manual' },
      ...(sessionReadings ? { sessionReadings } : {}),
    } }) });
  }
}

// ---------- Percurso ----------

const DATE_INPUT = 'input[type^="date"]';

/**
 * A rolagem do Playwright põe botões diferentes no mesmo ponto da tela baixa. Sem a pausa, dois toques seguidos
 * contariam como um toque duplo, que o app ignora (useIgnoreStrayTaps).
 */
async function tap(target) {
  await new Promise(resolve => { setTimeout(resolve, 600); });
  await target.click();
}

/** Sai do seletor pela perda de foco: Escape fecharia o diálogo inteiro, ou só o calendário do navegador. */
async function closeDateInput(scope) {
  const input = scope.locator(DATE_INPUT);
  await input.evaluate(element => element.blur());
  await input.waitFor({ state: 'detached' });
}

async function measureRecord(page, results) {
  const screen = 'Registrar';
  await button(page, 'Entendi, fechar este aviso').waitFor();
  await page.getByLabel('Sistólica', { exact: true }).fill('118');
  await page.getByLabel('Diastólica', { exact: true }).fill('76');
  await tap(button(page, 'Pulso e observação'));
  await page.getByLabel('Pulso', { exact: true }).waitFor();
  await measureAll(page, screen, results);
  await tap(page.getByRole('button', { name: /^Horário da medição/ }));
  await page.locator(DATE_INPUT).waitFor();
  await measureAll(page, screen, results, DATE_INPUT);
  await closeDateInput(page);
}

async function measurePhoto(page, results) {
  const known = new Set([...results.values()].map(({ control }) => control));
  const entry = new Map();
  await fakeCamera(page, { torch: true });
  await tap(button(page, 'Registrar por fotografia'));
  await button(page, 'Abrir câmera').waitFor();
  await measureAll(page, 'Fotografia: entrada', entry);
  // O cartão fica dentro do Registrar: só entram os controles que ainda não estavam lá.
  for (const [key, value] of entry) if (!known.has(value.control)) results.set(key, value);
  await tap(button(page, 'Abrir câmera'));
  await button(page, 'Ligar luz de apoio').waitFor();
  const viewer = page.getByRole('dialog');
  await measureAll(page, 'Fotografia: visor', results, INTERACTIVE, viewer);
  await tap(button(viewer, 'Cancelar'));
}

async function measureHistory(page, results) {
  await openTab(page, 'Histórico');
  await button(page, 'Gerar relatório PDF').waitFor();
  await page.getByRole('button', { name: /^\d+ por \d+/ }).first().waitFor({ state: 'attached' });
  const list = await button(page, 'Exportar CSV').evaluateHandle(element => {
    let scroller = element.parentElement;
    while (!/auto|scroll/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
    return scroller;
  });
  // A lista só monta as linhas perto da tela: percorre por posição, porque a ordem no DOM muda ao reciclar.
  for (let step = 0, isEnd = false; !isEnd; step += 1) {
    isEnd = await list.evaluate((scroller, index) => {
      scroller.scrollTop = index * scroller.clientHeight * 0.75;
      return scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;
    }, step);
    await page.waitForTimeout(200); // montagem das linhas
    await measureAll(page, 'Histórico', results);
  }
}

async function measureExportDialog(page, results, screen, opener) {
  await tap(button(page, opener));
  const dialog = page.locator('[aria-modal="true"]').filter({ visible: true });
  await dialog.getByRole('radio', { name: 'Personalizado' }).waitFor();
  await page.waitForTimeout(400); // animação de abertura
  // Clique direto no DOM: um controle fora da tela tem que aparecer na tabela, não travar o percurso.
  await dialog.getByRole('radio', { name: 'Personalizado' }).evaluate(element => element.click());
  await measureAll(page, screen, results, INTERACTIVE, dialog);
  for (const field of ['Início', 'Fim']) {
    await dialog.getByRole('button', { name: new RegExp(`^${field} do período`) }).evaluate(element => element.click());
    await dialog.locator(DATE_INPUT).waitFor();
    await measureAll(page, screen, results, DATE_INPUT, dialog);
    await closeDateInput(dialog);
  }
  return dialog;
}

async function measureScreens(page, uid) {
  const results = new Map();
  await applyAndroidFontMetrics(page);
  await seedReadings(uid);
  await measureRecord(page, results);
  await measurePhoto(page, results);
  await measureHistory(page, results);

  const csv = await measureExportDialog(page, results, 'Diálogo CSV', 'Exportar CSV');
  await button(csv, 'Cancelar').evaluate(element => element.click());
  await csv.waitFor({ state: 'detached' });

  const pdf = await measureExportDialog(page, results, 'Diálogo PDF', 'Gerar relatório PDF');
  await tap(pdf.getByRole('radio', { name: 'Últimos 30 dias' }));
  await tap(button(pdf, 'Preparar relatório'));
  await pdf.getByRole('button', { name: /^Salvar/ }).waitFor();
  await measureAll(page, 'Diálogo PDF: revisão', results, INTERACTIVE, pdf);
  await tap(button(pdf, 'Cancelar'));
  await pdf.waitFor({ state: 'detached' });

  await openTab(page, 'Ajustes');
  await button(page, 'Excluir minha conta').waitFor();
  await measureAll(page, 'Ajustes', results);
  return results;
}

// ---------- Saída ----------

function toTable(measures) {
  const keys = [...new Set(measures.flatMap(({ results }) => [...results.keys()]))];
  const lines = [
    `| Tela | Controle | ${measures.map(({ label }) => label).join(' | ')} | ≥ ${MIN_SIZE}×${MIN_SIZE} |`,
    `|---|---|${measures.map(() => '---|').join('')}---|`,
  ];
  for (const key of keys) {
    const cells = measures.map(({ results }) => results.get(key));
    const { screen, control } = cells.find(Boolean);
    const sizes = cells.map(cell => {
      if (!cell) return '—';
      const size = `${cell.size.join('×')}${cell.isDisabled ? ' (desabilitado)' : ''}`;
      return cell.passes ? size : `**${size}**`;
    });
    lines.push(`| ${screen} | ${control} | ${sizes.join(' | ')} | ${cells.every(cell => !cell || cell.passes) ? 'sim' : '**não**'} |`);
  }
  return lines.join('\n');
}

try {
  await startApp();
  const measures = await Promise.all(CONFIGS.map(async ({ label, options }, index) => {
    let results;
    await withSignedInPage(`alvos-${index}`, async ({ page, uid }) => { results = await measureScreens(page, uid); }, options);
    return { label, results };
  }));
  process.stdout.write(`${toTable(measures)}\n`);
  if (process.env.TOUCH_TARGETS_JSON) {
    await writeFile(process.env.TOUCH_TARGETS_JSON, JSON.stringify(measures.map(({ label, results }) => ({ label, results: [...results.values()] })), null, 2));
  }
  const failures = measures.flatMap(({ results }) => [...results.values()]).filter(({ passes }) => !passes);
  process.stdout.write(`\n${failures.length} medida(s) abaixo de ${MIN_SIZE}×${MIN_SIZE}.\n`);
  // Um controle visto só em parte das configurações é percurso incompleto, não aprovação.
  const keys = new Set(measures.flatMap(({ results }) => [...results.keys()]));
  const missing = measures.flatMap(({ label, results }) => [...keys].filter(key => !results.has(key)).map(key => `${label}: ${key}`));
  if (missing.length > 0) process.stdout.write(`Controles não medidos:\n${missing.join('\n')}\n`);
  if (failures.length > 0 || missing.length > 0) process.exitCode = 1;
} finally {
  await stopApp();
}
