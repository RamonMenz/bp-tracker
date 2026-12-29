import { forwardRef, useEffect, useId, useState } from 'react';
import { Keyboard, Platform, TextInput, useWindowDimensions, View, type TextInputProps } from 'react-native';

import { Text } from '@/components/ui/Text';
import { invalidField } from '@/components/ui/web-semantics';
import { isUnfinishedNumber } from '@/features/readings/reading-field-errors';
import { usePastedReading } from '@/features/readings/usePastedReading';
import { colors } from '@/theme/colors';
import { useColorScheme } from '@/theme/useColorScheme';

export interface BpNumberInputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  maxLength: number;
  /** Faixa aceita: diz se o número digitado até aqui está errado ou só incompleto. */
  min: number;
  max: number;
  /** Reserva 148 dp úteis para três dígitos de 44 px ampliados a 200%. */
  reserveThreeDigits?: boolean;
  /** Unidade exibida sob o número — contexto clínico sem custar um toque a mais. */
  unit?: string;
  /** Disparado quando o texto atinge `maxLength` — usado para focar o próximo campo. */
  onDigitsComplete?: () => void;
  /** Na Web, recebe um par colado, como "120/80", para preencher os dois campos. */
  onPastePair?: (systolic: string, diastolic: string) => void;
  /** Aparece na hora, menos enquanto o número está sendo digitado e ainda pode ficar certo. */
  errorMessage?: string;
  returnKeyType?: TextInputProps['returnKeyType'];
  onSubmitEditing?: TextInputProps['onSubmitEditing'];
  editable?: boolean;
  autoComplete?: TextInputProps['autoComplete'];
}

/** Largura de "DIASTÓLICA" na fonte padrão: sem ela, a letra grande parte a palavra em duas linhas. */
const LABEL_WIDTH = 85;
const FIRST_ANDROID_WITH_KEYBOARD_INSETS = 30;
/** Sem digitar por este tempo, o número pela metade já pode ser acusado. */
const IDLE_MS = 4000;

/**
 * Campo numérico grande de pressão: rótulo, caixa tocável inteira e unidade.
 *
 * A caixa tem borda de 2dp cuja cor é o estado do campo — cinza em repouso, azul em foco,
 * vermelho em erro, com fundo levemente tingido no erro. A mensagem textual acompanha sempre:
 * a borda vermelha sozinha não comunicaria nada a quem não distingue a cor (CLAUDE.md §4.7).
 */
export const BpNumberInput = forwardRef<TextInput, BpNumberInputProps>(function BpNumberInput(
  { label, value, onChangeText, maxLength, min, max, reserveThreeDigits = false, unit, onDigitsComplete, onPastePair, errorMessage, returnKeyType, onSubmitEditing, editable = true, autoComplete },
  ref,
) {
  const scheme = useColorScheme();
  const palette = colors[scheme];
  const { fontScale } = useWindowDimensions();
  const [isFocused, setIsFocused] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const hasError = Boolean(errorMessage) && !(isTyping && isUnfinishedNumber(value, { min, max, maxLength }));
  const errorId = useId();

  const borderColor = hasError ? palette.danger : isFocused ? palette.primary : palette.controlBorder;

  // No Android, fechar o teclado não tira o foco do campo.
  useEffect(() => {
    if (!isTyping) return undefined;
    const stopTyping = () => setIsTyping(false);
    const subscription = Keyboard.addListener('keyboardDidHide', stopTyping);
    // Até o Android 10, esse aviso só chega quando a pessoa mexe de novo na tela.
    const isHideLate = Platform.OS === 'android' && Number(Platform.Version) < FIRST_ANDROID_WITH_KEYBOARD_INSETS;
    const idle = isHideLate ? setTimeout(stopTyping, IDLE_MS) : undefined;
    return () => {
      subscription.remove();
      clearTimeout(idle);
    };
  }, [isTyping, value]);

  function handleChangeText(text: string): void {
    setIsTyping(true);
    const digitsOnly = text.replace(/[^0-9]/g, '');
    onChangeText(digitsOnly);

    if (digitsOnly.length >= maxLength) {
      onDigitsComplete?.();
    }
  }

  usePastedReading(isFocused && editable, (pasted) => {
    if (pasted.kind === 'number') handleChangeText(pasted.value);
    else onPastePair?.(pasted.systolic, pasted.diastolic);
    return pasted.kind === 'number' || onPastePair !== undefined;
  });

  return (
    <View className="flex-1 gap-1.5" style={{ minWidth: Math.max(reserveThreeDigits ? 152 : 120, LABEL_WIDTH * fontScale) }}>
      <Text variant="label">{label}</Text>

      <View
        className="items-center justify-center rounded-2xl border-2 bg-light-surface pb-2 pt-3 dark:bg-dark-surface"
        style={{ borderColor, paddingHorizontal: reserveThreeDigits ? 0 : 8 }}
      >
        <TextInput
          ref={ref}
          value={value}
          onChangeText={handleChangeText}
          onFocus={() => setIsFocused(true)}
          onBlur={() => {
            setIsFocused(false);
            setIsTyping(false);
          }}
          keyboardType="number-pad"
          maxLength={maxLength}
          // O Android acha que um campo centralizado de uma linha tem conteúdo escondido ao lado e fica com o
          // gesto: arrastar com o dedo nele não rolava a página. `submitBehavior` mantém a tecla de avançar.
          multiline={Platform.OS === 'android'}
          submitBehavior="blurAndSubmit"
          // Deitado, o Android trocaria o app por um editor em branco, sem dizer qual número está sendo digitado.
          disableFullscreenUI
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          editable={editable}
          autoComplete={autoComplete}
          placeholder="—"
          placeholderTextColor={palette.numberPlaceholder}
          accessibilityLabel={label}
          {...(hasError ? invalidField(errorId, errorMessage) : undefined)}
          selectionColor={palette.numberSelection}
          className="w-full text-center text-[44px] font-bold text-light-text dark:text-dark-text"
          style={{ fontVariant: ['tabular-nums'] }}
        />
        {unit ? (
          <Text variant="caption" className="mt-0.5">
            {unit}
          </Text>
        ) : null}
      </View>

      {hasError ? (
        <Text nativeID={errorId} variant="caption" accessibilityRole="alert" color={palette.danger}>
          {errorMessage}
        </Text>
      ) : null}
    </View>
  );
});
