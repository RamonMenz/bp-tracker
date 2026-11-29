# Prompt A2 — Plano de testes otimizado para os critérios de aceite

Registro do prompt de 29/11/2026 (continuação da auditoria [A1](a1-auditoria-projeto-ct.md)).
Destinatário: o **mesmo chat** que recebeu o A1, para aproveitar o contexto já lido. Resultado: PR #120
([plano-de-testes-aceite.md](../plano-de-testes-aceite.md)).

**Origem.** Texto recuperado do histórico da sessão de planejamento; o autor pode tê-lo alterado antes
de enviar. **Configuração recomendada** (as opções do produto podem ter mudado): a mesma do A1 (Opus 5.5 ou
Fable 5.2, esforço high, permissões padrão, sem subagentes). Autoriza **um único arquivo novo** e um PR
para `staging`, sem merge.

---

```
Continuação da auditoria A1 (você já entregou o relatório de 9 itens). Agora há NOVIDADES e uma nova
tarefa. Mantenha todas as regras da A1 (evidência acima de narrativa, níveis de evidência, sem
promover nível, sem valores de medição, e-mails ou segredos) e releia o que mudou antes de responder:
git fetch --all e leia o histórico desde a sua auditoria.

NOVIDADES (confirme cada uma no repositório; não confie neste resumo)
1. FOTOGRAFIA WEB NO CELULAR FUNCIONOU PARCIALMENTE (relato do autor, 29/11, Chrome do celular, produção
   com as flags de homologação): 4 tentativas sem protocolo, 12 campos: 5 certos, 0 errados, 7 vazios;
   par SIS/DIA exato em 2 de 4; uma leitura confirmada e salva, visível no Histórico. Registrado no
   ledger como E-072 (nível "demonstrado (relato do autor)", NÃO validado), no PR #119 (aberto). Isto
   muda a narrativa da fotografia de "resultado negativo no visor de sete segmentos" para "leitura
   parcial, sem número errado nas condições testadas". O H-seg continua candidato, não adotado; a
   decisão final depende da orientadora (Q-001, Q-002, Q-038).
2. PRs mesclados desde a A1: #113 (prompts e roteiro), #114 (voz Web: motivo visível e instalação
   explícita do pacote pt-BR), #115 (consolidação C1), #116 (UX do registro: visor em tela cheia,
   revisão assistida, teclado), #117 (staging -> main), #118. #119 está aberto (ledger). A produção
   (Vercel, segue main) tem agora #114 e #116 (confira com git merge-base).
3. Estado das flags em produção: ligadas (fotografia e voz Web), decisão provisória D-021.
4. Pendências do autor ainda abertas: Teste 1 (PDF Web no celular), Teste 3 (PDF Android no APK),
   Teste 4 (voz Android no APK), voz Web com a V2, rodada protocolada da fotografia (Q-037), mensagem
   à orientadora (Q-038), fotos novas (Q-028), desligar flags no fim (Q-033).
5. Prazo: hoje é 29/11/2026. Avaliação 03 em 08/12 (9 dias), ajustes até 15/12 (16 dias). O autor
   trabalha só com o celular na maior parte do tempo; PC e builds EAS são escassos (ele não quer
   gastar outro build agora). O APK de teste atual é o build 055bd125 (commit 525289b), anterior ao
   #114 e ao #116.

TAREFA: montar o PLANO DE TESTES OTIMIZADO para conseguir, no menor tempo possível, verificar o MAIOR
número de CRITÉRIOS DE ACEITE do projeto e, onde a evidência permitir, "dar check" nas caixas do
tasks.md. Entregável: relatório no chat E UM ÚNICO ARQUIVO NOVO docs/plano-de-testes-aceite.md numa
branch docs/plano-testes-aceite criada a partir de origin/staging, com push da branch e PR PARA
staging (sem merge). Não edite tasks.md, ledger, specs, código, rules, workflows nem dependências.
NÃO marque nenhuma caixa: o plano diz o que seria preciso para marcá-las.

PASSO 1 — Inventário completo de critérios de aceite, com fonte:
- TAP (docs/fontes/tap-aferi-v1.0.md): critérios de aceite, escopo, marcos, entregáveis, com P0xx.
- specs/spec-fotografia.md (FOT-xx), specs/spec-voz.md (VOZ-xx), specs/spec-relatorio-pdf.md (PDF-01..22).
- constitution.md e CLAUDE.md (guardrails e acessibilidade como critério de aceite).
- tasks.md: cada TASK com o que exige para ser concluída ("evidência proporcional").
- Relatório técnico e pitch: o que o TAP exige de entrega (capítulos, comparação, decisão técnica).
Para CADA critério: ID, texto resumido, fonte, estado atual (cumprido por qual evidência e nível /
parcial / não verificado / depende de terceiro), e o que falta.

PASSO 2 — Classificar cada critério pelo MEIO de verificação mais barato que ainda é honesto:
(a) já coberto por CI/testes automatizados (cite o teste); (b) verificável por um agente no container
(código, Playwright com câmera simulada, grep, pdftotext, medição); (c) exige o celular do autor;
(d) exige o PC do autor; (e) exige build EAS; (f) exige a orientadora ou terceiros (fora do controle);
(g) irrealizável até 08/12 (declare limite, não force). NÃO reduza o limiar de evidência que a spec
exige para encurtar o plano: critério que não puder ser cumprido honestamente vira "limite
declarado", com o texto que o relatório deve dizer.

PASSO 3 — OTIMIZAR (este é o núcleo):
- Agrupe critérios em SESSÕES DE TESTE que cubram vários ao mesmo tempo (por exemplo: uma sessão de
  celular de 20 min com a conta de teste que exerça PDF Web + fotografia + voz Web + acessibilidade
  básica + o ciclo de vida da câmera). Para cada sessão: dispositivo, conta, duração estimada,
  passos numerados, critérios que cobre (IDs), o que o autor anota (modelo curto, sem valores) e
  em que formato (uma linha por resultado, pensado para o autor devolver em 2 minutos).
- Minimizar o tempo do AUTOR: tudo o que um agente puder verificar sozinho vai para uma trilha
  paralela de agentes (liste os prompts necessários, um por frente, sem sobreposição de arquivos);
  tudo o que só o autor pode fazer vai para as sessões. Separe a trilha "só celular" da trilha
  "precisa de PC" e da trilha "precisa de build".
- Decida e justifique se compensa UM novo build EAS (que cobriria PDF Android + voz Android com o
  #114/#116/#109 etc.) ou se é melhor testar o APK atual e declarar o limite. Verifique no histórico
  do workflow quantos builds já foram usados.
- Ordene por valor x viabilidade x dependência (caminho crítico), com buffer. Dê cronograma dia a
  dia de 29/11 a 08/12 e outro, curto, de 09 a 15/12, com o que fazer se uma sessão falhar (plano B).
- Ofereça duas faixas: MÍNIMO VIÁVEL (cerca de 2 h do autor no total) e COMPLETO, e diga quantos
  critérios cada faixa fecha, quantos ficam abertos e por quê.
- Inclua o plano para a rodada protocolada de fotografia (Q-037) e para as fotos novas (Q-028),
  respeitando o protocolo pré-registrado (fotografia-lab.md §11): v1 primária, v2 secundária,
  zero errado-válido como condição necessária, amostra mínima, avaliação única, sem reajuste depois.

PASSO 4 — Riscos: o que pode invalidar uma sessão (conta, flags, deploy desatualizado, contexto
inseguro, permissões), como detectar cedo (uma checagem de 2 minutos no início de cada sessão) e as
decisões que SÓ o autor ou a orientadora podem tomar até 08/12, com a data limite de cada uma.

PASSO 5 — Entrega de resultados: um MODELO ÚNICO de devolução por sessão (curto, sem valores, sem
dados pessoais), e a lista exata do que o assistente deve atualizar depois (ledger, tasks.md,
capítulos do relatório, pitch), na ordem.

ENTREGA NO CHAT: (1) tabela de critérios x meio x sessão; (2) as sessões; (3) o cronograma; (4) o
que cada faixa fecha; (5) riscos e decisões; (6) o bloco de transferência atualizado (fatos
verificados com fonte, decisões, guardrails, pendências, o que você NÃO conseguiu verificar).
Conventional Commits (docs(plano)). Bloqueio persistente após duas tentativas: pare e reporte.
```

## Mensagem complementar (enviada no mesmo chat logo depois)

```
Atualização para o plano: o autor fará HOJE a rodada protocolada da fotografia Web ao vivo (Q-037),
seguindo exatamente docs/fotografia-produto.md (roteiro e formato C/E/–) e docs/fotografia-lab.md
§11.2/§11.3: ≥ 30 tentativas com o visor ligado de ≥ 20 medições distintas, ≥ 3 com o aparelho
desligado, condição de cada tentativa em uma palavra, sem escolher só as boas e sem reajustar o motor
depois. NÃO replaneje essa rodada: trate-a como "em andamento, resultado a chegar" e use-a no plano
(mapeie quais critérios FOT ela fecha, o que o resultado exigirá para cada veredito do §11.2 e que
parte continua aberta, por exemplo as fotos novas da v1 primária, Q-028). Planeje o RESTANTE:
PDF Web, PDF Android, voz Android, voz Web e o que mais restar.
```
