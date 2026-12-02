# 8. Dificuldades encontradas

[← 7. Resultados](07-resultados.md) · [Índice](README.md) · [Próximo: 9. Discussão crítica →](09-discussao-limitacoes.md)

> **Resumo.** As maiores dificuldades foram: OCR genérico em sete segmentos, a impossibilidade de os agentes compilarem e testarem Android, a variabilidade do reconhecimento de fala em frases curtas e a dependência de uma única pessoa para tudo o que é físico. Também pesaram SDKs de terceiros com padrões inseguros por padrão e um cronograma que começou atrasado.

Esta é uma lista factual, com a fonte de cada item. A análise está no [capítulo 9](09-discussao-limitacoes.md).

## 8.1 Técnicas

| Dificuldade | Efeito | Fonte |
|---|---|---|
| **OCR genérico em dígitos de sete segmentos.** O ML Kit não emitiu dígitos ASCII no cartão B nem depois do ROI591; o visor real também não foi lido | Principal bloqueio da modalidade irredutível; cerca de duas semanas de investigação (PRs #64–#85, de 11/11 a 26/11) sem funcionalidade utilizável no produto | [etapa 4](../task-09-etapa-4-resultado-roi591.md), [etapa 6](../task-09-etapa-6-viabilidade-roi591.md); D-001 |
| **Build Android fora do ambiente dos agentes.** No ambiente de nuvem, o download do React Native foi recusado (HTTP 403 em `repo.reactnative.dev`), o wrapper Gradle não baixou a distribuição e o Google Maven ficou inacessível. Não havia SDK, ADB nem aparelho | Nenhum Kotlin compilado pelos agentes; todo build e ensaio Android dependeu do autor, no Windows | TASK-04, TASK-07, TASK-12 em `tasks.md`; E-006 |
| **Download do emulador do Firestore** falhou nos ambientes locais das primeiras tarefas (JAR 1.21.0) | Rules novas (34 cenários) executadas só no CI do PR #62 | TASK-11, TASK-18 |
| **Transporte de commits e ferramental Windows.** Commits locais levados por `git bundle`; Metro e `adb reverse` na porta 8099; árvore suja por `android/build/`; tela cinza por falta de `flex-1` no CSS da demo | Rodadas extras de build; correções no #93 | [task-12 §diagnóstico](../task-12-voz-android.md#diagnóstico-e-correções-da-rodada) |
| **Permissão de microfone.** O módulo pedia permissão mesmo com `RECORD_AUDIO` já concedida, e a solicitação era cancelada | Corrigido (`6b6db56`); a causa exata dos cancelamentos anteriores não foi isolada | E-026, E-027 |
| **Pacote pt-BR local no navegador.** O Chromium 154 da nuvem ficou em `downloadable`, e a instalação não o disponibilizou | Capacidade só demonstrada no Chrome 158 do autor | TASK-05, TASK-13 |
| **Incompatibilidade do jsPDF com o runtime nativo.** O `TextDecoder` do Expo só aceita UTF-8, e o `fast-png` precisa de latin1 | Reforça `expo-print` no Android, adotado na P3 (#100) | E-022 |
| **Worker de PDF no Metro.** O `unstable_createWorker` gerou um chunk `__common` de 567 KB carregado em toda abertura | Worker descartado; geração na thread principal com limite de 3.000 registros | D-008 |
| **Opacidade de SDKs de terceiros.** Rota de telemetria e ID de instância no ML Kit; DataTransport; serviço de voz do SO | Privacidade interna não demonstrada nem refutada; não há ferramenta qualificada para medir tráfego por UID no aparelho (`cmd netstats` indisponível) | [auditoria de dependências](../task-07-auditoria-dependencias.md); Q-019 |
| **Padrões inseguros no legado.** Breadcrumbs padrão do Sentry; `error.message` repassado ao Crashlytics; handlers globais da biblioteca do Crashlytics | Sentry corrigido (#91); adapter do Crashlytics corrigido (#98); handlers globais pendentes (Q-022) | E-024, E-038 |
| **Variabilidade do STT em frases curtas.** O serviço do Android devolve hipóteses de grafia diferente; a regra original as recusava | 0 de 10 sem pulso, 6 de 6 com pulso (relato do autor); correção por consenso sem validação | E-042, E-043 |
| **Emulador do Firestore no ambiente local dos agentes.** HTTP 403 no download do JAR 1.21.0 nas V2 e V3 | Suíte de rules da voz executada só no CI (94 testes) | [voz-produto](../voz-produto.md), [voz-android-produto](../voz-android-produto.md) |
| **Módulo nativo novo exige build novo.** `expo-print` e a voz no produto só funcionam com um Dev Client recompilado | PDF Android e V3 sem ensaio em aparelho até 28/11; o APK `055bd125…` saiu do perfil EAS do #104 e foi ensaiado em 30/11 (E-089, E-090) | E-040, E-041, E-058 |
| **CI intermitente no emulador.** Erro de transporte do gRPC (`RESOURCE_EXHAUSTED`) num teste concorrente de rules, nos PRs #108 e #110, não reproduzido localmente | Merges atrasados; mitigação com nova tentativa só naquele teste (#111), causa não provada | E-056 |
| **Jest lento com o leitor de fotografia.** No contexto `vm`, a consulta à global `Math` custava cerca de 60 vezes mais; o job App passou de 5 min | Transformador só de teste; job em 3 min 23 s | E-055 |
| **Workflow disparado na branch errada.** O build EAS disparado em `main` usou o workflow antigo e falhou no `env:pull` | Sem custo de cota; novo disparo em `staging` deu certo | E-058 |
| **Voz Web ausente em produção.** A entrada não apareceu no ensaio do autor; causa não determinada, e o produto não oferece instalar o pacote pt-BR | No Chrome do celular, `unavailable` (E-075); limite declarado, sem fallback remoto (D-022) | E-062, E-075 |
| **Fotografia com amostra pequena.** 20 fotos de um autor, já vistas antes do desenho das regras; validação exige fotos novas | Números da v2 só valem como ajuste | E-053, Q-028 |
| **Proxy e CLI do Expo.** A instalação on-line do `expo-print` foi bloqueada no ambiente do agente; usou-se `EXPO_OFFLINE=1 npx expo install` | Versão conferida contra `bundledNativeModules.json` | [pdf-android §5](../pdf-android.md#5-versões) |

## 8.2 De processo e de governança

- **Cronograma.** Specs e plano formalizados só em 26/10, quando os marcos de 22/09, 06/10 e 13/10 já tinham passado. A integração prevista para 27/10 virou clientes isolados, e o PDF começou em 26/11, dois dias depois do marco de 24/11 ([tasks.md, Controle do plano](../../tasks.md)).
- **Dependência do autor para tudo o que é físico.** Build, instalação, ensaio e retorno sanitizado passam por uma única pessoa, e cada rodada exigiu roteiro, identidade de artefato e conferência. O ciclo de feedback ficou longo.
- **Sem ambiente de homologação.** Recriar a configuração de Vercel e Firebase consumiria tempo; a homologação usa produção com conta de teste (D-003).
- **Decisões que dependem da orientadora**, sem registro de resposta: estado da fotografia, inversão da precedência de P116, marco de 06/10 (P02), semântica de `source` (P01), corte do legado, comparação mínima e coleta com terceiros (Q-001 a Q-008).
- **Coordenação entre dois agentes e o autor.** Exigiu regras de dono único por arquivo e por branch (D-006) e consolidações documentais periódicas. Divergências entre documentos apareceram e foram registradas sem reescrever o histórico (por exemplo, E-027 aponta uma divergência interna na `task-12-revisao-estatica.md`).
- **Reprodutibilidade de ensaios.** Commit local inexistente no GitHub, APK sem hash e ensaio sem commit (Q-016). A rodada de 27/11 também não registra commit nem hash (Q-023).
- **Governança pendente.** Por decisão do autor, as mudanças posteriores a 06/10 não foram submetidas à orientadora (D-029).
- **Configuração de produção fora do repositório.** Rules publicadas no console eram de 15/10 até 28/11, segundo o Console; App Check sem enforcement; variáveis da Vercel só verificáveis pelo autor (E-060, E-061, Q-032).
- **Ritmo de integração no fim do ciclo.** Em 27/11 entraram sete PRs de produto e privacidade (#97 a #103) em cerca de cinco horas, e em 28/11 mais nove (#104 a #112), todos com CI verde e nenhum validado em aparelho. A validação física ficou acumulada para os dias seguintes.
- **Esforço não medido.** Sem registro de horas nem de despesas desde o início do acompanhamento (Q-009), não dá para comparar o planejado com o realizado.
