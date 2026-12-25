import AsyncStorage from '@react-native-async-storage/async-storage';
import { z } from 'zod';

import { logError } from '@/lib/logger';

import type { ReminderSettings } from './reminders.repo';

/**
 * Cópia das preferências no aparelho. No Android o cache do Firestore fica só em memória: sem esta
 * cópia, abrir o app sem rede deixaria os lembretes sem preferências, e fechá-lo perderia a mudança
 * que ainda não subiu.
 */
const REMINDER_SETTINGS_KEY = 'bp-tracker:reminder-settings';

const storedSchema = z.object({
  uid: z.string(),
  reminderTimes: z.array(z.string()),
  notificationsEnabled: z.boolean(),
  /** A mudança ainda não foi confirmada pelo servidor. */
  isPending: z.boolean(),
});

export interface StoredReminderSettings {
  settings: ReminderSettings;
  isPending: boolean;
}

/** Nunca rejeita: sem a cópia, valem as preferências do servidor, quando chegarem. */
export async function readStoredReminderSettings(uid: string): Promise<StoredReminderSettings | null> {
  try {
    const raw = await AsyncStorage.getItem(REMINDER_SETTINGS_KEY);
    if (raw === null) return null;
    const { uid: owner, isPending, ...settings } = storedSchema.parse(JSON.parse(raw));
    return owner === uid ? { settings, isPending } : null;
  } catch {
    // Sem o erro original: ele poderia levar o conteúdo guardado para o relatório.
    logError('reminders.readStored', new Error('Cópia local dos lembretes ilegível'));
    return null;
  }
}

/** Nunca rejeita: a cópia é um reforço, e a mudança segue para o servidor de qualquer forma. */
export async function storeReminderSettings(
  uid: string,
  settings: ReminderSettings,
  isPending: boolean,
): Promise<void> {
  try {
    await AsyncStorage.setItem(REMINDER_SETTINGS_KEY, JSON.stringify({ uid, ...settings, isPending }));
  } catch (error) {
    logError('reminders.store', error);
  }
}

/** Nunca rejeita: são só horários, e a sobra não pode impedir a exclusão da conta. */
export async function clearStoredReminderSettings(): Promise<void> {
  try {
    await AsyncStorage.removeItem(REMINDER_SETTINGS_KEY);
  } catch (error) {
    logError('reminders.clearStored', error);
  }
}
