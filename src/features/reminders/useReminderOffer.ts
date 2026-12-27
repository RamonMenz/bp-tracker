import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { DEFAULT_SLOTS, enabledTimesOf } from '@/lib/reminder-slots';

import { readReminderOfferDismissed, writeReminderOfferDismissed } from './reminder-offer.storage';
import { useReminderSettings } from './useReminderSettings';

export interface ReminderOffer {
  times: readonly string[];
  isSaving: boolean;
  error: string | null;
  accept: () => Promise<void>;
  dismiss: () => void;
}

/**
 * O convite para ligar os lembretes, ou `null`. Só para quem já mediu e nunca escolheu horários: quem pulou
 * a apresentação não saberia que eles existem, e quem os desligou já decidiu.
 */
export function useReminderOffer(hasReading: boolean): ReminderOffer | null {
  const { settings, toggleNotifications, isSaving, error } = useReminderSettings();
  const [isDismissed, setIsDismissed] = useState(true);
  const [hasTried, setHasTried] = useState(false);

  useEffect(() => {
    let isActive = true;
    void readReminderOfferDismissed().then((isStored) => {
      if (isActive) setIsDismissed(isStored);
    });
    return () => { isActive = false; };
  }, []);

  const hasNeverChosen = settings !== null && !settings.notificationsEnabled && settings.reminderTimes.length === 0;
  if (Platform.OS === 'web' || isDismissed || !hasReading || !hasNeverChosen) return null;

  const times = enabledTimesOf(DEFAULT_SLOTS);
  return {
    times,
    isSaving,
    error: hasTried ? error : null,
    accept: async () => {
      setHasTried(true);
      await toggleNotifications(true, times);
    },
    dismiss: () => {
      setIsDismissed(true);
      void writeReminderOfferDismissed();
    },
  };
}
