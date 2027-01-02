// E2E do app Web REAL no Chromium ou no WebKit (Playwright), contra os emuladores de Auth e Firestore. Cobre W1/W2,
// W3, W4 e W6 do roteiro docs/roteiro-aparelho-2026-12-22.md e a exclusão de conta. Só dados
// sintéticos; requisições para fora de 127.0.0.1 são bloqueadas e reprovam o teste.
//
// Uso, a partir da raiz:  npm run test:e2e:web   (sobe os emuladores e chama este arquivo)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { after, before, describe, test } from 'node:test';

import {
  admin, BROWSER, button, deleteAuthAccount, fakeCamera, fakeVoice, findUid, FIRESTORE, getDocument, listDocuments, openTab, registerForms, serveApp, startApp, stopApp,
  visible, waitUntil, withEmptyContext, withSignedInPage,
} from './harness.mjs';

const PENDING = /^Pendente$/;
const rows = page => page.getByRole('button', { name: /^\d+ por \d+/ }).filter({ visible: true });

async function saveReading(page, systolic, diastolic) {
  await page.getByLabel('Sistólica', { exact: true }).fill(String(systolic));
  await page.getByLabel('Diastólica', { exact: true }).fill(String(diastolic));
  await button(page, 'Salvar medição').click();
  // O convite para a segunda medição só aparece depois de o salvamento terminar.
  await button(page, 'Não, obrigado').waitFor();
  // Com zoom, ele pode aparecer sob "Salvar medição": tocado logo em seguida, contaria como um toque duplo.
  await page.waitForTimeout(600);
  await button(page, 'Não, obrigado').click();
  // Enquanto fecha, a janela segura o foco: o que se digitasse não chegaria aos campos.
  await button(page, 'Não, obrigado').waitFor({ state: 'hidden' });
}

/**
 * Espera a linha deixar de estar pendente. Quando a gravação e a consulta chegam juntas, na volta da internet, o emulador
 * às vezes responde à consulta sem a medição que acabou de confirmar, e não a manda mais; o Firestore de produção
 * garante que ela venha. Só nesse caso, mexer nela no servidor faz o emulador enviá-la.
 */
async function waitForConfirmation(pendingRow, uid) {
  if (await pendingRow.waitFor({ state: 'detached', timeout: 8000 }).then(() => true, () => false)) return;
  const readings = await listDocuments(`users/${uid}/readings`);
  const latest = readings.reduce((a, b) => (a.createTime > b.createTime ? a : b));
  await admin(`${FIRESTORE}/users/${uid}/readings/${latest.name.split('/').pop()}?updateMask.fieldPaths=updatedAt`, {
    method: 'PATCH', body: JSON.stringify({ fields: { updatedAt: { timestampValue: new Date().toISOString() } } }),
  });
  await pendingRow.waitFor({ state: 'detached' });
}

const signOutButton = page => page.getByRole('button', { name: 'Sair', exact: true }).filter({ visible: true });

/** Procura a conta em tudo o que o Firestore guardou neste navegador. */
const browserKeeps = (page, uid) => page.evaluate(async wanted => {
  const settle = request => new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  for (const { name } of await indexedDB.databases()) {
    if (!name.startsWith('firestore/')) continue;
    const request = indexedDB.open(name);
    let isGone = false;
    // Apagado depois de listado: abrir criaria um banco vazio, que o Firestore não consegue usar.
    request.onupgradeneeded = () => { isGone = true; request.transaction.abort(); };
    const database = await settle(request).catch(error => { if (!isGone) throw error; });
    if (isGone) continue;
    try {
      for (const store of database.objectStoreNames) {
        const records = await settle(database.transaction(store).objectStore(store).getAll());
        if (JSON.stringify(records).includes(wanted)) return true;
      }
    } finally {
      database.close();
    }
  }
  return false;
}, uid);

/** Espera o foco chegar ao controle com este nome: é ali que Enter, Tab e o leitor de tela continuam. */
const waitForFocus = (page, name) => waitUntil(() => page.evaluate(wanted => {
  const element = document.activeElement;
  return element !== document.body && (element.getAttribute('aria-label') ?? element.textContent) === wanted;
}, name), `foco em "${name}"`);

/** Anda com o Tab até o controle e o aperta com Enter. */
async function pressByKeyboard(page, name) {
  for (let step = 0; step < 20; step += 1) {
    if (await page.evaluate(wanted => document.activeElement.getAttribute('aria-label') === wanted, name)) {
      await page.keyboard.press('Enter');
      return;
    }
    await page.keyboard.press('Tab');
  }
  assert.fail(`o Tab não chegou a "${name}"`);
}

/**
 * Toca e recarrega. `wait` em milésimos, ou `null`: assim que o Firestore grava no navegador, antes de a tela responder.
 */
async function clickAndReload(page, target, wait) {
  const loaded = page.waitForEvent('load');
  await target.evaluate((element, wait) => {
    if (wait === null) {
      const open = IDBDatabase.prototype.transaction;
      // Uma vez só: outra recarga, com a primeira a meio, cortaria o carregamento do app.
      const reload = () => { if (!globalThis.__isReloading) { globalThis.__isReloading = true; location.reload(); } };
      IDBDatabase.prototype.transaction = function (...args) {
        const transaction = open.apply(this, args);
        if (args[1] === 'readwrite' && [args[0]].flat().includes('mutations')) transaction.addEventListener('complete', reload);
        return transaction;
      };
    } else setTimeout(() => location.reload(), wait);
    element.click();
  }, wait);
  await loaded;
}

