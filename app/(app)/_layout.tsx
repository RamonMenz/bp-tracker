import { Tabs } from 'expo-router';
import { Platform, type ViewStyle } from 'react-native';

import { ClipboardListIcon, HeartPulseIcon, SettingsIcon } from '@/components/ui/icons';
import { TabBar } from '@/components/ui/TabBar';
import { usePreloadTrendLineChart } from '@/features/readings/useTrendLineChart';
import { colors } from '@/theme/colors';
import { useColorScheme } from '@/theme/useColorScheme';

/**
 * Na Web a aba inativa só fica atrás da ativa, e o Tab do teclado passaria pelos controles dela, invisíveis,
 * antes de chegar aos da tela aberta. `visibility` os tira do foco; `display: none` também tiraria, mas
 * perderia a posição da rolagem do Histórico. A propriedade é só do CSS, por isso não está em ViewStyle.
 */
const HIDDEN_ON_WEB = Platform.OS === 'web' ? ({ visibility: 'hidden' } as ViewStyle) : undefined;

export default function AppLayout() {
  usePreloadTrendLineChart();
  const palette = colors[useColorScheme()];

  return (
    <Tabs
      tabBar={props => <TabBar {...props} />}
      screenOptions={({ navigation }) => ({
        // Sem header do navegador: cada tela desenha o próprio título dentro do conteúdo, o que
        // evita a barra dupla (header + título) e dá a leitura de app nativo pedida no redesign.
        headerShown: false,
        sceneStyle: [{ backgroundColor: palette.bg }, navigation.isFocused() ? undefined : HIDDEN_ON_WEB],
      })}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Registrar',
          tabBarIcon: ({ color, size }) => <HeartPulseIcon color={color} size={size} strokeWidth={2.25} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'Histórico',
          tabBarIcon: ({ color, size }) => <ClipboardListIcon color={color} size={size} strokeWidth={2.25} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Ajustes',
          tabBarIcon: ({ color, size }) => <SettingsIcon color={color} size={size} strokeWidth={2.25} />,
        }}
      />
      {/* href: null tira a rota da barra de abas sem tirá-la do navegador — toda rota sob (app)/
          vira uma aba por padrão, e a edição é alcançada tocando uma linha do histórico, nunca
          por um quarto botão fixo na barra. */}
      <Tabs.Screen name="edit-reading/[id]" options={{ href: null }} />
    </Tabs>
  );
}
