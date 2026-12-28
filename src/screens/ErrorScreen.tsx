import type { ErrorBoundaryProps } from 'expo-router';
import { useEffect } from 'react';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { logError } from '@/lib/logger';
import { reopenApp } from '@/services/reopenApp';

/**
 * No lugar da tela que falhou ao ser desenhada. Sem isto, o site ficaria em branco e o app Android fecharia.
 * O Expo Router a usa nas rotas que a exportam como `ErrorBoundary`; nas abas, as outras seguem funcionando.
 */
export function ErrorScreen({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => logError('app.render', error), [error]);

  return (
    <Screen contentContainerStyle={{ justifyContent: 'center' }}>
      <Card className="gap-3">
        <Text variant="title">Algo deu errado</Text>
        <Text variant="body" accessibilityRole="alert">
          Não foi possível mostrar esta tela. As medições já salvas não foram afetadas.
        </Text>
        <Button label="Tentar novamente" onPress={() => reopenApp(retry)} />
      </Card>
    </Screen>
  );
}
