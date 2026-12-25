/** Quanto antes do horário uma medição ainda vale como a daquele lembrete. */
const COVERAGE_WINDOW_MS = 2 * 60 * 60 * 1000;

export interface CoveredReminder {
  /** Horário configurado, "HH:MM". */
  time: string;
  /** A ocorrência que não precisa mais avisar. */
  date: Date;
}

function occurrencesAround(times: readonly string[], measuredAt: Date): CoveredReminder[] {
  return times.flatMap((time) => {
    const [hour, minute] = time.split(':').map(Number);
    // Véspera e dia seguinte: um lembrete de 00:15 pode já estar coberto por uma medição de 23:30.
    return [-1, 0, 1].map((days) => ({
      time,
      date: new Date(measuredAt.getFullYear(), measuredAt.getMonth(), measuredAt.getDate() + days, hour, minute),
    }));
  });
}

/**
 * O próximo lembrete que uma medição recente já atendeu, ou `null`.
 *
 * Na dúvida, o aviso fica: um lembrete a mais incomoda, um a menos faz esquecer. Por isso a medição
 * só cobre o lembrete seguinte, só até duas horas antes, e só se ele estiver mais perto dela do que o
 * anterior — quem mede às 08:10, respondendo ao aviso das 08:00, ainda recebe o das 09:00.
 */
export function findCoveredReminder(
  times: readonly string[],
  measurements: readonly Date[],
  now: Date,
): CoveredReminder | null {
  for (const measuredAt of measurements) {
    const measured = measuredAt.getTime();
    if (measured > now.getTime() || now.getTime() - measured >= COVERAGE_WINDOW_MS) continue;

    const occurrences = occurrencesAround(times, measuredAt).sort((a, b) => a.date.getTime() - b.date.getTime());
    const next = occurrences.find(({ date }) => date.getTime() > measured);
    const previous = occurrences.filter(({ date }) => date.getTime() <= measured).at(-1);
    if (next === undefined || next.date.getTime() <= now.getTime()) continue;

    const untilNext = next.date.getTime() - measured;
    const sincePrevious = previous === undefined ? Infinity : measured - previous.date.getTime();
    if (untilNext <= COVERAGE_WINDOW_MS && untilNext < sincePrevious) return next;
  }
  return null;
}
