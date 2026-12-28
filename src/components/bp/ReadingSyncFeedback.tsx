import { InlineFeedback } from '@/components/ui/InlineFeedback';
import { Text } from '@/components/ui/Text';
import type { ReadingSyncStatus } from '@/features/readings/reading-sync-status';
import { formatShortDateTime } from '@/lib/datetime';

export function ReadingSyncFeedback({ status }: { status: ReadingSyncStatus }) {
  return <>
    {status.error ? <InlineFeedback tone="danger" message={status.error} /> : null}
    {status.pending > 0 ? (
      <Text variant="caption" accessibilityLiveRegion="polite" role="status">Pendente de sincronização</Text>
    ) : status.correctedAt !== null && !status.error ? (
      <InlineFeedback tone="success" message={`Medição salva como ${formatShortDateTime(status.correctedAt)}, porque o relógio deste aparelho parece adiantado. Acerte a data e a hora nos ajustes do aparelho.`} />
    ) : status.synchronized && !status.error ? (
      <Text variant="caption" accessibilityLiveRegion="polite" role="status">Medição sincronizada</Text>
    ) : null}
  </>;
}
