import { startOfDay } from '@/lib/datetime';

import type { ReadingListItem } from './readings.repo';

/**
 * O Histórico em partes, da mais nova para a mais antiga.
 *
 * O Firestore processa tudo o que chega sem devolver o controle ao app: com anos de medições, o app
 * congelava por segundos em toda abertura, na hora de digitar. Aqui cada parte é uma escuta própria, por
 * período, e a seguinte só abre depois que a anterior respondeu, com uma pausa entre elas.
 *
 * Toda escuta aberta também pesa em cada gravação, que confere de novo as medições dela. Por isso as
 * partes antigas só abrem quando alguém precisa do histórico inteiro, ou se não houver medição recente.
 */
export interface HistoryWindow {
  /** Inclusivo; `null` na última parte, que vai até o começo do histórico. */
  from: Date | null;
  /** Exclusivo; `null` na primeira parte. */
  before: Date | null;
}

type ListenToWindow<E> = (
  window: HistoryWindow,
  onList: (readings: ReadingListItem[], isServerConfirmed: boolean) => void,
  onError: (error: E) => void,
) => () => void;

export interface ReadingsSubscription {
  close: () => void;
  /** Passa a trazer o histórico inteiro, e não só o recente. */
  loadAll: () => void;
}

export interface HistoryWindowsOptions<E> {
  isAllWanted: boolean;
  recentDays: number;
  now: Date;
  listen: ListenToWindow<E>;
  /** Data da medição mais antiga; `null` sem nenhuma. Pode rejeitar. */
  findOldest: () => Promise<Date | null>;
  /** `isComplete`: não falta nenhuma parte. */
  onReadings: (readings: ReadingListItem[], isServerConfirmed: boolean, isComplete: boolean) => void;
  onError: (error: E) => void;
}

const WINDOW_DAYS = 30;
/** Cada parte é uma escuta aberta; em históricos muito longos, elas crescem em vez de se multiplicar. */
const MAX_OLDER_WINDOWS = 40;
/** Entre uma parte e outra, para o app atender os toques. */
export const WINDOW_PAUSE_MS = 200;
/** Sem o servidor, não há o que dividir: o que falta vem do aparelho, de uma vez. */
export const SERVER_PATIENCE_MS = 2000;
/** Com rede lenta, a busca pelo começo do histórico demora; sem saber onde ele começa, o resto vem de uma vez. */
export const OLDEST_WAIT_MS = 10_000;
const DAY_MS = 86_400_000;

/** Volta dias de calendário: o corte é sempre à meia-noite, para nenhum dia ficar em duas partes. */
function daysBefore(date: Date, days: number): Date {
  const start = startOfDay(date);
  start.setDate(start.getDate() - days);
  return start;
}

/** Divide o que vem antes de `before`. A última parte não tem começo: aceita medições ainda mais antigas. */
export function splitOlderHistory(oldest: Date | null, before: Date): HistoryWindow[] {
  const windows: HistoryWindow[] = [];
  const span = oldest === null ? 0 : (before.getTime() - oldest.getTime()) / DAY_MS;
  const days = Math.max(WINDOW_DAYS, Math.ceil(span / MAX_OLDER_WINDOWS));
  let end = before;
  while (oldest !== null && daysBefore(end, days) > oldest) {
    const from = daysBefore(end, days);
    windows.push({ from, before: end });
    end = from;
  }
  return [...windows, { from: null, before: end }];
}

interface Part {
  readings: ReadingListItem[];
  isServerConfirmed: boolean;
  hasAnswer: boolean;
}

