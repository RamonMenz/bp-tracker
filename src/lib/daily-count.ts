import type { Reading } from '@/types/models';

import { dayKey } from './datetime';

/** Objetivo do produto (CLAUDE.md, Visão Geral): medir a pressão três vezes ao dia. */
export const MEASUREMENTS_PER_DAY = 3;

const DAYS_IN_SUMMARY = 7;

export interface DailyCount {
  date: Date;
  count: number;
}

/**
 * Quantas medições há em cada um dos últimos sete dias, do mais antigo até hoje (inclusive).
 *
 * Conta documentos: uma sessão de duas leituras é uma medição só. O dia é o LOCAL do aparelho, a
 * mesma convenção do Histórico, e a contagem de dias é pelo calendário, não por blocos de 24 h —
 * dias de 23 ou 25 h (horário de verão) não deslocam o resultado.
 */
export function countLastSevenDays(readings: readonly Pick<Reading, 'measuredAt'>[], now: Date): DailyCount[] {
  const counts = new Map<string, number>();
  for (const { measuredAt } of readings) {
    const key = dayKey(measuredAt);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return Array.from({ length: DAYS_IN_SUMMARY }, (_, index) => {
    // Meio-dia: em alguns fusos a virada do horário de verão faz a meia-noite não existir.
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (DAYS_IN_SUMMARY - 1 - index), 12);
    return { date, count: counts.get(dayKey(date)) ?? 0 };
  });
}
