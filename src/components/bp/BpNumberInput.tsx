import { forwardRef, useId, useState } from 'react';
import { Platform, TextInput, useWindowDimensions, View, type TextInputProps } from 'react-native';

import { Text } from '@/components/ui/Text';
import { invalidField } from '@/components/ui/web-semantics';
import { colors } from '@/theme/colors';
import { useColorScheme } from '@/theme/useColorScheme';

export interface BpNumberInputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  maxLength: number;
  /** Reserva 148 dp úteis para três dígitos de 44 px ampliados a 200%. */
  reserveThreeDigits?: boolean;
  /** Unidade exibida sob o número — contexto clínico sem custar um toque a mais. */
  unit?: string;
  /** Disparado quando o texto atinge `maxLength` — usado para focar o próximo campo. */
  onDigitsComplete?: () => void;
  errorMessage?: string;
  returnKeyType?: TextInputProps['returnKeyType'];
  onSubmitEditing?: TextInputProps['onSubmitEditing'];
  editable?: boolean;
  autoComplete?: TextInputProps['autoComplete'];
}

/** Largura de "DIASTÓLICA" na fonte padrão: sem ela, a letra grande parte a palavra em duas linhas. */
const LABEL_WIDTH = 85;

/**
 * Campo numérico grande de pressão: rótulo, caixa tocável inteira e unidade.
 *
 * A caixa tem borda de 2dp cuja cor é o estado do campo — cinza em repouso, azul em foco,
 * vermelho em erro, com fundo levemente tingido no erro. A mensagem textual acompanha sempre:
 * a borda vermelha sozinha não comunicaria nada a quem não distingue a cor (CLAUDE.md §4.7).
 */
export const BpNumberInput = forwardRef<TextInput, BpNumberInputProps>(function BpNumberInput(
  { label, value, onChangeText, maxLength, reserveThreeDigits = false, unit, onDigitsComplete, errorMessage, returnKeyType, onSubmitEditing, editable = true, autoComplete },
  ref,
) {
  const scheme = useColorScheme();
  const palette = colors[scheme];
  const { fontScale } = useWindowDimensions();
  const [isFocused, setIsFocused] = useState(false);
  const hasError = Boolean(errorMessage);
  const errorId = useId();

  const borderColor = hasError ? palette.danger : isFocused ? palette.primary : palette.controlBorder;

  function handleChangeText(text: string): void {
    const digitsOnly = text.replace(/[^0-9]/g, '');
    onChangeText(digitsOnly);

    if (digitsOnly.length >= maxLength) {
      onDigitsComplete?.();
    }
  }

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
          onBlur={() => setIsFocused(false)}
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
          {...(hasError ? invalidField(errorId) : undefined)}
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
