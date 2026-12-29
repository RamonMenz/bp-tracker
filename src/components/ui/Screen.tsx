import { BottomTabBarHeightContext } from 'expo-router/js-tabs';
import { type Ref, type RefObject, useContext, useImperativeHandle, useMemo, useRef } from 'react';
import { Platform, ScrollView, type ScrollViewProps, type View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { tokens } from '@/theme/tokens';

import { KeyboardSpace } from './KeyboardSpace';
import { ScrollAreaContext } from './revealAboveKeyboard';
import { mainLandmark } from './web-semantics';

export interface ScreenProps extends ScrollViewProps {
  ref?: Ref<ScrollView>;
}

export function Screen({ children, contentContainerStyle, ref, ...props }: ScreenProps) {
  // Só a barra de abas reserva espaço para os botões do sistema; sem ela, eles cobririam o fim da tela.
  const isInsideTabs = useContext(BottomTabBarHeightContext) !== undefined;
  const scroll = useRef<ScrollView>(null);
  const content = useRef<View>(null);
  const area = useMemo(() => ({ scroll, content }), []);
  useImperativeHandle(ref, () => scroll.current as ScrollView, []);

  return (
    <SafeAreaView
      edges={isInsideTabs ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom']}
      className="flex-1 bg-light-bg dark:bg-dark-bg"
    >
      <KeyboardSpace
        {...mainLandmark()}
        style={{ flex: 1 }}
        // Também no Android: com a tela de borda a borda, que o Expo liga por padrão, o "resize" do
        // sistema não encolhe mais o app, e o teclado cobriria o campo em uso.
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
      >
        <ScrollView
          ref={scroll}
          innerViewRef={content as RefObject<View>}
          // "handled": sem isso, com o teclado aberto o primeiro toque em "Salvar" só fecha o
          // teclado e o botão precisa de um segundo toque — um toque a mais no caminho que o
          // CLAUDE.md §1 limita a 4.
          keyboardShouldPersistTaps="handled"
          // Na Web, qualquer rolagem conta como arrasto, até a que o navegador faz para mostrar o campo em
          // uso: o cursor saía do campo, e os dígitos seguintes se perdiam.
          keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'}
          contentContainerStyle={[
            tokens.page,
            { flexGrow: 1, padding: tokens.spacing.lg, gap: tokens.spacing.lg },
            contentContainerStyle,
          ]}
          {...props}
        >
          <ScrollAreaContext value={area}>{children}</ScrollAreaContext>
        </ScrollView>
      </KeyboardSpace>
    </SafeAreaView>
  );
}
