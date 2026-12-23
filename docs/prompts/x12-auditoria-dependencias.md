# Prompt X12 — Auditoria de dependências (somente relatório)

Destinatário: Codex (modelo de código mais capaz disponível, esforço alto), a partir de `staging`. Registro de 22/12/2026; roda sem acompanhamento: só PR, sem merge.

```
Tarefa: produzir um RELATÓRIO das dependências do Aferi, sem alterar nenhuma (repo RamonMenz/bp-tracker).
Leia CLAUDE.md (§4.1 sobre dependências e §4.4), package.json, package-lock.json, functions/package.json,
pocs/package.json e as versões do Expo SDK 57. git fetch; branch docs/auditoria-dependencias a partir de
origin/staging. AUTORIZAÇÃO: push da branch e PR para staging com UM arquivo novo,
docs/auditoria-dependencias-2026-12.md; NÃO merge; NÃO mexa em package.json nem no lock.
1. npm audit (raiz, functions e pocs): vulnerabilidades por severidade, se afetam o app em produção ou só
   desenvolvimento, e a correção compatível com o Expo SDK 57 (ou "sem correção compatível").
2. Pacotes desatualizados que o próprio Expo indica alinhar (npx expo install --check, se rodar sem
   rede externa além do registry) e os que estão fora da faixa recomendada.
3. Dependências não usadas ou duplicadas (por exemplo, implementações repetidas no bundle Web) e o peso
   das maiores no bundle (expo export -p web, se rodar).
4. Recomendação priorizada em três faixas (fazer já, planejar, ignorar), com motivo e risco. Não
   execute nenhuma atualização.
Se algum comando não rodar no ambiente, registre o bloqueio e siga com o resto.
```
