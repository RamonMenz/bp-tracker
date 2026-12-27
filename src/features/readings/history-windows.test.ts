import { OLDEST_WAIT_MS, SERVER_PATIENCE_MS, splitOlderHistory, subscribeInWindows, WINDOW_PAUSE_MS, type HistoryWindow, type ReadingsSubscription } from './history-windows';
import type { ReadingListItem } from './readings.repo';

const NOW = new Date(2026, 11, 27, 9, 30);
const day = (daysAgo: number, hour = 8) => new Date(2026, 11, 27 - daysAgo, hour);
const reading = (id: string, daysAgo: number) => ({ id, measuredAt: day(daysAgo) }) as ReadingListItem;

describe('splitOlderHistory', () => {
  it('sem medições antigas, uma parte só, sem começo', () => {
    expect(splitOlderHistory(null, day(35, 0))).toEqual([{ from: null, before: day(35, 0) }]);
    expect(splitOlderHistory(day(10), day(35, 0))).toEqual([{ from: null, before: day(35, 0) }]);
  });

  it('as partes se encostam, à meia-noite, sem buraco nem repetição, e a última vai até o começo', () => {
    const windows = splitOlderHistory(day(400), day(35, 0));
    expect(windows[0].before).toEqual(day(35, 0));
    windows.slice(1).forEach((window, index) => expect(window.before).toEqual(windows[index].from));
    windows.slice(0, -1).forEach(({ from }) => expect([from?.getHours(), from?.getMinutes()]).toEqual([0, 0]));
    expect(windows.at(-1)?.from).toBeNull();
    expect(windows).toHaveLength(13);
  });

  it('com décadas de medições, as partes crescem em vez de passar do limite', () => {
    expect(splitOlderHistory(day(365 * 30), day(35, 0)).length).toBeLessThanOrEqual(41);
  });
});

