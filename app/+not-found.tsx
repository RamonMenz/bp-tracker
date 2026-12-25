import { useRouter } from 'expo-router';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';

/** Endereço que não existe: sem esta rota, o Expo Router mostra uma página de depuração em inglês. */
export default function NotFoundScreen() {
  const router = useRouter();

  return (
    <Screen contentContainerStyle={{ justifyContent: 'center' }}>
      <Card className="gap-3">
        <Text variant="title">Página não encontrada</Text>
        <Text variant="body">Este endereço não existe no app. Suas medições não foram afetadas.</Text>
        <Button label="Ir para o início" onPress={() => router.replace('/')} />
      </Card>
    </Screen>
  );
}
