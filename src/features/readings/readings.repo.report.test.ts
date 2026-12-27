import { getDocs, getDocsFromCache, orderBy, Timestamp, where } from 'firebase/firestore';

import { logError } from '@/lib/logger';

import { getAllReadings, getReadingsForReport, ReadingsQueryError, SERVER_READ_WAIT_MS, SLOW_READ_WAIT_MS } from './readings.repo';

jest.mock('@/services/firebase', () => ({ firestore: {} }));
// Sem a cópia do aparelho, como na Web; ela tem testes próprios em tests/offline-resume.rules.test.ts.
jest.mock('./history-copy-storage', () => ({ historyCopyStorage: null }));
jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));
jest.mock('firebase/firestore', () => ({
  addDoc: jest.fn(),
  updateDoc: jest.fn(),
  deleteDoc: jest.fn(),
  getDocs: jest.fn(),
  getDocsFromCache: jest.fn(),
  limit: (count: number) => ({ limit: count }),
  query: jest.fn((base: string | { path: string; constraints: unknown[] }, ...constraints: unknown[]) => (
    typeof base === 'string' ? { path: base, constraints } : { path: base.path, constraints: [...base.constraints, ...constraints] }
  )),
  orderBy: jest.fn((field: string, direction: string) => ({ orderBy: [field, direction] })),
  where: jest.fn((field: string, op: string, value: unknown) => ({ where: [field, op, value] })),
  serverTimestamp: () => 'SERVER-TIME',
  Timestamp: jest.requireActual<typeof import('firebase/firestore')>('firebase/firestore').Timestamp,
  collection: (_db: unknown, path: string) => path,
  doc: (_db: unknown, path: string) => path,
}));

const mockGetDocs = jest.mocked(getDocs);

const GOOD = {
  systolic: 120,
  diastolic: 80,
  pulse: null,
  note: null,
  source: 'manual',
  sessionReadings: null,
  measuredAt: new Date('2026-11-20T12:00:00.000Z'),
  createdAt: new Date('2026-11-20T12:00:00.000Z'),
};

function docSnap(id: string, data: unknown, hasPendingWrites = false) {
  return { id, data: () => data, metadata: { hasPendingWrites, fromCache: false } };
}

