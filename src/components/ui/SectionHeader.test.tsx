import { render, screen } from '@testing-library/react-native';

import { ClockIcon } from './icons';
import { SectionHeader } from './SectionHeader';

// §4.7: com letras grandes, até um título curto precisa de mais de uma linha.
test('o título nunca é cortado por limite de linhas', async () => {
  await render(<SectionHeader title="Última medição" icon={ClockIcon} />);

  expect(screen.getByText('Última medição').props.numberOfLines).toBeUndefined();
});
