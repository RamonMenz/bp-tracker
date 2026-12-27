import { useLayoutEffect, useState } from 'react';
import { View } from 'react-native';

import { BpNumberInput } from '@/components/bp/BpNumberInput';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DateTimeField } from '@/components/ui/DateTimeField';
import { Field } from '@/components/ui/Field';
import { Text } from '@/components/ui/Text';
import { CheckIcon } from '@/components/ui/icons';
import type { CandidateField } from '@/domain/assisted-entry';
import type { CandidateReviewView } from '@/features/assisted-entry/useCandidateReview';
import {
  DIASTOLIC_MAX,
  DIASTOLIC_MIN,
  NOTE_MAX_LENGTH,
  PULSE_MAX,
  PULSE_MIN,
  SYSTOLIC_MAX,
  SYSTOLIC_MIN,
} from '@/features/readings/reading.schema';
import { formatShortDate, formatShortDateTime, formatTime } from '@/lib/datetime';

const REASONS: Record<Extract<CandidateField, { status: 'uncertain' }>['reason'], string> = {
  'ambiguous-label': 'associação ambígua ao campo',
  'mixed-scale': 'escala incerta',
  'multiple-pairs': 'mais de uma medição identificada',
  'unidentified-number': 'número sem associação segura',
  unreadable: 'leitura incompleta ou ilegível',
};
const LABELS = { systolic: 'Sistólica', diastolic: 'Diastólica', pulse: 'Pulso' };
const RANGES = {
  systolic: { min: SYSTOLIC_MIN, max: SYSTOLIC_MAX },
  diastolic: { min: DIASTOLIC_MIN, max: DIASTOLIC_MAX },
  pulse: { min: PULSE_MIN, max: PULSE_MAX },
};
const REVIEW_LABELS = { ...LABELS, note: 'Observação', measuredAt: 'Data e hora' };

