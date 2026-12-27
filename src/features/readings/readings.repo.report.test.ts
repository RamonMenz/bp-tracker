import { getDocs, getDocsFromCache, getDocsFromServer, orderBy, where } from 'firebase/firestore';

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
  getDocsFromServer: jest.fn(),
  limit: (count: number) => ({ limit: count }),
  query: jest.fn((path: string, ...constraints: unknown[]) => ({ path, constraints })),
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
  mockGetDocs.mockResolvedValue({ docs, metadata: { fromCache, hasPendingWrites: false } } as unknown as Awaited<
    ReturnType<typeof getDocs>
  >);
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(getDocsFromServer).mockReturnValue(new Promise(() => undefined));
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

  it('histórico longo ainda baixando: com o servidor respondendo, espera por ele em vez de usar a cópia', async () => {
    const server = { ...cached, metadata: { fromCache: false, hasPendingWrites: false } } as typeof cached;
    jest.mocked(getDocsFromServer).mockResolvedValue(cached);
    mockGetDocs.mockReturnValue(new Promise((resolve) => setTimeout(() => resolve(server), SERVER_READ_WAIT_MS * 2)));

    const reading = getAllReadings('alice');
    await jest.advanceTimersByTimeAsync(SERVER_READ_WAIT_MS * 2);

    expect(await reading).toMatchObject({ fromCache: false });
    expect(getDocsFromCache).not.toHaveBeenCalled();
  });

  it('se o servidor respondeu e depois se calou, a espera também acaba', async () => {
    jest.mocked(getDocsFromServer).mockResolvedValue(cached);
    mockGetDocs.mockReturnValue(new Promise(() => undefined));
    jest.mocked(getDocsFromCache).mockResolvedValue(cached);

    const reading = getAllReadings('alice');
    await jest.advanceTimersByTimeAsync(SLOW_READ_WAIT_MS);

    expect(await reading).toMatchObject({ fromCache: true });
  });

  it('com resposta a tempo, a cópia do aparelho nem é lida', async () => {
    resolveDocs([docSnap('good-1', GOOD)]);

    expect(await getAllReadings('alice')).toMatchObject({ readings: [{ id: 'good-1' }], fromCache: false });
    await jest.advanceTimersByTimeAsync(SERVER_READ_WAIT_MS * 2);

    expect(getDocsFromCache).not.toHaveBeenCalled();
  });
});
