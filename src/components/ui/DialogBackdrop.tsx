import { type ReactNode, useContext } from 'react';
import { View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { KeyboardSpace } from './KeyboardSpace';

export interface DialogBackdropProps {
  children: ReactNode;
}

/** Fundo escurecido que centraliza um pop-up entre o relógio e os botões do sistema. */
export function DialogBackdrop({ children }: DialogBackdropProps) {
  // No Android o pop-up ocupa a tela de borda a borda: sem isto, um cartão alto cobriria o relógio.
  const insets = useContext(SafeAreaInsetsContext);

  return (
    <View
      className="flex-1"
      style={{ paddingTop: insets?.top, paddingBottom: insets?.bottom, backgroundColor: 'rgba(15, 23, 42, 0.55)' }}
    >
      {/* O teclado não encolhe a janela do pop-up (ver Screen): sem isto, cobriria o campo em uso e o botão de salvar. */}
      <KeyboardSpace
        behavior="padding"
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}
      >
        {children}
      </KeyboardSpace>
    </View>
  );
}
