import { act, render } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { DateTimeField } from './DateTimeField.native';
import { applyWindowTheme } from './window-theme';

jest.mock('./window-theme', () => ({ applyWindowTheme: jest.fn(async () => undefined) }));

interface PickerProps {
  mode: string;
  value: Date;
  onValueChange: (event: unknown, date: Date) => void;
  onDismiss: () => void;
}

let mockPicker: PickerProps;
jest.mock('@react-native-community/datetimepicker', () => ({
  __esModule: true,
  default: (props: PickerProps) => { mockPicker = props; return null; },
}));

const VALUE = new Date(2026, 11, 25, 8, 0);
const onChange = jest.fn();
const onClose = jest.fn();
const choose = (date: Date) => act(() => mockPicker.onValueChange({}, date));

beforeEach(() => jest.clearAllMocks());
afterEach(() => jest.restoreAllMocks());

function renderField(os: 'android' | 'ios', mode: 'datetime' | 'date' | 'time' = 'datetime') {
  jest.replaceProperty(Platform, 'OS', os);
  return render(<DateTimeField value={VALUE} mode={mode} onChange={onChange} onClose={onClose} />);
}

describe('DateTimeField no Android', () => {
  it('data e hora: pede o dia, depois a hora, e só então entrega o valor', async () => {
    await renderField('android');
    expect(mockPicker.mode).toBe('date');

    await choose(new Date(2026, 11, 24, 8, 0));
    expect(mockPicker.mode).toBe('time');
    expect(mockPicker.value).toEqual(new Date(2026, 11, 24, 8, 0));
    expect(onChange).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();

    await choose(new Date(2026, 11, 24, 14, 5));
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 11, 24, 14, 5));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('só abre depois de pôr a tela no tema do app', async () => {
    let finish = () => {};
    jest.mocked(applyWindowTheme).mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
    const opened = mockPicker;
    await renderField('android');
    expect(mockPicker).toBe(opened);
    await act(async () => finish());
    expect(mockPicker).not.toBe(opened);
    expect(applyWindowTheme).toHaveBeenCalledWith(false);
  });

  it('cancelar a hora não muda nem o dia', async () => {
    await renderField('android');
    await choose(new Date(2026, 11, 24, 8, 0));
    await act(() => mockPicker.onDismiss());
    expect(onChange).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it.each(['date', 'time'] as const)('só %s: um diálogo basta', async (mode) => {
    await renderField('android', mode);
    expect(mockPicker.mode).toBe(mode);
    await choose(new Date(2026, 11, 24, 9, 30));
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 11, 24, 9, 30));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

it('no iOS a roda tem data e hora juntas e continua aberta', async () => {
  await renderField('ios');
  expect(mockPicker.mode).toBe('datetime');
  await choose(new Date(2026, 11, 24, 14, 5));
  expect(onChange).toHaveBeenCalledWith(new Date(2026, 11, 24, 14, 5));
  expect(onClose).not.toHaveBeenCalled();
});
