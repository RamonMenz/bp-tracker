# Histórico de prompts enviados a outros agentes (26 a 29/11/2026)

**Natureza deste registro.** Os textos abaixo foram **recuperados do histórico da sessão de
planejamento de 26 a 29/11/2026** (sessão do Claude Code na nuvem), onde o assistente os redigiu para
o autor colar em outros chats. São o texto fornecido ao autor. **O autor pode ter alterado ou
complementado cada prompt antes de enviar**, e o histórico não prova o que foi de fato enviado; o que
foi feito está nos PRs e no [ledger](../relatorio/decisoes-e-evidencias.md). Entram aqui os prompts
ainda não registrados em `docs/prompts/`; P1 e V1 estão em [p1-pdf-web.md](p1-pdf-web.md) e
[v1-voz-capacidade.md](v1-voz-capacidade.md), a auditoria A1 em
[a1-auditoria-projeto-ct.md](a1-auditoria-projeto-ct.md), a consolidação C1 em
[c1-consolidacao-ledger-tasks.md](c1-consolidacao-ledger-tasks.md) e o da voz Web (29/11) em
[v2-voz-web-instalar.md](v2-voz-web-instalar.md).

Os modelos e esforços indicados são os **recomendados na época** (as opções dos produtos mudam).
As datas são as da sessão (UTC). Relevante para o relatório (capítulo 4, metodologia): mostra como
o desenvolvimento assistido por agentes foi delimitado por escopo, guardrails e limite de duas
tentativas por bloqueio.

## Índice

