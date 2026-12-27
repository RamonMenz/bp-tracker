import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { canAndroidDelayReminders } from './localReminders';

/** Se o Android pode atrasar os avisos. Confere de novo quando a pessoa volta das configurações dele. */
export function useDelayedReminders(): boolean {
  const [canDelay, setCanDelay] = useState(canAndroidDelayReminders);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setCanDelay(canAndroidDelayReminders());
    });
    return () => subscription.remove();
  }, []);

  return canDelay;
}
