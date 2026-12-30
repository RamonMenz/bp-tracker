import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { VoiceReadingReview } from '@/components/bp/VoiceReadingReview';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { focusOnWebIfLost } from '@/components/ui/focusOnWeb';
import { useWebVoiceReview } from '@/features/assisted-entry/useWebVoiceReview.web';
import { prepareAssistedReadingWriter } from '@/features/readings/assisted-reading-writer';
import type { AssistedWriteContext } from '@/features/readings/confirmed-assisted-reading';
import type { FirstMeasurement } from '@/features/readings/useSecondMeasurementFlow';
import type { VoicePhase } from '@/services/recognition/voice-session';
import { WEB_VOICE_MESSAGES } from '@/services/recognition/web-voice.web';

const CAPTURE_STATUS: Partial<Record<VoicePhase, string>> = {
  checking: 'Verificando voz local…',
  preparing: 'Verificando o pacote local de português (Brasil)…',
  opening: 'Abrindo o microfone…',
  listening: 'Ouvindo. Diga uma única medição.',
  recognizing: 'Interpretando os valores…',
  closing: 'Liberando o microfone…',
};

export function VoiceRegistration({ getCurrentContext, onClose, onSaved }: {
  getCurrentContext: () => AssistedWriteContext;
  onClose: () => void;
  onSaved: (reading: FirstMeasurement) => void;
}) {
  const [confirmation] = useState(() => prepareAssistedReadingWriter(getCurrentContext));
  const { state, busy, start, finish, review } = useWebVoiceReview({
    mode: 'recognition',
    confirmation,
    onSaved,
    isCurrent: () => {
      const context = getCurrentContext();
      return context.uid !== null && context.hasConsent && context.persistenceEnabled;
    },
  });

  const root = useRef<View>(null);
  const mainAction = useRef<View>(null);
  const isReviewing = Boolean(review.state.draft || review.state.confirmed);
  // O cartão (ao abrir) e a revisão (ao chegar) ocupam o lugar da entrada, abaixo do formulário:
  // traz o topo para a tela, para o botão de fala e os campos não ficarem abaixo da dobra.
  useEffect(() => {
    const element = root.current as unknown as { scrollIntoView?: (options: ScrollIntoViewOptions) => void } | null;
    element?.scrollIntoView?.({ block: 'start' });
  }, [isReviewing]);
  // Cada etapa tira de cena, ou desativa, o botão que acabou de ser usado.
  useEffect(() => {
    focusOnWebIfLost(isReviewing ? root : mainAction);
  }, [isReviewing, state.phase, review.state.phase]);

  function cancel() {
    review.cancel();
    onClose();
  }

  if (isReviewing) {
    return <View ref={root} tabIndex={-1} role="group" aria-label="Revisar voz">
      <VoiceReadingReview review={{ ...review, cancel, cancelDisabled: review.state.phase === 'confirming' }} />
    </View>;
  }

  return (
    <View ref={root}>
      <Card className="gap-4">
        <Text variant="sectionHeader" accessibilityRole="header">Registrar por voz</Text>
        <Text>Diga uma medição em português, por exemplo, “doze por oito” ou “doze por oito, pulso setenta”. Confira os campos e confirme para salvar.</Text>
        {/* Linha de estado com altura reservada: começar, ouvir e interpretar não movem o botão. */}
        <View style={{ minHeight: 48, justifyContent: 'center' }}>
          {CAPTURE_STATUS[state.phase] ? <Text accessibilityLiveRegion="polite">{CAPTURE_STATUS[state.phase]}</Text> : null}
        </View>
        {state.issue ? <Text accessibilityRole="alert">{WEB_VOICE_MESSAGES[state.issue]}</Text> : null}
        {review.inputIssue ? <Text accessibilityRole="alert">{review.inputIssue}</Text> : null}
        {/* Com `key`: no mesmo botão, a ação nova só é ligada depois do texto novo, e o toque nesse intervalo se perdia. */}
        {state.phase === 'listening'
          ? <Button key="finish" ref={mainAction} label="Terminar fala" size="lg" onPress={finish} />
          : <Button key="start" ref={mainAction} label={state.phase === 'idle' ? 'Começar a falar' : 'Falar novamente'} size="lg" disabled={busy} onPress={start} />}
        <Button label="Cancelar" variant="ghost" onPress={cancel} />
      </Card>
    </View>
  );
}
