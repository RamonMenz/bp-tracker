import { useMemo } from 'react';

import { endOfDay, startOfDay } from '@/lib/datetime';
import type { Reading } from '@/types/models';

import { useReadings } from './useReadings';
import { useToday } from './useToday';

export type TrendWindow = 7 | 30;

export interface TrendPoint {
  dateKey: string;
  label: string;
  averageSystolic: number;
  averageDiastolic: number;
}

/** Um dia do gráfico; sem medição, os valores são `null`. */
export interface TrendDay extends Omit<TrendPoint, 'averageSystolic' | 'averageDiastolic'> {
  averageSystolic: number | null;
  averageDiastolic: number | null;
}

export interface PeriodAverage {
  systolic: number;
  diastolic: number;
  readingCount: number;
}

type TrendReadingInput = Pick<Reading, 'measuredAt' | 'systolic' | 'diastolic'>;

function dayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function shortLabel(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}`;
}

function average(values: number[]): number {
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

/** As medições dos `windowDays` dias que terminam em `from` (inclusive). */
function readingsInWindow<T extends TrendReadingInput>(readings: readonly T[], windowDays: TrendWindow, from: Date): T[] {
  // A meia-noite é a do primeiro dia da janela: em alguns fusos, o horário de verão muda a de hoje.
  const firstDay = new Date(from);
  firstDay.setDate(firstDay.getDate() - (windowDays - 1));
  const windowStart = startOfDay(firstDay);
  return readings.filter(({ measuredAt }) => measuredAt >= windowStart && measuredAt <= from);
}

/** Média por medição, a mesma regra do relatório em PDF; `null` se não houver nenhuma no período. */
export function computePeriodAverage(
  readings: readonly TrendReadingInput[],
  windowDays: TrendWindow,
  from: Date,
): PeriodAverage | null {
  const included = readingsInWindow(readings, windowDays, from);
  if (included.length === 0) return null;
  return {
    systolic: average(included.map(({ systolic }) => systolic)),
    diastolic: average(included.map(({ diastolic }) => diastolic)),
    readingCount: included.length,
  };
}

/**
 * Média diária de sistólica/diastólica na janela de `windowDays` dias terminando em `from`
 * (inclusive). Pura e sem I/O — testável sem Firestore.
 *
 * Dias sem nenhuma medição não entram no resultado (sem preenchimento de lacuna). Chave de
 * agrupamento e ordenação usam o dia LOCAL do aparelho (não UTC) — a mesma convenção já usada no
 * agrupamento por dia do histórico, para não fatiar o dia errado perto da meia-noite.
 */
export function computeDailyTrend(
  readings: readonly TrendReadingInput[],
  windowDays: TrendWindow,
  from: Date = new Date(),
): TrendPoint[] {
  const groups = new Map<string, { systolic: number[]; diastolic: number[]; date: Date }>();

  for (const reading of readingsInWindow(readings, windowDays, from)) {
    const key = dayKey(reading.measuredAt);
    const group = groups.get(key);

    if (group === undefined) {
      groups.set(key, {
        systolic: [reading.systolic],
        diastolic: [reading.diastolic],
        date: reading.measuredAt,
      });
    } else {
      group.systolic.push(reading.systolic);
      group.diastolic.push(reading.diastolic);
    }
  }

  return [...groups.entries()]
    .sort(([keyA], [keyB]) => (keyA < keyB ? -1 : keyA > keyB ? 1 : 0))
    .map(([key, group]) => ({
      dateKey: key,
      label: shortLabel(group.date),
      averageSystolic: average(group.systolic),
      averageDiastolic: average(group.diastolic),
    }));
}

/**
 * Os dias sem medição também ocupam lugar no eixo: sem eles, uma semana parada parece um dia só.
 * Nenhum ponto é inventado. Sem medição no período, devolve uma lista vazia.
 */
export function fillTrendDays(points: readonly TrendPoint[], windowDays: TrendWindow, from: Date): TrendDay[] {
  if (points.length === 0) return [];
  const measured = new Map(points.map((point) => [point.dateKey, point]));

  return Array.from({ length: windowDays }, (_, index) => {
    // Meio-dia: em alguns fusos, o horário de verão pula a meia-noite.
    const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() - (windowDays - 1 - index), 12);
    const key = dayKey(date);
    return measured.get(key) ?? { dateKey: key, label: shortLabel(date), averageSystolic: null, averageDiastolic: null };
  });
}

export interface UseReadingsTrendResult {
  trend7d: TrendDay[];
  trend30d: TrendDay[];
  average7d: PeriodAverage | null;
  average30d: PeriodAverage | null;
  isLoading: boolean;
  error: string | null;
}

function trendDays(readings: readonly TrendReadingInput[], windowDays: TrendWindow, today: Date): TrendDay[] {
  const from = endOfDay(today);
  return fillTrendDays(computeDailyTrend(readings, windowDays, from), windowDays, from);
}

/** Deriva de useReadings — nenhum listener novo, reaproveita o mesmo isLoading/error. */
export function useReadingsTrend(options?: Parameters<typeof useReadings>[0]): UseReadingsTrendResult {
  const { readings, isLoading, error } = useReadings(options);

  const today = useToday();

  const trend7d = useMemo(() => trendDays(readings, 7, today), [readings, today]);
  const trend30d = useMemo(() => trendDays(readings, 30, today), [readings, today]);
  const average7d = useMemo(() => computePeriodAverage(readings, 7, endOfDay(today)), [readings, today]);
  const average30d = useMemo(() => computePeriodAverage(readings, 30, endOfDay(today)), [readings, today]);

  return { trend7d, trend30d, average7d, average30d, isLoading, error };
}
