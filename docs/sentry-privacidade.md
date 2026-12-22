# Sentry (Web) — privacidade dos relatórios de falha

## Achado

`Sentry.init` usava as integrações padrão do `@sentry/browser` 10.70.0. A integração `Breadcrumbs`
liga por padrão `dom`, `console`, `fetch`, `xhr`, `history` e `sentry`, e os breadcrumbs
acompanham qualquer erro enviado. As linhas do Histórico têm rótulos como "128 por 82", então um
valor de pressão podia sair do dispositivo junto com um erro (constitution §2; CLAUDE.md §4.4/§4.5).

## Causa (confirmada em `node_modules/@sentry/browser/build/npm/cjs/dev`)

| Fonte | O que carrega |
|---|---|
| `dom` (clique/tecla) | `aria-label`, `name`, `title`, `alt`, `id`, `class` do alvo (o texto do nó não é lido) |
| `console` | argumentos de `console.*` concatenados |
| `fetch` / `xhr` | método e URL (incluindo query) |
| `history` | rota de origem e de destino |
| `sentry` | mensagem da exceção |

Fora dos breadcrumbs, o evento ainda levava `exception.values[].value` (mensagem do erro e das
causas), `request` (URL e referrer) e `message`.

## Correção (`src/services/crashReporter.web.ts`)

- **Desligar** a integração `Breadcrumbs` (em vez de filtrar): o app não usa breadcrumb para
  diagnosticar (todo erro chega com `scope` + stack), e sanitizar seis fontes de texto livre por
  padrão é frágil — um rótulo novo na interface voltaria a vazar. `beforeBreadcrumb: () => null`
  fica como segunda camada.
- `beforeSend` reduz o evento ao essencial: remove `breadcrumbs`, `request`, `user`, `message`,
  `logentry` e troca a mensagem de cada exceção por um texto fixo. Ficam tags (`scope`), tipo e
  stack do erro, `extra` (`uid`/`docId`) e contexto do navegador/SO.
- Preservados: `sendDefaultPii=false`, `tracesSampleRate=0`, sem sessão, sem `setUser`, init preguiçoso.

## Testes

- `src/services/crashReporter.web.privacy.test.ts`: usa o SDK real (jsdom) com um transporte
  espião e procura sentinelas (pressão, observação, e-mail, nome) no envelope serializado, em
  clique, input, navegação, console, fetch, xhr, mensagem de exceção (com `cause`) e valor lançado
  não-Error. Antes da correção, 9 de 10 falhavam; depois, todos passam.
- `src/services/crashReporter.web.test.ts`: contrato das opções do `init`.

## Limites

- A mensagem da exceção some do Sentry: o diagnóstico depende do tipo, do stack e do `scope`.
- Nomes de arquivo/função no stack e `uid`/`docId` continuam saindo (permitido).
- Não foi verificada a chegada a um Sentry real (sem DSN, sem envio); o teste cobre o evento
  imediatamente antes do transporte.
- Ver pendência nativa abaixo.

## Reprodução

```bash
npx jest src/services/crashReporter.web
npm run lint && npm run typecheck && npm test
```

Para ver o vazamento original: remova `BREADCRUMBS_INTEGRATION_NAME`, `beforeBreadcrumb` e
`beforeSend` de `crashReporter.web.ts` e rode o primeiro comando.

## Registro para o relatório final

- Causa: breadcrumbs automáticos do Sentry (dom, console, fetch/xhr, history) ligados por padrão,
  além de mensagem de exceção e `request` no evento.
- Correção: integração `Breadcrumbs` desligada, `beforeBreadcrumb` descarta, `beforeSend` reduz o
  evento ao essencial.
- Testes: 10 de privacidade com SDK real + 1 de contrato; falhavam antes, passam depois.
- Pendência separada (nativo, não alterado): `crashReporter.native.ts` não tem breadcrumb
  automático de UI/console/rede (só `api.log` com contexto já sanitizado), mas repassa
  `error.message` sem filtro ao Crashlytics — o mesmo vetor da mensagem de exceção que aqui foi
  fechado. Decidir se redige a mensagem também no nativo.
- Não verificado: chegada ao Sentry real.

## Nota de 2026-11-27 — lado nativo (Crashlytics)

A pendência acima foi fechada em `src/services/crashReporter.native.ts`:

