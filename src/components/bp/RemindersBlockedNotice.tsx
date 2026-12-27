import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { InlineFeedback } from '@/components/ui/InlineFeedback';
import { Text } from '@/components/ui/Text';
import { BellIcon } from '@/components/ui/icons';

export interface RemindersBlockedNoticeProps {
  /** Rejeita com uma mensagem em português quando não consegue pedir a permissão. */
  onAllow: () => Promise<void>;
}

/** Os lembretes estão ligados na conta, mas neste aparelho nenhum vai tocar. */
export function RemindersBlockedNotice({ onAllow }: RemindersBlockedNoticeProps) {
  const [error, setError] = useState<string | null>(null);

  async function handleAllow(): Promise<void> {
    setError(null);
    try {
      await onAllow();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : null);
    }
  }

  return (
    <View className="gap-3">
      <Text variant="body">Seus lembretes não vão tocar: falta permitir as notificações do Aferi neste aparelho.</Text>
      <Button label="Permitir notificações" variant="secondary" icon={BellIcon} onPress={() => void handleAllow()} />
      {error ? <InlineFeedback tone="danger" message={error} /> : null}
    </View>
  );
}
