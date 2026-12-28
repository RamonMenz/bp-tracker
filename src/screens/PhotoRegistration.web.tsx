import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { CandidateReadingReview } from '@/components/bp/CandidateReadingReview';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { focusOnWebIfLost } from '@/components/ui/focusOnWeb';
import { CheckIcon, ChevronDownIcon, SunIcon } from '@/components/ui/icons';
import { usePhotoHsegReview } from '@/features/assisted-entry/usePhotoHsegReview.web';
import { prepareAssistedReadingWriter } from '@/features/readings/assisted-reading-writer';
import type { AssistedWriteContext } from '@/features/readings/confirmed-assisted-reading';
import type { FirstMeasurement } from '@/features/readings/useSecondMeasurementFlow';
import { fitContain, rectToPercent, type Size } from '@/lib/viewfinder-geometry';
import { guideRect, PHOTO_HSEG_MESSAGES, type PhotoHsegPhase } from '@/services/recognition/web-photo-hseg.web';
import type { PhotoTorchIssue } from '@/services/recognition/web-photo-torch.web';
import { cameraColors, colors } from '@/theme/colors';
import { useColorScheme } from '@/theme/useColorScheme';

const PHOTO_EXPERIMENTAL_LABEL = 'Fotografia (homologação, experimental)';

const STATUS: Record<PhotoHsegPhase, string | null> = {
  idle: 'Câmera desligada. Escolha o modelo do aparelho e abra a câmera.',
  permission: 'Aguardando a permissão de câmera…',
  ready: 'Encaixe as bordas do visor na guia e toque em Capturar.',
  reading: 'Lendo os valores…',
  closing: 'Liberando a câmera…',
  reviewing: null,
  cancelled: 'Tentativa cancelada. Nada foi salvo.',
  failed: 'Tentativa encerrada. Nada foi salvo.',
};
const TORCH_MESSAGES: Record<PhotoTorchIssue, string> = {
  'torch-missing': 'Luz de apoio indisponível neste navegador.',
  'torch-apply-failed': 'Não foi possível ajustar a luz de apoio.',
};

// Visor em tela cheia, no padrão do app de câmera: sair no topo, quadro no meio, obturador embaixo
// (zona do polegar). Em paisagem baixa, os controles vão para a coluna da direita (abaixo de 420 px
// de altura, sem dica e modelo, que o estado e o cartão anterior já dão; em tela baixa, a dica sobre
// o visor também sai, para não cobrir a guia). Com fonte ou zoom grandes,
// o visor guarda 160 px e o diálogo rola por dentro, sem cortar o obturador. 100dvh acompanha
// a barra do navegador móvel; env(safe-area-inset-*) afasta os controles do entalhe e da barra de
// gestos. Sem animação própria; com movimento reduzido, nem o indicador de atividade gira.
const CAMERA_CSS = `
.aferi-cam{position:fixed;inset:0;z-index:1000;height:100vh;height:100dvh;background:${cameraColors.bg};display:grid;
  grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(160px,1fr) auto;overflow-y:auto;overscroll-behavior:contain}
.aferi-cam:focus{outline:none}
.aferi-cam-top{display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:max(8px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) 8px max(12px,env(safe-area-inset-left))}
.aferi-cam-viewer{position:relative;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden}
.aferi-cam-labels{flex:1 1 160px;min-width:0}
.aferi-cam-hint{position:absolute;top:12px;left:12px;right:12px;display:flex;justify-content:center;pointer-events:none}
.aferi-cam-side-hint{display:none}
.aferi-cam-bottom{display:flex;flex-direction:column;align-items:center;gap:12px;
  padding:12px max(16px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))}
.aferi-cam-status{width:100%;font-size:1rem;line-height:1.5;min-block-size:6rem;min-block-size:4lh;
  display:grid;align-content:center;text-align:center;overflow-wrap:anywhere}
.aferi-cam-actions{width:100%;display:grid;grid-template-columns:minmax(76px,1fr) 80px minmax(0,1fr);
  gap:3px;align-items:center}
.aferi-cam-torch{grid-column:1;justify-self:end;width:76px}
.aferi-cam-shutter{grid-column:2}
.aferi-cam-torch [role=button]:focus-visible{outline:3px solid ${cameraColors.guide};outline-offset:2px}
.aferi-cam-torch-icon{position:relative;display:flex}
.aferi-cam-torch-icon[data-off]::after{content:"";position:absolute;top:50%;left:-1px;width:22px;height:2px;
  background:${cameraColors.fg};box-shadow:0 -1px ${cameraColors.bg};transform:rotate(-45deg)}
@media (orientation:landscape) and (max-height:600px){
  .aferi-cam{grid-template-columns:minmax(0,1fr) minmax(200px,38%);grid-template-rows:auto minmax(0,1fr)}
  .aferi-cam-viewer{grid-column:1;grid-row:1 / span 2;padding-left:env(safe-area-inset-left)}
  .aferi-cam-top{grid-column:2;grid-row:1;flex-direction:column;align-items:stretch}
  .aferi-cam-labels{flex:0 0 auto}
  .aferi-cam-bottom{grid-column:2;grid-row:2;justify-content:center}
  .aferi-cam-hint{display:none}
  .aferi-cam-side-hint{display:block}
}
@media (orientation:landscape) and (max-height:420px){.aferi-cam-side-hint,.aferi-cam-model{display:none}}
@media (max-height:480px){.aferi-cam-hint{display:none}}
@media (prefers-reduced-motion:reduce){.aferi-cam *{animation:none!important;transition:none!important}}
`;
const ON_DARK = cameraColors.fg;
const CAMERA_HINT = 'Só a área dos números na guia amarela, sem a moldura. De frente e sem reflexo.';

