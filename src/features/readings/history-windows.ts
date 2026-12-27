import { startOfDay } from '@/lib/datetime';

import type { ReadingListItem } from './readings.repo';

/**
 * O Histórico em partes, da mais nova para a mais antiga.
 *
 * O Firestore processa tudo o que chega sem devolver o controle ao app: com anos de medições, o app
 * congelava por segundos em toda abertura, na hora de digitar. Aqui cada parte é uma escuta própria, por
 * período, e a seguinte só abre depois que a anterior respondeu, com uma pausa entre elas.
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

export interface HistoryWindowsOptions<E> {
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

export function subscribeInWindows<E>({ recentDays, now, listen, findOldest, onReadings, onError }: HistoryWindowsOptions<E>): () => void {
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

  const show = (index: number) => {
    if (index >= shownCount) {
      const isComplete = hasOpenedAll && parts.every((part) => part.hasAnswer);
      const hidden = parts.slice(shownCount).reduce((total, part) => total + part.readings.length, 0);
      const visible = parts.slice(0, shownCount).reduce((total, part) => total + part.readings.length, 0);
      // Uma primeira parte vazia não quer dizer conta sem medições: espera as outras.
      if (!isComplete && (hidden === 0 || hidden < visible)) return;
      shownCount = parts.length;
    }
    publish();
  };

  const openRest = () => open({ from: null, before: openedUntil });

  const openNext = () => {
    if (queue !== null) {
      open(queue.shift() ?? { from: null, before: openedUntil });
      return;
    }
    const giveUp = later(() => { queue = []; openRest(); }, SERVER_PATIENCE_MS);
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
        later(openNext, WINDOW_PAUSE_MS);
      } else {
        stopWaiting ??= later(() => { hasMovedOn = true; openRest(); }, SERVER_PATIENCE_MS);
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
  return close;
}
