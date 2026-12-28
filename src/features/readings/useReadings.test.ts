import { act, renderHook } from '@testing-library/react-native';
import { getDocFromCache, onSnapshot, setDoc, updateDoc, type FirestoreError, type QuerySnapshot, type SnapshotOptions } from 'firebase/firestore';

import { useSession } from '@/features/auth/useSession';
import { logError } from '@/lib/logger';

import { useReadingSyncStatus } from './reading-sync-status';
import { useAddReading } from './useAddReading';
import { useReadings } from './useReadings';
import { useSecondMeasurementFlow } from './useSecondMeasurementFlow';

jest.mock('@/features/auth/useSession', () => ({ useSession: jest.fn() }));
jest.mock('@/services/firebase', () => ({ firestore: {} }));
// Sem a cópia do aparelho, como na Web; ela tem testes próprios em tests/offline-resume.rules.test.ts.
jest.mock('./history-copy-storage', () => ({ historyCopyStorage: null }));
jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));
jest.mock('firebase/firestore', () => ({ Timestamp: class {}, collection: (_db: unknown, path: string) => path,
  query: (path: string) => path, orderBy: jest.fn(), onSnapshot: jest.fn(),
  doc: (parent: string, path?: string) => ({ id: 'synthetic-doc', path: path ?? `${parent}/synthetic-doc` }),
  getDocFromCache: jest.fn(), getDocsFromCache: jest.fn(async () => ({ docs: [] })), where: jest.fn(), limit: jest.fn(), setDoc: jest.fn(), updateDoc: jest.fn(), serverTimestamp: () => 'SERVER-TIMESTAMP',
}));
let callbacks: { target: unknown; next: (snapshot: QuerySnapshot) => void; error: (error: FirestoreError) => void; unsubscribe: jest.Mock }[];
const alice = { uid: 'alice-synthetic' } as NonNullable<ReturnType<typeof useSession>['user']>;
const bob = { uid: 'bob-synthetic' } as NonNullable<ReturnType<typeof useSession>['user']>;
function account(user: typeof alice | null) {
  const sessionEpoch = user && { id: 1 };
  jest.mocked(useSession).mockReturnValue({
    user, isLoading: false, sessionEpoch, getSessionEpoch: () => sessionEpoch,
  } as ReturnType<typeof useSession>);
}
function snapshot(systolic = 120, patch: Record<string, unknown> = {}, pending = false, fromCache = false): QuerySnapshot {
  const data = { systolic, diastolic: 80, pulse: null, note: null, source: 'manual',
    createdAt: new Date('2026-01-01T10:00:00Z'), measuredAt: new Date('2026-01-01T10:00:00Z'), ...patch };
  const localEstimate = new Date('2026-01-01T10:00:01Z');
  const docs = [{
    id: 'synthetic-doc',
    data: (options?: SnapshotOptions) => pending
      ? { ...data, createdAt: options?.serverTimestamps === 'estimate' ? localEstimate : null }
      : data,
    metadata: { hasPendingWrites: pending },
  }];
  return { metadata: { fromCache }, docs, docChanges: () => docs.map(doc => ({ doc })) } as unknown as QuerySnapshot;
}

const formValues = { systolic: '120', diastolic: '80', pulse: '', note: '', measuredAt: new Date('2026-01-01T10:00:00Z') };

function useRegistrationAndHistory() {
  const { sessionEpoch } = useSession();
  return {
    form: useAddReading(),
    history: useReadings(),
    sync: useReadingSyncStatus(sessionEpoch),
    second: useSecondMeasurementFlow(),
  };
}

