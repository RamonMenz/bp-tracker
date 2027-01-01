import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { TextInput, View } from 'react-native';

import { DailyCountCard } from '@/components/bp/DailyCountCard';
import { LastReadingCard } from '@/components/bp/LastReadingCard';
import { ReadingForm } from '@/components/bp/ReadingForm';
import { ReadingSyncFeedback } from '@/components/bp/ReadingSyncFeedback';
import { ReminderOfferCard } from '@/components/bp/ReminderOfferCard';
import { RemindersBlockedNotice } from '@/components/bp/RemindersBlockedNotice';
import { SecondMeasurementCard } from '@/components/bp/SecondMeasurementCard';
import { Card } from '@/components/ui/Card';
import { Disclaimer } from '@/components/ui/Disclaimer';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { focusOnWebIfLost } from '@/components/ui/focusOnWeb';
import { useFocusAfterDialog } from '@/components/ui/useFocusAfterDialog';
import { useFocusOnArrival } from '@/components/ui/useFocusOnArrival';
import { focusTarget } from '@/components/ui/web-semantics';
import type { SessionReading } from '@/domain/session-average';
import { useSession } from '@/features/auth/useSession';
import { useReadingSyncStatus } from '@/features/readings/reading-sync-status';
import { useDailyCount } from '@/features/readings/useDailyCount';
import { useLastReading } from '@/features/readings/useLastReading';
import { useReadingForm } from '@/features/readings/useReadingForm';
import { useSecondMeasurementFlow, type SecondMeasurementFields } from '@/features/readings/useSecondMeasurementFlow';
import { useFocusFromReminder } from '@/features/reminders/useFocusFromReminder';
import { useReminderOffer } from '@/features/reminders/useReminderOffer';
import { useReminderSettings } from '@/features/reminders/useReminderSettings';
import { useSkipCoveredReminder } from '@/features/reminders/useSkipCoveredReminder';
import { PhotoEntry } from '@/screens/PhotoEntry';
import { VoiceEntry } from '@/screens/VoiceEntry';

export { ErrorScreen as ErrorBoundary } from '@/screens/ErrorScreen';

// Onboarding simples: o aviso aparece uma vez (no primeiro uso deste aparelho) e some ao ser
// dispensado — nunca mais bloqueia o caminho de registrar em ≤10s (CLAUDE.md §1).
const DISCLAIMER_DISMISSED_KEY = 'bp-tracker:disclaimer-dismissed';

