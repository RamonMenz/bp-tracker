# Prompt X10 — Auditoria automatizada de acessibilidade (CLAUDE.md §4.7)

Destinatário: Codex (modelo de código mais capaz disponível, esforço alto), a partir de `staging`. Registro de 22/12/2026; roda sem acompanhamento: só PR, sem merge.

```
Tarefa: criar uma auditoria AUTOMATIZADA de acessibilidade das telas do Aferi e corrigir o que ela
encontrar (repo RamonMenz/bp-tracker). Leia CLAUDE.md §4.7 (alvos ≥ 48x48dp, texto ≥ 16 px, nunca
desligar allowFontScaling, accessibilityLabel em ícone-botão, accessibilityRole em todo elemento
interativo, nada só por cor, leitor de tela anuncia "120 por 80" e não "120 barra 80"),
docs/ux-registro-assistido.md e as telas em app/ e src/screens/. git fetch; branch test/a11y-auditoria a
partir de origin/staging. Plano em até 10 linhas. AUTORIZAÇÃO: push da branch e PR para staging; NÃO merge.
1. Teste com @testing-library/react-native que renderiza as telas principais (Registrar, Histórico,
   Ajustes, diálogos de PDF e CSV, revisão assistida de voz e fotografia com dublês) e falha se: um
   elemento tocável não tem accessibilityRole; um ícone-botão não tem accessibilityLabel; algum Text
   desliga allowFontScaling ou limita maxFontSizeMultiplier; um rótulo de pressão é anunciado com "/"
   em vez de "por".
2. Corrija cada falha com a menor mudança possível (sem trocar biblioteca nem redesenhar).
3. Tamanho de alvo: onde o teste não puder medir, liste os componentes suspeitos no PR para conferência
   manual.
FORA DE ESCOPO: lógica, rules, dependências novas, motores de voz e fotografia. Lint, typecheck e testes
verdes. Bloqueio persistente após duas tentativas: pare e reporte.
```