function offlineWrite() {
  let acknowledge!: () => void;
  let reject!: (error: unknown) => void;
  const server = new Promise<void>((resolve, fail) => { acknowledge = resolve; reject = fail; });
  jest.mocked(getDocFromCache).mockResolvedValue({
    metadata: { hasPendingWrites: true },
  } as Awaited<ReturnType<typeof getDocFromCache>>);
  jest.mocked(setDoc).mockImplementationOnce(async () => {
    callbacks[0].next(snapshot(120, {}, true));
    await server;
  });
  return { acknowledge, reject };
}
beforeEach(() => {
  jest.clearAllMocks(); callbacks = []; account(alice);
  jest.mocked(onSnapshot).mockImplementation((...args: unknown[]) => {
    const unsubscribe = jest.fn(); callbacks.push({ target: args[0], next: args[2] as (s: QuerySnapshot) => void,
      error: args[3] as (e: FirestoreError) => void, unsubscribe }); return unsubscribe;
  });
});
test('trocar conta não expõe histórico anterior enquanto aguarda snapshot novo', async () => {
  const { result, rerender } = await renderHook(useReadings);
  await act(() => callbacks[0].next(snapshot(125)));
  expect(result.current.readings[0].systolic).toBe(125);
  account(bob); await rerender({});
  expect(result.current.readings).toEqual([]); expect(result.current.isLoading).toBe(true);
  expect(callbacks[0].unsubscribe).toHaveBeenCalledTimes(1);
  await act(() => callbacks[1].next(snapshot(135)));
  expect(result.current.readings[0].systolic).toBe(135);
});
test('callback e erro tardios da conta anterior não alteram a conta atual', async () => {
  const { result, rerender } = await renderHook(useReadings);
  account(bob); await rerender({}); await act(() => callbacks[1].next(snapshot(135)));
  await act(() => { callbacks[0].next(snapshot(190)); callbacks[0].error({ code: 'permission-denied', message: 'SENTINELA' } as FirestoreError); });
  expect(result.current.readings[0].systolic).toBe(135); expect(result.current.error).toBeNull();
  expect(logError).not.toHaveBeenCalled();
});
test('mesmo UID em outra sessão, logout e desmontagem invalidam listener antigo', async () => {
  const { result, rerender, unmount } = await renderHook(useReadings);
  await act(() => callbacks[0].next(snapshot()));
  account({ ...alice }); await rerender({}); expect(result.current.readings).toEqual([]);
  account(null); await rerender({}); await act(() => callbacks[1].next(snapshot(195)));
  expect(result.current.readings).toEqual([]); expect(result.current.isLoading).toBe(false);
  await unmount(); expect(callbacks[1].unsubscribe).toHaveBeenCalledTimes(1);
});
test('aceita o histórico vazio durante a limpeza e ignora snapshots atrasados depois da exclusão no Auth', async () => {
  const { result, rerender } = await renderHook(useReadings);
  const listener = callbacks[0];
  await act(() => listener.next(snapshot()));
  expect(result.current.readings).toHaveLength(1);

  await act(() => listener.next({ docs: [], docChanges: () => [], metadata: { fromCache: false } } as unknown as QuerySnapshot));
  expect(result.current).toMatchObject({ readings: [], error: null, isServerConfirmed: true });
  expect(listener.unsubscribe).not.toHaveBeenCalled();

  account(null);
  await rerender({});
  await act(() => listener.next(snapshot()));
  expect(listener.unsubscribe).toHaveBeenCalledTimes(1);
  expect(result.current).toMatchObject({ readings: [], isLoading: false, error: null, isServerConfirmed: false, older: 'none' });
});
test('lista só do aparelho não vale como confirmada; depois do servidor, perder a rede não a invalida', async () => {
  const { result, rerender } = await renderHook(useReadings);
  await act(() => callbacks[0].next(snapshot(120, {}, false, true)));
  expect(result.current).toMatchObject({ isLoading: false, isServerConfirmed: false });
  await act(() => callbacks[0].next(snapshot()));
  await act(() => callbacks[0].next(snapshot(120, {}, false, true)));
  expect(result.current.isServerConfirmed).toBe(true);
  account(bob); await rerender({});
  expect(result.current.isServerConfirmed).toBe(false);
});
test('documento malformado e erro SDK não enviam mensagem bruta ao logger', async () => {
  const { result } = await renderHook(useReadings);
  await act(() => callbacks[0].next(snapshot(120, { measuredAt: { toDate: () => { throw new Error('SENTINELA-SINTETICA'); } } })));
  await act(() => callbacks[0].error({ code: 'permission-denied', message: 'SENTINELA-SINTETICA' } as FirestoreError));
  const errors = jest.mocked(logError).mock.calls.map(call => call[1] instanceof Error ? call[1].message : JSON.stringify(call[1]));
  expect(errors.join(' ')).not.toContain('SENTINELA');
  expect(result.current.error).toBe('Sem permissão para ver seu histórico. Faça login novamente.');
});

