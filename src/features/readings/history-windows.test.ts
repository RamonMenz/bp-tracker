import { SERVER_PATIENCE_MS, subscribeInWindows, type HistoryWindow, type OlderReadings, type ReadingsSubscription } from './history-windows';
import type { ReadingListItem } from './readings.repo';

const NOW = new Date(2026, 11, 27, 9, 30);
const day = (daysAgo: number, hour = 8) => new Date(2026, 11, 27 - daysAgo, hour);
const reading = (id: string, daysAgo: number) => ({ id, measuredAt: day(daysAgo) }) as ReadingListItem;

interface Listener {
  window: HistoryWindow;
  answer: (readings: ReadingListItem[], isServerConfirmed?: boolean) => void;
  fail: (error: string) => void;
  unsubscribe: jest.Mock;
}
interface Search { before: Date; answer: (newest: Date | null) => void; fail: (error: string) => void; stop: jest.Mock }

let listeners: Listener[];
let searches: Search[];
let published: { ids: string; isServerConfirmed: boolean; older: OlderReadings }[];
let history: ReadingsSubscription;
const onError = jest.fn();
const last = () => published.at(-1);
const flush = () => jest.advanceTimersByTimeAsync(0);

function start(newestOnDevice: (before: Date) => Promise<Date | null> = async () => null): void {
  listeners = [];
  searches = [];
  published = [];
  history = subscribeInWindows<string>({
    now: NOW,
    listen: (window, onList, fail) => {
      const unsubscribe = jest.fn();
      listeners.push({ window, answer: (readings, isServerConfirmed = true) => onList(readings, isServerConfirmed), fail, unsubscribe });
      return unsubscribe;
    },
    watchNewest: (before, answer, fail) => {
      const stop = jest.fn();
      searches.push({ before, answer, fail, stop });
      return stop;
    },
    newestOnDevice,
    onReadings: (readings, isServerConfirmed, older) => published.push({ ids: readings.map(({ id }) => id).join(), isServerConfirmed, older }),
    onError,
  });
}

beforeEach(() => { jest.useFakeTimers(); onError.mockClear(); });
afterEach(() => { history.close(); jest.useRealTimers(); });

it('abre só com o recente, e nada mais é pedido até alguém descer a lista', async () => {
  start();
  expect(listeners.map(({ window }) => window)).toEqual([{ from: day(35, 0), before: null }]);
  listeners[0].answer([reading('a', 0)]);
  await jest.advanceTimersByTimeAsync(60_000);
  expect(last()).toEqual({ ids: 'a', isServerConfirmed: true, older: 'more' });
  expect(listeners).toHaveLength(1);
  expect(searches).toHaveLength(0);
});

it('cada pedido traz um trecho, encostado no anterior, e pula os períodos sem medições', async () => {
  start();
  listeners[0].answer([reading('a', 0)]);
  history.loadOlder();
  await flush();
  expect(searches[0].before).toEqual(day(35, 0));
  searches[0].answer(day(200));
  expect(listeners[1].window).toEqual({ from: day(230, 0), before: day(35, 0) });
  expect(searches[0].stop).toHaveBeenCalled();
  listeners[1].answer([reading('b', 200)]);
  expect(last()).toEqual({ ids: 'a,b', isServerConfirmed: true, older: 'more' });
  await flush();
  expect(searches).toHaveLength(1);

  history.loadOlder();
  await flush();
  expect(searches[1].before).toEqual(day(230, 0));
  searches[1].answer(null);
  // Continua sob escuta: uma medição corrigida para uma data mais antiga tem de aparecer.
  expect(listeners[2].window).toEqual({ from: null, before: day(230, 0) });
  listeners[2].answer([]);
  expect(last()).toEqual({ ids: 'a,b', isServerConfirmed: true, older: 'none' });

  history.loadOlder();
  await jest.advanceTimersByTimeAsync(60_000);
  expect(listeners).toHaveLength(3);
});

it('o trecho que já está no aparelho abre na hora, sem perguntar ao servidor', async () => {
  start(async () => day(40));
  listeners[0].answer([reading('a', 0)]);
  history.loadOlder();
  await flush();
  expect(searches).toHaveLength(0);
  expect(listeners[1].window).toEqual({ from: day(65, 0), before: day(35, 0) });
});

it('pedidos repetidos enquanto o trecho chega trazem um trecho só', async () => {
  start(async () => day(40));
  listeners[0].answer([reading('a', 0)]);
  history.loadOlder();
  history.loadOlder();
  await flush();
  history.loadOlder();
  await flush();
  listeners[1].answer([reading('b', 40)]);
  await jest.advanceTimersByTimeAsync(60_000);
  expect(listeners).toHaveLength(2);
});