export default function RecordScreen() {
  const { user, sessionEpoch } = useSession();
  const form = useReadingForm(undefined, user?.uid);
  const flow = useSecondMeasurementFlow(user?.uid);
  const isFocused = useIsFocused();
  const syncStatus = useReadingSyncStatus(sessionEpoch);
  const { lastReading, isLoading: isLastReadingLoading } = useLastReading();
  const dailyCount = useDailyCount();
  const reminderOffer = useReminderOffer(lastReading !== null);
  const { areRemindersBlocked, allowReminders } = useReminderSettings();
  useSkipCoveredReminder();

  const [showDisclaimer, setShowDisclaimer] = useState(false);

  const systolicRef = useRef<TextInput>(null);
  useFocusFromReminder(systolicRef);

  useEffect(() => {
    AsyncStorage.getItem(DISCLAIMER_DISMISSED_KEY)
      .then((value) => {
        if (value !== 'true') {
          setShowDisclaimer(true);
        }
      })
      .catch(() => {
        // Falha ao ler a preferência não deve travar o formulário — pior caso, o aviso reaparece.
      });
  }, []);

  function handleDismissDisclaimer(): void {
    setShowDisclaimer(false);
    AsyncStorage.setItem(DISCLAIMER_DISMISSED_KEY, 'true').catch(() => undefined);
  }

  /**
   * O retrato dos campos TEM que ser tirado antes do await: no modo criação, `useReadingForm`
   * limpa TODOS os campos assim que o submit dá certo — ler `form.systolic` (ou `form.note`) depois
   * do await pegaria valores já zerados. `readingId` e `measuredAt`, por outro lado, só existem
   * DEPOIS do submit (o id do Firestore e o instante gravado) — por isso o objeto completo só é
   * montado ao final, quando já se sabe que deu certo.
   */
  async function handleSubmit(): Promise<void> {
    const snapshot: SessionReading = {
      systolic: Number(form.systolic),
      diastolic: Number(form.diastolic),
      pulse: form.pulse === '' ? null : Number(form.pulse),
    };
    const note = form.note === '' ? null : form.note;

    const { success, readingId, measuredAt } = await form.submit();

    if (success && readingId !== null) {
      flow.handleReadingSaved({ ...snapshot, id: readingId, note, measuredAt });
    }
  }

  /** A segunda medição vem do pop-up, em string — o fluxo trabalha com números. */
  function handleSubmitSecondMeasurement(values: SecondMeasurementFields): void {
    void flow.submitSecondMeasurement({
      systolic: Number(values.systolic),
      diastolic: Number(values.diastolic),
      pulse: values.pulse === '' ? null : Number(values.pulse),
    });
  }

  // QUALQUER pop-up sobre o formulário tem que escondê-lo do leitor de tela: atrás do scrim o
  // bloco continua montado e navegável por gestos, então quem usa leitor de tela sairia do pop-up
  // sem perceber e passearia por um conteúdo que, para quem enxerga, está coberto (CLAUDE.md
  // §4.7). Os três estados não-idle (convite, 2ª leitura, resumo) são pop-ups agora, então
  // qualquer um deles esconde o formulário — não é mais um subconjunto de estados.
  // `accessibilityViewIsModal` do Card resolve isso só no iOS, e o app é Android + web.
  // gap-4 = tokens.spacing.lg, o mesmo espaçamento que o Screen já aplicava entre estes filhos.
  const isSecondMeasurementOpen = flow.state !== 'idle';
  const titleRef = useFocusAfterDialog(isSecondMeasurementOpen);
  useFocusOnArrival(titleRef, isFocused);

  return (
    <Screen>
      <View
        accessibilityElementsHidden={isSecondMeasurementOpen}
        importantForAccessibility={isSecondMeasurementOpen ? 'no-hide-descendants' : 'auto'}
        className="gap-4"
      >
        <View ref={titleRef} {...focusTarget()}>
          <Text variant="title">Registrar medição</Text>
        </View>

        {reminderOffer !== null ? (
          <ReminderOfferCard
            times={reminderOffer.times}
            isSaving={reminderOffer.isSaving}
            error={reminderOffer.error}
            onAccept={() => void reminderOffer.accept()}
            onDismiss={reminderOffer.dismiss}
          />
        ) : null}

        {/* Um cartão por vez acima do formulário: o aviso volta depois da resposta ao convite. */}
        {showDisclaimer && reminderOffer === null ? (
          <Card>
            <Disclaimer onDismiss={() => { handleDismissDisclaimer(); focusOnWebIfLost(titleRef); }} />
          </Card>
        ) : null}

        {areRemindersBlocked ? (
          <Card>
            <RemindersBlockedNotice onAllow={allowReminders} />
          </Card>
        ) : null}

        <ReadingForm
          form={form}
          title="Nova medição"
          submitLabel="Salvar medição"
          systolicRef={systolicRef}
          onSubmit={() => void handleSubmit()}
        />
        {!isSecondMeasurementOpen ? <ReadingSyncFeedback status={syncStatus} /> : null}
        {!isSecondMeasurementOpen ? <VoiceEntry onSaved={flow.handleReadingSaved} /> : null}
        {!isSecondMeasurementOpen ? <PhotoEntry onSaved={flow.handleReadingSaved} /> : null}
      </View>

      {/* Em 'idle' nada disto existe — o formulário continua sendo a primeira coisa da tela, e o
          caminho de registrar em ≤10s (CLAUDE.md §1) segue intacto para quem só quer uma medição.
          Nos outros três estados (offer, measuring, summary) o que sai daqui é sempre um pop-up,
          nunca um card no scroll da tela. Um Modal cobre o app inteiro: com outra aba aberta, ele
          espera a volta a Registrar. */}
      {flow.state !== 'idle' && isFocused ? (
        <SecondMeasurementCard
          state={flow.state}
          secondsRemaining={flow.secondsRemaining}
          average={flow.average}
          isSaving={flow.isSaving}
          saveError={flow.saveError}
          syncStatus={syncStatus}
          fields={flow.fields}
          onChangeFields={flow.setFields}
          isRestored={flow.isRestored}
          onAccept={flow.acceptSecondMeasurement}
          onSubmitSecondMeasurement={handleSubmitSecondMeasurement}
          onDecline={flow.decline}
          onDismissSummary={flow.dismissSummary}
        />
      ) : null}

      <LastReadingCard lastReading={lastReading} isLoading={isLastReadingLoading} />
      {dailyCount !== null ? <DailyCountCard days={dailyCount} /> : null}
    </Screen>
  );
}