// Em paralelo: cada teste tem perfil de navegador e conta próprios. Todos de uma vez, a abertura do app
// passava do prazo numa máquina de 4 núcleos.
describe('App Web nos emuladores', { concurrency: 8 }, () => {
  before(startApp);
  after(stopApp);

  test('observação longa se escreve na largura toda e aparece inteira no Histórico', () =>
    withSignedInPage('observacao', async ({ page }) => {
      const note = 'Depois de subir a escada com as compras, braço esquerdo apoiado na mesa. '.repeat(4).slice(0, 280).trim();
      await page.getByLabel('Sistólica', { exact: true }).fill('124');
      await page.getByLabel('Diastólica', { exact: true }).fill('79');
      await button(page, 'Pulso e observação').click();
      const field = page.getByLabel('Observação', { exact: true });
      await field.fill(note);
      const [fieldBox, saveBox] = [await field.boundingBox(), await button(page, 'Salvar medição').boundingBox()];
      assert.ok(fieldBox.width >= saveBox.width - 1, `a observação deve ocupar a largura do formulário: ${fieldBox.width} de ${saveBox.width}`);
      await button(page, 'Salvar medição').click();
      await button(page, 'Não, obrigado').click();
      await openTab(page, 'Histórico');
      await visible(page, note);
      const text = page.getByText(note).filter({ visible: true }).first();
      const isCut = await text.evaluate(element => element.scrollHeight > element.clientHeight + 1 || element.scrollWidth > element.clientWidth + 1);
      assert.equal(isCut, false, 'a observação não pode ser cortada');
    }, { viewport: { width: 360, height: 740 } }));

  test('O leitor de tela recebe "118 por 76", e não "118/76"', () =>
    withSignedInPage('fala', async ({ page }) => {
      const spoken = name => page.getByRole('img', { name }).filter({ visible: true }).first().waitFor();
      await saveReading(page, 118, 76);
      await spoken(/^Última medição: 118 por 76 milímetros de mercúrio, normal/);
      await spoken(/^Hoje: 1 de 3 medições\. Últimos 7 dias: 1 medição/);
      await button(page, 'Pulso e observação').click();
      await spoken('0 de 280 caracteres');

      await openTab(page, 'Histórico');
      await spoken('Média dos últimos 7 dias: 118 por 76 milímetros de mercúrio, 1 medição');
    }));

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

  test('Pelo teclado, o foco só passa pela tela aberta', () =>
    withSignedInPage('teclado', async ({ page }) => {
      await openTab(page, 'Histórico');
      await button(page, 'Registrar agora').waitFor();
      await openTab(page, 'Ajustes');
      await button(page, 'Como usar o app').waitFor();
      // Do começo da página: sem isto, o Tab seguiria a partir da aba clicada.
      await page.evaluate(() => {
        const start = document.createElement('span');
        start.tabIndex = -1;
        document.body.prepend(start);
        start.focus();
      });

      const focused = [];
      for (let step = 0; step < 40; step += 1) {
        await page.keyboard.press('Tab');
        const name = await page.evaluate(() => {
          const element = document.activeElement;
          return element === document.body ? null : element.getAttribute('aria-label') ?? element.textContent;
        });
        if (name === null) break;
        focused.push(name);
      }
      assert.equal(focused[0], 'Claro', `ordem do foco: ${focused.join(' > ')}`);
      assert.deepEqual(focused.slice(-3), ['Registrar', 'Histórico', 'Ajustes']);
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

      // O CSV avisa que pode faltar algo e leva também a medição que ainda não subiu.
      await button(page, 'Exportar CSV').click();
      // Sem o gráfico, "Exportar" aparece sob o mesmo ponto: tocado logo em seguida, contaria como um toque duplo.
      await page.waitForTimeout(600);
      await button(page, 'Exportar').click();
      await visible(page, 'O arquivo pode ficar incompleto');
      const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Exportar mesmo assim').click()]);
      const lines = readFileSync(await download.path(), 'utf8').split('\r\n').slice(2);
      assert.equal(lines.length, 2, 'as duas medições no arquivo');
      assert.match(lines[0], /;124;79;.*;pendente$/);
      await visible(page, /A lista mostra só o que está neste aparelho/);

      await context.setOffline(false);
      await waitUntil(async () => (await listDocuments(readings)).length === 2, 'sincronização da medição offline');
      await waitForConfirmation(offlineRow, uid);
      assert.equal(await rows(page).count(), 2);

      // Recarregar relê o cache persistente e o servidor: uma escrita reenviada apareceria aqui.
      await page.reload();
      await openTab(page, 'Histórico');
      await page.getByRole('button', { name: /^124 por 79/ }).waitFor();
      assert.equal(await rows(page).count(), 2);
      const saved = (await listDocuments(readings)).map(({ fields }) =>
        `${fields.systolic.integerValue}/${fields.diastolic.integerValue}/${fields.source.stringValue}`);
      assert.deepEqual(saved.sort(), ['118/76/manual', '124/79/manual']);

      await page.getByRole('button', { name: /^Excluir medição de/ }).first().click();
      await button(page, 'Excluir').click();
      await waitUntil(async () => (await listDocuments(readings)).length === 1, 'exclusão da medição no servidor');
    }));

  for (const [failure, respond] of [
    ['sem rede', route => route.abort('internetdisconnected')],
    ['com o servidor mudo', () => undefined],
  ]) {
    test(`Recarregar ${failure} abre o app, com a medição pendente e pronto para registrar`, () =>
      withSignedInPage(`recarga-${failure.length}`, async ({ context, page, uid }) => {
        const readings = `users/${uid}/readings`;
        await saveReading(page, 118, 76);
        await waitUntil(async () => (await listDocuments(readings)).length === 1, 'primeira medição no servidor');
        const backend = /^http:\/\/127\.0\.0\.1:(8080|9099)\//;
        await context.route(backend, respond);
        await context.setOffline(true);
        await saveReading(page, 124, 79);
        // Só os arquivos do app voltam a ser alcançáveis.
        await context.setOffline(false);
        await page.reload();
        await button(page, 'Salvar medição').waitFor({ timeout: 8000 });
        await saveReading(page, 131, 84);
        await openTab(page, 'Histórico');
        await waitUntil(async () => (await rows(page).count()) === 3, 'as três medições na lista');
        assert.equal((await listDocuments(readings)).length, 1, 'nada novo chega ao servidor');

        await context.unroute(backend);
        await page.reload();
        await waitUntil(async () => (await listDocuments(readings)).length === 3, 'medições pendentes no servidor');
      }));
  }

  test('Fechada e reaberta sem internet, a Web abre, registra e envia quando a rede volta', async () => {
    // Servidor próprio, para derrubar: com `setOffline`, o WebKit do Playwright não abre nem página guardada.
    let site = await serveApp(8099);
    const backend = /^http:\/\/127\.0\.0\.1:(8080|9099)\//;
    await withSignedInPage('reabrir-sem-rede', async ({ context, page, uid }) => {
      await saveReading(page, 118, 76);
      await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 1, 'medição no servidor');
      // A cópia dos arquivos do app começa 10 s depois da primeira abertura.
      await waitUntil(() => page.evaluate(async () => Boolean(await caches.match('/'))), 'cópia do app no navegador', 30_000);
      const saved = await page.evaluate(async () => {
        const cache = await caches.open((await caches.keys())[0]);
        return (await cache.keys()).map(({ url }) => new URL(url).pathname);
      });
      assert.deepEqual(saved.filter(file => file !== '/' && !file.startsWith('/_expo/static/')), [], 'só arquivos do app ficam guardados');
      const url = page.url();
      await page.close();

      site.stop();
      await context.route(backend, route => route.abort('internetdisconnected'));
      const reopened = await context.newPage();
      await reopened.goto(url);
      await button(reopened, 'Salvar medição').waitFor({ timeout: 30_000 });
      await openTab(reopened, 'Histórico');
      await reopened.getByRole('button', { name: /^118 por 76/ }).waitFor();
      await openTab(reopened, 'Registrar');
      await saveReading(reopened, 122, 79);

      site = await serveApp(8099);
      await context.unroute(backend);
      await reopened.evaluate(() => dispatchEvent(new Event('online')));
      await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 2, 'a medição sem rede sobe depois', 60_000);
    }, { origin: site.origin, serviceWorkers: 'allow' }).finally(() => site.stop());
  });

  test('O app guardado no navegador nunca prende ninguém numa versão antiga ou quebrada', () => withEmptyContext(async (context) => {
    const worker = readFileSync(new URL('../../public/app-sw.js', import.meta.url));
    const site = { version: 1, isBroken: false, isMute: false, isDown: false };
    const page = () => `<!doctype html><p id="v"></p><script src="/_expo/static/js/v${site.version}.js"></script>`;
    const server = createServer((request, response) => {
      if (site.isDown) return void request.socket.destroy();
      if (site.isMute) return; // conexão aceita e nunca respondida, como em sinal fraco
      const send = (status, type, body) => response.writeHead(status, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store' }).end(body);
      const script = /^\/_expo\/static\/js\/v(\d)\.js$/.exec(request.url)?.[1];
      if (request.url === '/app-sw.js') send(200, 'text/javascript', worker);
      else if (request.url === '/privacidade.html') send(200, 'text/html', 'política');
      else if (!script) send(200, 'text/html', page());
      else if (Number(script) !== site.version || site.isBroken) send(404, 'text/plain', '');
      else send(200, 'text/javascript', `document.getElementById('v').textContent = 'versão ${script}'; navigator.serviceWorker.register('/app-sw.js');`);
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    try {
      const origin = `http://127.0.0.1:${server.address().port}`;
      const tab = await context.newPage();
      const open = async (path = '/history') => { await tab.goto(origin + path); return tab.textContent('body'); };
      const kept = () => tab.evaluate(async () => {
        const cache = await caches.open('aferi-app');
        return (await cache.keys()).map(({ url }) => new URL(url).pathname).sort();
      });
      const keeps = (...files) => waitUntil(async () => (await kept()).join() === files.join(), `arquivos guardados: ${files.join(', ')}`)
        .catch(async ({ message }) => assert.fail(`${message}; havia ${await kept()}`));

      assert.match(await open(), /versão 1/);
      await keeps('/', '/_expo/static/js/v1.js');

      site.version = 2;
      assert.match(await open(), /versão 2/, 'a versão nova vale já na primeira abertura');
      await keeps('/', '/_expo/static/js/v2.js');

      // Publicação pela metade: a página nova chega antes do arquivo dela.
      site.version = 3;
      site.isBroken = true;
      await open();
      site.isDown = true;
      assert.match(await open(), /versão 2/, 'sem rede, abre a última versão completa');
      site.isDown = false;
      site.isBroken = false;
      assert.match(await open(), /versão 3/);
      await keeps('/', '/_expo/static/js/v3.js');

      assert.equal(await open('/privacidade.html'), 'política', 'arquivo do site não vira tela do app');
      site.isMute = true;
      const start = Date.now();
      assert.match(await open(), /versão 3/, 'com o servidor mudo, abre a guardada');
      assert.ok(Date.now() - start < 8000, 'em poucos segundos');
    } finally {
      server.closeAllConnections();
      server.close();
    }
  }));

  test('Se o gráfico não é baixado, o Histórico funciona sem ele, e tentar novamente o mostra', () =>
    withSignedInPage('sem-grafico', async ({ context, page }) => {
      await saveReading(page, 118, 76);
      // Só os arquivos pedidos depois da abertura: o app em si precisa carregar.
      const LATE_SCRIPT = /\/_expo\/static\/js\/web\/(?!entry-|__)/;
      await context.route(LATE_SCRIPT, route => route.abort());
      await page.reload();
      await openTab(page, 'Histórico');
      await visible(page, /^O gráfico não carregou/);
      await page.getByRole('button', { name: /^118 por 76/ }).waitFor();

      await context.unroute(LATE_SCRIPT);
      await button(page, 'Tentar novamente').click();
      await page.getByRole('image', { name: /^Tendência de pressão/ }).or(page.getByLabel(/^Tendência de pressão/)).first().waitFor();
      await visible(page, '118/76');
    }));

  test('Onde o navegador sabe compartilhar, o relatório vai inteiro e a revisão continua aberta', () =>
    withSignedInPage('pdf-compartilhar', async ({ page }) => {
      // A folha de compartilhamento é do aparelho: aqui só se confere o que o app entrega a ela, no próprio toque.
      await page.evaluate(() => {
        globalThis.__shared = [];
        Navigator.prototype.canShare = ({ files }) => files?.[0]?.type === 'application/pdf';
        Navigator.prototype.share = async data => {
          const [file] = data.files;
          const isInTouch = navigator.userActivation?.isActive ?? true;
          globalThis.__shared.push({ keys: Object.keys(data), name: file.name, start: await file.slice(0, 5).text(), size: file.size, isInTouch });
          if (globalThis.__shared.length === 1) throw new DOMException('desistiu', 'AbortError');
        };
      });
      await saveReading(page, 118, 76);
      await openTab(page, 'Histórico');
      await button(page, 'Gerar relatório PDF').click();
      await button(page, 'Preparar relatório').click();
      await page.getByText('Revisar relatório').waitFor({ timeout: 25_000 });
      for (const count of [1, 2]) {
        await button(page, 'Compartilhar PDF').click();
        await waitUntil(() => page.evaluate(wanted => globalThis.__shared.length === wanted, count), `compartilhamento ${count}`);
      }
      for (const shared of await page.evaluate(() => globalThis.__shared)) {
        assert.deepEqual(shared.keys, ['files']);
        assert.match(shared.name, /^aferi-relatorio-.*\.pdf$/);
        assert.equal(shared.start, '%PDF-');
        assert.ok(shared.size > 5000, 'o arquivo inteiro');
        assert.equal(shared.isInTouch, true, 'fora do toque, o navegador recusaria');
      }
      assert.equal(await page.getByRole('alert').filter({ hasText: /compartilhar/ }).count(), 0, 'desistir não é erro');
      await Promise.all([page.waitForEvent('download'), button(page, 'Salvar PDF').click()]);
    }));

  test('O PDF baixado traz a estrutura que o leitor de tela usa', () =>
    withSignedInPage('pdf-marcado', async ({ page }) => {
      await saveReading(page, 118, 76);
      await openTab(page, 'Histórico');
      await button(page, 'Gerar relatório PDF').click();
      await button(page, 'Preparar relatório').click();
      await page.getByText('Revisar relatório').waitFor({ timeout: 25_000 });
      // No começo da revisão, e não dentro da prévia: lá, o teclado ficaria preso no leitor de PDF do navegador.
      await waitForFocus(page, 'Revisar relatório');
      const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Salvar PDF').click()]);
      const pdf = readFileSync(await download.path(), 'latin1');

      assert.match(pdf, /\/MarkInfo <<\/Marked true>>/);
      assert.equal(pdf.match(/<<\/S \/H1 /g)?.length, 1);
      assert.equal(pdf.match(/<<\/S \/TH /g)?.length, 6);
      assert.equal(pdf.match(/<<\/S \/TD /g)?.length, 6);
    }));

  for (const [width, height] of [[1280, 800], [320, 640]]) {
    test(`A instrução da câmera não cobre a guia em ${width}×${height}`, () =>
      withSignedInPage(`guia-${width}`, async ({ page }) => {
        await fakeCamera(page);
        await button(page, 'Registrar por fotografia').click();
        await button(page, 'Abrir câmera').click();
        await button(page, 'Capturar').waitFor();
        const box = selector => page.locator(selector).filter({ visible: true }).last().boundingBox();
        // A imagem só chega ao tamanho final depois de a câmera informar a proporção dela.
        await waitUntil(async () => {
          const [hint, guide] = [await box('.aferi-cam-hint'), await box('.aferi-cam-viewer [aria-hidden="true"]')];
          return hint.y + hint.height <= guide.y;
        }, 'instrução acima da guia', 5000);
      }, { viewport: { width, height } }));
  }

  for (const [name, minutes] of [['10 minutos', 10], ['um dia', 24 * 60]]) {
    test(`Com o relógio ${name} adiantado, as medições são salvas com a hora certa e o app avisa`, () =>
      withSignedInPage(`adiantado-${minutes}`, async ({ page, context, uid }) => {
        await page.clock.install({ time: Date.now() + minutes * 60_000 });
        await page.reload();
        const saved = async (count) => {
          const documents = await listDocuments(`users/${uid}/readings`);
          return documents.length === count && documents.every(({ fields }) =>
            Math.abs(Date.parse(fields.measuredAt.timestampValue) - Date.now()) < 60_000);
        };

        await saveReading(page, 118, 76);
        await waitUntil(() => saved(1), 'primeira medição com a hora certa');
        await visible(page, /^Medição salva como .* o relógio deste aparelho parece adiantado/);
        assert.equal(await page.getByText('Sem permissão para salvar').filter({ visible: true }).count(), 0);

        // Sem rede, a segunda medição altera a primeira antes de o servidor recusar as duas escritas.
        await context.setOffline(true);
        await page.getByLabel('Sistólica', { exact: true }).fill('130');
        await page.getByLabel('Diastólica', { exact: true }).fill('84');
        await button(page, 'Salvar medição').click();
        await button(page, 'Medir novamente').click();
        const second = page.getByRole('dialog');
        await second.getByLabel('Sistólica', { exact: true }).fill('126');
        await second.getByLabel('Diastólica', { exact: true }).fill('80');
        await second.getByRole('button', { name: /^Salvar/ }).click();
        await context.setOffline(false);
        await waitUntil(() => saved(2), 'segunda medição com a hora certa', 30_000).catch(async ({ message }) => {
          const found = (await listDocuments(`users/${uid}/readings`)).map(({ fields }) => `${fields.systolic.integerValue} às ${fields.measuredAt.timestampValue}`);
          assert.fail(`${message}; às ${new Date().toISOString()} havia ${found.join(', ')}; na tela: ${await page.locator('body').innerText()}`);
        });
        await waitUntil(async () => (await listDocuments(`users/${uid}/readings`))
          .some(({ fields }) => fields.systolic.integerValue === '128' && fields.diastolic.integerValue === '82'), 'média das duas leituras', 30_000);
      }));
  }

  test('Com o relógio atrasado, o Histórico mostra a medição feita há pouco em outro aparelho', () =>
    withSignedInPage('atrasado', async ({ page }) => {
      await saveReading(page, 118, 76);
      await visible(page, 'Medição sincronizada');
      await page.clock.install({ time: Date.now() - 10 * 60_000 });
      await page.reload();
      await openTab(page, 'Histórico');
      await rows(page).first().waitFor({ timeout: 10_000 });
    }));

  test('Alterar uma medição já excluída em outro aparelho diz isso, e não pede login', () =>
    withSignedInPage('ja-excluida', async ({ page, context, uid }) => {
      const deleteElsewhere = async () => {
        const [reading] = await listDocuments(`users/${uid}/readings`);
        await admin(`${FIRESTORE}/${reading.name.split('/documents/')[1]}`, { method: 'DELETE' });
      };
      const noLoginMessage = async () =>
        assert.equal(await page.getByText('Faça login novamente').filter({ visible: true }).count(), 0);

      await saveReading(page, 118, 76);
      await visible(page, 'Medição sincronizada');
      await openTab(page, 'Histórico');
      await context.setOffline(true);
      await page.getByRole('button', { name: /^118 por 76/ }).filter({ visible: true }).click();
      await page.getByLabel('Sistólica', { exact: true }).last().fill('121');
      await button(page, 'Salvar alterações').click();
      await page.getByRole('button', { name: /^121 por 76/ }).filter({ visible: true }).waitFor();
      await deleteElsewhere();
      await context.setOffline(false);
      await visible(page, /^Esta medição já foi excluída/);
      await noLoginMessage();

      await openTab(page, 'Registrar');
      await page.getByLabel('Sistólica', { exact: true }).fill('130');
      await page.getByLabel('Diastólica', { exact: true }).fill('84');
      await button(page, 'Salvar medição').click();
      await button(page, 'Medir novamente').click();
      await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 1, 'primeira medição no servidor');
      await deleteElsewhere();
      const second = page.getByRole('dialog');
      await second.getByLabel('Sistólica', { exact: true }).fill('126');
      await second.getByLabel('Diastólica', { exact: true }).fill('80');
      await button(page, 'Salvar segunda medição').click();
      await second.getByText(/^Esta medição já foi excluída/).waitFor();
      await noLoginMessage();
    }));

  test('Se o servidor se cala com o app aberto, CSV e PDF saem com a cópia do aparelho e avisam', () =>
    withSignedInPage('servidor-calado', async ({ context, page, uid }) => {
      await saveReading(page, 118, 76);
      await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 1, 'medição no servidor');
      await openTab(page, 'Histórico');
      await context.route(/^http:\/\/127\.0\.0\.1:(8080|9099)\//, () => undefined);

      // "Tudo" é a lista que o Histórico já escuta; outro período precisa perguntar ao servidor.
      await button(page, 'Exportar CSV').click();
      await page.getByRole('radio', { name: 'Últimos 7 dias', exact: true }).click();
      await button(page, 'Exportar').click();
      await page.getByText(/^Sem resposta do servidor/).waitFor({ timeout: 20_000 });
      await button(page, 'Cancelar').last().click();

      await button(page, 'Gerar relatório PDF').click();
      await button(page, 'Preparar relatório').click();
      await page.getByText('Revisar relatório').waitFor({ timeout: 25_000 });
    }));

  // Como no Android, onde o cache do Firestore não sobrevive ao fechamento do app.
  test('Sem servidor nem cache, o Histórico não diz que a conta está vazia', () =>
    withSignedInPage('sem-cache', async ({ context, page, uid }) => {
      await saveReading(page, 118, 76);
      await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 1, 'medição no servidor');
      const origin = new URL(page.url()).origin;
      await context.route(/127\.0\.0\.1:8080/, route => route.abort('internetdisconnected'));
      // Um arquivo do export: mesma origem, sem o app segurando o banco local.
      await page.goto(`${origin}/metadata.json`);
      await page.evaluate(async () => {
        for (const { name } of await indexedDB.databases()) {
          if (name.startsWith('firestore/')) await new Promise(resolve => { indexedDB.deleteDatabase(name).onsuccess = resolve; });
        }
      });
      await page.goto(`${origin}/history`);
      await visible(page, 'Suas medições não carregaram');
      assert.equal(await page.getByText('Nenhuma medição ainda').count(), 0);

      await context.unroute(/127\.0\.0\.1:8080/);
      await page.reload();
      await page.getByRole('button', { name: /^118 por 76/ }).waitFor();
    }));

  test('O Histórico traz as medições antigas conforme se desce a lista, e as guarda no navegador', () =>
    withSignedInPage('rolagem', async ({ context, page, uid }) => {
      const total = 400;
      const integer = value => ({ integerValue: String(value) });
      const writes = Array.from({ length: total }, (_, index) => {
        const isOldest = index === total - 1;
        const at = { timestampValue: new Date(Date.now() - (index + 1) * 8 * 3_600_000).toISOString() };
        return { update: { name: `projects/demo-aferi-e2e/databases/(default)/documents/users/${uid}/readings/longa${index}`, fields: {
          systolic: integer(isOldest ? 199 : 110 + (index % 40)), diastolic: integer(isOldest ? 119 : 70 + (index % 20)), pulse: { nullValue: null },
          note: { nullValue: null }, source: { stringValue: 'manual' }, measuredAt: at, createdAt: at } } };
      });
      await admin(`${FIRESTORE}:commit`, { method: 'POST', body: JSON.stringify({ writes }) });

      // Com a conta ainda vazia, o app já escuta o histórico inteiro.
      await page.reload();
      const oldest = page.getByRole('button', { name: /^199 por 119/ });
      const scrollUntil = async target => {
        // Depois da volta da internet, o SDK levou até 9,6 s para reconectar (72 repetições).
        const deadline = Date.now() + 30_000;
        while (Date.now() < deadline && (await target.count()) === 0) {
          await page.mouse.wheel(0, 1500);
          await page.waitForTimeout(50);
        }
        assert.equal(await target.count(), 1, `depois de descer a lista, aparece ${target}`);
      };
      await openTab(page, 'Histórico');
      await rows(page).first().waitFor();
      // Depois de recarregar, o gráfico vem no lugar do "carregando" e já ficou em branco por isso.
      await page.getByRole('img', { name: /^Tendência de pressão/ }).locator('circle').first().waitFor({ state: 'attached' });
      const box = page.viewportSize();
      await page.mouse.move(box.width / 2, box.height / 2);

      // Nada além do recente foi pedido: sem rede, a lista acaba antes e diz por quê.
      await context.setOffline(true);
      await context.route(/127\.0\.0\.1:8080/, route => route.abort('internetdisconnected'));
      await scrollUntil(page.getByText('elas aparecem aqui quando a conexão voltar'));
      assert.equal(await oldest.count(), 0);

      await context.unroute(/127\.0\.0\.1:8080/);
      await context.setOffline(false);
      await scrollUntil(oldest);
      await page.mouse.wheel(0, 1500);
      await page.getByText(/medições mais antigas/).waitFor({ state: 'detached' });

      // Reaberto sem servidor, desce até o fim com o que ficou no navegador.
      await context.route(/127\.0\.0\.1:8080/, route => route.abort('internetdisconnected'));
      await page.reload();
      await rows(page).first().waitFor();
      await page.mouse.move(box.width / 2, box.height / 2);
      await scrollUntil(oldest);
    }));

  test('Corrigir uma medição não leva os valores da que foi aberta antes', () =>
    withSignedInPage('edicao', async ({ page, uid }) => {
      const systolic = page.getByLabel('Sistólica', { exact: true }).filter({ visible: true });
      await saveReading(page, 118, 76);
      await saveReading(page, 124, 79);
      await openTab(page, 'Histórico');

      await page.getByRole('button', { name: /^118 por 76/ }).click();
      await systolic.fill('140');
      await button(page, 'Cancelar').click();
      // Cancelar volta ao Histórico e descarta o que foi digitado, na mesma medição e na outra.
      await page.getByRole('button', { name: /^118 por 76/ }).click();
      await waitUntil(async () => (await systolic.inputValue()) === '118', 'a mesma medição, sem o rascunho');
      await button(page, 'Cancelar').click();
      await page.getByRole('button', { name: /^124 por 79/ }).click();
      await waitUntil(async () => (await systolic.inputValue()) === '124', 'os valores da outra medição');
      await systolic.fill('125');
      await button(page, 'Salvar alterações').click();
      await page.getByRole('button', { name: /^125 por 79/ }).waitFor();

      await waitUntil(async () => {
        const saved = (await listDocuments(`users/${uid}/readings`)).map(({ fields }) => `${fields.systolic.integerValue}/${fields.diastolic.integerValue}`);
        return saved.sort().join() === '118/76,125/79';
      }, 'só a medição corrigida muda no servidor');
    }));

  test('Corrigir só a observação não desfaz a correção dos valores feita em outro aparelho', () =>
    withSignedInPage('duas-correcoes', async ({ page, uid }) => {
      await saveReading(page, 130, 85);
      await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 1, 'medição no servidor');
      const [{ name }] = await listDocuments(`users/${uid}/readings`);
      const path = `users/${uid}/readings/${name.split('/').pop()}`;
      await openTab(page, 'Histórico');
      await page.getByRole('button', { name: /^130 por 85/ }).click();
      await button(page, 'Pulso e observação').click();
      await page.getByLabel('Observação', { exact: true }).filter({ visible: true }).fill('depois do café');

      await admin(`${FIRESTORE}/${path}?updateMask.fieldPaths=systolic`, {
        method: 'PATCH', body: JSON.stringify({ fields: { systolic: { integerValue: 120 } } }),
      });
      await button(page, 'Salvar alterações').click();
      await page.getByRole('button', { name: /^120 por 85.*depois do café/ }).waitFor();
      const { fields } = await getDocument(path);
      assert.equal(fields.systolic.integerValue, '120');

      // Mudar só um dos números também não: o outro, que ninguém mexeu aqui, acompanha o servidor na tela.
      await page.getByRole('button', { name: /^120 por 85/ }).click();
      const field = label => page.getByLabel(label, { exact: true }).filter({ visible: true });
      await field('Diastólica').fill('80');
      await admin(`${FIRESTORE}/${path}?updateMask.fieldPaths=systolic`, {
        method: 'PATCH', body: JSON.stringify({ fields: { systolic: { integerValue: 118 } } }),
      });
      await waitUntil(async () => (await field('Sistólica').inputValue()) === '118', 'a correção do outro aparelho na tela');
      await button(page, 'Salvar alterações').click();
      await page.getByRole('button', { name: /^118 por 80.*depois do café/ }).waitFor();
    }));

  test('Com o campo de data aberto, o primeiro clique em Salvar ou Exportar vale', () =>
    withSignedInPage('data-aberta', async ({ page, uid }) => {
      // Clique com duração, como o de uma pessoa: o campo perde o foco e some antes de o botão soltar.
      const press = locator => locator.click({ delay: 80 });
      await page.getByLabel('Sistólica', { exact: true }).fill('118');
      await page.getByLabel('Diastólica', { exact: true }).fill('76');
      await page.getByRole('button', { name: /^Horário da medição/ }).click();
      const yesterday = await page.evaluate(() => {
        const date = new Date();
        date.setDate(date.getDate() - 1);
        const pad = value => String(value).padStart(2, '0');
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
      });
      await page.locator('input[type="datetime-local"]').fill(`${yesterday}T08:15`);
      await press(button(page, 'Salvar medição'));
      await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 1, 'medição salva no primeiro clique');
      const [saved] = await listDocuments(`users/${uid}/readings`);
      assert.equal(saved.fields.measuredAt.timestampValue, new Date(`${yesterday}T08:15:00-03:00`).toISOString().replace('.000', ''));
      await button(page, 'Não, obrigado').click();

      await openTab(page, 'Histórico');
      await button(page, 'Exportar CSV').click();
      await page.getByRole('radio', { name: 'Personalizado' }).click();
      await page.getByRole('button', { name: /^Início do período/ }).click();
      await page.locator('input[type="date"]').fill(yesterday);
      const [download] = await Promise.all([page.waitForEvent('download'), press(button(page, 'Exportar'))]);
      assert.match(download.suggestedFilename(), /\.csv$/);
    }));

  for (const [where, width] of [['', 412], [', com zoom de 200%', 206]]) {
    test(`Um clique na linha vale mesmo se o aviso de pendente some enquanto o botão do mouse está apertado${where}`, () =>
      withSignedInPage(`clique-no-pendente-${width}`, async ({ context, page }) => {
        await saveReading(page, 118, 76);
        await openTab(page, 'Histórico');
        await context.setOffline(true);
        await page.getByRole('button', { name: /^118 por 76/ }).click();
        await page.getByLabel('Sistólica', { exact: true }).filter({ visible: true }).fill('119');
        await button(page, 'Salvar alterações').click();

        const pending = page.getByText(PENDING).filter({ visible: true });
        await pending.scrollIntoViewIfNeeded();
        const heightOf = async () => (await rows(page).first().boundingBox()).height;
        const pendingHeight = await heightOf();
        const { x, y } = await pending.boundingBox();
        await page.mouse.move(x + 5, y + 5);
        await page.mouse.down();
        await context.setOffline(false);
        await pending.waitFor({ state: 'hidden' });
        assert.equal(await heightOf(), pendingHeight, 'as medições de baixo não saem do lugar');
        await page.mouse.up();
        await button(page, 'Salvar alterações').waitFor();
      }, { viewport: { width, height: 800 } }));
  }

  test('Sem rede, corrigir volta ao Histórico e dá para excluir mais de uma medição', () =>
    withSignedInPage('offline-edicao', async ({ context, page, uid }) => {
      const readings = `users/${uid}/readings`;
      await saveReading(page, 118, 76);
      await saveReading(page, 124, 79);
      await saveReading(page, 131, 84);
      await waitUntil(async () => (await listDocuments(readings)).length === 3, 'três medições no servidor');
      await openTab(page, 'Histórico');

      await context.setOffline(true);
      await page.getByRole('button', { name: /^118 por 76/ }).click();
      await page.getByLabel('Sistólica', { exact: true }).filter({ visible: true }).fill('119');
      await button(page, 'Salvar alterações').click();
      await page.getByRole('button', { name: /^119 por 76.*pendente de sincronização/ }).waitFor();

      for (const left of [2, 1]) {
        await page.getByRole('button', { name: /^Excluir medição de/ }).first().click();
        await button(page, 'Excluir').click();
        await waitUntil(async () => (await rows(page).count()) === left, `${left} medições na lista`);
      }
      assert.equal((await listDocuments(readings)).length, 3, 'offline, nada chega ao servidor');
      const remaining = await rows(page).first().getAttribute('aria-label');

      await context.setOffline(false);
      await waitUntil(async () => (await listDocuments(readings)).length === 1, 'exclusões no servidor');
      const [{ fields }] = await listDocuments(readings);
      assert.ok(remaining.startsWith(`${fields.systolic.integerValue} por ${fields.diastolic.integerValue}`));
    }));

  test('Sair com medição não enviada avisa antes, e ela sobe quando a mesma conta volta', () =>
    withSignedInPage('sair-pendente', async ({ context, page, uid }) => {
      const signOut = () => page.getByRole('button', { name: 'Sair', exact: true }).filter({ visible: true }).click();
      await context.setOffline(true);
      await saveReading(page, 122, 78);
      await openTab(page, 'Ajustes');
      await signOut();
      await visible(page, 'Há medições não enviadas');
      await button(page, 'Continuar no app').click();
      await signOut();
      await button(page, 'Sair mesmo assim').click();
      await button(page, 'Entrar com Google').waitFor();

      await context.setOffline(false);
      await page.reload();
      await button(page, 'Entrar com Google').click();
      await button(page, 'Salvar medição').waitFor();
      await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 1, 'medição enviada ao voltar');

      // Tudo enviado: sai direto, sem aviso.
      await openTab(page, 'Ajustes');
      await signOut();
      await button(page, 'Entrar com Google').waitFor();
    }));

  test('Sair apaga do navegador a cópia das medições, também com outra aba aberta, e entrar de novo as traz do servidor', () =>
    withSignedInPage('sair-limpo', async ({ context, page, uid }) => {
      await saveReading(page, 123, 79);
      await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 1, 'medição no servidor');
      const other = await context.newPage();
      await other.goto(page.url());
      await openTab(other, 'Histórico');
      await other.getByLabel(/^123 por 79/).first().waitFor();
      assert.ok(await browserKeeps(page, uid), 'com a conta aberta, a cópia existe');

      await openTab(page, 'Ajustes');
      await signOutButton(page).click();
      await button(page, 'Entrar com Google').waitFor();
      await button(other, 'Entrar com Google').waitFor();
      await waitUntil(async () => !(await browserKeeps(page, uid)), 'cópia apagada do navegador');

      // Pela aba que não pediu para sair: o banco dela foi encerrado por baixo.
      await button(other, 'Entrar com Google').click();
      await openTab(other, 'Histórico');
      await other.getByLabel(/^123 por 79/).first().waitFor();
      await openTab(other, 'Registrar');
      await saveReading(other, 124, 80);
      await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 2, 'a aba voltou a gravar');
    }));

  test('Se a página fechou antes de a saída terminar, abrir o site de novo apaga a cópia que ficou', () =>
    withSignedInPage('sair-interrompido', async ({ page, uid }) => {
      await saveReading(page, 126, 81);
      await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 1, 'medição no servidor');
      // Sem a confirmação do servidor, a medição conta como não enviada, e a cópia ficaria de propósito.
      await waitUntil(() => page.evaluate(async () => {
        const settle = (request) => new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        const { name } = (await indexedDB.databases()).find((database) => database.name.startsWith('firestore/'));
        const database = await settle(indexedDB.open(name));
        try {
          return await settle(database.transaction('mutations').objectStore('mutations').count()) === 0;
        } finally {
          database.close();
        }
      }), 'medição confirmada pelo servidor');
      const origin = new URL(page.url()).origin;
      // Um arquivo do export: mesma origem, sem o app.
      const away = `${origin}/metadata.json`;

      // A sessão acabou sem ninguém pedir para sair: a cópia fica, e abrir não mexe no que outra aba possa estar usando.
      await page.goto(away);
      await page.evaluate(() => new Promise((resolve) => {
        const request = indexedDB.deleteDatabase('firebaseLocalStorageDb');
        request.onsuccess = resolve;
      }));
      await page.goto(origin);
      await button(page, 'Entrar com Google').waitFor();
      await page.waitForTimeout(1500);
      assert.ok(await browserKeeps(page, uid), 'sessão perdida: a cópia fica');
      await button(page, 'Entrar com Google').click();

      await openTab(page, 'Ajustes');
      // A limpeza nunca termina, e a página fecha com a sessão já encerrada.
      await page.evaluate(() => { IDBFactory.prototype.deleteDatabase = () => ({}); });
      await signOutButton(page).click();
      await button(page, 'Entrar com Google').waitFor();
      await page.goto(away);
      assert.ok(await browserKeeps(page, uid), 'saída interrompida: a cópia ficou');

      await page.goto(origin);
      await button(page, 'Entrar com Google').waitFor();
      await waitUntil(async () => !(await browserKeeps(page, uid)), 'cópia apagada ao abrir');
      await button(page, 'Entrar com Google').click();
      await openTab(page, 'Histórico');
      await page.getByRole('button', { name: /^126 por 81/ }).waitFor();
    }));

  test('Sem rede e com tudo enviado, sair não fala em medições não enviadas e apaga a cópia', () =>
    withSignedInPage('sair-sem-rede', async ({ context, page, uid }) => {
      await saveReading(page, 126, 81);
      await visible(page, 'Medição sincronizada');
      // Ao abrir, o app regrava o perfil, e sem o servidor isso fica na fila.
      await context.route(/^http:\/\/127\.0\.0\.1:(8080|9099)\//, (route) => route.abort('internetdisconnected'));
      await page.reload();
      await openTab(page, 'Histórico');
      await page.getByRole('button', { name: /^126 por 81/ }).waitFor();
      await openTab(page, 'Ajustes');
      await signOutButton(page).click();
      const isWarned = button(page, 'Sair mesmo assim');
      await isWarned.or(button(page, 'Entrar com Google')).first().waitFor();
      assert.equal(await isWarned.count(), 0, 'nada a avisar');
      await waitUntil(async () => !(await browserKeeps(page, uid)), 'cópia apagada do navegador');
    }));

  test('Sair não apaga do navegador a medição não enviada de outra conta', () =>
    withSignedInPage('deixou-pendente', async ({ context, page, uid, account }) => {
      await context.setOffline(true);
      await saveReading(page, 131, 83);
      await openTab(page, 'Ajustes');
      await signOutButton(page).click();
      await button(page, 'Sair mesmo assim').click();
      await button(page, 'Entrar com Google').waitFor();

      await context.setOffline(false);
      await page.evaluate(() => { globalThis.__aferiE2EAccount = { sub: 'e2e-visita', email: 'visita@example.com', name: 'Conta visita' }; });
      await button(page, 'Entrar com Google').click();
      await page.getByRole('checkbox').click();
      await button(page, 'Continuar').click();
      await button(page, 'Salvar medição').waitFor();
      await openTab(page, 'Ajustes');
      await signOutButton(page).click();
      await button(page, 'Entrar com Google').waitFor();

      await page.evaluate(value => { globalThis.__aferiE2EAccount = value; }, account);
      await button(page, 'Entrar com Google').click();
      await button(page, 'Salvar medição').waitFor();
      await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 1, 'a medição guardada subiu');

      // Sem mais nada a enviar, a saída limpa tudo.
      await openTab(page, 'Ajustes');
      await signOutButton(page).click();
      await waitUntil(async () => !(await browserKeeps(page, uid)), 'cópia apagada do navegador');
    }));

  test('Sem rede, entrar diz o que aconteceu e deixa tentar de novo', () =>
    withSignedInPage('login-sem-rede', async ({ context, page }) => {
      await openTab(page, 'Ajustes');
      await page.getByRole('button', { name: 'Sair', exact: true }).filter({ visible: true }).click();
      const signIn = button(page, 'Entrar com Google');
      await signIn.waitFor();
      await context.setOffline(true);
      await signIn.click();
      await page.getByRole('alert').filter({ visible: true }).waitFor();
      await context.setOffline(false);
      await signIn.click();
      await button(page, 'Salvar medição').waitFor();
    }));

  test('Com zoom de 200%, os diálogos rolam e a segunda medição pode ser salva', () =>
    withSignedInPage('zoom', async ({ page, uid }) => {
      await page.getByLabel('Sistólica', { exact: true }).fill('150');
      await page.getByLabel('Diastólica', { exact: true }).fill('95');
      await button(page, 'Salvar medição').click();
      // Um botão fora da tela, sem rolagem que o alcance, faz o clique falhar.
      await button(page, 'Medir novamente').click();
      const dialog = page.getByRole('dialog');
      await dialog.getByLabel('Sistólica', { exact: true }).fill('140');
      await dialog.getByLabel('Diastólica', { exact: true }).fill('91');
      await button(page, 'Salvar segunda medição').click();
      await button(page, 'Concluir').click();
      await waitUntil(async () => {
        const [saved] = await listDocuments(`users/${uid}/readings`);
        return saved?.fields.systolic.integerValue === '145';
      }, 'média das duas medições salva');
      // Nesta tela, a aba fica sob "Concluir": tocada logo em seguida, contaria como um toque duplo.
      await page.waitForTimeout(600);

      // O selo da categoria não cobre o valor da pressão.
      await openTab(page, 'Histórico');
      const row = rows(page).first();
      const value = await row.getByText('145/93', { exact: true }).boundingBox();
      const badge = await row.getByText('Estágio 2', { exact: true }).boundingBox();
      assert.ok(badge.x >= value.x + value.width || badge.y >= value.y + value.height, 'selo sobre o valor');
    }, { viewport: { width: 206, height: 440 } }));

  test('O convite da segunda medição não cobre outra aba nem espera pela próxima medição do dia', () =>
    withSignedInPage('convite', async ({ page, uid }) => {
      const offer = page.getByText('Quer confirmar com uma segunda medição?');
      // Começa seis horas atrás: as rules recusam medição no futuro, e o servidor segue a hora real.
      await page.clock.install({ time: Date.now() - 6 * 60 * 60_000 });
      await page.getByLabel('Sistólica', { exact: true }).fill('120');
      await page.getByLabel('Diastólica', { exact: true }).fill('80');
      // No mesmo instante, para a troca de aba vir antes de o salvamento terminar.
      await page.evaluate(() => {
        const find = (role, text) => [...document.querySelectorAll(`[role=${role}]`)].find(element => element.textContent.includes(text));
        find('button', 'Salvar medição').click();
        find('tab', 'Histórico').click();
      });
      await rows(page).first().waitFor();
      assert.equal(await offer.isVisible(), false, 'o convite não pode cobrir o Histórico');
      await openTab(page, 'Registrar');
      await offer.waitFor();

      // Seis horas depois, sem resposta ao convite: a medição nova é um registro novo.
      await page.clock.fastForward('06:00:00');
      await offer.waitFor({ state: 'hidden' });
      await saveReading(page, 150, 95);
      await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 2, 'duas medições no servidor');
      const systolics = (await listDocuments(`users/${uid}/readings`)).map(({ fields }) => fields.systolic.integerValue);
      assert.deepEqual(systolics.sort(), ['120', '150']);
    }));

  test('Só com o teclado, Enter leva de campo em campo até Salvar', () =>
    withSignedInPage('enter', async ({ page }) => {
      const type = async (systolic, diastolic) => {
        await page.keyboard.type(systolic);
        await page.keyboard.press('Enter');
        await page.keyboard.type(diastolic);
        await page.keyboard.press('Enter');
      };
      const isFocused = name => page.waitForFunction(label => document.activeElement?.getAttribute('aria-label') === label, name);
      await page.getByLabel('Sistólica', { exact: true }).focus();
      await type('98', '65');
      await isFocused('Salvar medição');
      assert.equal(await page.getByRole('dialog').count(), 0, 'o Enter do campo não pode salvar sozinho');
      await page.keyboard.press('Enter');
      await button(page, 'Medir novamente').click();

      await page.getByRole('dialog').getByLabel('Sistólica', { exact: true }).focus();
      await type('96', '63');
      await isFocused('Pulso');
      await page.keyboard.press('Enter');
      await isFocused('Salvar segunda medição');
      await page.keyboard.press('Enter');
      await visible(page, 'Média das duas medições');
    }));

  test('Recarregar no meio da digitação devolve os campos, só nesta aba e até salvar ou sair', () =>
    withSignedInPage('rascunho', async ({ context, page, uid }) => {
      const field = (tab, name) => tab.getByLabel(name, { exact: true });
      const kept = () => page.evaluate(() => Object.keys(sessionStorage).filter(key => key.startsWith('bp-tracker:')));
      const notice = page.getByText(/^A página recarregou/);
      await field(page, 'Sistólica').fill('128');
      await field(page, 'Diastólica').fill('82');
      await button(page, 'Pulso e observação').click();
      await field(page, 'Pulso').fill('70');
      await field(page, 'Observação').fill('Digitação sintética');
      assert.equal(await notice.count(), 0);

      await page.reload();
      await notice.waitFor();
      for (const [name, value] of [['Sistólica', '128'], ['Diastólica', '82'], ['Pulso', '70'], ['Observação', 'Digitação sintética']]) {
        assert.equal(await field(page, name).inputValue(), value, name);
      }
      assert.equal((await listDocuments(`users/${uid}/readings`)).length, 0, 'nada é salvo sozinho');
      const other = await context.newPage();
      await other.goto(page.url());
      await button(other, 'Salvar medição').waitFor();
      assert.equal(await field(other, 'Sistólica').inputValue(), '', 'outra aba começa vazia');

      // Antes de salvar qualquer medição: logo depois, sair pode perguntar sobre o que ainda não foi confirmado.
      assert.equal((await kept()).length, 1);
      await openTab(page, 'Ajustes');
      await signOutButton(page).click();
      await button(page, 'Entrar com Google').waitFor();
      assert.deepEqual(await kept(), [], 'sair apaga o que estava guardado');
      await button(page, 'Entrar com Google').click();
      await button(page, 'Salvar medição').waitFor();
      assert.equal(await field(page, 'Sistólica').inputValue(), '');

      await field(page, 'Sistólica').fill('129');
      await field(page, 'Diastólica').fill('83');
      await button(page, 'Salvar medição').click();
      await button(page, 'Não, obrigado').click();
      await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 1, 'medição no servidor');
      assert.deepEqual(await kept(), [], 'salvar apaga o que estava guardado');
      await page.reload();
      await button(page, 'Salvar medição').waitFor();
      assert.equal(await field(page, 'Sistólica').inputValue(), '');

      // Meia hora com a página fechada: não volta.
      await field(page, 'Sistólica').fill('131');
      await page.evaluate(() => {
        const [key] = Object.keys(sessionStorage).filter(name => name.startsWith('bp-tracker:'));
        const stored = JSON.parse(sessionStorage.getItem(key));
        sessionStorage.setItem(key, JSON.stringify({ ...stored, changedAt: stored.changedAt - 30 * 60_000, expiresAt: stored.expiresAt - 30 * 60_000 }));
      });
      await page.reload();
      await button(page, 'Salvar medição').waitFor();
      assert.equal(await field(page, 'Sistólica').inputValue(), '');
      assert.deepEqual(await kept(), []);
    }));

  test('Recarregar logo depois de tocar em Salvar não perde a medição nem a devolve para ser salva de novo', () =>
    withSignedInPage('recarga-ao-salvar', async ({ page, uid }) => {
      const field = name => page.getByLabel(name, { exact: true }).filter({ visible: true });
      const onServer = async () => (await listDocuments(`users/${uid}/readings`)).map(({ fields }) => fields.systolic.integerValue).sort();
      const wanted = [];
      // O teste pode terminar com a janela na tela, no meio deste toque.
      await page.addLocatorHandler(button(page, 'Não, obrigado'), (decline) => decline.click().catch(() => undefined));
      // `null`: assim que o Firestore grava no navegador, antes de a tela responder. Os outros, em milésimos, variam o instante.
      for (const [index, delay] of [null, null, 10, 20, null, null, 40, 60].entries()) {
        const systolic = String(121 + index);
        wanted.push(systolic);
        // A janela da segunda medição segura o foco enquanto está na tela: o que se digita não chega aos campos.
        await waitUntil(async () => {
          await field('Sistólica').fill(systolic);
          await field('Diastólica').fill('80');
          return await field('Sistólica').inputValue() === systolic && await field('Diastólica').inputValue() === '80';
        }, 'os números nos campos');
        await clickAndReload(page, button(page, 'Salvar medição'), delay);
        await button(page, 'Salvar medição').waitFor();
        const typed = () => field('Sistólica').inputValue();
        // Metade das vezes, a pessoa salva de novo antes de a página saber que a medição já estava salva.
        if (index % 2 === 0) {
          await page.waitForTimeout(700);
          await waitUntil(async () => await typed() === '' || !(await onServer()).includes(systolic), `${systolic}, já salva, sair do formulário`);
        }
        await waitUntil(async () => {
          if (await typed() === '') return true;
          // Sem o clique, a página pode ter esvaziado os campos antes, ou só estar lenta.
          await button(page, 'Salvar medição').click({ timeout: 1000 }).catch(() => undefined);
          return false;
        }, 'os campos vazios depois de salvar de novo');
      }
      await waitUntil(async () => (await onServer()).join() === wanted.join(), 'cada medição uma vez no servidor')
        .catch(async ({ message }) => assert.fail(`${message}; havia ${await onServer()}`));
    }));

  test('Recarregar logo depois de salvar a segunda medição não a pede de novo', () =>
    withSignedInPage('recarga-na-segunda', async ({ page, uid }) => {
      const second = page.getByRole('dialog', { name: 'Segunda medição' });
      for (const [index, wait] of [null, null, 10, 30].entries()) {
        const systolic = 120 + 10 * index;
        await page.getByLabel('Sistólica', { exact: true }).filter({ visible: true }).fill(String(systolic));
        await page.getByLabel('Diastólica', { exact: true }).filter({ visible: true }).fill('80');
        await button(page, 'Salvar medição').click();
        await button(page, 'Medir novamente').click();
        await second.getByLabel('Sistólica', { exact: true }).fill(String(systolic + 4));
        await second.getByLabel('Diastólica', { exact: true }).fill('80');
        await clickAndReload(page, button(page, 'Salvar segunda medição'), wait);
        await page.getByRole('tab', { name: 'Registrar' }).waitFor();
        const isSaved = async () => (await listDocuments(`users/${uid}/readings`))
          .some(({ fields }) => fields.systolic.integerValue === String(systolic + 2));
        const saveAgain = button(page, 'Salvar segunda medição');
        // Recarregada antes de gravar, a janela volta com o que foi digitado, e a pessoa salva de novo.
        await waitUntil(isSaved, 'a média no servidor', 3000).catch(() => saveAgain.click());
        await waitUntil(isSaved, 'a média no servidor');
        await saveAgain.waitFor({ state: 'hidden' });
        // Sem o resultado, a página já o tinha recebido antes de recarregar.
        if (await button(page, 'Concluir').count() > 0) await button(page, 'Concluir').click();
        await button(page, 'Concluir').waitFor({ state: 'hidden' });
      }
      assert.equal((await listDocuments(`users/${uid}/readings`)).length, 4, 'uma medição por vez');
    }));

  test('Recarregar no meio da correção ou da segunda medição devolve os campos, e a média vai para a mesma medição', () =>
    withSignedInPage('rascunho-correcao', async ({ page, uid }) => {
      const field = name => page.getByLabel(name, { exact: true }).filter({ visible: true });
      const kept = () => page.evaluate(() => Object.keys(sessionStorage).filter(key => key.startsWith('bp-tracker:')));
      const notice = page.getByText(/^A página recarregou/).filter({ visible: true });
      // O servidor recebe a medição antes de a página ter a confirmação, e só então ela apaga o que guardou.
      const nothingKept = () => waitUntil(async () => (await kept()).length === 0, 'nada guardado na aba');
      const values = async () => (await listDocuments(`users/${uid}/readings`)).map(({ fields }) => `${fields.systolic.integerValue}/${fields.diastolic.integerValue}`);

      await field('Sistólica').fill('120');
      await field('Diastólica').fill('80');
      await button(page, 'Salvar medição').click();
      await button(page, 'Medir novamente').click();
      const second = page.getByRole('dialog', { name: 'Segunda medição' });
      await second.waitFor();
      await page.reload();
      await second.waitFor();
      assert.equal(await notice.count(), 0, 'nada tinha sido digitado');
      await second.getByLabel('Sistólica', { exact: true }).fill('130');
      await page.reload();
      await notice.waitFor();
      assert.equal(await second.getByLabel('Sistólica', { exact: true }).inputValue(), '130');
      await second.getByLabel('Diastólica', { exact: true }).fill('90');
      await button(page, 'Salvar segunda medição').click();
      await waitUntil(async () => (await values()).join() === '125/85', 'uma medição só, com a média');
      await nothingKept();
      await page.reload();
      await button(page, 'Salvar medição').waitFor();
      assert.equal(await second.count(), 0, 'depois de salva, não volta');

      await openTab(page, 'Histórico');
      await page.getByRole('button', { name: /^125 por 85/ }).click();
      await field('Sistólica').fill('126');
      await button(page, 'Pulso e observação').filter({ visible: true }).click();
      await field('Observação').fill('Correção sintética');
      await page.reload();
      await notice.waitFor();
      assert.deepEqual([await field('Sistólica').inputValue(), await field('Diastólica').inputValue(), await field('Observação').inputValue()], ['126', '85', 'Correção sintética']);
      await button(page, 'Cancelar').click();
      await page.getByRole('button', { name: /^125 por 85/ }).click();
      await button(page, 'Salvar alterações').waitFor();
      assert.equal(await field('Sistólica').inputValue(), '125', 'cancelar descarta');
      assert.deepEqual(await kept(), []);
      await field('Sistólica').fill('127');
      await page.reload();
      await notice.waitFor();
      await button(page, 'Salvar alterações').click();
      await waitUntil(async () => (await values()).join() === '127/85', 'correção no servidor');
      await nothingKept();
    }));

  test('Rolar a página no meio da digitação não tira o cursor do campo', () =>
    withSignedInPage('rolar-digitando', async ({ page }) => {
      const field = page.getByLabel('Sistólica', { exact: true });
      await field.click();
      await page.keyboard.type('1');
      const before = (await field.boundingBox()).y;
      await page.mouse.move(200, 500);
      await page.mouse.wheel(0, 80);
      await waitUntil(async () => (await field.boundingBox()).y < before, 'página rolada');
      await page.waitForTimeout(200);
      await page.keyboard.type('28');
      assert.equal(await field.inputValue(), '128');
    }, { viewport: { width: 412, height: 600 } }));

  test('Com o teclado do celular aberto, o botão de salvar fica à vista', () =>
    withSignedInPage('teclado-celular', async ({ page }) => {
      // O navegador de teste não abre teclado: aqui só a área à vista encolhe, como no Chrome e no Safari do celular.
      const keyboard = height => page.evaluate(value => {
        Object.defineProperty(VisualViewport.prototype, 'height', { configurable: true, get: () => window.innerHeight - value });
        window.visualViewport.dispatchEvent(new Event('resize'));
      }, height);
      const isAboveKeyboard = async (name, height) => {
        const { y, height: size } = await button(page, name).boundingBox();
        return y >= 0 && y + size <= page.viewportSize().height - height;
      };
      const save = 'Salvar medição';
      await page.getByLabel('Sistólica', { exact: true }).click();
      await keyboard(336);
      assert.equal(await isAboveKeyboard(save, 336), false, 'o teclado precisa cobrir o botão para o teste valer');
      await page.keyboard.type('12880');
      await waitUntil(() => isAboveKeyboard(save, 336), 'Salvar acima do teclado');
      assert.ok((await page.getByLabel('Diastólica', { exact: true }).boundingBox()).y >= 0, 'campo em uso à vista');

      await button(page, save).click();
      await button(page, 'Medir novamente').click();
      await page.getByRole('dialog').getByLabel('Sistólica', { exact: true }).click();
      await page.keyboard.type('12278');
      await waitUntil(() => isAboveKeyboard('Salvar segunda medição', 336), 'Salvar da segunda medição acima do teclado');
      // Ao fechar, o espaço some.
      const before = (await button(page, 'Cancelar').boundingBox()).y;
      await keyboard(0);
      await waitUntil(async () => (await button(page, 'Cancelar').boundingBox()).y > before, 'pop-up de volta ao centro');
    }, { viewport: { width: 390, height: 844 } }));

  test('Só com o teclado, o foco nunca se perde: chegada, correção, exclusão, relatórios e saída', () =>
    withSignedInPage('foco', async ({ page, uid }) => {
      const pressOn = async (name, role = 'button') => {
        const target = page.getByRole(role, { name, exact: true }).filter({ visible: true }).last();
        // `trial` espera o botão aceitar o toque, sem tocar.
        await target.click({ trial: true });
        await target.focus();
        await page.keyboard.press('Enter');
      };
      await waitForFocus(page, 'Registrar medição');
      await pressOn('Entendi, fechar este aviso');
      await waitForFocus(page, 'Registrar medição');
      await saveReading(page, 118, 76);
      await saveReading(page, 131, 84);
      await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 2, 'medições no servidor');
      await openTab(page, 'Histórico');

      // Cancelar ou salvar devolve à linha aberta: a lista pode ser longa.
      const row = page.getByRole('button', { name: /^118 por 76/ }).filter({ visible: true });
      const isOnRow = (name) => waitUntil(() => page.evaluate((start) => (document.activeElement.getAttribute('aria-label') ?? '').startsWith(start), name), `foco na linha ${name}`);
      await row.focus();
      await page.keyboard.press('Enter');
      await waitForFocus(page, 'Editar medição');
      await pressOn('Cancelar');
      await isOnRow('118 por 76');
      await page.keyboard.press('Enter');
      await waitForFocus(page, 'Editar medição');
      await page.getByLabel('Sistólica', { exact: true }).last().fill('119');
      await pressOn('Salvar alterações');
      await isOnRow('119 por 76');

      await pressOn('Exportar CSV');
      await Promise.all([page.waitForEvent('download'), pressOn('Exportar')]);
      await waitForFocus(page, 'Exportar CSV');
      await pressOn('Gerar relatório PDF');
      await pressOn('Preparar relatório');
      await waitForFocus(page, 'Revisar relatório');
      await pressOn('Alterar período');
      await waitForFocus(page, 'Período do relatório');
      await page.keyboard.press('Escape');
      await waitForFocus(page, 'Gerar relatório PDF');

      await page.getByRole('button', { name: /^Excluir medição de/ }).first().focus();
      await page.keyboard.press('Enter');
      await pressOn('Excluir');
      await waitUntil(async () => (await rows(page).count()) === 1, 'uma medição na lista');
      await waitForFocus(page, 'Histórico');

      await openTab(page, 'Ajustes');
      await page.getByRole('radio', { name: 'Escuro', exact: true }).focus();
      await page.keyboard.press('Space');
      await page.getByRole('radio', { name: 'Escuro', exact: true, checked: true }).waitFor();
      await pressOn('Sair');
      await waitForFocus(page, 'Aferi');
      // Quem já autorizou e já viu as boas-vindas cai direto em Registrar.
      await pressOn('Entrar com Google');
      await waitForFocus(page, 'Registrar medição');
    }));

  test('Um toque duplo não pula a confirmação de excluir: nem da conta, nem da medição', () =>
    withSignedInPage('toque-duplo', async ({ page, uid }) => {
      await saveReading(page, 118, 76);
      await openTab(page, 'Ajustes');
      for (const pressTwice of [
        async () => {
          const box = await button(page, 'Continuar').boundingBox();
          const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
          await page.mouse.click(x, y);
          await page.waitForTimeout(250);
          await page.mouse.click(x, y);
        },
        async () => {
          await button(page, 'Continuar').focus();
          await page.keyboard.press('Enter');
          await page.keyboard.press('Enter');
        },
      ]) {
        await button(page, 'Excluir minha conta').click();
        // `trial` espera o botão aceitar o toque, sem tocar.
        await button(page, 'Continuar').click({ trial: true });
        await pressTwice();
        await page.waitForTimeout(1000);
        assert.equal(await page.getByText(/^(Excluindo conta|Conta excluída)$/).count(), 0);
        assert.ok(await getDocument(`users/${uid}`), 'a conta continua');
        if (await button(page, 'Cancelar').count() > 0) await button(page, 'Cancelar').click();
        await button(page, 'Cancelar').waitFor({ state: 'hidden' });
      }

      // O diálogo abre por cima da lixeira: o segundo toque cai onde "Excluir" estiver.
      await openTab(page, 'Histórico');
      await page.getByRole('button', { name: /^Excluir medição de/ }).click();
      await button(page, 'Excluir').click({ force: true });
      await page.waitForTimeout(1000);
      assert.equal((await listDocuments(`users/${uid}/readings`)).length, 1, 'a medição continua');
      await button(page, 'Excluir').click();
      await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 0, 'excluir de propósito funciona');
    }));

  test('O segundo toque de um toque duplo não aciona o que apareceu no mesmo lugar', () =>
    withSignedInPage('segundo-toque', async ({ page }) => {
      const tapTwice = async (name, between = async () => true) => {
        const target = button(page, name).filter({ visible: true }).last();
        await target.click({ trial: true });
        const box = await target.boundingBox();
        const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
        await page.evaluate(() => {
          globalThis.__taps = [];
          globalThis.addEventListener('pointerdown', (event) => globalThis.__taps.push(event.timeStamp), true);
        });
        await page.mouse.click(x, y);
        await page.waitForTimeout(200);
        const isReady = await between(x, y);
        await page.mouse.click(x, y);
        // Mais que a animação da janela: dá tempo de o engano aparecer.
        await page.waitForTimeout(800);
        const [first, second] = await page.evaluate(() => globalThis.__taps);
        return isReady ? second - first : Infinity;
      };
      // O que fica sob o botão tocado depende das letras de cada máquina: o teste põe ali o "Cancelar" da janela.
      const putCancelUnder = (x, y, isTyping = false) => page.evaluate(async ([left, top, hasInput]) => {
        // O papel de "dialog" só vem com a janela já aberta.
        const findCancel = () => [...document.querySelectorAll('[aria-modal=true] [role=button]')].find(element => element.textContent === 'Cancelar');
        for (const start = performance.now(); !findCancel() && performance.now() - start < 200;) await new Promise(resolve => setTimeout(resolve, 10));
        const cancel = findCancel();
        if (!cancel) return false;
        const dialog = cancel.closest('[aria-modal=true]');
        const box = cancel.getBoundingClientRect();
        dialog.style.transform = `translate(${left - box.x - box.width / 2}px, ${top - box.y - box.height / 2}px)`;
        if (hasInput) cancel.dispatchEvent(new Event('input', { bubbles: true }));
        return cancel.contains(document.elementFromPoint(left, top));
      }, [x, y, isTyping]);
      const dialogs = page.getByRole('dialog').filter({ visible: true });
      await saveReading(page, 118, 76);
      await openTab(page, 'Histórico');
      const history = page.url();
      const tapTwiceInHistory = async (name, openIt = async () => {}, between = undefined) => {
        const intervals = [];
        // Com a máquina ocupada, os toques podem sair longe demais para contar como um toque duplo.
        for (let attempt = 0; attempt < 5; attempt += 1) {
          await page.goto(history);
          await rows(page).first().waitFor();
          await openIt();
          intervals.push(Math.round(await tapTwice(name, between)));
          if (intervals.at(-1) < 450) return;
        }
        assert.fail(`nenhum toque duplo em "${name}" saiu a tempo: ${intervals.join(', ')} ms`);
      };
      for (const name of ['Exportar CSV', 'Gerar relatório PDF']) {
        await tapTwiceInHistory(name, undefined, putCancelUnder);
        // O navegador sobrecarregado pode demorar a desenhar a janela; fechada por engano, ela não volta.
        await dialogs.first().waitFor();
        assert.equal(await dialogs.count(), 1, `"${name}" fica aberto`);
      }
      // Quem digitou entre os dois toques viu o que apareceu: o segundo vale, e fecha a janela.
      await tapTwiceInHistory('Exportar CSV', undefined, (x, y) => putCancelUnder(x, y, true));
      await dialogs.waitFor({ state: 'hidden' });
      await tapTwiceInHistory('Cancelar', async () => {
        await rows(page).first().click();
        await visible(page, 'Salvar alterações');
      });
      await visible(page, 'Exportar CSV');
      assert.equal(await dialogs.count(), 0, 'sair da correção não abre outra janela');

      // No mesmo botão, cada toque vale.
      await openTab(page, 'Ajustes');
      await page.getByRole('button', { name: /^Como usar o app/ }).click();
      await tapTwice('Próximo');
      await visible(page, 'O que significa cada categoria');
    }, { viewport: { width: 412, height: 915 } }));

  test('Num computador que dormiu com o site aberto, o dia e a hora se acertam sozinhos', () =>
    withSignedInPage('dormiu', async ({ page }) => {
      const HOUR = 60 * 60_000;
      // 22:30 de dois dias atrás em São Paulo, sempre no passado: as rules recusam medição no futuro.
      const night = Math.floor((Date.now() - 3 * HOUR) / (24 * HOUR)) * 24 * HOUR - 24 * HOUR + 1.5 * HOUR;
      await page.clock.install({ time: night });
      await page.reload();
      await button(page, 'Salvar medição').waitFor();
      await saveReading(page, 118, 76);
      await visible(page, 'Hoje: 1 de 3 medições');

      // O relógio anda, mas a página não recebe nenhum aviso.
      await page.clock.setSystemTime(night + 8.5 * HOUR);
      await page.clock.runFor(61_000);
      await visible(page, 'Hoje: 0 de 3 medições');
      await visible(page, /^Ontem às 22:3\d$/);
      await page.getByRole('button', { name: /^Horário da medição: .*, 07:0\d\./ }).waitFor();

      // Com o campo de data aberto, o minuto que vira não mexe no que a pessoa está escolhendo.
      await page.getByRole('button', { name: /^Horário da medição/ }).click();
      const picker = page.locator('input[type="datetime-local"]');
      const shown = await picker.inputValue();
      await page.clock.runFor(3 * 60_000);
      assert.equal(await picker.inputValue(), shown);
      // Escape fecharia só o calendário do Chromium.
      await picker.blur();
      await picker.waitFor({ state: 'detached' });
      await page.clock.runFor(61_000);
      assert.equal(await page.getByRole('button', { name: new RegExp(shown.slice(-5)) }).count(), 0, 'fechado o campo, a hora volta a andar');

      await openTab(page, 'Histórico');
      await visible(page, /^ontem$/i);
    }));

  test('O aviso de falta de internet não tira a lista do lugar, nem ao chegar nem ao sair', () =>
    withSignedInPage('aviso-parado', async ({ context, page }) => {
      await saveReading(page, 118, 76);
      await context.route(/127\.0\.0\.1:8080/, route => route.abort('internetdisconnected'));
      await page.reload();
      await openTab(page, 'Histórico');
      const placeOf = async locator => Math.round((await locator.boundingBox()).y);
      const places = async () => [await placeOf(button(page, 'Exportar CSV')), await placeOf(rows(page).first())];
      const notice = page.getByText(/A lista mostra só o que está neste aparelho/);
      await rows(page).first().waitFor();
      // O gráfico reserva o próprio lugar, mas chega depois.
      await page.waitForTimeout(1000);
      assert.equal(await notice.count(), 0);
      const before = await places();

      await notice.waitFor();
      assert.deepEqual(await places(), before, 'o aviso chegou');
      await context.unroute(/127\.0\.0\.1:8080/);
      await notice.waitFor({ state: 'detached', timeout: 30_000 });
      assert.deepEqual(await places(), before, 'o aviso saiu');
    }));

  test('Segurar o dedo numa aba também a abre', () =>
    withSignedInPage('aba-segurada', async ({ page }) => {
      for (const [name, text] of [['Histórico', 'Nenhuma medição ainda'], ['Ajustes', 'Lembretes'], ['Registrar', 'Nova medição']]) {
        await page.getByRole('tab', { name }).click({ delay: 900 });
        await visible(page, text);
      }
    }));

  test('Ao abrir o Histórico, a lista não pula quando o gráfico aparece', () =>
    withSignedInPage('historico-sem-pulo', async ({ page }) => {
      await saveReading(page, 118, 76);
      await openTab(page, 'Histórico');
      await rows(page).first().waitFor();
      await page.addInitScript(() => {
        globalThis.__rowTops = new Set();
        const look = () => {
          const row = document.querySelector('[role=button][aria-label^="118 por 76"]');
          if (row) globalThis.__rowTops.add(Math.round(row.getBoundingClientRect().top));
          requestAnimationFrame(look);
        };
        look();
      });
      await page.reload();
      await rows(page).first().waitFor();
      await page.getByText('100', { exact: true }).filter({ visible: true }).first().waitFor();
      await page.waitForTimeout(500);
      const tops = await page.evaluate(() => [...globalThis.__rowTops]);
      assert.ok(Math.max(...tops) - Math.min(...tops) <= 2, `a linha mudou de altura na tela: ${tops}`);
    }, { viewport: { width: 412, height: 915 } }));

  test('Conta nova, só com o teclado: Espaço marca a autorização e as boas-vindas vão do começo ao fim', () =>
    withEmptyContext(async (context) => {
      await context.addInitScript(() => { globalThis.__aferiE2EAccount = { sub: 'e2e-chegada', email: 'chegada@example.com', name: 'Conta chegada' }; });
      await context.addInitScript(fakeVoice);
      const page = await context.newPage();
      await page.goto('http://127.0.0.1:8097/');
      // Sem consultar a página até lá: para o navegador, a consulta do Playwright conta como um toque.
      await new Promise((resolve) => { setTimeout(resolve, 3000); });
      assert.equal(await page.evaluate(() => document.activeElement === document.body), true, 'abrir a página não mexe no foco');
      await button(page, 'Entrar com Google').waitFor();
      await pressByKeyboard(page, 'Entrar com Google');
      await waitForFocus(page, 'Sua autorização para guardar suas medições');
      const box = page.getByRole('checkbox');
      await box.focus();
      await page.keyboard.press('Space');
      assert.equal(await box.getAttribute('aria-checked'), 'true');
      await page.keyboard.press('Space');
      assert.equal(await box.getAttribute('aria-checked'), 'false');
      await page.keyboard.press('Space');
      await pressByKeyboard(page, 'Continuar');
      await waitForFocus(page, 'Boas-vindas ao Aferi');
      await pressByKeyboard(page, 'Próximo');
      await page.keyboard.press('Enter');
      await page.keyboard.press('Enter');
      await waitForFocus(page, 'Pronto para começar');
      await pressByKeyboard(page, 'Começar a registrar');
      await waitForFocus(page, 'Registrar medição');
    }));

  test('Por voz, só com o teclado, o foco acompanha cada etapa até a medição ser salva', () =>
    withSignedInPage('voz-teclado', async ({ page, uid }) => {
      await button(page, 'Registrar por voz').focus();
      await page.keyboard.press('Enter');
      await waitForFocus(page, 'Começar a falar');
      await pressByKeyboard(page, 'Cancelar');
      await waitForFocus(page, 'Registrar por voz');

      await page.keyboard.press('Enter');
      await waitForFocus(page, 'Começar a falar');
      await page.keyboard.press('Enter');
      await waitForFocus(page, 'Terminar fala');
      await page.keyboard.press('Enter');
      // No cartão, e não em Confirmar: os valores precisam ser conferidos antes.
      await waitForFocus(page, 'Revisar voz');
      await pressByKeyboard(page, 'Falar novamente');
      await waitForFocus(page, 'Terminar fala');
      await page.keyboard.press('Enter');
      await waitForFocus(page, 'Revisar voz');
      assert.deepEqual(await listDocuments(`users/${uid}/readings`), [], 'nada é salvo sem confirmar');

      await page.keyboard.press('Tab');
      await waitForFocus(page, 'Sistólica');
      await page.keyboard.type('121');
      await pressByKeyboard(page, 'Confirmar e salvar medição');
      await waitForFocus(page, 'Medir novamente');
      await pressByKeyboard(page, 'Não, obrigado');
      await waitForFocus(page, 'Registrar medição');
      await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 1, 'medição no servidor');
    }));

  test('Por voz, um toque em Terminar fala assim que ele aparece já encerra a fala', () =>
    withSignedInPage('voz-toque-imediato', async ({ page }) => {
      await button(page, 'Registrar por voz').click();
      await button(page, 'Começar a falar').waitFor();
      // Logo que o texto muda na página, antes de qualquer outro trabalho da tela.
      await page.evaluate(() => {
        const observer = new MutationObserver(() => {
          const finish = document.querySelector('[aria-label="Terminar fala"]');
          if (!finish) return;
          observer.disconnect();
          finish.click();
        });
        observer.observe(document.body, { subtree: true, childList: true, attributes: true });
      });
      await button(page, 'Começar a falar').click();
      await button(page, 'Confirmar e salvar medição').waitFor();
    }));

  test('Pela fotografia, só com o teclado, o foco acompanha cada etapa e Esc fecha a câmera', () =>
    withSignedInPage('foto-teclado', async ({ page }) => {
      const camera = 'Câmera para fotografar o visor do aparelho';
      await fakeCamera(page);
      await button(page, 'Registrar por fotografia').focus();
      await page.keyboard.press('Enter');
      await waitForFocus(page, 'Registrar por fotografia');
      await pressByKeyboard(page, 'Abrir câmera');
      await waitForFocus(page, camera);
      // Fechada antes de a câmera responder, ela só pode ser reaberta depois da resposta.
      await button(page, 'Capturar').waitFor();
      await page.keyboard.press('Escape');
      await waitForFocus(page, 'Registrar por fotografia');

      await page.keyboard.press('Enter');
      await pressByKeyboard(page, 'Abrir câmera');
      await waitForFocus(page, camera);
      await button(page, 'Capturar').waitFor();
      await pressByKeyboard(page, 'Capturar');
      await visible(page, /^Nenhum valor foi lido com segurança/);
      await waitForFocus(page, 'Abrir câmera');
    }));

  test('Leitor de tela: títulos, estados e nomes chegam à árvore de acessibilidade', () =>
    withSignedInPage('leitor', async ({ page }) => {
      const role = (name, options) => page.getByRole(name, options).filter({ visible: true }).first().waitFor({ timeout: 10_000 });
      // O idioma da página escolhe a voz do leitor de tela.
      assert.equal(await page.locator('html').getAttribute('lang'), 'pt-BR');
      // O leitor de tela pula direto ao conteúdo e distingue o título da tela dos títulos das seções.
      await page.getByRole('main').getByRole('heading', { name: 'Registrar medição', level: 1 }).waitFor();
      await page.getByRole('main').getByRole('heading', { name: 'Nova medição', level: 2 }).waitFor();
      const systolic = page.getByLabel('Sistólica', { exact: true });
      // "12" é o começo de "120": só é erro para quem sai do campo e o deixa assim.
      const alerts = page.getByRole('alert').filter({ visible: true });
      await systolic.pressSequentially('12');
      assert.equal(await systolic.inputValue(), '12');
      assert.equal(await alerts.count(), 0, 'nada é acusado no meio da digitação');
      await systolic.press('Tab');
      await alerts.waitFor();
      await systolic.fill('500');
      await page.getByLabel('Diastólica', { exact: true }).fill('80');
      const error = await page.getByRole('alert').first().innerText();
      assert.equal(await systolic.getAttribute('aria-invalid'), 'true');
      assert.equal(await page.locator(`[id="${await systolic.getAttribute('aria-describedby')}"]`).innerText(), error);
      await systolic.fill('');
      await page.getByLabel('Diastólica', { exact: true }).fill('');
      assert.equal(await systolic.getAttribute('aria-invalid'), null);
      await role('button', { name: 'Pulso e observação', expanded: false });
      await button(page, 'Pulso e observação').click();
      await role('button', { name: 'Pulso e observação', expanded: true });
      await page.getByLabel('Sistólica', { exact: true }).fill('118');
      await page.getByLabel('Diastólica', { exact: true }).fill('76');
      await button(page, 'Salvar medição').click();
      await button(page, 'Não, obrigado').click();

      await openTab(page, 'Histórico');
      await page.getByRole('main').getByRole('heading', { name: 'Tendência', level: 2 }).waitFor();
      await role('radio', { name: /30 dias/, checked: false });
      await page.getByRole('radio', { name: /30 dias/ }).click();
      await role('radio', { name: /30 dias/, checked: true });
      // O gráfico é uma imagem: a média do período chega em texto.
      await visible(page, 'Média do período: 118/76 mmHg');
      await page.getByRole('button', { name: /^Excluir medição de 118 por 76, às / }).click();
      await role('dialog', { name: 'Excluir medição?' });
      await visible(page, /^118 por 76 mmHg, hoje às /);
      await button(page, 'Cancelar').click();

      await openTab(page, 'Ajustes');
      await role('radio', { name: 'Automático', checked: true });
      await role('radio', { name: 'Escuro', checked: false });
    }));

  test('Endereço que não existe mostra uma página em português, com saída para o início', () =>
    withSignedInPage('endereco-errado', async ({ page }) => {
      await page.goto(new URL('/nao-existe', page.url()).href);
      await visible(page, 'Página não encontrada');
      await button(page, 'Ir para o início').click();
      await button(page, 'Salvar medição').waitFor();
    }));

  test('W3: fotografia sem números mostra só a mensagem de nada lido', () =>
    withSignedInPage('foto', async ({ page, uid }) => {
      await fakeCamera(page);
      await button(page, 'Registrar por fotografia').click();
      await button(page, 'Abrir câmera').click();
      await button(page, 'Capturar').click();

      await visible(page, 'Nenhum valor foi lido com segurança. Tire outra fotografia ou use o registro manual.');
      assert.equal(await page.getByText(/Confira os (valores|candidatos)/).count(), 0);
      assert.equal(await button(page, 'Confirmar e salvar medição').count(), 0);
      assert.equal(await page.getByRole('alert').filter({ visible: true }).count(), 1, 'só uma mensagem de alerta');
      assert.deepEqual(await listDocuments(`users/${uid}/readings`), []);
    }));

  test('Numa janela larga, o conteúdo fica numa coluna no centro, sem se esticar', () =>
    withSignedInPage('janela-larga', async ({ page }) => {
      const assertColumn = async (locator, where) => {
        const { x, width } = await locator.first().boundingBox();
        assert.ok(width <= 720, `${where}: ${width} px de largura`);
        assert.ok(Math.abs(x + width / 2 - 683) <= 8, `${where}: centro em ${x + width / 2}`);
      };
      await assertColumn(button(page, 'Salvar medição'), 'Registrar');
      await page.getByLabel('Sistólica', { exact: true }).fill('118');
      await page.getByLabel('Diastólica', { exact: true }).fill('76');
      await button(page, 'Salvar medição').click();
      await button(page, 'Não, obrigado').click();
      await openTab(page, 'Histórico');
      await assertColumn(button(page, 'Exportar CSV'), 'Histórico');
      const row = await page.getByRole('button', { name: /^118 por 76/ }).boundingBox();
      const trash = await button(page, /^Excluir medição/).boundingBox();
      assert.ok(row.x >= 323 && trash.x + trash.width <= 1043, `linha de ${row.x} a ${trash.x + trash.width}`);
    }, { viewport: { width: 1366, height: 768 } }));

  test('O tema escolhido em Ajustes vale também para o que o navegador desenha', () =>
    withSignedInPage('tema-da-pagina', async ({ page }) => {
      // Bordas da tela no iPhone e barras de rolagem: antes seguiam sempre o tema do sistema.
      const pageTheme = () => page.evaluate(() =>
        `${getComputedStyle(document.documentElement).colorScheme} ${getComputedStyle(document.body).backgroundColor}`);
      const isThemed = wanted => waitUntil(async () => (await pageTheme()) === wanted, `página em ${wanted}`);
      const [light, dark] = ['light rgb(248, 250, 252)', 'dark rgb(11, 18, 32)'];
      await isThemed(light);
      await openTab(page, 'Ajustes');
      await page.getByRole('radio', { name: 'Escuro' }).filter({ visible: true }).click();
      await isThemed(dark);
      await page.reload();
      await isThemed(dark);
      await page.getByRole('radio', { name: 'Claro' }).filter({ visible: true }).click();
      await isThemed(light);
      await page.emulateMedia({ colorScheme: 'dark' });
      await page.waitForTimeout(300);
      assert.equal(await pageTheme(), light, 'com o tema escolhido, o do sistema não muda a página');
    }, { colorScheme: 'light' }));

  for (const [chosen, system] of [['Escuro', 'light'], ['Claro', 'dark']]) {
    test(`Com ${chosen} em Ajustes e o contrário no sistema, abrir o app não pisca na outra cor`, () =>
      withSignedInPage(`abertura-${system}`, async ({ page }) => {
        await openTab(page, 'Ajustes');
        await page.getByRole('radio', { name: chosen }).filter({ visible: true }).click();
        await waitUntil(() => page.evaluate(() => localStorage.getItem('bp-tracker:theme-preference') !== null), 'tema guardado');
        // Quadro a quadro, a cor que aparece no alto da tela.
        await page.addInitScript(() => {
          const seen = new Set();
          globalThis.__aferiSeenColors = seen;
          const look = () => {
            for (let node = document.elementFromPoint(innerWidth / 2, 4); node; node = node.parentElement) {
              const color = getComputedStyle(node).backgroundColor;
              if (color === 'rgba(0, 0, 0, 0)') continue;
              seen.add(color);
              break;
            }
            requestAnimationFrame(look);
          };
          look();
        });
        await page.reload();
        await page.getByRole('radio', { name: chosen }).filter({ visible: true }).waitFor();
        await page.waitForTimeout(500);
        assert.deepEqual(await page.evaluate(() => [...globalThis.__aferiSeenColors]),
          [chosen === 'Escuro' ? 'rgb(11, 18, 32)' : 'rgb(248, 250, 252)']);
      }, { colorScheme: system }));
  }

  test('Colar uma medição preenche os campos certos, sem cortar números', () =>
    withSignedInPage('colar', async ({ page }) => {
      let form = page;
      const field = label => form.getByLabel(label, { exact: true }).filter({ visible: true });
      // Copiado de verdade, de um texto fora do app.
      const copy = async text => {
        await page.evaluate(value => {
          const source = document.createElement('textarea');
          source.id = 'copied-from';
          source.value = value;
          source.style.cssText = 'position:fixed;top:0;left:0;z-index:9999';
          document.body.append(source);
          source.select();
        }, text);
        await page.keyboard.press('ControlOrMeta+c');
        await page.evaluate(() => document.getElementById('copied-from').remove());
      };
      const pasteIn = async (label, text) => {
        if (text) await copy(text);
        await field(label).focus();
        await page.keyboard.press('ControlOrMeta+v');
      };
      const hasValues = (systolic, diastolic) => waitUntil(async () =>
        (await field('Sistólica').inputValue()) === systolic && (await field('Diastólica').inputValue()) === diastolic,
      `${systolic} por ${diastolic} no formulário`);

      await pasteIn('Sistólica', ' 130 ');
      await hasValues('130', '');
      await pasteIn('Diastólica', '82 mmHg');
      await hasValues('130', '82');
      await field('Sistólica').fill('1');
      await pasteIn('Sistólica', '24');
      await hasValues('124', '82');
      // Na Diastólica, o par também vale para os dois: antes ela ficava com o 121.
      await pasteIn('Diastólica', '121/79');
      await hasValues('121', '79');

      await button(page, 'Salvar medição').click();
      await copy('118 x 76'); // Antes da janela, que não deixa o foco sair dela.
      await button(page, 'Medir novamente').click();
      form = page.getByRole('dialog');
      await pasteIn('Sistólica');
      await hasValues('118', '76');
    }));

  test('Com o espaçamento entre letras aumentado, as datas do gráfico aparecem inteiras', () =>
    withSignedInPage('datas-do-grafico', async ({ page, uid }) => {
      const writes = Array.from({ length: 28 }, (_, day) => {
        const at = { timestampValue: new Date(Date.now() - (day * 24 + 1) * 3_600_000).toISOString() };
        return { update: {
          name: `projects/demo-aferi-e2e/databases/(default)/documents/users/${uid}/readings/dia${day}`,
          fields: {
            systolic: { integerValue: 120 + day % 9 }, diastolic: { integerValue: 76 + day % 5 }, pulse: { nullValue: null },
            note: { nullValue: null }, source: { stringValue: 'manual' }, measuredAt: at, createdAt: at,
          },
        } };
      });
      await admin(`${FIRESTORE}:commit`, { method: 'POST', body: JSON.stringify({ writes }) });
      await openTab(page, 'Histórico');
      const dates = () => page.evaluate(() => [...document.querySelectorAll('[role=img] div')]
        .filter(({ children, textContent }) => children.length === 0 && /^\d{2}\/\d{2}$/.test(textContent))
        .filter(node => getComputedStyle(node).opacity !== '0')
        .map(node => {
          const { left, right } = node.getBoundingClientRect();
          return { left, right, isCut: node.scrollWidth > node.clientWidth };
        }));
      await waitUntil(async () => (await dates()).length === 7, 'uma data por dia no espaçamento normal');
      // O espaçamento que a WCAG 1.4.12 pede para o texto aguentar.
      await page.addStyleTag({ content: '* { letter-spacing: .12em !important; word-spacing: .16em !important; line-height: 1.5 !important }' });
      for (const days of ['7 dias', '30 dias']) {
        await page.getByRole('radio', { name: `Ver tendência dos últimos ${days}` }).click();
        await waitUntil(async () => {
          const shown = await dates();
          return shown.length > 2 && shown.every(({ left, isCut }, index) => !isCut && (index === 0 || left >= shown[index - 1].right));
        }, `datas inteiras e separadas em ${days}`);
      }
    }, { viewport: { width: 360, height: 800 } }));

  test('No alto contraste do sistema, o botão Salvar e a legenda do gráfico não perdem as cores', () =>
    withSignedInPage('alto-contraste', async ({ page }) => {
      await page.emulateMedia({ forcedColors: 'active' });
      const background = locator => locator.evaluate(element => getComputedStyle(element).backgroundColor);
      await page.getByLabel('Sistólica', { exact: true }).fill('118');
      await page.getByLabel('Diastólica', { exact: true }).fill('76');
      assert.equal(await background(button(page, 'Salvar medição')), 'rgb(37, 99, 235)');
      await button(page, 'Salvar medição').click();
      await button(page, 'Não, obrigado').click();

      await openTab(page, 'Histórico');
      const swatch = page.getByText('Sistólica', { exact: true }).filter({ visible: true }).last().locator('xpath=preceding-sibling::*[1]');
      assert.equal(await background(swatch), 'rgb(37, 99, 235)');
    }));

  test('Com o armazenamento do navegador cheio, o app abre e salva', () =>
    withSignedInPage('armazenamento-cheio', async ({ page, uid }) => {
      await page.addInitScript(() => {
        Storage.prototype.setItem = () => { throw new DOMException('cheio', 'QuotaExceededError'); };
      });
      await page.reload();
      await saveReading(page, 118, 76);
      await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 1, 'medição no servidor');
    }));

  test('Sem o arquivo do app, a página diz o que fazer em vez de carregar para sempre', () =>
    withSignedInPage('sem-arquivo', async ({ page }) => {
      const files = '**/_expo/static/js/**';
      await page.route(files, route => route.fulfill({ status: 404, body: '' }));
      await page.reload();
      await visible(page, /O Aferi não abriu/);
      await page.unroute(files);
      await page.getByRole('link', { name: 'Tentar novamente' }).click();
      await button(page, 'Salvar medição').waitFor();
    }));

  test('Uma aba que falha avisa, não derruba as outras e volta ao tentar novamente', () =>
    withSignedInPage('aba-com-erro', async ({ page }) => {
      await page.evaluate(() => {
        Object.defineProperty(Intl.DateTimeFormat.prototype, 'format', { get() { throw new Error('erro de teste'); } });
      });
      // Trocar de aba desenha de novo a Registrar, que mostra dias da semana.
      await openTab(page, 'Histórico');
      await visible(page, 'Nenhuma medição ainda');
      await openTab(page, 'Registrar');
      await visible(page, /Não foi possível mostrar esta tela/);
      await button(page, 'Tentar novamente').filter({ visible: true }).click();
      await button(page, 'Salvar medição').waitFor();
    }));

  test('W4: Ajustes avisa que a Web não tem lembretes por notificação', () =>
    withSignedInPage('lembretes', async ({ page }) => {
      await openTab(page, 'Ajustes');
      await visible(page, 'Nesta versão, os lembretes por notificação estão disponíveis apenas no app Android. Na Web, o recurso está indisponível.');
      assert.equal(await page.getByRole('switch').count(), 0);
      // A apresentação também não pode prometer lembretes nem levar a configurá-los.
      await button(page, 'Como usar o app').click();
      await visible(page, 'Lembretes no app Android');
      for (let step = 1; step < 4; step += 1) await button(page, 'Próximo').click();
      await button(page, 'Começar a registrar').waitFor();
      assert.equal(await button(page, 'Configurar lembretes').count(), 0);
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

  for (const [name, opened] of [['fotografia', 'Abrir câmera'], ['voz', 'Começar a falar']]) {
    test(`Se o sinal some ao abrir o registro por ${name}, o app avisa, e ele só abre para quem esperou`, () =>
      withSignedInPage(`${name}-muda`, async ({ context, page, uid }) => {
        let held = [];
        const late = /\/_expo\/static\/js\/web\/(Photo|Voice)Registration/;
        const open = button(page, `Registrar por ${name}`);
        const notice = page.getByText(new RegExp(`^O registro por ${name} ainda está carregando`));
        const openWithoutSignal = async () => {
          held = [];
          await context.route(late, (route) => { held.push(route); });
          await open.click();
          await notice.waitFor();
          assert.ok(held.length > 0, 'o download ficou sem resposta');
        };
        const signalReturns = async () => {
          await Promise.all(held.map((route) => route.continue()));
          await context.unroute(late);
        };

        await openWithoutSignal();
        await signalReturns();
        await button(page, opened).waitFor();
        assert.equal(await notice.count(), 0);

        // Quem desistiu e salvou à mão não é interrompido quando o download chega.
        await page.evaluate(() => caches.delete('aferi-app'));
        await page.reload();
        await open.waitFor();
        await openWithoutSignal();
        await saveReading(page, 118, 76);
        await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 1, 'medição feita à mão');
        const arrived = page.waitForResponse(late);
        await signalReturns();
        await arrived;
        await page.waitForTimeout(500);
        assert.equal(await button(page, opened).count(), 0);
        await open.click();
        await button(page, opened).waitFor();
      }));
  }

  test('Outro site não consegue abrir o app dentro da própria página', () => withEmptyContext(async (context) => {
    // Um servidor de verdade: numa página simulada, o Chromium recusaria a moldura por outro motivo.
    const other = createServer((_request, response) => {
      response.writeHead(200, { 'Content-Type': 'text/html' });
      response.end('<iframe src="http://127.0.0.1:8097/" onload="document.title = \'pronto\'"></iframe>');
    });
    await new Promise(resolve => other.listen(8098, '127.0.0.1', resolve));
    try {
      const page = await context.newPage();
      const refused = [];
      page.on('requestfailed', request => refused.push(request.failure()?.errorText));
      await page.goto('http://127.0.0.1:8098/');
      await page.waitForFunction(() => document.title === 'pronto');
      assert.equal(await page.frames()[1].locator('#root').count(), 0, 'o app não abre na moldura');
      assert.deepEqual(refused, [BROWSER === 'webkit' ? 'Load request cancelled' : 'net::ERR_BLOCKED_BY_RESPONSE']);
    } finally {
      other.close();
    }
  }));

  // O Chromium não tem o defeito do Safari 26.4: nele, isto confere só que o app não usa o caminho afetado.
  test('A conversa com o banco não usa o fetch em pedaços, que o Safari segura', () =>
    withSignedInPage('canal', async ({ page, uid }) => {
      const channels = [];
      page.on('request', request => {
        if (/\/google\.firestore\.v1\.Firestore\/(Listen|Write)\/channel/.test(request.url())) channels.push(request.resourceType());
      });
      await saveReading(page, 118, 76);
      await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 1, 'medição no servidor');
      assert.ok(channels.length > 0, 'o teste precisa ver a conversa com o banco');
      assert.deepEqual([...new Set(channels)], ['xhr']);
    }));

  test('O título da aba diz qual tela está aberta, sem dados da medição', () =>
    withSignedInPage('titulos', async ({ page }) => {
      const hasTitle = title => page.waitForFunction(expected => document.title === expected, title);
      await hasTitle('Registrar – Aferi');
      await saveReading(page, 118, 76);
      await openTab(page, 'Ajustes');
      await hasTitle('Ajustes – Aferi');
      await openTab(page, 'Histórico');
      await hasTitle('Histórico – Aferi');
      await page.getByRole('button', { name: /^118 por 76/ }).click();
      await hasTitle('Editar medição – Aferi');
    }));

  test('O gesto de voltar do celular fecha o diálogo e deixa a pessoa na mesma tela', () =>
    withSignedInPage('voltar-dialogo', async ({ page }) => {
      // O gesto só existe no Android; aqui o próprio Chromium faz o mesmo pedido pela API que o recebe.
      await page.addInitScript(() => {
        window.watchers = [];
        window.CloseWatcher = class extends window.CloseWatcher {
          constructor() { super(); window.watchers.push(this); }
        };
      });
      await page.reload();
      await openTab(page, 'Ajustes');
      const dialog = page.getByRole('dialog');
      await button(page, 'Excluir minha conta').click();
      await visible(page, 'Excluir minha conta?');
      await page.evaluate(() => window.watchers.at(-1).requestClose());
      await dialog.waitFor({ state: 'detached' });
      assert.match(page.url(), /settings$/);

      // O Esc continua fechando.
      await button(page, 'Excluir minha conta').click();
      await visible(page, 'Excluir minha conta?');
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'detached' });
      assert.match(page.url(), /settings$/);
    }));

  test('Conta excluída em outro aparelho: o app aberto diz isso, sai e apaga a cópia do navegador', () =>
    withSignedInPage('excluida-fora', async ({ page, uid }) => {
      await saveReading(page, 118, 76);
      await waitUntil(async () => (await listDocuments(`users/${uid}/readings`)).length === 1, 'medição no servidor');
      // A mesma ordem do app: marcador, dados e, por último, a conta de acesso.
      await admin(`${FIRESTORE}/accountDeletions/${uid}`, { method: 'PATCH', body: '{"fields":{}}' });
      await visible(page, 'Exclusão pendente');
      const [{ name }] = await listDocuments(`users/${uid}/readings`);
      await admin(`${FIRESTORE}/users/${uid}/readings/${name.split('/').pop()}`, { method: 'DELETE' });
      await admin(`${FIRESTORE}/users/${uid}`, { method: 'DELETE' });
      await deleteAuthAccount(uid);

      await visible(page, 'Conta excluída');
      assert.equal(await browserKeeps(page, uid), false, 'nada da conta fica no navegador');
      await button(page, 'OK').click();
      await button(page, 'Entrar com Google').waitFor();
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
      assert.equal(await browserKeeps(page, uid), false, 'nada da conta fica no navegador');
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