/**
 * O visor vai para o <body>: dentro da home, cada View do react-native-web cria um contexto de
 * empilhamento e o conteúdo posterior da página seria pintado por cima do visor fixo. Sem <body>
 * (ambiente de teste com document simulado), fica no lugar; o comportamento é o mesmo.
 */
function inPageRoot(node: ReactNode) {
  const body = typeof document === 'undefined' ? null : (document as Partial<Document>).body;
  return body ? createPortal(node, body) : node;
}
const CAMERA_PHASES = new Set<PhotoHsegPhase>(['permission', 'ready', 'reading', 'closing']);

/** Registro por fotografia EXPERIMENTAL (homologação). Não é o motor definitivo do Aferi. */
export function PhotoRegistration({ getCurrentContext, onClose, onSaved }: {
  getCurrentContext: () => AssistedWriteContext;
  onClose: () => void;
  onSaved: (reading: FirstMeasurement) => void;
}) {
  const scheme = useColorScheme();
  const palette = colors[scheme];
  const [confirmation] = useState(() => prepareAssistedReadingWriter(getCurrentContext));
  const { state, review, busy, device, devices, setDevice, attachVideo, start, capture, cancel, toggleTorch, inputIssue } = usePhotoHsegReview({
    confirmation,
    onSaved,
    isCurrent: () => {
      const context = getCurrentContext();
      return context.uid !== null && context.hasConsent && context.persistenceEnabled;
    },
  });
  const [frame, setFrame] = useState({ width: 4, height: 3 });
  const [space, setSpace] = useState<Size | null>(null);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const guide = guideRect(frame.width, frame.height, device);
  const showVideo = CAMERA_PHASES.has(state.phase);
  const isReviewing = Boolean(review.state.draft || review.state.confirmed);
  const status = STATUS[state.phase];
  const deviceLabel = devices.find(option => option.id === device)?.label ?? '';
  // Sem medida do espaço (primeiro quadro, ou ambiente sem ResizeObserver), cai no enquadramento
  // anterior: largura total com a proporção do stream. Nos dois casos a caixa tem a proporção do
  // quadro, e a guia em percentuais continua apontando para a mesma região lida (guideRect).
  const box = space ? fitContain(space, frame) : null;
  const viewer = useRef<HTMLDivElement | null>(null);
  const dialog = useRef<HTMLDivElement | null>(null);
  const root = useRef<View>(null);
  const openCamera = useRef<View>(null);

  // Mede o espaço útil do visor (sistema externo: layout do navegador).
  useLayoutEffect(() => {
    const element = viewer.current;
    if (!showVideo || !element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSpace(current => current && current.width === width && current.height === height ? current : { width, height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [showVideo]);

  // Foco no visor ao abrir: o leitor de tela anuncia o diálogo e Esc/Tab ficam dentro dele.
  useEffect(() => {
    if (showVideo) dialog.current?.focus?.();
  }, [showVideo]);

  // Capturar se desativa durante a leitura, e a câmera some ao terminar: sem isto, Esc deixava de fechá-la
  // e a página ficava sem foco. Depois de uma tentativa, o foco vai para Abrir câmera.
  useEffect(() => {
    if (showVideo) focusOnWebIfLost(dialog);
    else focusOnWebIfLost(state.phase === 'idle' || isReviewing ? root : openCamera);
  }, [showVideo, isReviewing, state.phase, review.state.phase]);

  // O cartão (ao abrir) e a revisão (ao chegar) ocupam o lugar da entrada, no meio da página: traz
  // o topo para a tela, para o "Abrir câmera" e os campos não ficarem abaixo da dobra.
  useEffect(() => {
    const element = root.current as unknown as { scrollIntoView?: (options: ScrollIntoViewOptions) => void } | null;
    element?.scrollIntoView?.({ block: 'start' });
  }, [isReviewing]);

  function close() {
    cancel();
    onClose();
  }

  function handleDialogKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== 'Tab' || !dialog.current) return;
    const focusable = [...dialog.current.querySelectorAll<HTMLElement>('[tabindex="0"],button:not([disabled])')];
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const isShutterReady = state.phase === 'ready';
  const shutterBusy = state.phase === 'reading' || state.phase === 'closing';
  const torchStatus = state.torch?.status;
  const torchIssue = torchStatus === 'torch-missing' || torchStatus === 'torch-apply-failed' ? torchStatus : null;
  const isTorchOn = torchStatus === 'on';

  return (
    <View ref={root} tabIndex={-1} role="group" aria-label={isReviewing ? 'Revisar fotografia' : 'Registrar por fotografia'} className="gap-4">
      <style dangerouslySetInnerHTML={{ __html: CAMERA_CSS }} />
      {/* O elemento de vídeo fica sempre montado: "Tirar outra fotografia" abre a câmera no mesmo toque. */}
      {inPageRoot(<div ref={dialog} className="aferi-cam" role={showVideo ? 'dialog' : undefined} aria-modal={showVideo ? 'true' : undefined}
        aria-label={showVideo ? 'Câmera para fotografar o visor do aparelho' : undefined}
        tabIndex={-1} onKeyDown={handleDialogKeyDown} style={{ display: showVideo ? undefined : 'none' }}>
        {showVideo ? (
          <div className="aferi-cam-top">
            <Pressable accessibilityRole="button" accessibilityLabel="Cancelar" onPress={close}
              className="min-h-[48px] min-w-[48px] items-center justify-center rounded-2xl px-4"
              style={{ borderWidth: 1, borderColor: cameraColors.cancelBorder }}>
              <Text color={ON_DARK} style={{ fontWeight: '600' }}>Cancelar</Text>
            </Pressable>
            <div className="aferi-cam-labels">
              <Text color={ON_DARK}>{PHOTO_EXPERIMENTAL_LABEL}</Text>
              <div className="aferi-cam-model"><Text color={cameraColors.muted}>Modelo: {deviceLabel}</Text></div>
            </div>
            <div className="aferi-cam-side-hint"><Text color={cameraColors.muted}>{CAMERA_HINT}</Text></div>
          </div>
        ) : null}
        <div ref={viewer} className="aferi-cam-viewer">
          <div style={{ position: 'relative', background: cameraColors.bg, overflow: 'hidden',
            ...(box ? { width: box.width, height: box.height } : { width: '100%', aspectRatio: `${frame.width} / ${frame.height}` }) }}>
            <video ref={attachVideo} muted playsInline autoPlay aria-label="Prévia da câmera"
              onLoadedMetadata={event => setFrame({ width: event.currentTarget.videoWidth || 4, height: event.currentTarget.videoHeight || 3 })}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }} />
            <div aria-hidden style={{ position: 'absolute', ...rectToPercent(guide, frame),
              border: `3px solid ${cameraColors.guide}`, boxShadow: `0 0 0 9999px rgba(15,23,42,0.55), inset 0 0 0 1px ${cameraColors.guideInset}` }} />
          </div>
          {/* Instrução curta sobre o visor; em paisagem baixa vai para a coluna, para não cobrir a guia. */}
          {showVideo ? (
            <div className="aferi-cam-hint">
              <div style={{ background: cameraColors.hintBg, borderRadius: 16, padding: '8px 12px', maxWidth: 520 }}>
                <Text color={ON_DARK} className="text-center">{CAMERA_HINT}</Text>
              </div>
            </div>
          ) : null}
        </div>
        {showVideo ? (
          <div className="aferi-cam-bottom">
            <div className="aferi-cam-status">
              <Text color={ON_DARK} accessibilityLiveRegion="polite">
                {isShutterReady && torchIssue ? TORCH_MESSAGES[torchIssue] : status}
              </Text>
              {isShutterReady && torchIssue ? <Text color={ON_DARK}>Código: {torchIssue}</Text> : null}
            </div>
            <div className="aferi-cam-actions">
              {isShutterReady && state.torch ? <div className="aferi-cam-torch">
                <Pressable accessibilityRole="button"
                  accessibilityLabel={torchIssue ? 'Luz de apoio indisponível' : isTorchOn ? 'Desligar luz de apoio' : 'Ligar luz de apoio'}
                  accessibilityState={{ disabled: Boolean(torchIssue), busy: state.torch.isPending }}
                  onPress={toggleTorch}
                  style={{ width: '100%', minHeight: 56, alignItems: 'center', justifyContent: 'center', padding: 4,
                    borderRadius: 12, borderWidth: 1, borderColor: cameraColors.muted }}>
                  <div className="aferi-cam-torch-icon" data-off={isTorchOn ? undefined : ''} aria-hidden>
                    <SunIcon size={20} color={ON_DARK} />
                  </div>
                  <Text color={ON_DARK}>{torchIssue ? 'Luz' : isTorchOn ? 'Ligada' : 'Apagada'}</Text>
                </Pressable>
              </div> : null}
              <div className="aferi-cam-shutter">
                {isShutterReady || shutterBusy ? (
                  <Pressable accessibilityRole="button" accessibilityLabel="Capturar"
                    accessibilityState={{ disabled: !isShutterReady, busy: shutterBusy }} disabled={!isShutterReady}
                    onPress={capture}
                    style={{ width: 80, height: 80, borderRadius: 40, borderWidth: 4, borderColor: ON_DARK,
                      alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{ width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center',
                      backgroundColor: isShutterReady ? ON_DARK : cameraColors.shutterDisabled }}>
                      {shutterBusy ? <ActivityIndicator color={ON_DARK} /> : null}
                    </View>
                  </Pressable>
                ) : (
                  <View accessible={false} style={{ width: 80, height: 80, borderRadius: 40, borderWidth: 4, borderColor: cameraColors.shutterDisabled,
                    alignItems: 'center', justifyContent: 'center' }}>
                    <ActivityIndicator color={ON_DARK} />
                  </View>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>)}
      {isReviewing ? <View className="gap-2">
        <Text>{PHOTO_EXPERIMENTAL_LABEL}</Text>
        <CandidateReadingReview review={{ ...review, cancel: close }} />
      </View> : showVideo ? null : (
        <Card className="gap-4">
          <View className="gap-1">
            <Text variant="sectionHeader" accessibilityRole="header">Registrar por fotografia</Text>
            <Text>{PHOTO_EXPERIMENTAL_LABEL}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Como a fotografia é lida"
            aria-expanded={isPrivacyOpen} onPress={() => setIsPrivacyOpen(open => !open)}
            className="min-h-[48px] flex-row items-center justify-between gap-2">
            <Text className="flex-1">Lida neste navegador e descartada; nada é enviado. <Text color={palette.primary} style={{ fontWeight: '600' }}>Saiba mais</Text></Text>
            <ChevronDownIcon size={18} color={palette.muted} strokeWidth={2.25}
              style={{ transform: [{ rotate: isPrivacyOpen ? '180deg' : '0deg' }] }} />
          </Pressable>
          {isPrivacyOpen ? (
            <Text>Leitor experimental em homologação, não é o leitor definitivo do Aferi. Fotografe apenas o visor do aparelho.
              A imagem é lida neste navegador e descartada: nada é enviado nem guardado. Campos que não forem lidos com
              segurança ficam vazios. Confira os valores com o display e confirme para salvar.</Text>
          ) : null}
          <Text>Modelo do aparelho (só os modelos com gabarito são lidos):</Text>
          <View className="gap-2" accessibilityRole="radiogroup" accessibilityLabel="Modelo do aparelho">
            {/* Seleção por forma (ícone de check), não só por cor; a única ação primária é Abrir câmera. */}
            {devices.map(option => <Button key={option.id} label={option.label} disabled={busy}
              variant="secondary" icon={device === option.id ? CheckIcon : undefined} accessibilityRole="radio"
              aria-checked={device === option.id}
              onPress={() => setDevice(option.id)} />)}
          </View>
          {status ? <Text accessibilityLiveRegion="polite">{status}</Text> : null}
          {state.issue && state.issue !== 'cancelled' ? <Text accessibilityRole="alert">{PHOTO_HSEG_MESSAGES[state.issue]}</Text> : null}
          {torchIssue === 'torch-apply-failed' ? <Text accessibilityRole="alert">{TORCH_MESSAGES[torchIssue]} Código: {torchIssue}</Text> : null}
          {inputIssue ? <Text accessibilityRole="alert">{inputIssue}</Text> : null}
          <Button ref={openCamera} label="Abrir câmera" size="lg" disabled={busy} onPress={start} />
          <Button label="Cancelar" variant="ghost" onPress={close} />
        </Card>
      )}
    </View>
  );
}
