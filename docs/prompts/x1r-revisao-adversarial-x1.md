# Prompt X1-R — Revisão adversarial da exclusão de conta (depois do merge do #141)

Destinatário: Codex (modelo de código mais capaz disponível, esforço alto), com este repositório, a partir de `staging`. Registro de 21/12/2026; contexto em [pos-disciplina-2026-12.md](../pos-disciplina-2026-12.md). Rodar **depois do merge do PR #141**, numa tarefa nova (contexto limpo).

```
Tarefa: REVISÃO ADVERSARIAL da nova exclusão de conta do Aferi (repo RamonMenz/bp-tracker), já mesclada
na staging pelo PR #141. Objetivo: tentar QUEBRAR a garantia "ao excluir a conta, nenhum dado de saúde do
usuário fica no Firestore e a tela não promete o que não fez". Leia CLAUDE.md (§3, §4.3, §4.4, §4.6),
firestore.rules, src/features/auth/ (deleteAccount.ts, delete-account.repo.ts, AccountDeletionProvider.tsx,
useSession.tsx, ensureUserProfile.ts), src/features/readings/, src/features/reminders/ e
src/features/auth/deleteAccount.test.ts. git fetch; branch test/exclusao-conta-adversarial a partir de
origin/staging. AUTORIZAÇÃO: push da branch e PR para staging; NÃO merge.

1. Escreva testes que FALHEM se houver defeito, cobrindo no mínimo: escrita offline enfileirada no SDK
   principal que chega ao servidor DEPOIS da limpeza (medição órfã?); ensureUserProfile recriando
   users/{uid} entre deleteAccountProfile e deleteUser (troca de objeto User, reabertura do app com exclusão
   pendente); listener ativo (useReadings) durante a exclusão; troca de conta no meio; duas abas/janelas;
   falha em cada lote; sessão expirada; reautenticação cancelada; AsyncStorage indisponível; qualquer
   subcoleção ou documento de users/{uid} que as rules permitam criar e a limpeza não apague.
2. Rules no emulador (tests/*.rules.test.ts): o dono apaga readings, devices e o perfil; outro usuário não
   apaga nada de ninguém; nenhuma regra nova afrouxa leitura ou escrita.
3. Para cada falha encontrada: corrija com a MENOR mudança possível, com o teste que falhava antes. Se não
   achar falha, entregue só os testes novos e diga isso no PR.
4. Verifique também: notificações locais agendadas (Android) depois da exclusão; o peso do import estático
   de firebase/firestore/lite no bundle Web (meça com expo export -p web antes e depois de um import
   dinâmico, e só troque se a diferença for relevante).
FORA DE ESCOPO: Functions, plano Blaze, interface além do necessário. Sem dados reais; logs só com uid.
Lint, typecheck e testes verdes (npm run lint && npm run typecheck && npm test; npm run test:rules se o
emulador rodar). Relatório final: tentativas, falhas encontradas (ou "nenhuma"), correções e o que não
pôde ser verificado. Bloqueio persistente após duas tentativas: pare e reporte.
```
