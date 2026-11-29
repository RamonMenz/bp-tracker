import { useState } from 'react';
import { View } from 'react-native';

import { CandidateReadingReview } from '@/components/bp/CandidateReadingReview';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { usePhotoHsegReview } from '@/features/assisted-entry/usePhotoHsegReview.web';
import { prepareAssistedReadingWriter } from '@/features/readings/assisted-reading-writer';
import type { AssistedWriteContext } from '@/features/readings/confirmed-assisted-reading';
import type { FirstMeasurement } from '@/features/readings/useSecondMeasurementFlow';
import { guideRect, PHOTO_HSEG_MESSAGES, type PhotoHsegPhase } from '@/services/recognition/web-photo-hseg.web';

const PHOTO_EXPERIMENTAL_LABEL = 'Fotografia (homologação, experimental)';

const STATUS: Record<PhotoHsegPhase, string> = {
  idle: 'Câmera desligada. Escolha o modelo do aparelho e abra a câmera.',
  permission: 'Aguardando a permissão de câmera…',
  ready: 'Encaixe as bordas do visor na guia e toque em Capturar.',
  reading: 'Lendo os valores…',
  closing: 'Liberando a câmera…',
  reviewing: 'Confira os valores abaixo.',
  cancelled: 'Tentativa cancelada. Nada foi salvo.',
  failed: 'Tentativa encerrada. Nada foi salvo.',
};

/** Registro por fotografia EXPERIMENTAL (homologação). Não é o motor definitivo do Aferi. */
export function PhotoRegistration({ getCurrentContext, onClose, onSaved }: {
  getCurrentContext: () => AssistedWriteContext;
  onClose: () => void;
  onSaved: (reading: FirstMeasurement) => void;
}) {
  const [confirmation] = useState(() => prepareAssistedReadingWriter(getCurrentContext));
  const { state, review, busy, device, devices, setDevice, attachVideo, start, capture, cancel, inputIssue } = usePhotoHsegReview({
    confirmation,
    onSaved,
    isCurrent: () => {
      const context = getCurrentContext();
      return context.uid !== null && context.hasConsent && context.persistenceEnabled;
    },
  });
  const [frame, setFrame] = useState({ width: 4, height: 3 });
  const guide = guideRect(frame.width, frame.height, device);
  const showVideo = state.phase === 'permission' || state.phase === 'ready';
  const isReviewing = Boolean(review.state.draft || review.state.confirmed);
  const percent = (value: number, total: number) => `${(100 * value) / total}%`;

  function close() {
    cancel();
    onClose();
  }

  return (
    <View className="gap-4">
      {/* O elemento de vídeo fica sempre montado: "Tirar outra fotografia" abre a câmera no mesmo toque. */}
      <div style={{ position: 'relative', width: '100%', aspectRatio: `${frame.width} / ${frame.height}`,
        display: showVideo ? 'block' : 'none', background: '#0F172A', borderRadius: 16, overflow: 'hidden' }}>
        <video ref={attachVideo} muted playsInline autoPlay aria-label="Prévia da câmera"
          onLoadedMetadata={event => setFrame({ width: event.currentTarget.videoWidth || 4, height: event.currentTarget.videoHeight || 3 })}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }} />
        <div aria-hidden style={{ position: 'absolute', left: percent(guide.x, frame.width), top: percent(guide.y, frame.height),
          width: percent(guide.width, frame.width), height: percent(guide.height, frame.height),
          border: '3px solid #FACC15', boxShadow: '0 0 0 9999px rgba(15,23,42,0.45)' }} />
      </div>
      {isReviewing ? <>
        <Text>{PHOTO_EXPERIMENTAL_LABEL}</Text>
        <CandidateReadingReview review={{ ...review, cancel: close }} />
      </> : (
        <Card className="gap-4">
          <Text variant="sectionHeader" accessibilityRole="header">Registrar por fotografia</Text>
          <Text>{PHOTO_EXPERIMENTAL_LABEL}</Text>
          <Text>Leitor experimental em homologação, não é o leitor definitivo do Aferi. Fotografe apenas o visor do aparelho.
            A imagem é lida neste navegador e descartada: nada é enviado nem guardado. Campos que não forem lidos com
            segurança ficam vazios. Confira os valores com o display e confirme para salvar.</Text>
          <Text>Modelo do aparelho (só os modelos com gabarito são lidos):</Text>
          <View className="gap-2" accessibilityRole="radiogroup" accessibilityLabel="Modelo do aparelho">
            {devices.map(option => <Button key={option.id} label={option.label} disabled={busy}
              variant={device === option.id ? 'primary' : 'secondary'} accessibilityRole="radio"
              accessibilityState={{ checked: device === option.id, disabled: busy }}
              onPress={() => setDevice(option.id)} />)}
          </View>
          <Text>Encaixe as bordas do visor (só a área dos números, sem a moldura) nas bordas da guia, de frente e sem reflexo.</Text>
          <Text accessibilityLiveRegion="polite">{STATUS[state.phase]}</Text>
          {state.issue && state.issue !== 'cancelled' ? <Text accessibilityRole="alert">{PHOTO_HSEG_MESSAGES[state.issue]}</Text> : null}
          {inputIssue ? <Text accessibilityRole="alert">{inputIssue}</Text> : null}
          {state.phase === 'ready'
            ? <Button label="Capturar" onPress={capture} />
            : <Button label="Abrir câmera" disabled={busy} loading={state.phase === 'permission' || state.phase === 'reading'}
                onPress={start} />}
          <Button label="Cancelar" variant="ghost" onPress={close} />
        </Card>
      )}
    </View>
  );
}
