import AsyncStorage from '@react-native-async-storage/async-storage';

import { logError } from '@/lib/logger';

/** Por aparelho, como os próprios avisos: quem usa dois celulares pode querer o segundo aviso em um só. */
const FOLLOW_UP_KEY = 'bp-tracker:reminder-follow-up';

/** Nunca rejeita: sem a preferência, vale o padrão, um aviso por horário. */
export async function readFollowUpPreference(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(FOLLOW_UP_KEY)) === 'true';
  } catch (error) {
    logError('reminders.readFollowUp', error);
    return false;
  }
}

export async function writeFollowUpPreference(isEnabled: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(FOLLOW_UP_KEY, String(isEnabled));
  } catch (error) {
    logError('reminders.writeFollowUp', error);
    throw new Error('Não foi possível guardar sua escolha. Tente novamente.');
  }
}
