# Verificação — m12-17, divergências e efeitos

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md).

## Provas

| Critério | Resultado |
| --- | --- |
| Acessório com Pontuação 1 e Reforçada 2 | antes 3D3 + 1, agora 1D3 + 1 |
| Bandagem com Competente e Medicina −1 | antes 2D6 − 2, agora 2D6; a Pomada segue 3D8 − 1 |
| Guerreiro com Luta 3 só de pontos livres | o ponto do arquétipo vai para Sentidos, e a criação fica sem pendência |
| Iniciativa | só os dados escolhidos mudam, uma vez cada, até o limite |
| Efeitos | cada número, condição e duração é procurado na descrição do livro |
| Tabelas do livro | Corrida, Ajudar, Tipos de Alcance, Encontrar Sucata e defeitos do Explosivo |
| Todos os testes dos motores | 2.391 passam, com as 24 fichas e os 1.430 números |
| Lint, build do `shared`, tipos da API e do site | sem erro |

## Leituras feitas aqui

- O ponto bônus só sai da tabela do arquétipo quando nenhuma opção dela cabe. Com escolha, a pessoa usa a outra opção.
- O Abalado do Predador Invisível dura 1 turno: é a regra geral do que não diz quanto dura.
- O Exposto do Combater com Duas Armas conta 1 turno.
- O Socorro Imediato e as Mãos Velozes não se somam: o texto das Mãos Velozes diz isso.
- O risco da Instável é 10% com qualquer empilhamento, já decidido pelo autor.

## Fica com a mesa, porque não tem número

Quebra-Guarda e Fintar ao tirar reações, Sexto Sentido, Presença, Mente Blindada, Mão Pesada fora da ficha, Estancar,
Técnico de Emergência, Munição Eficiente, Enciclopédia Viva fora de criatura, Rejeição Biológica e ataque surpresa.

## Em aberto

- Experimento Híbrido e Analista: se o ponto deslocado pode ir para Luta ou Pontaria. Hoje, não vai.
- Supressora com 3 empilhamentos: se o efeito do crítico continua. Os dois números existem, separados.
- Condição de dano do Acessório sem dado no Corpo: o livro só fala do dado a mais. O dado por acúmulo continua D3.

## Limites

- `rerolarPioresIniciativa` continua só para as telas de hoje, que não mudaram. Ela sai quando elas voltarem.
- As telas ainda têm a cópia delas de alguns destes números.
