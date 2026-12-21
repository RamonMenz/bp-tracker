import { InlineFeedback } from '@/components/ui/InlineFeedback';
import { Text } from '@/components/ui/Text';
import type { ReadingSyncStatus } from '@/features/readings/reading-sync-status';

export function ReadingSyncFeedback({ status }: { status: ReadingSyncStatus }) {
  return <>
    {status.error ? <InlineFeedback tone="danger" message={status.error} /> : null}
    {status.pending > 0 ? (
      <Text variant="caption" accessibilityLiveRegion="polite" role="status">Pendente de sincronização</Text>
    ) : status.synchronized && !status.error ? (
      <Text variant="caption" accessibilityLiveRegion="polite" role="status">Medição sincronizada</Text>
    ) : null}
  </>;
}
