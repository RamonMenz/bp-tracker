import { useId } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { colors } from '@/theme/colors';
import { useColorScheme } from '@/theme/useColorScheme';

import { Text } from './Text';
import { invalidField } from './web-semantics';

export interface FieldProps extends TextInputProps {
  label: string;
  errorMessage?: string;
}

export function Field({ label, errorMessage, className, ...inputProps }: FieldProps) {
  const scheme = useColorScheme();
  const hasError = Boolean(errorMessage);
  const errorId = useId();

  return (
    <View className="gap-1.5">
      <Text variant="label">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        {...(hasError ? invalidField(errorId, errorMessage) : undefined)}
        // Deitado, o Android trocaria o app por um editor em branco, sem o rótulo do campo.
        disableFullscreenUI
        placeholderTextColor={colors[scheme].muted}
        className={[
          'min-h-[52px] rounded-2xl border bg-light-surface px-4 text-[16px] leading-[24px] text-light-text dark:bg-dark-surface dark:text-dark-text',
          hasError ? 'border-light-danger dark:border-dark-danger' : 'border-light-controlBorder dark:border-dark-controlBorder',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...inputProps}
      />
      {hasError ? (
        <Text nativeID={errorId} variant="caption" accessibilityRole="alert" color={colors[scheme].danger}>
          {errorMessage}
        </Text>
      ) : null}
    </View>
  );
}