export function CandidateReadingReview({ review, onDatePickerVisibilityChange, separateDateAndTime = false }: {
  review: CandidateReviewView;
  onDatePickerVisibilityChange?: (isOpen: boolean) => void;
  separateDateAndTime?: boolean;
}) {
  const [picker, setPicker] = useState<{ attempt: number; mode: 'date' | 'time' | 'datetime' } | null>(null);
  const { state, errors } = review;
  const draft = state.draft;
  const pickerMode = draft && picker?.attempt === state.attempt && state.phase !== 'confirming' ? picker.mode : null;
  const isDatePickerOpen = pickerMode !== null;
  useLayoutEffect(() => {
    if (!isDatePickerOpen || !onDatePickerVisibilityChange) return;
    onDatePickerVisibilityChange(true);
    return () => onDatePickerVisibilityChange(false);
  }, [isDatePickerOpen, onDatePickerVisibilityChange]);
  const isVoice = review.modality === 'voice';
  const issues = (['systolic', 'diastolic', 'pulse', 'note', 'measuredAt'] as const)
    .flatMap(key => errors[key] ? [`${REVIEW_LABELS[key]}: ${errors[key]}`] : []);
  const confirmationStatus = state.phase === 'confirming'
    ? 'Confirmação em andamento. Aguarde.'
    : review.canConfirm
      ? 'Confirmação disponível. Confira os valores antes de confirmar.'
      : `Confirmação indisponível. ${issues.join(' ') || 'Revise os campos antes de confirmar.'}`;
  const hints = Object.fromEntries((['systolic', 'diastolic', 'pulse'] as const).map(key => {
    const original = state.candidates?.fields[key];
    const corrected = draft !== null && original !== undefined
      && draft[key] !== (original.status === 'candidate' ? String(original.value) : '');
    const text = !original ? '' : corrected ? 'Campo editado para revisão.'
      : original.status === 'uncertain' ? `Incerto: ${REASONS[original.reason]}. Preencha ou corrija.`
        : original.status === 'missing' ? (key === 'pulse' ? 'Não identificado. Pulso é opcional.' : 'Não identificado. Preencha para confirmar.')
          : review.isSimulation ? 'Candidato sintético. Confira o valor.' : 'Candidato reconhecido. Confira o valor.';
    return [key, { text, needsAttention: !corrected && original !== undefined && original.status !== 'candidate',
      isPlainCandidate: !corrected && original?.status === 'candidate' }];
  })) as Record<'systolic' | 'diastolic' | 'pulse', { text: string; needsAttention: boolean; isPlainCandidate: boolean }>;
  /** Campos que precisam de ação, um por linha; os reconhecidos sem edição, juntos numa linha só. */
  function fieldStatusLines() {
    const keys = ['systolic', 'diastolic', 'pulse'] as const;
    const recognized = keys.filter(key => hints[key].isPlainCandidate);
    const lines: { key: string; text: string; needsAttention: boolean }[] = keys.filter(key => !hints[key].isPlainCandidate)
      .map(key => ({ key, text: `${LABELS[key]}: ${hints[key].text}`, needsAttention: hints[key].needsAttention }));
    if (recognized.length > 1) {
      const names = recognized.map(key => LABELS[key]);
      const joined = `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
      lines.push({ key: 'recognized', needsAttention: false,
        text: `${joined}: ${review.isSimulation ? 'candidatos sintéticos' : 'candidatos reconhecidos'}. Confira cada valor.` });
    } else if (recognized.length === 1) {
      lines.push({ key: recognized[0], text: `${LABELS[recognized[0]]}: ${hints[recognized[0]].text}`, needsAttention: false });
    }
    return lines;
  }
  function numberField(key: 'systolic' | 'diastolic' | 'pulse') {
    return <BpNumberInput key={key} label={LABELS[key]} unit={key === 'pulse' ? 'bpm' : 'mmHg'}
      value={draft?.[key] ?? ''} onChangeText={value => review.edit(key, value, state.attempt)} maxLength={3} {...RANGES[key]}
      editable={state.phase !== 'confirming'} autoComplete="off"
      errorMessage={errors[key]} />;
  }
  function togglePicker(mode: 'date' | 'time' | 'datetime') {
    setPicker(current => current?.attempt === state.attempt && current.mode === mode ? null : { attempt: state.attempt, mode });
  }
  return (
    <Card className="gap-4">
      <Text variant="sectionHeader" accessibilityRole="header">{isVoice ? 'Revisar voz' : 'Revisar fotografia'}</Text>
      {review.isSimulation ? <Text accessibilityRole="alert">Simulação com candidatos sintéticos. Nenhuma medição será salva.</Text> : null}
      {review.isPreviewOnly ? <Text accessibilityRole="alert">{review.previewNotice ?? 'Captura real em avaliação. Confirmação apenas em memória; sem gravação clínica.'}</Text> : null}
      {state.confirmed ? (
        <View className="gap-3" accessibilityLiveRegion="polite">
          <Text>{review.isSimulation || review.isPreviewOnly ? 'Confirmação demonstrada somente em memória.' : 'Medição salva após confirmação explícita.'}</Text>
          <Text>{state.confirmed.systolic} por {state.confirmed.diastolic} mmHg</Text>
          <Text>Pulso: {state.confirmed.pulse ?? 'Não informado'}</Text>
          <Text>{formatShortDateTime(state.confirmed.measuredAt)}</Text>
          {state.confirmed.note ? <Text>{state.confirmed.note}</Text> : null}
        </View>
      ) : draft && state.candidates ? (
        <>
          <Text>{isVoice ? 'Confira os valores reconhecidos antes de confirmar. Os campos estão em mmHg e bpm.' : 'Confira os valores com o display do aparelho antes de confirmar.'}</Text>
          {/* Sistólica e diastólica lado a lado, como no formulário manual e no visor do aparelho. */}
          <View className="flex-row flex-wrap items-start gap-3">
            {(['systolic', 'diastolic'] as const).map(key => numberField(key))}
          </View>
          <View className="flex-row flex-wrap items-start gap-3">
            {numberField('pulse')}
            <View className="min-w-[120px] flex-1" />
          </View>
          {/* Situação de cada campo em texto (nunca só pela cor), agrupada para não espremer as colunas. */}
          <View className="gap-1">
            {fieldStatusLines().map(line => (
              <Text key={line.key} accessibilityLiveRegion="polite"
                style={line.needsAttention ? { fontWeight: '600' } : undefined}>{line.text}</Text>
            ))}
          </View>
          <Field label="Observação" value={draft.note} maxLength={NOTE_MAX_LENGTH}
            editable={state.phase !== 'confirming'} autoComplete="off" autoCorrect={false} spellCheck={false}
            onChangeText={value => review.edit('note', value, state.attempt)} errorMessage={errors.note} multiline />
          {/* Juntos no mesmo View: na Web, o campo cobre o botão (ver DateTimeField.web). */}
          <View className="gap-3">
            <Button variant="secondary"
              label={separateDateAndTime ? `Data: ${formatShortDate(draft.measuredAt)}` : `Data e hora: ${formatShortDateTime(draft.measuredAt)}`}
              disabled={state.phase === 'confirming'}
              onPress={() => togglePicker(separateDateAndTime ? 'date' : 'datetime')} />
            {separateDateAndTime ? <Button variant="secondary" label={`Hora: ${formatTime(draft.measuredAt)}`}
              disabled={state.phase === 'confirming'} onPress={() => togglePicker('time')} /> : null}
            {pickerMode ? <DateTimeField value={draft.measuredAt} mode={pickerMode}
              maximumDate={pickerMode === 'time' ? undefined : new Date()}
              accessibilityLabel={`${pickerMode === 'date' ? 'Data' : pickerMode === 'time' ? 'Hora' : 'Data e hora'} da medição`}
              onChange={value => review.edit('measuredAt', value, state.attempt)}
              onClose={() => setPicker(null)} /> : null}
          </View>
          {errors.measuredAt ? <Text accessibilityRole="alert">{errors.measuredAt}</Text> : null}
          <Text accessible accessibilityLiveRegion="polite">{confirmationStatus}</Text>
          <Button size="lg" icon={CheckIcon}
            label={review.isSimulation ? "Confirmar simulação" : review.isPreviewOnly ? "Confirmar revisão em memória" : "Confirmar e salvar medição"} disabled={!review.canConfirm}
            accessibilityHint={review.canConfirm ? 'Confirma os valores revisados.' : confirmationStatus}
            loading={state.phase === 'confirming'} onPress={() => { setPicker(null); void review.confirm(); }} />
        </>
      ) : (
        <Text accessibilityLiveRegion="polite">{state.phase === 'cancelled'
          ? 'Revisão cancelada. Candidatos descartados.'
          : isVoice ? (review.isSimulation ? 'Aguardando transcrição final. O microfone não será aberto nesta demonstração.' : 'Aguardando transcrição final.') : review.isPreviewOnly ? 'Aguardando captura. Nenhuma medição será salva.' : 'Aguardando candidatos sintéticos. A câmera não será aberta.'}</Text>
      )}
      {review.confirmationError ? <Text accessibilityRole="alert">{review.confirmationError}</Text> : null}
      {/* Ações secundárias depois da primária, lado a lado quando cabem; nenhuma compete com Confirmar. */}
      <View className="flex-row flex-wrap gap-3">
        <Button className="min-w-[160px] flex-1"
          label={isVoice ? (review.isSimulation ? "Falar novamente (simulação)" : "Falar novamente") : review.isSimulation ? "Tirar outra fotografia (simulação)" : "Tirar outra fotografia"} variant="secondary" disabled={review.recaptureDisabled} onPress={() => {
            setPicker(null);
            review.recapture();
          }} />
        <Button className="min-w-[120px] flex-1" label="Cancelar" variant="ghost" disabled={review.cancelDisabled}
          onPress={() => { setPicker(null); review.cancel(); }} />
      </View>
    </Card>
  );
}
