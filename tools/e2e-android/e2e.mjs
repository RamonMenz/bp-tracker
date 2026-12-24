// E2E do APK release num emulador Android, contra os emuladores de Auth e Firestore. Dados sintéticos.
// Uso: ver README.md. A tela é lida e tocada só com adb (uiautomator), sem framework adicional.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, afterEach, before, test } from 'node:test';

import { findUid, listDocuments } from '../e2e-web/harness.mjs';

const PACKAGE = 'com.ramonmenz.bptracker';
const APK = process.env.E2E_APK;
const EVIDENCE = process.env.E2E_EVIDENCE ?? 'e2e-android-evidence';
const KEYCODE_BACK = '4';
const KEYCODE_DELETE = '67';

const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const shell = (...args) => adb('shell', ...args);
const report = text => process.stdout.write(`${text}\n`);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// ---------- Tela ----------

const decode = value => value
  .replace(/&#(\d+);/g, (_match, code) => String.fromCodePoint(Number(code)))
  .replaceAll('&quot;', '"').replaceAll('&apos;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');

const ANR_DIALOG = /isn't responding$/;
// Threads que explicam uma tela parada: interface, desenho e JavaScript.
const ANR_THREADS = ['main"', 'RenderThread"', 'mqt_'];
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
    return [{ names: [attribute('content-desc'), attribute('text')].filter(Boolean), x: Math.round((left + right) / 2), y: Math.round((top + bottom) / 2), text: attribute('text'), isField: attribute('class') === 'android.widget.EditText', isEnabled: attribute('enabled') !== 'false' }];
  });

  // Um aviso de "não está respondendo" cobre a tela até alguém escolher. Esperar é o que uma pessoa
  // faria; o aviso não é escondido: sai contado no log, com o motivo dado pelo Android.
  const has = target => elements.find(({ names }) => names.some(name => matches(name, target)));
  const wait = has(ANR_DIALOG) && has('Wait');
  if (!wait) return elements;
  anrCount += 1;
  report(`# ANR ${anrCount}: ${has(ANR_DIALOG).names.join(' ')}`);
  shell('input', 'tap', String(wait.x), String(wait.y));
  return [];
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
  return assert.fail(`tempo esgotado: ${description}. Visível: ${screen.flatMap(({ names }) => names).join(' | ')}`);
}

const scrollDown = () => shell('input', 'swipe', '500', '1400', '500', '900', '300');

const waitFor = (target, { timeout, scroll = false } = {}) =>
  until(`aparece ${target}`, shows(target), { timeout, act: () => { if (scroll) scrollDown(); } });

/**
 * Toca em `target` e só segue quando `isDone` vale. Um aviso do Android pode aparecer entre a leitura
 * da tela e o toque e ficar com ele; por isso o toque é repetido se nada mudar em 10 s.
 */
function tap(target, isDone, { timeout = 90_000 } = {}) {
  let lastTap = 0;
  return until(`toque em ${target}`, isDone, {
    timeout,
    act: (screen) => {
      const [element] = pick(screen, target);
      if (element && Date.now() - lastTap > 10_000) {
        pressAt(element);
        lastTap = Date.now();
      } else if (!element && lastTap === 0) {
        scrollDown();
      }
    },
  });
}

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
      for (let index = 0; index < 3; index += 1) shell('input', 'keyevent', KEYCODE_DELETE);
      shell('input', 'text', value);
      lastTry = Date.now();
      return undefined;
    },
  });
  // Só fecha o teclado; sem ele aberto, Voltar sairia do app.
  if (/mInputShown=true/.test(shell('dumpsys', 'input_method'))) shell('input', 'keyevent', KEYCODE_BACK);
}

// ---------- Aparelho ----------

const setAirplaneMode = isOn => shell('cmd', 'connectivity', 'airplane-mode', isOn ? 'enable' : 'disable');
const closeApp = () => shell('am', 'force-stop', PACKAGE);
const openApp = () => report(shell('am', 'start', '-W', '-n', `${PACKAGE}/.MainActivity`).replace(/^/gm, '# '));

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
  // Logo depois do boot o Android ainda ocupa a CPU com tarefas próprias.
  await sleep(20_000);
  adb('install', '-r', APK);
  openApp();
  await tap('Entrar com Google', shows(/^Autorizo o tratamento/), { timeout: 180_000 });
  // O botão e o texto dentro dele têm o mesmo nome; só o botão informa que está desabilitado.
  await tap(/^Autorizo o tratamento/, screen => shows('Continuar')(screen) && pick(screen, 'Continuar').every(({ isEnabled }) => isEnabled));
  await tap('Continuar', shows('Pular apresentação'));
  await tap('Pular apresentação', screen => isGone('Pular apresentação')(screen) && shows('Registrar medição')(screen));
});

afterEach(context => {
  const name = context.name.replace(/[^a-z0-9]+/gi, '-').slice(0, 40);
  try {
    writeFileSync(path.join(EVIDENCE, `${name}.png`), execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 64 * 1024 * 1024 }));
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
  // A imagem do emulador permite root: é onde está o que a thread principal fazia.
  adb('root');
  await sleep(3000);
  adb('wait-for-device');
  report(shell(`for f in /data/anr/anr_*; do echo "== $f"; ${ANR_THREADS.map(name => `sed -n '/^"${name}/,/^$/p' "$f" | head -60`).join('; ')}; done`));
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

test('Voltar depois de pular a apresentação não a reabre', async () => {
  setAirplaneMode(false);
  await tap(/^Ajustes/, shows('Lembretes'));
  await tap('Como usar o app', shows('Pular apresentação'));
  await tap('Pular apresentação', screen => isGone('Pular apresentação')(screen) && shows('Registrar medição')(screen));
  shell('input', 'keyevent', KEYCODE_BACK);
  await sleep(3000);
  await until('as boas-vindas não voltam', isGone('Pular apresentação'), { timeout: 10_000 });
});
