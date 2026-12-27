const MINUTE_MS = 60 * 1000;
/** Quanto antes do horário uma medição ainda vale como a daquele lembrete. */
const COVERAGE_WINDOW_MS = 120 * MINUTE_MS;
export const FOLLOW_UP_MINUTES = 30;
const FOLLOW_UP_MS = FOLLOW_UP_MINUTES * MINUTE_MS;

const MINUTES_PER_DAY = 24 * 60;
const VALID_TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
/** Numeração do Android e do expo-notifications: 1 é domingo. */
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

export interface PlannedAlarm {
  /** Estável entre sincronizações, para restaurar a agenda sem duplicar avisos. */
  key: string;
  isFollowUp: boolean;
  /** Ausente: nenhum outro aviso virá para este horário. */
  hasFollowUp?: true;
  hour: number;
  minute: number;
  /** Ausente: todos os dias. */
  weekday?: number;
}

interface Occurrence {
  time: string;
  date: Date;
}

function minuteOfDay(time: string): number {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}

function occurrencesAround(times: readonly string[], measuredAt: Date): Occurrence[] {
  return times.flatMap((time) => {
    const [hour, minute] = time.split(':').map(Number);
    // Véspera e dia seguinte: um lembrete de 00:15 pode já estar atendido por uma medição de 23:30.
    return [-1, 0, 1].map((days) => ({
      time,
      date: new Date(measuredAt.getFullYear(), measuredAt.getMonth(), measuredAt.getDate() + days, hour, minute),
    }));
  });
}

/**
 * O lembrete a que uma medição responde, ou `null`.
 *
 * Na dúvida, o aviso fica: um lembrete a mais incomoda, um a menos faz esquecer. Por isso a medição só
 * atende o lembrete seguinte se ele estiver a até duas horas e mais perto dela do que o anterior — quem
 * mede às 08:10, respondendo ao aviso das 08:00, ainda recebe o das 09:00.
 */
function findAnsweredReminder(times: readonly string[], measuredAt: Date): Occurrence | null {
  const measured = measuredAt.getTime();
  const occurrences = occurrencesAround(times, measuredAt).sort((a, b) => a.date.getTime() - b.date.getTime());
  const next = occurrences.find(({ date }) => date.getTime() > measured);
  const previous = occurrences.filter(({ date }) => date.getTime() <= measured).at(-1);

  const untilNext = next === undefined ? Infinity : next.date.getTime() - measured;
  const sincePrevious = previous === undefined ? Infinity : measured - previous.date.getTime();
  if (next !== undefined && untilNext <= COVERAGE_WINDOW_MS && untilNext < sincePrevious) return next;
  return previous !== undefined && sincePrevious < FOLLOW_UP_MS ? previous : null;
}

/**
 * O gatilho diário não sabe pular um dia. O horário já atendido vira seis avisos semanais, um para cada
 * dia menos o da ocorrência pulada, e volta a ser diário na próxima sincronização depois que ela passa.
 * Se o app nunca mais for aberto, os avisos continuam: falta só aquele dia da semana.
 */
function repeat(alarm: PlannedAlarm, skipped: Date | undefined, now: Date): PlannedAlarm[] {
  if (skipped === undefined || skipped.getTime() <= now.getTime()) return [alarm];
  return WEEKDAYS.filter((weekday) => weekday !== skipped.getDay() + 1).map((weekday) => ({
    ...alarm,
    key: `${alarm.key}-${weekday}`,
    weekday,
  }));
}

/** O reforço seria só um segundo aviso junto do lembrete seguinte. */
function hasReminderBeforeFollowUp(times: readonly string[], time: string): boolean {
  return times.some((other) => {
    const distance = (minuteOfDay(other) - minuteOfDay(time) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
    return distance > 0 && distance <= FOLLOW_UP_MINUTES;
  });
}

/** Os avisos a deixar agendados no aparelho, sem os que uma medição recente já atendeu. */
export function planReminders(
  reminderTimes: readonly string[],
  measurements: readonly Date[],
  now: Date,
  { hasFollowUp = false }: { hasFollowUp?: boolean } = {},
): PlannedAlarm[] {
  const times = [...new Set(reminderTimes.filter((time) => VALID_TIME.test(time)))].sort();
  const answered = new Map<string, Date>();
  for (const measuredAt of measurements) {
    const age = now.getTime() - measuredAt.getTime();
    if (age < 0 || age >= COVERAGE_WINDOW_MS + FOLLOW_UP_MS) continue;
    const reminder = findAnsweredReminder(times, measuredAt);
    if (reminder === null) continue;
    const known = answered.get(reminder.time);
    if (known === undefined || known.getTime() < reminder.date.getTime()) answered.set(reminder.time, reminder.date);
  }

  return times.flatMap((time) => {
    const skipped = answered.get(time);
    const minutes = minuteOfDay(time);
    const isFollowedUp = hasFollowUp && !hasReminderBeforeFollowUp(times, time);
    const reminder = {
      key: time, isFollowUp: false, hasFollowUp: isFollowedUp || undefined, hour: Math.floor(minutes / 60), minute: minutes % 60,
    };
    const alarms = repeat(reminder, skipped, now);
    if (!isFollowedUp) return alarms;

    const later = (minutes + FOLLOW_UP_MINUTES) % MINUTES_PER_DAY;
    const followUp = { key: `${time}-again`, isFollowUp: true, hour: Math.floor(later / 60), minute: later % 60 };
    const skippedFollowUp = skipped && new Date(skipped.getTime() + FOLLOW_UP_MS);
    return [...alarms, ...repeat(followUp, skippedFollowUp, now)];
  });
}
