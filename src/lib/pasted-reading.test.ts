import { parsePastedReading } from './pasted-reading';

describe('parsePastedReading', () => {
  it.each(['130', ' 130 ', '130 mmHg', 'PA: 130', '\n130\n'])('lê o número de %j', (text) => {
    expect(parsePastedReading(text)).toEqual({ kind: 'number', value: '130' });
  });

  it.each(['120/80', ' 120 / 80 mmHg', '120x80', '120 X 80', '120 × 80', 'Pressão: 120 por 80.'])('lê o par de %j', (text) => {
    expect(parsePastedReading(text)).toEqual({ kind: 'pair', systolic: '120', diastolic: '80' });
  });

  it.each(['', 'abc', '1300', '5', '12/8', '36,5', '120/80 70', '120/80/70', '29/12/2026', '29/12 120/80', '1200/80'])(
    'não adivinha %j',
    (text) => expect(parsePastedReading(text)).toBeNull(),
  );
});
