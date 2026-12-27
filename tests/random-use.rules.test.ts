import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteApp, initializeApp } from 'firebase/app';
import {
  collection, connectFirestoreEmulator, disableNetwork, enableNetwork, getDocs, initializeFirestore, setLogLevel, terminate, type Firestore,
} from 'firebase/firestore';

import type { ReadingInput } from '@/types/models';

import { startFlakyNetwork, type FlakyNetwork } from './support/flaky-network';

/**
 * Uso ao acaso do app no Android: salva, corrige, exclui, perde a rede (inclusive depois de o servidor
 * gravar e antes de responder) e fecha o app no meio. No fim, com rede, o servidor tem de guardar
 * exatamente o que o app disse que guardou. Repositório, fila local, SDK e rules são os reais.
 *
 * USO_RODADAS e USO_SEMENTE ampliam a busca ou repetem uma falha.
 */
const RUNS = Number(process.env.USO_RODADAS ?? 12);
const FIRST_SEED = Number(process.env.USO_SEMENTE ?? 1);
const PARALLEL = Number(process.env.USO_PARALELO ?? 6);
const STEPS = 14;
const SETTLE_MS = 25_000;

jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));

type Repository = typeof import('@/features/readings/readings.repo');
type Tag = string;
interface Version { tag: Tag | null; state: 'unknown' | 'told' | 'failed' }

const sleep = (ms: number) => new Promise<void>((resolve) => { setTimeout(resolve, ms); });

function randomizer(seed: number) {
  let state = seed;
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
  return { next, below: (limit: number) => Math.floor(next() * limit), pick: <T>(items: readonly T[]) => items[Math.floor(next() * items.length)] };
}

/** Um processo do app. Encerrado, nada do que ele começou chega ao disco. */
class Phone {
  readonly repo: Repository;
  readonly firestore: Firestore;
  /** O que ainda não terminou, pelo nome. */
  readonly pending = new Map<Promise<unknown>, string>();
  visible: { id: string; tag: Tag | null; hasPendingWrites: boolean }[] = [];
  isServerConfirmed = false;
  isComplete = false;
  isAlive = true;
  /** Já ficou sem rede: a próxima tentativa do SDK pode demorar até um minuto. */
  hadTrouble = false;
  private readonly app = initializeApp({ projectId: 'demo-aferi-uso', apiKey: 'fixture' }, randomUUID());
  readonly history: ReturnType<Repository['subscribeReadings']>;

  constructor(readonly uid: string, network: FlakyNetwork, disk: Map<string, string>, copies: Map<string, string>, delay: () => number) {
    this.firestore = initializeFirestore(this.app, {});
    connectFirestoreEmulator(this.firestore, '127.0.0.1', network.port, {
      mockUserToken: { sub: uid, user_id: uid, firebase: { sign_in_provider: 'google.com', identities: {} } },
    });
    const onDisk = async <T>(operation: () => T): Promise<T> => {
      await sleep(delay());
      if (!this.isAlive) return new Promise<T>(() => undefined);
      return operation();
    };
    let repository!: Repository;
    jest.isolateModules(() => {
      const sdk = jest.requireActual<typeof import('firebase/firestore')>('firebase/firestore');
      jest.doMock('firebase/firestore', () => sharedSdk ?? sdk);
      jest.doMock('@/services/firebase', () => ({ firestore: this.firestore }));
      jest.doMock('@/features/readings/history-copy-storage', () => ({
        historyCopyStorage: {
          read: () => onDisk(() => copies.get(uid) ?? null),
          write: (_uid: string, content: string) => onDisk(() => { copies.set(uid, content); }),
          remove: () => onDisk(() => { copies.delete(uid); }),
          owners: () => onDisk(() => [...copies.keys()]),
        },
      }));
      jest.doMock('@/features/readings/reading-outbox-storage', () => ({
        readingOutboxStorage: {
          getItem: (key: string) => onDisk(() => disk.get(key) ?? null),
          setItem: (key: string, value: string) => onDisk(() => { disk.set(key, value); }),
          removeItem: (key: string) => onDisk(() => { disk.delete(key); }),
          getAllKeys: () => onDisk(() => [...disk.keys()]),
        },
      }));
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      repository = require('@/features/readings/readings.repo') as Repository;
    });
    this.repo = repository;
    this.history = this.repo.subscribeReadings(uid, (readings, isServerConfirmed, older) => {
      this.visible = readings.map(({ id, note, hasPendingWrites }) => ({ id, tag: note, hasPendingWrites }));
      this.isServerConfirmed = isServerConfirmed;
      this.isComplete = older === 'none';
    }, () => undefined);
  }