function resolveDocs(docs: ReturnType<typeof docSnap>[], fromCache = false): void {
  const snapshot = { docs, metadata: { fromCache, hasPendingWrites: false } } as unknown as Awaited<ReturnType<typeof getDocs>>;
  // Tudo no primeiro trecho; os seguintes, se pedidos, vêm vazios.
  const next = { ...snapshot, docs: [] } as unknown as typeof snapshot;
  mockGetDocs.mockReset().mockResolvedValue(next).mockResolvedValueOnce(snapshot);
  jest.mocked(getDocsFromCache).mockReset().mockResolvedValue(next).mockResolvedValueOnce(snapshot);
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('getReadingsForReport', () => {
  const range = { startInclusive: new Date('2026-11-20T03:00:00.000Z'), endExclusive: new Date('2026-11-27T03:00:00.000Z') };

  it('consulta o caminho do dono por measuredAt, início inclusivo e fim exclusivo', async () => {
    resolveDocs([]);

    await getReadingsForReport('alice', range);

    expect(where).toHaveBeenCalledWith('measuredAt', '>=', range.startInclusive);
    expect(where).toHaveBeenCalledWith('measuredAt', '<', range.endExclusive);
    expect(where).not.toHaveBeenCalledWith('createdAt', expect.anything(), expect.anything());
    expect(mockGetDocs.mock.calls[0][0]).toMatchObject({ path: 'users/alice/readings' });
  });

  it('em "Tudo" não aplica limite inferior', async () => {
    resolveDocs([]);

    await getReadingsForReport('alice', { startInclusive: null, endExclusive: range.endExclusive });

    // Só acaba ao perguntar por qualquer medição mais antiga e não haver nenhuma.
    expect(mockGetDocs.mock.lastCall?.[0]).toMatchObject({
      constraints: [{ where: ['measuredAt', '<', expect.any(Date)] }, { orderBy: ['measuredAt', 'desc'] }, { limit: 1 }],
    });
  });

  it('devolve da mais antiga à mais nova, com id e pendência por registro, fromCache do conjunto e conta os inválidos omitidos', async () => {
    resolveDocs(
      [
        docSnap('good-1', GOOD),
        docSnap('bad-1', { ...GOOD, systolic: 'SENTINELA-SINTETICA' }),
        docSnap('good-2', { ...GOOD, systolic: 130 }, true),
        docSnap('bad-2', { ...GOOD, diastolic: 500 }),
      ],
      true,
    );

    const snapshot = await getReadingsForReport('alice', range);

    expect(snapshot.fromCache).toBe(true);
    expect(snapshot.omittedCount).toBe(2);
    expect(snapshot.readings.map((reading) => [reading.id, reading.systolic, reading.hasPendingWrites])).toEqual([
      ['good-2', 130, true],
      ['good-1', 120, false],
    ]);
    // O log do documento omitido só leva uid e id — nunca o conteúdo.
    expect(logError).toHaveBeenCalledWith('readings.parse', new Error('reading-parse-failed'), { uid: 'alice', docId: 'bad-1' });
    expect(JSON.stringify(jest.mocked(logError).mock.calls)).not.toMatch(/SENTINELA/);
  });

  it.each([
    ['permission-denied', 'permission'],
    ['unavailable', 'network'],
    ['internal', 'generic'],
  ] as const)('erro %s vira ReadingsQueryError(%s) sem repassar a mensagem do SDK', async (code, reason) => {
    mockGetDocs.mockRejectedValue(Object.assign(new Error('SENTINELA-SDK'), { code }));

    const failure = getReadingsForReport('alice', range);

    await expect(failure).rejects.toBeInstanceOf(ReadingsQueryError);
    await expect(failure).rejects.toMatchObject({ reason });
    expect(JSON.stringify(jest.mocked(logError).mock.calls)).not.toMatch(/SENTINELA/);
  });
});

describe('getAllReadings (CSV)', () => {
  it('devolve do mais novo ao mais antigo, com a contagem dos omitidos e a origem da lista', async () => {
    resolveDocs([docSnap('good-1', GOOD), docSnap('bad-1', { ...GOOD, systolic: 'x' })], true);

    const snapshot = await getAllReadings('alice');

    expect(snapshot).toMatchObject({ readings: [{ id: 'good-1' }], fromCache: true, omittedCount: 1 });
    expect(orderBy).toHaveBeenCalledWith('measuredAt', 'desc');
  });
});

it('a medição salva sem rede, ainda sem hora do servidor, entra no CSV e no PDF', async () => {
  const pending = {
    ...docSnap('pending-1', GOOD, true),
    // Como o SDK: sem a estimativa, serverTimestamp() ainda não confirmado é null.
    data: (options?: { serverTimestamps?: string }) => ({ ...GOOD, createdAt: options?.serverTimestamps === 'estimate' ? new Date() : null }),
  };
  resolveDocs([pending], true);

  expect(await getAllReadings('alice')).toMatchObject({ readings: [{ id: 'pending-1', hasPendingWrites: true }], omittedCount: 0 });
  resolveDocs([pending], true);
  expect(await getReadingsForReport('alice', { startInclusive: null, endExclusive: new Date() })).toMatchObject({
    readings: [{ id: 'pending-1', hasPendingWrites: true }], omittedCount: 0,
  });
});

type Page = Awaited<ReturnType<typeof getDocs>>;

describe('servidor que não responde', () => {
  const cached = { docs: [docSnap('local-1', GOOD)], metadata: { fromCache: true, hasPendingWrites: false } } as unknown as Awaited<
    ReturnType<typeof getDocs>
  >;

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it.each([
    ['o CSV', () => getAllReadings('alice')],
    ['o PDF', () => getReadingsForReport('alice', { startInclusive: null, endExclusive: new Date() })],
  ])('depois do prazo, %s usa a cópia do aparelho e diz a origem', async (_name, read) => {
    mockGetDocs.mockReturnValue(new Promise(() => undefined));
    jest.mocked(getDocsFromCache).mockResolvedValue({ ...cached, docs: [] } as unknown as Page).mockResolvedValueOnce(cached);

    const reading = read();
    await jest.advanceTimersByTimeAsync(SERVER_READ_WAIT_MS - 1);
    expect(getDocsFromCache).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(100);

    expect(await reading).toMatchObject({ readings: [{ id: 'local-1' }], fromCache: true });
  });

  const NOW = new Date('2026-12-27T12:00:00.000Z').getTime();
  type Constraint = { where?: [string, string, Date]; limit?: number };

  /** Uma medição a cada 8 horas, com uma pausa de seis meses depois da de número `gapAt`. */
  function history(count: number, gapAt = Infinity) {
    return Array.from({ length: count }, (_, index) => ({
      ...docSnap(`r${index}`, { ...GOOD, measuredAt: new Date(NOW - (index + 1) * 8 * 3_600_000 - (index > gapAt ? 180 * 86_400_000 : 0)) }),
    }));
  }

  /** O que o Firestore responderia a esta consulta. */
  function answer(source: unknown, docs: ReturnType<typeof history>, fromCache = false): Page {
    const { constraints } = source as { constraints: Constraint[] };
    const at = (document: (typeof docs)[number]) => (document.data() as typeof GOOD).measuredAt;
    const matching = docs.filter((document) => constraints.every(({ where: filter }) => (
      filter === undefined || (filter[1] === '>=' ? at(document) >= filter[2] : at(document) < filter[2])
    )));
    const max = constraints.find((constraint) => constraint.limit !== undefined)?.limit;
    const found = matching.slice(0, max).map((document) => ({ ...document, get: () => Timestamp.fromDate(at(document)) }));
    return { docs: found, metadata: { fromCache, hasPendingWrites: false } } as unknown as Page;
  }

  /** `delay`: quanto o servidor demora em cada resposta; `count`: depois de quantas ele passa a `then`. */
  function serve(docs: ReturnType<typeof history>, delay: number, count = Infinity, then?: () => Promise<Page>): void {
    let served = 0;
    mockGetDocs.mockImplementation((source) => {
      served += 1;
      if (served > count && then !== undefined) return then();
      return new Promise((resolve) => setTimeout(() => resolve(answer(source, docs)), delay));
    });
  }

  it.each([
    ['sem pausas', history(1000)],
    ['com uma pausa de meses', history(400, 150)],
    ['só com medições antigas', history(3, -1)],
    ['vazio', history(0)],
  ])('o histórico %s chega inteiro, em ordem e sem pedir trechos grandes', async (_name, docs) => {
    jest.setSystemTime(NOW);
    serve(docs, 10);

    const all = getAllReadings('alice');
    await jest.advanceTimersByTimeAsync(2000);
    expect((await all).readings.map(({ id }) => id)).toEqual(docs.map(({ id }) => id));
    expect((await all).fromCache).toBe(false);
    for (const { value } of mockGetDocs.mock.results) expect(((await value) as Page).docs.length).toBeLessThanOrEqual(400);

    const report = getReadingsForReport('alice', { startInclusive: null, endExclusive: new Date(NOW) });
    await jest.advanceTimersByTimeAsync(2000);
    expect((await report).readings.map(({ id }) => id)).toEqual(docs.map(({ id }) => id).reverse());
    expect(getDocsFromCache).not.toHaveBeenCalled();
  });

  it('com início e fim, nada fora do período é pedido', async () => {
    jest.setSystemTime(NOW);
    const docs = history(1000);
    serve(docs, 10);
    const range = { start: new Date(NOW - 200 * 86_400_000), end: new Date(NOW - 20 * 86_400_000) };

    const reading = getAllReadings('alice', range);
    await jest.advanceTimersByTimeAsync(2000);

    const inside = docs.filter((document) => {
      const { measuredAt } = document.data() as typeof GOOD;
      return measuredAt >= range.start && measuredAt <= range.end;
    });
    expect((await reading).readings.map(({ id }) => id)).toEqual(inside.map(({ id }) => id));
    const starts = jest.mocked(where).mock.calls.filter(([, op]) => op === '>=').map(([, , value]) => value as Date);
    expect(Math.min(...starts.map(Number))).toBe(range.start.getTime());
  });

  it('a medição que mudou de data entre dois trechos aparece uma vez só, na data nova', async () => {
    jest.setSystemTime(NOW);
    const docs = history(200);
    let served = 0;
    mockGetDocs.mockImplementation(async (source) => {
      served += 1;
      if (served === 2) docs.push({ ...docs.shift()!, data: () => ({ ...GOOD, measuredAt: new Date(NOW - 80 * 86_400_000) }) });
      return answer(source, docs);
    });

    const reading = getAllReadings('alice');
    await jest.advanceTimersByTimeAsync(2000);

    const { readings } = await reading;
    expect(readings).toHaveLength(200);
    expect(readings.at(-1)?.id).toBe('r0');
  });

  it.each([
    ['se cala', 1, () => new Promise<Page>(() => undefined)],
    ['cai', 1, async () => cached],
    ['nunca termina', Infinity, undefined],
  ])('se o servidor %s no meio, vale só o que há no aparelho, sem misturar os dois', async (_name, count, then) => {
    jest.setSystemTime(NOW);
    serve(history(3000), 5000, count, then);
    const local = history(3);
    jest.mocked(getDocsFromCache).mockImplementation(async (source) => answer(source, local, true));

    const reading = getAllReadings('alice');
    await jest.advanceTimersByTimeAsync(SLOW_READ_WAIT_MS + 1000);

    const snapshot = await reading;
    expect(snapshot.fromCache).toBe(true);
    expect(snapshot.readings.map(({ id }) => id)).toEqual(['r0', 'r1', 'r2']);
  });

  it('com resposta a tempo, a cópia do aparelho nem é lida', async () => {
    resolveDocs([docSnap('good-1', GOOD)]);

    const reading = getAllReadings('alice');
    await jest.advanceTimersByTimeAsync(100);
    expect(await reading).toMatchObject({ readings: [{ id: 'good-1' }], fromCache: false });
    await jest.advanceTimersByTimeAsync(SERVER_READ_WAIT_MS * 2);

    expect(getDocsFromCache).not.toHaveBeenCalled();
  });
});
