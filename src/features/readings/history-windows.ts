import { startOfDay } from '@/lib/datetime';

import type { ReadingListItem } from './readings.repo';

/**
 * O Histórico em partes, da mais nova para a mais antiga, trazidas conforme o usuário desce a tela.
 *
 * O Firestore processa tudo o que chega sem devolver o controle ao app, e a cada gravação confere de novo
 * tudo o que está sob escuta: com anos de medições de uma vez, o app congelava por segundos ao abrir e ao
 * salvar. Aqui cada parte é uma escuta própria, por período, e só abre quando alguém precisa dela.
 */
export interface HistoryWindow {
  /** Inclusivo; `null` na última parte, que vai até o começo do histórico. */
  from: Date | null;
  /** Exclusivo; `null` na primeira parte. */
  before: Date | null;
}

/**
 * O que falta antes da medição mais antiga da lista: nada; pode haver mais; ou pode haver mais, mas o
 * servidor não responde (elas chegam sozinhas quando ele voltar).
 */
export type OlderReadings = 'none' | 'more' | 'stalled';

export interface ReadingsSubscription {
  close: () => void;
  /** Traz a parte seguinte. Sem efeito enquanto a anterior está chegando ou quando não falta nada. */
  loadOlder: () => void;
}

export interface HistoryWindowsOptions<E> {
  now: Date;
  listen: (
    window: HistoryWindow,
    onList: (readings: ReadingListItem[], isServerConfirmed: boolean) => void,
    onError: (error: E) => void,
  ) => () => void;
  /** Data da medição mais nova antes de `before`, segundo o servidor; `null` se não houver. Espera a rede o quanto for preciso. */
  watchNewest: (before: Date, onFound: (newest: Date | null) => void, onError: (error: E) => void) => () => void;
  /** O mesmo, segundo o que está neste aparelho. Pode rejeitar. */
  newestOnDevice: (before: Date) => Promise<Date | null>;
  onReadings: (readings: ReadingListItem[], isServerConfirmed: boolean, older: OlderReadings) => void;
  onError: (error: E) => void;
}

/** O que a tela Registrar precisa, com folga para o gráfico de 30 dias. */
const RECENT_DAYS = 35;
const WINDOW_DAYS = 30;
/** Sem resposta do servidor nesse tempo, segue com o que está no aparelho. */
export const SERVER_PATIENCE_MS = 2000;

/** Volta dias de calendário: o corte é sempre à meia-noite, para nenhum dia ficar em duas partes. */
function daysBefore(date: Date, days: number): Date {
  const start = startOfDay(date);
  start.setDate(start.getDate() - days);
  return start;
}

interface Part {
  readings: ReadingListItem[];
  isServerConfirmed: boolean;
}

export function subscribeInWindows<E>(options: HistoryWindowsOptions<E>): ReadingsSubscription {
  const { now, listen, watchNewest, newestOnDevice, onReadings, onError } = options;
  /** As que já responderam. */
  const parts: Part[] = [];
  const cleanups = new Set<() => void>();
  let older: OlderReadings = 'more';
  let openedUntil = daysBefore(now, RECENT_DAYS);
  /** A última parte aberta já assentou: a seguinte pode vir. */
  let isSettled = false;
  let isWanted = false;
  /** Já se esperou por ele uma vez: até responder, os trechos do aparelho vêm sem nova espera. */
  let isServerSilent = false;
  let isClosed = false;

  const close = () => {
    isClosed = true;
    cleanups.forEach((cleanup) => cleanup());
  };

  const fail = (error: E) => {
    if (isClosed) return;
    close();
    onError(error);
  };

  const later = (action: () => void): (() => void) => {
    const cancel = () => { clearTimeout(timer); cleanups.delete(cancel); };
    const timer = setTimeout(() => { cancel(); isServerSilent = true; action(); }, isServerSilent ? 0 : SERVER_PATIENCE_MS);
    cleanups.add(cancel);
    return cancel;
  };

  /** O erro pode chegar antes de a escuta devolver o cancelamento. */
  const keep = (stop: () => void) => {
    if (isClosed) stop();
    else cleanups.add(stop);
  };

  const isEmpty = () => parts.every((part) => part.readings.length === 0);

  const publish = () => {
    // Uma lista vazia com partes por vir não prova que a conta está vazia.
    const isServerConfirmed = parts.every((part) => part.isServerConfirmed) && !(isEmpty() && older !== 'none');
    console.warn(`TEMPO aviso partes=${parts.length} n=${parts.reduce((sum, part) => sum + part.readings.length, 0)} servidor=${isServerConfirmed} ${older}`);
    onReadings(parts.flatMap((part) => part.readings), isServerConfirmed, older);
  };

  /** Sem nenhuma medição na lista, a parte seguinte vem sem ninguém pedir: a última medição é uma antiga. */
  const advance = () => {
    if (isClosed || !isSettled || older === 'none' || !(isWanted || isEmpty())) return;
    isSettled = false;
    isWanted = false;
    void openOlder(openedUntil);
  };

  async function openOlder(before: Date): Promise<void> {
    const onDevice = await newestOnDevice(before).catch(() => null);
    if (isClosed) return;
    const from = daysBefore(before, WINDOW_DAYS);
    if (onDevice !== null && onDevice >= from) {
      open({ from, before });
      return;
    }

    // Um mês ou mais sem nada: pula direto para onde há medições.
    let hasOpened = false;
    let stopWatching: (() => void) | undefined;
    const openFrom = (newest: Date | null) => {
      if (isClosed || hasOpened) return;
      hasOpened = true;
      cancelPatience();
      stopWatching?.();
      older = 'more';
      open({ from: newest === null ? null : daysBefore(newest, WINDOW_DAYS), before });
    };
    const cancelPatience = later(() => {
      if (onDevice !== null) {
        openFrom(onDevice);
        return;
      }
      older = 'stalled';
      publish();
    });
    stopWatching = watchNewest(before, openFrom, fail);
    if (hasOpened) stopWatching();
    else keep(stopWatching);
  }

  function open(window: HistoryWindow): void {
    if (window.from !== null) openedUntil = window.from;
    let part: Part | null = null;
    let hasSettled = false;
    let cancelPatience: (() => void) | undefined;
    const settle = () => {
      if (hasSettled) return;
      hasSettled = true;
      cancelPatience?.();
      isSettled = true;
    };

    keep(listen(window, (readings, isServerConfirmed) => {
      if (isClosed) return;
      if (part === null) {
        part = { readings, isServerConfirmed };
        parts.push(part);
        // O que foi pedido até aqui é esta parte.
        isWanted = false;
        if (window.from === null) older = 'none';
      } else {
        part.readings = readings;
        part.isServerConfirmed = isServerConfirmed;
      }
      publish();
      if (isServerConfirmed) {
        isServerSilent = false;
        settle();
      } else cancelPatience ??= later(() => { settle(); advance(); });
      advance();
    }, fail));
  }

  open({ from: openedUntil, before: null });
  return {
    close,
    loadOlder: () => {
      isWanted = true;
      advance();
    },
  };
}
