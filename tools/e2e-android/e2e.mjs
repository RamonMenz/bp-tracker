// E2E do APK release num emulador Android, contra os emuladores de Auth e Firestore. Dados sintéticos.
// Uso: ver README.md. A tela é lida e tocada só com adb (uiautomator), sem framework adicional.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, afterEach, before, test as nodeTest } from 'node:test';

import { admin, deleteAuthAccount, FIRESTORE, findUid, getDocument, listDocuments } from '../e2e-web/harness.mjs';

const PACKAGE = 'com.ramonmenz.bptracker';
const APK = process.env.E2E_APK;
const EVIDENCE = process.env.E2E_EVIDENCE ?? 'e2e-android-evidence';
// O travamento conhecido aparece em cerca de 1 a cada 100 aberturas: para procurá-lo, peça centenas.
// O anexo da execução exige login no GitHub; com isto, as capturas e o PDF saem também no log, em base64.
const PRINTS_EVIDENCE = Boolean(process.env.E2E_PRINT_EVIDENCE);
const OPENINGS = Number(process.env.E2E_OPENINGS || 12);
// A bateria completa corre em três emuladores (E2E_PART de 1 a 3); sem E2E_PART, tudo corre num só. As telas, mais
// demoradas, não dependem dos outros testes, que ficam juntos na parte 1 porque um aproveita o que o anterior deixou.
const PART = process.env.E2E_PART;
const inPart = part => (!PART || PART === part ? nodeTest : () => {});
const test = inPart('1');
const KEYCODE_HOME = '3';
const KEYCODE_BACK = '4';
const KEYCODE_DELETE = '67';
const KEYCODE_MOVE_END = '123';

const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const shell = (...args) => adb('shell', ...args);
const report = text => process.stdout.write(`${text}\n`);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// ---------- Tela ----------

