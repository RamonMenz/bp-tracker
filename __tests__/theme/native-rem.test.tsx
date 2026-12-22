import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

import { render, screen } from '@testing-library/react-native';
import { cssInterop, rem, StyleSheet } from 'nativewind';
import { Text as RNText, TextInput, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Text } from '@/components/ui/Text';

// O Jest não passa pelo Metro. Usa o hook do NativeWind sem carregar o manifesto do Expo.
jest.mock('expo/metro-config', () => ({ getDefaultConfig: () => ({ resolver: {} }) }));
jest.mock('@expo/config', () => ({ getConfig: () => ({ exp: { userInterfaceStyle: 'automatic' } }) }));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { transformer } = require('../../metro.config.js');

beforeAll(async () => {
  // No Jest, o NativeWind deixa o registro dos componentes a cargo da suíte.
  cssInterop(View, { className: 'style' });
  cssInterop(RNText, { className: 'style' });
  cssInterop(TextInput, { className: 'style' });
  await transformer.getTransformOptions([], { dev: false, platform: 'android' }, async () => []);
  const compiled = readFileSync(join(transformer.cssInterop_outputDirectory, 'android.js'), 'utf8');
  // O cache do Metro contém uma expressão JavaScript com os dados que o bundle registra.
  StyleSheet.registerCompiled(runInNewContext(compiled));
});

it('resolve o rem do APK na escala Web do design', async () => {
  await render(<Card testID="card" className="gap-2.5" />);

  expect(screen.getByTestId('card')).toHaveStyle({
    borderRadius: 16,
    padding: 16,
    rowGap: 10,
    columnGap: 10,
  });
  expect(rem.get()).toBe(16);
});

it('preserva os tamanhos fixos do X4 no corpo, campo, rótulo e legenda', async () => {
  await render(
    <>
      <Text>Corpo</Text>
      <Field label="Rótulo" errorMessage="Legenda" />
    </>,
  );

  expect(screen.getByText('Corpo')).toHaveStyle({ fontSize: 16, lineHeight: 24 });
  expect(screen.getByLabelText('Rótulo')).toHaveStyle({ fontSize: 16, lineHeight: 24, minHeight: 52 });
  expect(screen.getByText('Rótulo')).toHaveStyle({ fontSize: 16 });
  expect(screen.getByText('Legenda')).toHaveStyle({ fontSize: 16 });
});
