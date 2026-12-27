import AsyncStorage from '@react-native-async-storage/async-storage';

import { logError } from '@/lib/logger';

const DISMISSED_KEY = 'bp-tracker:reminder-offer-dismissed';

/** Na dúvida, não oferece: insistir com quem já recusou é pior do que não convidar. */
export async function readReminderOfferDismissed(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(DISMISSED_KEY)) === 'true';
  } catch (error) {
    logError('reminders.readOffer', error);
    return true;
  }
}

export async function writeReminderOfferDismissed(): Promise<void> {
  try {
    await AsyncStorage.setItem(DISMISSED_KEY, 'true');
  } catch (error) {
    // Pior caso: o convite reaparece na próxima abertura.
    logError('reminders.writeOffer', error);
  }
}
