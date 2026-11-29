# Leitor de sete segmentos — CANDIDATO, NÃO ADOTADO

**Situação:** candidato comparativo de laboratório, **fora da decisão técnica congelada**. **Não foi
adotado como motor final** e **aguarda decisão da orientadora** (P02, congelamento da decisão técnica;
P106, análise dos limites; P048, mudanças de escopo).

**Uso no produto (desde 28/11/2026): somente EXPERIMENTAL, em homologação.** Um único módulo do
produto pode importar este diretório: o adaptador Web da fotografia,
`src/services/recognition/web-photo-hseg.web.ts`. Ele fica atrás da flag
`EXPO_PUBLIC_WEB_PHOTO_ENABLED`, **desligada por padrão**, e é carregado sob demanda. Com a flag
ausente, o Metro troca a entrada por um stub e o leitor não entra no bundle. O motivo é permitir o
ensaio de homologação do próprio autor (fotografia real → revisão → confirmação explícita →
`source: 'photo'`), com o algoritmo **congelado** e sem alterá-lo. **Não** o adota como motor nem
altera a decisão congelada. Isso continua dependendo da orientadora. Detalhes, limites e roteiro em
[`docs/fotografia-produto.md`](../../../docs/fotografia-produto.md).

**Guarda:** `not-enabled.test.ts` mantém uma lista **explícita** de importadores permitidos (hoje só
o adaptador acima). Falha se qualquer arquivo de `app/` ou `native-modules/` citar este diretório ou
o adaptador, e se qualquer outro arquivo de `src/` importar este diretório. Ampliar a lista exige
registrar aqui a mudança e o motivo.

| Data | Mudança na lista | Motivo |
|---|---|---|
| 28/11/2026 | Vazia → `src/services/recognition/web-photo-hseg.web.ts` | Entrada experimental de homologação na Web, atrás de flag desligada ([`docs/fotografia-produto.md`](../../../docs/fotografia-produto.md)) |
| 28/11/2026 | Lista de **testes** que simulam o decodificador: vazia → `src/screens/PhotoEntry.web.test.tsx` | Os testes de fluxo da tela usam decodificador simulado, só via `jest.mock`/`jest.requireActual` (a guarda proíbe `import`). Três casos rotulados "DECODIFICAÇÃO REAL" mantêm o H-seg de verdade. Testes não entram no bundle |

**Tempo nos testes (Jest):** o contexto `vm` do Jest torna ~60x mais cara cada consulta à global
`Math`, usada milhões de vezes nos laços por pixel. Uma decodificação levava ~5,5 s no Jest contra
~0,6 s em Node, e o CI estourava o tempo. `jest.config.js` aplica a estes dois arquivos
(`decode-seven-segment.ts`, `image-ops.ts`) o transform de teste
`tools/jest/local-math.transformer.cjs`, que antepõe `var Math = globalThis.Math;` na linha 1. É o
mesmo objeto, então a semântica é idêntica, e a fonte e o algoritmo **não** mudam. Com ele, o tempo
volta ao de Node.

**O que é:** o porte em TypeScript puro (sem I/O, rede, DOM ou dependências) do H-seg v2
(`tools/lab-fotografia/hseg_v2.py`). Recebe um LCD **já retificado** em tons de cinza, cujo recorte
vem do guia de enquadramento, e o modelo do aparelho (`gtech` ou `generic`). Lê os três campos
por lógica pura. Na dúvida, o campo fica incerto e aparece vazio na revisão; o leitor nunca
completa, troca ou escolhe valores. `toCandidateSet` entrega o resultado no contrato da revisão; a
confirmação do usuário continua obrigatória antes de salvar.

**O que não está demonstrado:** os números conhecidos vêm de 20 fotos de um único autor, já vistas
durante o ajuste (**dentro da amostra**, não validação). Não houve teste em celular. Cada modelo de
aparelho exige um gabarito próprio. Detalhes, limites e o protocolo de validação com fotos novas
estão em [`docs/fotografia-lab.md`](../../../docs/fotografia-lab.md).
