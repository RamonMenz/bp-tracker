import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, type RefObject } from 'react';
import type { TextInput } from 'react-native';

/** Tempo para a transição de tela terminar antes do foco. */
const FOCUS_DELAY_MS = 300;

/**
 * Quem tocou no lembrete quer registrar, não navegar: a tela abre com o cursor no campo. O toque
 * chega como parâmetro da rota, retirado depois de usado — a tela fica montada o dia todo, e com o
 * parâmetro ainda nela o lembrete seguinte não mudaria nada.
 */
export function useFocusFromReminder(field: RefObject<TextInput | null>): void {
  const { autoFocus } = useLocalSearchParams<{ autoFocus?: string }>();
  const router = useRouter();

  useEffect(() => {
    if (autoFocus !== 'systolic') return;
    const timeout = setTimeout(() => {
      // Já com foco desde o último uso, o campo ignoraria o pedido e o teclado não abriria.
      if (field.current?.isFocused()) field.current.blur();
      field.current?.focus();
      router.setParams({ autoFocus: undefined });
    }, FOCUS_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [autoFocus, field, router]);
}
