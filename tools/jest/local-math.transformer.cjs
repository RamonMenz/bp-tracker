// Transform de TESTE, aplicado só aos dois módulos do leitor H-seg congelado
// (src/domain/seven-segment/decode-seven-segment.ts e image-ops.ts; ver jest.config.js).
//
// Diagnóstico (28/11/2026): dentro do contexto `vm` do Jest, cada consulta à global `Math` passa
// pelo interceptador do objeto global. Com 5 milhões de chamadas, foram 479 ms, contra 8 ms com
// `Math` numa variável local e 13 ms em Node puro. Os laços por pixel do H-seg chamam Math.max/min/
// round milhões de vezes, e uma decodificação custava ~5,5 s no Jest contra ~0,6 s em Node.
//
// Correção: antepor `var Math = globalThis.Math;` na MESMA linha 1. É o mesmo objeto, então a
// semântica é idêntica e as linhas não mudam. O arquivo-fonte e o algoritmo ficam intocados, e o
// bundle do app não passa por aqui. Fora isso, delega tudo ao babel-jest com as opções do jest-expo.
const babelJest = require('babel-jest').default;

const PREFIX = 'var Math = globalThis.Math; ';

module.exports = {
  createTransformer(options) {
    const inner = babelJest.createTransformer(options);
    return {
      canInstrument: inner.canInstrument,
      getCacheKey: (source, path, config) => inner.getCacheKey(PREFIX + source, path, config),
      process: (source, path, config) => inner.process(PREFIX + source, path, config),
      processAsync: (source, path, config) => inner.processAsync(PREFIX + source, path, config),
    };
  },
};