test('salva offline e o Histórico mostra o mesmo ID pendente até o ACK', async () => {
  const { result } = await renderHook(useRegistrationAndHistory);
  const server = offlineWrite();
  await act(async () => {
    expect(await result.current.form.addReading(formValues)).toBe('synthetic-doc');
  });

  expect(result.current.form).toMatchObject({ isSaving: false, error: null });
  expect(result.current.history.readings).toEqual([
    expect.objectContaining({ id: 'synthetic-doc', hasPendingWrites: true, createdAt: new Date('2026-01-01T10:00:01Z') }),
  ]);
  expect(result.current.sync).toMatchObject({ pending: 1, error: null });
  expect(onSnapshot).toHaveBeenCalledWith('users/alice-synthetic/readings', { includeMetadataChanges: true }, expect.any(Function), expect.any(Function));
  await act(() => {
    server.acknowledge();
    callbacks[0].next(snapshot());
  });

  expect(result.current.history.readings).toEqual([expect.objectContaining({ id: 'synthetic-doc', hasPendingWrites: false })]);
  expect(result.current.sync).toEqual({ pending: 0, synchronized: true, error: null, correctedAt: null });
  expect(setDoc).toHaveBeenCalledTimes(1);
  expect(logError).not.toHaveBeenCalled();
});

test('salva a média offline no mesmo documento e aguarda os dois ACKs', async () => {
  const { result } = await renderHook(useRegistrationAndHistory);
  const first = offlineWrite();
  let acknowledgeAverage!: () => void;
  jest.mocked(updateDoc).mockImplementationOnce(() => new Promise(resolve => { acknowledgeAverage = resolve; }));

  await act(async () => {
    const id = await result.current.form.addReading(formValues);
    if (id) result.current.second.handleReadingSaved({ id, systolic: 120, diastolic: 80, pulse: null, note: null, measuredAt: formValues.measuredAt });
  });
  await act(() => result.current.second.acceptSecondMeasurement());
  await act(async () => {
    expect(await result.current.second.submitSecondMeasurement({ systolic: 130, diastolic: 90, pulse: null })).toBe(true);
  });

  expect(result.current.second).toMatchObject({ state: 'summary', average: { systolic: 125, diastolic: 85 } });
  expect(result.current.sync.pending).toBe(2);
  expect(updateDoc).toHaveBeenCalledWith({ id: 'synthetic-doc', path: 'users/alice-synthetic/readings/synthetic-doc' },
    expect.objectContaining({ systolic: 125, diastolic: 85, sessionReadings: expect.arrayContaining([
      { systolic: 120, diastolic: 80, pulse: null }, { systolic: 130, diastolic: 90, pulse: null },
    ]) }));
  expect(setDoc).toHaveBeenCalledTimes(1);
  await act(() => first.acknowledge());
  expect(result.current.sync.pending).toBe(1);
  await act(() => acknowledgeAverage());
  expect(result.current.sync).toMatchObject({ pending: 0, synchronized: true, error: null });
});

/** Depois de uma criação recusada, o repositório pergunta ao servidor se a medição já está lá. */
async function answerWhetherItExists(exists: boolean) {
  // As outras escutas são de listas: na conta sem medições recentes, também se procuram as antigas.
  const lookup = callbacks.findLast(({ target }) => typeof target !== 'string')!;
  await act(() => lookup.next({ exists: () => !exists, metadata: { fromCache: true } } as unknown as QuerySnapshot));
  await act(() => lookup.next({ exists: () => exists, metadata: { fromCache: false } } as unknown as QuerySnapshot));
  expect(lookup.unsubscribe).toHaveBeenCalledTimes(1);
}

test('repetição recusada de uma medição que já está no servidor conta como sincronizada', async () => {
  const { result } = await renderHook(useRegistrationAndHistory);
  const server = offlineWrite();
  await act(async () => { await result.current.form.addReading(formValues); });
  await act(() => server.reject({ code: 'permission-denied' }));
  expect(result.current.sync).toMatchObject({ pending: 1, error: null });
  await answerWhetherItExists(true);
  expect(result.current.sync).toMatchObject({ pending: 0, synchronized: true, error: null });
});

test('rejeição real após reconectar derruba a linha local e mostra erro seguro', async () => {
  const { result } = await renderHook(useRegistrationAndHistory);
  const server = offlineWrite();
  await act(async () => { await result.current.form.addReading(formValues); });
  expect(result.current.sync).toMatchObject({ pending: 1, error: null });

  await act(() => {
    server.reject({ code: 'permission-denied', message: 'SENTINELA-SINTETICA' });
    callbacks[0].next({ docs: [], docChanges: () => [], metadata: { fromCache: false } } as unknown as QuerySnapshot);
  });
  expect(result.current.history.readings).toEqual([]);
  await answerWhetherItExists(false);
  // O formulário já tinha sido limpo: a cópia do aparelho fica e a mensagem diz isso.
  expect(result.current.sync).toMatchObject({ pending: 0, synchronized: false,
    error: 'Uma medição guardada neste aparelho ainda não foi aceita pelo servidor. O app tentará de novo na próxima abertura.' });
  expect(setDoc).toHaveBeenCalledTimes(1);
});