export function subscribeInWindows<E>(options: HistoryWindowsOptions<E>): ReadingsSubscription {
  const { recentDays, now, listen, findOldest, onReadings, onError } = options;
  let { isAllWanted } = options;
  const parts: Part[] = [];
  const unsubscribes: (() => void)[] = [];
  const timers = new Set<ReturnType<typeof setTimeout>>();
  /** Partes já na tela. As outras entram juntas, para a lista não ser refeita a cada uma. */
  let shownCount = 0;
  let hasOpenedAll = false;
  let isClosed = false;
  /** O que falta abrir; `null` até se saber onde o histórico começa. */
  let queue: HistoryWindow[] | null = null;
  let openedUntil = daysBefore(now, recentDays);
  /** O próximo passo, à espera de alguém precisar das medições antigas. */
  let paused: (() => void) | null = null;

  const close = () => {
    isClosed = true;
    timers.forEach(clearTimeout);
    unsubscribes.forEach((unsubscribe) => unsubscribe());
  };

  const later = (action: () => void, delay: number) => {
    const timer = setTimeout(() => { timers.delete(timer); action(); }, delay);
    timers.add(timer);
    return () => { clearTimeout(timer); timers.delete(timer); };
  };

  const publish = () => {
    const shown = parts.slice(0, shownCount);
    console.warn(`TEMPO aviso partes=${parts.length} n=${shown.reduce((sum, part) => sum + part.readings.length, 0)} completo=${hasOpenedAll && shownCount === parts.length}`);
    onReadings(shown.flatMap((part) => part.readings), shown.every((part) => part.isServerConfirmed), hasOpenedAll && shownCount === parts.length);
  };

  const hasShownAny = () => parts.slice(0, shownCount).some((part) => part.readings.length > 0);

  const proceed = (step: () => void) => {
    paused = null;
    // Uma lista vazia só prova que não há medição recente se veio do servidor.
    if (isAllWanted || (parts[0].isServerConfirmed && !hasShownAny())) step();
    else paused = step;
  };

  const show = (index: number) => {
    if (index >= shownCount) {
      const isComplete = hasOpenedAll && parts.every((part) => part.hasAnswer);
      const hidden = parts.slice(shownCount).reduce((total, part) => total + part.readings.length, 0);
      const visible = parts.slice(0, shownCount).reduce((total, part) => total + part.readings.length, 0);
      // Uma primeira parte vazia não quer dizer conta sem medições: espera as outras.
      if (!isComplete && (hidden === 0 || hidden < visible)) return;
      // A parte recém-aberta ainda não respondeu: contá-la daria a lista por completa antes da hora.
      shownCount = parts.filter((part) => part.hasAnswer).length;
    }
    publish();
    // A única recente pode ter sido excluída: a última medição passa a ser uma antiga.
    if (paused !== null) proceed(paused);
  };

  const openRest = () => open({ from: null, before: openedUntil });

  const openNext = () => {
    if (queue !== null) {
      open(queue.shift() ?? { from: null, before: openedUntil });
      return;
    }
    const giveUp = later(() => { queue = []; openRest(); }, OLDEST_WAIT_MS);
    findOldest().catch(() => null).then((oldest) => {
      if (isClosed || queue !== null) return;
      giveUp();
      queue = splitOlderHistory(oldest, openedUntil);
      openNext();
    });
  };

  function open(window: HistoryWindow): void {
    const index = parts.length;
    const part: Part = { readings: [], isServerConfirmed: false, hasAnswer: false };
    parts.push(part);
    const isLast = window.from === null;
    if (window.from !== null) openedUntil = window.from;
    hasOpenedAll = isLast;
    let hasMovedOn = isLast;
    let stopWaiting: (() => void) | undefined;

    unsubscribes.push(listen(window, (readings, isServerConfirmed) => {
      if (isClosed) return;
      part.readings = readings;
      part.isServerConfirmed = isServerConfirmed;
      part.hasAnswer = true;
      show(index);
      if (hasMovedOn) return;
      if (isServerConfirmed) {
        hasMovedOn = true;
        stopWaiting?.();
        paused = null;
        later(() => proceed(openNext), WINDOW_PAUSE_MS);
      } else {
        stopWaiting ??= later(() => {
          proceed(() => { hasMovedOn = true; openRest(); });
          if (paused !== null && index >= shownCount) {
            shownCount = parts.length;
            publish();
          }
        }, SERVER_PATIENCE_MS);
      }
    }, (error) => {
      if (isClosed) return;
      close();
      onError(error);
    }));
    // O erro pode chegar antes de `listen` devolver o cancelamento.
    if (isClosed) unsubscribes.at(-1)?.();
  }

  open({ from: openedUntil, before: null });
  return {
    close,
    loadAll: () => {
      isAllWanted = true;
      if (paused !== null && !isClosed) proceed(paused);
    },
  };
}
