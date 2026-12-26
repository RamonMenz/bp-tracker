/** Os três horários de Ajustes. O servidor só guarda os ligados; o resto é reconstruído aqui. */
export interface ReminderSlot {
  id: 'morning' | 'afternoon' | 'evening';
  enabled: boolean;
  time: string;
}

export const DEFAULT_SLOTS: readonly ReminderSlot[] = [
  { id: 'morning', enabled: true, time: '08:00' },
  { id: 'afternoon', enabled: true, time: '14:00' },
  { id: 'evening', enabled: true, time: '20:00' },
];

function minuteOfDay(time: string): number {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}

/** Todas as formas de pôr `count` horários, em ordem, nas posições a partir de `from`. */
function placements(count: number, from = 0): number[][] {
  if (count === 0) return [[]];
  const result: number[][] = [];
  for (let first = from; first <= DEFAULT_SLOTS.length - count; first++) {
    for (const rest of placements(count - 1, first + 1)) result.push([first, ...rest]);
  }
  return result;
}

/**
 * Cada horário salvo volta ao período mais próximo, sem trocar a ordem. Pela simples posição, 14:00 e
 * 20:00 ocupariam manhã e tarde, e o horário desligado seria outro 20:00.
 */
export function slotsFromReminderTimes(reminderTimes: readonly string[], notificationsEnabled: boolean): ReminderSlot[] {
  // Quem nunca configurou vê os três prontos para usar. Com os avisos ligados, porém, a lista vazia
  // quer dizer que nada toca, e a tela não pode mostrar o contrário.
  if (reminderTimes.length === 0) {
    return DEFAULT_SLOTS.map((slot) => ({ ...slot, enabled: !notificationsEnabled }));
  }

  const times = [...reminderTimes].sort().slice(0, DEFAULT_SLOTS.length);
  const distance = (placement: number[]) => placement.reduce(
    (total, slot, index) => total + Math.abs(minuteOfDay(DEFAULT_SLOTS[slot].time) - minuteOfDay(times[index])), 0,
  );
  const best = placements(times.length).reduce((a, b) => (distance(b) < distance(a) ? b : a));

  return DEFAULT_SLOTS.map((slot, position) => {
    const index = best.indexOf(position);
    return index === -1 ? { ...slot, enabled: false } : { ...slot, enabled: true, time: times[index] };
  });
}

export function enabledTimesOf(slots: readonly ReminderSlot[]): string[] {
  return slots.filter((slot) => slot.enabled).map((slot) => slot.time).sort();
}

export function hasSameTimes(a: readonly ReminderSlot[], b: readonly ReminderSlot[]): boolean {
  return enabledTimesOf(a).join() === enabledTimesOf(b).join();
}
