// Uso ao acaso do app Web real: salva, mede de novo, corrige, exclui, perde a rede, recarrega no meio, usa
// uma segunda aba, sai da conta (às vezes recarregando ao sair) e deixa outra pessoa usar o mesmo navegador. No fim, com rede, o servidor e o Histórico têm de mostrar exatamente o
// que a tela disse que guardou. Fora do CI; ver README.md. USO_RODADAS, USO_SEMENTE e USO_PARALELO
// ampliam a busca ou repetem uma falha.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import { button, collectPageErrors, findUid, listDocuments, openTab, startApp, stopApp, waitUntil, withSignedInPage } from './harness.mjs';

const RUNS = Number(process.env.USO_RODADAS ?? 8);
const FIRST_SEED = Number(process.env.USO_SEMENTE ?? 1);
const PARALLEL = Number(process.env.USO_PARALELO ?? 4);
const STEPS = 12;
const SETTLE_MS = 25_000;
const BACKEND = /^http:\/\/127\.0\.0\.1:(8080|9099)\//;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function randomizer(seed) {
  let state = seed;
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
  return { next, below: limit => Math.floor(next() * limit), pick: items => items[Math.floor(next() * items.length)] };
}

const labelOf = text => /^(\d+) por (\d+)/.exec(text)?.[0];
const rowsOf = page => page.getByRole('button', { name: /^\d+ por \d+.*medido às/ }).filter({ visible: true });
const visibleField = (page, name) => page.getByLabel(name, { exact: true }).filter({ visible: true });
const serverLabels = async uid => (await listDocuments(`users/${uid}/readings`))
  .map(({ fields }) => `${fields.systolic.integerValue} por ${fields.diastolic.integerValue}`).sort();

