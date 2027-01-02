import { Tabs } from 'expo-router';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { TabBar } from './TabBar';

const renderTabs = (initialUrl = '/') => renderRouter({
  _layout: () => (
    <Tabs tabBar={props => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Registrar' }} />
      <Tabs.Screen name="history" options={{ title: 'Histórico' }} />
      <Tabs.Screen name="edit/[id]" options={{ href: null }} />
    </Tabs>
  ),
  index: () => <Text>Nova medição</Text>,
  history: () => <Text>Medições salvas</Text>,
  'edit/[id]': () => <Text>Corrigir</Text>,
}, { initialUrl });

test('a aba aberta é anunciada como selecionada', async () => {
  await renderTabs();
  expect(screen.getByRole('tab', { name: 'Registrar' })).toBeSelected();
  expect(screen.getByRole('tab', { name: 'Histórico' })).not.toBeSelected();
});

// Com o dedo na aba por mais de meio segundo, o toque comum não chega.
test.each(['press', 'longPress'])('%s numa aba a abre', async gesture => {
  await renderTabs();
  await fireEvent(screen.getByRole('tab', { name: 'Histórico' }), gesture);
  expect(screen.getByText('Medições salvas')).toBeOnTheScreen();
  expect(screen.getByRole('tab', { name: 'Histórico' })).toBeSelected();
});

test('a rota com href null não vira aba, nem quando está aberta', async () => {
  await renderTabs('/edit/1');
  expect(screen.getByText('Corrigir')).toBeOnTheScreen();
  expect(screen.getAllByRole('tab')).toHaveLength(2);
  for (const tab of screen.getAllByRole('tab')) expect(tab).not.toBeSelected();
});
