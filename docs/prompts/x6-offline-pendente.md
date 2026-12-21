# Prompt X6 — Medição offline: salvar sem travar e aparecer como pendente (M4, E-094)

Destinatário: Codex (modelo de código mais capaz disponível, esforço alto), com este repositório, a partir de `staging`. Registro de 21/12/2026; contexto em [pos-disciplina-2026-12.md](../pos-disciplina-2026-12.md). Pode rodar **já**, em paralelo (não toca Ajustes).

```
Tarefa: fazer o Aferi tratar o modo offline como CLAUDE.md §4.3 manda ("offline não é erro": o Firestore
enfileira e a tela mostra um indicador discreto de pendente) (repo RamonMenz/bp-tracker). Leia CLAUDE.md
(§1, §3, §4.3), docs/ux-registro-assistido.md (achado M4), o registro (E-090, E-092, E-094),
src/features/readings/ (readings.repo.ts, useReadings.ts, os hooks de salvar e confirmar),
src/features/readings/confirmed-assisted-reading.ts, a tela de Histórico e o formulário de registro.
git fetch; branch fix/offline-pendente a partir de origin/staging. Plano em até 15 linhas. AUTORIZAÇÃO:
push da branch e PR para staging; NÃO merge.

FATOS (confirme no código): o registro manual espera o ACK do servidor (await addDoc), então "Salvar"
fica preso em "salvando" sem rede (M4); nos ensaios do autor, a medição confirmada offline (voz) só
apareceu no Histórico depois que a rede voltou, embora useReadings use includeMetadataChanges.
ESCOPO
1. Manual: salvar offline conclui na hora do ponto de vista do usuário (escrita enfileirada), com o
   indicador discreto "pendente de sincronização"; nada de alerta de falha. Erros reais (permission-denied,
   validação) continuam tratados.
2. Histórico: medições com escrita pendente aparecem imediatamente, marcadas como pendentes, nas duas
   plataformas; descubra por que hoje não aparecem (consulta, ordenação, cache, fluxo assistido que espera
   o servidor) e corrija na causa.
3. Fluxo assistido (voz e fotografia): manter a escrita ÚNICA e a confirmação explícita; a mensagem final
   coerente com o estado (pendente × sincronizada).
4. Testes de comportamento com Firestore simulado offline/online: salvar offline, aparecer pendente,
   sincronizar sem duplicar, erro real tratado. Diga o que exige teste em aparelho.
FORA DE ESCOPO: exclusão de conta, lembretes, rules (salvo justificativa com teste negativo), dependências
novas. Lint, typecheck e testes verdes. Bloqueio persistente após duas tentativas: pare e reporte.
```
