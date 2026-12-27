import { useState } from 'react';

import { DEFAULT_SLOTS, enabledTimesOf, hasSameTimes, slotsFromReminderTimes, type ReminderSlot } from '@/lib/reminder-slots';

import type { ReminderSettings } from './reminders.repo';

interface UseReminderSlotsResult {
  slots: readonly ReminderSlot[];
  /** Vale na hora. Se a escolha for recusada, a tela continua mostrando o que está valendo. */
  editSlot: (index: number, change: Partial<Pick<ReminderSlot, 'enabled' | 'time'>>) => void;
}

/** Os três horários da tela, sempre iguais aos que valem, inclusive quando mudam em outro aparelho. */
export function useReminderSlots(
  settings: ReminderSettings | null,
  sessionEpoch: object | null,
  save: (reminderTimes: string[]) => boolean,
): UseReminderSlotsResult {
  // O que a pessoa montou lembra também o horário desligado, que o servidor não guarda.
  const [edited, setEdited] = useState<{ epoch: object | null; slots: ReminderSlot[] } | null>(null);
  const saved = settings === null ? DEFAULT_SLOTS
    : slotsFromReminderTimes(settings.reminderTimes, settings.notificationsEnabled);
  const slots = edited !== null && edited.epoch === sessionEpoch && hasSameTimes(edited.slots, saved) ? edited.slots : saved;

  function editSlot(index: number, change: Partial<Pick<ReminderSlot, 'enabled' | 'time'>>): void {
    const next = slots.map((slot, position) => (position === index ? { ...slot, ...change } : slot));
    if (save(enabledTimesOf(next))) setEdited({ epoch: sessionEpoch, slots: next });
  }

  return { slots, editSlot };
}
