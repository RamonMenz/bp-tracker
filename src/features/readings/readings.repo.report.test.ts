import { getDocs, getDocsFromCache, orderBy, where } from 'firebase/firestore';

import { logError } from '@/lib/logger';

import { getAllReadings, getReadingsForReport, ReadingsQueryError, READ_PAGE, SERVER_READ_WAIT_MS, SLOW_READ_WAIT_MS } from './readings.repo';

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
  startAfter: (document: { id: string }) => ({ startAfter: document.id }),
  query: jest.fn((base: string | { path: string; constraints: unknown[] }, ...constraints: unknown[]) => (
    typeof base === 'string' ? { path: base, constraints } : { path: base.path, constraints: [...base.constraints, ...constraints] }
  )),
  orderBy: jest.fn((field: string, direction: string) => ({ orderBy: [field, direction] })),
  where: jest.fn((field: string, op: string, value: unknown) => ({ where: [field, op, value] })),
  serverTimestamp: () => 'SERVER-TIME',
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
  mockGetDocs.mockResolvedValue(snapshot);
  jest.mocked(getDocsFromCache).mockResolvedValue(snapshot);
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('getReadingsForReport', () => {
  const range = { startInclusive: new Date('2026-11-20T03:00:00.000Z'), endExclusive: new Date('2026-11-27T03:00:00.000Z') };

  it('consulta o caminho do dono por measuredAt, início inclusivo e fim exclusivo, em ordem crescente', async () => {
    resolveDocs([]);

    await getReadingsForReport('alice', range);

    expect(orderBy).toHaveBeenCalledWith('measuredAt', 'asc');
    expect(where).toHaveBeenCalledWith('measuredAt', '>=', range.startInclusive);
    expect(where).toHaveBeenCalledWith('measuredAt', '<', range.endExclusive);
    expect(where).not.toHaveBeenCalledWith('createdAt', expect.anything(), expect.anything());
    expect(mockGetDocs.mock.calls[0][0]).toMatchObject({ path: 'users/alice/readings' });
  });

  it('em "Tudo" não aplica limite inferior', async () => {
    resolveDocs([]);

    await getReadingsForReport('alice', { startInclusive: null, endExclusive: range.endExclusive });

    expect(where).toHaveBeenCalledTimes(1);
    expect(where).toHaveBeenCalledWith('measuredAt', '<', range.endExclusive);
  });

  it('devolve id e pendência por registro, fromCache do conjunto e conta os inválidos omitidos', async () => {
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
      ['good-1', 120, false],
      ['good-2', 130, true],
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
  expect(await getReadingsForReport('alice', { startInclusive: null, endExclusive: new Date() })).toMatchObject({
    readings: [{ id: 'pending-1', hasPendingWrites: true }], omittedCount: 0,
  });
});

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
    jest.mocked(getDocsFromCache).mockResolvedValue(cached);

    const reading = read();
    await jest.advanceTimersByTimeAsync(SERVER_READ_WAIT_MS - 1);
    expect(getDocsFromCache).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(1);

    expect(await reading).toMatchObject({ readings: [{ id: 'local-1' }], fromCache: true });
  });

  /** `count` páginas cheias, uma a cada `delay`, e depois `end`. */
  function serverPages(count: number, delay: number, end: () => Promise<typeof cached>): void {
    let served = 0;
    mockGetDocs.mockImplementation(() => {
      const start = served * READ_PAGE;
      if (served === count) return end();
      served += 1;
      const page = { ...cached, docs: Array.from({ length: READ_PAGE }, (_, index) => docSnap(`r${start + index}`, GOOD)), metadata: { fromCache: false } };
      return new Promise((resolve) => setTimeout(() => resolve(page as unknown as typeof cached), delay));
    });
  }
  const lastPage = { docs: [docSnap('r0', GOOD), docSnap('ultima', GOOD)], metadata: { fromCache: false } } as unknown as typeof cached;

  it('histórico longo vem em páginas, sem repetir a medição que mudou de lugar entre elas', async () => {
    serverPages(2, SERVER_READ_WAIT_MS - 1, async () => lastPage);

    const reading = getAllReadings('alice');
    await jest.advanceTimersByTimeAsync(SERVER_READ_WAIT_MS * 2);

    const snapshot = await reading;
    expect(snapshot).toMatchObject({ fromCache: false, omittedCount: 0 });
    expect(snapshot.readings).toHaveLength(2 * READ_PAGE + 1);
    expect(new Set(snapshot.readings.map(({ id }) => id)).size).toBe(2 * READ_PAGE + 1);
    expect(mockGetDocs.mock.calls.map(([page]) => (page as unknown as { constraints: { startAfter?: string }[] }).constraints.at(-1)?.startAfter))
      .toEqual([undefined, `r${READ_PAGE - 1}`, `r${2 * READ_PAGE - 1}`]);
    expect(getDocsFromCache).not.toHaveBeenCalled();
  });

  it.each([
    ['se cala', 1, () => new Promise<typeof cached>(() => undefined)],
    ['cai', 1, async () => cached],
    ['nunca termina', Infinity, async () => cached],
  ])('se o servidor %s no meio, vale só o que há no aparelho, sem misturar os dois', async (_name, count, end) => {
    serverPages(count, 5000, end);
    jest.mocked(getDocsFromCache).mockResolvedValue(cached);

    const reading = getAllReadings('alice');
    await jest.advanceTimersByTimeAsync(SLOW_READ_WAIT_MS);

    const snapshot = await reading;
    expect(snapshot.fromCache).toBe(true);
    expect(snapshot.readings.map(({ id }) => id)).toEqual(['local-1']);
  });

  it('com resposta a tempo, a cópia do aparelho nem é lida', async () => {
    resolveDocs([docSnap('good-1', GOOD)]);

    expect(await getAllReadings('alice')).toMatchObject({ readings: [{ id: 'good-1' }], fromCache: false });
    await jest.advanceTimersByTimeAsync(SERVER_READ_WAIT_MS * 2);

    expect(getDocsFromCache).not.toHaveBeenCalled();
  });
});