async function runScenario(seed) {
  const random = randomizer(seed);
  const log = [];
  const startedAt = Date.now();
  const note = text => log.push(`${String(Date.now() - startedAt).padStart(6)} ${text}`);
  /** Cada medição: as versões, em ordem, e se a tela confirmou cada uma. `label: null` é a exclusão. */
  const readings = [];
  let used = 0;
  // Pares únicos e sempre válidos: identificam cada versão na tela e no servidor.
  const nextPair = () => {
    used += 1;
    return { systolic: 110 + (used % 90), diastolic: 50 + Math.floor(used / 90) * 7 + (used % 7) };
  };

  try {
    await withSignedInPage(`uso-${seed}`, async ({ context, page: first, uid, account }) => {
      const pages = [first];
      /** Outra conta, no mesmo navegador: também não pode perder nada, nem mesmo o que mediu sem rede. */
      const visitor = { sub: `e2e-visita-${seed}`, email: `visita-${seed}@example.com`, name: 'Conta visita' };
      const visitorLabels = [];
      let hasVisited = false;
      const errors = [];
      let isOffline = false;
      /** Sem rede: conexões abertas caem e as novas aos emuladores falham, também depois de recarregar. */
      const setOffline = async value => {
        isOffline = value;
        if (value) await context.route(BACKEND, route => route.abort('internetdisconnected'));
        else await context.unroute(BACKEND);
        await context.setOffline(value);
      };
      const reload = async page => {
        // Só os arquivos do app voltam a ser alcançáveis, como numa aba que o navegador ainda tem guardada.
        await context.setOffline(false);
        await page.reload();
        await page.getByRole('tab', { name: 'Registrar' }).or(button(page, 'Entrar com Google')).first().waitFor();
      };
      const watch = page => page.on('dialog', dialog => dialog.dismiss());
      watch(first);

      const findVersions = label => readings.find(versions => versions.some(version => version.label === label));
      const closeDialogs = async page => {
        for (const name of ['Não, obrigado', 'Concluir', 'Cancelar']) {
          const target = page.getByRole('dialog').getByRole('button', { name, exact: true }).filter({ visible: true });
          if (await target.count() > 0) await target.first().click({ timeout: 3000 }).catch(() => undefined);
        }
      };
      const goTo = async (page, tab) => {
        await closeDialogs(page);
        await openTab(page, tab);
        if (tab === 'Histórico') await page.getByText(/^(Histórico|Suas medições)/).filter({ visible: true }).first().waitFor();
      };
      /** Interrompe logo depois do toque, às vezes antes de a tela responder. */
      const interrupt = async page => {
        const dice = random.next();
        if (dice > 0.3) return false;
        await sleep(random.below(60));
        if (dice < 0.14) {
          note('recarrega no meio');
          await reload(page);
          return true;
        }
        note(isOffline ? 'rede volta no meio' : 'rede cai no meio');
        await setOffline(!isOffline);
        return false;
      };

      const save = async page => {
        await goTo(page, 'Registrar');
        const pair = nextPair();
        const version = { label: `${pair.systolic} por ${pair.diastolic}`, isTold: false };
        const versions = [version];
        readings.push(versions);
        await visibleField(page, 'Sistólica').fill(String(pair.systolic));
        await visibleField(page, 'Diastólica').fill(String(pair.diastolic));
        note(`salva ${version.label}`);
        if (random.next() < 0.2) {
          note('com dois toques');
          await button(page, 'Salvar medição').evaluate(element => { element.click(); element.click(); });
        } else await button(page, 'Salvar medição').click();
        if (await interrupt(page)) {
          // Os números voltaram: a pessoa salva de novo, às vezes antes de o app conferir se já estavam salvos.
          await sleep(random.below(400));
          if (await visibleField(page, 'Sistólica').inputValue() !== String(pair.systolic)) return;
          note(`salva de novo ${version.label}`);
          // Sem o clique, o app conferiu antes e esvaziou os campos.
          const isTapped = await button(page, 'Salvar medição').click({ timeout: 1000 }).then(() => true, () => false);
          if (isTapped) await button(page, 'Não, obrigado').click({ timeout: 3000 }).catch(() => undefined);
          await waitUntil(async () => await visibleField(page, 'Sistólica').inputValue() === '', 'os campos vazios depois de salvar de novo');
          return;
        }
        await button(page, 'Medir novamente').waitFor();
        version.isTold = true;
        if (random.next() < 0.6) {
          await button(page, 'Não, obrigado').click();
          return;
        }
        await button(page, 'Medir novamente').click();
        const dialog = page.getByRole('dialog');
        const second = { systolic: pair.systolic + 2 * (1 + random.below(3)), diastolic: pair.diastolic };
        // A média pode repetir um par já usado; o desvio na diastólica a mantém única o bastante.
        const average = { label: `${(pair.systolic + second.systolic) / 2} por ${pair.diastolic}`, isTold: false };
        if (findVersions(average.label)) { await button(page, 'Não, obrigado').or(button(page, 'Cancelar')).first().click().catch(() => undefined); return; }
        await dialog.getByLabel('Sistólica', { exact: true }).fill(String(second.systolic));
        await dialog.getByLabel('Diastólica', { exact: true }).fill(String(second.diastolic));
        versions.push(average);
        note(`segunda medição de ${version.label}, média ${average.label}`);
        await button(page, 'Salvar segunda medição').click();
        if (await interrupt(page)) {
          // A janela volta com o que foi digitado, ou já com o resultado, se a média foi salva. Pode trocar a qualquer
          // instante: sem o clique, a página conferiu antes.
          const saveAgain = button(page, 'Salvar segunda medição');
          await saveAgain.or(button(page, 'Concluir')).first().waitFor({ timeout: 1500 }).catch(() => undefined);
          if (await saveAgain.count() === 0 && await button(page, 'Concluir').count() === 0) return;
          if (random.next() < 0.5) {
            if (await button(page, 'Cancelar').click({ timeout: 1000 }).then(() => true, () => false)) return;
          } else {
            note('salva de novo a segunda');
            await saveAgain.click({ timeout: 1000 }).catch(() => undefined);
          }
        }
        await button(page, 'Concluir').waitFor();
        average.isTold = true;
        await button(page, 'Concluir').click();
      };

      const pickRow = async page => {
        await goTo(page, 'Histórico');
        await sleep(150);
        const labels = await rowsOf(page).evaluateAll(rows => rows.map(row => row.getAttribute('aria-label')));
        return labels.length > 0 ? labelOf(random.pick(labels)) : undefined;
      };

      const edit = async page => {
        const label = await pickRow(page);
        if (!label) return;
        const versions = findVersions(label);
        assert.ok(versions, `a lista mostra ${label}, que ninguém salvou`);
        await page.getByRole('button', { name: new RegExp(`^${label}\\b`) }).filter({ visible: true }).first().click();
        const systolic = visibleField(page, 'Sistólica');
        await waitUntil(async () => (await systolic.inputValue().catch(() => '')) === label.split(' ')[0], 'a medição escolhida na edição');
        const pair = nextPair();
        const version = { label: `${pair.systolic} por ${pair.diastolic}`, isTold: false };
        await systolic.fill(String(pair.systolic));
        await visibleField(page, 'Diastólica').fill(String(pair.diastolic));
        versions.push(version);
        note(`corrige ${label} para ${version.label}`);
        await button(page, 'Salvar alterações').click();
        if (await interrupt(page)) return;
        await button(page, 'Salvar alterações').waitFor({ state: 'hidden' });
        version.isTold = true;
      };

      const remove = async page => {
        const label = await pickRow(page);
        if (!label) return;
        const versions = findVersions(label);
        assert.ok(versions, `a lista mostra ${label}, que ninguém salvou`);
        await page.getByRole('button', { name: new RegExp(`^Excluir medição de ${label}\\b`) }).filter({ visible: true }).first().click();
        const version = { label: null, isTold: false };
        versions.push(version);
        note(`exclui ${label}`);
        await button(page, 'Excluir').click();
        if (await interrupt(page)) return;
        await page.getByRole('button', { name: new RegExp(`^${label}\\b`) }).filter({ visible: true }).waitFor({ state: 'hidden' });
        version.isTold = true;
      };

      const signOut = async page => {
        await goTo(page, 'Ajustes');
        await page.getByRole('button', { name: 'Sair', exact: true }).filter({ visible: true }).click();
        const anyway = button(page, 'Sair mesmo assim');
        const isInterrupted = random.next() < 0.3;
        const reloadHere = async () => {
          await sleep(random.below(120));
          note('recarrega ao sair');
          await reload(page);
          // Se a saída não chegou a valer, a pessoa sai de novo.
          if (await button(page, 'Entrar com Google').count() === 0) await signOut(page);
        };
        // Às vezes a página recarrega antes de o aviso aparecer; às vezes, depois de confirmar.
        if (isInterrupted && random.next() < 0.5) return reloadHere();
        await anyway.or(button(page, 'Entrar com Google')).first().waitFor();
        if (await anyway.count() > 0) {
          note('sai mesmo assim');
          await anyway.click();
        }
        if (isInterrupted) return reloadHere();
        for (const open of pages) await button(open, 'Entrar com Google').waitFor();
        if (random.next() < 0.3) {
          note('recarrega na entrada');
          await reload(random.pick(pages));
        }
      };
      const signIn = async (page, who) => {
        if (isOffline) await setOffline(false);
        await page.evaluate(value => { globalThis.__aferiE2EAccount = value; }, who);
        for (const open of pages) await button(open, 'Entrar com Google').waitFor();
        const other = pages.find(open => open !== page);
        if (other && random.next() < 0.3) {
          note('a outra aba abre enquanto esta entra');
          await Promise.all([reload(other), sleep(random.below(1500)).then(() => button(page, 'Entrar com Google').click())]);
        } else await button(page, 'Entrar com Google').click();
        if (who === visitor && !hasVisited) {
          await page.getByRole('checkbox').click();
          await button(page, 'Continuar').click();
          hasVisited = true;
        }
        for (const open of pages) await button(open, 'Salvar medição').waitFor();
      };
      const visit = async page => {
        note('outra conta entra');
        await signIn(page, visitor);
        const pair = nextPair();
        const label = `${pair.systolic} por ${pair.diastolic}`;
        if (random.next() < 0.6) await setOffline(true);
        await visibleField(page, 'Sistólica').fill(String(pair.systolic));
        await visibleField(page, 'Diastólica').fill(String(pair.diastolic));
        note(`outra conta salva ${label}${isOffline ? ' sem rede' : ''}`);
        await button(page, 'Salvar medição').click();
        await button(page, 'Não, obrigado').click();
        visitorLabels.push(label);
        await signOut(page);
      };
      const signOutAndIn = async page => {
        note('sai');
        await signOut(page);
        const again = random.pick(pages);
        if (random.next() < 0.5) await visit(again);
        note('entra de novo');
        await signIn(again, account);
      };

      for (let step = 0; step < STEPS; step += 1) {
        const page = random.pick(pages);
        const dice = random.next();
        if (dice < 0.34) await save(page);
        else if (dice < 0.56) await edit(page);
        else if (dice < 0.65) await remove(page);
        else if (dice < 0.76) {
          note(isOffline ? 'rede volta' : 'rede cai');
          await setOffline(!isOffline);
        } else if (dice < 0.84) {
          note(isOffline ? 'recarrega sem rede' : 'recarrega');
          await reload(page);
        } else if (dice < 0.9 && pages.length === 1 && !isOffline) {
          note('abre uma segunda aba');
          const second = await context.newPage();
          collectPageErrors(second, errors);
          watch(second);
          await second.goto(new URL(page.url()).origin);
          await button(second, 'Salvar medição').waitFor();
          pages.push(second);
        } else await signOutAndIn(page);
        for (const open of pages) {
          const alert = open.getByText(/não foi aceita|Não foi possível|Sem permissão|Sem conexão com a internet/).filter({ visible: true });
          if (await alert.count() > 0) {
            const message = await alert.first().textContent();
            note(`ERRO na tela: ${message}`);
            errors.push(message);
          }
        }
      }

      note('rede volta e tudo sincroniza');
      await setOffline(false);
      const settled = async () => {
        for (const page of pages) {
          await goTo(page, 'Histórico');
          if (await page.getByText('Pendente', { exact: true }).filter({ visible: true }).count() > 0) return false;
        }
        const server = await serverLabels(uid);
        const shown = (await rowsOf(pages[0]).evaluateAll(rows => rows.map(row => row.getAttribute('aria-label')))).map(labelOf).sort();
        return JSON.stringify(server) === JSON.stringify(shown);
      };
      const areEqual = () => waitUntil(settled, 'o Histórico e o servidor ficarem iguais', SETTLE_MS);
      // O emulador pode mandar a quem reconecta uma lista sem a última gravação, e o selo de pendente fica;
      // recarregar tem de resolver (ver o mesmo caso em tests/random-use.rules.test.ts).
      await areEqual().catch(async () => {
        note('não terminou de sincronizar; recarrega');
        for (const page of pages) await reload(page);
        await areEqual();
      }).catch(async error => {
        note(`servidor: ${(await serverLabels(uid)).join(', ')}`);
        note(`tela: ${(await rowsOf(pages[0]).evaluateAll(rows => rows.map(row => row.getAttribute('aria-label')))).join(' | ')}`);
        throw error;
      });

      const server = await serverLabels(uid);
      note(`servidor: ${server.join(', ')}`);
      const problems = errors.map(message => `erro mostrado: ${message}`);
      const expected = new Set();
      for (const versions of readings) {
        const lastTold = versions.map(({ isTold }) => isTold).lastIndexOf(true);
        // Interrompida antes de a tela responder, uma mudança pode ou não ter valido.
        const allowed = versions.slice(Math.max(0, lastTold)).map(({ label }) => label);
        // Sem rede, recarregar logo depois de excluir pode deixar a linha na outra aba; corrigi-la lá não desfaz a exclusão.
        const wasDeleted = versions.some(({ label, isTold }) => label === null && isTold);
        if (lastTold === -1 || wasDeleted) allowed.push(null);
        const present = versions.map(({ label }) => label).filter(label => label !== null && server.includes(label));
        present.forEach(label => expected.add(label));
        if (present.length > 1) problems.push(`duplicada: ${present.join(' e ')}`);
        if (!allowed.includes(present[0] ?? null)) problems.push(`o servidor tem ${present[0] ?? 'nada'}, e deveria ter ${allowed.map(label => label ?? 'nada').join(' ou ')}`);
      }
      if (new Set(server).size !== server.length) problems.push('medição repetida no servidor');
      server.filter(label => !expected.has(label)).forEach(label => problems.push(`${label}: ninguém salvou`));
      if (visitorLabels.length > 0) {
        // Com tudo de novo em dia, a outra conta volta: é quando sobe o que ela mediu sem rede.
        note('outra conta volta');
        await signOut(pages[0]);
        await signIn(pages[0], visitor);
        const visitorUid = await findUid(visitor.email);
        const wanted = JSON.stringify([...visitorLabels].sort());
        await waitUntil(async () => JSON.stringify(await serverLabels(visitorUid)) === wanted, 'as medições da outra conta', SETTLE_MS)
          .catch(async () => problems.push(`outra conta: o servidor tem ${await serverLabels(visitorUid)}, e deveria ter ${wanted}`));
      }
      assert.deepEqual([...new Set(problems)], []);
    });
    return null;
  } catch (error) {
    return [`semente ${seed}: ${String(error.message).split('\n').slice(0, 14).join(' ').slice(0, 700)}`, ...log.map(line => `    ${line}`)].join('\n');
  }
}

before(startApp, { timeout: 300_000 });
after(stopApp);

test('Uso ao acaso não perde, duplica nem ressuscita medições', { timeout: 3_600_000 }, async () => {
  const seeds = Array.from({ length: RUNS }, (_, index) => FIRST_SEED + index);
  const failures = [];
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    for (let seed = seeds.shift(); seed !== undefined; seed = seeds.shift()) {
      const failure = await runScenario(seed);
      if (failure) {
        failures.push(failure);
        process.stdout.write(`${failure}\n`);
      }
    }
  }));
  assert.equal(failures.length, 0, `${failures.length} de ${RUNS} roteiros com problema`);
});
