// E2E do app Web REAL no Chromium (Playwright), contra os emuladores de Auth e Firestore. Cobre W1/W2,
// W3, W4 e W6 do roteiro docs/roteiro-aparelho-2026-12-22.md e a exclusão de conta. Só dados
// sintéticos; requisições para fora de 127.0.0.1 são bloqueadas e reprovam o teste.
//
// Uso, a partir da raiz:  npm run test:e2e:web   (sobe os emuladores e chama este arquivo)
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const require = createRequire(import.meta.url);
const PROJECT = 'demo-aferi-e2e';
const PORT = 8097;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const AUTH = `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${PROJECT}`;
const FIRESTORE = `http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents`;
const TIMEOUT = 15_000;
// Sonda de conectividade que o SDK do Firestore dispara quando perde a rede. É a única exceção à
// checagem de requisições externas, e também não sai: nenhum host resolve no Chromium do teste.
const SDK_PROBE = 'https://www.google.com/images/cleardot.gif';
const PENDING = 'Pendente de sincronização';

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

function serveApp() {
  server = createServer(async (request, response) => {
    const pathname = decodeURIComponent(new URL(request.url ?? '/', ORIGIN).pathname);
    // Como o rewrite do vercel.json: rota do app sem extensão devolve o index.html.
    const file = path.join(output, path.extname(pathname) ? pathname : 'index.html');
    try {
      if (!file.startsWith(output + path.sep)) throw new Error('fora-do-export');
      const content = await readFile(file);
      response.writeHead(200, { 'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
      response.end(content);
    } catch {
      response.writeHead(404).end();
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(PORT, '127.0.0.1', resolve);
  });
}

// ---------- Emuladores (acesso administrativo, ignora as rules) ----------

async function admin(url, init = {}) {
  const response = await fetch(url, {
    ...init,
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
  });
  if (response.status === 404) return null;
  assert.ok(response.ok, `emulador respondeu ${response.status}`);
  return response.json();
}

const getDocument = documentPath => admin(`${FIRESTORE}/${documentPath}`);
const listDocuments = async collectionPath => (await admin(`${FIRESTORE}/${collectionPath}`))?.documents ?? [];

async function findUid(email) {
  const { userInfo = [] } = await admin(`${AUTH}/accounts:query`, { method: 'POST', body: '{}' });
  return userInfo.find(user => user.email === email)?.localId;
}

async function waitUntil(condition, description) {
  const deadline = Date.now() + TIMEOUT;
  while (Date.now() < deadline) {
    if (await condition()) return;
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  assert.fail(`tempo esgotado: ${description}`);
}

// ---------- App ----------

const button = (page, name) => page.getByRole('button', { name, exact: true });
const visible = (page, text) => page.getByText(text).filter({ visible: true }).first().waitFor({ timeout: TIMEOUT });
const openTab = (page, name) => page.getByRole('tab', { name }).click();
// Conta também cópias escondidas (display: none), por isso não usa getByRole.
const registerForms = page => page.getByLabel('Sistólica', { exact: true });
const rows = page => page.getByRole('button', { name: /^\d+ por \d+/ }).filter({ visible: true });

/** Abre um perfil de navegador novo, entra com uma conta sintética e passa por aceite e boas-vindas. */
async function withSignedInPage(name, run) {
  const account = { sub: `e2e-${name}`, email: `${name}@example.com`, name: `Conta ${name}` };
  const context = await browser.newContext({ viewport: { width: 412, height: 915 }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
  try {
    context.setDefaultTimeout(TIMEOUT);
    const external = [];
    const errors = [];
    context.on('request', request => {
      const url = new URL(request.url());
      const address = url.origin + url.pathname;
      if (/^(https?|wss?):$/.test(url.protocol) && url.hostname !== '127.0.0.1' && address !== SDK_PROBE) external.push(address);
    });
    await context.addInitScript(value => { globalThis.__aferiE2EAccount = value; }, account);
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));

    await page.goto(ORIGIN);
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

async function saveReading(page, systolic, diastolic) {
  await page.getByLabel('Sistólica', { exact: true }).fill(String(systolic));
  await page.getByLabel('Diastólica', { exact: true }).fill(String(diastolic));
  await button(page, 'Salvar medição').click();
  // O convite para a segunda medição só aparece depois de o salvamento terminar.
  await button(page, 'Não, obrigado').click();
}

// Em paralelo: cada teste tem perfil de navegador e conta próprios.
describe('App Web nos emuladores', { concurrency: true }, () => {
  before(async () => {
    assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8080', 'rode por npm run test:e2e:web');
    assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1:9099', 'rode por npm run test:e2e:web');
    output = mkdtempSync(path.join(tmpdir(), 'aferi-e2e-web-'));
    exportApp();
    await serveApp();
    const { chromium } = require('playwright');
    browser = await chromium.launch({
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
      // Segunda barreira: nenhum nome de host resolve, nem para requisições fora da página.
      args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],
    });
  });

  after(async () => {
    await browser?.close();
    server?.close();
    if (output) rmSync(output, { recursive: true, force: true });
  });

  test('Depois das boas-vindas há uma só tela Registrar e Voltar não as reabre', () =>
    withSignedInPage('boas-vindas', async ({ page }) => {
      // Reabertas por Ajustes, a saída também volta à tela que já estava montada.
      await openTab(page, 'Ajustes');
      await button(page, 'Como usar o app').click();
      await button(page, 'Pular apresentação').click();
      await button(page, 'Salvar medição').waitFor();
      assert.equal(await registerForms(page).count(), 1);

      // Voltar até sair do app (a página em branco anterior): as boas-vindas não reaparecem no caminho.
      for (let step = 0; step < 4 && page.url() !== 'about:blank'; step += 1) {
        await page.goBack();
        // Dá tempo de o roteador redesenhar: a ausência checada a seguir não tem o que esperar.
        await page.waitForTimeout(1000);
        assert.equal(await button(page, 'Pular apresentação').count(), 0);
        assert.ok(await registerForms(page).count() <= 1);
      }
      assert.equal(page.url(), 'about:blank');
    }));

  test('W1/W2: medição salva offline fica pendente e sincroniza sem duplicar', () =>
    withSignedInPage('offline', async ({ context, page, uid }) => {
      const readings = `users/${uid}/readings`;
      await saveReading(page, 118, 76);
      await waitUntil(async () => (await listDocuments(readings)).length === 1, 'primeira medição no servidor');

      await context.setOffline(true);
      await saveReading(page, 124, 79);
      await openTab(page, 'Histórico');
      const offlineRow = page.getByRole('button', { name: /^124 por 79.*pendente de sincronização/ });
      await offlineRow.waitFor();
      await visible(page, PENDING);
      assert.equal(await rows(page).count(), 2);
      assert.equal((await listDocuments(readings)).length, 1, 'offline, nada novo chega ao servidor');

      await context.setOffline(false);
      await waitUntil(async () => (await listDocuments(readings)).length === 2, 'sincronização da medição offline');
      await offlineRow.waitFor({ state: 'detached' });
      assert.equal(await rows(page).count(), 2);

      // Recarregar relê o cache persistente e o servidor: uma escrita reenviada apareceria aqui.
      await page.reload();
      await openTab(page, 'Histórico');
      await page.getByRole('button', { name: /^124 por 79/ }).waitFor();
      assert.equal(await rows(page).count(), 2);
      const saved = (await listDocuments(readings)).map(({ fields }) =>
        `${fields.systolic.integerValue}/${fields.diastolic.integerValue}/${fields.source.stringValue}`);
      assert.deepEqual(saved.sort(), ['118/76/manual', '124/79/manual']);

      await button(page, 'Excluir medição').first().click();
      await button(page, 'Excluir').click();
      await waitUntil(async () => (await listDocuments(readings)).length === 1, 'exclusão da medição no servidor');
    }));

  test('W3: fotografia sem números mostra só a mensagem de nada lido', () =>
    withSignedInPage('foto', async ({ page, uid }) => {
      // Lente coberta: câmera SIMULADA por um canvas escuro e uniforme.
      await page.evaluate(() => {
        navigator.mediaDevices.getUserMedia = async () => {
          const canvas = document.createElement('canvas');
          canvas.width = 1280;
          canvas.height = 720;
          const context = canvas.getContext('2d');
          const draw = () => { context.fillStyle = 'rgb(12,12,12)'; context.fillRect(0, 0, 1280, 720); };
          draw();
          setInterval(draw, 66);
          return canvas.captureStream(15);
        };
      });
      await button(page, 'Registrar por fotografia').click();
      await button(page, 'Abrir câmera').click();
      await button(page, 'Capturar').click();

      await visible(page, 'Nenhum valor foi lido com segurança. Tire outra fotografia ou use o registro manual.');
      assert.equal(await page.getByText(/Confira os (valores|candidatos)/).count(), 0);
      assert.equal(await button(page, 'Confirmar e salvar medição').count(), 0);
      assert.equal(await page.getByRole('alert').filter({ visible: true }).count(), 1, 'só uma mensagem de alerta');
      assert.deepEqual(await listDocuments(`users/${uid}/readings`), []);
    }));

  test('W4: Ajustes avisa que a Web não tem lembretes por notificação', () =>
    withSignedInPage('lembretes', async ({ page }) => {
      await openTab(page, 'Ajustes');
      await visible(page, 'Nesta versão, os lembretes por notificação estão disponíveis apenas no app Android. Na Web, o recurso está indisponível.');
      assert.equal(await page.getByRole('switch').count(), 0);
      assert.equal(await button(page, 'Salvar horários').count(), 0);
    }));

  test('W6: primeira abertura da fotografia sem rede avisa e abre quando a rede volta', () =>
    withSignedInPage('foto-offline', async ({ context, page }) => {
      const open = button(page, 'Registrar por fotografia');
      await context.setOffline(true);
      await open.click();
      await visible(page, 'Sem conexão para carregar o registro por fotografia. Use o registro manual.');
      assert.equal(await button(page, 'Abrir câmera').count(), 0);
      assert.ok(await button(page, 'Salvar medição').isVisible(), 'o registro manual continua disponível');

      await context.setOffline(false);
      await open.click();
      await button(page, 'Abrir câmera').waitFor();
    }));

  test('Exclusão de conta apaga os dados e o acesso, cria o marcador e preserva outra conta', () =>
    withSignedInPage('vizinha', neighbor => withSignedInPage('exclusao', async ({ page, uid, account }) => {
      await saveReading(neighbor.page, 117, 75);
      await saveReading(page, 121, 78);
      await saveReading(page, 126, 82);
      await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 2, 'medições no servidor');
      await waitUntil(async () => (await listDocuments(`users/${neighbor.uid}/readings`)).length === 1, 'medição da outra conta');
      // A Web não registra aparelhos: este é semeado para a exclusão ter o que apagar.
      await admin(`${FIRESTORE}/users/${uid}/devices/aparelho-sintetico`, {
        method: 'PATCH',
        body: JSON.stringify({ fields: {
          token: { stringValue: 'token-sintetico' },
          platform: { stringValue: 'android' },
          lastSeenAt: { timestampValue: new Date().toISOString() },
        } }),
      });
      assert.ok(await getDocument(`users/${uid}`), 'o perfil existe antes da exclusão');
      assert.equal(await getDocument(`accountDeletions/${uid}`), null);

      await openTab(page, 'Ajustes');
      await button(page, 'Excluir minha conta').click();
      await visible(page, 'Excluir minha conta?');
      await button(page, 'Continuar').click();
      await visible(page, 'Tem certeza?');
      assert.ok(await getDocument(`users/${uid}`), 'nada é apagado antes da segunda confirmação');
      await button(page, 'Excluir definitivamente').click();
      await visible(page, 'Conta excluída');
      await button(page, 'OK').click();
      await button(page, 'Entrar com Google').waitFor();

      assert.equal(await getDocument(`users/${uid}`), null);
      assert.deepEqual(await listDocuments(`users/${uid}/readings`), []);
      assert.deepEqual(await listDocuments(`users/${uid}/devices`), []);
      const marker = await getDocument(`accountDeletions/${uid}`);
      assert.ok(marker, 'o marcador accountDeletions existe');
      assert.deepEqual(marker.fields ?? {}, {}, 'o marcador é vazio');
      assert.equal(await findUid(account.email), undefined, 'a conta de acesso não existe mais');

      assert.ok(await getDocument(`users/${neighbor.uid}`), 'o perfil da outra conta continua');
      assert.equal((await listDocuments(`users/${neighbor.uid}/readings`)).length, 1);
      assert.equal(await findUid(neighbor.account.email), neighbor.uid);
    })));
});