it('o pedido feito com o trecho na tela, mas ainda não confirmado, vale quando ele assenta', async () => {
  start(async () => day(40));
  listeners[0].answer([reading('a', 0)]);
  history.loadOlder();
  await flush();
  listeners[1].answer([reading('b', 40)], false);
  history.loadOlder();
  await flush();
  expect(listeners).toHaveLength(2);
  listeners[1].answer([reading('b', 40)]);
  await flush();
  expect(listeners).toHaveLength(3);
  // O prazo do trecho já confirmado não pode abrir outro.
  await jest.advanceTimersByTimeAsync(60_000);
  expect(listeners).toHaveLength(3);
});

describe('sem medição recente', () => {
  it('as antigas vêm sozinhas, e a lista vazia não é dada por confirmada antes delas', async () => {
    start();
    listeners[0].answer([]);
    expect(last()).toEqual({ ids: '', isServerConfirmed: false, older: 'more' });
    await flush();
    searches[0].answer(day(300));
    listeners[1].answer([reading('b', 300)]);
    expect(last()).toEqual({ ids: 'b', isServerConfirmed: true, older: 'more' });
    await jest.advanceTimersByTimeAsync(60_000);
    expect(listeners).toHaveLength(2);
  });

  it('a conta sem nenhuma medição é confirmada como vazia', async () => {
    start();
    listeners[0].answer([]);
    await flush();
    searches[0].answer(null);
    listeners[1].answer([]);
    expect(last()).toEqual({ ids: '', isServerConfirmed: true, older: 'none' });
  });

  it('excluída a única recente, a última passa a ser uma antiga', async () => {
    start(async () => day(40));
    listeners[0].answer([reading('a', 0)]);
    listeners[0].answer([]);
    await flush();
    listeners[1].answer([reading('b', 40)]);
    expect(last()?.ids).toBe('b');
  });
});

describe('sem o servidor', () => {
  it('mostra o que há no aparelho e segue para o trecho seguinte dele, mesmo com um buraco no meio', async () => {
    start(async (before) => (before > day(100) ? day(100) : null));
    listeners[0].answer([reading('a', 0)], false);
    history.loadOlder();
    await jest.advanceTimersByTimeAsync(SERVER_PATIENCE_MS - 1);
    expect(listeners).toHaveLength(1);
    // Uma espera só: depois dela, o servidor é dado por mudo.
    await jest.advanceTimersByTimeAsync(2);
    expect(listeners[1].window).toEqual({ from: day(130, 0), before: day(35, 0) });
    listeners[1].answer([reading('b', 100)], false);
    expect(last()).toEqual({ ids: 'a,b', isServerConfirmed: false, older: 'more' });
  });

  it('sem mais nada no aparelho, avisa que parou, e continua sozinho quando a rede volta', async () => {
    start();
    listeners[0].answer([reading('a', 0)], false);
    history.loadOlder();
    await jest.advanceTimersByTimeAsync(SERVER_PATIENCE_MS + 1);
    expect(last()).toEqual({ ids: 'a', isServerConfirmed: false, older: 'stalled' });
    history.loadOlder();
    listeners[0].answer([reading('a', 0)]);
    await jest.advanceTimersByTimeAsync(60_000);
    expect(searches).toHaveLength(1);
    searches[0].answer(day(50));
    listeners[1].answer([reading('b', 50)]);
    expect(last()).toEqual({ ids: 'a,b', isServerConfirmed: true, older: 'more' });
  });

  it('se o aparelho não consegue ser lido, o servidor responde no lugar dele', async () => {
    start(async () => { throw new Error('disco'); });
    listeners[0].answer([]);
    await flush();
    searches[0].answer(day(50));
    expect(listeners[1].window.from).toEqual(day(80, 0));
  });
});

it('um erro em qualquer trecho, ou na procura, encerra tudo e chega uma vez só', async () => {
  start();
  listeners[0].answer([]);
  await flush();
  searches[0].fail('permission-denied');
  searches[0].fail('permission-denied');
  expect(onError).toHaveBeenCalledTimes(1);
  expect(listeners[0].unsubscribe).toHaveBeenCalled();
  const before = published.length;
  listeners[0].answer([reading('a', 0)]);
  expect(published).toHaveLength(before);
});

it('fechada, não abre mais nada', async () => {
  start(async () => day(40));
  listeners[0].answer([reading('a', 0)], false);
  history.loadOlder();
  history.close();
  await jest.advanceTimersByTimeAsync(60_000);
  expect(listeners).toHaveLength(1);
  expect(listeners[0].unsubscribe).toHaveBeenCalled();
});
