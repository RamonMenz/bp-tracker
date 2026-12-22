# Roteiro de homologação do autor — 29/11/2026

Roteiro para ensaios **só com o celular**, em produção (homologação com salvaguardas, D-003 do
[ledger](./relatorio/decisoes-e-evidencias.md)). **Nada aqui foi executado ainda**: este documento
registra o plano, não resultados. Cada resultado devolvido deve entrar no ledger como
"demonstrado (relato do autor)", com os limites (um aparelho, um autor, condições controladas), e
nunca como "validado".

**Estado de partida (29/11/2026, a conferir):** o deploy de produção da Vercel mostra a entrada de
fotografia Web; a voz Web está habilitada por flag, mas a entrada **não aparece** no Chrome do
celular. A causa provável (o navegador não responde `available` ao reconhecimento local em pt-BR) é
**hipótese**; o produto ainda não mostra o motivo nem oferece instalar o pacote (ver
[v2-voz-web-instalar.md](./prompts/v2-voz-web-instalar.md)). As rules de produção foram publicadas
pelo autor; o App Check **não** está configurado (sem enforcement). O APK de teste é o build EAS
`055bd125-881c-4986-af91-20b641c8a3d2` (perfil `standalone-teste`, commit `525289b`).

**Regras dos ensaios:** use a **conta de teste** em tudo que grava; a conta principal só para leitura
(Teste 1). Não escreva valores de medição, e-mail, serial nem anexe prints com dados pessoais no que
devolver.

## Ordem

1. Testes 1 a 4 abaixo (o 5 fica para depois).
2. Desligar as flags e limpar (seção final) — **obrigatório**.
3. Devolver o resumo ao assistente, para a consolidação do ledger.

## Teste 1 — PDF Web no celular (conta principal, só leitura)

1. Abra o site de produção no Chrome do celular e entre.
2. Histórico, "Gerar relatório PDF", período **Tudo**, "Preparar relatório".
3. Confira o resumo (quantidade de registros) e toque em **Salvar PDF**; abra o arquivo.
4. **Anote:** funcionou? A prévia embutida apareceu ou só o texto de conferência? O PDF abriu sem
   erro? O nome do arquivo está no padrão? Quanto tempo levou?

## Teste 2 — Fotografia Web (conta de teste, com o aparelho de pressão ao lado)

1. Entre com a conta de teste. Em Registrar, abaixo do formulário, toque em **Registrar por
   fotografia** (rótulo "homologação, experimental") e autorize a câmera.
2. Escolha o modelo do aparelho, alinhe o visor ao guia e capture.
3. Na revisão, para cada campo (sistólica, diastólica, pulso) anote **C** (certo), **E** (errado) ou
   **–** (vazio). **Sem escrever os valores.**
4. Repita cerca de 10 vezes variando luz (janela, lâmpada, sombra), ângulo e distância; inclua uma
   tentativa com o visor **apagado** (deve ficar vazio).
5. Teste **Cancelar** e **Tirar outra fotografia**.
6. Faça **uma** confirmação ("Confirmar e salvar medição"); confira no Histórico que há **um**
   registro e depois apague-o.
7. Se der erro ao salvar, anote a **mensagem fixa**: pode indicar problema nas rules.

## Teste 3 — PDF Android (APK, conta de teste)

> **Nota de 22/12/2026 (E-088, E-089 e E-094).** Use uma observação sintética de até
> 280 caracteres. Confira se ela aparece completa no PDF. Na homologação, ela coube
> em um bloco, sem “(continua)”, e “Exportar CSV” foi observado abaixo do botão do PDF.
> Em `staging` (`7b539ec`), o CSV aparece acima do PDF.

Se necessário, instale o APK pela página do build (Install) por cima do atual.

1. Cadastre dados **sintéticos**: registros em 3 dias, um sem pulso, uma observação longa e uma
   com `<b>x</b> https://exemplo.invalido "aspas" — ação, coração`.
2. Histórico, "Gerar relatório PDF", "Últimos 30 dias", "Preparar relatório".
3. "Salvar ou compartilhar", salve em Arquivos e abra em um leitor externo.
4. **Anote** (ok / falhou / não feito): nome do arquivo; A4; rodapé "Página X de Y"; gráfico legível;
   tabela sem corte; observação longa com "(continua)"; acentos; `<b>x</b>` como texto literal;
   cancelar o compartilhamento sem erro.

Os itens 6 e 14 do roteiro de [pdf-android.md](./pdf-android.md) §9 exigem `adb` e PC e ficam
**fora** deste roteiro.

## Teste 4 — Voz Android (APK, conta de teste)

> **Nota de 22/12/2026 (E-090 e E-094).** No ensaio offline da voz, “Medição
> confirmada, aguardando sincronização” só apareceu após restaurar a rede.
> Enquanto offline, o APK mostrou “Confirmação em andamento. Aguarde.”.
> Em `staging` (`7b539ec`, PR #145), o aviso atual de escrita local pendente é
> “Pendente de sincronização”.

1. Registrar, **Verificar voz local**. **Anote:** apareceu "Registrar por voz" ou uma mensagem
   fixa? (suspeita **M2** da [revisão cruzada](./revisao-cruzada-voz.md))
2. "Registrar por voz", "Começar a falar", conceda o microfone. **Anote:** a tela continuou aberta
   ou voltou ao formulário? (suspeita **M1**)
3. Frases, **5 tentativas cada**, contando sucessos: "cento e vinte por oitenta, pulso setenta e
   dois"; "doze por oito"; "cento e vinte por oitenta".
4. Silêncio, a palavra "salvar", "doze por oitenta" e dois pares: **nada** deve ser salvo.
5. Cancelar na escuta e na revisão; apertar Home durante a escuta.
6. **Uma** confirmação; conferir **um** registro; apagar.

## Teste 5 — Voz Web (adiado)

Não é possível diagnosticar hoje só pelo celular. Depende de (a) a entrega do prompt V2-Web
(motivo visível e instalação explícita) ou (b) um computador com Chrome. Registrar como pendência.

## Desligar e limpar (obrigatório ao terminar)

1. Vercel, Settings, Environment Variables: **apague** `EXPO_PUBLIC_WEB_PHOTO_ENABLED`,
   `EXPO_PUBLIC_WEB_VOICE_ENABLED` e `ASSISTED_ENTRY_PRODUCTION_ACK`.
2. **Redeploy** de produção **sem cache**.
3. Abra o site e confirme que as entradas de fotografia e voz **sumiram**.
4. Apague os registros de teste.
5. Se algo der errado: Deployments, o deploy anterior, **Promote to Production**.

## O que devolver ao assistente

Um resumo curto por teste: "ok/falhou/não feito"; contagens C/E/– (fotografia) e sucessos por frase
(voz); mensagens fixas de erro; qualquer comportamento estranho; confirmação de que as flags foram
desligadas e o redeploy feito. Sem valores reais e sem prints com dados pessoais.

## Registro para o relatório final

- **Fato:** roteiro definido em 29/11/2026 para ensaios de homologação em produção só com o celular.
- **Limites:** um aparelho, um autor, conta de teste, condições controladas; ajuste ou contagem
  dentro da amostra não é validação.
- **Pendente:** execução e devolução dos resultados; Teste 5; limpeza das flags em produção.