describe('subscribeInWindows', () => {
  interface Listener {
    window: HistoryWindow;
    answer: (readings: ReadingListItem[], isServerConfirmed?: boolean) => void;
    fail: (error: string) => void;
    unsubscribe: jest.Mock;
  }
  let listeners: Listener[];
  let published: { ids: string; isServerConfirmed: boolean; isComplete: boolean }[];
  const onError = jest.fn();
  const last = () => published.at(-1);

  function start(findOldest: () => Promise<Date | null>, isAllWanted = true): ReadingsSubscription {
    listeners = [];
    published = [];
    return subscribeInWindows<string>({
      isAllWanted,
      recentDays: 35,
      now: NOW,
      listen: (window, onList, fail) => {
        const unsubscribe = jest.fn();
        listeners.push({ window, answer: (readings, isServerConfirmed = true) => onList(readings, isServerConfirmed), fail, unsubscribe });
        return unsubscribe;
      },
      findOldest,
      onReadings: (readings, isServerConfirmed, isComplete) => published.push({ ids: readings.map(({ id }) => id).join(), isServerConfirmed, isComplete }),
      onError,
    });
  }

  beforeEach(() => { jest.useFakeTimers(); onError.mockClear(); });
  afterEach(() => jest.useRealTimers());

  it('mostra as recentes assim que chegam e abre uma parte por vez, com pausa', async () => {
    start(async () => day(90));
    expect(listeners.map(({ window }) => window)).toEqual([{ from: day(35, 0), before: null }]);
    listeners[0].answer([reading('a', 0), reading('b', 1)]);
    expect(published).toEqual([{ ids: 'a,b', isServerConfirmed: true, isComplete: false }]);

    await jest.advanceTimersByTimeAsync(WINDOW_PAUSE_MS - 1);
    expect(listeners).toHaveLength(1);
    await jest.advanceTimersByTimeAsync(1);
    expect(listeners).toHaveLength(2);
    // A lista não é refeita por uma parte pequena; ela entra com a próxima.
    listeners[1].answer([reading('c', 40)]);
    expect(published).toHaveLength(1);

    await jest.advanceTimersByTimeAsync(WINDOW_PAUSE_MS);
    expect(listeners[2].window).toEqual({ from: null, before: day(65, 0) });
    listeners[2].answer([reading('d', 90)]);
    expect(last()).toEqual({ ids: 'a,b,c,d', isServerConfirmed: true, isComplete: true });

    await jest.advanceTimersByTimeAsync(60_000);
    expect(listeners).toHaveLength(3);
  });

  it('não se diz completa enquanto a última parte não responde, mesmo que outra mude antes', async () => {
    start(async () => day(60));
    listeners[0].answer([reading('a', 0)]);
    await jest.advanceTimersByTimeAsync(WINDOW_PAUSE_MS);
    listeners[0].answer([reading('a', 0), reading('b', 0)]);
    expect(last()).toEqual({ ids: 'a,b', isServerConfirmed: true, isComplete: false });
    listeners[1].answer([reading('c', 60)]);
    expect(last()?.isComplete).toBe(true);
  });

  it('uma parte ainda sem resposta não conta como mostrada', async () => {
    start(async () => day(90));
    listeners[0].answer([]);
    await jest.advanceTimersByTimeAsync(WINDOW_PAUSE_MS);
    listeners[1].answer([]);
    await jest.advanceTimersByTimeAsync(WINDOW_PAUSE_MS);
    // A última já está aberta, sem resposta.
    listeners[1].answer([reading('b', 40)]);
    expect(last()).toEqual({ ids: 'b', isServerConfirmed: true, isComplete: false });
  });

  it('sem medições recentes, espera as antigas em vez de anunciar uma lista vazia', async () => {
    start(async () => day(60));
    listeners[0].answer([]);
    await jest.advanceTimersByTimeAsync(WINDOW_PAUSE_MS);
    expect(published).toEqual([]);
    listeners[1].answer([reading('antiga', 60)]);
    expect(published).toEqual([{ ids: 'antiga', isServerConfirmed: true, isComplete: true }]);
  });

  it('conta nova: a lista vazia é anunciada depois de conferida até o começo', async () => {
    start(async () => null);
    listeners[0].answer([]);
    await jest.advanceTimersByTimeAsync(WINDOW_PAUSE_MS);
    listeners[1].answer([]);
    expect(published).toEqual([{ ids: '', isServerConfirmed: true, isComplete: true }]);
  });

  it('uma mudança depois de tudo aberto aparece na hora, em qualquer parte', async () => {
    start(async () => day(60));
    listeners[0].answer([reading('a', 0)]);
    await jest.advanceTimersByTimeAsync(WINDOW_PAUSE_MS);
    listeners[1].answer([reading('b', 60)]);
    listeners[1].answer([]);
    expect(last()).toEqual({ ids: 'a', isServerConfirmed: true, isComplete: true });
  });

  it('sem servidor, o resto vem do aparelho de uma vez, sem se dizer confirmado', async () => {
    start(async () => day(400));
    listeners[0].answer([reading('a', 0)], false);
    expect(last()).toEqual({ ids: 'a', isServerConfirmed: false, isComplete: false });
    await jest.advanceTimersByTimeAsync(SERVER_PATIENCE_MS);
    expect(listeners[1].window).toEqual({ from: null, before: day(35, 0) });
    listeners[1].answer([], false);
    expect(last()).toEqual({ ids: 'a', isServerConfirmed: false, isComplete: true });

    listeners[0].answer([reading('a', 0)]);
    await jest.advanceTimersByTimeAsync(60_000);
    expect(listeners).toHaveLength(2);
  });

  it.each([
    ['não responde', () => new Promise<null>(() => undefined)],
    ['falha', () => Promise.reject(new Error('sem rede'))],
  ])('se a busca pelo começo do histórico %s, ele ainda chega inteiro', async (_name, findOldest) => {
    start(findOldest);
    listeners[0].answer([reading('a', 0)]);
    await jest.advanceTimersByTimeAsync(WINDOW_PAUSE_MS + OLDEST_WAIT_MS);
    expect(listeners.map(({ window }) => window.from)).toEqual([day(35, 0), null]);
  });

  it('ao fechar, encerra todas as escutas e não abre outras', async () => {
    const { close } = start(async () => day(400));
    listeners[0].answer([reading('a', 0)]);
    await jest.advanceTimersByTimeAsync(WINDOW_PAUSE_MS);
    close();
    listeners[1].answer([reading('b', 40)]);
    await jest.advanceTimersByTimeAsync(60_000);
    expect(listeners).toHaveLength(2);
    listeners.forEach(({ unsubscribe }) => expect(unsubscribe).toHaveBeenCalledTimes(1));
    expect(published).toHaveLength(1);
  });

  describe('só com o histórico recente', () => {
    it('fica na primeira parte até alguém pedir o resto', async () => {
      const { loadAll } = start(async () => day(60), false);
      listeners[0].answer([reading('a', 0)]);
      expect(last()).toEqual({ ids: 'a', isServerConfirmed: true, isComplete: false });
      await jest.advanceTimersByTimeAsync(60_000);
      expect(listeners).toHaveLength(1);

      loadAll();
      await jest.advanceTimersByTimeAsync(0);
      listeners[1].answer([reading('b', 60)]);
      expect(last()).toEqual({ ids: 'a,b', isServerConfirmed: true, isComplete: true });
    });

    it('sem medição recente, busca até achar a última', async () => {
      start(async () => day(200), false);
      listeners[0].answer([]);
      await jest.advanceTimersByTimeAsync(WINDOW_PAUSE_MS);
      listeners[1].answer([]);
      await jest.advanceTimersByTimeAsync(WINDOW_PAUSE_MS);
      listeners[2].answer([reading('antiga', 80)]);
      expect(last()).toEqual({ ids: 'antiga', isServerConfirmed: true, isComplete: false });
      await jest.advanceTimersByTimeAsync(60_000);
      expect(listeners).toHaveLength(3);
    });

    it('excluída a única recente, a última medição passa a ser a antiga', async () => {
      start(async () => day(60), false);
      listeners[0].answer([reading('a', 0)]);
      await jest.advanceTimersByTimeAsync(60_000);
      listeners[0].answer([]);
      await jest.advanceTimersByTimeAsync(0);
      listeners[1].answer([reading('b', 60)]);
      expect(last()).toEqual({ ids: 'b', isServerConfirmed: true, isComplete: true });
    });

    it('aberto sem rede, mostra o que há e não pede o histórico inteiro, nem quando ela volta', async () => {
      start(async () => day(400), false);
      listeners[0].answer([], false);
      await jest.advanceTimersByTimeAsync(SERVER_PATIENCE_MS);
      expect(published).toEqual([{ ids: '', isServerConfirmed: false, isComplete: false }]);
      listeners[0].answer([reading('a', 0)]);
      await jest.advanceTimersByTimeAsync(60_000);
      expect(last()).toEqual({ ids: 'a', isServerConfirmed: true, isComplete: false });
      expect(listeners).toHaveLength(1);
    });

    it('aberto sem rede, o resto pedido depois que ela volta ainda chega em partes', async () => {
      const { loadAll } = start(async () => day(90), false);
      listeners[0].answer([reading('a', 0)], false);
      await jest.advanceTimersByTimeAsync(60_000);
      listeners[0].answer([reading('a', 0)]);
      await jest.advanceTimersByTimeAsync(60_000);
      loadAll();
      await jest.advanceTimersByTimeAsync(0);
      expect(listeners.map(({ window }) => window.from)).toEqual([day(35, 0), day(65, 0)]);
    });
  });

  it('a falha de uma parte encerra as outras e é avisada uma vez', async () => {
    start(async () => day(400));
    listeners[0].answer([reading('a', 0)]);
    await jest.advanceTimersByTimeAsync(WINDOW_PAUSE_MS);
    listeners[1].fail('permission-denied');
    listeners[0].fail('permission-denied');
    listeners[0].answer([reading('a', 0)]);
    expect(onError.mock.calls).toEqual([['permission-denied']]);
    expect(listeners[0].unsubscribe).toHaveBeenCalled();
    expect(published).toHaveLength(1);
  });
});
