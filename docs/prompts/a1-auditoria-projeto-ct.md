# Prompt A1 — Auditoria de leitura do projeto para a disciplina "Projeto - Ciência e Tecnologia"

Registro do prompt de 29/11/2026 (parte do plano em [reavaliação](../reavaliacao-2026-11-26.md)).
Destinatário: nova sessão do Claude Code (nuvem), com este repositório. Somente leitura.

**Configuração recomendada** (as opções do produto podem ter mudado; ajuste ao seu plano): sessão
**na nuvem**; modelo mais capaz disponível na assinatura com esforço **high** (não `xhigh`/`max`);
modo de permissão padrão (não "bypass"); sem subagentes por padrão. O prompt não autoriza edição,
branch, commit, push nem PR.

---

```
Quero que você compreenda profundamente o estado atual do projeto Aferi (repositório
RamonMenz/bp-tracker) com foco no que foi proposto e é avaliado na disciplina "Projeto - Ciência e
Tecnologia" (Universidade Feevale, ICCT). Esta tarefa é uma AUDITORIA DE LEITURA: entender,
conferir e relatar. NÃO edite arquivos, NÃO crie branch, commit, push, PR, issue ou comentário, NÃO
rode deploy, NÃO use Firebase real nem serviços externos, e NÃO faça nenhuma operação em produção.
Comandos de leitura (git log, git diff, grep, ls, gh/MCP somente para ler PRs, CI e branches) são
permitidos. Se precisar rodar testes, rode só localmente e diga o que rodou.

CONTEXTO RESUMIDO (confirme tudo contra o repositório; não confie neste resumo)
- Autor único, aluno de Ciência da Computação. Ciclo: 04/08/2026 a 15/12/2026. Atividade avaliativa 03
  (60%) em 08/12/2026; ajustes até 15/12/2026.
- O app é um registro de pressão arterial (Expo/React Native, Android + Web, Firebase). O legado
  (autenticação, registro manual, histórico, CSV, lembretes etc.) é anterior e fora da avaliação do
  ciclo, segundo o TAP. O que se avalia no ciclo são as modalidades novas e a comparação entre
  abordagens: registro por FOTOGRAFIA, registro por VOZ e RELATÓRIO PDF, mais o relatório técnico
  final e o pitch.
- O trabalho é feito com apoio de agentes de IA (Claude Code e Codex) e registrado em um ledger.
  Ledger e documentos podem estar desatualizados em relação à main/staging: verifique, não presuma.

REGRAS DA AUDITORIA (inegociáveis)
1. Evidência acima de narrativa. Para cada afirmação importante, cite arquivo e linha, commit, PR,
   job de CI ou documento. Quando não achar evidência, escreva "não encontrei evidência", nunca
   preencha a lacuna com suposição.
2. Use os níveis de evidência do projeto: implementado / testado com dublês / demonstrado
   (aparelho ou navegador reais, relatado pelo autor) / validado (critério pré-registrado, amostra
   independente). Não promova um nível. Horas, despesas e saldo são "não informado".
3. Separe sempre o que o CÓDIGO faz do que a DOCUMENTAÇÃO diz que faz e do que o AUTOR relatou ter
   testado. Aponte toda divergência entre os três.
4. Não declare funcionalidade concluída, validada ou "pronta para avaliação" sem a evidência do
   nível correspondente. Resultado negativo (a fotografia não leu o visor de sete segmentos) é
   resultado, não falha a esconder.
5. Honestidade estatística: ajuste dentro da amostra não é validação; amostras pequenas, de um
   aparelho, de um autor e de condições controladas devem ser descritas como tal.
6. Dado de pressão arterial é dado sensível (LGPD). Não transcreva valores de medição reais, e-mails,
   tokens ou segredos que encontrar; descreva o tipo do dado e o arquivo.
7. Sem recomendar nada além do que foi pedido: esta etapa entende e relata. As recomendações vêm
   só no item 9, curtas, e sem executar nada.

LEIA, NESTA ORDEM
A. Governança e proposta: CLAUDE.md, constitution.md, PLAN.md, tasks.md, e o TAP
   docs/fontes/tap-aferi-v1.0.md (objetivos, escopo e fora de escopo, marcos, critérios de aceite,
   cronograma, riscos, entregáveis; o Termo_de_Abertura_Aferi.docx é a fonte original). Anote os IDs
   de parágrafo (P0xx) que fundamentam cada entrega.
B. Ledger e relatório: docs/relatorio/decisoes-e-evidencias.md (D-, E-, Q-, M-) e os 12 capítulos de
   docs/relatorio/ com o README. docs/reavaliacao-2026-11-26.md (plano de execução de 26/11),
   docs/baseline-legado.md, docs/STATUS_REPORT.md, docs/arquitetura-ia.md.
C. Especificações: specs/spec-fotografia.md, specs/spec-voz.md, specs/spec-relatorio-pdf.md.
D. Fotografia: docs/fotografia-lab.md, docs/fotografia-produto.md, docs/task-07-*, task-08-*,
   task-09-*, task-10-*, src/domain/seven-segment/, src/screens/PhotoEntry*, src/services/recognition/,
   native-modules/aferi-photo-capture, demos/ (capturas e revisão).
E. Voz: docs/task-12-voz-android.md, task-13-voz-web.md, task-14-parser-pt-br.md, task-15-revisao-voz.md,
   docs/voz-produto.md, voz-android-produto.md, revisao-cruzada-voz.md, native-modules/aferi-local-voice,
   demos/android-voice e demos/web-voice, src/features/assisted-entry/.
F. PDF: docs/pdf-relatorio.md, docs/pdf-android.md, src/lib/report/, src/features/report/.
G. Segurança, privacidade e dados: firestore.rules, tests/*.rules.test.ts, docs/sentry-privacidade.md,
   docs/task-11-persistencia-local.md, docs/task-18-guardrails.md, vercel.json,
   tools/assisted-prod-flags.check.cjs, eas.json, docs/eas-standalone.md.
H. Estado do Git: git fetch --all (se estiver em clone raso: git fetch --unshallow), branches
   main e staging, todos os PRs (abertos e fechados) do #1 ao mais recente, os jobs de CI do
   último commit de main e de staging, e os PRs abertos agora.

ENTREGUE (relatório no chat, em português, em 9 itens)
1. Mapa da proposta: o que o TAP e a disciplina exigem de entrega (relatório técnico final, pitch,
   demonstração, atividades avaliativas e datas), com os IDs P0xx, e o que é legado versus ciclo.
2. Estado real por entrega (fotografia, voz Android, voz Web, PDF Web, PDF Android, comparação entre
   abordagens): código existente, ligado ou desligado em produção (flags), testes automatizados,
   o que o autor relatou ter testado em aparelho, nível de evidência e o que falta para o nível
   seguinte. Em tabela.
3. Marcos do TAP versus realizado: cada marco planejado, a data, o que foi entregue, o que atrasou
   ou mudou, e onde a mudança foi justificada (ou "sem justificativa registrada").
4. Decisões técnicas e sua rastreabilidade: as principais decisões (motores de fotografia, H-seg,
   voz local, jsPDF/expo-print, pausar fotografia, produção como homologação), o ID do ledger, a
   alternativa descartada e a evidência. Aponte decisões sem registro.
5. Qualidade do relatório técnico: para cada capítulo de docs/relatorio, se atende à seção exigida
   pelo TAP, o que está escrito sem evidência, o que está desatualizado em relação ao repositório
   (cite o PR ou commit que o tornou defasado) e cada [PENDENTE: ...] com o dono (autor ou
   orientadora) e o prazo.
6. Riscos de integridade acadêmica e de honestidade: frases que prometem mais do que a evidência
   sustenta; contagens, datas ou números inconsistentes entre documentos; uso de IA descrito de forma
   incompleta; fontes sem confirmação; contribuição do autor versus dos agentes de IA.
7. Segurança, privacidade e conformidade: guardrails (confirmação explícita, local-only, sem
   fallback remoto, sem log de valores), Security Rules, App Check, flags em produção, riscos de
   dados sensíveis, e se o estado atual de produção corresponde ao que a documentação afirma.
8. Estado de engenharia: CI, testes (contagens, instabilidades conhecidas), branches e PRs
   pendentes, dívidas e inconsistências entre main e staging, e qualquer risco de a avaliação de
   08/12 ser feita sobre uma versão diferente da documentada.
9. Prioridades até 08/12 e 15/12: no máximo 8 itens, em ordem, cada um com o dono (autor,
   orientadora, assistente de IA), esforço estimado, o que depende de quê, e o risco de não fazer.
   Separe "só o autor pode fazer" (aparelho, contas, mensagem à orientadora, fotos novas) de "pode
   ser delegado a agentes".

TERMINE COM UM BLOCO DE TRANSFERÊNCIA (para colar em outro chat sem perder contexto)
- Estado atual em até 25 linhas, só fatos verificados, cada um com sua fonte.
- Decisões em vigor (com IDs) e decisões pendentes (com o responsável).
- Guardrails que não podem ser quebrados.
- Lista de arquivos e PRs que o próximo agente deve ler primeiro.
- O que você NÃO conseguiu verificar, e por quê.

Se um bloqueio persistir após duas tentativas, pare e reporte o que tentou. Não suponha nada que
possa ser verificado no repositório.
```
