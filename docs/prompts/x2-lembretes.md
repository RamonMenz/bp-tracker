# Prompt X2 — Lembretes: Android local verificável e Web honesta

Destinatário: Codex (modelo de código mais capaz disponível, esforço alto), com este repositório, a partir de `staging`. Registro de 21/12/2026; contexto em [pos-disciplina-2026-12.md](../pos-disciplina-2026-12.md). Rodar **depois do merge do X1** (os dois tocam Ajustes).

```
Tarefa: deixar os LEMBRETES do Aferi (repo RamonMenz/bp-tracker) confiáveis e honestos sem Cloud Functions
implantadas. Leia CLAUDE.md, PLAN.md (§3.5 lembretes), src/features/reminders/ (localReminders.native.ts,
localReminders.web.ts, useReminderSettings.ts, registerPushToken*, pushAvailability.ts,
useNotificationRedirect*), app/(app)/settings.tsx, functions/src/scheduler/dispatchReminders.ts e o
registro (E-099, E-101). git fetch; branch fix/lembretes-sem-functions a partir de origin/staging. Plano em
até 15 linhas. AUTORIZAÇÃO: push da branch e PR para staging; NÃO merge.

FATOS: no Android, os horários já são agendados LOCALMENTE (expo-notifications) como reforço ao push; esse
caminho não depende do servidor, mas nunca foi verificado em aparelho. Na Web, o lembrete depende de push
pelo servidor (dispatchReminders), que NÃO está implantado; o agendamento local na Web é vazio de propósito.
ESCOPO
1. Android: revisar o agendamento local como fonte principal enquanto não houver servidor (agenda diária
   repetida nos horários salvos, reagendar ao mudar horários, ao reiniciar o app e após trocar de conta;
   cancelar ao sair da conta E ao concluir a exclusão de conta (a exclusão do PR #141 não cancela as
   notificações locais); deep link bptracker://record). Testes com expo-notifications simulado.
2. Web: a interface não pode prometer lembrete que não chega. Mostrar em Ajustes, com texto fixo e calmo,
   que na Web os lembretes por notificação não estão disponíveis nesta versão (e onde estão: no app
   Android). Não implementar Web Push nem servidor.
3. Roteiro curto para o autor verificar no Android: permissão, horário de teste próximo, notificação
   chegando com o app fechado, toque abrindo o formulário. Diga o que exige build EAS novo.
FORA DE ESCOPO: Functions, plano Blaze, FCM no servidor, exclusão de conta. Lint, typecheck e testes
verdes. Bloqueio persistente após duas tentativas: pare e reporte.
```
