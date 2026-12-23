# Auditoria de dependências do Aferi — dezembro de 2026

**Data da coleta** 22/12/2026 UTC. **Base** `origin/staging` em `9e03077c3bc02e9549cd9a982db3c2de6b3f74f2`. **Ambiente** Node 24.19.0 e npm 11.9.0.

As prioridades são corrigir as transitivas com solução dentro das faixas atuais, tratar o desencontro de Node das Cloud Functions e acompanhar o Expo Router 57, cuja cadeia de decodificação de URLs tem um alerta alto e aparece no Web e no Android. No Web, os pacotes Sentry somam **1,18 MB** mapeados no JavaScript inicial. As árvores do app, das Functions e das PoCs foram analisadas a partir dos respectivos locks. As instalações e os exports ocorreram em uma cópia isolada com as versões fixadas pelos locks.

A classificação considera os manifests, os locks, os imports, a configuração de deploy e os mapas dos exports. A análise segue os critérios de compatibilidade e peso de [CLAUDE.md §4.1](../CLAUDE.md#41-mudanças-incrementais) e os cuidados de [§4.4](../CLAUDE.md#44-segurança). Os builds de diagnóstico usaram configuração fictícia e as flags de voz e fotografia desligadas. Nenhum dado de saúde, credencial ou projeto Firebase real fez parte da coleta. [Manifest da raiz](../package.json) · [Lock da raiz](../package-lock.json) · [Manifest das Functions](../functions/package.json) · [Lock das Functions](../functions/package-lock.json) · [Manifest das PoCs](../pocs/package.json) · [Lock das PoCs](../pocs/package-lock.json).

## 1. Segurança

`npm audit --include=dev --json` e `npm audit --omit=dev --json` consultaram o registry npm nos três diretórios. As seis execuções devolveram dados e código 1, correspondente aos achados. As contagens do npm incluem pacotes afetados por advisories próprios e por transitivas. Os totais dos três projetos têm sobreposição. A coluna de produção do npm descreve a árvore de instalação. A presença em runtime é avaliada abaixo. [Documentação do npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit/).

| Projeto | Escopo npm | Crítica | Alta | Moderada | Baixa | Info | Total |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Raiz | Completo | 4 | 41 | 37 | 0 | 0 | 82 |
| Raiz | `--omit=dev` | 3 | 25 | 14 | 0 | 0 | 42 |
| Functions | Completo | 4 | 4 | 15 | 0 | 0 | 23 |
| Functions | `--omit=dev` | 3 | 3 | 15 | 0 | 0 | 21 |
| PoCs | Completo | 1 | 14 | 10 | 0 | 0 | 25 |
| PoCs | `--omit=dev` | 1 | 14 | 5 | 0 | 0 | 20 |

As versões abaixo foram conferidas no registry e comparadas com os intervalos dos advisories e dos pacotes pais. Uma versão publicada que cabe na faixa é uma candidata para um PR futuro. A resolução conjunta, os testes com os patches e os builds nativos ficam para esse PR. **Sem correção compatível** significa que a correção encontrada exige sair da combinação suportada indicada na linha ou trocar uma dependência pai para a qual não foi confirmada uma versão compatível.

### Raiz — código distribuído

| Achado | Onde chega e impacto | Correção compatível com o SDK 57 |
| --- | --- | --- |
| **Alta** — `expo-router 57.0.8 → query-string 7.1.3 → decode-uri-component 0.2.2` | Código de navegação presente nos mapas Web e Android. A decodificação de URLs tem potencial para indisponibilidade no cliente. | **Sem correção compatível** na cadeia verificada. O Router 57.0.32 continua em `query-string ^7.1.3`, que requer `decode-uri-component ^0.2.2`. O primeiro decoder fora das faixas afetadas é 0.5.1. O audit sugere Router 58.1.1, de outro SDK. [GHSA-vcc3-ghjq-m6fr](https://github.com/advisories/GHSA-vcc3-ghjq-m6fr) · [GHSA-qr28-fpjm-wq7f](https://github.com/advisories/GHSA-qr28-fpjm-wq7f). |
| **Alta** — `zod 4.4.3` e `re2js 2.8.6` | Zod é usado nos schemas do app. RE2JS é transitivo do Firestore. Ambos aparecem no Web e Android. O alcance do código específico do advisory do RE2JS no Aferi ficou por confirmar. | Zod **4.6.6+** dentro de `^4.4.3` e RE2JS **2.8.7+** dentro de `^2.8.3`. A cópia separada de Zod 3.25.76 é da CLI, tratada abaixo. [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) · [GHSA-gg6h-894w-4m9c](https://github.com/advisories/GHSA-gg6h-894w-4m9c). |
| **Alta** — `nanoid 3.3.16` | A variante `non-secure` aparece na navegação Web e Android. O alerta envolve geradores personalizados com tamanho zero. O uso verificado é de identificadores internos de navegação. | **3.3.18+** na linha 3, dentro das faixas de Expo Router e PostCSS. [GHSA-2v37-7h3g-55p8](https://github.com/advisories/GHSA-2v37-7h3g-55p8). |
| **Moderada** — `semver 7.8.5` | A cópia de Reanimated está no JavaScript Web e Android. As demais cópias têm caminhos de build, testes e configuração. | **7.8.6+** na linha 7 e **6.3.2+** na linha 6, conforme cada pai. [GHSA-rfgr-cjwv-66j6](https://github.com/advisories/GHSA-rfgr-cjwv-66j6). |
| **Moderada** — `lucide-react-native → react-native-svg 15.15.4 → css-select 5.2.2 → css-what 6.2.2` | Lucide e SVG são usados no cliente. `css-select` e `css-what` ficaram fora dos mapas Web e Android, e a busca no app não encontrou importação direta do parser de seletores. | **Sem correção compatível** na cadeia verificada. `css-what` 8.1.0 está fora da faixa `^6.1.0` de `css-select` 5. A versão SVG recomendada pelo Expo e a 15.16.2 ainda pedem `css-select ^5.1.0`. [GHSA-2xp8-p559-r942](https://github.com/advisories/GHSA-2xp8-p559-r942) · [GHSA-4x64-245j-54h4](https://github.com/advisories/GHSA-4x64-245j-54h4) · [GHSA-9j36-46c5-8qff](https://github.com/advisories/GHSA-9j36-46c5-8qff). |
| **Alta** — `firebase 12.17.0 → @firebase/firestore 4.17.0 → @grpc/grpc-js 1.9.16` | O Firestore chega ao app pelas entradas Web e React Native. O gRPC indicado pelo audit é da entrada Node e ficou fora dos dois mapas. O npm propaga o alerta para `@firebase/firestore-compat`, RN Firebase App, App Check, Crashlytics e `@firebase/rules-unit-testing`. | **Sem correção compatível** na linha Firebase 12 verificada. Mesmo Firebase 12.19.0 mantém o gRPC da linha 1.9 via Firestore 4.17.2. O audit sugere Firebase 13.5.1, que usa gRPC `~1.14.7` via Firestore 4.21.0 (Node ≥24.12.0). RN Firebase App 26.4.2 ainda depende do Firebase 12.17.1 exato. A recomendação `@firebase/rules-unit-testing 6.0.0` para os testes também exige Firebase ^13 e Node ≥24.12.0. Validar os peers e a versão de Node antes de considerar a troca. A cópia de gRPC 1.14.4 do Firebase CLI aceita **1.14.5+** na mesma linha. [GHSA-m9gg-hp2v-232j](https://github.com/advisories/GHSA-m9gg-hp2v-232j) · [GHSA-f596-whhp-79r4](https://github.com/advisories/GHSA-f596-whhp-79r4). |

### Raiz — build, CLI e testes

Os três críticos da árvore `--omit=dev` da raiz ficaram fora dos mapas Web e Android. `cross-spawn` vem de subprocessos da CLI e da depuração, `shell-quote` de React DevTools e `websocket-driver` vem de `faye-websocket` em caminhos Node. O quarto crítico, `proxy-addr`, entra no audit completo pelo tooling Firebase da raiz. O deploy Web é uma SPA estática. [Deploy Web](../vercel.json) · [GHSA-w3gc-668g-rf8f](https://github.com/advisories/GHSA-w3gc-668g-rf8f) · [GHSA-pqg4-j6r4-53mv](https://github.com/advisories/GHSA-pqg4-j6r4-53mv) · [GHSA-pgmr-8h6h-x8vv](https://github.com/advisories/GHSA-pgmr-8h6h-x8vv) · [GHSA-jqcg-44mw-7w3h](https://github.com/advisories/GHSA-jqcg-44mw-7w3h).

| Grupo | Correção a avaliar em PR próprio |
| --- | --- |
| Críticas de CLI e depuração | `cross-spawn 7.1.1`, `shell-quote 1.11.0`, `websocket-driver 0.8.3` e `proxy-addr 2.0.8`, aceitos pelos intervalos dos pais observados. Priorizar também o ambiente de desenvolvimento Windows, ao qual se referem os avisos críticos de `cross-spawn`. |
| Expo, Metro, Babel e configuração nativa | Onde os intervalos permitem, avaliar `@xmldom/xmldom 0.8.15/0.9.12`, `brace-expansion 1.1.21/2.1.7/5.0.12` conforme a linha, `compression 1.8.2`, `js-yaml 3.15.2/4.3.2`, `node-forge 1.4.4`, `postcss-selector-parser 6.1.5`, `source-map-js 1.2.2`, `terser 5.51.3` e `ws 7.5.14/8.23.0`. O patch Expo **57.0.34** requer CLI **^57.0.35**, cujo manifesto já dispensa Zod 3, e traz pais que aceitam `glob 14.0.6`. Isso cobre parte dos caminhos de `glob`; a faixa do `minimatch` de `@expo/fingerprint 0.20.17` ainda exclui **11.0.8**. |
| Bloqueios do tooling do SDK 57 | **Sem correção compatível** no caminho verificado de `xcode → simple-plist → plist`. `xcode 4.0.0` ainda depende de `simple-plist ^1.3.1`, que pede `plist ^3.0.5`, abaixo da correção 5.0.1. O patch Expo 57.0.34 leva a config plugins 57.0.13, que aceita `xcode 4.0.0` sem a dependência de `uuid` presente no Xcode 3.0.1. O mesmo patch usa `@expo/metro ~56.0.2`, cuja versão 56.0.2 seleciona Metro 0.84.5, que retirou `image-size`. O audit chegou a sugerir Expo 52.0.49 para a cadeia do fingerprint. |
| Firebase CLI, emuladores e MCP | Candidatas dentro das faixas observadas incluem `@grpc/grpc-js 1.14.5`, `@hono/node-server 2.1.6`, `@modelcontextprotocol/sdk 1.32.0`, `body-parser 1.20.9/2.4.0`, `fast-uri 3.1.9`, `hono 4.13.16`, `ip-address 10.7.4`, `morgan 1.12.1`, `protobufjs 7.6.6` e `undici 6.29.1/8.12.2`. Firebase CLI 15.40.0 aceita `csv-parse 7.0.2`, `glob 14.0.6` e `stream-json ^3.7.0`. Ainda há caminhos a rever, como `qs 6.16.1` preso por Express 4, `basic-ftp 6.2.4` via `get-uri`, `@opentelemetry/core 2.8.0` via Pub/Sub, `uuid` via `gaxios`, `glob/minimatch` via `rimraf`, `archiver` ou `exegesis`, e `tar 8.0.2` fora da faixa do CLI e do `node-gyp`. Sem correção compatível confirmada para esses caminhos nas faixas atuais. |
| Jest e ESLint | `@types/jsdom`, `jsdom`, `jest-environment-jsdom` e `jest-expo` herdam o alto de `parse5 7.3.0`. **Sem correção compatível** na linha de Jest Expo verificada. `parse5 8.1.1` está fora das faixas em uso no preset 57.0.6. O audit sugere Jest Expo 58.0.17. Para a cadeia `@typescript-eslint`, a linha 8.77.0 permite `minimatch 11.0.8` e cabe no intervalo do `eslint-config-expo` do lock. Atualizar os pacotes associados em conjunto. [GHSA-wp8c-jm64-5g84](https://github.com/advisories/GHSA-wp8c-jm64-5g84). |

### Cloud Functions — backend de produção

O Firebase faz deploy a partir de `functions/`. O projeto exporta triggers de Firestore e de Auth e uma função agendada. O app não declara handlers HTTP de negócio. A existência de um pacote na árvore da plataforma e a presença de um caminho de entrada controlado pelo usuário são fatos distintos. O runtime declarado é **Node 20**, enquanto o **`firebase-admin 14.2.0` do lock pede Node ≥22**. O audit de metadados correu sob Node 24 e não verificou o funcionamento no runtime declarado. O Expo SDK não governa este projeto. [Configuração Firebase](../firebase.json) · [Entradas das Functions](../functions/src/index.ts) · [Manifest do Admin SDK 14.2.0](https://registry.npmjs.org/firebase-admin/14.2.0).

| Severidade e escopo | Achados e correção |
| --- | --- |
| **Crítica · 3 instaladas no backend** | `proxy-addr 2.0.7 → 2.0.8` pelo Express do SDK de Functions. `cross-spawn 7.0.6 → 7.1.1` por `execa`/`foreground-child`; os avisos críticos referem-se a Windows, sem evidência de uso de subprocesso no app. `websocket-driver 0.7.5 → 0.8.3` por `faye-websocket`; o app usa Firestore e FCM, sem WebSocket próprio. As três versões cabem nas faixas observadas. |
| **Alta · 3 instaladas no backend** | `@grpc/grpc-js 1.14.4 → 1.14.5` na pilha do Firestore server-side, `body-parser 2.3.0 → 2.4.0` no Express e `brace-expansion 2.1.4 → 2.1.7` por `minimatch` em tooling transitivo. As três cabem nas faixas observadas. A cópia de `brace-expansion 1.1.18` é de desenvolvimento e aceita 1.1.21. |
| **Moderada · 15 na árvore instalada** | Candidatas dentro das faixas para `@fastify/busboy 3.2.2`, `fast-xml-parser 5.12.1`, `protobufjs 7.6.6`, `qs 6.16.1` e `semver 7.8.6` do backend (6.3.2 para a linha 6 dos testes). `firebase-admin → @google-cloud/storage → retry-request/teeny-request/gaxios → uuid` e `google-gax → rimraf → glob → minimatch` exigem rever os pais. `uuid 11.1.1` está fora dos intervalos 9.x e `minimatch 11.0.8` fora do 9.x atual. Para essas cadeias, **sem correção compatível confirmada no conjunto atual**. Após alinhar Node, o Admin SDK **14.7.0** passa para Storage 8 e Firestore 9, cujas linhas atuais removem os caminhos antigos por `uuid` e `rimraf`. Validar o lock resultante e os triggers em staging. |
| **Crítica e alta · só desenvolvimento** | `handlebars 4.7.9 → 4.7.10` via `ts-jest` e `js-yaml 3.15.1 → 3.15.2` via Istanbul. Ambas as correções cabem nas faixas existentes. |

### PoCs — laboratório isolado

Os 25 achados pertencem ao projeto de laboratório, que tem entrada, lock e execução próprios. Os 20 achados de `--omit=dev` recaem sobre o tooling Expo/Metro, a depuração ou o prebuild. O export Web da PoC contém o runtime de módulos do Expo e o carregador do Metro; os caminhos vulneráveis de CLI/configuração listados abaixo ficaram fora do JavaScript exportado. O audit da PoC não apontou `tesseract.js`, o core ou os dados de idioma. [Isolamento das PoCs](../docs/pocs-fotografia-voz.md) · [Configuração Expo das PoCs](../pocs/app.config.ts).

| Severidade | Componentes e correção |
| --- | --- |
| **Crítica · 1** | `cross-spawn 7.0.6 → 7.1.1`, via CLI e depurador, cabe nas faixas atuais. |
| **Alta · 14** | `node-forge 1.4.0 → 1.4.4` e `ws 7.5.13/8.22.0 → 7.5.14/8.23.0` cabem nas faixas atuais. `zod 3.25.76` é do CLI Expo. A linha 3 fica fora da correção 4.6.6. Expo 57.0.34 com CLI 57.0.35 elimina esse caminho. A propagação por `plist/simple-plist/xcode` alcança o Expo e seus pacotes de configuração, Metro e prebuild, incluindo `@expo/config`, `@expo/config-plugins`, `@expo/inline-modules`, `@expo/local-build-cache-provider`, `@expo/metro-config` e `@expo/prebuild-config`. **Sem correção compatível** confirmada para a cadeia `plist` no SDK 57. O downgrade para Expo 52.0.49 sugerido pelo npm sai do SDK alvo. |
| **Moderada · 10** | `semver 6.3.2/7.8.6` e `terser 5.51.3` cabem nas faixas atuais. Para `glob 13.0.6` e seu `minimatch`, o patch Expo mais recente aceita `glob 14.0.6`, que permite `minimatch 11.0.8`. O caminho separado do `@expo/fingerprint` ainda exclui `minimatch 11.0.8` e está **sem correção compatível** confirmada. Os cinco achados exclusivos de desenvolvimento são a cadeia `@typescript-eslint` (plugin, parser, type-utils, typescript-estree e utils). A versão 8.77.0 do conjunto permite a correção de `minimatch`. |

## 2. Alinhamento recomendado pelo Expo SDK 57

O registry listou os patches estáveis **57.0.0 a 57.0.34**. O comando `EXPO_OFFLINE=1 EXPO_NO_TELEMETRY=1 EXPO_NO_DOTENV=1 CI=1 npx --no-install expo install --check` usou a CLI do lock (**Expo 57.0.8**). A CLI alertou que a validação offline é limitada. Na raiz apontou somente **`@shopify/flash-list` 2.3.2 → 2.0.2** e saiu com código 1. Na PoC informou que as dependências estavam alinhadas e saiu com código 0. As Functions têm sua própria pilha Node. [Matriz 57.0.8](https://registry.npmjs.org/expo/-/expo-57.0.8.tgz) · [Matriz 57.0.34](https://registry.npmjs.org/expo/-/expo-57.0.34.tgz) · [Documentação do check do Expo](https://docs.expo.dev/more/expo-cli/#checking-dependency-versions).

A comparação abaixo usa SemVer entre a versão resolvida no lock e `bundledNativeModules.json` do tarball **57.0.34**. É a matriz do patch mais recente consultado. O check executado acima usa a matriz do patch instalado.

| Projeto | Pacotes com versão resolvida fora da matriz 57.0.34, lock → recomendação | Alteração de faixa necessária em um futuro alinhamento |
| --- | --- | --- |
| Raiz · módulos Expo | `expo-constants` 57.0.7 → ~57.0.25, `expo-dev-client` 57.0.13 → ~57.0.22, `expo-file-system` 57.0.1 → ~57.0.7, `expo-haptics` 57.0.1 → ~57.0.3, `expo-linear-gradient` 57.0.1 → ~57.0.2, `expo-linking` 57.0.4 → ~57.0.14, `expo-notifications` 57.0.7 → ~57.0.26, `expo-router` 57.0.8 → ~57.0.32, `expo-sharing` 57.0.7 → ~57.0.27, `expo-splash-screen` 57.0.5 → ~57.0.12 | As faixas declaradas já permitem as versões recomendadas. |
| Raiz · UI e testes | `@shopify/flash-list` 2.3.2 → 2.0.2, `react-native` 0.86.0 → 0.86.3, `react-native-reanimated` 4.5.0 → 4.5.1, `jest-expo` 57.0.2 → ~57.0.6, `eslint-config-expo` 57.0.0 → ~57.0.2 | Os quatro primeiros estão fixados fora da faixa indicada. O ESLint já tem faixa que permite o patch. |
| PoCs | `expo-dev-client` 57.0.13 → ~57.0.22, `expo-modules-core` 57.0.7 → ~57.0.26, `react-native` 0.86.0 → 0.86.3, `eslint-config-expo` 57.0.0 → ~57.0.2 | Os quatro estão fixados abaixo da referência. O próprio `expo` da PoC está fixado em 57.0.8. Na raiz, `~57.0.8` permite 57.0.34. |

`expo-print 57.0.2`, React/React DOM 19.2.3, RN Web 0.21.2 e SVG 15.15.4 satisfazem a matriz aplicável. O manifesto do próprio Expo 57.0.34 também requer `babel-preset-expo ~57.0.17` e `expo-modules-core ~57.0.26`. Essa informação vem das dependências do Expo, porque o preset Babel não consta da matriz do CLI. A faixa `~57.0.4` da raiz permite o preset 57.0.17. A PoC fixa 57.0.4. Pacotes sem versão na matriz foram avaliados por uso, advisories e relações de dependência.

## 3. Uso, duplicação e peso Web

O comando `npx --no-install expo export -p web --source-maps external --max-workers 2` gerou o Web do app, com as flags de voz e fotografia desligadas. Também foi gerado um export JS Android para conferir presença de módulos, sem compilar um AAB. Para atribuir tamanho, somei os intervalos do JS minificado associados a cada fonte pelos mapas externos. A atribuição é aproximada, depende da cobertura do mapa e inclui as transitivas identificadas pelo caminho de origem. Os totais por arquivo são medidas do arquivo JavaScript. Gzip e Brotli foram calculados localmente por arquivo. CSS, assets, mapas e scripts externos estão fora dos totais de JavaScript Metro.

| JavaScript da raiz | Minificado | Gzip | Brotli |
| --- | ---: | ---: | ---: |
| Entrada referenciada em `index.html` | 5.607,0 kB | 1.279,1 kB | 992,2 kB |
| Chunks assíncronos, 5 arquivos | 740,4 kB | 216,9 kB | 182,7 kB |
| Total, 6 arquivos | 6.347,4 kB | 1.495,9 kB | 1.174,9 kB |

| Maior contribuição mapeada | Minificado aproximado | Onde aparece |
| --- | ---: | --- |
| Família `@sentry/*` | 1.178,3 kB | Entrada. `core` 478,6 kB, `conventions` 348,6 kB e `replay` 128,3 kB são os maiores componentes. |
| Firebase JS e família `@firebase/*` | 812,7 kB | 701,6 kB na entrada e 111,1 kB no chunk de exclusão. Firestore completo é responsável por 413,6 kB e sua variante Lite por 111,0 kB. |
| `react-native-reanimated` | 752,4 kB | Entrada. Mantido por pares de CSS interop do NativeWind, Expo Router e drawer. |
| `expo-router` | 446,2 kB | Entrada. |
| `zod` | 376,5 kB | Entrada. |
| `react-native-gifted-charts` + `gifted-charts-core` | 371,4 kB | Entrada. |
| `jspdf` + `jspdf-autotable` | 366,3 kB | Chunks sob demanda, com 486,2 kB de JS ao contar o conteúdo inteiro dos dois arquivos. |
| `react-native-web` | 282,1 kB | Entrada. |
| `react-native-gesture-handler` / `react-dom` | 209,3 / 178,9 kB | Entrada. |
| `re2js` / `@shopify/flash-list` | 146,3 / 73,7 kB | Entrada. |

- **Firestore completo e Lite.** O app usa a implementação completa para leitura e sincronização e carrega a Lite para a exclusão da conta. As duas implementações aparecem no export. O chunk de exclusão inteiro mede 161,8 kB, 32,4 kB gzip. Consolidar com a implementação completa tem um teto de aproximadamente 111 kB de código mapeado sob demanda. Há risco de regressão em consistência, remoção de dados e retomada da exclusão. [Serviço Web](../src/services/firebase/firebase.web.ts) · [Repositório de exclusão](../src/features/auth/delete-account.repo.ts).
- **Firebase no service worker.** O export copia `firebase-messaging-sw.js`, que carrega `firebase-app-compat` e `firebase-messaging-compat` **12.16.0** do CDN em contexto separado. A página usa o Firebase do lock **12.17.0**. Essa sobreposição de implementação e versões fica fora dos bytes Metro e do npm audit. O peso efetivo do CDN ficou por medir. Preservar o push em segundo plano ao avaliar alinhamento. [Service worker](../public/firebase-messaging-sw.js).
- **Duplicações menores.** O Web traz duas instalações de `react-is` (19.2.8 e 16.13.1, esta via `hoist-non-react-statics`), com 4,0 kB mapeados em conjunto. Os chunks do PDF trazem `pako` (47,3 kB via `fast-png`) e `fflate` (33,8 kB), bibliotecas com funções de compressão sobrepostas. Nenhum mesmo caminho de fonte de dependência se repetiu entre chunks do app. [Lock da raiz](../package-lock.json) · [Renderizador Web](../src/features/report/render-report-pdf.ts).
- **Instaladas e ausentes do Web.** O resolver do Metro exclui `canvg`, `html2canvas` e `dompurify` dos imports opcionais do jsPDF. Os mapas confirmam sua ausência. `expo-print` atende ao PDF nativo e fica fora do Web. `expo-dev-client` é ferramenta de Dev Client. `expo-linking` e `react-native-screens` têm uso indireto confirmado pelo Router. O `@firebase/auth` direto e o usado por `firebase` resolvem para a mesma instalação 1.13.4. A entrada direta é necessária para a persistência React Native no código atual. [Metro](../metro.config.js) · [Adaptador de PDF nativo](../src/features/report/report-pdf-platform.native.ts) · [Firebase nativo](../src/services/firebase/firebase.native.ts).
- **Candidata a verificar para remoção.** `expo-splash-screen` está declarado na raiz, sem import de produto, plugin explícito, dependente direto no lock ou fonte nos mapas Web/Android. A confirmação depende de um prebuild e do comportamento do splash em um binário de release. Nas Functions, os três pacotes de runtime têm uso no código. Na PoC, Tesseract e seus dados são usados pelo script de preparação e pelo worker. [Configuração do app](../app.config.ts) · [Preparação do OCR](../pocs/scripts/prepare-ocr.mjs).
- **Sentry e Reanimated merecem medição própria.** O reporter Web inicializa o Sentry sob demanda, mas o importa estaticamente. Código de Replay e outras integrações aparece no mapa, e presença no bundle não demonstra ativação. Vale medir uma divisão que preserve a captura e a sanitização existentes. Para Reanimated, confirmar quais caminhos Web o exigem antes de mexer na integração com NativeWind e navegação. [Reporter Web](../src/services/crashReporter.web.ts) · [Babel](../babel.config.js) · [Metro](../metro.config.js).
- **Export separado das PoCs.** O JavaScript Metro totaliza **379,8 kB**. O diretório estático de OCR soma **23,37 MB** no artefato, com três variantes de core, dados de idioma de **2,95 MB** e worker de **111,3 kB**. O total é do material distribuído pelo servidor da PoC. O fluxo carrega o worker e seleciona o core quando escolhe o reconhecimento de foto. A PoC está isolada do bundle do produto. [Preparação](../pocs/scripts/prepare-ocr.mjs) · [Worker da PoC](../pocs/src/services/recognition/photo.web.ts).

## 4. Recomendação priorizada

| Faixa | Trabalho proposto | Motivo e risco |
| --- | --- | --- |
| **Fazer já** | Tratar em PRs pequenos os patches compatíveis de Zod, RE2JS, Nano ID e SemVer. Nas Functions, conferir o runtime efetivo, alinhar a versão de Node com o Admin SDK e priorizar `proxy-addr`, gRPC, `body-parser` e `protobufjs`. Acompanhar correção do decoder de URLs no Router 57. | Há código distribuído e dependências instaladas no backend com alertas críticos ou altos. A troca de runtime pode afetar deploy e SDKs. Validar login/App Check, navegação e URLs, exportação, triggers e agendamento em staging. Para Router, a cadeia atual exige correção upstream ou migração avaliada. |
| **Planejar** | Alinhar em conjunto o patch do SDK 57, React Native, Reanimated e ferramentas de teste. Decidir o caso FlashList com testes de rolagem, reciclagem, cabeçalhos e foco no histórico. Tratar os críticos e altos do tooling por escopo, com o mesmo cuidado para o Firebase CLI, para a cadeia de plist e para a PoC. Medir Sentry/Reanimated, avaliar o Firestore Lite e revisar a diferença de Firebase do service worker. | O alinhamento nativo exige novo build e validação de inicialização, notificações, PDF e navegação. Aceitar FlashList 2.3.2 ou voltar a 2.0.2 tem trade-off de compatibilidade e comportamento. Reduzir o bundle exige preservar privacidade dos relatórios de erro, exclusão de conta e FCM. |
| **Ignorar nesta rodada** | Evitar a deduplicação das duas cópias de `react-is`, a troca de compressores do PDF por tamanho e a remoção forçada dos opcionais do jsPDF. Manter a proteção do Metro. Revisitar `css-what` se entrar código que parseie SVG ou seletores em runtime. | Ganho pequeno no primeiro caso e custo restrito a chunks sob demanda no segundo. Os opcionais do jsPDF e o parser vulnerável ficaram fora dos mapas de produção medidos. A limpeza agora acrescentaria risco de regressão sem ganho de tráfego comprovado. |

## Verificação e limites

- O acesso ao proxy falhou no sandbox de comandos para o primeiro `git fetch` e para o teste inicial do registry. As novas execuções com o acesso autorizado do ambiente concluíram o fetch de `staging`, as seis auditorias e as consultas de metadados npm. Os checks Expo e os exports foram executados offline, com dependências instaladas por `npm ci --ignore-scripts --no-audit --no-fund` a partir dos locks em cópia isolada.
- `npm run lint` e `npm run typecheck` passaram. Na primeira execução do Jest, o sandbox bloqueou o Poppler com `spawnSync pdftotext EPERM`. A reexecução completa com acesso autorizado ao Poppler passou, com 99 conjuntos e 1.309 testes aprovados (um conjunto e três testes pulados).
- Os mapas do Android são de um export JavaScript. A análise não abrange Gradle, CocoaPods, binários de loja, serviços ativos nem o conteúdo executado de CDN. A classificação de runtime identifica módulos observados nos artefatos e caminhos de código no repositório. A exposição efetiva em serviços implantados e a resolução de um lock corrigido exigem validação no ambiente correspondente.

## Nota de 23/12/2026 — correções compatíveis aplicadas

**Base** `origin/staging` em `56d48f7`. Só mudaram `package-lock.json` e `functions/package-lock.json`, um commit por área. Os manifests, as faixas declaradas e as PoCs ficaram como estavam. O critério foi fixar a versão corrigida citada neste relatório, mesmo quando a faixa aceitava uma mais nova.

### Aplicado

| Área | Atualizações |
| --- | --- |
| Raiz, código distribuído | Zod 4.4.3 → 4.6.6, RE2JS 2.8.6 → 2.8.7, Nano ID 3.3.16 → 3.3.18, SemVer do Reanimated 7.8.5 → 7.8.6. |
| Raiz, build e teste | `cross-spawn` 7.1.1, `shell-quote` 1.11.0, `websocket-driver` 0.8.3, `proxy-addr` 2.0.8, `@xmldom/xmldom` 0.8.15 e 0.9.12, `brace-expansion` 1.1.21, 2.1.7 e 5.0.12, `compression` 1.8.2, `js-yaml` 3.15.2 e 4.3.2, `node-forge` 1.4.4, `postcss-selector-parser` 6.1.6, `source-map-js` 1.2.2, `terser` 5.51.3, `ws` 7.5.14 e 8.23.0, gRPC 1.14.5 (cópia do Firebase CLI), `@hono/node-server` 2.1.6, `@modelcontextprotocol/sdk` 1.32.0, `body-parser` 1.20.9 e 2.4.0, `fast-uri` 3.1.9, `hono` 4.13.26, `ip-address` 10.7.4, `morgan` 1.12.1, `protobufjs` 7.6.6, `undici` 6.29.1 e 8.12.2, demais cópias de SemVer (6.3.2 e 7.8.6). |
| Functions | `proxy-addr` 2.0.8, `cross-spawn` 7.1.1, `websocket-driver` 0.8.3, gRPC 1.14.5, `body-parser` 2.4.0, `brace-expansion` 1.1.21 e 2.1.7, `@fastify/busboy` 3.2.2, `fast-xml-parser` 5.12.1, `protobufjs` 7.6.6, `qs` 6.16.1, SemVer 6.3.2 e 7.8.6, `handlebars` 4.7.10, `js-yaml` 3.15.2. |

- `hono` 4.13.26 e `postcss-selector-parser` 6.1.6 passam das versões citadas acima (4.13.16 e 6.1.5) porque advisories publicados depois da coleta alcançam essas duas. O parser 6.1.6 incorporou o `cssesc`, que saiu do lock.
- O `websocket-driver` 0.8.3 exige `websocket-extensions` ≥0.2.0, resolvido em 0.3.0. Os dois são saltos de versão menor em pacotes 0.x, sem pacote direto envolvido. Um eco local por `faye-websocket` funcionou na raiz e nas Functions.
- A resolução trouxe junto transitivas pedidas pelas novas versões: cópias aninhadas de `qs` na raiz e, nas Functions, `strnum`, `is-unsafe`, `@nodable/entities` e `fast-xml-builder`.

### Resultado do npm audit

Contagem em 23/12, crítica / alta / moderada / total. A linha de base já tinha um achado a mais que a coleta de 22/12.

| Projeto e escopo | Antes | Depois |
| --- | --- | --- |
| Raiz, completo | 4 / 43 / 36 / 83 | 0 / 30 / 28 / 58 |
| Raiz, `--omit=dev` | 3 / 27 / 13 / 43 | 0 / 18 / 9 / 27 |
| Functions, completo | 4 / 4 / 15 / 23 | 0 / 0 / 10 / 10 |
| Functions, `--omit=dev` | 3 / 3 / 15 / 21 | 0 / 0 / 10 / 10 |

### Tamanho do export Web

| JavaScript, minificado / gzip / Brotli | Antes | Depois |
| --- | --- | --- |
| Entrada | 5.607,0 / 1.279,2 / 992,1 kB | 5.755,2 / 1.310,5 / 1.016,6 kB |
| Total, 6 arquivos | 6.346,7 / 1.495,5 / 1.174,2 kB | 6.494,9 / 1.526,8 / 1.198,7 kB |

O aumento de 148 kB minificados (31 kB gzip) veio na área do código distribuído. Pelos mapas, o Zod passou de cerca de 377 para 512 kB. O alerta corrigido é de esgotamento de memória ao validar coleções enormes. Vale medir esse custo junto com Sentry e Reanimated. O CSS gerado é idêntico ao da base.

### Ficou de fora

| Item | Motivo |
| --- | --- |
| `decode-uri-component` (Expo Router), `css-what`, gRPC 1.9 do Firestore, `plist`, `parse5`, `tar`, `basic-ftp`, `uuid`, `@opentelemetry/core`, `qs` do Express 4 na raiz | Sem correção dentro das faixas atuais, como descrito acima. |
| `@typescript-eslint` 8.77.0 | Passa a exigir `minimatch` 11, troca de versão maior numa transitiva. Os alertas de `minimatch` e parte dos de `glob` continuam. |
| Patch do SDK Expo 57.0.34 (leva o Zod 3 da CLI, `image-size`, parte de `glob` e de `uuid`) | Muda dependências diretas e pede o alinhamento nativo planejado na seção 4. |
| `csv-parse` 7, `glob` 14 e `stream-json` 3 via Firebase CLI 15.40.0 | Exigiriam atualizar o `firebase-tools`, dependência direta, com saltos de versão maior nas transitivas. |
| `domutils` | Advisories ausentes da coleta de 22/12. Não avaliados nesta rodada. |
| Node 20 × `firebase-admin` 14 (Node ≥22) | Troca de runtime, fora do escopo. Segue como prioridade. |
| PoCs | Fora do escopo desta rodada. |

### Verificação

`npm ci`, lint, typecheck e testes do app (1.529 aprovados, 3 pulados) passaram depois de cada área, em Node 22. Ao final passaram também os testes das Functions (16) e das security rules no emulador (116). `npm ci` e os testes do app foram repetidos em Node 20, versão do CI, assim como o build, os testes e a carga das entradas das Functions. O export Web abriu a tela de login no Chromium sem erro de página. Não houve build nativo, deploy nem validação em staging.
