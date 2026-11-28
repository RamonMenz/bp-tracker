import type { AndroidVoicePorts } from './voice-capture-contract';
import { interpretFinalHypotheses, type VoiceHypothesesResult } from './voice-hypotheses';
import { createVoiceSessionWithResult, type VoiceState } from './voice-session';

export type { AndroidVoiceDiagnostic } from './voice-hypotheses';
export type { VoicePhase, VoiceState } from './voice-session';

export function createAndroidVoiceSession(ports: AndroidVoicePorts, onState: (state: VoiceState) => void,
  onFinal: (attemptId: number, final: VoiceHypothesesResult) => void) {
  return createVoiceSessionWithResult(ports, onState, interpretFinalHypotheses, onFinal);
}