  track(name: string, promise: Promise<unknown>): void {
    const settled = promise.catch(() => undefined).finally(() => this.pending.delete(settled));
    this.pending.set(settled, name);
  }

  async close(): Promise<void> {
    this.isAlive = false;
    this.history.close();
    await terminate(this.firestore);
    await deleteApp(this.app);
  }
}

// Todos os processos simulados usam o mesmo SDK que criou as instâncias do Firestore.
let sharedSdk: typeof import('firebase/firestore') | undefined;
let testEnv: RulesTestEnvironment;
/** Roteiros que só terminaram de sincronizar depois de reabrir o app. */
const needsReopening: number[] = [];

async function readServer(uid: string): Promise<Map<string, Tag | null>> {
  const found = new Map<string, Tag | null>();
  await testEnv.withSecurityRulesDisabled(async (admin) => {
    const snapshot = await getDocs(collection(admin.firestore() as unknown as Firestore, `users/${uid}/readings`));
    snapshot.docs.forEach((document) => found.set(document.id, String(document.data().note)));
  });
  return found;
}

/** Devolve os problemas encontrados, com o roteiro que levou a eles. */
async function runScenario(seed: number): Promise<string[]> {
  const random = randomizer(seed);
  const uid = `uso-${seed}-${randomUUID().slice(0, 8)}`;
  const disk = new Map<string, string>();
  const copies = new Map<string, string>();
  const network = await startFlakyNetwork('127.0.0.1', 8080);
  const history = new Map<string, Version[]>();
  const orphans: Version[] = [];
  const problems: string[] = [];
  const log: string[] = [];
  const startedAt = Date.now();
  const note = (text: string) => log.push(`${String(Date.now() - startedAt).padStart(5)} ${text}`);
  let lastTag = 0;
  let isDown = false;
  let phone!: Phone;

  function complain(who: Phone, what: string, error: unknown): void {
    if (!who.isAlive) return;
    note(`ERRO ${what}: ${error instanceof Error ? error.message : 'desconhecido'}`);
    problems.push(`erro mostrado em ${what}`);
  }

  async function open(): Promise<void> {
    phone = new Phone(uid, network, disk, copies, () => random.below(4));
    const current = phone;
    current.hadTrouble = isDown;
    note('abre o app');
    const resuming = current.repo.resumeInterruptedWrites(uid, () => current.isAlive, (write) => {
      if (write.status === 'pending') current.track(`retomada ${write.readingId.slice(0, 4)}`, write.sync.catch((error: unknown) => complain(current, `retomada ${write.readingId.slice(0, 4)}`, error)));
    });
    current.track('leitura da fila', resuming);
    if (random.next() < 0.7) await Promise.race([resuming, sleep(100)]);
  }

  function input(tag: Tag): ReadingInput {
    return { systolic: 120 + random.below(40), diastolic: 60 + random.below(30), pulse: 70, note: tag,
      // De hoje a quatro meses atrás: corrigir também muda a medição de uma parte do histórico para outra.
      measuredAt: new Date(startedAt - random.below(120) * 86_400_000), source: 'manual', sessionReadings: null };
  }

  async function add(): Promise<void> {
    const who = phone;
    const version: Version = { tag: `v${++lastTag}`, state: 'unknown' };
    orphans.push(version);
    note(`salva ${version.tag}`);
    const saving = who.repo.addReading(uid, input(version.tag!)).then((write) => {
      if (!who.isAlive) return;
      version.state = 'told';
      history.set(write.readingId, [version, ...(history.get(write.readingId) ?? [])]);
      note(`${version.tag} = ${write.readingId.slice(0, 4)} ${write.status}`);
      if (write.status === 'pending') who.track(`envio de ${version.tag}`, write.sync.catch((error: unknown) => complain(who, `envio de ${version.tag}`, error)));
    }, (error: unknown) => { version.state = 'failed'; complain(who, `salvar ${version.tag}`, error); });
    who.track(`gravação de ${version.tag}`, saving);
    await Promise.race([saving, sleep(300)]);
  }

  /** Uma linha da lista. A excluída some na hora, mesmo que o simulador, sob carga, ainda não tenha visto. */
  function pickRow(who: Phone): Phone['visible'][number] | undefined {
    const rows = who.visible.filter(({ id }) => !history.get(id)?.some(({ tag, state }) => tag === null && state === 'told'));
    return rows.length > 0 ? random.pick(rows) : undefined;
  }

  async function update(): Promise<void> {
    const who = phone;
    const target = pickRow(who);
    if (!target) return;
    const version: Version = { tag: `v${++lastTag}`, state: 'unknown' };
    history.set(target.id, [...(history.get(target.id) ?? []), version]);
    note(`corrige ${target.id.slice(0, 4)} (${target.tag}) para ${version.tag}`);
    const saving = who.repo.updateReading(uid, target.id, input(version.tag!), (write) => {
      if (!who.isAlive) return;
      version.state = 'told';
      note(`${version.tag} ${write.status}`);
      if (write.status === 'pending') who.track(`envio de ${version.tag}`, write.sync.catch((error: unknown) => complain(who, `envio de ${version.tag}`, error)));
    }).catch((error: unknown) => { version.state = 'failed'; complain(who, `corrigir ${version.tag}`, error); });
    who.track(`gravação de ${version.tag}`, saving);
    await Promise.race([saving, sleep(300)]);
  }

  async function remove(): Promise<void> {
    const who = phone;
    const target = pickRow(who);
    if (!target) return;
    const version: Version = { tag: null, state: 'unknown' };
    history.set(target.id, [...(history.get(target.id) ?? []), version]);
    note(`exclui ${target.id.slice(0, 4)} (${target.tag})`);
    let isAnswered = false;
    who.track(`exclusão de ${target.id.slice(0, 4)}`, who.repo.deleteReading(uid, target.id)
      .catch((error: unknown) => { version.state = 'failed'; complain(who, 'excluir', error); })
      .finally(() => { isAnswered = true; }));
    // A linha some na hora, e a cópia chega ao disco em milissegundos: antes disso, fechar o app a perderia.
    const isCopied = () => [...disk].some(([key, value]) => key.endsWith(target.id) && value.includes('"delete"'));
    while (!isAnswered && !isCopied()) await sleep(1);
    if (version.state === 'unknown') version.state = 'told';
  }

  async function reconnect(): Promise<void> {
    network.setMode('up');
    isDown = false;
    if (!phone.hadTrouble) return;
    phone.hadTrouble = false;
    // Aqui a nova tentativa é imediata.
    await disableNetwork(phone.firestore);
    await enableNetwork(phone.firestore);
  }

  async function settle(moment: string): Promise<void> {
    await reconnect();
    const deadline = Date.now() + SETTLE_MS;
    while (phone.pending.size > 0 || disk.size > 0 || !phone.isServerConfirmed || !phone.isComplete || phone.visible.some(({ hasPendingWrites }) => hasPendingWrites)) {
      if (Date.now() > deadline) {
        note(`em andamento: ${[...phone.pending.values()].join(', ')}; servidor confirmou a lista: ${phone.isServerConfirmed}; inteira: ${phone.isComplete}`);
        note(`no aparelho: ${[...disk].map(([key, value]) => `${key.split('/').at(-1)!.slice(0, 4)} ${value}`).join(' | ')}`);
        // O emulador às vezes envia fora de ordem as respostas de escutas simultâneas, e a lista não se completa.
        // Só com o SDK, sem o app: nenhuma de 667 com uma escuta, 5% com três, 11% com seis. Reabrir tem de resolver.
        if (moment === 'fim') needsReopening.push(seed);
        else problems.push(`não terminou de sincronizar (${moment})`);
        return;
      }
      // Desce a lista até o fim, para conferir tudo.
      phone.history.loadOlder();
      await sleep(20);
    }
  }

  try {
    await open();
    for (let step = 0; step < STEPS; step++) {
      const dice = random.next();
      if (dice < 0.32) await add();
      else if (dice < 0.58) await update();
      else if (dice < 0.66) await remove();
      else if (dice < 0.86) {
        const mode = random.pick(['up', 'up', 'mute', 'down'] as const);
        note(`rede: ${mode}`);
        if (mode === 'up') await reconnect();
        else {
          network.setMode(mode);
          isDown = true;
          phone.hadTrouble = true;
        }
      } else {
        note('fecha o app');
        await phone.close();
        await open();
      }
      if (random.next() < 0.3) phone.history.loadOlder();
      if (random.next() < 0.5) await sleep(random.below(120));
    }
    note('rede volta e tudo sincroniza');
    await settle('fim');
    // Tempo de a cópia do Histórico chegar ao disco: metade reabre com ela em dia, metade com a de antes.
    if (random.next() < 0.5) await sleep(1200);
    note('reabre');
    await phone.close();
    await open();
    await settle('reabertura');

    const server = await readServer(uid);
    note(`servidor: ${[...server].map(([id, tag]) => `${id.slice(0, 4)}=${tag}`).join(' ')}`);
    for (const [id, versions] of history) {
      const lastTold = versions.map(({ state }) => state).lastIndexOf('told');
      const allowed = versions.slice(Math.max(0, lastTold)).filter(({ state }) => state !== 'failed').map(({ tag }) => tag);
      // Só o que ficou sem resposta antes de fechar pode ter dois desfechos.
      const hadUnknownDelete = versions.some(({ tag, state }) => tag === null && state === 'unknown');
      if (lastTold === -1 || hadUnknownDelete) allowed.push(null);
      const actual = server.get(id) ?? null;
      if (!allowed.includes(actual)) problems.push(`${id.slice(0, 4)}: o servidor tem ${actual}, e deveria ter ${allowed.join(' ou ')}`);
    }
    for (const [id, tag] of server) {
      if (!history.has(id) && !orphans.some((version) => version.tag === tag)) problems.push(`${id.slice(0, 4)}: medição que ninguém salvou`);
    }
    const tags = [...server.values()];
    if (new Set(tags).size !== tags.length) problems.push('medição duplicada');
    const shown = new Map(phone.visible.map(({ id, tag }) => [id, tag]));
    if (JSON.stringify([...shown].sort()) !== JSON.stringify([...server].sort())) problems.push('a lista não mostra o que está no servidor');
  } finally {
    if (phone.isAlive) await phone.close();
    await network.close();
  }
  return problems.length > 0 ? [`semente ${seed}: ${[...new Set(problems)].join('; ')}`, ...log.map((line) => `    ${line}`)] : [];
}

beforeAll(async () => {
  sharedSdk = jest.requireActual('firebase/firestore');
  // Quedas de rede são o assunto do teste, não um aviso.
  setLogLevel('silent');
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-aferi-uso',
    firestore: { rules: readFileSync(path.resolve(__dirname, '../firestore.rules'), 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
afterAll(async () => { await testEnv?.cleanup(); });

it('uso ao acaso não perde, duplica nem ressuscita medições', async () => {
  const seeds = Array.from({ length: RUNS }, (_, index) => FIRST_SEED + index);
  const failures: string[] = [];
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    for (let seed = seeds.shift(); seed !== undefined; seed = seeds.shift()) failures.push(...await runScenario(seed));
  }));
  expect(failures.join('\n')).toBe('');
  // Folga para o emulador; um defeito do app na sincronização atingiria a maioria dos roteiros.
  if (needsReopening.length > RUNS / 4) throw new Error(`Só sincronizaram ao reabrir: ${needsReopening.join(', ')}`);
}, 120_000 + RUNS * 5_000);
