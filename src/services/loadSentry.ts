/** Num arquivo próprio para os testes trocarem: o Jest não executa `import()` nativo. */
export const loadSentry = () => import('@sentry/browser');
