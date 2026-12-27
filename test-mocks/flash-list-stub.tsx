import { Fragment, type ComponentType, type ReactNode } from 'react';
import { View } from 'react-native';

/**
 * Substituto mínimo do FlashList para testes: mesmo contrato (data/renderItem/ListHeaderComponent
 * /keyExtractor), sem a dependência real — @shopify/flash-list publica um import ESM que o
 * transformIgnorePatterns do projeto não cobre (só há exceção para firebase/lucide-react-native,
 * ver jest.config.js).
 *
 * Vive num arquivo à parte (em vez de dentro do factory do jest.mock) porque o plugin do
 * NativeWind reescreve TODO React.createElement do arquivo que também contém JSX — incluindo o
 * de dentro do factory — e o jest-hoist proíbe um factory de referenciar esse helper injetado.
 */
interface FlashListStubProps<TItem> {
  data: readonly TItem[];
  renderItem: (info: { item: TItem; index: number }) => ReactNode;
  ListHeaderComponent?: ComponentType | ReactNode;
  ListFooterComponent?: ReactNode;
  /** No teste, soltar o toque na lista (`touchEnd`) equivale a chegar perto do fim dela. */
  onEndReached?: () => void;
  keyExtractor?: (item: TItem, index: number) => string;
}

export function FlashListStub<TItem>({ data, renderItem, ListHeaderComponent, ListFooterComponent, onEndReached, keyExtractor }: FlashListStubProps<TItem>) {
  const header =
    typeof ListHeaderComponent === 'function' ? <ListHeaderComponent /> : (ListHeaderComponent ?? null);

  return (
    <View testID="lista" onTouchEnd={onEndReached}>
      {header}
      {data.map((item, index) => (
        <Fragment key={keyExtractor ? keyExtractor(item, index) : index}>{renderItem({ item, index })}</Fragment>
      ))}
      {ListFooterComponent}
    </View>
  );
}
