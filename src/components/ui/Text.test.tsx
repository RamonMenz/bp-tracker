import { render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { Text } from './Text';

it.each([['android', 'polite'], ['web', undefined]] as const)('no %s, um alerta é lido sozinho pelo leitor de tela', async (os, liveRegion) => {
  jest.replaceProperty(Platform, 'OS', os);
  await render(<><Text accessibilityRole="alert">Erro</Text><Text>Comum</Text></>);

  expect(screen.getByText('Erro').props.accessibilityLiveRegion).toBe(liveRegion);
  expect(screen.getByText('Comum').props.accessibilityLiveRegion).toBeUndefined();
});
