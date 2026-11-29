# Prompt C1 — Consolidação documental: ledger e `tasks.md`

Registro do prompt de 29/11/2026 (parte do plano em [reavaliação](../reavaliacao-2026-11-26.md)).
Destinatário: nova sessão do Claude Code (nuvem), com este repositório, a partir de `staging`.
Escreve **somente documentação** (`docs/relatorio/decisoes-e-evidencias.md` e `tasks.md`).

**Configuração recomendada** (as opções do produto podem ter mudado; ajuste ao seu plano): sessão
**na nuvem** (lê PRs e CI pelo GitHub); modelo mais capaz disponível na assinatura com esforço
**high**; modo de permissão padrão; sem subagentes por padrão. Rode **depois** da auditoria A1, se
possível, e **antes** de colar resultados novos de testes do autor, para não misturar as duas
coisas.

---

```
Contexto: projeto Aferi (repo RamonMenz/bp-tracker), app Expo/React Native (Android + Web) para
registro de pressão arterial, avaliado na disciplina "Projeto - Ciência e Tecnologia" (Universidade
Feevale; avaliação 03 em 08/12/2026; ajustes até 15/12/2026). Esta é uma CONSOLIDAÇÃO DOCUMENTAL:
você é o escritor único do ledger e do tasks.md nesta rodada. Leia CLAUDE.md e constitution.md antes
de qualquer coisa. Você NÃO altera código de produto, specs, rules, workflows, dependências nem
capítulos de docs/relatorio/01..12 (eles têm outro responsável).

Base: origin/staging (git fetch; se o clone for raso: git fetch --unshallow). Crie a branch
docs/consolidacao-ledger-tasks a partir dela. Antes de editar, escreva em até 15 linhas o plano e
os arquivos que tocará; depois prossiga sem esperar resposta.

AUTORIZAÇÃO: commits na branch, push da branch e abertura de PR PARA staging. NÃO faça merge. NÃO
faça push para main nem para staging diretamente.

LEIA ANTES
docs/relatorio/decisoes-e-evidencias.md (inteiro; as regras de escrita no topo valem para você),
tasks.md (inteiro), docs/reavaliacao-2026-11-26.md, docs/relatorio/README.md, e o histórico de PRs
#86 até o mais recente (título, descrição, arquivos, CI). Estado conhecido, a CONFERIR e não a
presumir: o ledger já chega a D-019, E-063, Q-032 (relatório final, 3ª atualização, PR #105,
29/11); o tasks.md só tem notas até 27/11 e ficou defasado a partir do PR #104.

OBJETIVO
1. tasks.md: acrescentar notas datadas (nunca reescrever o que existe, nunca marcar caixa) nas
   TASKs afetadas, refletindo o que ocorreu DEPOIS da última nota de cada TASK: fotografia (PR #110
   e Web experimental; H-seg v1/v2 como candidato, não adotado), voz (PRs #108/#109 e o estado das
   flags; revisão cruzada), PDF (PDF Web; Android implementado e sem teste em aparelho),
   persistência/guardrails e CI. Cada nota: data real, o que mudou, fonte (PR, commit, arquivo),
   limite ("não validado em aparelho", "só dublês" etc.) e o que falta para a TASK poder ser
   marcada. Se uma TASK não mudou, não escreva nada nela.
2. Ledger: verificar cada entrada nova contra o repositório e conferir se faltam fatos. Acrescente
   SOMENTE o que não está registrado, com os próximos IDs livres (D-, E-, Q-, M- e diário),
   cobrindo, se confirmado por PR, commit, CI ou arquivo: (a) a decisão de usar a produção como
   homologação com flags e a guarda tools/assisted-prod-flags.check.cjs no build da Vercel;
   (b) as falhas intermitentes do job "Security Rules" nos PRs #108 e #110 (erro de transporte
   gRPC RESOURCE_EXHAUSTED, não reproduzido em 3 execuções locais) e a mitigação do #111; (c) o
   estouro de prazo do job App no #110 e a correção; (d) o build EAS standalone-teste bem-sucedido
   (id e commit; sem conta nem URL pessoal); (e) as rules de produção estarem desatualizadas
   (publicação anterior a 27/10) e depois publicadas pelo autor, e que o App Check NÃO está
   configurado (sem enforcement); (f) os achados da revisão cruzada da voz (A1, M1–M4, B1–B6,
   T1–T6) e quais já foram tratados em PR; (g) o estado das flags em produção: fotografia Web
   visível; voz Web habilitada por flag mas invisível porque o Chrome do celular não respondeu
   'available' (CAUSA É HIPÓTESE até haver diagnóstico) e o produto ainda não tem a ação de
   instalar o pacote (D-004 previa); (h) a transição de cada pendência Q-xxx cuja condição mudou;
   (i) uma PENDÊNCIA DO AUTOR: as flags EXPO_PUBLIC_WEB_PHOTO_ENABLED, EXPO_PUBLIC_WEB_VOICE_ENABLED
   e ASSISTED_ENTRY_PRODUCTION_ACK foram ligadas na Vercel de produção para homologação em 29/11 e
   devem ser removidas, com redeploy sem cache, ao fim dos ensaios (roteiro em
   docs/roteiro-homologacao-2026-11-29.md); registre como aberta até o autor confirmar.
3. Corrigir apenas por NOVA entrada (que referencia a antiga) qualquer inconsistência que achar
   no ledger: contagens, datas, PRs, números. Liste as inconsistências no relatório final.
4. Não duplicar: se o fato já está no ledger, referencie o ID e siga.

RESULTADOS DO AUTOR (preencha só se o autor colar abaixo; do contrário NÃO registre nenhum teste
como executado, e crie apenas pendências "teste não executado" com o dono e o roteiro)
<<COLAR AQUI, se houver, o resumo sanitizado: ok/falhou por teste; contagens C/E/–; sucessos por
frase; mensagens fixas de erro; nada de valores reais, e-mail, serial, conta ou prints com dados>>
Se houver resultados: registre como "demonstrado (relato do autor)", com data, aparelho genérico
e limites; nunca como "validado".

REGRAS (inegociáveis)
- Registro cumulativo: só acrescentar; correções por nova entrada; datas reais, sem retrodatação.
- Distinguir fato observado, hipótese e decisão. Cada fato com fonte verificável.
- Níveis de evidência: implementado / testado com dublês / demonstrado / validado. Não promova.
- Nenhuma caixa de tasks.md marcada; nenhuma funcionalidade declarada concluída sem a evidência
  que a spec exige. Horas, despesas e saldo: "não informado".
- Privacidade: nenhum valor de medição, áudio, imagem, e-mail, token, uid, serial ou conta.
  Produção descrita por comportamento, sem URL pessoal.
- Honestidade estatística: ajuste dentro da amostra não é validação; amostra pequena e de um autor
  deve ser dita como tal.
- Linhas curtas e tabelas no estilo do arquivo existente; português do Brasil; sem emojis.

FORA DE ESCOPO (não faça): código, specs, rules, workflows, package.json, capítulos 01..12 do
relatório, README do relatório, docs de feature (pdf-*.md, voz-*.md, fotografia-*.md), refatorações,
novos arquivos além dos dois acima.

VERIFICAÇÃO
- git diff --stat mostra só decisoes-e-evidencias.md e tasks.md; no ledger, só linhas acrescentadas
  (git diff --numstat deve mostrar 0 removidas, salvo a linha da tabela de marcos se for
  atualizada por nova linha, não por reescrita).
- npm run lint (Markdown não é checado; confirme só que nada quebrou), e confira que todos os links
  relativos novos resolvem (arquivo existe; âncora existe).
- Conferência cruzada: cada PR, commit e job citado existe e diz o que você escreveu.

ENTREGA
- Commits atômicos (um para tasks.md, um para o ledger), Conventional Commits, escopo docs:
  docs(tasks): acrescentar notas de 28 e 29/11 …  /  docs(relatorio): registrar … no ledger.
- Push da branch e PR para staging, com descrição curta: o que foi acrescentado, o que NÃO foi
  verificado, o que ficou pendente do autor. Não faça merge.
- Relatório final no chat: IDs novos criados, inconsistências encontradas, TASKs que receberam
  nota, o que não pôde verificar e por quê, e o que depende do autor (testes, mensagem à
  orientadora, fotos novas).

LIMITE: se um bloqueio persistir após duas tentativas de correção, pare e reporte o que foi
tentado, sem contornar guardrails e sem inventar evidência.
```