test('validação bloqueia antes de chegar ao Firestore', async () => {
  const { result } = await renderHook(useRegistrationAndHistory);
  await act(async () => {
    expect(await result.current.form.addReading({ ...formValues, systolic: '70' })).toBe(false);
  });
  expect(result.current.form.error).toBe('A sistólica deve ser maior que a diastólica.');
  expect(setDoc).not.toHaveBeenCalled();
});

test('todas as partes da tela dividem uma escuta só, que fecha com a última', async () => {
  const home = await renderHook(useReadings);
  await act(() => callbacks[0].next(snapshot(125)));
  const history = await renderHook(useReadings);
  expect(onSnapshot).toHaveBeenCalledTimes(1);
  // Quem chega depois já encontra a lista.
  expect(history.result.current).toMatchObject({ isLoading: false, isServerConfirmed: true });
  await act(() => callbacks[0].next(snapshot(130)));
  expect([home, history].map(({ result }) => result.current.readings[0].systolic)).toEqual([130, 130]);

  await home.unmount();
  expect(callbacks[0].unsubscribe).not.toHaveBeenCalled();
  await history.unmount();
  expect(callbacks[0].unsubscribe).toHaveBeenCalledTimes(1);
});

test('depois de um erro, abrir outra tela tenta de novo', async () => {
  const home = await renderHook(useReadings);
  await act(() => callbacks[0].error({ code: 'unavailable', message: '' } as FirestoreError));
  expect(home.result.current.error).toMatch(/Sem conexão/);
  const history = await renderHook(useReadings);
  expect(history.result.current).toMatchObject({ error: null, isLoading: true });
  await act(() => callbacks[1].next(snapshot(125)));
  expect(home.result.current).toMatchObject({ error: null, isLoading: false });
  expect(home.result.current.readings).toHaveLength(1);
});

test('só a medição que mudou é lida de novo', async () => {
  const { result } = await renderHook(useReadings);
  const reads: string[] = [];
  const document = (id: string, systolic: number) => {
    const [source] = snapshot(systolic).docs;
    return { ...source, id, data: () => { reads.push(id); return source.data(); } };
  };
  const [first, second] = [document('a', 120), document('b', 125)];
  const emit = (docs: unknown[], changed: unknown[]) => act(() => callbacks[0].next(
    { docs, docChanges: () => changed.map(doc => ({ doc })), metadata: { fromCache: false } } as unknown as QuerySnapshot));
  await emit([first, second], [first, second]);
  reads.length = 0;
  const corrected = document('b', 140);
  await emit([first, corrected], [corrected]);
  expect(reads).toEqual(['b']);
  expect(result.current.readings.map(({ systolic }) => systolic)).toEqual([120, 140]);
  await emit([corrected], [first]);
  expect(result.current.readings.map(({ id }) => id)).toEqual(['b']);
});

test('atrás de outra, a tela não é redesenhada pelas mudanças, e ao voltar mostra a lista em dia', async () => {
  const renders = jest.fn();
  const { result, rerender } = await renderHook(({ isPaused }: { isPaused: boolean }) => {
    renders();
    return useReadings({ isPaused });
  }, { initialProps: { isPaused: true } });
  // Até a primeira confirmação do servidor, acompanha tudo.
  await act(() => callbacks[0].next(snapshot(120, {}, false, true)));
  await act(() => callbacks[0].next(snapshot(121)));
  expect(result.current).toMatchObject({ isServerConfirmed: true, readings: [{ systolic: 121 }] });

  renders.mockClear();
  await act(() => callbacks[0].next(snapshot(130, {}, true)));
  await act(() => callbacks[0].next(snapshot(130)));
  expect(renders).not.toHaveBeenCalled();

  await rerender({ isPaused: false });
  expect(result.current.readings[0].systolic).toBe(130);
  await act(() => callbacks[0].next(snapshot(140)));
  expect(result.current.readings[0].systolic).toBe(140);
});

test('aberta já sem rede, a tela não herda a confirmação de outra', async () => {
  const home = await renderHook(useReadings);
  await act(() => callbacks[0].next(snapshot()));
  await act(() => callbacks[0].next(snapshot(120, {}, false, true)));
  const history = await renderHook(useReadings);
  expect(home.result.current.isServerConfirmed).toBe(true);
  expect(history.result.current).toMatchObject({ isLoading: false, isServerConfirmed: false });
  await act(() => callbacks[0].next(snapshot()));
  expect(history.result.current.isServerConfirmed).toBe(true);
});
