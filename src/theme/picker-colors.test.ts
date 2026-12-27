import withPickerColors from '../../tools/with-picker-colors';

import { colors } from './colors';

it('o calendário e o relógio do Android usam a cor primária do app', () => {
  expect(withPickerColors.ACCENT).toEqual({ light: colors.light.primary, dark: colors.dark.primary });
});