| # | Prompt | Data | Destinatário e configuração recomendada |
|---|---|---|---|
| 1 | [P4 — Endurecimento do PDF Web sem aparelho](#p1) | 26/11/2026 | Claude Code (nuvem), mesmo chat do PDF; esforço high |
| 2 | [Sentry — Privacidade do coletor de erros da Web](#p2) | 26/11/2026 | Claude Code (nuvem), chat novo; esforço high |
| 3 | [Auditoria de leitura de 27/11 (somente leitura)](#p3) | 27/11/2026 | Claude Code (nuvem); Opus 5.5 ou Fable 5.2, esforço high |
| 4 | [T1 — Consolidação documental (PR só de documentação)](#p4) | 27/11/2026 | Claude Code (nuvem); Sonnet 5.5, esforço high |
| 5 | [T2 — Poppler no CI (testes de conteúdo do PDF)](#p5) | 27/11/2026 | Claude Code (nuvem); Sonnet 5.5, esforço high |
| 6 | [T3 — Prazo do jsPDF](#p6) | 27/11/2026 | Claude Code (nuvem); Sonnet 5.5, esforço high |
| 7 | [T6 — Redação do relatório técnico final](#p7) | 27/11/2026 | Claude Code (nuvem); Opus 5.5, esforço high |
| 8 | [Roteiro do pitch narrado (5 minutos)](#p8) | 27/11/2026 | Claude Code (nuvem); Opus 5.5, esforço high |
| 9 | [Q-013 — Mensagem de exceção no coletor nativo (Crashlytics)](#p9) | 27/11/2026 | Claude Code (nuvem); Sonnet 5.5, esforço high |
| 10 | [V2 — Voz Web no produto, atrás de flag](#p10) | 27/11/2026 | Claude Code (nuvem); Sonnet 5.5, esforço high (Opus se travar) |
| 11 | [Revisão cruzada da V2 (PR #99, somente leitura)](#p11) | 27/11/2026 | Claude Code (nuvem) |
| 12 | [P3 — PDF no Android com expo-print](#p12) | 27/11/2026 | Claude Code (nuvem); Opus 5.5, esforço high |
| 13 | [V3 — Voz Android no produto, atrás de flag](#p13) | 27/11/2026 | Codex; modelo de código mais capaz, esforço alto |
| 14 | [Voz Android — redução de "ambiguous-result" sem escolha silenciosa de hipótese](#p14) | 27/11/2026 | Codex; esforço alto |
| 15 | [EAS — APK standalone de teste pelo GitHub Actions](#p15) | 27/11/2026 | Claude Code (nuvem); Opus 5.5, esforço high |
| 16 | [T6 — Continuação e atualização do relatório técnico final](#p16) | 27/11/2026 | Claude Code (nuvem); Opus 5.5, esforço high |
| 17 | [Revisão cruzada de guardrails da voz no produto](#p17) | 27/11/2026 | Claude Code (nuvem); Opus 5.5, esforço high |
| 18 | [Fotografia — investigação experimental do display](#p18) | 28/11/2026 | Claude Code (nuvem); Opus 5.5 ou Fable 5.2, esforço high |
| 19 | [Fotografia — continuação da investigação](#p19) | 28/11/2026 | Claude Code (nuvem); Opus 5.5 ou Fable 5.2, esforço high |
| 20 | [Voz — correção dos achados A1, M3 e M4 no produto](#p20) | 28/11/2026 | Codex; esforço alto |
| 21 | [Fotografia Web no produto, atrás de flag](#p21) | 28/11/2026 | Claude Code (nuvem); Opus 5.5, esforço high |
| 22 | [Estabilização do teste de regras do PDF-20](#p22) | 28/11/2026 | Claude Code (nuvem); Sonnet 5.5, esforço high |
| 23 | [Atualização do PR #105 (relatório técnico final, 3ª passada)](#p23) | 29/11/2026 | Claude Code (nuvem); Opus 5.5, esforço high |

---

<a id="p1"></a>
## 1. P4 — Endurecimento do PDF Web sem aparelho

**Data:** 26/11/2026. **Destinatário:** Claude Code (nuvem), mesmo chat do PDF; esforço high. **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Etapa P4 do plano de PDF: endurecimento e aceite do que é possível SEM aparelho. Leia CLAUDE.md,
constitution.md, specs/spec-relatorio-pdf.md (§2, §3.1, §3.4-3.5, §4, §5) e docs/pdf-relatorio.md.
Crie a branch feat/pdf-relatorio-p4 a partir de origin/staging (d22a2e9 ou mais novo; a P1 e a
P2 já estão mescladas, PRs #87 e #88). Antes de editar, escreva em até 15 linhas o plano e os
arquivos que tocará; depois prossiga.

OBJETIVO: transformar os critérios hoje "Parcial" ou "coberto com dublês" em evidência
objetiva, ou registrar exatamente por que não é possível sem aparelho/fluxo logado. Sem
funcionalidade nova.

ESCOPO (um commit atômico por item)
1. PDF-18 (troca de conta): teste que troca o uid durante a preparação, durante a revisão/
   prévia e durante a geração; nenhuma entrega tardia, prévia revogada, estado limpo.
2. PDF-14/22: toques repetidos, cancelar e gerar de novo; sem gerações concorrentes; liberação
   de URLs e referências; comportamento ao exceder o limite de 3.000 e o prazo de 30 s.
3. PDF-20: teste de leitura concorrente com @firebase/rules-unit-testing (ou o padrão do
   repositório) para a nova função getReadingsForReport: alteração do histórico durante a
   geração não muda o retrato já congelado; nova geração incorpora a alteração. Se o emulador
   não rodar no seu ambiente, escreva o teste, deixe-o ligado ao CI e registre que não foi
   executado localmente.
4. PDF-11/13 (rede e logs): teste que falha se o código do relatório fizer requisição externa
   ou registrar valores, observações ou identificadores no logger/Sentry; verifique no export
   Web (Chromium local, rede externa bloqueada) as requisições durante a geração e liste as
   que NÃO vêm do relatório (por exemplo App Check).
5. PDF-17 (temporários): confirme e documente que na Web não há temporário em disco e que as
   URLs de objeto são revogadas após o consumo; para o Android, apenas registre o que fica
   pendente para a P3.
6. PDF-01/legado: regressão do CSV, do Histórico, do formulário manual e do carregamento sob
   demanda (o jsPDF não pode carregar antes da ação); meça o tempo de abertura do Histórico
   antes e depois do relatório (Chromium local) e registre as condições.
7. PDF-21 (acessibilidade da interface): com testing-library e Chromium, verifique rótulos,
   papéis, ordem de foco e operação por teclado do diálogo, da revisão e do aviso de cobertura;
   alvos >= 48 dp; fonte ampliada sem sobreposição. Não declare conformidade AA completa.
8. Reapresente a matriz PDF-01..22 com três colunas: "automatizado", "validado em aparelho/
   fluxo logado" e "pendente (motivo)". Nunca marque como validado o que só tem teste.

FORA DE ESCOPO: Android/expo-print, voz, fotografia, rules/schema/índices, alteração do CSV,
recursos remotos, metro.config.js, novas dependências, tasks.md.

ENTREGA: commits atômicos; atualize docs/pdf-relatorio.md (matriz e bloco "Registro para o
relatório final" com comandos de reprodução). NÃO faça push, PR nem merge sem autorização
explícita do autor. Rode npm run lint && npm run typecheck && npm test. Relatório final:
o que foi comprovado, o que ficou pendente e por quê. Bloqueio persistente após duas
tentativas: pare e reporte.
```

---

<a id="p2"></a>
## 2. Sentry — Privacidade do coletor de erros da Web

**Data:** 26/11/2026. **Destinatário:** Claude Code (nuvem), chat novo; esforço high. **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Correção de privacidade no coletor de erros da Web (Sentry). Leia CLAUDE.md (§4.4, §4.5),
constitution.md (§2: valores de medição, observações e identificadores não podem integrar logs,
relatórios de falha ou telemetria), src/services/crashReporter.web.ts, crashReporter.web.test.ts,
src/lib/logger.ts e src/lib/logger.test.ts.
Crie a branch fix/sentry-breadcrumbs-privacidade a partir de origin/staging (confira com git fetch
e git log; o HEAD pode ter avançado). Antes de editar, escreva em até 15 linhas o plano e os
arquivos que tocará; depois prossiga.

PROBLEMA (verifique antes de corrigir, não presuma): Sentry.init usa as integrações padrão do
SDK instalado. A integração de breadcrumbs do navegador, com dom ativo por padrão, registra
cliques com o texto/aria-label do elemento, e as linhas do Histórico contêm valores de pressão
(ex.: "128 por 82"). Esses breadcrumbs acompanham qualquer erro enviado. Outras fontes
potenciais no mesmo caminho: breadcrumbs de console, de fetch/xhr (URLs), de history/navegação,
e a mensagem do evento. Confirme, no código do SDK instalado (node_modules/@sentry), quais
breadcrumbs e campos são gerados por padrão antes de decidir o remédio.

OBJETIVO: nenhum valor de medição, texto de observação, nome, e-mail, UID de conta além do
já permitido (uid/docId no contexto), nem conteúdo de elementos da interface saem do
dispositivo para o Sentry, com o mínimo de mudança.

ESCOPO
1. Reproduza o vazamento em teste: monte o init com um transporte/coletor espião, dispare um
   clique em um elemento cujo texto/aria-label contém uma sentinela (ex.: "128 por 82"), capture
   um erro e prove que a sentinela aparece nos breadcrumbs do evento ANTES da correção. O teste
   deve falhar antes e passar depois.
2. Corrija em crashReporter.web.ts da forma mais restritiva viável: desligar breadcrumbs de dom
   (e de console, fetch/xhr, history se carregarem conteúdo ou URLs com dados) ou usar
   beforeBreadcrumb que descarte/limpe o conteúdo; avalie também um beforeSend que remova
   breadcrumbs e campos que não sejam o essencial (tags de scope, tipo e stack do erro).
   Preserve: sendDefaultPii=false, tracesSampleRate=0, sem sessão, sem setUser e a inicialização
   preguiçosa. Justifique a escolha entre desligar e filtrar no próprio código/commit.
3. Teste de regressão com sentinelas (valor de pressão, observação, e-mail, nome) em: clique,
   input, navegação, console, fetch e mensagem de exceção; nenhuma deve chegar ao evento.
4. Confira o lado nativo (crashReporter.native.ts/Crashlytics): só registre, sem alterar, se há
   caminho equivalente de vazamento. Se houver, reporte como pendência separada.

FORA DE ESCOPO: PDF, voz, fotografia, rules, schema, novas dependências, refatorações não
relacionadas, tasks.md, docs fora de um novo docs/sentry-privacidade.md curto (achado, causa,
correção, testes, limites, comandos de reprodução e bloco "Registro para o relatório final").
Não envie nada a um Sentry real nem use DSN de produção.

VERIFICAÇÃO: npm run lint && npm run typecheck && npm test. Registre o que não pôde ser
verificado (chegada ao Sentry real).

ENTREGA: commits atômicos (Conventional Commits, escopo ui/chore). NÃO faça push, PR nem merge
sem autorização explícita do autor. Antes de pedir push, rode git fetch e informe se staging
avançou. Relatório final: causa confirmada, correção, testes, pendências. Bloqueio persistente
após duas tentativas: pare e reporte.
```

---

<a id="p3"></a>
## 3. Auditoria de leitura de 27/11 (somente leitura)

**Data:** 27/11/2026. **Destinatário:** Claude Code (nuvem); Opus 5.5 ou Fable 5.2, esforço high. **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Tarefa: AUDITORIA DE LEITURA do projeto Aferi (repo RamonMenz/bp-tracker). Não implemente nada,
não altere arquivos, não instale dependências, não faça commit, push, PR ou merge. Não faça
operações contra produção. Use consultas de leitura (git, GitHub em leitura, grep). Se precisar
rodar algo, rode só comandos de leitura; se quiser executar testes, diga antes o que e por quê.

Contexto: projeto acadêmico (Feevale, "Projeto - Ciência e Tecnologia"), evolução do BP Tracker
para Aferi. Entregas prometidas no TAP: registro por fotografia, registro por voz, relatório PDF
e relatório técnico final. Avaliação em 08/12/2026, ajustes até 15/12. Em 26/11 o autor decidiu,
operacionalmente, PAUSAR a investigação de fotografia e priorizar PDF e voz. A pausa não
significa fotografia concluída nem substituída pelo manual nem troca de motor. Guardrails:
imagens/áudios só em memória, sem log clínico, sem fallback remoto, confirmação explícita antes
de qualquer escrita, isolamento entre contas, legado preservado.

Base: origin/staging (faça git fetch e registre o commit analisado). Duas frentes foram
desenvolvidas em outros chats: PDF (Claude Code; PRs #87, #88, #89 e correção do Sentry #91) e
voz (Codex; PR #93, branch feat/voz-capacidade). Verifique no GitHub que tudo isso está
mesclado e se existe trabalho em branch/PR/stash que NÃO está em staging.

Leia primeiro: CLAUDE.md, constitution.md, docs/fontes/tap-aferi-v1.0.md, specs/spec-voz.md,
specs/spec-relatorio-pdf.md, specs/spec-fotografia.md (§2 e §5), docs/reavaliacao-2026-11-26.md,
docs/relatorio/decisoes-e-evidencias.md, docs/pdf-relatorio.md, docs/sentry-privacidade.md,
docs/task-12-voz-android.md, docs/task-13-voz-web.md (se existir) e o diff dos PRs #87 a #93.
Leia o CÓDIGO dessas frentes, não só os documentos: src/lib/report/, src/features/report/,
src/features/readings/readings.repo.ts, src/components/bp/ExportPdfDialog.tsx,
native-modules/aferi-local-voice/, src/services/recognition/, demos/android-voice/,
demos/web-voice/, tools/task12/ (e equivalentes), src/features/assisted-entry/.

ENTREGUE, em português, sem repetir o mesmo conteúdo em várias seções:

1. RESUMO (10 linhas): estado real do PDF e da voz, e o maior risco para 08/12.
2. O QUE FOI FEITO, por frente (PDF e voz): para cada item, arquivos/PRs que o sustentam, a
   evidência automatizada, a evidência em aparelho/navegador/fluxo logado (se houver) e o que
   NÃO foi demonstrado. Diferencie código implementado, testado com dublês, demonstrado de
   verdade e validado. Caixas marcadas e declarações de conclusão não são prova.
3. O QUE FALTA, por frente, ligado aos critérios de aceite: matriz PDF-01..22 e VOZ-01..19
   (e, só como lembrete, FOT) com estado real, o que bloqueia e quem resolve (Claude Code,
   Codex ou o autor). Para a voz, percorra falar → reconhecer localmente → interpretar pt-BR →
   revisar/corrigir → confirmar → salvar e diga onde está conectado, onde é simulação e onde
   falta ligar ao produto (rota, contexto de escrita, flag, autolinking).
4. DIVERGÊNCIAS E RISCOS: contradições entre documentos e código; afirmações dos relatos dos
   agentes que o código ou o CI não sustentam; violações ou riscos aos guardrails (privacidade,
   confirmação, legado, contas, temporários); dívidas técnicas; itens esquecidos (ex.: Q-013, o
   coletor nativo repassa error.message ao Crashlytics); conflitos entre frentes.
5. ESTADO DO GIT E DO CI: commit analisado, PRs, branches não mescladas, CI do HEAD de staging
   (consulte os check-runs), documentação desatualizada (tasks.md, ledger, docs/*.md).
6. MARCOS E PRAZO: marcos do TAP (24/11, 08/12, 15/12) contra o estado real; o que é
   realisticamente demonstrável em 08/12 e com quais condições. Não invente horas, custos ou
   datas; se estimar, rotule como estimativa com premissas.
7. PRÓXIMAS TAREFAS INDEPENDENTES, em ordem, cada uma com responsável proposto, resultado
   verificável, dependência real, critério de conclusão e limite de investigação. Separe o que
   exige o autor (aparelho, conta, Dev Client, teste em produção com conta de teste), o que exige
   a orientadora (escopo, P01, P02, estado da fotografia, comparação mínima, voz de terceiros) e
   o que é autônomo.
8. DÚVIDAS ESSENCIAIS, no máximo 8.
9. BLOCO DE TRANSFERÊNCIA para outro agente: commit analisado, fontes, conclusões, incertezas,
   bloqueios, próximas tarefas.

REGRAS: cite arquivos e referências verificáveis; marque o que você não conseguiu verificar;
não use os relatos dos agentes como prova (confira no código/CI); não decida mudança de escopo;
não proponha fallback remoto, troca de motor nem reescrita geral; não transforme a conclusão de
todas as pendências em pré-requisito para uma entrega independente. Não salve arquivos.
```

---

<a id="p4"></a>
## 4. T1 — Consolidação documental (PR só de documentação)

**Data:** 27/11/2026. **Destinatário:** Claude Code (nuvem); Sonnet 5.5, esforço high. **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Tarefa T1: PR SÓ DE DOCUMENTAÇÃO consolidando o estado do projeto Aferi (repo RamonMenz/bp-tracker).
Sem mudança de código. Leia CLAUDE.md e constitution.md. Faça git fetch e crie a branch
docs/consolidacao-27-11 a partir de origin/staging (registre o commit base; 1140197 ou mais novo).
Antes de editar, escreva em até 15 linhas o plano e os arquivos que tocará; depois prossiga.

Contexto: duas frentes entraram em staging: PDF Web (PRs #87, #88, #89, #91) e voz (PR #93,
branch feat/voz-capacidade, feita pelo Codex). Uma auditoria de leitura de 27/11 achou
documentação desatualizada e divergências. Você é o único agente autorizado a editar tasks.md
nesta consolidação (regra D-006 do ledger).

Leia: docs/reavaliacao-2026-11-26.md, docs/relatorio/decisoes-e-evidencias.md,
docs/pdf-relatorio.md, docs/sentry-privacidade.md, docs/task-12-voz-android.md,
docs/task-13-voz-web.md, tasks.md (TASK-12, 13, 23-26 e os parágrafos de 26/11), e o diff dos
PRs #92 e #93. VERIFIQUE cada fato no repositório ou no GitHub antes de registrá-lo; não copie
das conversas.

ESCOPO
1. Ledger (docs/relatorio/decisoes-e-evidencias.md): NÃO reescreva entradas antigas; acrescente
   novas, citando as superadas.
   - Evidências a partir de E-026: PR #93 e seu conteúdo; resultados da V1 de voz (Samsung
     Android 17/API 37 e Chrome 158, conforme registrados em task-12 e task-13, indicando o que
     foi observado, em que condições e o que NÃO foi: decimal, escala mista, dois pares, negativa
     de permissão na Web, cancelamento real na Web, TalkBack, rede/retenção do serviço); nota de
     que E-009, E-010 e E-011 foram superadas pelo #93; contagem de commits main..staging
     (confira o número atual; era 139, hoje 186); CI do PR #93 (confira: App, Functions, Rules,
     Bridge OCR e o resumo de testes, inclusive testes PULADOS).
   - Divergências abertas, como pendências Q novas: (a) 8 testes de conteúdo do PDF ficam
     pulados no CI porque o runner não tem poppler (render-report-pdf.test.ts usa describe.skip);
     (b) a V1 de voz não é reproduzível a partir de um commit do GitHub: o APK registrado vem do
     commit 66cc97c, que NÃO existe no repositório (confirme com git cat-file), o APK posterior à
     correção de permissão não tem hash registrado e o ensaio no Chrome não registra commit;
     (c) o prazo de 30 s do PDF não cobre o import do jsPDF (confira useReportPdf.ts e
     report-pdf-pipeline.ts); (d) Q-013 confirmado em crashReporter.native.ts; (e) critério de
     privacidade da voz (VOZ-13/15) sem decisão; (f) qual branch alimenta a Vercel de produção é
     desconhecido; (g) rules com voice e a Function onUserDelete em produção sem verificação.
   - Diário: uma entrada datada desta consolidação.
2. tasks.md: notas de avanço nas TASK-12 e TASK-13 substituindo, por nova nota datada, as
   afirmações superadas ("Kotlin não compilado", "model-missing") sem apagar o histórico; nota
   em TASK-23-26 se algo mudou. NÃO marque nenhuma caixa.
3. docs/pdf-relatorio.md §12: corrija o que ficou desatualizado (P4 "sem push", instrução de
   git switch para branch já mesclada) mantendo a nota de atualização existente.
4. Docs/reavaliacao-2026-11-26.md: acrescente nota datada de que o número de commits mudou para
   o valor atual e remeta ao ledger; não reescreva o corpo.
5. Verifique que todos os links relativos dos arquivos tocados existem.

FORA DE ESCOPO: qualquer código, workflows, testes, dependências, outros docs, decisões de escopo.
Não declare nenhuma funcionalidade concluída. Marque como "não verificado" o que não conseguir
confirmar. Horas e despesas permanecem "não informado".

ENTREGA: commits atômicos (Conventional Commits, tipo docs, escopo plano). Peça ao autor
autorização antes de push e PR; antes de pedir, rode git fetch e informe se staging avançou.
Relatório final: o que registrou, o que não conseguiu verificar. Bloqueio persistente após duas
tentativas: pare e reporte.
```

---

<a id="p5"></a>
## 5. T2 — Poppler no CI (testes de conteúdo do PDF)

**Data:** 27/11/2026. **Destinatário:** Claude Code (nuvem); Sonnet 5.5, esforço high. **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Tarefa T2: fazer o CI executar os 8 testes de conteúdo do PDF que hoje ficam PULADOS (repo
RamonMenz/bp-tracker). Leia CLAUDE.md, .github/workflows/ci.yml (job "App") e
src/features/report/render-report-pdf.test.ts (usa describe.skip quando pdftotext/pdftoppm não
existem). Faça git fetch e crie a branch ci/poppler-pdf a partir de origin/staging. Antes de
editar, escreva em até 10 linhas o plano; depois prossiga.

Problema: o CI reporta testes aprovados, mas os que conferem o PDF real (valores, acentos, ordem,
via pdftotext/pdftoppm) são pulados porque o runner não tem poppler. O "CI verde" não cobre os
bytes do PDF.

ESCOPO
1. No job App do ci.yml, instale poppler-utils antes dos testes (apt-get update e install -y,
   com falha visível se não instalar) e registre a versão no log.
2. Evite que o problema se repita: quando a variável CI estiver definida e o poppler não existir,
   o teste deve FALHAR com mensagem clara, em vez de pular. Fora do CI, o comportamento atual
   (pular com poppler ausente) continua. Mudança mínima no arquivo de teste; não altere o
   comportamento do renderizador.
3. Não altere versões de Node/Java, outros jobs, dependências ou o código do produto.

VERIFICAÇÃO: rode localmente lint, typecheck e o arquivo de teste (se o poppler existir no
ambiente, confirme que os 8 testes rodam; se não existir, confirme que fora do CI pulam e com
CI=true falham). O resultado decisivo é o CI do PR: o log do job App deve mostrar 0 pulados nesse
arquivo. Não desligue nem relaxe nenhum teste para obter verde. Se algum dos 8 falhar no runner,
reporte a falha e a diferença de ambiente, sem mascarar.

ENTREGA: commits atômicos (ci/test). Peça ao autor autorização para push e PR; o CI só roda no
PR. Depois do CI, informe o resumo de testes (aprovados e pulados). Bloqueio persistente após
duas tentativas: pare e reporte.
```

---

<a id="p6"></a>
## 6. T3 — Prazo do jsPDF

**Data:** 27/11/2026. **Destinatário:** Claude Code (nuvem); Sonnet 5.5, esforço high. **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Tarefa T3: o prazo de 30 s do relatório PDF não cobre o import do jsPDF/AutoTable. Leia CLAUDE.md,
src/features/report/useReportPdf.ts e report-pdf-pipeline.ts e docs/pdf-relatorio.md §8.1.
Branch fix/pdf-prazo-jspdf a partir de origin/staging (git fetch antes). Plano em até 10 linhas
antes de editar.

Problema (verifique): o import de jsPDF/AutoTable (~486 KB) acontece dentro de render(), fora do
withDeadline; se o chunk travar, o diálogo fica em "Preparando…" até o usuário cancelar.
Corrija para que o carregamento do jsPDF fique dentro do prazo (ou carregue-o antes de render,
dentro do withDeadline), com mensagem amigável em pt-BR e nova tentativa funcionando. Escreva
primeiro um teste que falha antes da correção. Não altere o CSV, o modelo, os dados ou as
mensagens não relacionadas; sem novas dependências. Corrija o texto de docs/pdf-relatorio.md
§8.1 e a decisão D-008 só se ficarem imprecisas (nota datada, sem apagar histórico).
Rode lint, typecheck e testes (o CI instala poppler agora). Peça autorização ao autor antes de
push e PR. Bloqueio persistente após duas tentativas: pare e reporte.
```

---

<a id="p7"></a>
## 7. T6 — Redação do relatório técnico final

**Data:** 27/11/2026. **Destinatário:** Claude Code (nuvem); Opus 5.5, esforço high. **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Tarefa T6: REDIGIR o relatório técnico final do projeto Aferi (repo RamonMenz/bp-tracker). Só
documentação. Faça git fetch e crie a branch docs/relatorio-final a partir de origin/staging.
Antes de editar, escreva em até 15 linhas o plano; depois prossiga.

ORIENTAÇÃO DA PROFESSORA (entrega): o relatório deve incluir tudo o que foi desenvolvido, como
foi desenvolvido e com que resultados. Formato livre, quanto mais completo melhor. Deve incluir:
identificação do autor e do projeto, metodologia, desenvolvimento, dificuldades encontradas,
resultados, conclusão e referências bibliográficas. A apresentação (pitch narrado de até 5 min)
é OUTRO documento; não o escreva aqui.

Leia: constitution.md, docs/fontes/tap-aferi-v1.0.md (o TAP P019-P024 define seções do relatório
final: contextualização, referencial teórico, trabalhos correlatos, metodologia, desenvolvimento,
decisão técnica documentada, comparação entre abordagens, resultados, discussão crítica,
considerações finais), os três specs, docs/relatorio/decisoes-e-evidencias.md (fonte principal),
docs/reavaliacao-2026-11-26.md, docs/baseline-legado.md, docs/arquitetura-ia.md, docs/revisao-specs.md,
docs/pdf-relatorio.md, docs/sentry-privacidade.md, docs/task-12-voz-android.md,
docs/task-13-voz-web.md, docs/task-07-*, docs/task-09-* (use os resumos e conclusões; não
transcreva), docs/pocs-fotografia-voz.md, tasks.md. Verifique os fatos no repositório antes de
afirmá-los.

ENTREGUE em docs/relatorio/ (arquivos em Markdown, um por capítulo, mais um índice
docs/relatorio/README.md): 1 identificação; 2 contextualização e justificativa; 3 referencial
teórico e trabalhos correlatos; 4 metodologia (inclusive o desenvolvimento assistido por agentes
de IA, o ledger de decisões e as regras de evidência); 5 desenvolvimento (legado × produzido
neste ciclo, arquitetura, fotografia, voz, PDF, privacidade, correções de segurança); 6 decisão
técnica e comparação entre abordagens, declarando exatamente o que foi e o que NÃO foi comparado;
7 resultados, por modalidade, com o nível de evidência (implementado, testado com dublês,
demonstrado, validado); 8 dificuldades encontradas; 9 discussão crítica e limitações; 10
conclusão; 11 referências bibliográficas; 12 trabalhos futuros.

REGRAS DE HONESTIDADE (inegociáveis): não declare funcionalidade concluída sem a evidência
exigida pelas specs; fotografia: relate o resultado negativo e suas condições, sem concluir
inviabilidade universal nem fingir sucesso; voz: capacidade demonstrada nas demos isoladas, não
integrada ao produto; PDF: Web implementada e testada, Android inexistente, nada validado em
fluxo logado. Marcos do TAP vencidos (27/10, 10/11, 24/11) declarados com as datas reais, sem
retrodatação. Horas, despesas e saldo: "não informado". A homologação foi feita em produção com
conta de teste (D-003), declarar como limitação. Não invente números, citações ou resultados.
REFERÊNCIAS: use só as que você puder verificar (documentação oficial de ML Kit, Tesseract,
Android SpeechRecognizer, Web Speech, jsPDF, LGPD, WCAG; trabalhos acadêmicos só se confirmados
por busca); marque as demais como "a confirmar pelo autor". Itens que dependem do autor (dados
reais, nome da orientadora, resultados de testes pendentes) entram como lacunas explícitas
"[PENDENTE: ...]", sem preenchimento.

FORA DE ESCOPO: código, workflows, specs, tasks.md, decisões de escopo, o pitch. Peça ao autor
autorização antes de push e PR. Relatório final no chat: capítulos entregues, lacunas
[PENDENTE], fatos que você não conseguiu verificar. Bloqueio persistente após duas tentativas:
pare e reporte.
```

---

<a id="p8"></a>
## 8. Roteiro do pitch narrado (5 minutos)

**Data:** 27/11/2026. **Destinatário:** Claude Code (nuvem); Opus 5.5, esforço high. **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Tarefa: escrever o ROTEIRO do pitch narrado (máximo 5 minutos) do projeto Aferi (repo
RamonMenz/bp-tracker). Só documentação, em docs/relatorio/pitch.md, em branch
docs/pitch-roteiro a partir de origin/staging. Antes de escrever, leia constitution.md,
docs/reavaliacao-2026-11-26.md, docs/relatorio/decisoes-e-evidencias.md, docs/pdf-relatorio.md,
docs/task-19-roteiro-demonstracao.md e tasks.md. Verifique os fatos antes de usá-los.

Requisitos: texto narrado de até 5 minutos (cerca de 600 a 700 palavras, marque o tempo por
bloco), em português, primeira pessoa do autor, com: problema e público (automonitoramento de
pressão, idosos), o que existia antes e o que foi feito neste ciclo, demonstração (indique para
cada trecho qual tela mostrar e o que dizer), resultados honestos por modalidade (fotografia:
funciona em fonte comum, falhou em sete segmentos, com a investigação documentada; voz:
reconhecimento local demonstrado nas demos isoladas; PDF: Web), dificuldades, aprendizados e
próximos passos. Declare limitações sem esconder. Inclua lista de pré-requisitos da demonstração,
um plano B gravado sem dados reais se algo falhar e uma checklist de ensaio. Use só dados
sintéticos na demo. Não afirme o que não está validado. Peça autorização ao autor antes de push e
PR.
```

---

<a id="p9"></a>
## 9. Q-013 — Mensagem de exceção no coletor nativo (Crashlytics)

**Data:** 27/11/2026. **Destinatário:** Claude Code (nuvem); Sonnet 5.5, esforço high. **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Tarefa: redigir a mensagem de exceção também no coletor nativo (Crashlytics), como já foi feito
na Web (docs/sentry-privacidade.md). Leia CLAUDE.md §4.4-4.5, constitution.md §2,
src/services/crashReporter.native.ts e crashReporter.web.ts (padrão a seguir) e seus testes.
Branch fix/crashlytics-privacidade a partir de origin/staging. Plano em até 10 linhas.

Hoje crashReporter.native.ts repassa toError(error) com a mensagem crua ao Crashlytics. Troque a
mensagem por um texto fixo, preservando tipo, stack e o scope como jsErrorName; mantenha o
contexto já sanitizado. Escreva primeiro um teste com sentinelas (valor de pressão, observação,
e-mail, nome na mensagem e na causa) que falhe antes e passe depois. Registre em
docs/sentry-privacidade.md (nota datada) o lado nativo e a perda do texto da mensagem. Não
altere o Web nem outros arquivos. Rode lint, typecheck e testes. Peça autorização ao autor antes
de push e PR.
```

---

<a id="p10"></a>
## 10. V2 — Voz Web no produto, atrás de flag

**Data:** 27/11/2026. **Destinatário:** Claude Code (nuvem); Sonnet 5.5, esforço high (Opus se travar). **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Tarefa V2: integrar o registro por voz (Web) ao produto ATRÁS DE UMA FLAG DESLIGADA POR PADRÃO.
Leia CLAUDE.md, constitution.md, specs/spec-voz.md (§2-§5, §7), docs/task-13-voz-web.md,
docs/reavaliacao-2026-11-26.md, docs/relatorio/decisoes-e-evidencias.md,
src/features/readings/confirmed-assisted-reading.ts, assisted-reading-writer.ts,
src/features/assisted-entry/useVoiceReview.ts, useWebVoiceReview.web.ts,
src/services/recognition/web-voice.web.ts, src/features/privacy/useConsentGate.ts,
src/features/auth/useSession.tsx, app/(app)/index.tsx. Branch feat/voz-produto a partir de
origin/staging (git fetch antes). Plano em até 15 linhas antes de editar.

ESCOPO
1. Hook de AssistedWriteContext: uid atual, epoch novo a cada login (inclusive o mesmo uid),
   hasConsent (useConsentGate) e persistenceEnabled vindo de uma flag EXPO_PUBLIC_* nova,
   desligada por padrão, documentada em .env.example (sem valores) e lida via app.config.ts.
2. Em app/(app)/index.tsx, entrada "Registrar por voz" que só aparece com flag ligada E
   capacidade local verificada; carregada sob demanda (import dinâmico); sem deslocar o
   formulário manual. Com a flag desligada, o build não inicializa voz, microfone nem workers
   (VOZ-01); teste de guarda de bundle.
3. Fluxo completo no modo recognition: falar -> resultado final -> interpretação -> revisão
   editável -> "Confirmar e salvar medição" explícito -> uma única escrita source:'voice' pelo
   repositório existente. Cancelar, falha, silêncio, parcial, comando de voz ou ausência de
   confirmação NÃO escrevem nem enfileiram offline. Transcrição e confiança não vão ao documento.
   Troca de conta descarta tudo.
4. Testes: @firebase/rules-unit-testing (padrão do repositório) para a escrita única,
   rejeições e isolamento; testes de hook/tela para cancelamento, toques repetidos, resposta
   tardia, troca de conta. O reconhecedor nos testes é SIMULADO e deve estar rotulado assim.
FORA DE ESCOPO: Android/autolinking, fotografia, PDF, rules/schema (já aceitam voice), mudar o
parser, fallback remoto, habilitar a flag em qualquer ambiente, tasks.md. Registre em
docs/voz-produto.md (decisões, testes, limites, bloco "Registro para o relatório final"). Peça
autorização ao autor antes de push e PR; depois do PR, o autor pedirá revisão cruzada de
confirmação/cancelamento/troca de conta. Bloqueio persistente após duas tentativas: pare e
reporte.
```

---

<a id="p11"></a>
## 11. Revisão cruzada da V2 (PR #99, somente leitura)

**Data:** 27/11/2026. **Destinatário:** Claude Code (nuvem). **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Tarefa: REVISÃO CRUZADA, SOMENTE LEITURA, do PR #99 (V2: registro por voz Web no produto,
atrás de flag) do projeto Aferi (repo RamonMenz/bp-tracker). NÃO altere arquivos, não faça
commit, push, PR ou merge, não instale dependências. Faça git fetch; analise origin/staging
(o merge do #99 é efb68d7) e o diff do PR no GitHub. Leia antes: CLAUDE.md, constitution.md
(§2, §3, §4), specs/spec-voz.md (§2-§5), docs/voz-produto.md, docs/task-13-voz-web.md,
src/features/readings/confirmed-assisted-reading.ts, assisted-reading-writer.ts, os arquivos
novos ou alterados no PR (use a lista de arquivos do PR), app/(app)/index.tsx, .env.example,
app.config.ts, firestore.rules (source) e os testes do PR.

Verifique, citando arquivo e linha, cada item como OK, RISCO ou VIOLAÇÃO:
1. Nenhuma escrita ou fila offline do Firestore antes do clique explícito em "Confirmar e
   salvar medição"; reconhecimento, parsing, edição, silêncio, parcial, comando de voz e
   cancelamento não escrevem.
2. Uma única escrita por confirmação (toques repetidos, retry, reenvio) e source 'voice'
   só após confirmação.
3. Cancelamento, resposta tardia, nova tentativa, sair da tela e background não restauram o
   fluxo nem salvam.
4. Troca de conta (inclusive o mesmo uid com novo login): o epoch invalida tudo; nada da conta
   anterior é salvo.
5. Flag desligada por padrão: sem a flag, nenhum código de voz é carregado/inicializado, não
   há pedido de microfone, e o registro manual é idêntico (VOZ-01). Confira app.config.ts e o
   comportamento de EXPO_PUBLIC_WEB_VOICE_ENABLED com valor vazio, "false" e "0".
6. Transcrição, hipóteses e confiança NÃO entram no documento, na nota, em logs, no Sentry
   ou em mensagens de erro.
7. Sem fallback remoto; sem getUserMedia paralelo; instalação de modelo só por ação do usuário.
8. Consentimento (hasConsent) e persistenceEnabled realmente revalidados após cada await.
9. Qualidade dos testes: o que é reconhecedor SIMULADO está rotulado; algum teste passaria
   mesmo com a regra quebrada (teste vazio)? Há teste de rules/emulador da escrita única?
10. Impacto no legado: formulário manual, histórico, CSV, PDF, performance de carga.
11. Risco de produção: o que acontece se a flag for ligada acidentalmente; quais rules
    precisam estar publicadas.

ENTREGUE no chat, em português: veredito (aprovar / aprovar com ressalvas / bloquear a
habilitação da flag), lista de achados por severidade com arquivo:linha, causa, cenário de falha
e correção sugerida (sem aplicá-la), itens OK, o que você não conseguiu verificar. Não use o
relato do autor do PR como prova: confira no código. Não proponha troca de motor, fallback
remoto nem reescrita. Se quiser executar testes, avise antes e diga por quê.
```

---

<a id="p12"></a>
## 12. P3 — PDF no Android com expo-print

**Data:** 27/11/2026. **Destinatário:** Claude Code (nuvem); Opus 5.5, esforço high. **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Tarefa P3: relatório PDF no ANDROID com expo-print (repo RamonMenz/bp-tracker). Leia CLAUDE.md,
constitution.md, specs/spec-relatorio-pdf.md (§2, §3.3-3.5, §4, §5, §7), docs/pdf-relatorio.md,
src/features/report/*, src/lib/report/*, report-pdf-platform.* e ExportPdfDialog.tsx.
Faça git fetch e crie a branch feat/pdf-android a partir de origin/staging. Plano em até 15
linhas antes de editar.

OBJETIVO: no Android, "Gerar relatório PDF" gera o MESMO relatório (cabeçalho, cobertura, médias
com N, gráfico, tabela completa) a partir do MESMO modelo e o compartilha pelo sistema.
Decisão congelada: expo-print no Android (jsPDF no Android está descartado; não o use).

ESCOPO
1. Dependência: expo-print compatível com SDK 57 (verifique a versão, ex. ~57.0.2, via npm view e
   o expo install --check; não use latest). Registre a versão e justifique.
2. Template HTML/CSS autocontido em src/features/report/ a partir do modelo (src/lib/report):
   A4 retrato, texto >= 10 pt na tabela, cabeçalho de tabela repetido (thead em
   table-header-group), linhas sem quebrar no meio (page-break-inside: avoid), numeração de
   páginas quando suportada, observações longas com quebra e continuidade, gráfico em SVG
   inline calculado pelas MESMAS coordenadas/dados do gráfico Web (reutilize a lógica pura de
   pontos; séries distintas por traço/marcador além da cor). Sem recursos remotos (CDN, fontes,
   imagens, URLs), sem scripts; escape de TODO texto variável (observações com HTML/URL/aspas
   são texto literal).
3. Adaptador Android (substitua o inerte report-pdf-platform.native.ts): printToFileAsync ->
   arquivo no cache privado -> Sharing.shareAsync com mimeType application/pdf. Nome sem
   identificador pessoal (aferi-relatorio-AAAA-MM-DD_a_AAAA-MM-DD.pdf). NUNCA copie para
   documentDirectory. Limpeza: apagar o arquivo depois que o compartilhamento terminar ou for
   cancelado, sem apagar enquanto o consumidor lê; varredura limitada de resíduos
   (aferi-relatorio-*.pdf antigos no cache) na próxima geração. Mensagens amigáveis em pt-BR,
   nunca error.message cru; logger sem valores, observações ou identificadores.
4. UI: mostrar o botão no Android no Histórico; sem pré-visualização embutida (declare);
   estados, cancelamento, uma geração por vez, troca de conta invalida o resultado e a
   entrega (mesmo comportamento do Web; reaproveite useReportPdf).
5. Guardas: o bundle Android NÃO pode importar jsPDF/AutoTable (existe teste de importação
   estática; mantenha-o verde); o Web não importa expo-print.

TESTES: template (conteúdo, escape, ausência de http/https/script/@import/url externa, números
do exemplo da spec: 130,0/90,0 N=3 e pulso 70,0 N=2); adaptador com expo-print/expo-sharing
simulados (sucesso, cancelamento, falha, limpeza, resíduos); comportamento do hook no Android.
Como aproximação (rotule como tal, NÃO equivale ao motor do Android), renderize o HTML em
Chromium (page.pdf do Playwright, se disponível) e confira com pdftotext/pdftoppm. Rode lint,
typecheck e testes (o CI instala poppler). Não altere o CSV, o fluxo Web, rules, schema,
metro.config.js nem tasks.md.

DOCUMENTAÇÃO: docs/pdf-android.md com decisões, versões, matriz PDF-15/16/17 (e o que mudou nos
demais) separando "automatizado", "validado em aparelho" e "pendente", e o bloco "Registro para o
relatório final". O build e a validação no Samsung são do autor (build novo da EAS necessário;
liste exatamente o que o autor deve conferir no aparelho: abrir o PDF no leitor externo, A4,
cinza, quebras de página, observação longa, acentos, cancelar o compartilhamento).

ENTREGA: commits atômicos; peça autorização ao autor antes de push e PR. Não declare o Android
validado. Bloqueio persistente após duas tentativas: pare e reporte (sem trocar de biblioteca).
```

---

<a id="p13"></a>
## 13. V3 — Voz Android no produto, atrás de flag

**Data:** 27/11/2026. **Destinatário:** Codex; modelo de código mais capaz, esforço alto. **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Tarefa V3: levar o registro por voz ANDROID ao produto, atrás de flag desligada por padrão (repo
RamonMenz/bp-tracker). Leia CLAUDE.md, constitution.md, specs/spec-voz.md (§2-§5, §7),
docs/voz-produto.md (V2, Web), docs/task-12-voz-android.md, docs/reavaliacao-2026-11-26.md,
native-modules/aferi-local-voice/**, src/services/recognition/voice-android.native.ts,
src/features/assisted-entry/useAndroidVoiceReview.ts, o que a V2 criou (contexto de escrita,
entrada em app/(app)/index.tsx, flag EXPO_PUBLIC_WEB_VOICE_ENABLED), package.json, app.config.ts
e .env.example. Faça git fetch e crie a branch feat/voz-android-produto a partir de
origin/staging. Plano em até 15 linhas antes de editar.

OBJETIVO: no app Android do produto (BP Tracker), a mesma entrada "Registrar por voz" da V2,
usando o reconhecedor local do Android, até uma leitura source:'voice' confirmada pelo usuário.
Flag NOVA EXPO_PUBLIC_ANDROID_VOICE_ENABLED, desligada por padrão, documentada em .env.example.

DECISÃO DO AUTOR (já tomada): aceitar que o manifesto do produto declare RECORD_AUDIO (vem do
módulo de voz). O pedido em tempo de uso continua só por ação explícita do usuário; com a flag
desligada nada o inicia.

ESCOPO
1. Autolinking do módulo local no produto: configure expo.autolinking.nativeModulesDir no
   package.json para ./native-modules, EXCLUINDO aferi-photo-capture (a fotografia está pausada e
   fora do produto). Só o bloco expo.autolinking de package.json; NÃO altere package-lock.json
   nem dependências (outra branch, feat/pdf-android, adiciona expo-print e é dona do lock).
   Verifique com expo-modules-autolinking resolve --platform android --json (raiz) que o módulo
   de voz entra e o de fotografia não, e com expo prebuild --platform android --no-install em
   diretório temporário que o manifesto resultante tem RECORD_AUDIO e NÃO tem CAMERA nova.
   Não gere nem comite a pasta android.
2. Entrada Android no produto: reaproveite o contexto de escrita e a revisão da V2, montando
   useAndroidVoiceReview em modo recognition (porta de confirmação). Carregamento sob demanda
   (o binding nativo só é carregado quando o usuário toca; sem a flag, nada de voz é importado,
   inicializado ou pede permissão; registro manual idêntico, VOZ-01).
3. Capacidade: a entrada só aparece se a verificação local de pt-BR (API 33+, pt-BR em
   installedOnDeviceLanguages) passar; senão, mensagem fixa em pt-BR e manual. Nunca
   fallback remoto, nunca download automático de modelo.
4. Invariantes (iguais à V2): nada é escrito nem enfileirado antes de "Confirmar e salvar
   medição"; uma única escrita por confirmação; cancelar, falha, silêncio, parcial, background,
   perda de foco e troca de conta (epoch) descartam tudo; transcrição e confiança nunca vão ao
   documento, nota, logs ou Sentry/Crashlytics; mensagens fixas.
5. Testes: reaproveite o padrão da V2 (rules-unit-testing para escrita única e rejeições; hook
   e tela para cancelamento, toques repetidos, resposta tardia, troca de conta); guarda de bundle
   (flag desligada = sem voz); o reconhecedor nos testes é SIMULADO e deve estar rotulado assim.
   Lint, typecheck e testes verdes. Se o emulador do Firestore rodar no seu ambiente, rode
   npm run test:rules; senão deixe no CI e registre.

FORA DE ESCOPO: PDF, expo-print, package-lock.json, dependências novas, fotografia, Web,
firestore.rules/schema (já aceitam voice), parser, EAS/builds (o autor dispara o build),
habilitar a flag em qualquer ambiente, tasks.md. Documente em docs/voz-android-produto.md
(decisões, testes, limites, comandos para o autor testar no aparelho depois do build novo, bloco
"Registro para o relatório final"). Não compile Kotlin se o ambiente não permitir; registre como
não verificado. Peça autorização ao autor antes de push e PR. Bloqueio persistente após duas
tentativas: pare e reporte.
```

---

<a id="p14"></a>
## 14. Voz Android — redução de "ambiguous-result" sem escolha silenciosa de hipótese

**Data:** 27/11/2026. **Destinatário:** Codex; esforço alto. **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Tarefa: reduzir falsos "ambiguous-result" na voz Android sem escolher hipótese silenciosamente
(repo RamonMenz/bp-tracker). Leia CLAUDE.md, constitution.md, specs/spec-voz.md (§2, §3.3, §5,
§7), docs/task-12-voz-android.md, native-modules/aferi-local-voice/**/LocalSpeech.kt,
src/services/recognition/voice-android.native.ts, android-voice-session.ts,
voice-capture-contract.ts, src/domain/interpret-voice-pt-br.ts, final-transcript.ts,
useVoiceReview.ts, useAndroidVoiceReview.ts. git fetch; branch fix/voz-hipoteses a partir de
origin/staging. Plano em até 15 linhas antes de editar.

EVIDÊNCIA (teste real do autor no Samsung, relato): frases curtas ("cento e vinte por oitenta",
"sistólica cento e vinte, diastólica oitenta") falharam 10 de 10, a maioria com
ambiguous-result (o código recusa quando RESULTS_RECOGNITION traz mais de um texto distinto) e
às vezes com revisão de campos vazios; as mesmas frases com "pulso setenta e dois" deram certo 6
de 6. Hipótese a verificar: o reconhecedor devolve n-best com textos diferentes e a recusa
automática descarta casos em que todas as hipóteses significariam os mesmos valores.

ESCOPO
1. Nativo: em vez de ambiguous-result imediato, devolver ao JS a lista de hipóteses distintas
   (máx. 5, trim, cada <= 2000 caracteres, só em memória, sem log, sem arquivo). Preserve tudo
   que já existe: somente onResults, createOnDeviceSpeechRecognizer, ciclo de vida,
   cancelamento e limpeza. Mantenha a recusa nativa para listas vazias ou fora dos limites.
2. JS: interpretar CADA hipótese com interpretVoice. Se TODAS produzirem exatamente o mesmo
   CandidateSet (mesmos campos, status e valores), aceitar esse conjunto. Se qualquer uma
   diferir (inclusive uma resultar em campos vazios e outra em candidatos), recusar como
   ambiguous-result. NUNCA escolher a primeira ou a de maior confiança. Descartar as hipóteses
   imediatamente após a interpretação; nada delas em estado React, documento, nota, log,
   Crashlytics ou Sentry. Mensagens fixas.
3. Diagnóstico SEM CONTEÚDO, só no cliente de avaliação (demos/android-voice), em memória:
   número de hipóteses (1, 2, 3+) e se as interpretações concordaram (sim/não). Sem texto, sem
   valores, sem posições.
4. A confirmação continua obrigatória; esta mudança não altera escrita nem o modo recognition.
5. Testes: mesmas interpretações com formas de superfície diferentes ("12 por 8" e "doze por
   oito") => aceita; interpretações diferentes => ambiguous-result; vazio versus candidato =>
   recusa; privacidade com sentinelas (nada das hipóteses em estado, logs ou erros); toques
   repetidos e cancelamento preservados. Lint, typecheck e testes verdes.
FORA DE ESCOPO: Web, parser (não adicione "x"/"vezes" sem evidência), produto, PDF, tasks.md,
fallback remoto. Atualize docs/task-12-voz-android.md com nota datada (achado, mudança, limites,
o que o autor deve repetir no aparelho, bloco "Registro para o relatório final"). Não compile
Kotlin se o ambiente não permitir; registre como não verificado. Peça autorização ao autor antes
de push e PR. Bloqueio persistente após duas tentativas: pare e reporte.
```

---

<a id="p15"></a>
## 15. EAS — APK standalone de teste pelo GitHub Actions

**Data:** 27/11/2026. **Destinatário:** Claude Code (nuvem); Opus 5.5, esforço high. **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Tarefa: gerar um APK STANDALONE de teste do BP Tracker pela EAS, disparado pelo GitHub Actions, com
o log visível para você iterar sozinho (repo RamonMenz/bp-tracker). O autor estará SEM PC por dois
dias; você deve conduzir o ciclo. Leia CLAUDE.md, eas.json, .github/workflows/eas-build.yml,
app.config.ts, docs/voz-android-produto.md, docs/pdf-android.md. Faça git fetch e crie a branch
feat/eas-standalone a partir de origin/staging. Plano em até 15 linhas antes de editar.

AUTORIZAÇÃO: você pode fazer push da sua branch e abrir PR para staging; NÃO faça merge. Você
também pode disparar o workflow na sua branch (workflow_dispatch com ref = a branch) se tiver a
ferramenta; se não tiver, diga ao autor exatamente o que clicar (Actions > EAS Build > Run
workflow, escolhendo a branch e o perfil).

CONTEXTO: o app é Expo SDK 57 (config dinâmica em app.config.ts). O build de agosto do Dev Client
funcionou; o workflow eas-build.yml falhou em 1 segundo no passo "eas env:pull". Provável causa:
secret EXPO_TOKEN ausente (o autor o criará agora). O estado atual de staging acrescentou módulos
nativos (expo-print; módulo local de voz native-modules/aferi-local-voice, Kotlin NUNCA compilado)
que exigem build novo. Dev Client precisa de Metro no PC; precisamos de um APK que EMBUTA o
JavaScript. Pesquise a documentação atual da EAS antes de decidir sintaxe (eas.json: perfil
com developmentClient false, distribution internal, android.buildType apk, campo environment, env;
eas env:pull; secrets) e registre as fontes.

ESCOPO
1. eas.json: novo perfil (ex.: "standalone-teste") derivado de "development", SEM developmentClient,
   APK, usando o ambiente de variáveis development da EAS, com
   EXPO_PUBLIC_ANDROID_VOICE_ENABLED = "true" SOMENTE nesse perfil. Não altere os perfis
   development, preview e production.
2. Workflow: estenda eas-build.yml com workflow_dispatch input "profile" (development | o novo),
   mantendo o comportamento atual do development. Para o novo perfil: eas env:pull do ambiente
   correto, eas build --non-interactive SEM --no-wait, de modo que o log completo (incl. erros de
   Gradle/Kotlin) fique no GitHub; timeout-minutes; concurrency 1; imprimir ao final a URL da página
   do build. NUNCA imprimir valores de variáveis ou do token (não use cat/printenv em .env.local;
   cuide do masking). EXPO_TOKEN apenas via secrets.EXPO_TOKEN.
3. Privacidade: liste (só NOMES) quais EXPO_PUBLIC_* seriam embutidas no APK e avise se houver
   token de depuração (ex.: de App Check). O APK é de uso interno do autor, mas registre o risco.
4. Iteração: se o build falhar, leia o log (get_job_logs) e corrija a causa na sua branch (Kotlin,
   Gradle, config). Cada tentativa consome a cota gratuita da EAS: faça no MÁXIMO 3 builds. Se a
   3ª falhar, pare e relate o diagnóstico, o que foi tentado e o que o autor precisa fazer.
5. Não altere o produto além do necessário para compilar; não toque em rules, schema, PDF ou
   parser salvo correção de compilação mínima e justificada. Não ligue nenhuma flag fora desse perfil.

DOCUMENTAÇÃO: docs/eas-standalone.md (decisões, fontes, comandos, o que o autor faz no celular:
baixar e instalar o APK pelo link do expo.dev por cima do BP Tracker; avisar que o APK tem a voz
LIGADA, que a conta de TESTE deve ser usada na voz, e como voltar ao Dev Client/versão sem a flag;
bloco "Registro para o relatório final"). Relatório final no chat: resultado de cada build, link da
página do build, erros corrigidos, pendências. Não declare nada validado em aparelho.
```

---

<a id="p16"></a>
## 16. T6 — Continuação e atualização do relatório técnico final

**Data:** 27/11/2026. **Destinatário:** Claude Code (nuvem); Opus 5.5, esforço high. **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Tarefa: ATUALIZAR e CONTINUAR o relatório técnico final do Aferi (repo RamonMenz/bp-tracker),
com tudo o que aconteceu desde a primeira versão (PR #96). Só documentação. git fetch e crie a
branch docs/relatorio-final-2 a partir de origin/staging. Plano em até 15 linhas antes de editar.

AUTORIZAÇÃO: você pode fazer push da sua branch e abrir PR para staging; NÃO faça merge.

Leia: docs/relatorio/ (a versão atual), docs/relatorio/decisoes-e-evidencias.md (fonte principal;
leia TUDO, inclusive as entradas novas), docs/reavaliacao-2026-11-26.md, docs/pdf-relatorio.md,
docs/pdf-android.md, docs/sentry-privacidade.md, docs/task-12-voz-android.md,
docs/task-13-voz-web.md, docs/voz-produto.md, docs/voz-android-produto.md e os docs de fix de voz
(hipóteses), tasks.md (parágrafos de 26/11 em diante), e as diretrizes da professora:
"o relatório deve incluir tudo o que foi desenvolvido, como foi desenvolvido e com que
resultados; formato livre, quanto mais completo melhor; identificação, metodologia,
desenvolvimento, dificuldades encontradas, resultados, conclusão e referências bibliográficas".

FATOS NOVOS A INCORPORAR (verifique cada um no repositório antes):
- PDF Web: PRs #87, #88, #89, #97; validação do autor em fluxo logado (53 registros no "Tudo",
  5 primeiros e 5 últimos conferidos; "Personalizado"; 7 e 30 dias com 8 registros de teste com
  números esperados conferidos; impressão colorida e em cinza legível; registros de teste
  removidos, total voltou a 53). PDF Android (PR #100) implementado e testado só com dublês,
  sem validação em aparelho.
- Voz: V1 nas demos (Samsung Galaxy S25 FE, Android 17/API 37; Chrome 158); V2 Web (PR #99) e
  V3 Android (PR #101) no produto atrás de flags desligadas por padrão, com reconhecedor
  SIMULADO nos testes; achado de rodada real do autor: frases curtas falharam 0 de 10, a
  maioria com "ambiguous-result" (hipóteses diferentes), as mesmas com "pulso setenta e dois"
  funcionaram 6 de 6; correção por consenso de interpretações (PR #102) ainda SEM validação em
  aparelho. Rastreabilidade: a V1 original veio de um commit local inexistente no GitHub; a A2
  foi refeita a partir de um commit de staging (use os dados do doc/ledger; marque o que ainda
  estiver pendente).
- Privacidade/qualidade: Sentry Web (#91), Crashlytics (#98), prazo do jsPDF (#97), poppler no CI
  (#95), conteúdo do PDF antes pulado no CI.
- Decisões: D-001 a D-009 e as novas do ledger (pausa da fotografia, homologação em produção
  com conta de teste, RECORD_AUDIO declarado no produto, merge staging->main).
- Marcos: 27/10, 10/11 e 24/11 não atendidos no prazo; declarar com datas reais.

ESCOPO: atualize os capítulos existentes (resultados, desenvolvimento, dificuldades, discussão,
conclusão, trabalhos futuros), mantendo o texto anterior que continua válido; acrescente um
capítulo de "Metodologia de desenvolvimento assistido por agentes de IA" se ainda for fraco
(papéis, branches por agente, ledger, revisão cruzada, regras de evidência), com exemplos reais
dos defeitos que a verificação encontrou (A->B->A, Sentry, mensagens de erro do Crashlytics,
conteúdo do PDF pulado no CI). Inclua uma seção "O que NÃO está validado" clara. Reveja as
referências bibliográficas: só as que você conseguir verificar por busca; o resto marque
"a confirmar pelo autor".

REGRAS DE HONESTIDADE: não declare funcionalidade concluída sem evidência; voz no produto e PDF
Android seguem NÃO validados em aparelho até o ledger dizer o contrário; fotografia: resultado
negativo com suas condições, sem concluir inviabilidade universal; horas, despesas e saldo:
"não informado". Lacunas dependentes do autor como "[PENDENTE: ...]". Não invente números.
Facilite a leitura no celular: capítulos curtos, tabelas pequenas, resumo no início de cada um.

FORA DE ESCOPO: código, workflows, specs, tasks.md, o roteiro do pitch. No corpo do PR, liste
o que mudou por capítulo e as lacunas [PENDENTE]. Bloqueio persistente após duas tentativas:
pare e reporte.
```

---

<a id="p17"></a>
## 17. Revisão cruzada de guardrails da voz no produto

**Data:** 27/11/2026. **Destinatário:** Claude Code (nuvem); Opus 5.5, esforço high. **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Tarefa: REVISÃO CRUZADA de guardrails do registro por voz no produto (repo RamonMenz/bp-tracker).
Analise: PR #99 (V2, Web), PR #101 (V3, Android) e PR #102 (correção por consenso de hipóteses,
branch fix/voz-hipoteses), todos já em origin/staging. NÃO altere código. A ÚNICA escrita
permitida é UM documento docs/revisao-cruzada-voz.md em uma branch docs/revisao-cruzada-voz criada
a partir de origin/staging (git fetch antes). AUTORIZAÇÃO: você pode fazer push dessa branch e
abrir PR para staging; NÃO faça merge. Não instale dependências; se quiser executar testes,
avise antes e diga por quê.

Leia: CLAUDE.md, constitution.md (§2, §3, §4), specs/spec-voz.md (§2-§5, §7), docs/voz-produto.md,
docs/voz-android-produto.md, docs/task-12-voz-android.md, docs/task-13-voz-web.md, o diff dos
três PRs, src/features/readings/confirmed-assisted-reading.ts e assisted-reading-writer.ts, os
arquivos de voz e de contexto de escrita, LocalSpeech.kt e AferiVoiceModule.kt, app.config.ts,
metro.config.js, .env.example, tests/voice-reading.rules.test.ts e os testes dos PRs.

Verifique, citando arquivo:linha, cada item como OK, RISCO ou VIOLAÇÃO:
1. Nenhuma escrita ou fila offline do Firestore antes do clique explícito em "Confirmar e salvar
   medição"; reconhecimento, parsing, edição, silêncio, parcial, comando de voz e cancelamento não
   escrevem.
2. Uma única escrita por confirmação (toques repetidos, retry, reenvio); source 'voice' só após
   confirmação.
3. Cancelamento, resposta tardia, nova tentativa, sair da tela, background e perda de foco não
   restauram o fluxo nem salvam.
4. Troca de conta (inclusive mesmo uid com novo login): o epoch invalida tudo.
5. Flags desligadas por padrão (EXPO_PUBLIC_WEB_VOICE_ENABLED e EXPO_PUBLIC_ANDROID_VOICE_ENABLED):
   com valor ausente, vazio, "false" e "0" nenhum código de voz é carregado, não há pedido de
   microfone e o registro manual é idêntico (VOZ-01). Atenção a metro.config.js e aos guardas de
   bundle.
6. Transcrição, hipóteses e confiança NÃO entram em documento, nota, estado persistente, logs,
   Sentry ou Crashlytics; mensagens de erro fixas.
7. CONSENSO DE HIPÓTESES (PR #102): confirme que nunca escolhe a primeira ou a de maior
   confiança; que qualquer divergência de interpretação (inclusive vazio contra candidato) vira
   ambiguous-result; limites (máx. de hipóteses, tamanho); hipóteses descartadas após interpretar;
   o diagnóstico de contagem não vaza conteúdo. Procure um cenário em que hipóteses distintas
   levem a valores clínicos diferentes e ainda assim sejam aceitas.
8. Sem fallback remoto; sem getUserMedia paralelo; instalação de modelo só por ação do usuário.
9. Consentimento e persistenceEnabled revalidados após cada await.
10. Android: current(id) mudou de id > 0 para id != 0 (IDs negativos de consultas de idioma):
    existe colisão ou condição de corrida com sessões? checkLocalLanguage pede microfone?
    liberação do reconhecedor e do foco em todos os caminhos? RECORD_AUDIO declarado no manifesto
    sem pedido em runtime fora da ação do usuário?
11. Qualidade dos testes: o reconhecedor SIMULADO está rotulado como tal; algum teste passaria
    mesmo com a regra quebrada? Cobertura de rules/emulador para a escrita única.
12. Risco de produção: o que acontece se uma flag for ligada por engano; que rules precisam estar
    publicadas.

ENTREGUE em docs/revisao-cruzada-voz.md (português): veredito (aprovar / aprovar com ressalvas /
bloquear a habilitação das flags), achados por severidade com arquivo:linha, causa, cenário de
falha e correção sugerida (sem aplicá-la), itens OK, o que você não conseguiu verificar. Não use
os relatos dos autores como prova: confira no código. Não proponha troca de motor, fallback remoto
nem reescrita. No corpo do PR, resuma o veredito.
```

---

<a id="p18"></a>
## 18. Fotografia — investigação experimental do display

**Data:** 28/11/2026. **Destinatário:** Claude Code (nuvem); Opus 5.5 ou Fable 5.2, esforço high. **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Tarefa: INVESTIGAÇÃO EXPERIMENTAL da leitura do display por fotografia do Aferi (repo
RamonMenz/bp-tracker), em laboratório. A investigação estava pausada por decisão operacional
(D-001); o autor a retomou agora e quer ver se você consegue avançar. Faça git fetch e crie a
branch exp/fotografia-lab a partir de origin/staging. Plano em até 20 linhas antes de editar.

AUTORIZAÇÃO: você pode fazer push da sua branch e abrir PR para staging; NÃO faça merge. O autor
está dormindo: não espere resposta, siga o plano e pare nas condições de parada.

LEIA: CLAUDE.md, constitution.md, specs/spec-fotografia.md (inteiro), docs/reavaliacao-2026-11-26.md,
docs/relatorio/decisoes-e-evidencias.md (D-001, Q-001, Q-006, E-015), docs/task-09-etapa-6-
viabilidade-roi591.md, docs/task-09-etapa-4-resultado-roi591.md, docs/task-09-diagnostico-visor-
real.md, docs/task-09-plano-correcao-segmentos.md, docs/task-07-resultados-samsung.md (resumos),
docs/pocs-fotografia-voz.md, docs/task-09-interpretacao-fotografia.md, tools/task09/cartoes-ocr.html,
src/domain/interpret-photo.ts, src/services/recognition/tesseract-worker.web.ts, demos/web-capture,
native-modules/aferi-photo-capture (leitura). Fatos já conhecidos: ML Kit latino (Android) leu
cartão de fonte comum e falhou em dígitos de sete segmentos (ROI591 negativo; nenhum dígito ASCII
nem no SDK); no G-Tech BSPII real o resultado foi ausência de campos; o Tesseract.js (motor Web)
NUNCA foi testado em sete segmentos nem em visor real; o autor enviará fotos do visor no chat.

GUARDRAILS (inegociáveis): sem serviço remoto de OCR ou de IA para ler as imagens; as fotos do autor
ficam SOMENTE na sessão (não comite fotos, nem derivados que as reconstruam, nem transcrições com
valores reais; trabalhe em diretório temporário fora do repositório); no PRODUTO nada muda: não
altere src/, app/, native-modules/ nem dependências do package.json raiz; nenhum motor é trocado
nem habilitado; qualquer abordagem nova é só candidata comparativa. Confirmação antes de salvar,
legado e privacidade ficam como estão. Ferramentas de laboratório (Python/OpenCV, etc.) são
permitidas FORA do produto, em tools/lab-fotografia/ com README, e não podem virar dependência do
app. Não afirme sucesso no aparelho: você não tem aparelho.

PLANO (pré-registre antes de olhar resultados)
1. Dados: leia as fotos e o arquivo de valores esperados. Divida em AJUSTE (cerca de 2/3) e
   AVALIAÇÃO (cerca de 1/3, reservada, só olhada no fim). Registre a divisão e as métricas
   (acerto exato por campo e do par SIS/DIA; trocas; valores errados apresentados como válidos;
   ausência de saída) e o critério de sucesso ANTES de rodar, em docs/fotografia-lab.md.
2. Diagnóstico: o que o visor tem (LCD de sete segmentos, rótulos impressos na carcaça à direita,
   reflexos). Gere as linhas de base: Tesseract.js (o motor Web já decidido; use o worker do projeto
   no Chromium do contêiner, modelo eng do projeto) sobre as fotos inteiras e sobre recorte do
   visor, SEM pré-processamento e depois com pré-processamento simples em memória (recorte, escala,
   binarização, inversão). Registre por foto o que saiu.
3. Hipótese H-seg (candidata comparativa): decodificação de sete segmentos por lógica pura sobre um
   recorte guiado do visor (ROI informado, como o guia de enquadramento da câmera): binarizar,
   segmentar dígitos, testar os 7 segmentos por região e mapear para 0-9. Prototipe em Python/OpenCV
   (laboratório) e, se promissor, em TypeScript puro e testável. Avalie nas mesmas fotos.
4. Teste de modelos de sete segmentos para o Tesseract (se existirem de fonte confiável e
   licença compatível): registre origem, licença e resultado; NÃO os adicione ao produto.
5. Análise de causa do fracasso do ML Kit: com base na documentação do projeto e nos cartões,
   liste hipóteses, o que enfraquece cada uma e o que só o aparelho pode responder. Não repita as
   rodadas físicas (ROI591) nem proponha varredura de parâmetros do ML Kit.
6. Avalie o conjunto reservado UMA vez ao final e reporte tudo, inclusive falhas.

CONDIÇÕES DE PARADA: pare quando (a) o plano completo estiver feito, (b) duas famílias de
abordagem seguidas não passarem do critério de ajuste, ou (c) um limite de uso interromper a
sessão. A cada etapa, comite e atualize docs/fotografia-lab.md com o estado e o próximo passo, para
que outra sessão possa retomar. Não rode em círculos nem faça varredura cega de parâmetros.

ENTREGA: docs/fotografia-lab.md (pré-registro, método, resultados por abordagem e por foto sem
valores reais no texto, limites, o que só o aparelho decide, o que dependeria de aprovação da
orientadora para virar produto, bloco "Registro para o relatório final"), scripts em
tools/lab-fotografia/, commits atômicos, PR para staging. Relatório final no chat: veredito
honesto por abordagem (funcionou, parcial, não funcionou, inconclusivo), números, e a
recomendação de próximo passo SEM implementá-lo. Não declare a fotografia concluída.
```

---

<a id="p19"></a>
## 19. Fotografia — continuação da investigação

**Data:** 28/11/2026. **Destinatário:** Claude Code (nuvem); Opus 5.5 ou Fable 5.2, esforço high. **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Tarefa: CONTINUAR a investigação experimental da fotografia do Aferi (repo RamonMenz/bp-tracker),
avançando o máximo possível com as 20 fotos que você já tem na sessão. Contexto: seu PR #107
mostrou que o Tesseract não lê o visor de sete segmentos e que o H-seg (decodificação de
segmentos) leu 6 de 7 pares reservados sem número errado válido. O autor quer ir além. Faça git
fetch. Se o PR #107 já estiver mesclado em origin/staging, crie a branch exp/fotografia-lab-2 a
partir de origin/staging; senão, a partir de origin/exp/fotografia-lab. Plano em até 20 linhas
antes de editar.

AUTORIZAÇÃO: você pode fazer push da sua branch e abrir PR para staging; NÃO faça merge. O autor
pode estar ausente: não espere resposta e siga a ordem abaixo. Comite e atualize
docs/fotografia-lab.md a cada etapa (estado e próximo passo), para outra sessão poder retomar se
um limite de uso interromper esta. A ORDEM É POR VALOR: faça as etapas na ordem; se o tempo ou o
limite de uso acabar, o mais importante já estará entregue.

REGRA DE HONESTIDADE ESTATÍSTICA (central): as 20 fotos já foram vistas por você, e as 7
reservadas já foram avaliadas uma vez. Qualquer resultado nelas agora é DE AJUSTE
(dentro da amostra), nunca validação. Rotule assim em todo lugar. A versão 1 do H-seg (a de
#107) fica CONGELADA e seus números permanecem como estão. A validação independente virá de
fotos NOVAS que o autor tirará; prepare tudo para essa avaliação (etapa 2).

GUARDRAILS (iguais aos anteriores): fotos, gabarito e derivados que as reconstruam ficam só na
sessão (não comite nenhum; testes usam imagens SINTÉTICAS geradas por código); sem serviço remoto;
sem nova dependência no package.json raiz; nenhum motor é trocado nem habilitado no produto; o
produto NÃO passa a usar o H-seg: nenhum arquivo de app/ nem de native-modules/ importa o
código novo, e um teste guarda isso. A confirmação do usuário antes de salvar não muda.

ETAPAS (nesta ordem)
1. interpretPhoto (src/domain/interpret-photo.ts): corrigir o defeito achado por você, em que um
   dígito espúrio na linha de um rótulo virou candidato em 3 fotos (uma com o aparelho desligado).
   Escreva primeiro testes SINTÉTICOS que falhem (rótulo com ruído numérico na linha, visor
   apagado, números de memória/hora) e corrija com o mínimo de mudança. Preserve todos os testes
   existentes e as regras da spec: nada de completar por histórico, trocar campos ou escolher por
   conveniência.
2. Protocolo de VALIDAÇÃO INDEPENDENTE pronto para uso: um script único em tools/lab-fotografia/
   (por ex. evaluate.py) que recebe uma pasta de fotos e o arquivo de valores esperados, aplica a
   versão CONGELADA do H-seg e imprime as métricas pré-registradas (acerto por campo e do par,
   trocas, errado-válido, ausência) SEM reproduzir valores reais no texto de saída. Congele a
   versão marcando o commit e o hash dos arquivos do algoritmo no docs/fotografia-lab.md; defina
   ANTES o critério de sucesso da validação (número de fotos mínimo, limiar, e a regra de que
   zero errado-válido é condição necessária) e escreva o passo a passo para o autor (quantas
   fotos, condições a variar, como nomear, como enviar). Deve ser reproduzível com um comando.
3. H-seg versão 2 (ajuste dentro da amostra): melhore os pontos fracos que você mesmo apontou:
   recorte inferior que cortou a base dos dígitos do pulso, "1" de centena encoberto, detecção de
   visor apagado, e a regra de recusa (na dúvida, campo vazio). Se as fotos incluírem mais de um
   modelo de aparelho, trate o gabarito por modelo de forma explícita e documente. Use validação
   cruzada por foto (leave-one-out) para estimar o desempenho e declare que é estimativa de
   ajuste. Mantenha Python como referência e TypeScript puro como porte, com saída idêntica
   verificada nas 20 fotos e testes sintéticos. NÃO misture a v2 com a v1 nos números.
4. Código TypeScript candidato no repositório: coloque o porte da v2 em src/domain/seven-segment/
   (puro, sem I/O, sem dependências), com comentário e README curto dizendo "candidato, NÃO
   habilitado, aguarda decisão da orientadora (P02/P106/P048)", e um teste que falhe se qualquer
   arquivo de app/ ou native-modules/ importar esse diretório.
5. Demo Web: integre o H-seg v2 a demos/web-capture como reconhecedor EXPERIMENTAL e identificado
   na tela, escolhido por seletor explícito (ex.: "Leitor de sete segmentos (experimental)"),
   reaproveitando captura em memória, descarte, cancelamento e a revisão/confirmação já
   existentes (confirmação só em memória, sem writer). O usuário escolhe o modelo do aparelho na
   interface e alinha o visor ao guia de enquadramento (ROI guiado). Pixels só em memória; nenhum
   armazenamento; sem rede. Resultado incerto vira campo vazio na revisão. Teste de ponta a ponta
   no Chromium do contêiner (Playwright), alimentando o canvas com imagens SINTÉTICAS (e,
   localmente, sem comitar, com as fotos reais), conferindo: leitura, ausência de requisições
   externas e de IndexedDB/Cache/localStorage, cancelamento e descarte. Escreva em
   docs/fotografia-lab.md o roteiro para o autor testar no celular: servidor local,
   chrome://inspect com encaminhamento de porta para o celular enxergar localhost em contexto
   seguro, e o que registrar.
6. Android (SOMENTE estudo, sem alterar native-modules/): em docs/fotografia-lab.md, descreva o
   projeto de um porte em Kotlin sobre o quadro NV21 em memória (sem enviar pixels ao JS), a
   integração à porta de reconhecimento existente, o custo (build novo da EAS), os riscos e o
   que seria preciso verificar no aparelho. Se sobrar capacidade, prototipe a lógica central em
   Java puro com checks sintéticos, no padrão do job "Bridge OCR (Java puro)" do CI, sem integrar
   ao módulo nativo.
7. Atualize docs/fotografia-lab.md: seção por versão (v1 congelada, v2 em ajuste), tabela de
   estado, o que está e o que NÃO está validado, ameaças à validade (amostra pequena, mesmo
   autor, mesmo dia, você viu todas as fotos), o que depende da orientadora, e o bloco "Registro
   para o relatório final". Não afirme sucesso no aparelho nem que a fotografia está concluída.

PARADAS: pare se (a) todas as etapas estiverem feitas, (b) o CI não passar após duas correções
(reporte o que falhou, sem desligar testes), ou (c) um limite de uso interromper a sessão. Não
faça varredura cega de parâmetros nem ajuste para "melhorar números" além do que as causas
identificadas justificam.

VERIFICAÇÃO: lint, typecheck e testes verdes; export Web do demo se possível. ENTREGA: commits
atômicos (Conventional Commits), PR para staging. Relatório final no chat: o que foi feito por
etapa, números rotulados como ajuste, o que falta, e o que o autor deve fazer (tirar fotos
novas, testar no celular).
```

---

<a id="p20"></a>
## 20. Voz — correção dos achados A1, M3 e M4 no produto

**Data:** 28/11/2026. **Destinatário:** Codex; esforço alto. **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Tarefa: corrigir no PRODUTO os achados A1, M3 e M4 da revisão cruzada de voz (docs/revisao-cruzada-voz.md,
PR #106) e deixar a voz pronta para um ensaio de homologação (repo RamonMenz/bp-tracker). Leia CLAUDE.md,
constitution.md, specs/spec-voz.md (§2-§5, §7), docs/revisao-cruzada-voz.md, docs/voz-produto.md,
docs/voz-android-produto.md, docs/task-12-voz-android.md, os arquivos de voz do produto e da demo,
LocalSpeech.kt, metro.config.js, app.config.ts, vercel.json, eas.json e .env.example. git fetch;
branch fix/voz-produto-revisao a partir de origin/staging (confirme que #106 e #104 estão
mesclados; senão, leia o doc em origin/docs/revisao-cruzada-voz). Plano em até 15 linhas antes de editar.
AUTORIZAÇÃO: pode fazer push da sua branch e abrir PR para staging; NÃO faça merge. Antes do PR,
atualize a branch com origin/staging e resolva conflitos (outro agente está mexendo em
app/(app)/index.tsx, app.config.ts, metro.config.js e .env.example de forma aditiva).

ESCOPO
1. A1: leve o consenso de hipóteses ao PRODUTO. Android: o modo recognition do produto passa a
   coletar até 5 hipóteses distintas (como a demo, startWithHypotheses) e aplicar o consenso do
   PR #102 (todas as interpretações idênticas => aceita; qualquer divergência, inclusive vazio contra
   candidato => ambiguous-result). Web: maxAlternatives até 5 e o mesmo consenso. Nunca escolher a
   primeira nem a de maior confiança. Hipóteses só em memória, descartadas após interpretar, fora de
   estado, logs, documento, Sentry e Crashlytics. B1: hipótese vazia deve entrar na comparação
   (vazio vs candidato é ambíguo), não ser descartada em silêncio. Preserve a confirmação
   explícita, a escrita única, o cancelamento e a troca de epoch.
2. M4: guarda de PRODUÇÃO contra flags de entrada assistida ligadas por engano. Script
   tools/assisted-prod-flags.check.cjs que FALHA o build quando for produção (VERCEL_ENV=production
   ou EAS_BUILD_PROFILE=production) e qualquer variável casando /^EXPO_PUBLIC_.*_(VOICE|PHOTO)_ENABLED$/
   valer "true", a MENOS que ASSISTED_ENTRY_PRODUCTION_ACK=homologacao esteja definida (variável NÃO
   pública). Ligue-o ao buildCommand da Vercel (vercel.json: a guarda antes de npx expo export -p web)
   e ao perfil production do EAS (app.config.ts ou etapa equivalente), sem quebrar o build quando
   nenhuma flag existe. Testes: sem flag passa; flag sem ack falha; flag com ack passa; fora de
   produção passa. Documente no .env.example e nos docs.
3. Rótulo visível: quando uma flag assistida estiver ligada, mostrar na entrada de voz um texto fixo
   "Voz (homologação)", para ninguém confundir com recurso liberado.
4. M3: se a tela for deixada depois de a escrita ter sido entregue ao SDK e o ACK não tiver chegado,
   mostrar mensagem fixa "Medição confirmada, aguardando sincronização", sem repetir a escrita.
5. Testes: T1 (isolar a regra do epoch, sem depender de uid nulo), T2 (verificar a omissão da
   mensagem sensível no caso Web "falha"), T3 (visibilitychange/pagehide do Web), T5 (controle
   positivo no teste de rules de metadados), T6 (guardas de bundle para "", "false", "0" e para
   useAssistedWriteContext/loadVoiceRegistration). Reconhecedor SIMULADO rotulado.
6. M1/M2 SOMENTE se confirmados pelo relato do autor abaixo; sem relato, não os implemente, só
   registre em doc que aguardam evidência do aparelho.
   ACHADOS DO APARELHO (o autor cola aqui): [colar]
7. Docs: atualize docs/voz-produto.md e docs/voz-android-produto.md (nota datada), registre que o
   Kotlin mudou e que o autor precisa de um build novo da EAS (workflow EAS Build, perfil
   standalone-teste), e inclua o bloco "Registro para o relatório final".
FORA DE ESCOPO: fotografia, PDF, rules/schema, parser sem evidência, fallback remoto, habilitar flags
em qualquer ambiente, tasks.md. Rode lint, typecheck e testes; npm run test:rules se o emulador
rodar. Bloqueio persistente após duas tentativas: pare e reporte.
```

---

<a id="p21"></a>
## 21. Fotografia Web no produto, atrás de flag

**Data:** 28/11/2026. **Destinatário:** Claude Code (nuvem); Opus 5.5, esforço high. **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Tarefa: integrar a leitura de FOTOGRAFIA (Web) ao produto, ATRÁS DE FLAG DESLIGADA, como entrada
EXPERIMENTAL de homologação (repo RamonMenz/bp-tracker). git fetch; confirme que os PRs #107 e #108
(H-seg v2) estão em origin/staging (senão parta de origin/exp/fotografia-lab-2); crie a branch
feat/fotografia-produto. Leia: CLAUDE.md, constitution.md, specs/spec-fotografia.md (inteira),
docs/fotografia-lab.md, docs/voz-produto.md (a V2 é o MODELO desta integração), os arquivos da V2
(src/screens/VoiceEntry*.tsx, VoiceRegistration.web.tsx, useAssistedWriteContext.ts,
app/(app)/index.tsx, metro.config.js, app.config.ts, tools/voz-produto/*), src/domain/seven-segment/
(inclusive not-enabled.test.ts), demos/web-capture/ (sessão, guia e revisão do leitor experimental),
src/services/recognition/web-photo-session.web.ts, confirmed-assisted-reading.ts e
tests/voice-reading.rules.test.ts. Plano em até 20 linhas antes de editar.
AUTORIZAÇÃO: pode fazer push da sua branch e abrir PR para staging; NÃO faça merge. Antes do PR,
atualize a branch com origin/staging e resolva conflitos (outro agente mexe de forma aditiva em
app/(app)/index.tsx, app.config.ts, metro.config.js e .env.example).

CONTEXTO E LIMITE DE ESCOPO: o H-seg é abordagem candidata fora da decisão técnica congelada; a
orientadora ainda não aprovou (P02/P106/P048). Esta entrega é um ensaio de homologação do próprio
autor, com a flag desligada por padrão. Isso NÃO adota o H-seg como motor final: deixe isso escrito
na tela ("Experimental"), no README de src/domain/seven-segment e nos docs.

ESCOPO (Web apenas; sem Android)
1. Flag estrita EXPO_PUBLIC_WEB_PHOTO_ENABLED === 'true' (padrão ausente), no mesmo padrão da voz:
   resolução do Metro troca @/screens/PhotoEntry por stub vazio quando desligada; extra no
   app.config.ts; .env.example; guarda de bundle em tools/ (como a da voz) provando que, desligada,
   nada de fotografia, câmera, getUserMedia, H-seg ou worker entra no bundle (FOT-01). A guarda de
   PRODUÇÃO (falha de build se flag assistida estiver "true" sem ASSISTED_ENTRY_PRODUCTION_ACK=
   homologacao) está sendo criada por outro agente e casa com /^EXPO_PUBLIC_.*_(VOICE|PHOTO)_ENABLED$/:
   não a duplique; se já estiver em staging, só confirme que cobre sua flag.
2. Entrada "Registrar por fotografia" na tela Registrar, sem deslocar o formulário manual, só com
   sessão autenticada, aceite vigente e flag ligada (reaproveite o contexto de escrita da V2:
   uid, epoch, hasConsent, persistenceEnabled). Texto visível fixo "Fotografia (homologação,
   experimental)". Carregamento sob demanda.
3. Fluxo: o usuário escolhe o MODELO do aparelho (só os que têm gabarito; hoje o do H-seg v2),
   alinha o visor ao guia, captura um quadro EM MEMÓRIA (getUserMedia sem áudio, canvas, sem
   arquivo/IndexedDB/Cache/localStorage; tracks e referências liberadas ao sair, cancelar,
   background ou trocar conta), o H-seg v2 CONGELADO decodifica (não altere o algoritmo; se
   precisar, adaptador na borda) e os candidatos vão à revisão compartilhada em modo
   recognition com origem 'photo' (porta de confirmação da V2). Incerto = campo vazio. Mensagens
   fixas, sem texto bruto, sem valores em logs, Sentry ou Crashlytics. Data/hora iniciais = instante
   da captura. "Confirmar e salvar medição" explícito; escrita única; cancelar, falhar, tirar outra
   foto, sair, background, troca de conta (epoch) descartam e não escrevem nem enfileiram.
4. Atualize src/domain/seven-segment/not-enabled.test.ts: o único import permitido passa a ser o
   módulo de fotografia do produto (lista explícita), e continue falhando para app/,
   native-modules/ e qualquer outro. Registre a mudança e o motivo no README do diretório.
5. Testes: como os da V2 (hook/tela com captura SIMULADA, rotulada; rules com
   @firebase/rules-unit-testing para escrita única 'photo', fila vazia antes da confirmação, epoch,
   rejeições); guarda de bundle desligado; e2e no Chromium do contêiner (Playwright, câmera
   simulada com imagens SINTÉTICAS) conferindo leitura, cancelamento, descarte, zero requisições
   externas e zero armazenamento. Sem fotos reais no repositório.
6. Docs: docs/fotografia-produto.md (decisões, limites, o que NÃO está validado, ameaças, roteiro
   para o autor testar em produção com conta de teste e o que registrar por foto: C certo,
   E errado, – vazio, sem valores; bloco "Registro para o relatório final").
FORA DE ESCOPO: Android/native-modules, mudar o algoritmo H-seg, o interpretPhoto, rules/schema
(já aceitam photo), dependências novas, tasks.md, habilitar a flag em qualquer ambiente. Lint,
typecheck e testes verdes. Bloqueio persistente após duas tentativas: pare e reporte.
```

---

<a id="p22"></a>
## 22. Estabilização do teste de regras do PDF-20

**Data:** 28/11/2026. **Destinatário:** Claude Code (nuvem); Sonnet 5.5, esforço high. **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Tarefa: estabilizar o teste de regras tests/report-readings.rules.test.ts › "escritas CONCORRENTES
com a leitura" (repo RamonMenz/bp-tracker). git fetch; branch fix/rules-flaky-pdf20 a partir de
origin/staging. Plano em até 10 linhas. AUTORIZAÇÃO: push da branch e PR para staging; NÃO merge.

PROBLEMA: no CI esse teste falha de forma intermitente (visto nos PRs #108 e #110) com
"RESOURCE_EXHAUSTED: Received message larger than max (143572205 vs 17825792)" no stream Listen do
Firestore; localmente passa 3 de 3 (npm run test:rules). O teste usa dois clientes (getReadingsForReport
e um segundo "otherDevice") em paralelo contra o mesmo emulador, e as suítes de regras rodam em paralelo
no mesmo emulador com projetos distintos.

ESCOPO: investigue a causa provável (conexão gRPC compartilhada, desincronização do canal entre dois
clientes, ordem das chamadas, paralelismo entre suítes) e aplique a mitigação mínima e legítima:
por exemplo, instâncias de teste com settings isolados, aguardar o término das escritas antes da
releitura quando isso não for a essência do teste, ou jest.retryTimes(2, { logErrorsBeforeRetry: true })
SOMENTE nesse describe, com comentário explicando o erro de transporte. NÃO relaxe nenhuma asserção
do que o teste verifica (retrato coerente, versão antiga OU nova, nunca meio-termo). Rode npm run
test:rules várias vezes. Não altere regras, produto nem outras suítes. Registre em docs/pdf-relatorio.md
uma nota datada. Bloqueio persistente após duas tentativas: pare e reporte.
```

---

<a id="p23"></a>
## 23. Atualização do PR #105 (relatório técnico final, 3ª passada)

**Data:** 29/11/2026. **Destinatário:** Claude Code (nuvem); Opus 5.5, esforço high. **Origem:** recuperado do histórico da sessão (texto do assistente, não confirmado como enviado sem alterações).

```
Tarefa: ATUALIZAR o PR #105 (segunda versão do relatório técnico final, branch docs/relatorio-final-2,
repo RamonMenz/bp-tracker) com tudo que aconteceu depois que ele foi escrito, ANTES de ele ser
mesclado. Só documentação em docs/relatorio/. git fetch; atualize a branch com origin/staging
(merge, sem rebase nem force-push) e resolva conflitos, se houver, preservando as duas versões.
Plano em até 15 linhas antes de editar. AUTORIZAÇÃO: pode fazer push da branch
docs/relatorio-final-2 (para atualizar o PR #105) e NÃO fazer merge. Não toque em tasks.md (outra
pessoa o consolida), código, workflows, specs nem no roteiro do pitch.

LEIA: o relatório atual (docs/relatorio/), docs/relatorio/decisoes-e-evidencias.md (inteiro), e,
em origin/staging, os documentos novos: docs/revisao-cruzada-voz.md, docs/voz-produto.md,
docs/voz-android-produto.md, docs/task-12-voz-android.md, docs/eas-standalone.md,
docs/fotografia-lab.md, docs/fotografia-produto.md, docs/pdf-android.md, docs/pdf-relatorio.md,
docs/sentry-privacidade.md, e o histórico de PRs #104 a #112 (git log e GitHub). VERIFIQUE cada fato
no repositório ou no GitHub antes de registrá-lo; marque o que você não conseguir confirmar.

FATOS NOVOS A INCORPORAR (confirme cada um)
1. PRs mesclados em staging: #104 (APK standalone da EAS, perfil standalone-teste), #106 (revisão
   cruzada de voz, veredito "bloquear a habilitação das flags" e achados A1, M1-M4, B1-B6, T1-T6),
   #107 e #108 (laboratório de fotografia: Tesseract 0/21 no visor de sete segmentos; H-seg v1 6/7
   pares reservados sem número errado válido; v2 ajustado em 20 fotos, rotulado como AJUSTE, não
   validação; correção do interpretPhoto), #109 (correções de voz no produto: consenso de hipóteses
   levado ao produto, aviso de sincronização, guarda de produção contra flags assistidas ligadas
   por engano, rótulo "Voz (homologação)"), #110 (fotografia Web no produto atrás de flag
   desligada, EXPERIMENTAL, H-seg v2 congelado), #111 (estabilização do teste de rules do PDF-20)
   e #112 (staging para main; verifique se foi mesclado e quando). Classifique cada achado da
   revisão cruzada como tratado (em qual PR) ou pendente; M1 e M2 dependem de evidência em aparelho.
2. EAS: o build standalone-teste terminou com sucesso (build 055bd125…, commit 525289b, Kotlin
   compilado no pré-voo do GitHub e no builder da EAS); um disparo anterior falhou porque foi
   feito na branch main, que ainda tinha o workflow antigo (sem custo de cota). O APK ainda NÃO foi
   validado em aparelho.
3. CI: o job "Security Rules" teve falhas intermitentes (#108 e #110) por erro de transporte do
   gRPC no emulador (RESOURCE_EXHAUSTED), não reproduzidas localmente em 3 execuções, mitigadas no
   #111 com nova tentativa só naquele teste; o job App estourou por lentidão do decodificador H-seg
   no Jest (consultas à global Math ~60 vezes mais caras no contexto vm), corrigida no #110 com um
   transformador só de teste; o tempo do job caiu de mais de 5 min para ~3 min 23 s.
4. Firebase: as rules publicadas no console estavam de 15/10/2026 (anteriores a photo/voice); o autor
   as atualizou em 29/11/2026 com o conteúdo de firestore.rules (156 linhas, só duas edições:
   d.source in ['manual','photo','voice'] e source imutável no update), conferindo cópia prévia,
   número de linhas e data. App Check NÃO está configurado no console (sem enforcement): o app
   funciona, mas a proteção do Firestore hoje é só login + rules; registre como limitação.
5. Web em produção: o site de produção (Vercel, branch main) foi atualizado; o autor ligou
   temporariamente EXPO_PUBLIC_WEB_PHOTO_ENABLED e viu a entrada de fotografia; a entrada de VOZ Web
   NÃO apareceu. Duas hipóteses (variável ausente ou erro, ou o navegador do celular não ter
   reconhecimento local pt-BR disponível) e uma lacuna de produto: a ação de instalar o pacote
   local existe só na demo, não no produto. Registre como "em investigação", sem resultado.
6. Decisões do autor: aceitar a declaração de RECORD_AUDIO no produto; homologar no ambiente de
   produção com conta de teste e flags temporárias protegidas por ASSISTED_ENTRY_PRODUCTION_ACK; não
   gastar outro build EAS por enquanto (foco na Web); publicar as rules pelo celular.
7. Pendências: a mensagem à orientadora ainda NÃO foi enviada (Q-001, Q-002, Q-006, aceite de voz
   VOZ-13/15, P01); ensaios do autor em andamento (PDF Android, voz Android, voz Web, fotografia
   Web) sem resultados; validação independente do H-seg com fotos novas pendente.

ESCOPO: atualize os capítulos (resultados, desenvolvimento, decisão técnica, metodologia 4-A,
dificuldades, discussão, conclusão, trabalhos futuros, README e §7.2 "O que NÃO está validado"),
corrija o que ficou obsoleto (por exemplo "revisão cruzada pendente", base f8cfdee, contagens) e
acrescente ao ledger só entradas novas (D-, E-, Q-, M-) sem reescrever as antigas. Atualize as
referências só com o que você conseguir verificar.

REGRAS DE HONESTIDADE: não declare nada validado em aparelho sem evidência no ledger; fotografia
em produção é ensaio EXPERIMENTAL do autor, não adoção do H-seg (depende da orientadora; P02, P106,
P048); a fotografia NÃO está concluída; o resultado do H-seg v2 é de ajuste; voz e PDF Android sem
validação em aparelho; horas, despesas e saldo "não informado"; lacunas como "[PENDENTE: ...]"; não
invente números. Facilite a leitura no celular: capítulos curtos, tabelas pequenas, resumo no início.

VERIFICAÇÃO: links e âncoras relativos de docs/relatorio/ (script), git diff --check, CI do PR
verde depois do push. No corpo do PR, atualize a lista por capítulo e as lacunas. Bloqueio
persistente após duas tentativas: pare e reporte.
```
