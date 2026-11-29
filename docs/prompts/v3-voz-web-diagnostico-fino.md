# Prompt V3 — Diagnóstico mais fino da voz Web (Codex)

Registro do prompt de 29/11/2026 (parte do plano em [reavaliação](../reavaliacao-2026-11-26.md)).
Destinatário: Codex, com este repositório, a partir de `staging`. Resultado: PR #122.

**Motivação.** No Chrome 158 de um Samsung (Android), a entrada de voz Web mostrou "Não foi possível
verificar o reconhecimento local em português (Brasil) neste navegador" (código `language-unverified`),
que agrupava três situações distintas. No Chrome para computador, a instalação do pacote e o registro
funcionaram (relato do autor). O prompt pede para **diagnosticar, não contornar**; a causa no celular
segue **hipótese** até o código novo ser lido no aparelho.

**Origem.** Texto recuperado do histórico da sessão de planejamento; o autor pode tê-lo alterado antes de
enviar. **Configuração recomendada** (não verifiquei as opções atuais do Codex): o modelo de código mais
capaz disponível, esforço alto; serve também Claude Code com Sonnet 5.5 em high.

---

```
Tarefa: tornar o diagnóstico da voz Web do PRODUTO capaz de distinguir POR QUE o navegador não verificou
o reconhecimento local em pt-BR (repo RamonMenz/bp-tracker). Leia CLAUDE.md, constitution.md,
specs/spec-voz.md, docs/voz-produto.md (seção "29/11/2026 — Diagnóstico e instalação do pt-BR no
produto"), docs/task-13-voz-web.md, src/services/recognition/web-voice-capability.web.ts,
src/features/assisted-entry/useWebVoiceCapability.web.ts, src/screens/VoiceEntry.web.tsx e
src/screens/VoiceEntry.web.test.tsx. git fetch; branch fix/voz-web-diagnostico-fino a partir de
origin/staging. Plano em até 15 linhas. AUTORIZAÇÃO: push da branch e PR para staging; NÃO merge.

PROBLEMA: hoje o código 'language-unverified' agrupa três situações diferentes, com uma única mensagem
("Não foi possível verificar o reconhecimento local em português (Brasil) neste navegador."): (a)
SpeechRecognition.available não é uma função; (b) available() devolveu 'unavailable'; (c) available()
lançou erro; (d) devolveu um valor inesperado. O autor viu essa mensagem no Chrome 158 de um Samsung
(Android) e não sabe qual é o caso. No Chrome do computador (Windows) a voz funcionou depois de instalar
o pacote. Precisamos DIAGNOSTICAR, não contornar.

ESCOPO (só com a flag EXPO_PUBLIC_WEB_VOICE_ENABLED ligada; flag desligada não muda nada no bundle)
1. Substituir 'language-unverified' por códigos fixos distintos para os quatro casos acima (nomes à
   sua escolha, em inglês, estáveis, ex.: available-missing, unavailable, check-failed,
   unexpected-value), mantendo 'insecure-context', 'api-unavailable', 'process-locally-unavailable',
   'downloadable', 'downloading' e 'available' como estão.
2. Cada código mostra uma mensagem fixa em pt-BR, sem alarmismo e sem orientação médica, dizendo o que
   se sabe e apontando o registro manual. Não afirme causas que o código não sabe (ex.: não diga que o
   Android não suporta; diga o que o navegador respondeu). Mostre também o CÓDIGO do diagnóstico em texto
   curto na própria tela ("Código do diagnóstico: unavailable"), para o autor relatar sem prints. Nada de
   User-Agent, versão do navegador ou outro dado do aparelho na tela, em log ou em estado persistente.
3. Nenhuma mudança de comportamento: só 'available' libera "Registrar por voz"; 'downloadable' continua
   oferecendo a instalação EXPLÍCITA, iniciada pelo usuário; nada instala sozinho; nunca iniciar
   reconhecimento sem available + processLocally; nunca fallback remoto; confirmação explícita e escrita
   única preservadas; consenso de hipóteses intacto.
4. Testes com reconhecedor/construtor SIMULADO e rotulado: um caso por código (sem available, available
   retornando 'unavailable', available rejeitando, valor inesperado, undefined), a mensagem e o código
   exibidos para cada um; casos que já existiam continuam verdes; guarda de bundle com a flag desligada
   (tools/voz-produto/bundle-off.check.cjs) e a guarda de produção seguem verdes.
5. Docs: nota datada curta em docs/voz-produto.md e docs/task-13-voz-web.md, com o que o autor deve
   fazer (abrir a tela Registrar no Chrome do celular, anotar o CÓDIGO mostrado e devolver com o quadro da
   TASK-13) e o bloco "Registro para o relatório final" (fatos, decisões, limitações, comandos).
   Registre também, como relato do autor e sem generalizar: Chrome 158 em Android mostrou a mensagem
   antiga; no Chrome para computador a instalação e o registro funcionaram.

FORA DE ESCOPO: Android/Kotlin, fotografia, PDF, parser, rules/schema, dependências, tasks.md, ledger,
habilitar a flag em qualquer ambiente, qualquer fallback remoto. Lint, typecheck e testes verdes
(npm run lint && npm run typecheck && npm test). Bloqueio persistente após duas tentativas: pare e
reporte.
```
