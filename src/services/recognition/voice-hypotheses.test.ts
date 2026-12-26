import { interpretFinalHypotheses } from './voice-hypotheses';

const interpret = (...hypotheses: string[]) => interpretFinalHypotheses({
  kind: 'transcript-hypotheses', final: true, locale: 'pt-BR', capturedAtMs: 0, hypotheses,
});

describe('consenso das hipóteses do reconhecedor', () => {
  it('grafias diferentes da mesma medição concordam', () => {
    const result = interpret('doze por oito', '12 por 8', '12/8', '12x8', '12 x 8');
    expect(result?.issue).toBeUndefined();
    expect(result?.value.candidates?.fields).toMatchObject({
      systolic: { status: 'candidate', value: 120 }, diastolic: { status: 'candidate', value: 80 }, pulse: { status: 'missing' },
    });
  });

  it('valores diferentes continuam recusados', () => {
    for (const other of ['12x9', '2x8', '12 por 8 com 70 batimentos', '']) {
      expect(interpret('12 por 8', other)).toMatchObject({ issue: 'ambiguous-result', value: { candidates: null } });
    }
  });
});
