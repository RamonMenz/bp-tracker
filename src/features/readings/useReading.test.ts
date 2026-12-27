import { renderHook } from '@testing-library/react-native';

import { useReading } from './useReading';
import { useReadings, type ReadingListItem, type UseReadingsResult } from './useReadings';

jest.mock('./useReadings', () => ({ useReadings: jest.fn() }));

const loadOlder = jest.fn();
const readings = (...ids: string[]) => ids.map((id) => ({ id })) as ReadingListItem[];
function history(patch: Partial<UseReadingsResult>): void {
  jest.mocked(useReadings).mockReturnValue({ readings: [], isLoading: false, error: null, isServerConfirmed: true, older: 'more', loadOlder, ...patch });
}
beforeEach(() => jest.clearAllMocks());

test('procura a medição nos trechos mais antigos, um por vez, até achar', async () => {
  history({ readings: readings('a') });
  const { result, rerender } = await renderHook(() => useReading('c', true));
  expect(result.current).toMatchObject({ reading: undefined, isLoading: true });
  expect(loadOlder).toHaveBeenCalledTimes(1);

  history({ readings: readings('a', 'b') });
  await rerender({});
  expect(loadOlder).toHaveBeenCalledTimes(2);

  history({ readings: readings('a', 'b', 'c') });
  await rerender({});
  expect(result.current).toMatchObject({ reading: { id: 'c' }, isLoading: false });
  expect(loadOlder).toHaveBeenCalledTimes(2);
});

test('sem mais trechos, ela não existe', async () => {
  history({ readings: readings('a'), older: 'none' });
  const { result } = await renderHook(() => useReading('c', true));
  expect(result.current).toEqual({ reading: undefined, isLoading: false, error: null });
});

test('com a tela escondida, a medição excluída não faz o app baixar o histórico inteiro', async () => {
  history({ readings: readings('a') });
  await renderHook(() => useReading('excluída', false));
  expect(loadOlder).not.toHaveBeenCalled();
});
