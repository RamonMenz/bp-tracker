/** Num arquivo próprio para os testes trocarem: o Jest não executa `import()` nativo. */
export const loadLineChart = () => import('react-native-gifted-charts').then(({ LineChart }) => LineChart);
