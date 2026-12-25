import { Pressable, Switch, View } from 'react-native';

import { colors } from '@/theme/colors';
import { useColorScheme } from '@/theme/useColorScheme';

export interface ToggleProps {
  accessibilityLabel: string;
  accessibilityHint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}

/**
 * Liga/desliga. O Switch nativo mede menos que o alvo de toque mínimo de 48×48dp (CLAUDE.md §4.7), então
 * quem recebe o toque e a semântica de acessibilidade é o Pressable; o Switch só desenha o estado.
 *
 * O `pointerEvents="none"` precisa ficar numa View: no Android o Switch ignora essa propriedade, fica com
 * o toque para si e o botão não responde justamente no centro.
 */
export function Toggle({ accessibilityLabel, accessibilityHint, value, onChange, disabled = false }: ToggleProps) {
  const palette = colors[useColorScheme()];

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled, checked: value }}
      disabled={disabled}
      onPress={() => onChange(!value)}
      className="h-12 w-12 items-center justify-center"
    >
      <View pointerEvents="none">
        <Switch
          value={value}
          disabled={disabled}
          trackColor={{ false: palette.controlBorder, true: palette.primary }}
          thumbColor={value ? palette.switchThumbOn : palette.switchThumbOff}
          ios_backgroundColor={palette.controlBorder}
          importantForAccessibility="no-hide-descendants"
        />
      </View>
    </Pressable>
  );
}
