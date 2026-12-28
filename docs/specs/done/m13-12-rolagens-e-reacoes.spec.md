# m13-12-rolagens-e-reacoes.spec.md

> Task 12 do milestone [`m13-site-v5-e-ficha.spec.md`](../backlog/m13-site-v5-e-ficha.spec.md), passo 30 do plano.

## Objetivo

O agente joga o turno inteiro pela ficha: rola testes, ataca, reage, usa habilidades e itens, e o site desconta a
Energia, o limite de gasto, os usos e o tempo de cada efeito.

## Entregáveis

1. **Aba Rolagens**, entre Em jogo e Inventário: o turno, os ataques, os testes, as reações, os combos e as últimas
   rolagens.
2. **Turno:** começar e terminar. O começo renova o limite de gasto e os usos do turno, conta os efeitos e os itens
   tomados e diz qual dano de condição rolar. O fim conta as condições.
3. **Iniciativa:** rola os D6 da Destreza, deixa escolher quais rerolar, até os Sentidos, uma vez cada, e soma o fixo.
4. **Testes:** os dez atributos, o Medo e um teste livre, com DT opcional, dados e valor a mais, a Área da Origem e as
   habilidades que entram antes. Depois de rolar, o que ainda pode mudar o teste: Mimado, Segunda Chance, Controle de
   Variáveis, Cálculo Perfeito e o Amplificador que refaz.
5. **Ataques:** arma, soco, Explosivo, Míssil e item da mesa que ataca. Primeiro o que entra antes de rolar, depois o
   teste, depois o dano com o que entra no acerto e, por fim, o que mexe nos dados. O dano sai por tipo, com as
   condições, a DT e a resistência ignorada.
6. **Recebi um golpe:** escolhe a reação, mostra o número dela, reparte o dano por tipo, aplica metade, resistências e
   reduções, tira da Vida extra e da Vida e diz a lesão.
7. **Combos:** uma sequência de golpes com as habilidades de cada um, com nome, para usar de novo.
8. **Usar habilidade**, em qualquer lugar da ficha: desconta a Energia e o limite, conta os usos do turno e da cena, põe
   o efeito e o tempo dele. Um efeito dado por um aliado entra à mão, com os números de quem o usou.
9. **Usar item:** cura com teste, crítico e falha; energéticos; itens com efeito por um tempo e o que eles cobram no fim.
10. **Sobrecarregar, Reforço e Modificação Improvisada** no item, até o fim da cena, e a reativação.
11. **Rolar o que hoje é digitado:** Morrendo, penalidade de Energia negativa, dano e cura de um Dom, montar Explosivo com
    Sucata, Reparo em campo e a extração.
12. **Descanso:** curto, médio e longo, na base ou fora, com refeição e o que atrapalhou, somando Vida e Energia.
13. **Fim da cena:** também acabam Fúria, Vida extra, efeitos, usos da cena e o que a cena deu a um item.

## Critérios de Aceite

1. Toda rolagem segue o livro: maior ou pior dado, crítico de +2 no teste, crítico que maximiza o dano, valor fixo depois.
   As contas são do motor e têm teste com dados fixos.
2. A Energia sai junto com o limite do turno, numa gravação só. A habilidade de Personalidade gasta Energia e não conta no
   limite. Passar do limite ou repetir uma habilidade avisa e deixa fazer.
3. Efeito, item tomado e condição com tempo saem sozinhos no turno certo, com o que cobram no fim.
4. Um golpe recebido dá o mesmo número que `calcularDanoRecebido`, sai primeiro da Vida extra e, com Anestesia, espera o
   fim dela.
5. A ficha nunca mostra Nível nem DT de criatura: quem diz se passou é o Mestre.
6. Rolar não grava nada. Só o que muda a ficha vai para a API.
7. Um item, uma arma ou uma habilidade que sai da ficha some do combo, e a ficha diz o que faltou.
8. Quem só visualiza vê os números e não rola. Funciona por teclado e nos quatro tamanhos, sem rolagem para o lado.

## Fora de Escopo

- Mandar a rolagem para a campanha, o histórico guardado na API e aplicar o golpe na ficha de outra pessoa: M15.
- A ficha da criatura e o que ela rola: M17.
- As cenas de Investigação, Furtiva, Perseguição e Resistência: M15.

## Decisões de implementação

- **Análogo visual:** as partes Rolagens, Combos e a janela de rolagem da ficha 4.1.4 e, na 5.0.0, os cartões de Em jogo e a
  lista do Inventário.
- **Últimas rolagens** ficam na tela, sem gravar.
- **Contagem do tempo:** um benefício por N turnos conta no começo do turno do agente; uma condição sofrida conta no
  fim. "Até o fim do próximo turno" são dois fins de turno quando começa no turno do próprio agente, e um fora dele.
- **Condição sem duração** no item que a causa, como o Cansado da Adrenalina, segue a mesma conta.
- **Campos novos gravados:** no estado, `emTurno`, `acaoPadraoPerdida`, `furia`, `vidaExtra`, `dadosGuardados`, `usos`,
  `energeticosDia` e `cargaVitalNestaCena`; `turnos` e `ateFimDaCena` em efeitos, itens tomados e condições; `dano` na
  Anestesia; em cada item, `sobrecarregada`, `desativada`, `reforcado` e `improvisada`; nas escolhas, `combos`.
- **Efeito que não diz quanto dura** vale por 1 turno (autor, 28/12/2026).
- **Segunda Chance com 0 dados ou menos** descarta o pior dado, em vez de rolar mais um (autor, 28/12/2026).
- **Duas fontes de metade** no mesmo golpe valem as duas, cada uma para baixo: 20 vira 5 (autor, 28/12/2026).
- **Sobrecarregar** dobra o número que a modificação dá, e não os empilhamentos. A que não tem número, como a Furtiva, a
  troca de tipo e o Akimbo, não pode ser escolhida (autor, 28/12/2026).
- **Contas puras no motor:** rolar, contar o turno, usar habilidade, aplicar golpe, encerrar a cena e descansar.

## Dependências

- [`m13-09`](../done/m13-09-habilidades-e-identidade.spec.md), [`m13-10`](../done/m13-10-inventario-e-loja.spec.md) e
  [`m13-11`](../done/m13-11-fragmentos-e-amplificadores.spec.md).

## Riscos e Mitigação

| Risco | Como evitar |
| --- | --- |
| Janela de ataque longa demais no meio do combate | Um passo de cada vez, e só o que o agente tem e que serve naquele passo |
| Energia cobrada duas vezes | Cada passo cobra só as habilidades marcadas nele, e a marcada fica presa depois de rolar |
| Regra que o livro deixa aberta | A ficha avisa e não decide; a dúvida vai para o autor |
