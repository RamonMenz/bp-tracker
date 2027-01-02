import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors } from '@/theme/colors';
import { tokens } from '@/theme/tokens';
import { useColorScheme } from '@/theme/useColorScheme';

import { Text } from './Text';

const ICON_SIZE = 24;

/**
 * Rótulos de 16 px que crescem com a letra do celular: quando as abas não cabem numa linha, passam para outra.
 * A barra pronta do navegador tem altura fixa e cortaria o texto. Aqui nada tem altura fixa, só mínima.
 */
export function TabBar({ state, descriptors, navigation, insets }: BottomTabBarProps) {
  const palette = colors[useColorScheme()];

  return (
    <View
      className="border-t border-light-border bg-light-surface dark:border-dark-border dark:bg-dark-surface"
      // Por fora das abas: a área segura as empurra para cima sem espremer o rótulo.
      style={{ paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }}
    >
      <View accessibilityRole="tablist" className="flex-row flex-wrap" style={tokens.page}>
        {state.routes.map(({ key, name, params }, index) => {
          const { title, tabBarIcon, tabBarItemStyle } = descriptors[key].options;
          // É assim que o `href: null` da rota chega até aqui.
          if (StyleSheet.flatten(tabBarItemStyle)?.display === 'none') return null;

          const isSelected = state.index === index;
          const color = isSelected ? palette.primary : palette.muted;

          const handlePress = () => {
            const { defaultPrevented } = navigation.emit({ type: 'tabPress', target: key, canPreventDefault: true });
            if (!isSelected && !defaultPrevented) navigation.navigate(name, params);
          };

          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              aria-selected={isSelected}
              onPress={handlePress}
              // No navegador do celular, sem isto o dedo parado abre o menu da página e o toque se perde.
              onLongPress={handlePress}
              android_ripple={{ borderless: true }}
              // A aba aberta tem também um traço em cima: a cor não é a única diferença.
              className={`min-h-[64px] min-w-[48px] grow items-center justify-center border-t-2 px-1 py-1 ${
                isSelected ? 'border-light-primary dark:border-dark-primary' : 'border-transparent'
              }`}
            >
              {tabBarIcon?.({ focused: isSelected, color, size: ICON_SIZE })}
              <Text color={color} className="text-center" style={{ fontWeight: tokens.fontWeight.semibold }}>
                {title}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
