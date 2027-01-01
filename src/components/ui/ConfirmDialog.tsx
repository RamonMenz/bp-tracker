import { useEffect, useRef } from 'react';
import { ScrollView, View } from 'react-native';

import { AppModal } from './AppModal';
import { Button } from './Button';
import { Card } from './Card';
import { DialogBackdrop } from './DialogBackdrop';
import { Text } from './Text';
import { focusOnWebIfLost } from './focusOnWeb';
import { useIsSettled } from './useIsSettled';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  /** Rótulo da ação que confirma. Sempre explícito ("Excluir", "Excluir definitivamente"): é ele
   *  que nomeia a consequência, não a cor do botão (CLAUDE.md §4.7). */
  confirmLabel: string;
  cancelLabel?: string;
  /** Pinta o confirmar com a paleta de perigo. Reforço visual do que o `confirmLabel` já diz. */
  isDestructive?: boolean;
  isBusy?: boolean;
  onConfirm: () => void;
  /** Ausente = diálogo de aviso: um botão só, que apenas dispensa (o "OK" do antigo Alert). */
  onCancel?: () => void;
}

/** Scrim sobre a tela — slate-900 translúcido, o mesmo tom da sombra dos cards. */

/**
 * Diálogo de confirmação sobre o `Modal` do React Native.
 *
 * Existe porque `Alert.alert` **não funciona na web**: o react-native-web o define como um método
 * vazio (`static alert() {}`), então nem o diálogo aparece nem o array de botões é lido — o
 * `onPress` da ação é descartado em silêncio. `Modal`, ao contrário, tem implementação real lá
 * (portal + trap de foco), e é a única primitiva que se comporta igual nas duas plataformas.
 *
 * Componente controlado: quem abre é quem fecha. Ele não guarda estado de visibilidade nem
 * dispara a ação sozinho — a tela decide o que fazer em `onConfirm`/`onCancel`.
 */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancelar',
  isDestructive = false,
  isBusy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  // Um toque duplo no botão que trouxe até aqui cairia nesta ação, às vezes no mesmo lugar da tela.
  const isSettled = useIsSettled(visible && isDestructive ? title : null);
  const cancelButton = useRef<View>(null);
  const confirmButton = useRef<View>(null);
  const hasCancel = onCancel !== undefined;

  // O mesmo diálogo troca de etapa, e o botão em uso pode ter sido desativado.
  useEffect(() => {
    if (visible && !isBusy) focusOnWebIfLost(hasCancel ? cancelButton : confirmButton);
  }, [visible, title, isBusy, hasCancel]);

  // Sem `onCancel` não há o que cancelar: o confirmar vira o "OK" que só dispensa o aviso.
  const handleDismiss = isBusy ? () => undefined : (onCancel ?? onConfirm);

  return (
    <AppModal
      visible={visible}
      aria-label={title}
      transparent
      animationType="fade"
      // Botão físico "voltar" do Android: sem isto o diálogo vira uma armadilha na única
      // plataforma nativa do app. Cai sempre na saída segura, nunca na ação destrutiva.
      onRequestClose={handleDismiss}
    >
      {/* Fundo sem toque para fechar, de propósito: reproduz o `cancelable: false` que o
          Alert.alert usava por padrão, para não dispensar por engano um aviso irreversível. */}
      <DialogBackdrop>
        <Card
          accessibilityViewIsModal
          accessibilityRole="alert"
          elevation="flat"
          className="w-full max-w-[420px]"
          style={{ maxHeight: '92%' }}
        >
          {/* Com zoom ou fonte ampliada o conteúdo passa da altura da tela: sem rolagem, os botões
              ficariam fora de alcance (CLAUDE.md §4.7). */}
          <ScrollView contentContainerStyle={{ gap: 8 }}>
            <Text variant="sectionHeader" accessibilityRole="header">{title}</Text>
            <Text variant="body">{message}</Text>

            {/* Empilhado e em largura cheia, não lado a lado: com o texto ampliado (o app nunca
                desativa allowFontScaling — §4.7) rótulos como "Excluir definitivamente" não cabem
                em meia linha. Cancelar vem PRIMEIRO por segurança: o trap de foco do
                react-native-web foca o primeiro descendente focável ao abrir, então a ação neutra
                é a que recebe o foco inicial — e a ordem de leitura bate com a ordem visual. */}
            <View className="mt-2 gap-3">
              {onCancel ? <Button ref={cancelButton} label={cancelLabel} variant="secondary" onPress={onCancel} /> : null}
              <Button
                ref={confirmButton}
                label={confirmLabel}
                variant={isDestructive ? 'destructive' : 'primary'}
                onPress={onConfirm}
                disabled={!isSettled}
                loading={isBusy}
              />
            </View>
          </ScrollView>
        </Card>
      </DialogBackdrop>
    </AppModal>
  );
}