- O adapter não repassa mais o erro original. Antes de `recordError`, ele monta um `Error` novo
  com a mensagem fixa `[mensagem removida por privacidade]` (mesmo texto da web). Esse erro mantém
  o protótipo e o `name` do original (o tipo) e a stack com a mensagem trocada no cabeçalho.
  Ficam de fora a `cause` e as propriedades próprias extras (ex.: `customData` de um `FirebaseError`).
- Preservados: `scope` como `jsErrorName`, que é o que agrupa os não-fatais; breadcrumb `api.log`
  só com o contexto já sanitizado por `logError`; `require` tardio; `catch` que engole.
- Teste: `src/services/crashReporter.native.test.ts`, bloco "mensagem de exceção redigida", com
  sentinelas (pressão, observação, e-mail, nome) na mensagem e na `cause`, procuradas em tudo o
  que é entregue a `recordError` e `log`. Falhava antes da correção e passa depois.
- Perda aceita: o texto da mensagem some também do console do Crashlytics. O diagnóstico depende
  do tipo, da stack e do `scope`, como na web.
- Não verificado: a chegada a um Crashlytics real (não houve build nativo nem envio). O teste
  cobre o objeto entregue ao SDK.
- Pendência (não alterada, fora deste escopo): o próprio `@react-native-firebase/crashlytics`
  instala, ao ser carregado, um handler global de erro JS fatal (`ErrorUtils.setGlobalHandler`) e
  um de promise rejeitada sem tratamento (`lib/handlers.ts`). Os dois enviam `error.message` cru e
  não passam por este adapter; o fatal ainda registra `Unknown Error: ${valor}` para valor não-Error.
  Fechar isso pede outra decisão (desligar via `firebase.json` ou trocar o handler global).

## Nota de 2026-12-21 — handlers globais do Crashlytics (Q-022)

No `@react-native-firebase/crashlytics` 26.2.0, o construtor em `lib/index.ts` instala os dois
handlers ao chamar `getCrashlytics()`. `lib/handlers.ts` consulta
`crashlytics_is_error_generation_on_js_crash_enabled` para gerar o relatório JS de um `Error`.
O ramo de valores lançados que não são `Error` registra o valor antes dessa checagem. O rastreador
de rejeições também é instalado independentemente dela e pode gravar a mensagem na versão release.

- `firebase.json` desliga a geração de relatório por erro JS no SDK com a chave acima, sob
  `react-native`. O resolver do Metro troca apenas os dois instaladores no bundle Android/iOS
  por funções inertes e reaproveita o helper do SDK para os relatórios explícitos do adapter.
- Em produção, o decorator de exceções do React Native 0.86 envia ao logger o escopo fixo
  `crashReporter.jsFatal`, um nome de erro de uma lista fechada e o UID quando disponível.
  O adapter recebe um `Error` novo com mensagem e frame fixos. A exceção que segue ao encerramento
  padrão também contém apenas dados fixos e o identificador da ocorrência. A coleta de crashes
  nativos continua ativa. Rejeições sem tratamento deixam de gerar relatórios automáticos do SDK.
- Os testes conferem o redirecionamento do SDK no Metro e usam `PA 120/80` e um e-mail fictício
  para conferir o adapter e o objeto entregue ao módulo de exceções nativo. A cobertura em JS
  começa após o bootstrap e abrange a rota de exceções JavaScript da RN. Erros anteriores ao
  bootstrap e o fallback C++ da RN ficam fora dessa cobertura.

**Conferência no APK.** O Gradle do RNFirebase embute `firebase.json` em `BuildConfig.FIREBASE_JSON_RAW`.
A configuração exige recompilar o binário. Gere e instale um APK release novo, com o bundle
desta branch e um projeto Firebase de teste. Use apenas sentinelas fictícias.

1. Com um usuário de teste, acione um erro fatal JS via `ErrorUtils.reportFatalError` com uma
   mensagem e uma pilha contendo as sentinelas. Confirme que o app encerra como de costume. Reabra-o
   para o Crashlytics enviar os relatórios pendentes e confira a ocorrência `crashReporter.jsFatal`
   no painel, inclusive os detalhes e logs anexados.
2. Inicialize o adapter com um `logError` de teste e provoque uma rejeição sem tratamento contendo
   as mesmas sentinelas. Confirme no painel a chegada do erro explícito e a ausência de evento da
   rejeição e das sentinelas nos eventos e logs. O erro explícito serve de controle de envio.
3. Em outra execução, acione `crash(getCrashlytics())` em código temporário de teste. Confirme o
   encerramento e, após reabrir o app, a chegada do crash nativo ao painel.
