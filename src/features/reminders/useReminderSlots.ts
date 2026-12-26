import { useState } from 'react';

import { DEFAULT_SLOTS, hasSameTimes, slotsFromReminderTimes, type ReminderSlot } from '@/lib/reminder-slots';

import type { ReminderSettings } from './reminders.repo';

interface Draft {
  epoch: object | null;
  slots: ReminderSlot[];
  isSaved: boolean;
}

interface UseReminderSlotsResult {
  slots: readonly ReminderSlot[];
  /** Há horários na tela que ainda não valem. */
  hasUnsavedTimes: boolean;
  editSlot: (index: number, change: Partial<Pick<ReminderSlot, 'enabled' | 'time'>>) => void;
  markSaved: () => void;
}

/** Horários em edição. Sem edição, a tela acompanha o que está salvo, inclusive o que muda em outro aparelho. */
export function useReminderSlots(settings: ReminderSettings | null, sessionEpoch: object | null): UseReminderSlotsResult {
  const [draft, setDraft] = useState<Draft | null>(null);
  const saved = settings === null ? DEFAULT_SLOTS
    : slotsFromReminderTimes(settings.reminderTimes, settings.notificationsEnabled);
  // Depois de salvo, o rascunho ainda lembra o horário desligado, que o servidor não guarda.
  const isDraftCurrent = draft !== null && draft.epoch === sessionEpoch && (!draft.isSaved || hasSameTimes(draft.slots, saved));
  const slots = isDraftCurrent ? draft.slots : saved;

  function editSlot(index: number, change: Partial<Pick<ReminderSlot, 'enabled' | 'time'>>): void {
    setDraft({
      epoch: sessionEpoch,
      slots: slots.map((slot, position) => (position === index ? { ...slot, ...change } : slot)),
      isSaved: false,
    });
  }

  return {
    slots,
    hasUnsavedTimes: isDraftCurrent && !draft.isSaved && !hasSameTimes(slots, saved),
    editSlot,
    markSaved: () => setDraft((current) => (current === null ? null : { ...current, isSaved: true })),
  };
}
