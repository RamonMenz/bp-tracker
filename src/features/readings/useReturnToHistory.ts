import { useIsFocused, useRouter } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { BackHandler, Platform } from 'react-native';

/**
 * Sai da edição para o Histórico, de onde ela é aberta. O padrão entre abas é voltar a Registrar; por
 * isso o botão ou gesto Voltar do Android também passa por aqui enquanto a edição está na tela.
 */
export function useReturnToHistory(): () => void {
  const router = useRouter();
  const isFocused = useIsFocused();
  const returnToHistory = useCallback(() => router.navigate('/(app)/history'), [router]);

  useEffect(() => {
    // Na Web, o Voltar é o do navegador, e o BackHandler não existe.
    if (Platform.OS !== 'android' || !isFocused) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      returnToHistory();
      return true;
    });
    return () => subscription.remove();
  }, [isFocused, returnToHistory]);

  return returnToHistory;
}
