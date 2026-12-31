import { useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { ScrollView, TextInput, View } from 'react-native';

import { BpNumberInput } from '@/components/bp/BpNumberInput';
import { AppModal } from '@/components/ui/AppModal';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DialogBackdrop } from '@/components/ui/DialogBackdrop';
import { focusOnWeb } from '@/components/ui/focusOnWeb';
import { InlineFeedback } from '@/components/ui/InlineFeedback';
import { Text } from '@/components/ui/Text';
import { useRevealAboveKeyboard } from '@/components/ui/useRevealAboveKeyboard';
import { computeBpFieldErrors, isBpPairValid } from '@/features/readings/reading-field-errors';
import type { SecondMeasurementFields } from '@/features/readings/useSecondMeasurementFlow';
import { DIASTOLIC_MAX, DIASTOLIC_MIN, PULSE_MAX, PULSE_MIN, SYSTOLIC_MAX, SYSTOLIC_MIN } from '@/features/readings/reading.schema';

export interface SecondMeasurementDialogProps {
  visible: boolean;
  isSaving: boolean;
  /** Mensagem amigável já traduzida (useSecondMeasurementFlow.saveError) — nunca error.message
   *  cru (CLAUDE.md §4.3). */
  error: string | null;
  feedback?: ReactNode;
  values: SecondMeasurementFields;
  onChangeValues: (values: SecondMeasurementFields) => void;
  /** Os campos voltaram depois de a página recarregar (useSecondMeasurementFlow.isRestored). */
  isRestored?: boolean;
  onSubmit: (values: SecondMeasurementFields) => void;
  onCancel: () => void;
}

/** Scrim sobre a tela — mesmo tom de ConfirmDialog.tsx, para os dois pop-ups do app não divergirem. */

/**
 * Pop-up da SEGUNDA medição da sessão (protocolo AHA), no molde de `ConfirmDialog` — Card dentro
 * de um Modal transparente, com o mesmo scrim e o mesmo tratamento do botão físico "voltar" do
 * Android.
 *
 * Só os três campos numéricos: sem observação e sem seletor de horário, de propósito. A segunda
 * medição é uma confirmação rápida da primeira, e ela herda `note`/`measuredAt` do registro
 * original (é o mesmo documento que será atualizado com a média — ver
 * `useSecondMeasurementFlow.submitSecondMeasurement`). Repetir o formulário grande aqui pediria
 * ao usuário para redigitar contexto que já existe.
 *
 * Componente burro (CLAUDE.md §3.4): os campos moram em `useSecondMeasurementFlow`. Não salva, não
 * decide quando fechar e NÃO limpa os campos ao receber um `error` — depois de uma falha o
 * usuário precisa poder tocar "Salvar segunda medição" de novo sem redigitar nada. Quem consome
 * decide fechar ou manter aberto.
 */
