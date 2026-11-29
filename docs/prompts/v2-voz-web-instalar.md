# Prompt V2-Web — Voz Web do produto: diagnóstico do motivo e instalação explícita do pacote local (Codex)

Registro do prompt de 29/11/2026 (parte do plano em [reavaliação](../reavaliacao-2026-11-26.md)).
Destinatário: Codex, com este repositório, a partir de `staging`.

**Motivação.** Com `EXPO_PUBLIC_WEB_VOICE_ENABLED` ligada, a entrada de voz Web do produto some em
silêncio quando `available()` não devolve `available` (`hasLocalWebVoice`, em
`src/services/recognition/web-voice-capability.web.ts`), e o produto não tem a ação de instalar o
pacote (ela existe só em `demos/web-voice`; D-004 do [ledger](../relatorio/decisoes-e-evidencias.md)
a previa). Na homologação de 29/11 o autor viu a entrada de fotografia no Chrome do celular e nenhuma
de voz. **A causa provável (pacote pt-BR local não disponível) é hipótese, não verificada.**

**Configuração recomendada** (não verifiquei as opções atuais do Codex): o modelo de código mais
capaz disponível, esforço **alto**; sandbox com escrita no workspace e aprovação padrão.

---

```
Tarefa: tornar a entrada de voz Web do PRODUTO diagnosticável e utilizável quando o pacote pt-BR local
não está instalado (repo RamonMenz/bp-tracker). Leia CLAUDE.md, constitution.md, specs/spec-voz.md,
docs/voz-produto.md, docs/task-13-voz-web.md, docs/revisao-cruzada-voz.md, src/screens/VoiceEntry.web.tsx,
src/services/recognition/web-voice-capability.web.ts, web-voice.web.ts, demos/web-voice (que já tem a
ação de instalar o pacote), useWebVoiceReview.web.ts e metro.config.js. git fetch; branch
fix/voz-web-instalar a partir de origin/staging. Plano em até 15 linhas. AUTORIZAÇÃO: push da branch e
PR para staging; NÃO merge.

PROBLEMA: hoje, com EXPO_PUBLIC_WEB_VOICE_ENABLED ligada, a entrada de voz Web SOME EM SILÊNCIO quando
available() não retorna 'available' (hasLocalWebVoice devolve false), e o produto NÃO tem a ação de
instalar o pacote (ela existe só na demo). O autor viu a entrada de fotografia mas nenhuma de voz no
Chrome do celular, sem saber o motivo.

ESCOPO (só com a flag LIGADA; com a flag desligada nada muda e o bundle continua sem voz)
1. Em vez de sumir, a entrada mostra um texto fixo em pt-BR com o MOTIVO: navegador sem API de
   reconhecimento local; API sem processLocally; pacote pt-BR não instalado (downloadable); idioma
   não verificável; contexto inseguro. Distinguir os casos por código fixo, sem texto bruto.
2. Quando o estado for 'downloadable', oferecer a ação EXPLÍCITA, iniciada pelo usuário, de instalar o
   pacote (install({langs:['pt-BR'], processLocally:true}), reaproveitando o que a demo já faz):
   estados instalando/concluído/falhou com mensagens fixas, timeout, cancelamento, toques repetidos
   ignorados, e reverificar available() ao fim (só 'available' libera "Registrar por voz").
   NUNCA instalar automaticamente, nunca iniciar reconhecimento sem available + processLocally, nunca
   fallback remoto; preserve a confirmação explícita, a escrita única e o consenso de hipóteses.
3. Rótulo visível "Voz (homologação)" mantido. Nada de transcrição, hipóteses ou valores em logs,
   estado persistente, Sentry ou Crashlytics.
4. Testes (reconhecedor/construtor SIMULADO rotulado): cada motivo mostra o texto certo;
   downloadable -> instalar -> available habilita; instalação falha; cancelar durante a instalação;
   toques repetidos; guarda de bundle com a flag desligada; troca de conta/epoch.
5. Docs: nota datada em docs/voz-produto.md e docs/task-13-voz-web.md, com o roteiro para o autor
   (celular e computador) e o bloco "Registro para o relatório final".
FORA DE ESCOPO: Android/Kotlin, fotografia, PDF, parser, rules/schema, dependências, tasks.md,
habilitar a flag em qualquer ambiente. Lint, typecheck e testes verdes. Bloqueio persistente após
duas tentativas: pare e reporte.
```
