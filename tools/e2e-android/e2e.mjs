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

const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const shell = (...args) => adb('shell', ...args);
const report = text => process.stdout.write(`${text}\n`);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// ---------- Tela ----------

const decode = value => value
  .replace(/&#(\d+);/g, (_match, code) => String.fromCodePoint(Number(code)))
  .replaceAll('&quot;', '"').replaceAll('&apos;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');

const ANR_DIALOG = /isn't responding$/;
let anrCount = 0;

/** Elementos visíveis: o que o leitor de tela anunciaria (`name`) e a posição. */
function readScreen() {
  let xml;
  try {
    xml = adb('exec-out', 'uiautomator', 'dump', '/dev/tty');
  } catch {
    return []; // tela em animação: a próxima tentativa lê de novo
  }
  const elements = [...xml.matchAll(/<node [^>]*>/g)].flatMap(([node]) => {
    const attribute = name => decode(new RegExp(` ${name}="([^"]*)"`).exec(node)?.[1] ?? '');
    const [left, top, right, bottom] = (attribute('bounds').match(/-?\d+/g) ?? []).map(Number);
    if (!(right > left && bottom > top)) return [];
    return [{ names: [attribute('content-desc'), attribute('text')].filter(Boolean), x: Math.round((left + right) / 2), y: Math.round((top + bottom) / 2), isField: attribute('class') === 'android.widget.EditText' }];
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
const find = (target, isField = false) => readScreen()
  .find(element => (!isField || element.isField) && element.names.some(name => matches(name, target)));

async function waitFor(target, { timeout = 60_000, scroll = false, isField = false } = {}) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const element = find(target, isField);
    if (element) return element;
    if (scroll) shell('input', 'swipe', '500', '1400', '500', '900', '300');
    await sleep(700);
  }
  const seen = readScreen().flatMap(({ names }) => names).join(' | ');
  return assert.fail(`não apareceu na tela: ${target}. Visível: ${seen}`);
}

async function tap(target, options) {
  const { x, y } = await waitFor(target, options);
  shell('input', 'tap', String(x), String(y));
  await sleep(500);
}

async function fill(label, value) {
  // O rótulo acima do campo tem o mesmo nome, e tocar nele não dá foco.
  await tap(label, { scroll: true, isField: true });
  shell('input', 'text', value);
  await sleep(300);
}

// ---------- Aparelho ----------

const setAirplaneMode = isOn => shell('cmd', 'connectivity', 'airplane-mode', isOn ? 'enable' : 'disable');
const closeApp = () => shell('am', 'force-stop', PACKAGE);
const openApp = () => shell('am', 'start', '-W', '-n', `${PACKAGE}/.MainActivity`);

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
  await tap('Entrar com Google', { timeout: 120_000 });
  await tap(/^Autorizo o tratamento/, { scroll: true });
  await tap('Continuar', { scroll: true });
  await tap('Pular apresentação');
  await waitFor('Sistólica', { scroll: true });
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
  if (anrCount === 0) return;
  report(shell('dumpsys', 'activity', 'lastanr').split('\n').slice(0, 40).join('\n'));
  // A imagem google_apis permite root: é onde está o que a thread principal fazia.
  adb('root');
  await sleep(3000);
  adb('wait-for-device');
  report(shell('for f in /data/anr/anr_*; do echo "== $f"; grep -m1 -A45 \'^"main"\' "$f"; done'));
});

test('medição salva em modo avião sobrevive ao fechamento do app e sobe uma única vez', async () => {
  setAirplaneMode(true);
  await sleep(3000);
  await fill('Sistólica', '125');
  await fill('Diastólica', '85');
  await tap('Salvar medição', { scroll: true });
  await tap('Não, obrigado');
  await waitFor(/Pendente de sincronização/i, { scroll: true });
  assert.equal((await serverReadings()).length, 0, 'nada pode ter chegado ao servidor em modo avião');

  closeApp();
  openApp();
  // Sem rede, a sessão só abre depois que a leitura do perfil desiste.
  await tap(/^Histórico/, { timeout: 120_000 });
  await waitFor(/125 por 85.*pendente de sincronização/i, { timeout: 90_000 });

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
  await tap(/^Ajustes/);
  await tap('Como usar o app', { scroll: true });
  await tap('Pular apresentação');
  await waitFor(/^Registrar/);
  shell('input', 'keyevent', KEYCODE_BACK);
  await sleep(3000);
  assert.equal(find('Pular apresentação'), undefined, 'as boas-vindas não podem voltar');
});