const decode = value => value
  .replace(/&#(\d+);/g, (_match, code) => String.fromCodePoint(Number(code)))
  .replaceAll('&quot;', '"').replaceAll('&apos;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');

const ANR_DIALOG = /isn't responding$/;
const APP_ANR_DIALOG = /^Aferi isn't responding$/;
let anrCount = 0;
// O uiautomator só lê a tela depois de 1 s sem mudança.
let busyReads = 0;

/** Elementos visíveis: o que o leitor de tela anunciaria (`name`) e a posição. */
function readScreen() {
  let xml;
  try {
    xml = adb('exec-out', 'uiautomator', 'dump', '/dev/tty');
  } catch {
    return []; // a próxima tentativa lê de novo
  }
  if (/could not get idle state/i.test(xml)) busyReads += 1;
  const elements = [...xml.matchAll(/<node [^>]*>/g)].flatMap(([node]) => {
    const attribute = name => decode(new RegExp(` ${name}="([^"]*)"`).exec(node)?.[1] ?? '');
    const [left, top, right, bottom] = (attribute('bounds').match(/-?\d+/g) ?? []).map(Number);
    if (!(right > left && bottom > top)) return [];
    return [{ names: [attribute('content-desc'), attribute('text')].filter(Boolean), x: Math.round((left + right) / 2), y: Math.round((top + bottom) / 2), text: attribute('text'), left, top, right, bottom, isFocused: attribute('focused') === 'true', isField: attribute('class') === 'android.widget.EditText', isEnabled: attribute('enabled') !== 'false', isChecked: attribute('checked') === 'true' }];
  });

  // Um aviso de "não está respondendo" cobre a tela até alguém escolher. Esperar é o que uma pessoa
  // faria; o aviso não é escondido: sai contado no log, com o motivo dado pelo Android.
  const has = target => elements.find(({ names }) => names.some(name => matches(name, target)));
  const isFromApp = has(APP_ANR_DIALOG) !== undefined;
  // Nos Androids mais novos, quem trava é a tela inicial do emulador: não conta, e só fechá-la acaba com o aviso.
  const answer = has(ANR_DIALOG) && has(isFromApp ? 'Wait' : 'Close app');
  if (!answer) return elements;
  if (isFromApp) anrCount += 1;
  report(`# ANR ${isFromApp ? anrCount : 'de fora do app'}: ${has(ANR_DIALOG).names.join(' ')}`);
  shell('input', 'tap', String(answer.x), String(answer.y));
  return [];
}

/** Para uma leitura avulsa, fora de `until`: o Android às vezes devolve a tela vazia. */
function readSettledScreen() {
  for (let attempt = 1; attempt <= 10; attempt += 1) {
    const screen = readScreen();
    if (screen.length > 0) return screen;
    shell('sleep', '1');
  }
  return assert.fail('a leitura da tela voltou vazia dez vezes seguidas');
}

const matches = (name, target) => (typeof target === 'string' ? name === target : target.test(name));
const pick = (screen, target) => screen.filter(({ names }) => names.some(name => matches(name, target)));
const shows = target => screen => pick(screen, target).length > 0;
// Tela vazia é leitura que falhou, não prova de que algo saiu dela.
const isGone = target => screen => screen.length > 0 && !shows(target)(screen);
const pressAt = ({ x, y }) => shell('input', 'tap', String(x), String(y));

/** Lê a tela até `isDone`; `act` roda a cada leitura que ainda não chegou lá. */
async function until(description, isDone, { timeout = 60_000, act = () => {} } = {}) {
  const start = Date.now();
  let screen = [];
  busyReads = 0;
  while (Date.now() - start < timeout) {
    screen = readScreen();
    if (isDone(screen)) {
      report(`# ok (${Math.round((Date.now() - start) / 1000)} s${busyReads ? `, ${busyReads} leituras com a tela em mudança` : ''}): ${description}`);
      return screen;
    }
    act(screen);
    await sleep(700);
  }
  const seen = screen.flatMap(({ names, isEnabled, isChecked }) =>
    names.map(name => `${name}${isEnabled ? '' : ' [desabilitado]'}${isChecked ? ' [ligado]' : ''}`));
  return assert.fail(`tempo esgotado: ${description}. Visível: ${seen.join(' | ')}`);
}

/** Tamanho da tela em pixels: o do emulador, ou o do celular pequeno que um teste simula. */
let display = { width: 1080, height: 2400 };
/** Pelo meio da tela: num diálogo, a margem do cartão fica fora da área que rola. */
function drag(from, to) {
  const x = String(Math.round(display.width / 2));
  shell('input', 'swipe', x, String(Math.round(from * display.height)), x, String(Math.round(to * display.height)), '300');
}
const scrollDown = () => drag(0.58, 0.37);
const scrollUp = () => drag(0.37, 0.58);

const waitFor = (target, { timeout, scroll = false } = {}) =>
  until(`aparece ${target}`, shows(target), { timeout, act: () => { if (scroll) scrollDown(); } });

/** Nenhum alvo do app é tão baixo: com menos que isto à vista, está cortado. */
const MIN_VISIBLE_PX = 24;

/**
 * Toca em `target` e só segue quando `isDone` vale. Um aviso do Android pode aparecer entre a leitura
 * da tela e o toque e ficar com ele; por isso o toque é repetido se nada mudar em 10 s. `search` rola a
 * tela que o toque abriu: uma aba reabre na posição em que foi deixada.
 */
function tap(target, isDone, { timeout = 90_000, search } = {}) {
  let lastTap = 0;
  let isSearchingDown = true;
  let turnLength = 6;
  let turnSteps = 0;
  return until(`toque em ${target}`, isDone, {
    timeout,
    act: (screen) => {
      const [element] = pick(screen, target);
      // Meio escondido atrás da barra de abas, o toque cairia nela; numa nesga de poucos pixels, cairia na borda,
      // também na de um diálogo, que cobre as abas.
      const [tab] = pick(screen, /^Ajustes/);
      const isSliver = element && element.bottom - element.top < MIN_VISIBLE_PX;
      const isBehindTabs = element && tab && element.top < tab.top && element.bottom > tab.top - 20;
      if (isBehindTabs || (isSliver && (!tab || element.top < tab.top))) {
        if (element.y > display.height / 2) scrollDown(); else scrollUp();
      } else if (element && Date.now() - lastTap > 10_000) {
        pressAt(element);
        lastTap = Date.now();
      } else if (!element && lastTap === 0) {
        // Se não estava abaixo, está acima. Cada volta é maior, para passar do ponto de partida.
        if (isSearchingDown) scrollDown(); else scrollUp();
        turnSteps += 1;
        if (turnSteps === turnLength) {
          isSearchingDown = !isSearchingDown;
          turnLength += 6;
          turnSteps = 0;
        }
      } else if (search && lastTap > 0 && Date.now() - lastTap > 3000) {
        search();
      }
    },
  });
}

/** O botão pode estar abaixo da vista: só depois de achá-lo o sumiço dele prova que o diálogo fechou. */
async function cancelDialog() {
  await waitFor('Cancelar', { scroll: true });
  await tap('Cancelar', isGone('Cancelar'));
}

const isKeyboardOpen = () => /mInputShown=true/.test(shell('dumpsys', 'input_method'));

async function fill(label, value) {
  // O rótulo acima do campo tem o mesmo nome, e tocar nele não dá foco.
  const field = screen => pick(screen, label).find(({ isField }) => isField);
  let lastTry = 0;
  await until(`preenche ${label}`, screen => field(screen)?.text === value, {
    act: (screen) => {
      const element = field(screen);
      if (!element) return scrollDown();
      if (Date.now() - lastTry < 10_000) return undefined;
      pressAt(element);
      // Num campo preenchido, o toque põe o cursor no meio do número.
      shell('input', 'keyevent', KEYCODE_MOVE_END);
      for (let index = 0; index < 3; index += 1) shell('input', 'keyevent', KEYCODE_DELETE);
      shell('input', 'text', value);
      lastTry = Date.now();
      return undefined;
    },
  });
  // Só fecha o teclado; sem ele aberto, Voltar sairia do app. O avanço para o campo seguinte pode
  // chegar depois do primeiro Voltar e abri-lo de novo.
  for (let attempt = 0; attempt < 5 && isKeyboardOpen(); attempt += 1) {
    shell('input', 'keyevent', KEYCODE_BACK);
    await sleep(700);
  }
}

/**
 * Pilhas de todas as threads do app travado, com a principal primeiro. Lidas por fora do processo
 * (debuggerd): nos travamentos vistos a máquina virtual não responde, e o registro de ANR do Android
 * sai sem pilha nenhuma. Exige root, e só vale enquanto o app ainda está travado.
 */
async function reportStuckApp() {
  if (hasStuckReport) return;
  hasStuckReport = true;
  const pid = shell('pidof', PACKAGE).trim();
  if (!pid) return report('# travado: o processo do app não existe mais');
  await becomeRoot();
  const threads = adb('shell', `debuggerd -b ${pid} 2>&1 || true`).split(/\n(?="[^\n]*sysTid=)/);
  const isMain = text => new RegExp(`sysTid=${pid}\\b`).test(text);
  report(`== threads de ${pid}, ${threads.length} trechos`);
  return report([...threads.filter(isMain), ...threads.filter(text => !isMain(text))]
    .map(text => text.trim().split('\n').slice(0, isMain(text) ? 120 : 45).join('\n')).join('\n\n'));
}
let hasStuckReport = false;

// ---------- Aparelho ----------

const SDK = Number(shell('getprop', 'ro.build.version.sdk'));
const ANDROID_11 = 30;
const ANDROID_12 = 31;
const ANDROID_13 = 33;

function setAirplaneMode(isOn) {
  if (SDK >= ANDROID_11) return shell('cmd', 'connectivity', 'airplane-mode', isOn ? 'enable' : 'disable');
  // Antes do Android 11 não há comando para o modo avião: desligar as duas redes tem o mesmo efeito no app.
  for (const network of ['wifi', 'data']) shell('svc', network, isOn ? 'disable' : 'enable');
  return undefined;
}
/** O servidor para de responder sem recusar a conexão, como em sinal fraco. Exige root. */
function muteServer(isOn) {
  for (const port of ['8080', '9099']) shell('iptables', isOn ? '-I' : '-D', 'OUTPUT', '-p', 'tcp', '--dport', port, '-j', 'DROP');
}
const closeApp = () => shell('am', 'force-stop', PACKAGE);
/** Reabre com todas as telas no topo. Procurar um botão antes de o app abrir rolaria a tela que aparecesse. */
async function restartApp() {
  // Mudar a letra, o tema ou a tela faz o Android recriar o app; fechá-lo no meio disso atrapalha a reabertura.
  await sleep(3000);
  closeApp();
  openApp();
  try {
    await until('o app reabre', shows(/^Ajustes/), { timeout: 120_000 });
  } catch (error) {
    const log = shell('logcat', '-d', '-b', 'main,system,crash,events').split('\n');
    report(log.filter(line => /Fatal signal|FATAL EXCEPTION|( am_(kill|proc|crash|anr)| wm_).*ramonmenz/.test(line)).slice(-60).join('\n'));
    throw error;
  }
}
const openApp = () => report(shell('am', 'start', '-W', '-n', `${PACKAGE}/.MainActivity`).replace(/^/gm, '# '));

/**
 * Põe o aparelho num fuso em que é meio-dia e alguma coisa: o lembrete das 14:00 fica sempre de 1 a 2
 * horas à frente da medição, sem mexer no relógio. O sinal de Etc/GMT é invertido: Etc/GMT-5 é UTC+5.
 */
function moveToNoon() {
  // Sem isto, o Android volta ao fuso da rede ao sair do modo avião.
  shell('settings', 'put', 'global', 'auto_time_zone', '0');
  offsetHours = 12 - new Date().getUTCHours();
  shell('cmd', 'alarm', 'set-timezone', offsetHours === 0 ? 'Etc/GMT' : `Etc/GMT${offsetHours > 0 ? '-' : '+'}${Math.abs(offsetHours)}`);
  assertTimezone();
}
let offsetHours = 0;

function assertTimezone() {
  const sign = offsetHours < 0 ? '-' : '+';
  const expected = `${sign}${String(Math.abs(offsetHours)).padStart(2, '0')}00`;
  assert.equal(shell('date', '+%z').trim(), expected, 'o fuso do aparelho deveria ser o do teste');
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** Avisos do app gravados no Android: dia (0 = hoje), horário local e se o sistema pode atrasá-los. */
function scheduledReminders() {
  const today = Math.floor((Date.now() + offsetHours * HOUR) / DAY);
  const alarms = new Map();
  for (const block of shell('dumpsys', 'alarm').split(/(?=Alarm\{)/)) {
    const when = new RegExp(`^Alarm\\{[^}]* (?:origWhen|when) (\\d+) [^}]*${PACKAGE}\\}`).exec(block)?.[1];
    if (when === undefined || !/^.*\n\s*tag=.*expo\.modules\.notifications/.test(block)) continue;
    const local = Number(when) + offsetHours * HOUR;
    const time = new Date(local).toISOString().slice(11, 16);
    alarms.set(`${Math.floor(local / DAY) - today} ${time}`, /\bwindow=0\b/.test(block) ? 'exato' : 'pode atrasar');
  }
  return alarms;
}

async function waitForReminders(description, expected, { timing } = {}) {
  const deadline = Date.now() + 30_000;
  let alarms;
  do {
    alarms = scheduledReminders();
    const isExpected = [...alarms.keys()].sort().join() === [...expected].sort().join();
    if (isExpected && (!timing || [...alarms.values()].every(value => value === timing))) {
      return report(`# ok: ${description} (${[...new Set(alarms.values())].join(', ')})`);
    }
    await sleep(1000);
  } while (Date.now() < deadline);
  const dump = shell('dumpsys', 'alarm').split('\n');
  report(dump.filter((_line, index) => dump.slice(Math.max(0, index - 2), index + 1).some(line => line.includes(PACKAGE))).slice(0, 60).join('\n'));
  return assert.fail(`${description}: agendados ${JSON.stringify([...alarms])}`);
}

/** A imagem do emulador permite root; o adb reinicia ao mudar. */
async function becomeRoot() {
  adb('root');
  await sleep(3000);
  adb('wait-for-device');
}

/** Põe o relógio do aparelho 10 s antes da hora cheia de hoje. */
async function advanceClockTo(hour) {
  await becomeRoot();
  shell('settings', 'put', 'global', 'auto_time', '0');
  const today = Math.floor((Date.now() + offsetHours * HOUR) / DAY) * DAY - offsetHours * HOUR;
  shell('date', `@${(today + hour * HOUR) / 1000 - 10}`);
}

const isInTray = identifier =>
  new RegExp(`NotificationRecord\\(.*pkg=${PACKAGE} .*tag=${identifier} `).test(shell('dumpsys', 'notification', '--noredact'));

/** Lembretes do app que estão na barra. */
const remindersInTray = () =>
  [...shell('dumpsys', 'notification', '--noredact').matchAll(new RegExp(`NotificationRecord\\(.*pkg=${PACKAGE} .*tag=reminder-(\\S+) `, 'g'))].map(([, key]) => key);

async function waitForTray(description, isDone) {
  const deadline = Date.now() + 60_000;
  while (!isDone()) {
    if (Date.now() > deadline) {
      report(shell('dumpsys', 'notification', '--noredact').split('\n').filter(line => line.includes(PACKAGE)).slice(0, 20).join('\n'));
      assert.fail(`tempo esgotado: ${description}`);
    }
    await sleep(1000);
  }
  report(`# ok: ${description}`);
}

async function serverReadings() {
  const uid = await findUid('android@example.com');
  assert.ok(uid, 'a conta sintética deve existir no emulador de Auth');
  return listDocuments(`users/${uid}/readings`);
}

before(async () => {
  assert.ok(APK, 'defina E2E_APK com o caminho do APK');
  mkdirSync(EVIDENCE, { recursive: true });
  // O emulador tem teclado físico: sem o virtual, nada cobre o botão de salvar.
  shell('settings', 'put', 'secure', 'show_ime_with_hard_keyboard', '0');
  setAirplaneMode(false);
  moveToNoon();
  // Logo depois do boot o Android ainda ocupa a CPU com tarefas próprias.
  await sleep(20_000);
  adb('install', '-r', APK);
  openApp();
  await waitFor('Entrar com Google', { timeout: 180_000 });
  await captureThemes('entrada');
  await tap('Entrar com Google', shows(/^Autorizo o tratamento/), { timeout: 180_000 });
  await captureThemes('aceite');
  // O botão e o texto dentro dele têm o mesmo nome; só o botão informa que está desabilitado.
  await tap(/^Autorizo o tratamento/, screen => shows('Continuar')(screen) && pick(screen, 'Continuar').every(({ isEnabled }) => isEnabled));
  await tap('Continuar', shows('Pular apresentação'));
  await captureThemes('boas-vindas');
  await tap('Pular apresentação', screen => isGone('Pular apresentação')(screen) && shows('Registrar medição')(screen));
});

function keep(name, content) {
  writeFileSync(path.join(EVIDENCE, name), content);
  if (PRINTS_EVIDENCE) report(`# arquivo ${name}\n${content.toString('base64').replace(/.{1,4000}/g, '#64 $&\n')}# fim ${name}`);
}
const readBytes = (...command) => execFileSync('adb', ['exec-out', ...command], { maxBuffer: 64 * 1024 * 1024 });
const capture = name => keep(`${name}.png`, readBytes('screencap', '-p'));

const luminance = rgb => rgb
  .map(value => value / 255)
  .map(value => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
  .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);

/** Cor de fundo de um retângulo da tela (0 é preto, 1 é branco) e o contraste do ponto que mais se destaca dela. */
function contrastIn(pixels, [left, top, right, bottom]) {
  const width = pixels.readUInt32LE(0);
  const counts = new Map();
  for (let y = top; y < bottom; y += 1) {
    for (let x = left; x < right; x += 1) {
      const color = pixels.subarray(16 + (y * width + x) * 4).readUIntBE(0, 3);
      counts.set(color, (counts.get(color) ?? 0) + 1);
    }
  }
  const [[background]] = [...counts].sort((a, b) => b[1] - a[1]);
  const [base, ...others] = [background, ...counts.keys()].map(color => luminance([color >> 16, (color >> 8) & 255, color & 255]));
  return { base, contrast: Math.max(...others.map(other => (Math.max(base, other) + 0.05) / (Math.min(base, other) + 0.05))) };
}

/** Relógio e botões do sistema: legíveis e, no tema escuro, sobre fundo escuro. */
function checkSystemBars(name, theme) {
  const pixels = readBytes('screencap');
  for (const [bar, area] of [['relógio', [40, 30, 170, 105]], ['botões do sistema', [180, 2290, 900, 2385]]]) {
    const { base, contrast } = contrastIn(pixels, area);
    const result = `${name}, tema ${theme}: ${bar} com contraste ${contrast.toFixed(1)}, fundo ${base.toFixed(2)}`;
    report(`# ${result}`);
    if (contrast < 3 || (theme === 'escuro' && base > 0.2)) themeProblems.push(result);
  }
}

/** `primary` de src/theme/colors.ts. */
const PRIMARY = { claro: 0x2563eb, escuro: 0x60a5fa };

/** Calendário e relógio do Android no azul do app; a tela atrás deles está escurecida, com outros tons. */
function checkPickerColor(name, theme) {
  capture(`${name}-aberto-${theme}`);
  const pixels = readBytes('screencap');
  let count = 0;
  for (let offset = 16; offset + 3 < pixels.length; offset += 4) if (pixels.readUIntBE(offset, 3) === PRIMARY[theme]) count += 1;
  const result = `${name}, tema ${theme}: ${count} pontos no azul do app`;
  report(`# ${result}`);
  if (count < 1000) themeProblems.push(result);
}

/** No Android 10, o emulador só obedece ao administrador: sem isso, respondia "no" e tudo era conferido no claro. */
function setSystemTheme(isNight) {
  const answer = shell('su', '0', 'cmd', 'uimode', 'night', isNight);
  assert.match(answer, new RegExp(`Night mode: ${isNight}`), 'o Android troca o tema');
}

/** Captura a tela aberta nos dois temas do Android e confere o relógio e os botões do sistema. */
async function captureThemes(name) {
  for (const [theme, isNight] of [['claro', 'no'], ['escuro', 'yes']]) {
    setSystemTheme(isNight);
    await sleep(2500);
    capture(`${name}-${theme}`);
    checkSystemBars(name, theme);
  }
  setSystemTheme('no');
  await sleep(1500);
}
const themeProblems = [];

afterEach(context => {
  try {
    capture(context.name.replace(/[^a-z0-9]+/gi, '-').slice(0, 40));
  } catch (error) {
    context.diagnostic(`sem captura de tela: ${error.message}`);
  }
});

after(async () => {
  writeFileSync(path.join(EVIDENCE, 'logcat.txt'), adb('logcat', '-d', '-t', '4000'));
  // O anexo exige login no GitHub; o essencial também sai no log da execução.
  report(shell('logcat', '-d', '-s', 'ReactNativeJS:W', 'AndroidRuntime:E').split('\n').slice(-40).join('\n'));
  if (anrCount === 0) return;
  // Motivo de cada aviso e a carga da máquina naquele momento.
  report(shell('logcat', '-d', '-s', 'ActivityManager:E').split('\n').slice(0, 80).join('\n'));
  report(shell('dumpsys', 'activity', 'lastanr').split('\n').slice(0, 40).join('\n'));
  await reportStuckApp();
});

test('medição salva em modo avião sobrevive ao fechamento do app e sobe uma única vez', async () => {
  setAirplaneMode(true);
  await sleep(3000);
  await fill('Sistólica', '125');
  await fill('Diastólica', '85');
  // A oferta de segunda medição tem uma contagem de 60 s que muda a cada segundo; até ela acabar,
  // o uiautomator não consegue ler a tela. Este tempo é do teste, não do app.
  await tap('Salvar medição', shows('Não, obrigado'), { timeout: 180_000 });
  await tap('Não, obrigado', isGone('Não, obrigado'));
  await waitFor(/Pendente de sincronização/i, { scroll: true });
  assert.equal((await serverReadings()).length, 0, 'nada pode ter chegado ao servidor em modo avião');

  closeApp();
  openApp();
  // Sem rede, a sessão só abre depois que a leitura do perfil desiste.
  await tap(/^Histórico/, shows(/^125 por 85.*pendente de sincronização/i), { timeout: 180_000 });
  assert.equal((await serverReadings()).length, 0, 'a medição reaberta ainda não pode estar no servidor');

  setAirplaneMode(false);
  const deadline = Date.now() + 120_000;
  while ((await serverReadings()).length === 0 && Date.now() < deadline) await sleep(2000);
  // Margem para uma eventual cópia repetida aparecer.
  await sleep(5000);
  const readings = await serverReadings();
  assert.deepEqual(readings.map(({ fields }) => fields.systolic.integerValue), ['125']);
  await waitFor(/^125 por 85(?!.*pendente)/i);
});

test('depois da primeira medição, Registrar convida a ligar os lembretes com um toque', async () => {
  openApp();
  await tap(/^Registrar/, screen => shows('Registrar medição')(screen) && shows('Ligar lembretes')(screen), { search: scrollUp });
  capture('convite-lembretes');
  const answer = await tap('Ligar lembretes', screen => shows(ALLOW)(screen) || isGone('Ligar lembretes')(screen));
  if (shows(ALLOW)(answer)) await tap(ALLOW, screen => isGone(ALLOW)(screen) && isGone('Ligar lembretes')(screen));
  const times = () => [...new Set([...scheduledReminders().keys()].map(alarm => alarm.slice(-5)))].sort().join();
  await until('os três horários estão agendados', () => times() === '08:00,14:00,20:00');

  // Desligados de propósito, o convite não volta; os testes seguintes começam sem lembretes.
  await tap(/^Ajustes/, isSwitchOn('Ativar notificações de lembrete'), { search: scrollUp });
  await tap('Ativar notificações de lembrete', isSwitchOff('Ativar notificações de lembrete'));
  await until('nada fica agendado', () => scheduledReminders().size === 0);
  await tap(/^Registrar/, screen => shows('Registrar medição')(screen) && isGone('Ligar lembretes')(screen), { search: scrollUp });
});

test('reabrir sem rede, várias vezes seguidas, não trava o app', async () => {
  setAirplaneMode(true);
  await sleep(3000);
  for (let opening = 1; opening <= OPENINGS; opening += 1) {
    closeApp();
    openApp();
    try {
      await until(`abertura ${opening} sem rede`, shows('Registrar medição'));
    } catch (error) {
      await reportStuckApp();
      throw error;
    }
  }
  assert.equal(anrCount, 0, 'nenhum aviso de "não está respondendo"');
  // O Firestore esquece tudo ao fechar; a lista vem da cópia do aparelho, com o aviso de que pode faltar algo.
  await tap(/^Histórico/, shows(/^125 por 85(?!.*pendente)/i), { timeout: 180_000 });
  await waitFor(/^Sem resposta do servidor/, { scroll: true });
  setAirplaneMode(false);
  await waitFor(/^125 por 85(?!.*pendente)/i);
});

test('com o servidor mudo, como em sinal fraco, o app abre em segundos', async () => {
  await becomeRoot();
  // O Android continua com rede, mas os pedidos aos emuladores somem sem resposta nem erro.
  closeApp();
  muteServer(true);
  try {
    const start = Date.now();
    openApp();
    await until('abertura com o servidor mudo', shows('Registrar medição'), { timeout: 120_000 });
    // Sem o limite, o SDK de login espera 60 s. A folga é da leitura da tela, lenta no emulador.
    assert.ok(Date.now() - start < 40_000, `abriu em ${Math.round((Date.now() - start) / 1000)} s`);
  } finally {
    muteServer(false);
  }
  closeApp();
  openApp();
  await tap(/^Histórico/, shows(/^125 por 85(?!.*pendente)/i), { timeout: 180_000 });
});

test('a hora de uma medição pode ser corrigida, não só o dia', async () => {
  const SWITCH_TO_TEXT = /text input mode/i;
  const opened = await tap(/^125 por 85/, shows('Editar medição'));
  const label = pick(opened, /^Horário da medição/)[0].names.find(name => name.startsWith('Horário'));
  // Só o minuto muda: a medição continua a menos de duas horas do lembrete das 14:00, e os
  // testes seguintes contam com isso. A rodada pode ter atravessado a hora cheia; aí o 00 já é o atual.
  const [, hour, currentMinute] = /(\d\d):(\d\d)/.exec(label);
  const newMinute = currentMinute === '00' ? '01' : '00';
  const corrected = `${hour}:${newMinute}`;
  await tap(/^Horário da medição/, shows(/^OK$/i));
  // O calendário vem primeiro; confirmar o dia abre o relógio.
  await tap(/^OK$/i, shows(SWITCH_TO_TEXT));
  const minute = screen => screen.filter(({ isField }) => isField)[1];
  await tap(SWITCH_TO_TEXT, screen => minute(screen) !== undefined);
  await until(`minuto trocado de ${currentMinute} para ${newMinute}`, screen => minute(screen)?.text === newMinute, {
    act: (screen) => {
      const field = minute(screen);
      if (!field) return;
      pressAt(field);
      for (let index = 0; index < 2; index += 1) shell('input', 'keyevent', KEYCODE_DELETE);
      shell('input', 'text', newMinute);
    },
  });
  await tap(/^OK$/i, shows(new RegExp(`^Horário da medição: .*${corrected}`)));
  await tap('Salvar alterações', shows(new RegExp(`^125 por 85.*medido às ${corrected}(?!.*pendente)`)));
  const [reading] = await serverReadings();
  assert.equal(new Date(reading.fields.measuredAt.timestampValue).getUTCMinutes(), Number(newMinute), 'a hora corrigida deve chegar ao servidor');
});

test('Voltar na edição leva ao Histórico e descarta o que foi digitado', async () => {
  await tap(/^125 por 85/, shows('Editar medição'));
  await fill('Sistólica', '140');
  shell('input', 'keyevent', KEYCODE_BACK);
  await waitFor(/^125 por 85.*medido às/);
  const systolic = screen => pick(screen, 'Sistólica').find(({ isField }) => isField)?.text;
  await tap(/^125 por 85/, screen => shows('Editar medição')(screen) && systolic(screen) === '125');
  shell('input', 'keyevent', KEYCODE_BACK);
  await waitFor(/^125 por 85.*medido às/);
});

test('segurar o dedo numa aba também a abre', async () => {
  // Um toque só por aba: repetido, como em `tap`, esconderia a falha.
  const hold = async (name, isDone) => {
    const [{ x, y }] = pick(await waitFor(name), name);
    shell('input', 'swipe', String(x), String(y), String(x), String(y), '900');
    await until(`${name} aberta`, isDone);
  };
  await hold(/^Ajustes/, shows('Lembretes'));
  await hold(/^Registrar/, shows('Nova medição'));
  await hold(/^Histórico/, screen => isGone('Nova medição')(screen) && shows(/^(Tendência|Nenhuma medição ainda)/)(screen));
});

test('o número pela metade só é acusado depois de fechar o teclado', async () => {
  await restartApp();
  const field = screen => pick(screen, 'Sistólica').find(({ isField }) => isField);
  pressAt(field(await until('o campo', field)));
  await until('o teclado', isKeyboardOpen);
  shell('input', 'text', '12');
  const typed = await until('digitado', screen => field(screen)?.text === '12');
  assert.ok(isGone(/^Use 3 dígitos/)(typed), 'nada é acusado no meio da digitação');
  shell('input', 'keyevent', KEYCODE_BACK);
  await waitFor('Use 3 dígitos, como 120.');
  await restartApp();
});

let isOfferAnswered = PART !== '2' && PART !== '3';

/** Medições antigas, gravadas direto no servidor: longe dos lembretes que os testes seguintes conferem. */
async function withOldReadings(run) {
  const uid = await findUid('android@example.com');
  const existing = new Set((await listDocuments(`users/${uid}/readings`)).map(({ name }) => name));
  for (let index = 1; index <= 3; index += 1) {
    const at = { timestampValue: new Date(Date.now() - (index * 3) * DAY).toISOString() };
    const fields = {
      systolic: { integerValue: 180 + index }, diastolic: { integerValue: 110 + index }, pulse: { integerValue: 100 + index },
      note: { stringValue: 'Observação sintética: após café' }, source: { stringValue: 'manual' }, measuredAt: at, createdAt: at,
    };
    await admin(`${FIRESTORE}/users/${uid}/readings?documentId=antiga${index}`, { method: 'POST', body: JSON.stringify({ fields }) });
  }
  try {
    // Na parte 1, o teste do convite já o respondeu; nas outras, ele empurraria o formulário para fora da tela.
    if (!isOfferAnswered) {
      shell('settings', 'put', 'system', 'font_scale', '2.0');
      try {
        await restartApp();
        const screen = await waitFor('Ligar lembretes');
        capture('convite-letra-2.0');
        const heightOf = label => Math.max(0, ...pick(screen, label).filter(({ text }) => text).map(({ top, bottom }) => bottom - top));
        const [line, offer] = [heightOf('Agora não'), heightOf('Ligar lembretes')];
        report(`# convite com a letra no máximo: ${offer} px de texto, em linhas de ${line} px`);
        assert.ok(line > 0 && offer > 0, 'os dois textos do convite são lidos');
        assert.ok(offer < line * 1.5, 'com a letra no máximo, "Ligar lembretes" cabe numa linha, sem partir a palavra');
      } finally {
        shell('settings', 'put', 'system', 'font_scale', '1.0');
      }
      await restartApp();
      await tap('Agora não', isGone('Agora não'));
      isOfferAnswered = true;
    }
    await run();
  } finally {
    setSystemTheme('no');
    // Também as que o teste salvou pela tela.
    const added = (await listDocuments(`users/${uid}/readings`)).filter(({ name }) => !existing.has(name));
    for (const { name } of added) await admin(`${FIRESTORE}/${name.split('/documents/')[1]}`, { method: 'DELETE' });
    // Uma falha no meio de um diálogo não pode derrubar os testes seguintes.
    await restartApp();
  }
}

// No Android 10 só o e-mail recebe arquivos: o sistema o abre direto, sem a lista de opções.
const isSharing = () => /ResumedActivity.*((Chooser|Resolver)Activity|com\.android\.email)/.test(shell('dumpsys', 'activity', 'activities'));

test('CSV e PDF chegam à folha de compartilhamento com as medições', () => withOldReadings(async () => {
  await becomeRoot();
  const cache = `/data/data/${PACKAGE}/cache`;
  await tap(/^Histórico/, shows(/^181 por 111/), { timeout: 120_000, search: scrollDown });
  await until('o topo do Histórico', shows('Exportar CSV'), { act: scrollUp });

  await tap('Exportar CSV', shows('Período da exportação'));
  await tap('Exportar', isSharing);
  await sleep(2000);
  capture('compartilhar-csv');
  const csv = readBytes(`cat ${cache}/aferi-csv/*/*.csv`).toString();
  const rows = csv.split('\r\n');
  assert.equal(rows[0], '\uFEFFsep=;', 'o Excel precisa do BOM e do separador na primeira linha');
  for (const values of ['181;111;101', '182;112;102', '183;113;103']) assert.ok(rows.some(row => row.includes(`;${values};`)), `o CSV deveria ter ${values}`);
  assert.equal(rows.length - 2, (await serverReadings()).length, 'uma linha por medição, depois das duas de cabeçalho');
  assert.ok(csv.includes('Observação sintética: após café'), 'os acentos devem sair certos');
  shell('input', 'keyevent', KEYCODE_BACK);
  await waitFor('Gerar relatório PDF');

  await tap('Gerar relatório PDF', shows('Preparar relatório'));
  // SIGUSR1 pede ao Android que limpe a memória do app: sem quem a segure, a página que monta o PDF se perde.
  spawn('adb', ['shell', `P=$(pidof ${PACKAGE}); for i in $(seq 1 70); do kill -10 $P; sleep 0.1; done`], { stdio: 'ignore' });
  await tap('Preparar relatório', shows('Salvar ou compartilhar PDF'), { timeout: 120_000 });
  capture('revisao-pdf');
  await tap('Salvar ou compartilhar PDF', isSharing);
  await sleep(2000);
  capture('compartilhar-pdf');
  const pdf = readBytes(`cat ${cache}/aferi-relatorios/*/*.pdf`);
  keep('relatorio.pdf', pdf);
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  shell('input', 'keyevent', KEYCODE_BACK);
  await waitFor('Gerar relatório PDF');
}));

test('se o servidor se cala com o app aberto, o CSV oferece o que está no aparelho', () => withOldReadings(async () => {
  await becomeRoot();
  await tap(/^Histórico/, shows(/^181 por 111/), { timeout: 120_000, search: scrollDown });
  await until('o topo do Histórico', shows('Exportar CSV'), { act: scrollUp });
  muteServer(true);
  try {
    await tap('Exportar CSV', shows('Período da exportação'));
    // "Tudo" é a lista que o Histórico já escuta; outro período precisa perguntar ao servidor.
    await tap('Últimos 7 dias', screen => pick(screen, 'Últimos 7 dias').some(({ isChecked }) => isChecked));
    await tap('Exportar', shows(/^Sem resposta do servidor/));
    capture('csv-servidor-calado');
    await cancelDialog();
  } finally {
    muteServer(false);
  }
}));

/** Topo do teclado na tela, ou null com ele fechado. */
function keyboardTop() {
  const [, top] = /type=ime frame=\[\d+,(\d+)\]\[\d+,\d+\][^\n]*visible=true/.exec(shell('dumpsys', 'window')) ?? [];
  if (top !== undefined) return Number(top);
  if (SDK >= ANDROID_12 || !isKeyboardOpen()) return null;
  // Antes do Android 12 o formato é outro: vale a área em que o teclado recebe toques.
  const [, area] = /touchable region=SkRegion\(\(\d+,(\d+),/.exec(shell('dumpsys', 'window', 'InputMethod')) ?? [];
  return area === undefined ? null : Number(area);
}

async function openKeyboard(target) {
  await tap(target, screen => pick(screen, target).some(({ isField, isFocused }) => isField && isFocused));
  // Um campo pode estar com o foco e o teclado fechado: aí só outro toque o abre.
  let lastTap = Date.now();
  await until(`o teclado abre em ${target}`, () => keyboardTop() !== null, {
    act: (screen) => {
      const field = pick(screen, target).find(({ isField }) => isField);
      if (!field || Date.now() - lastTap < 5000) return;
      pressAt(field);
      lastTap = Date.now();
    },
  });
  await sleep(1500);
}

for (const [size, scale] of [['normal', '1.0'], ['no máximo', '2.0']]) {
  inPart(size === 'normal' ? '2' : '3')(`com a letra ${size}, o teclado não cobre o campo em uso e nada sai da tela`, () => withOldReadings(async () => {
    const problems = [];
    const checkField = (label) => {
      const field = pick(readSettledScreen(), label).find(({ isField }) => isField);
      const top = keyboardTop();
      report(`# ${label}: campo de ${field?.top} a ${field?.bottom}, teclado em ${top}`);
      if (!field || top === null || field.bottom > top) problems.push(`${label} atrás do teclado (${field?.bottom} > ${top})`);
    };
    // Só na letra normal: com ela no máximo, o campo e o botão não cabem juntos acima do teclado.
    const checkSave = async (label, name) => {
      await sleep(2000);
      shot(`${name}-salvar`);
      const button = pick(readSettledScreen(), label)[0];
      const top = keyboardTop();
      report(`# ${label}: de ${button?.top} a ${button?.bottom}, teclado em ${top}`);
      if (scale === '1.0' && (!button || top === null || button.bottom > top)) problems.push(`${label} atrás do teclado (${button?.bottom} > ${top})`);
    };
    const checkSides = (where) => {
      for (const { text, left, right } of readSettledScreen()) if (text && (left <= 0 || right >= display.width)) problems.push(`${where}: "${text}" encosta na borda`);
    };
    const shot = name => capture(`letra-${scale}-${name}`);
    shell('settings', 'put', 'system', 'font_scale', scale);
    shell('settings', 'put', 'secure', 'show_ime_with_hard_keyboard', '1');
    try {
      await restartApp();
      shot('registrar');
      checkSides('Registrar');
      // Arrastar a página com o dedo sobre um campo de número também precisa rolá-la.
      const heading = () => pick(readSettledScreen(), 'Nova medição')[0]?.top;
      const field = pick(readSettledScreen(), 'Sistólica').find(({ isField }) => isField);
      const before = heading();
      shell('input', 'swipe', String(field.x), String(field.y), String(field.x), String(field.y - 400), '300');
      await sleep(1500);
      report(`# arrastar pela Sistólica: título de ${before} para ${heading()}`);
      if (heading() === before) problems.push('arrastar com o dedo na Sistólica não rola a página');
      for (let index = 0; index < 3; index += 1) scrollUp();
      await sleep(1000);
      await openKeyboard('Sistólica');
      shot('registrar-teclado');
      checkField('Sistólica');
      // Com dois dígitos o avanço não é automático: quem leva à diastólica é a tecla de avançar do teclado.
      shell('input', 'text', '99');
      pressAt({ x: 970, y: 2178 });
      await until('a tecla de avançar leva à Diastólica', screen => pick(screen, 'Sistólica').some(({ text }) => text === '99')
        && pick(screen, 'Diastólica').some(({ isField, isFocused }) => isField && isFocused), { timeout: 10_000 });
      await openKeyboard('Sistólica');
      shell('input', 'keyevent', KEYCODE_MOVE_END);
      for (let index = 0; index < 2; index += 1) shell('input', 'keyevent', KEYCODE_DELETE);
      shell('input', 'text', '188');
      await sleep(1500);
      checkField('Diastólica');
      shell('input', 'text', '118');
      await checkSave('Salvar medição', 'registrar');
      checkField('Diastólica');
      shell('input', 'keyevent', KEYCODE_BACK);
      // Com a letra no máximo, os campos abrem um abaixo do outro, fora da vista.
      await tap('Pulso e observação', screen => pick(screen, 'Observação').some(({ isField }) => isField), { search: scrollDown });
      for (const label of ['Pulso', 'Observação']) {
        await openKeyboard(label);
        shot(`registrar-${label === 'Pulso' ? 'pulso' : 'observacao'}`);
        checkField(label);
        shell('input', 'keyevent', KEYCODE_BACK);
      }
      await sleep(1000);
      shot('registrar-teclado-fechado');

      await tap('Salvar medição', shows('Medir novamente'), { timeout: 180_000 });
      await tap('Medir novamente', shows('Segunda medição'));
      for (const label of ['Diastólica', 'Pulso']) {
        await openKeyboard(label);
        shot(`segunda-${label === 'Pulso' ? 'pulso' : 'diastolica'}`);
        checkField(label);
        shell('input', 'keyevent', KEYCODE_BACK);
      }
      await openKeyboard('Sistólica');
      shell('input', 'text', '178');
      await sleep(1000);
      shell('input', 'text', '98');
      await checkSave('Salvar segunda medição', 'segunda');
      shell('input', 'keyevent', KEYCODE_BACK);
      await cancelDialog();

      await tap(/^Histórico/, shows('Tendência'), { timeout: 120_000 });
      await sleep(1500);
      shot('historico');
      checkSides('Histórico');
      await waitFor(/^18\d por 11\d/, { timeout: 120_000, scroll: true });
      checkSides('Lista do Histórico');
      for (const [button, confirm, name] of [['Exportar CSV', 'Exportar', 'csv'], ['Gerar relatório PDF', 'Preparar relatório', 'pdf']]) {
        await tap(button, shows('Personalizado'));
        await tap('Personalizado', shows(/^Início do período/), { search: scrollDown });
        await sleep(1000);
        shot(name);
        checkSides(name);
        await waitFor(confirm, { scroll: true });
        await waitFor('Cancelar', { scroll: true });
        shot(`${name}-fim`);
        await cancelDialog();
      }
      // Uma das antigas: a observação já vem aberta.
      await tap(/^181 por 111/, shows('Editar medição'));
      shot('editar');
      await openKeyboard('Observação');
      shot('editar-observacao');
      checkField('Observação');
      shell('input', 'keyevent', KEYCODE_BACK);
      shell('input', 'keyevent', KEYCODE_BACK);
      await tap(/^Ajustes/, shows('Lembretes'), { search: scrollUp });
      await sleep(1000);
      shot('ajustes');
      checkSides('Ajustes');
      assert.deepEqual(problems, []);
    } finally {
      shell('settings', 'put', 'system', 'font_scale', '1.0');
      shell('settings', 'put', 'secure', 'show_ime_with_hard_keyboard', '0');
    }
  }));
}

inPart('3')('nos temas claro e escuro, o relógio e os botões do sistema aparecem em todas as telas', () => withOldReadings(async () => {
  await restartApp();
  await captureThemes('registrar');
  await fill('Sistólica', '188');
  await fill('Diastólica', '118');
  await captureThemes('registrar-preenchido');
  await tap('Salvar medição', shows('Medir novamente'), { timeout: 180_000 });
  await captureThemes('convite');
  await tap('Medir novamente', shows('Salvar segunda medição'));
  await captureThemes('segunda');
  await tap('Cancelar', isGone('Salvar segunda medição'));
  for (let index = 0; index < 4; index += 1) scrollDown();
  await sleep(1500);
  await captureThemes('registrar-fim');

  await tap(/^Histórico/, shows(/^18\d por 11\d/), { timeout: 120_000 });
  await captureThemes('historico');
  await tap('Exportar CSV', shows('Personalizado'));
  await tap('Personalizado', shows(/^Início do período/));
  await captureThemes('csv');
  await tap(/^Início do período/, shows(/^OK$/i));
  await sleep(1500);
  checkPickerColor('calendário', 'claro');
  await captureThemes('calendario');
  shell('input', 'keyevent', KEYCODE_BACK);
  await tap('Cancelar', isGone('Personalizado'));
  await tap(/^Excluir medição/, shows('Cancelar'));
  await captureThemes('excluir');
  await tap('Cancelar', isGone('Cancelar'));
  await tap(/^18\d por 11\d/, shows('Editar medição'));
  await captureThemes('editar');
  shell('input', 'keyevent', KEYCODE_BACK);

  await tap(/^Ajustes/, shows('Lembretes'), { search: scrollUp });
  await captureThemes('ajustes');
  for (let index = 0; index < 5; index += 1) scrollDown();
  await sleep(1500);
  await captureThemes('ajustes-fim');
  await until('o topo de Ajustes', shows('Como usar o app'), { act: scrollUp });
  await tap('Como usar o app', shows('Pular apresentação'));
  for (const [index, title] of ['Como medir do jeito certo', 'O que significa cada categoria', 'Pronto para começar'].entries()) {
    await tap('Próximo', shows(title));
    await captureThemes(`boas-vindas-${index + 2}`);
  }
  await tap('Começar a registrar', shows(/^Ajustes/));

  const checkClock = async (theme) => {
    await tap(/^Horário 1/, shows(/^OK$/i));
    await sleep(1500);
    checkPickerColor('relógio de Ajustes', theme);
    shell('input', 'keyevent', KEYCODE_BACK);
    await waitFor(/^Horário 1/);
  };

  // O escuro escolhido no app, com o Android no claro: na hora, ao reabrir, nos diálogos e no calendário.
  const chooseTheme = async (label) => {
    await tap(/^Ajustes/, shows('Lembretes'), { search: scrollUp });
    await waitFor(label, { scroll: true });
    await tap(label, screen => pick(screen, label).some(({ isChecked }) => isChecked));
    await sleep(2500);
  };
  await chooseTheme('Escuro');
  try {
    const check = async (name) => {
      await sleep(2500);
      capture(`${name}-escuro`);
      checkSystemBars(name, 'escuro');
    };
    await check('so-no-app');
    await restartApp();
    await check('so-no-app-ao-abrir');
    await tap(/^Histórico/, shows(/^18\d por 11\d/), { timeout: 120_000 });
    await tap('Exportar CSV', shows('Personalizado'));
    await check('so-no-app-dialogo');
    await tap('Personalizado', shows(/^Início do período/));
    await tap(/^Início do período/, shows(/^OK$/i));
    await sleep(1500);
    checkPickerColor('calendário', 'escuro');
    shell('input', 'keyevent', KEYCODE_BACK);
    await cancelDialog();
    await tap(/^Ajustes/, shows('Lembretes'), { search: scrollUp });
    await checkClock('escuro');
  } finally {
    await chooseTheme('Automático');
  }
  await until('o topo de Ajustes', shows(/^Horário 1/), { act: scrollUp });
  await checkClock('claro');
  assert.deepEqual(themeProblems, []);
}));

inPart('2')('num celular pequeno com gestos e letra no máximo, todas as telas podem ser usadas', () => withOldReadings(async () => {
  const problems = [];
  const show = async (name) => {
    await sleep(1500);
    capture(`pequeno-${name}`);
    for (const { text, left, right } of readSettledScreen()) if (text && (left <= 0 || right >= display.width)) problems.push(`${name}: "${text}" encosta na borda`);
  };
  // 360 x 760 dp, a largura dos celulares de entrada.
  display = { width: 720, height: 1520 };
  shell('wm', 'size', '720x1520');
  shell('wm', 'density', '320');
  shell('settings', 'put', 'system', 'font_scale', '2.0');
  shell('cmd', 'overlay', 'enable-exclusive', '--category', 'com.android.internal.systemui.navbar.gestural');
  await sleep(5000);
  try {
    await restartApp();
    await show('registrar');
    await fill('Sistólica', '188');
    await fill('Diastólica', '118');
    await show('registrar-preenchido');
    await tap('Pulso e observação', screen => pick(screen, 'Observação').some(({ isField }) => isField), { search: scrollDown });
    await show('registrar-detalhes');
    await tap('Salvar medição', shows('Medir novamente'), { timeout: 180_000, search: scrollDown });
    await show('convite');
    await tap('Medir novamente', shows('Segunda medição'));
    await show('segunda');
    await fill('Sistólica', '184');
    await fill('Diastólica', '114');
    await waitFor('Salvar segunda medição', { scroll: true });
    await show('segunda-fim');
    await tap('Salvar segunda medição', shows('Média das duas medições'), { timeout: 120_000 });
    await show('resumo');
    await waitFor('Concluir', { scroll: true });
    await show('resumo-fim');
    await tap('Concluir', isGone('Concluir'));
    await restartApp();
    for (const part of [1, 2, 3, 4]) {
      for (let index = 0; index < 2; index += 1) scrollDown();
      await show(`registrar-parte-${part}`);
    }

    await tap(/^Histórico/, shows('Tendência'), { timeout: 120_000 });
    await show('historico');
    await tap('Gerar relatório PDF', shows('Período do relatório'));
    await tap('Personalizado', shows(/^Início do período/), { search: scrollDown });
    await show('pdf');
    await tap('Preparar relatório', shows('Revisar relatório'), { timeout: 120_000 });
    await show('pdf-revisao');
    await waitFor('Salvar ou compartilhar PDF', { scroll: true });
    await waitFor('Cancelar', { scroll: true });
    await show('pdf-revisao-fim');
    await cancelDialog();
    await tap(/^Excluir medição/, shows('Excluir medição?'));
    await show('excluir');
    await cancelDialog();
    await show('historico-lista');
    await tap(/^18\d por 11\d/, shows('Editar medição'));
    await show('editar');
    shell('input', 'keyevent', KEYCODE_BACK);

    await tap(/^Ajustes/, shows('Lembretes'), { search: scrollUp });
    await show('ajustes');
    for (const part of [1, 2, 3, 4, 5]) {
      for (let index = 0; index < 2; index += 1) scrollDown();
      await show(`ajustes-parte-${part}`);
    }
    await tap('Como usar o app', shows('Pular apresentação'));
    await show('boas-vindas');
    for (const [index, title] of ['Como medir do jeito certo', 'O que significa cada categoria', 'Pronto para começar'].entries()) {
      await tap('Próximo', shows(title));
      await show(`boas-vindas-${index + 2}`);
    }
    await tap('Começar a registrar', shows(/^Ajustes/));
    assert.deepEqual(problems, []);
  } finally {
    display = { width: 1080, height: 2400 };
    shell('wm', 'size', 'reset');
    shell('wm', 'density', 'reset');
    shell('settings', 'put', 'system', 'font_scale', '1.0');
    shell('cmd', 'overlay', 'enable-exclusive', '--category', 'com.android.internal.systemui.navbar.threebutton');
    await sleep(5000);
  }
}));

inPart('2')('quando o aviso de pendente some, a linha do Histórico não muda de altura, em qualquer tamanho de letra', () => withOldReadings(async () => {
  const problems = [];
  /** Só com a linha inteira à vista, longe da data presa no topo e da barra de abas: cortada, a altura lida seria menor. */
  const [highest, lowest] = [display.height * 0.2, display.height * 0.8];
  const heightOf = async (row) => {
    const find = screen => pick(screen, row).find(({ top, bottom }) => top > highest && bottom < lowest);
    const screen = await until(`a linha inteira de ${row}`, find, {
      act: (seen) => { if (pick(seen, row)[0]?.top <= highest) scrollUp(); else scrollDown(); },
    });
    const { top, bottom } = find(screen);
    return bottom - top;
  };
  try {
    // Sempre a medição do meio: a última não sobe o bastante para sair de perto da barra de abas.
    for (const [index, scale] of ['1.0', '1.3', '2.0'].entries()) {
      shell('settings', 'put', 'system', 'font_scale', scale);
      await restartApp();
      const [before, after] = [`1${8 - index}2 por 112`, `1${7 - index}2 por 112`];
      await tap(/^Histórico/, shows('Tendência'), { timeout: 120_000 });
      await tap(new RegExp(`^${before}`), shows('Editar medição'));
      setAirplaneMode(true);
      await sleep(3000);
      await fill('Sistólica', `1${7 - index}2`);
      await tap('Salvar alterações', shows('Tendência'), { search: scrollUp });
      const pending = await heightOf(new RegExp(`^${after}.*pendente`));
      capture(`pendente-letra-${scale}`);
      setAirplaneMode(false);
      const sent = new RegExp(`^${after}(?!.*pendente)`);
      await until('o aviso some', shows(sent), { timeout: 120_000 });
      const synced = await heightOf(sent);
      capture(`enviada-letra-${scale}`);
      report(`# letra ${scale}: linha de ${pending} px com o aviso e ${synced} px sem ele`);
      if (pending !== synced) problems.push(`letra ${scale}: ${pending} px com o aviso, ${synced} px sem ele`);
    }
    assert.deepEqual(problems, []);
  } finally {
    setAirplaneMode(false);
    shell('settings', 'put', 'system', 'font_scale', '1.0');
  }
}));

inPart('3')('com o celular deitado, o que foi digitado continua e dá para terminar a medição', () => withOldReadings(async () => {
  const problems = [];
  const show = async (name) => {
    await sleep(1500);
    capture(`deitado-${name}`);
    for (const { text, left, right } of readSettledScreen()) if (text && (left <= 0 || right >= display.width)) problems.push(`${name}: "${text}" encosta na borda`);
  };
  // Um teclado de tela cheia esconderia o rótulo, e daria para trocar um número pelo outro.
  const checkField = (where) => {
    const field = pick(readSettledScreen(), 'Diastólica').find(({ isField }) => isField);
    report(`# deitado, ${where}: Diastólica de ${field?.top} a ${field?.bottom}, teclado em ${keyboardTop()}`);
    if (!field || field.bottom > keyboardTop()) problems.push(`${where}: Diastólica atrás do teclado`);
  };
  const turn = async (rotation) => {
    shell('settings', 'put', 'system', 'accelerometer_rotation', '0');
    shell('settings', 'put', 'system', 'user_rotation', rotation);
    display = rotation === '1' ? { width: 2400, height: 1080 } : { width: 1080, height: 2400 };
    await sleep(3000);
  };
  shell('settings', 'put', 'secure', 'show_ime_with_hard_keyboard', '1');
  try {
    await restartApp();
    await fill('Sistólica', '187');
    await turn('1');
    await until('a Sistólica continua preenchida', screen => pick(screen, 'Sistólica').some(({ text }) => text === '187'), { act: scrollDown });
    await show('registrar');
    await openKeyboard('Diastólica');
    capture('deitado-teclado');
    checkField('Registrar');
    shell('input', 'text', '117');
    await sleep(1000);
    if (isKeyboardOpen()) shell('input', 'keyevent', KEYCODE_BACK);
    await waitFor('Salvar medição', { scroll: true });
    await show('registrar-salvar');
    await tap('Salvar medição', shows('Medir novamente'), { timeout: 180_000 });
    await show('convite');
    await tap('Medir novamente', shows('Segunda medição'));
    await show('segunda');
    await openKeyboard('Diastólica');
    capture('deitado-segunda-teclado');
    checkField('Segunda medição');
    shell('input', 'keyevent', KEYCODE_BACK);
    await cancelDialog();
    await tap(/^Histórico/, shows('Tendência'), { timeout: 120_000 });
    await show('historico');
    await tap('Gerar relatório PDF', shows('Período do relatório'));
    await show('pdf');
    await cancelDialog();
    await waitFor(/^187 por 117/, { scroll: true });
    await show('historico-lista');
    await tap(/^Ajustes/, shows('Lembretes'), { search: scrollUp });
    await show('ajustes');
    assert.deepEqual(problems, []);
  } finally {
    await turn('0');
    shell('settings', 'put', 'secure', 'show_ime_with_hard_keyboard', '0');
  }
}));

test('Voltar depois de pular a apresentação não a reabre', async () => {
  setAirplaneMode(false);
  await tap(/^Ajustes/, shows('Lembretes'), { search: scrollUp });
  await tap('Como usar o app', shows('Pular apresentação'));
  await tap('Pular apresentação', screen => isGone('Pular apresentação')(screen) && shows('Registrar medição')(screen));
  shell('input', 'keyevent', KEYCODE_BACK);
  await sleep(3000);
  await until('as boas-vindas não voltam', isGone('Pular apresentação'), { timeout: 10_000 });
});

// Horários padrão do app; a medição do primeiro teste foi feita pouco antes das 14:00.
const EVERY_DAY = ['0 14:00', '0 20:00', '1 08:00'];
const WITHOUT_NEXT = ['0 20:00', '1 08:00', '1 14:00', '2 14:00', '3 14:00', '4 14:00', '5 14:00', '6 14:00'];
const withFollowUp = alarms => alarms.map(alarm => alarm.replace(':00', ':30'));

const isSwitchOn = label => screen => pick(screen, label).some(({ isChecked }) => isChecked);
const isSwitchOff = label => screen => shows(label)(screen) && !isSwitchOn(label)(screen);

// O tema do Android decide se o botão sai em maiúsculas.
const ALLOW = /^Allow$/i;

/** Em Ajustes. Não faz nada se os lembretes já estiverem ligados. */
async function turnRemindersOn() {
  // Sem salvar nada antes: ligar já vale para os três horários que a tela mostra ativos.
  const permission = () => /POST_NOTIFICATIONS: granted=\w+/.exec(shell('dumpsys', 'package', PACKAGE))?.[0] ?? 'POST_NOTIFICATIONS ausente';
  report(`# antes de ligar: ${permission()}`);
  if (isSwitchOn('Ativar notificações de lembrete')(readSettledScreen())) return;
  // Com a permissão já dada, o Android não pergunta: insistir no toque desligaria os lembretes.
  const isOn = isSwitchOn('Ativar notificações de lembrete');
  const screen = await tap('Ativar notificações de lembrete', current => shows(ALLOW)(current) || isOn(current));
  if (shows(ALLOW)(screen)) await tap(ALLOW, isOn);
  report(`# depois de ligar: ${permission()}`);
}

test('lembrete seguinte é dispensado por quem acabou de medir, e só ele', async () => {
  assertTimezone();
  openApp(); // o teste anterior sai do app com Voltar
  await tap(/^Ajustes/, shows('Lembretes'), { search: scrollUp });
  await turnRemindersOn();
  // Antes do Android 12 não há permissão a pedir: os avisos já nascem exatos.
  await waitForReminders('o aviso das 14:00 de hoje não está agendado', WITHOUT_NEXT, { timing: SDK >= ANDROID_12 ? 'pode atrasar' : 'exato' });

  await tap('Ativar o segundo aviso', () => scheduledReminders().has('0 20:30'));
  await waitForReminders('o segundo aviso das 14:00 também não', [...WITHOUT_NEXT, ...withFollowUp(WITHOUT_NEXT)]);
  await tap('Ativar o segundo aviso', () => !scheduledReminders().has('0 20:30'));
});

test('a permissão de alarmes aberta por Ajustes torna os avisos exatos', async () => {
  if (SDK < ANDROID_12) return assert.ok(isGone('Permitir avisos na hora certa')(readSettledScreen()), 'não há o que permitir nesta versão');
  await tap('Permitir avisos na hora certa', shows(/^Alarms & reminders$/i));
  await tap('Aferi', shows(/^Allow setting alarms and reminders/i));
  await tap(/^Allow setting alarms and reminders/i, () => /allow/.test(shell('appops', 'get', PACKAGE, 'SCHEDULE_EXACT_ALARM')));
  openApp();
  await until('o pedido some depois de permitir', screen => isSwitchOn('Ativar notificações de lembrete')(screen) && isGone('Permitir avisos na hora certa')(screen));
  return waitForReminders('os avisos são exatos', WITHOUT_NEXT, { timing: 'exato' });
});

test('sem rede, mudar os horários vale na hora, sobrevive ao fechamento do app e sobe depois', async () => {
  const times = () => [...scheduledReminders().keys()].map(alarm => alarm.slice(-5));
  const isWithoutMorning = () => !times().includes('08:00') && times().includes('14:00') && times().includes('20:00');
  setAirplaneMode(true);
  await sleep(3000);
  await tap(/^Ajustes/, shows('Lembretes'), { search: scrollUp });
  await tap('Ativar horário 1', isSwitchOff('Ativar horário 1'));
  await waitFor(/^Sem resposta do servidor\. A mudança já vale neste aparelho/);
  await until('a agenda perde as 08:00 sem rede', isWithoutMorning);

  // Forçar a parada também apaga os alarmes do Android: só a cópia no aparelho os refaz sem rede.
  closeApp();
  openApp();
  await until('a agenda volta sem rede, com a mudança', isWithoutMorning, { timeout: 180_000 });
  // Pela posição na lista, 14:00 e 20:00 ocupariam os dois primeiros horários.
  await tap(/^Ajustes/, screen => isSwitchOn('Ativar notificações de lembrete')(screen) && isSwitchOff('Ativar horário 1')(screen), { search: scrollUp });

  setAirplaneMode(false);
  const uid = await findUid('android@example.com');
  const serverTimes = async () => (await getDocument(`users/${uid}`)).fields.reminderTimes.arrayValue.values.map(({ stringValue }) => stringValue).join();
  const deadline = Date.now() + 120_000;
  while (await serverTimes() !== '14:00,20:00') {
    assert.ok(Date.now() < deadline, 'a mudança deveria chegar ao servidor');
    await sleep(2000);
  }
  await until('o aviso de envio pendente some', isGone(/^Sem resposta do servidor/));

  await tap('Ativar horário 1', isSwitchOn('Ativar horário 1'));
  await waitForReminders('os três horários voltaram', WITHOUT_NEXT);
});

test('com as notificações bloqueadas no Android, Registrar avisa e leva a permitir', async () => {
  const MASTER = /^(All Aferi notifications|Show notifications)/i;
  // Até o Android 12, bloquear esconde os canais do app. Depois há uma permissão, e a tela do 16 nem lista os canais ao abrir.
  const isAllowed = screen => (SDK >= ANDROID_13
    ? /POST_NOTIFICATIONS: granted=true/.test(shell('dumpsys', 'package', PACKAGE))
    : shows(/^Lembretes de medição/)(screen));
  openApp();
  await tap(/^Ajustes/, shows('Lembretes'), { search: scrollUp });
  await turnRemindersOn();
  await sleep(3000);
  const planned = [...scheduledReminders().keys()];
  shell('am', 'start', '-a', 'android.settings.APP_NOTIFICATION_SETTINGS', '--es', 'android.provider.extra.APP_PACKAGE', PACKAGE);
  await waitFor(MASTER);
  await tap(MASTER, screen => shows(MASTER)(screen) && !isAllowed(screen));

  openApp();
  // Ajustes mostra o mesmo aviso: só o título diz em que tela se está.
  await tap(/^Registrar/, screen => shows('Registrar medição')(screen) && shows('Permitir notificações')(screen), { search: scrollUp });
  capture('lembretes-bloqueados');
  // O Android 13+ ainda pode perguntar; antes disso, só a tela de notificações do app libera.
  const answer = await tap('Permitir notificações', screen => shows(ALLOW)(screen) || shows(MASTER)(screen));
  if (shows(ALLOW)(answer)) {
    await tap(ALLOW, isGone(ALLOW));
  } else {
    await tap(MASTER, isAllowed);
    shell('input', 'keyevent', KEYCODE_BACK);
  }
  await until('o aviso some ao voltar', screen => isGone('Permitir notificações')(screen) && shows('Registrar medição')(screen));
  await waitForReminders('os lembretes continuam agendados', planned);
});

/** Toca no aviso que está na barra: o formulário abre já com o teclado. */
async function openReminder() {
  shell('cmd', 'statusbar', 'expand-notifications');
  // O formulário, e não o título: a tela pode estar rolada desde os testes anteriores.
  await tap('Hora de medir sua pressão', screen => pick(screen, 'Sistólica').some(({ isField }) => isField));
  await until('o teclado abre na Sistólica', isKeyboardOpen);
}

test('apagar a medição devolve o aviso, que chega na hora e abre o formulário', async () => {
  await tap(/^Histórico/, shows(/^Excluir medição de/));
  await tap(/^Excluir medição de/, shows('Excluir'));
  // A janela de confirmação cobre a lista: sem ela fechada, a medição só está escondida.
  await tap('Excluir', screen => isGone('Cancelar')(screen) && isGone(/^125 por 85/)(screen));
  await waitForReminders('o aviso das 14:00 de hoje voltou', EVERY_DAY, { timing: 'exato' });

  // Fora da tela Registrar, para provar que é o toque no aviso que leva a ela.
  shell('input', 'keyevent', KEYCODE_HOME);
  await advanceClockTo(14);
  await sleep(15_000);
  await openReminder();
});

test('medir com o app aberto pelo ícone tira o lembrete da barra', async () => {
  shell('cmd', 'statusbar', 'collapse');
  shell('input', 'keyevent', KEYCODE_HOME);
  await advanceClockTo(20);
  await waitForTray('o aviso das 20:00 está na barra', () => isInTray('reminder-20:00'));

  openApp();
  await fill('Sistólica', '118');
  await fill('Diastólica', '76');
  // A tela ficou montada desde as 14:00; o horário mostrado precisa ser o de agora.
  await waitFor(/^Horário da medição: .*20:0\d/, { scroll: true });
  assert.ok(isInTray('reminder-20:00'), 'abrir o app sem medir não pode tirar o aviso');
  // Sem ler a tela depois do toque: a contagem da segunda medição a mantém em mudança.
  await tap('Salvar medição', () => !isInTray('reminder-20:00'));
});

test('com o relógio horas adiantado, a medição chega ao servidor com a hora certa', async () => {
  // A medição de 118 por 76 do teste anterior, feita às 20:00 do aparelho.
  const find = async () => (await serverReadings()).find(({ fields }) => fields.systolic.integerValue === '118');
  const deadline = Date.now() + 60_000;
  while (!(await find()) && Date.now() < deadline) await sleep(2000);
  const reading = await find();
  assert.ok(reading, 'a medição não pode se perder');
  const distance = Math.abs(Date.parse(reading.fields.measuredAt.timestampValue) - Date.now());
  assert.ok(distance < 5 * 60_000, `hora do servidor, e não a do aparelho: diferença de ${distance} ms`);
});

test('o convite esquecido não junta a medição seguinte à anterior', async () => {
  // O teste anterior salvou 118 por 76 e não respondeu ao convite da segunda medição.
  shell('input', 'keyevent', KEYCODE_HOME);
  await advanceClockTo(21);
  // O relógio do aparelho está à frente do servidor: com rede, a hora da medição seria corrigida.
  setAirplaneMode(true);
  openApp();
  // Com o convite aberto, a leitura da tela só traz ele, sem as abas nem os campos.
  await until('o convite some e o formulário volta', screen =>
    shows(/^Ajustes/)(screen) && pick(screen, 'Sistólica').some(({ isField }) => isField), { act: scrollUp });
  await fill('Sistólica', '142');
  await fill('Diastólica', '91');
  await tap('Salvar medição', shows('Não, obrigado'), { timeout: 180_000 });
  await tap('Não, obrigado', isGone('Não, obrigado'));
  // Juntada à anterior, apareceria a média das duas.
  await tap(/^Histórico/, shows(/^142 por 91/));
});

test('o lembrete seguinte, com o app ainda aberto, também abre com o teclado', async () => {
  shell('input', 'keyevent', KEYCODE_HOME);
  await advanceClockTo(24 + 8);
  await waitForTray('o aviso das 08:00 do dia seguinte está na barra', () => isInTray('reminder-08:00'));
  assert.equal(isKeyboardOpen(), false, 'fora do app, o teclado está fechado');
  await openReminder();
});

test('"Lembrar em 30 min" adia o aviso com o app fechado, e medir antes cancela o adiado', async () => {
  const snooze = async (identifier, name) => {
    shell('cmd', 'statusbar', 'expand-notifications');
    await waitFor(/^Lembrar em 30 min$/i);
    capture(name);
    await tap(/^Lembrar em 30 min$/i, () => !isInTray(identifier));
  };
  const extra = () => [...scheduledReminders().keys()].filter(alarm => !/(08|14|20):00$/.test(alarm));

  shell('cmd', 'statusbar', 'collapse');
  shell('input', 'keyevent', KEYCODE_HOME);
  await sleep(2000);
  // Como o Android faz para liberar memória; o `force-stop` apagaria os avisos.
  shell('am', 'kill', PACKAGE);
  await advanceClockTo(24 + 14);
  await waitForTray('o aviso das 14:00 está na barra', () => isInTray('reminder-14:00'));
  await snooze('reminder-14:00', 'lembrete-na-barra');
  await until('há um aviso para 30 minutos depois', () => /^1 14:3\d$/.test(extra().join()));
  assert.equal(scheduledReminders().get(extra()[0]), 'exato');
  assert.doesNotMatch(shell('dumpsys', 'activity', 'activities'), new RegExp(`Resumed.*${PACKAGE}/`), 'o app não abriu');

  await advanceClockTo(24 + 14.6);
  await waitForTray('o aviso adiado está na barra', () => isInTray('reminder-snoozed'));
  await snooze('reminder-snoozed', 'lembrete-adiado');
  await until('pode ser adiado de novo', () => /^1 15:0\d$/.test(extra().join()));

  shell('cmd', 'statusbar', 'collapse');
  openApp();
  await waitFor(/^Ajustes/, { search: scrollUp });
  assert.equal(extra().length, 1, 'abrir o app sem medir mantém o aviso adiado');
  await fill('Sistólica', '121');
  await fill('Diastólica', '79');
  await tap('Salvar medição', shows('Não, obrigado'), { timeout: 180_000 });
  await until('medir cancela o aviso adiado', () => extra().length === 0);
  await tap('Não, obrigado', isGone('Não, obrigado'));
});

test('o lembrete novo toma o lugar do anterior na barra', async () => {
  shell('cmd', 'statusbar', 'collapse');
  shell('input', 'keyevent', KEYCODE_HOME);
  await advanceClockTo(24 + 20);
  await waitForTray('o aviso das 20:00 está na barra', () => isInTray('reminder-20:00'));
  await advanceClockTo(48 + 8);
  await waitForTray('o aviso das 08:00 está na barra', () => isInTray('reminder-08:00'));
  // O aviso novo aparece e o antigo sai em passos separados.
  await sleep(5000);
  shell('cmd', 'statusbar', 'expand-notifications');
  await sleep(3000);
  capture('um-lembrete-na-barra');
  const canSnooze = shows(/^Lembrar em 30 min$/i)(readSettledScreen());
  shell('cmd', 'statusbar', 'collapse');
  assert.deepEqual(remindersInTray(), ['08:00'], 'só o lembrete mais novo fica na barra');
  assert.ok(canSnooze, 'com um aviso só, o botão de adiar fica à vista');
});

// Por último: reiniciar o aparelho zera o relógio adiantado e as notificações dos testes anteriores.
test('depois de atualizar o app e de reiniciar o celular, os lembretes chegam sem abrir o app', async () => {
  shell('cmd', 'statusbar', 'collapse');
  await becomeRoot();
  shell('date', `@${Math.floor(Date.now() / 1000)}`);
  // O emulador volta a UTC ao reiniciar; um celular guarda o fuso.
  shell('cmd', 'alarm', 'set-timezone', 'Etc/GMT');
  offsetHours = 0;
  if (SDK >= ANDROID_12) shell('appops', 'set', PACKAGE, 'SCHEDULE_EXACT_ALARM', 'allow');
  closeApp();
  openApp();
  await tap(/^Ajustes/, shows('Lembretes'), { search: scrollUp });
  await turnRemindersOn();
  // A agenda é refeita ao abrir: espera ela parar de mudar.
  await sleep(5000);
  const planned = [...scheduledReminders().keys()];
  report(`# agenda antes: ${planned.sort().join(', ')}`);
  assert.ok(['08:00', '14:00', '20:00'].every(time => planned.some(alarm => alarm.endsWith(time))), 'os três horários estão agendados');
  shell('input', 'keyevent', KEYCODE_HOME);

  adb('install', '-r', APK);
  await waitForReminders('a agenda sobrevive à atualização do app', planned, { timing: 'exato' });

  // Como no menu do celular: o `adb reboot` não espera o Android gravar as permissões.
  try {
    shell('svc', 'power', 'reboot');
  } catch {
    report('# a conexão caiu com o reinício, como esperado');
  }
  await sleep(10_000);
  adb('wait-for-device');
  const deadline = Date.now() + 240_000;
  const hasBooted = () => {
    try {
      return shell('getprop', 'sys.boot_completed').trim() === '1';
    } catch {
      return false; // o adb ainda está voltando
    }
  };
  while (!hasBooted()) {
    assert.ok(Date.now() < deadline, 'o Android deveria terminar de reiniciar');
    await sleep(3000);
  }
  // O Android avisa os apps aos poucos depois de ligar.
  await sleep(45_000);
  assertTimezone();
  if (SDK >= ANDROID_12) report(`# alarmes exatos depois de reiniciar: ${shell('appops', 'get', PACKAGE, 'SCHEDULE_EXACT_ALARM').trim()}`);
  await waitForReminders('a agenda volta depois de reiniciar o celular', planned, { timing: 'exato' });

  // Chaves "dia HH:MM", na ordem em que os avisos tocam.
  const [day, hour] = planned.sort()[0].split(/[ :]/).map(Number);
  await advanceClockTo(day * 24 + hour);
  await waitForTray('o aviso seguinte chega sem ninguém abrir o app', () =>
    new RegExp(`NotificationRecord\\(.*pkg=${PACKAGE} .*tag=reminder-`).test(shell('dumpsys', 'notification', '--noredact')));
  assert.doesNotMatch(shell('dumpsys', 'activity', 'activities'), new RegExp(`${PACKAGE}/\\.MainActivity`), 'nenhuma tela do app foi aberta');
});

test('depois de mudar o fuso, os lembretes seguem o horário novo sem abrir o app', async () => {
  const times = () => [...new Set([...scheduledReminders().keys()].map(alarm => alarm.slice(-5)))].sort().join();
  assert.equal(times(), '08:00,14:00,20:00', 'antes de mudar, os três horários estão certos');
  // Cinco horas à frente: sem refazer a agenda, os avisos passariam a 13:00, 19:00 e 01:00.
  offsetHours = 5;
  shell('cmd', 'alarm', 'set-timezone', 'Etc/GMT-5');
  assertTimezone();
  await until('os três horários valem no fuso novo', () => times() === '08:00,14:00,20:00', { timeout: 60_000 });
  assert.ok([...scheduledReminders().values()].every(timing => timing === 'exato'), 'os avisos continuam exatos');
  assert.doesNotMatch(shell('dumpsys', 'activity', 'activities'), new RegExp(`${PACKAGE}/\\.MainActivity`), 'nenhuma tela do app foi aberta');
});

// Por último: a conta deixa de existir. Na parte 2, o relógio do aparelho não foi mexido.
inPart('2')('com a conta excluída em outro aparelho, o app aberto diz isso e apaga o que guardou', async () => {
  const uid = await findUid('android@example.com');
  await restartApp();
  await fill('Sistólica', '119');
  await fill('Diastólica', '77');
  await tap('Salvar medição', shows('Não, obrigado'), { timeout: 180_000 });
  await tap('Não, obrigado', isGone('Não, obrigado'));
  await tap(/^Histórico/, shows(/^119 por 77(?!.*pendente)/i), { timeout: 120_000 });
  await becomeRoot();
  const copies = () => shell('ls', `/data/data/${PACKAGE}/files/aferi-historico`);
  for (let attempt = 0; attempt < 20 && !copies().includes(uid); attempt += 1) await sleep(1000);
  assert.ok(copies().includes(uid), 'a cópia do Histórico está no aparelho');

  // A mesma ordem do app: marcador, dados e, por último, a conta de acesso.
  await admin(`${FIRESTORE}/accountDeletions/${uid}`, { method: 'PATCH', body: '{"fields":{}}' });
  await waitFor('Exclusão pendente');
  for (const { name } of await listDocuments(`users/${uid}/readings`)) {
    await admin(`${FIRESTORE}/users/${uid}/readings/${name.split('/').pop()}`, { method: 'DELETE' });
  }
  await admin(`${FIRESTORE}/users/${uid}`, { method: 'DELETE' });
  await deleteAuthAccount(uid);
  await waitFor('Conta excluída');
  assert.ok(!copies().includes(uid), 'nada da conta fica no aparelho');
  await tap('OK', shows('Entrar com Google'));
});