export function SecondMeasurementDialog({
  visible,
  isSaving,
  error,
  feedback,
  values,
  onChangeValues,
  isRestored = false,
  onSubmit,
  onCancel,
}: SecondMeasurementDialogProps) {
  const { systolic, diastolic, pulse } = values;

  const diastolicRef = useRef<TextInput>(null);
  const pulseRef = useRef<TextInput>(null);
  const saveRef = useRef<View>(null);

  // Mesmas regras do formulário grande (reading-field-errors.ts), não uma segunda cópia delas.
  const fieldErrors = computeBpFieldErrors(values);

  // O pulso é opcional, mas, uma vez preenchido fora de faixa, trava o salvar do mesmo jeito que
  // os obrigatórios — seria rejeitado pelo schema Zod adiante de qualquer forma.
  const canSubmit = isBpPairValid(values, fieldErrors) && fieldErrors.pulse === null;

  const scrollRef = useRef<ScrollView>(null);
  const contentRef = useRef<View>(null);
  const area = useMemo(() => ({ scroll: scrollRef, content: contentRef }), []);
  useRevealAboveKeyboard(area, saveRef, canSubmit);

  const handlePastePair = (pastedSystolic: string, pastedDiastolic: string) => {
    onChangeValues({ ...values, systolic: pastedSystolic, diastolic: pastedDiastolic });
  };

  return (
    <AppModal
      visible={visible}
      aria-label="Segunda medição"
      transparent
      animationType="fade"
      // Botão físico "voltar" do Android: sem isto o pop-up vira uma armadilha na única plataforma
      // nativa do app. Cai na saída segura — a primeira medição já está salva de qualquer forma.
      onRequestClose={onCancel}
    >
      <DialogBackdrop>
        <Card accessibilityViewIsModal elevation="flat" className="w-full max-w-[420px]" style={{ maxHeight: '92%' }}>
          {/* Com zoom ou fonte ampliada o conteúdo passa da altura da tela: sem rolagem, os botões
              ficariam fora de alcance (CLAUDE.md §4.7). */}
          <ScrollView
            ref={scrollRef}
            innerViewRef={contentRef as RefObject<View>}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: 16 }}
          >
            <View className="gap-1">
              <Text variant="sectionHeader" accessibilityRole="header">Segunda medição</Text>
              <Text variant="caption">
                Digite os valores da nova leitura. A observação e o horário continuam sendo os da primeira
                medição.
              </Text>
              {isRestored ? (
                <Text variant="caption">A página recarregou. Os campos estão como você deixou; confira antes de salvar.</Text>
              ) : null}
            </View>

            <View className="flex-row flex-wrap items-start gap-3">
              <BpNumberInput
                label="Sistólica"
                unit="mmHg"
                value={systolic}
                onChangeText={(value) => onChangeValues({ ...values, systolic: value })}
                maxLength={3}
                min={SYSTOLIC_MIN}
                max={SYSTOLIC_MAX}
                errorMessage={fieldErrors.systolic ?? undefined}
                onDigitsComplete={() => diastolicRef.current?.focus()}
                onPastePair={handlePastePair}
                returnKeyType="next"
                onSubmitEditing={() => diastolicRef.current?.focus()}
              />
              <BpNumberInput
                ref={diastolicRef}
                label="Diastólica"
                unit="mmHg"
                value={diastolic}
                onChangeText={(value) => onChangeValues({ ...values, diastolic: value })}
                maxLength={3}
                min={DIASTOLIC_MIN}
                max={DIASTOLIC_MAX}
                errorMessage={fieldErrors.diastolic ?? undefined}
                onDigitsComplete={() => pulseRef.current?.focus()}
                onPastePair={handlePastePair}
                returnKeyType="next"
                onSubmitEditing={() => pulseRef.current?.focus()}
              />
            </View>

            {/* Pulso sozinho na linha, com a largura de um campo: alinhado à coluna da sistólica,
                para o par de cima continuar sendo o que puxa o olho. */}
            <View className="flex-row items-start gap-3">
              <BpNumberInput
                ref={pulseRef}
                label="Pulso"
                unit="bpm"
                value={pulse}
                onChangeText={(value) => onChangeValues({ ...values, pulse: value })}
                maxLength={3}
                min={PULSE_MIN}
                max={PULSE_MAX}
                errorMessage={fieldErrors.pulse ?? undefined}
                returnKeyType="done"
                onSubmitEditing={() => focusOnWeb(saveRef)}
              />
              {/* Coluna vazia só para o pulso não esticar pela largura toda — o BpNumberInput é
                  flex-1 e, sozinho, ficaria com o dobro da caixa dos campos de cima. */}
              <View className="flex-1" />
            </View>

            {error ? <InlineFeedback tone="danger" message={error} /> : null}
            {feedback}

            {/* Empilhado e em largura cheia, mesmo motivo de ConfirmDialog: com o texto ampliado
                (o app nunca desativa allowFontScaling — §4.7) os rótulos não cabem em meia linha. */}
            <View className="gap-3">
              <Button
                ref={saveRef}
                label="Salvar segunda medição"
                onPress={() => onSubmit(values)}
                loading={isSaving}
                disabled={!canSubmit}
              />
              <Button label="Cancelar" variant="ghost" onPress={onCancel} disabled={isSaving} />
            </View>
          </ScrollView>
        </Card>
      </DialogBackdrop>
    </AppModal>
  );
}
