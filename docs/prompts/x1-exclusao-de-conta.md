# Prompt X1 — Exclusão de conta sem Cloud Functions (E-101)

Destinatário: Codex (modelo de código mais capaz disponível, esforço alto), com este repositório, a partir de `staging`. Registro de 21/12/2026; contexto em [pos-disciplina-2026-12.md](../pos-disciplina-2026-12.md).

```
Tarefa: corrigir a EXCLUSÃO DE CONTA do Aferi (repo RamonMenz/bp-tracker) para que ela apague de fato os
dados do usuário mesmo SEM Cloud Functions implantadas. Leia CLAUDE.md (§3, §4.3, §4.4, §4.6),
constitution.md, firestore.rules, src/features/auth/deleteAccount.ts, useDeleteAccount.ts,
app/(app)/settings.tsx (card "Conta" e diálogos de exclusão), functions/src/triggers/onUserDelete.ts,
src/lib/firestore-paths.ts e docs/relatorio/decisoes-e-evidencias.md (E-099, E-101). git fetch; branch
fix/exclusao-conta-sem-functions a partir de origin/staging. Plano em até 15 linhas. AUTORIZAÇÃO: push da
branch e PR para staging; NÃO merge.

PROBLEMA (confirmado no código, não testado em produção): a produção está no plano Spark, sem Functions.
O cliente só chama deleteUser (Auth) e depende do gatilho onUserDelete para apagar users/{uid} com as
subcoleções (readings, devices e o que mais existir). Sem o gatilho, os dados de saúde ficam no Firestore,
mas a tela diz "Suas medições, lembretes, aparelhos registrados e conta de acesso foram apagados." Isso é
falha de LGPD e mensagem falsa ao usuário.

ESCOPO
1. Antes de excluir a conta do Auth, o CLIENTE apaga os próprios dados que as rules permitem apagar: todas
   as subcoleções de users/{uid} (enumere TODAS pelas rules e pelo código; readings e devices no mínimo) em
   lotes (writeBatch, até 500 operações), depois o documento users/{uid}. Use só caminhos de
   src/lib/firestore-paths.ts e um repositório da feature (nada de getDocs/deleteDoc em componente).
   schedules/{uid} é exclusivo do Admin SDK: NÃO tente apagar pelo cliente; documente que, sem Functions,
   ele não é criado.
2. Ordem e falhas: exigir conexão (offline não pode "parecer" apagado: detectar e avisar com mensagem fixa);
   tratar auth/requires-recent-login com reautenticação do fluxo existente; se a exclusão do Auth falhar
   DEPOIS de apagar os dados, informar com clareza ("seus dados foram apagados, mas a conta de acesso
   não; tente de novo"), sem mensagem falsa. Idempotente: repetir a operação depois de falha parcial
   funciona. Manter o gatilho onUserDelete como está (continua útil se um dia for implantado).
3. Textos: a confirmação final só diz o que foi efetivamente feito. Erros amigáveis em pt-BR, sem
   error.message cru. Dupla confirmação preservada.
4. Rules: só mude se for indispensável e com caso negativo coberto (usuário A não apaga dados de B) em
   tests/*.rules.test.ts. Se não precisar mudar, diga isso no PR.
5. Testes de comportamento: apaga readings em lotes (mais de 500), devices e o documento; ordem antes do
   Auth; offline bloqueado; requires-recent-login; falha parcial e repetição; mensagem final correta; nada
   de dado de medição em logs (logError só com uid).
FORA DE ESCOPO: Functions, plano Blaze, lembretes, outras telas. Lint, typecheck e testes verdes
(npm run lint && npm run typecheck && npm test). Bloqueio persistente após duas tentativas: pare e
reporte. Relatório final: o que mudou, o que NÃO foi verificado (produção real) e o roteiro para o autor
testar com a conta de teste.
```
