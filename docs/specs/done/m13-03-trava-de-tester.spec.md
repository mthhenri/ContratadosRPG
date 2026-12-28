# m13-03-trava-de-tester.spec.md

> Task 3 do milestone [`m13-site-v5-e-ficha.spec.md`](../backlog/m13-site-v5-e-ficha.spec.md), passo 34 do plano.

## Objetivo

Até o lançamento, só testers e admins alcançam algo da 5.0.0, pelo site ou direto pela API. E uma ficha 5.0.0
aparece no acervo, na campanha e no combate sem derrubar a lista inteira, como acontecia até a m12-07.

## Entregáveis

1. **Trava pelo pedido.** Em rota com login, o pedido que se diz da 5.0.0 (`X-Motor-Regras: V5`) só passa se a
   pessoa for tester ou admin **no banco**. Vale para tudo o que o site novo pede. Login, registro e leituras
   públicas ficam de fora.
2. **Trava pelo registro.** Ficha ou campanha 5.0.0 pede tester ou admin em qualquer leitura ou gravação, sem
   importar o cabeçalho, inclusive para o próprio dono e nas salas do tempo real. Quem são os liberados está
   num lugar só (`core/motor`), que o lançamento esvazia.
3. **Convite.** Entrar por convite numa campanha de outra versão é recusado, com o aviso de abrir o site dela.
4. **Cada site lista a sua versão.** O acervo de fichas e a lista de campanhas trazem só o que é da versão do
   site que pediu. Pedido sem cabeçalho é 4.1.4, como na m12-07.
5. **Listas aceitam ficha 5.0.0.** O resumo dela sai do motor V5: nível, Vida, Energia, Defesa, Esquivar,
   Bloquear, Machucado, Morrendo, Inconsciente e Sobrecarregado. O banco não lê os campos dela com os nomes e
   tipos da 4.1.4, e uma ficha de um tipo que a 5.0.0 ainda não calcula (criatura, NPC) aparece sem números.
6. **Combate aceita ficha 5.0.0.** O combatente mostra os mesmos números, a Destreza e os dados extras de
   Iniciativa. A ordem segue o livro da 5.0.0: Iniciativa, depois Destreza, depois jogador antes dos outros.
7. **Site novo.** Quem entra sem ser tester nem admin vai para a página de acesso negado, que diz o motivo e
   oferece sair da conta.

A criação de ficha e de campanha 5.0.0 **continua fechada para todos**: a de ficha abre com o formato dela
(m13-05 em diante), e a de campanha, na M15.

## Critérios de Aceite

1. Com a API e o banco reais, e fichas 5.0.0 postas direto no banco: um jogador comum dono de uma ficha 5.0.0
   é recusado ao abrir, alterar, excluir e entrar na sala dela, com e sem o cabeçalho.
2. O mesmo usuário promovido a tester passa. Rebaixado, é recusado no pedido seguinte e na entrada de sala.
3. O acervo e a lista de campanhas de quem tem as duas versões trazem só uma por vez, conforme o cabeçalho.
4. Uma campanha 5.0.0 com fichas 5.0.0 lista todas, e o encontro dela abre com os combatentes em ordem.
5. Uma ficha com campos de mesmo nome e outro formato não derruba a lista.
6. Para a 4.1.4, as respostas do acervo, da campanha e do encontro são idênticas às de antes da mudança.
7. No site novo, em 1920×1080 e 360×800: jogador comum barrado em `/fichas`, `/campanhas` e `/perfil`, com
   como sair; tester e admin entram.
8. Testes, lint e build da API, de `shared/` e do site novo.

## Fora de Escopo

- O formato em que a ficha 5.0.0 é guardada (m13-05), e as telas dela.
- Conduzir um combate 5.0.0: rodada, condições, resistências e turnos extras de criatura (M15 e M17). Cenas e
  médias do esquadrão numa campanha 5.0.0 (M15).
- Derrubar na hora a conexão de quem já estava numa sala quando deixou de ser tester. A entrada seguinte é
  recusada, e o que a sala transmite nela é só de outros testers.
- A passagem entre os sites (m13-04).

## Dependências

- [`m12-07`](m12-07-api-com-dois-motores.spec.md) e [`m13-01`](m13-01-site-novo.spec.md).

## Riscos e Mitigação

| Risco | Como evitar |
| --- | --- |
| Uma leitura nova esquecer a trava | Ela mora nas duas checagens de permissão da ficha e na consulta de vínculo da campanha, por onde toda leitura já passa |
| A 4.1.4 mudar por causa da consulta nova | Comparar a resposta de antes e a de depois, com o banco de teste inteiro |
