import { render, screen } from '@testing-library/react-native';

import { Toggle } from './Toggle';

// O Jest não simula o toque nativo; a prova no Android é tools/e2e-android. Aqui fica a regra: quem
// recusa o toque é uma View, porque o Switch do Android ignora o próprio `pointerEvents`.
it('o desenho do interruptor deixa o toque para o botão', async () => {
  await render(<Toggle accessibilityLabel="Ativar" value onChange={jest.fn()} />);
  const [drawing] = screen.getByRole('switch', { name: 'Ativar' }).children;
  if (typeof drawing === 'string') throw new Error('esperava um elemento');
  expect(drawing.type).toBe('View');
  expect(drawing.props.pointerEvents).toBe('none');
});
