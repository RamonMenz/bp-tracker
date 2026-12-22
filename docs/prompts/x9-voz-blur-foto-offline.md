# Prompt X9 — Voz Web ao perder o foco (B2) e primeira abertura da fotografia offline

Destinatário: Codex (modelo de código mais capaz disponível, esforço alto), com este repositório, a partir de `staging` (depois do merge do #149). Registro de 22/12/2026; pode rodar sem acompanhamento: só PR, sem merge.

```
Tarefa: duas correções pequenas na Web do Aferi (repo RamonMenz/bp-tracker). Leia CLAUDE.md (§3, §4.3,
§4.7), docs/revisao-cruzada-voz.md (achado B2), o registro (E-100), src/features/assisted-entry/
useWebVoiceReview.web.ts, src/screens/PhotoEntry.web.tsx, src/screens/loadPhotoRegistration.web.ts e
src/services/recognition/web-photo-resources.ts. git fetch; branch fix/voz-blur-foto-offline a partir de
origin/staging. Plano em até 10 linhas. AUTORIZAÇÃO: push da branch e PR para staging; NÃO merge.
1. B2: a captura de voz Web reage a visibilitychange e pagehide, mas não a blur. Com a janela sem foco e
   a aba visível, o reconhecimento continua. Encerre a captura também na perda de foco da janela, com a
   mesma mensagem fixa de interrupção, sem afetar a revisão já aberta nem a escrita única.
2. Fotografia: abrir "Registrar por fotografia" pela PRIMEIRA vez já sem rede não foi testado (E-100). Se
   o módulo ou os recursos carregados sob demanda falharem offline, mostre uma mensagem fixa e calma
   ("Sem conexão para carregar o registro por fotografia. Use o registro manual.") e permita tentar de
   novo quando a rede voltar; nunca tela em branco nem erro cru. Não pré-carregue a fotografia para
   quem não pediu (mantenha o carregamento sob demanda e as guardas de bundle).
Testes simulados para os dois itens; guardas de bundle com flags desligadas verdes. FORA DE ESCOPO:
Android, motor H-seg, parser, rules, dependências. Lint, typecheck e testes verdes. Bloqueio persistente
após duas tentativas: pare e reporte.
```
