# Fichas de prova da 5.0.0

Tarefa m12-02. São 24 agentes inventados, só para teste: as 3 classes e os 3 Experimentos, nos Níveis 0, 7, 14 e 20. Cada número traz a conta que o produz. O motor V5 passa quando calcula todos eles sozinho, a partir da mesma ficha.

As contas saíram do texto do livro (`docs/core/sistema-v5.0.0.md`) e das decisões do autor em 27/12, sem olhar o código do site. Se o motor discordar de uma ficha, ninguém troca o número esperado para o teste passar: a diferença volta para o autor.

O arquivo `fichas-de-prova.json` tem os mesmos dados para os testes. Em `esperado`, `resultado` é o texto e `valor` é o número, quando o resultado é um número só.

Todas as fichas foram conferidas contra as regras de montagem: pontos e tetos da criação, pontos por Nível, quantidade e origem das habilidades, vagas, empilhamentos, bloqueios e limite do equipamento inicial.

## Leituras usadas

O livro permite estas contas, e as fichas seguem todas elas:

- Blindada e Pesada somam 0,5 de peso por empilhamento no lugar dos 0,2. Camuflada, Disfarçada e Furtiva tiram 1 no lugar de somar 0,2.
- O Akimbo não soma peso próprio, porque o peso da arma já dobra. Ele custa o preço do item.
- Paiol e Compartimentos cortam pela metade o peso do item. As modificações somam o peso inteiro depois.
- A mochila em uso não pesa, nem as modificações dela, como na 4.1.4.
- Blindada, Revestida, Camuflada e o Tanque mexem só nas resistências que o item já tem na loja, como na 4.1.4. Não aumentam as que vieram de Hazmat, Antibombas, Isolante ou Revestimento Cognitivo.
- Uma modificação que começa com 2 empilhamentos é paga uma vez por eles, e o 3º empilhamento é outra compra.
- O dano de um fragmento mantém o próprio tipo e não entra na divisão da troca de tipo da arma.
- As lesões usam o primeiro número inteiro que alcança 1×, 1,5× ou 2× a Vida máxima.

## Fora destas fichas

Têm teste próprio nas tarefas m12-10 a m12-14: a DT do efeito da Supressora, a condição de cada Dom de Controle, o item de herança, as próteses, os testes de Morrendo, a venda, o novo agente e as recompensas de missão. A Peculiaridade e a Habilidade de Personalidade são escritas em cada mesa e não têm número esperado.

## Conferido contra o livro

- Combatente Nível 7, Vigor 4: 97 de Vida
- Combatente Nível 7, Destreza 6: 50 de Energia
- Par de Submetralhadoras: média 40
- Par de Medianas: 4D8 + 2D6 + 30, média 55
- Pistola do exemplo da armadura: média 23,5
- Bônus monetário de Prestígio 24: D$ 36.000
- Tabela de dados por atributo
- Preço e peso dos 62 itens usados
- Bases e progressões das 3 classes e dos 3 Experimentos

## Resumo

| Ficha | Agente | Vida | Energia | Limite | Defesa | O que ela prova |
| --- | --- | --- | --- | --- | --- | --- |
| CMB-00 | Guerreiro, Nível 0 | 56 | 14 | 2 | 10 | Intelecto 0 e equipamento inicial dentro de D$ 2.500 e 5 de peso. |
| CMB-07 | Artilheiro, Nível 7 | 87 | 36 | 9 | 17 | Par Akimbo com munição modificada, fragmento na arma, mochila com Camadas Extras. |
| CMB-14 | Vanguarda, Nível 14 | 166 | 42 | 16 | 25 | Tanque com armadura e escudo, resistência a dano pela Maestria e −1 dado em Destreza pela armadura. |
| CMB-20 | Guerreiro, Nível 20 | 188 | 71 | 22 | 32 | Duas armas modificadas até o teto, soco somado no ataque, troca de tipo completa e fragmento na forma natural. |
| ESP-00 | Assassino, Nível 0 | 36 | 26 | 2 | 10 | Quatro habilidades gerais no lugar das de classe, dano furtivo em D8 e Social 0. |
| ESP-07 | Engenheiro, Nível 7 | 53 | 41 | 9 | 17 | Destreza 0, granadas pela metade do peso, explosivo com metade do dano em outro tipo e colete mais leve. |
| ESP-14 | Analista, Nível 14 | 84 | 74 | 16 | 24 | Fragmento que soma na DT, lesões Leve e Grave e um Trauma com o gatilho presente. |
| ESP-20 | Assassino, Nível 20 | 128 | 101 | 22 | 36 | Dano furtivo no máximo, troca de tipo pela metade, metade do dano antes das reduções e Defesa somada de duas fontes. |
| SUP-00 | Paramédico, Nível 0 | 46 | 19 | 2 | 10 | Cura com habilidades somadas e dinheiro inicial máximo. |
| SUP-07 | Comandante, Nível 7 | 44 | 39 | 12 | 17 | Vigor −1 por uma lesão Mortal: a divisão negativa vai para baixo. Par de escudos com Blindada e limite de gasto maior. |
| SUP-14 | Diplomata, Nível 14 | 91 | 46 | 19 | 24 | Dois Dons iguais: vale só o maior. A Força Interior sobe o limite de gasto sem mexer no descanso. |
| SUP-20 | Paramédico, Nível 20 | 188 | 54 | 22 | 30 | Vida somada por fragmento, itens médicos pela metade do peso, arma exótica com Faz Parte e cura no teto. |
| BES-00 | Experimento Bestial, Nível 0 | 56 | 12 | 2 | 10 | Equipamento inicial no limite exato: D$ 2.500 e 5 de peso. |
| BES-07 | Experimento Bestial, Nível 7 | 110 | 43 | 9 | 17 | Sangramento de fábrica com a DT trocada para Força e fragmento Módulo VII na forma natural. |
| BES-14 | Experimento Bestial, Nível 14 | 184 | 37 | 16 | 24 | Fragmentos consumindo mais da metade da Energia: pode ativar a Anomalia Biológica. |
| BES-20 | Experimento Bestial, Nível 20 | 208 | 100 | 22 | 28 | Arma de duas mãos junto com escudo, e 0,1 de peso acima do limite: fica Sobrecarregado. |
| ART-00 | Experimento Artificial, Nível 0 | 33 | 24 | 2 | 10 | Arma à distância de dano Físico e habilidades contra a DT de Intelecto. |
| ART-07 | Experimento Artificial, Nível 7 | 57 | 47 | 9 | 18 | Anomalia: custo dobrado e números do Módulo acima. Fragmento inerte no Estojo e um fragmento recusado pelo piso de Energia. |
| ART-14 | Experimento Artificial, Nível 14 | 81 | 116 | 16 | 24 | Força 1 com inventário vindo da mochila, troca de tipo completa em arma de fogo e resistência ignorada por duas fontes. |
| ART-20 | Experimento Artificial, Nível 20 | 172 | 70 | 22 | 34 | Fragmentos dobrados pela Anomalia, com o Módulo I usando os números do Módulo Zero, e Anomalia Biológica disponível. |
| HIB-00 | Experimento Híbrido, Nível 0 | 49 | 19 | 2 | 10 | Escudo que soma com o colete e Transfusão no Nível 0. |
| HIB-07 | Experimento Híbrido, Nível 7 | 100 | 49 | 9 | 17 | Maestria no Nível 7, par de Leves com metade do dano em outro tipo e proteção só contra Químico. |
| HIB-14 | Experimento Híbrido, Nível 14 | 154 | 90 | 16 | 26 | Colete forjado: sai de graça e paga o dobro nas modificações. Exótica com condição de fábrica. |
| HIB-20 | Experimento Híbrido, Nível 20 | 178 | 124 | 22 | 30 | Resistência a dano de duas fontes, armadura e barreira juntas (−2 dados em Destreza) e golpe que para quase todo na proteção. |

## CMB-00: Combatente Guerreiro, Nível 0

Intelecto 0 e equipamento inicial dentro de D$ 2.500 e 5 de peso.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 2 | 0 | 3 | 1 | 2 | 2 | 1 | 1 | 2 | 2 |
| Ficha pronta | 2 | 0 | 3 | 1 | 2 | 2 | 1 | 1 | 2 | 2 |

- **Prestígio:** 0
- **Classe ou Arquétipo/Subclasse:** Golpe Esmagador, Emendar

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Mediana | 1 |  | 0 | D$ 1000 | 2 |
| Colete Tático | 1 |  | 0 | D$ 1000 | 1 |
| Escudo Leve | 1 |  | 0 | D$ 300 | 1 |
| Bandagem | 2 |  | 0 | D$ 50 | 0,2 |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 50 + 2 × 3 + 0 × (3 + 1) | 56 |
| Machucado | menos de 28 | com 27 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 56 | 56, 84 e 112 |
| Energia máxima | 10 + 2 × 2 + 0 × (2 + 0) | 14 |
| Piso da Energia máxima | 0 ÷ 2 + 1 | 1 |
| Limite de gasto | 2 + 0 | 2 |
| Faixa de Energia negativa | 2 + 0 | 2 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 2 ÷ 2 | 2D20, maior |
| Intelecto | atributo 0 | 2D20, pior |
| Força | 1 + 3 ÷ 2 | 2D20, maior |
| Medicina | 1 + 1 ÷ 2 | 1D20 |
| Luta | 1 + 2 ÷ 2 | 2D20, maior |
| Sentidos | 1 + 2 ÷ 2 | 2D20, maior |
| Pontaria | 1 + 1 ÷ 2 | 1D20 |
| Social | 1 + 1 ÷ 2 | 1D20 |
| Vigor | 1 + 2 ÷ 2 | 2D20, maior |
| Vontade | 1 + 2 ÷ 2 | 2D20, maior |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 0 | 10 |
| Esquivar | 10 + 2 | 12 |
| Bloquear | 10 + 2 | 12 |
| Resistir | 10 + 2 | 12 |
| Resistência a Físico | Colete Tático 3 + Escudo Leve 1 | 4 |
| Resistência a Balístico | Escudo Leve 1 | 1 |
| Golpe de 15 Físico | 15 − 4 | 11 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 0 × 1,5 | 10 |
| DT de Intelecto | 10 + 0 + 0 × 2 | 10 |
| DT de Força | 10 + 0 + 3 × 2 | 16 |
| DT de Destreza | 10 + 0 + 2 × 2 | 14 |
| DT de Social | 10 + 0 + 1 × 2 | 12 |
| Pontuação Corporal e soco | 3 + 2 = 5 | 1D4 Físico[Impacto] |
| Iniciativa | Destreza 2 | 2D6 |
| Iniciativa, dados que pode rerolar | Sentidos 2, com 2 dados | 2 |
| Deslocamento | Destreza 2: 9 m | 9 m |
| Área de Percepção | Sentidos 2 | alcance médio |
| Descanso: Energia curto, médio, longo | unidade 2 + 0 = 2; × 2, 4 e 8, até o máximo de 14 | 4, 8, 14 |
| Descanso: Vida médio, longo | unidade 2 × 3 + 0 = 6; × 1 e 3, até o máximo de 56 | 6, 18 |
| Limite de amplificadores | 2 ÷ 2 + 1 | 2 |
| Limite de Traumas | 2 + 1 | 3 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 3 × 5 | 15 |
| Peso usado | soma da tabela de itens | 4,4 |
| Custo dos itens | soma da tabela de itens | D$ 2400 |
| Patente | Prestígio 0 | Agente: 1 empilhamento, 2 vagas, salário D$ 1000, crédito Baixo |
| Dinheiro inicial, com 4D4 = 10 | 1000 + 10 × 250 | D$ 3500 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Mediana: teste | Luta: 2 dados; valor fixo 0 | 2D20, maior |
| Mediana: dano | 2D6 da base + 3 de Força | 2D6 + 3 Físico |
| Mediana: mínimo, média e crítico | crítico maximiza os dados | 5, 10 e 15 |
| Mediana: dano furtivo a mais | Igual em todos os Níveis | 1D6 Físico |
| Escudo Leve: golpe sem Combativo | Um degrau abaixo da base e sem Força | 1D3 Físico[Impacto] |

### Cura

| Número | Conta | Resultado |
| --- | --- | --- |
| Bandagem | 2D6 | 2D6; crítico 12 |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Força Bruta: soma ao dano corpo a corpo | 3 × 2 | 6 |
| Golpe Esmagador: ignora de resistência, com Mediana | 2 × 3 | 6 |

## CMB-07: Combatente Artilheiro, Nível 7

Par Akimbo com munição modificada, fragmento na arma, mochila com Camadas Extras.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 2 | 1 | 1 | 1 | 1 | 2 | 3 | 1 | 2 | 2 |
| Ficha pronta | 5 | 2 | 2 | 1 | 1 | 3 | 6 | 1 | 3 | 2 |

- **Prestígio:** 24
- **Classe ou Arquétipo/Subclasse:** Pistoleiro, Couro Grosso, Treinamento Avançado, Ricochete
- **Gerais:** Mira Relâmpago, Golpe Crítico, Combater com Duas Armas, Evasão
- **Outra classe ou outro arquétipo:** Interferência Calculada
- **Fragmentos:** Módulo V, Acoplado: Dano (Balístico)

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Pistola | 1 | Akimbo 1, Potência 2, Calibre 2, Mira Dot 2, Tática 1 | 8 | 500 × 2 + 6 × 750 = D$ 5500 | 1 × 2 + 7 × 0,2 = 3,4 |
| 9mm | 2 | Instável 2, Perfurante 2, Tóxica 2, Munição Extra 2 | 8 | 100 + 7 × 100 = D$ 800 | 0,5 + 8 × 0,2 = 2,1 |
| Colete de Kevlar | 1 | Blindada 2, Hazmat 2, Antibombas 1, Revestimento Cognitivo 1, Sintonizador Neural 1 | 7 | 1500 + 6 × 500 = D$ 4500 | 2 + 2 × 0,5 + 5 × 0,2 = 4 |
| Mochila Mediana | 1 | Camadas Extras 2, Compartimentos Extras 1 | 3 | 750 + 3 × 300 = D$ 1650 | vestida, não conta |
| Bandagem | 3 |  | 0 | D$ 50 | 0,2 |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 50 + 3 × 3 + 7 × (3 + 1) | 87 |
| Machucado | menos de 43,5 | com 43 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 87 | 87, 131 e 174 |
| Energia máxima sem fragmentos | 10 + 5 × 2 + 7 × (2 + 1) | 41 |
| Energia máxima | 41 − 5 (Módulo V) | 36 |
| Anomalia Biológica | fragmentos tiram 5; metade de 41 é 20,5 | não pode ativar |
| Piso da Energia máxima | 7 ÷ 2 + 1 | 4 |
| Limite de gasto | 2 + 7 | 9 |
| Faixa de Energia negativa | 2 + 7 | 9 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 5 ÷ 2 | 3D20, maior, +7 |
| Intelecto | 1 + 2 ÷ 2 | 2D20, maior, +7 |
| Força | 1 + 2 ÷ 2 | 2D20, maior, +7 |
| Medicina | 1 + 1 ÷ 2 | 1D20, +7 |
| Luta | 1 + 1 ÷ 2 | 1D20, +7 |
| Sentidos | 1 + 3 ÷ 2 | 2D20, maior, +7 |
| Pontaria | 1 + 6 ÷ 2 | 4D20, maior, +7 |
| Social | 1 + 1 ÷ 2 | 1D20, +7 |
| Vigor | 1 + 3 ÷ 2 | 2D20, maior, +7 |
| Vontade | 1 + 2 ÷ 2 | 2D20, maior, +7 |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 7 | 17 |
| Esquivar | 17 + 5 | 22 |
| Bloquear | 17 + 3 | 20 |
| Resistir | 17 + 2 + Sintonizador 1 | 20 |
| Resistência a Físico | Colete de Kevlar 3 + 3 + Camadas Extras 2 | 8 |
| Resistência a Balístico | Colete de Kevlar 3 + 3 + Camadas Extras 2 | 8 |
| Resistência a Explosão | Antibombas 2 | 2 |
| Resistência a Químico | Hazmat 4 | 4 |
| Resistência Mental | Revestimento Cognitivo 2 | 2 |
| Golpe de 40 Balístico | 40 − 8 | 32 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 7 × 1,5 | 20 |
| DT de Intelecto | 10 + 7 + 2 × 2 | 21 |
| DT de Força | 10 + 7 + 2 × 2 | 21 |
| DT de Destreza | 10 + 7 + 5 × 2 | 27 |
| DT de Social | 10 + 7 + 1 × 2 | 19 |
| Pontuação Corporal e soco | 2 + 3 = 5 | 1D4 Físico[Impacto] |
| Iniciativa | Destreza 5 + 1 da Tática | 6D6 |
| Iniciativa, dados que pode rerolar | Sentidos 3, com 6 dados | 3 |
| Deslocamento | Destreza 5: 10 m | 10 m |
| Área de Percepção | Sentidos 3 | alcance longo |
| Descanso: Energia curto, médio, longo | unidade 2 + 7 = 9; × 2, 4 e 8, até o máximo de 36 | 18, 36, 36 |
| Descanso: Vida médio, longo | unidade 3 × 3 + 7 = 16; × 1 e 3, até o máximo de 87 | 16, 48 |
| Limite de amplificadores | 2 ÷ 2 + 1 | 2 |
| Limite de Traumas | 2 + 1 | 3 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 2 × 5 + 6 da mochila + 2 dos Compartimentos Extras | 18 |
| Peso usado | soma da tabela de itens | 12,2 |
| Custo dos itens | soma da tabela de itens | D$ 13400 |
| Patente | Prestígio 24 | Força Tarefa: 2 empilhamentos, 8 vagas, salário D$ 3600, crédito Elevado |
| Bônus monetário se entrasse agora | 24 × 500 × 3 | D$ 36000 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Pistola (par): teste | Pontaria: 4 dados; valor fixo 7 + 4 da Mira Dot | 4D20, maior, +11 |
| Pistola (par): dano | 2D8 da base do par, 1 degrau acima + 2D6 do Calibre + 2 × 12 da Instável + 1D10 do fragmento | 2D8 + 2D6 + 24 Balístico + 1D10 Balístico |
| Pistola (par): mínimo, média e crítico | crítico maximiza os dados | 29, 45,5 e 62 |
| Pistola (par): dano furtivo a mais | Igual em todos os Níveis | 1D6 Balístico |
| Pistola (par): resistência ignorada | 2 × 6 da Perfurante | 12 |
| Pistola (par): Envenenado | DT de Intelecto 21 + 2 | DT 23, 1D6 por acúmulo |

### Cura

| Número | Conta | Resultado |
| --- | --- | --- |
| Bandagem | 2D6 | 2D6; crítico 12 |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Pistoleiro: soma ao dano à distância | 5 × 2 | 10 |
| Couro Grosso: reduz | 3 + 7 ÷ 2 | 6 |
| Evasão: reduz | 5 + 7 ÷ 2 | 8 |
| Interferência Calculada: soma à Defesa do aliado | 2 ÷ 2 | 1 |

### Fragmentos

| Número | Conta | Resultado |
| --- | --- | --- |
| Dano (Balístico), Módulo V | números do Módulo V | 1D10 |

## CMB-14: Combatente Vanguarda, Nível 14

Tanque com armadura e escudo, resistência a dano pela Maestria e −1 dado em Destreza pela armadura.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 1 | 1 | 2 | 1 | 2 | 2 | 1 | 1 | 3 | 2 |
| Ficha pronta | 2 | 2 | 6 | 2 | 4 | 4 | 1 | 2 | 6 | 6 |

- **Prestígio:** 50
- **Maestria:** Casca Grossa
- **Classe ou Arquétipo/Subclasse:** Jogo de Corpo, Não Vou Cair, Couro Grosso, Pele de Ferro, Muralha, Escudo Humano, Vem pra Cima!, Sacudir
- **Gerais:** Guarda, Resistir à Dor, Golpe de Oportunidade, Inabalável
- **Outra classe ou outro arquétipo:** Golpe Certeiro, Competente
- **Amplificadores:** Defesa, Resistente, Resiliência, Vida

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Acessório de Combate (UMA MÃO) | 1 | Reforçada 3, Balanceada 1 | 4 | 250 + 4 × 500 = D$ 2250 | 0,5 + 4 × 0,2 = 1,3 |
| Armadura Pesada | 1 | Blindada 3, Antibombas 2, Hazmat 2, Revestimento Cognitivo 2, Sintonizador Neural 1 | 10 | 3000 + 9 × 500 = D$ 7500 | 4 + 3 × 0,5 + 7 × 0,2 = 6,9 |
| Escudo Pesado | 1 | Revestida 3, Combativo 1, Espinhos 3, Reforçada 1, Ajustada 2 | 10 | 1250 + 9 × 500 = D$ 5750 | 3 + 10 × 0,2 = 5 |
| Âncora Mnemônica | 1 |  | 0 | D$ 500 | 0,2 |
| Rádio Comunicador | 1 |  | 0 | D$ 100 | 0,5 |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 50 + 6 × 3 + 14 × (3 + 1 do Tanque + 3) | 166 |
| Machucado | menos de 83 | com 82 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 166 | 166, 249 e 332 |
| Energia máxima | 10 + 2 × 2 + 14 × (2 + 0) | 42 |
| Piso da Energia máxima | 14 ÷ 2 + 1 | 8 |
| Limite de gasto | 2 + 14 | 16 |
| Faixa de Energia negativa | 2 + 14 | 16 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 2 ÷ 2 − 1 da Armadura Pesada | 1D20, +14 |
| Intelecto | 1 + 2 ÷ 2 | 2D20, maior, +14 |
| Força | 1 + 6 ÷ 2 | 4D20, maior, +14 |
| Medicina | 1 + 2 ÷ 2 | 2D20, maior, +14 |
| Luta | 1 + 4 ÷ 2 | 3D20, maior, +14 |
| Sentidos | 1 + 4 ÷ 2 | 3D20, maior, +14 |
| Pontaria | 1 + 1 ÷ 2 | 1D20, +14 |
| Social | 1 + 2 ÷ 2 | 2D20, maior, +14 |
| Vigor | 1 + 6 ÷ 2 | 4D20, maior, +14 |
| Vontade | 1 + 6 ÷ 2 | 4D20, maior, +14 |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 14 + Ajustada 1 do escudo | 25 |
| Esquivar | 25 + 2 − 2 da Armadura Pesada | 25 |
| Bloquear | 25 + 6 | 31 |
| Resistir | 25 + 6 + Sintonizador 1 + Âncora Mnemônica 2 | 34 |
| Resistência a dano | Casca Grossa 6 | 6 |
| Resistência a Físico | Armadura Pesada 6 + 6 + 1 + Escudo Pesado 3 + 3 + 1 | 20 |
| Resistência a Balístico | Armadura Pesada 6 + 6 + 1 + Escudo Pesado 3 + 3 + 1 | 20 |
| Resistência a Explosão | Antibombas 4 | 4 |
| Resistência a Químico | Hazmat 4 | 4 |
| Resistência Mental | Revestimento Cognitivo 4 | 4 |
| Golpe de 60 Balístico | 60 − 20 − 6 da resistência a dano | 34 |
| O mesmo golpe com Resistente e Couro Grosso | 60 ÷ 2 = 30; − 26 de resistências − 13 | 0 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 14 × 1,5 | 31 |
| DT de Intelecto | 10 + 14 + 2 × 2 | 28 |
| DT de Força | 10 + 14 + 6 × 2 | 36 |
| DT de Destreza | 10 + 14 + 2 × 2 | 28 |
| DT de Social | 10 + 14 + 2 × 2 | 28 |
| Pontuação Corporal e soco | 6 + 6 = 12 | 1D12 Físico[Impacto] |
| Iniciativa | Destreza 2 | 2D6 |
| Iniciativa, dados que pode rerolar | Sentidos 4, com 2 dados | 2 |
| Deslocamento | Destreza 2: 9 m | 9 m |
| Área de Percepção | Sentidos 4 | alcance longo |
| Descanso: Energia curto, médio, longo | unidade 2 + 14 = 16; × 2, 4 e 8, até o máximo de 42 | 32, 42, 42 |
| Descanso: Vida médio, longo | unidade 6 × 3 + 14 = 32; × 1 e 3, até o máximo de 166 | 32, 96 |
| Limite de amplificadores | 6 ÷ 2 + 1 | 4 |
| Limite de Traumas | 6 + 1 | 7 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 6 × 5 | 30 |
| Peso usado | soma da tabela de itens | 13,9 |
| Custo dos itens | soma da tabela de itens | D$ 16100 |
| Patente | Prestígio 50 | Operações Especiais: 3 empilhamentos, 10 vagas, salário D$ 5000, crédito Exclusivo |
| Bônus monetário se entrasse agora | 50 × 500 × 4 | D$ 100000 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Acessório de Combate: teste | Luta: 3 dados + 1 da Balanceada; valor fixo 14 | 4D20, maior, +14 |
| Acessório de Combate: dano | 1D3 do acessório + 1D12 do Corpo + 3D12 da Reforçada | 4D12 + 1D3 Físico[Impacto] |
| Acessório de Combate: mínimo, média e crítico | crítico maximiza os dados | 5, 28 e 51 |
| Acessório de Combate: dano furtivo a mais | Igual em todos os Níveis | 1D6 Físico[Impacto] |
| Escudo Pesado: teste | Luta: 3 dados; valor fixo 14 | 3D20, maior, +14 |
| Escudo Pesado: dano | 2D6 da base + 1D6 da Reforçada + 6 de Força | 3D6 + 6 Físico[Impacto] |
| Escudo Pesado: mínimo, média e crítico | crítico maximiza os dados | 9, 16,5 e 24 |
| Espinhos | 1D4 por empilhamento | 3D4 Físico[Perfuração] |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Couro Grosso: reduz | 6 + 14 ÷ 2 | 13 |
| Vem pra Cima!: DT de Vontade | DT de personagem | 31 |
| Resistir à Dor: resistência a dano; Machucado | 6; 6 × 2, por 6 turnos | 6; 12 |
| Golpe Certeiro: rerola dados com resultado até | 6 ÷ 2, mínimo 1 | 3 |

## CMB-20: Combatente Guerreiro, Nível 20

Duas armas modificadas até o teto, soco somado no ataque, troca de tipo completa e fragmento na forma natural.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 2 | 1 | 3 | 1 | 2 | 1 | 1 | 1 | 2 | 2 |
| Ficha pronta | 4 | 3 | 6 | 2 | 6 | 6 | 1 | 4 | 6 | 6 |

- **Prestígio:** 70
- **Maestria:** Peso do Corpo
- **Classe ou Arquétipo/Subclasse:** Golpe Certeiro, Abrir Cabeças, Contra-ataque, Ruptura, Na Base do Ódio, Couro Grosso, Golpe Esmagador, Emendar, Sacudir
- **Gerais:** Ataque Duplo, Fintar, Ataque Calculado, Evasão, Golpe Crítico, Esforço Extra, Inabalável, Resistir à Dor
- **Outra classe ou outro arquétipo:** Não Vou Cair, Interferência Calculada, Pistoleiro, Socorro Imediato
- **Fragmentos:** Módulo III, Na carne, forma natural: Dano (Físico[Corte]) e Movimento

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Mediana | 1 | Akimbo 1, Pesada 3, Reforçada 3, Letal 3, Balanceada 1, Empunhadura Sofisticada 1 | 12 | 1000 × 2 + 10 × 750 = D$ 9500 | 2 × 2 + 3 × 0,5 + 8 × 0,2 = 7,1 |
| Grande | 1 | Pesada 3, Letal 3, Plasma 3, Lacerante 3 | 12 | 1250 + 10 × 500 = D$ 6250 | 3 + 3 × 0,5 + 9 × 0,2 = 6,3 |
| Colete de Kevlar | 1 | Revestida 3, Ajustada 3, Hazmat 3, Antibombas 3 | 12 | 1500 + 11 × 500 = D$ 7000 | 2 + 12 × 0,2 = 4,4 |
| Mochila Cargueira | 1 | Camadas Extras 3 | 3 | 2000 + 3 × 300 = D$ 2900 | vestida, não conta |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 50 + 6 × 3 + 20 × (3 + 3) | 188 |
| Machucado | menos de 94 | com 93 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 188 | 188, 282 e 376 |
| Energia máxima sem fragmentos | 10 + 4 × 2 + 20 × (2 + 1) | 78 |
| Energia máxima | 78 − 7 (Módulo III, forma natural) | 71 |
| Anomalia Biológica | fragmentos tiram 7; metade de 78 é 39 | não pode ativar |
| Piso da Energia máxima | 20 ÷ 2 + 1 | 11 |
| Limite de gasto | 2 + 20 | 22 |
| Faixa de Energia negativa | 2 + 20 | 22 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 4 ÷ 2 | 3D20, maior, +20 |
| Intelecto | 1 + 3 ÷ 2 | 2D20, maior, +20 |
| Força | 1 + 6 ÷ 2 | 4D20, maior, +20 |
| Medicina | 1 + 2 ÷ 2 | 2D20, maior, +20 |
| Luta | 1 + 6 ÷ 2 | 4D20, maior, +20 |
| Sentidos | 1 + 6 ÷ 2 | 4D20, maior, +20 |
| Pontaria | 1 + 1 ÷ 2 | 1D20, +20 |
| Social | 1 + 4 ÷ 2 | 3D20, maior, +20 |
| Vigor | 1 + 6 ÷ 2 | 4D20, maior, +20 |
| Vontade | 1 + 6 ÷ 2 | 4D20, maior, +20 |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 20 + Ajustada 2 | 32 |
| Esquivar | 32 + 4 | 36 |
| Bloquear | 32 + 6 | 38 |
| Resistir | 32 + 6 | 38 |
| Resistência a Físico | Colete de Kevlar 3 + 3 + Camadas Extras 3 | 9 |
| Resistência a Balístico | Colete de Kevlar 3 + 3 + Camadas Extras 3 | 9 |
| Resistência a Explosão | Antibombas 6 | 6 |
| Resistência a Químico | Hazmat 6 | 6 |
| Golpe de 90 Explosão | 90 − 6 | 84 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 20 × 1,5 | 40 |
| DT de Intelecto | 10 + 20 + 3 × 2 | 36 |
| DT de Força | 10 + 20 + 6 × 2 | 42 |
| DT de Destreza | 10 + 20 + 4 × 2 | 38 |
| DT de Social | 10 + 20 + 4 × 2 | 38 |
| Pontuação Corporal e soco | 6 + 6 = 12 | 1D12 Físico[Impacto] |
| Iniciativa | Destreza 4 | 4D6 |
| Iniciativa, dados que pode rerolar | Sentidos 6, com 4 dados | 4 |
| Deslocamento | Destreza 4: 9 m + 5 do fragmento | 14 m |
| Área de Percepção | Sentidos 6 | alcance longínquo |
| Descanso: Energia curto, médio, longo | unidade 2 + 20 = 22; × 2, 4 e 8, até o máximo de 71 | 44, 71, 71 |
| Descanso: Vida médio, longo | unidade 6 × 3 + 20 = 38; × 1 e 3, até o máximo de 188 | 38, 114 |
| Limite de amplificadores | 6 ÷ 2 + 1 | 4 |
| Limite de Traumas | 6 + 1 | 7 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 6 × 5 + 12 da mochila | 42 |
| Peso usado | soma da tabela de itens | 17,8 |
| Custo dos itens | soma da tabela de itens | D$ 25650 |
| Patente | Prestígio 70 | Líder Operacional: 3 empilhamentos, 12 vagas, salário D$ 6000, crédito Irrestrito |
| Bônus monetário se entrasse agora | 70 × 500 × 4,5 | D$ 157500 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Mediana (par): teste | Luta: 4 dados + 1 da Balanceada; valor fixo 20 + 2 da Empunhadura Sofisticada | 5D20, maior, +22 |
| Mediana (par): dano | 4D10 da base do par, 2 degraus acima + 3D6 da Reforçada + 3 × 12 da Letal + 6 de Força + 1D12 do Corpo (Peso do Corpo) + 1D20 do fragmento | 1D12 + 4D10 + 3D6 + 42 Físico + 1D20 Físico[Corte] |
| Mediana (par): mínimo, média e crítico | crítico maximiza os dados | 51, 91,5 e 132 |
| Mediana (par): dano furtivo a mais | Igual em todos os Níveis | 1D6 Físico |
| Grande: teste | Luta: 4 dados; valor fixo 20 | 4D20, maior, +20 |
| Grande: dano | 2D12 da base, 2 degraus acima + 3 × 8 da Letal + 6 de Força + 1D12 do Corpo (Peso do Corpo) + 1D20 do fragmento | 3D12 + 30 Químico[Fogo] + 1D20 Físico[Corte] |
| Grande: mínimo, média e crítico | crítico maximiza os dados | 34, 60 e 86 |
| Grande: resistência ignorada | 3 × 8 da Lacerante | 24 |
| Soco: dano | 1D12 do soco + 1D12 do Peso do Corpo + 1D20 do fragmento | 2D12 Físico[Impacto] + 1D20 Físico[Corte] |
| Soco: mínimo, média e crítico | crítico maximiza os dados | 3, 23,5 e 44 |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Força Bruta: soma ao dano corpo a corpo | 6 × 2 | 12 |
| Golpe Certeiro: rerola dados com resultado até | 6 ÷ 2, mínimo 1 | 3 |
| Ruptura: derruba a resistência em, e no crítico | 6 e 6 × 2 | 6 e 12 |
| Couro Grosso: reduz | 6 + 20 ÷ 2 | 16 |
| Golpe Esmagador: ignora de resistência, com Mediana (par) | 6 × 3 | 18 |
| Evasão: reduz | 4 + 20 ÷ 2 | 14 |
| Esforço Extra: bônus máximo e Vida gasta | 20 ÷ 2; 3 de Vida por ponto | +10, 30 de Vida |
| Resistir à Dor: resistência a dano; Machucado | 6; 6 × 2, por 6 turnos | 6; 12 |
| Interferência Calculada: soma à Defesa do aliado | 3 ÷ 2 | 1 |
| Pistoleiro: soma ao dano à distância | 4 × 2 | 8 |

### Fragmentos

| Número | Conta | Resultado |
| --- | --- | --- |
| Dano (Físico[Corte]), Módulo III | números do Módulo III | 1D20 |
| Movimento, Módulo III | números do Módulo III | +5 m |

## ESP-00: Especialista Assassino, Nível 0

Quatro habilidades gerais no lugar das de classe, dano furtivo em D8 e Social 0.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 3 | 2 | 1 | 1 | 1 | 2 | 2 | 0 | 2 | 2 |
| Ficha pronta | 3 | 2 | 1 | 1 | 1 | 2 | 2 | 0 | 2 | 2 |

- **Prestígio:** 0
- **Gerais:** Passos Furtivos, Golpe Crítico, Evasão, Reposicionar

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Pistola | 1 |  | 0 | D$ 500 | 1 |
| 9mm | 1 |  | 0 | D$ 100 | 0,5 |
| Leve | 1 |  | 0 | D$ 500 | 1 |
| Colete Leve | 1 |  | 0 | D$ 500 | 0,5 |
| Lockpick | 1 |  | 0 | D$ 50 | 0,5 |
| Lanterna | 1 |  | 0 | D$ 50 | 0,5 |
| Bandagem | 2 |  | 0 | D$ 50 | 0,2 |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 30 + 2 × 3 + 0 × (1 + 1) | 36 |
| Machucado | menos de 18 | com 17 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 36 | 36, 54 e 72 |
| Energia máxima | 20 + 3 × 2 + 0 × (3 + 1) | 26 |
| Piso da Energia máxima | 0 ÷ 2 + 1 | 1 |
| Limite de gasto | 2 + 0 | 2 |
| Faixa de Energia negativa | 2 + 0 | 2 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 3 ÷ 2 | 2D20, maior |
| Intelecto | 1 + 2 ÷ 2 | 2D20, maior |
| Força | 1 + 1 ÷ 2 | 1D20 |
| Medicina | 1 + 1 ÷ 2 | 1D20 |
| Luta | 1 + 1 ÷ 2 | 1D20 |
| Sentidos | 1 + 2 ÷ 2 | 2D20, maior |
| Pontaria | 1 + 2 ÷ 2 | 2D20, maior |
| Social | atributo 0 | 2D20, pior |
| Vigor | 1 + 2 ÷ 2 | 2D20, maior |
| Vontade | 1 + 2 ÷ 2 | 2D20, maior |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 0 | 10 |
| Esquivar | 10 + 3 | 13 |
| Bloquear | 10 + 2 | 12 |
| Resistir | 10 + 2 | 12 |
| Resistência a Físico | Colete Leve 2 | 2 |
| Golpe de 9 Balístico | 9 − 0 | 9 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 0 × 1,5 | 10 |
| DT de Intelecto | 10 + 0 + 2 × 2 | 14 |
| DT de Força | 10 + 0 + 1 × 2 | 12 |
| DT de Destreza | 10 + 0 + 3 × 2 | 16 |
| DT de Social | 10 + 0 + 0 × 2 | 10 |
| Pontuação Corporal e soco | 1 + 2 = 3 | 1D3 Físico[Impacto] |
| Iniciativa | Destreza 3 | 3D6 |
| Iniciativa, dados que pode rerolar | Sentidos 2, com 3 dados | 2 |
| Deslocamento | Destreza 3: 9 m | 9 m |
| Área de Percepção | Sentidos 2 | alcance médio |
| Descanso: Energia curto, médio, longo | unidade 2 + 0 = 2; × 2, 4 e 8, até o máximo de 26 | 4, 8, 16 |
| Descanso: Vida médio, longo | unidade 2 × 3 + 0 = 6; × 1 e 3, até o máximo de 36 | 6, 18 |
| Limite de amplificadores | 2 ÷ 2 + 1 | 2 |
| Limite de Traumas | 2 + 1 | 3 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 1 × 5 | 5 |
| Peso usado | soma da tabela de itens | 4,4 |
| Custo dos itens | soma da tabela de itens | D$ 1800 |
| Patente | Prestígio 0 | Agente: 1 empilhamento, 2 vagas, salário D$ 1000, crédito Baixo |
| Dinheiro inicial, com 4D4 = 4 | 1000 + 4 × 250 | D$ 2000 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Pistola: teste | Pontaria: 2 dados; valor fixo 0 | 2D20, maior |
| Pistola: dano | 1D6 da base | 1D6 Balístico |
| Pistola: mínimo, média e crítico | crítico maximiza os dados | 1, 3,5 e 6 |
| Pistola: dano furtivo a mais | Instinto Assassino, +1D8 a cada 5 Níveis | 1D8 Balístico |
| Leve: teste | Luta: 1 dado; valor fixo 0 | 1D20 |
| Leve: dano | 2D3 da base + 3 de Destreza | 2D3 + 3 Físico |
| Leve: mínimo, média e crítico | crítico maximiza os dados | 5, 7 e 9 |

### Cura

| Número | Conta | Resultado |
| --- | --- | --- |
| Bandagem | 2D6 | 2D6; crítico 12 |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Evasão: reduz | 3 + 0 ÷ 2 | 3 |
| Reposicionar: move até | 3 ÷ 2 | 1 m |

## ESP-07: Especialista Engenheiro, Nível 7

Destreza 0, granadas pela metade do peso, explosivo com metade do dano em outro tipo e colete mais leve.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 0 | 3 | 2 | 2 | 1 | 2 | 2 | 1 | 2 | 1 |
| Ficha pronta | 0 | 6 | 4 | 2 | 1 | 3 | 4 | 1 | 3 | 2 |

- **Prestígio:** 24
- **Classe ou Arquétipo/Subclasse:** Paiol, Reforço, Explosivo Caseiro, Sobrecarregar, Física Aplicada
- **Gerais:** Mãos Rápidas, Golpe Crítico
- **Outra classe ou outro arquétipo:** Sombra

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Fuzil de Assalto | 1 | Furtiva 2, Silenciada 1, Calibre 2, Mira Laser 1 | 6 | 1000 + 6 × 500 = D$ 4000 | 2 − 1 + 4 × 0,2 = 1,8 |
| 5.56mm | 2 | Pólvora Densa 2, Eletrificada 2 | 4 | 200 + 4 × 100 = D$ 600 | 1 + 4 × 0,2 = 1,8 |
| Granada de Fragmentação | 3 | Potente 2, Detonante 2, Estilhaços 2, Aerodinâmica 2 | 8 | 500 + 7 × 250 = D$ 2250 | metade de 1, para baixo, mínimo 0,5: 0,5 + 8 × 0,2 = 2,1 |
| Colete Leve | 1 | Camuflada 1, Antibombas 1 | 2 | 500 + 2 × 500 = D$ 1500 | 0,5 (o mínimo de 1 não aumenta) + 1 × 0,2 = 0,7 |
| Mochila Mediana (alvo: Kit de Reparo) | 1 | Compartimento Operacional 2 | 2 | 750 + 1 × 300 = D$ 1050 | vestida, não conta |
| Kit de Reparo | 1 |  | 0 | D$ 350 | metade de 1, para baixo, mínimo 0,5: 0,5 = 0,5 |
| Torreta | 1 |  | 0 | D$ 7500 | 5 |
| 12.7mm | 1 |  | 0 | D$ 450 | 1,5 |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 30 + 3 × 3 + 7 × (1 + 1) | 53 |
| Machucado | menos de 26,5 | com 26 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 53 | 53, 80 e 106 |
| Energia máxima | 20 + 0 × 2 + 7 × (3 + 0) | 41 |
| Piso da Energia máxima | 7 ÷ 2 + 1 | 4 |
| Limite de gasto | 2 + 7 | 9 |
| Faixa de Energia negativa | 2 + 7 | 9 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | atributo 0 | 2D20, pior, +7 |
| Intelecto | 1 + 6 ÷ 2 | 4D20, maior, +7 |
| Força | 1 + 4 ÷ 2 | 3D20, maior, +7 |
| Medicina | 1 + 2 ÷ 2 | 2D20, maior, +7 |
| Luta | 1 + 1 ÷ 2 | 1D20, +7 |
| Sentidos | 1 + 3 ÷ 2 | 2D20, maior, +7 |
| Pontaria | 1 + 4 ÷ 2 | 3D20, maior, +7 |
| Social | 1 + 1 ÷ 2 | 1D20, +7 |
| Vigor | 1 + 3 ÷ 2 | 2D20, maior, +7 |
| Vontade | 1 + 2 ÷ 2 | 2D20, maior, +7 |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 7 | 17 |
| Esquivar | 17 + 0 | 17 |
| Bloquear | 17 + 3 | 20 |
| Resistir | 17 + 2 | 19 |
| Resistência a Físico | Colete Leve 2 − 1 | 1 |
| Resistência a Explosão | Antibombas 2 | 2 |
| Golpe de 30 Explosão | 30 − 2 | 28 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 7 × 1,5 | 20 |
| DT de Intelecto | 10 + 7 + 6 × 2 | 29 |
| DT de Força | 10 + 7 + 4 × 2 | 25 |
| DT de Destreza | 10 + 7 + 0 × 2 | 17 |
| DT de Social | 10 + 7 + 1 × 2 | 19 |
| Pontuação Corporal e soco | 4 + 3 = 7 | 1D6 Físico[Impacto] |
| Iniciativa | Destreza 0: não rola dados de Destreza | sempre por último |
| Iniciativa, dados que pode rerolar | Sentidos 3, com 0 dados | 0 |
| Deslocamento | Destreza 0: 8 m | 8 m |
| Área de Percepção | Sentidos 3 | alcance longo |
| Descanso: Energia curto, médio, longo | unidade 2 + 7 = 9; × 2, 4 e 8, até o máximo de 41 | 18, 36, 41 |
| Descanso: Vida médio, longo | unidade 3 × 3 + 7 = 16; × 1 e 3, até o máximo de 53 | 16, 48 |
| Limite de amplificadores | 2 ÷ 2 + 1 | 2 |
| Limite de Traumas | 2 + 1 | 3 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 4 × 5 + 6 da mochila | 26 |
| Peso usado | soma da tabela de itens | 19,4 |
| Custo dos itens | soma da tabela de itens | D$ 22800 |
| Patente | Prestígio 24 | Força Tarefa: 2 empilhamentos, 8 vagas, salário D$ 3600, crédito Elevado |
| Bônus monetário se entrasse agora | 24 × 500 × 3 | D$ 36000 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Fuzil de Assalto: teste | Pontaria: 3 dados + 1 da Mira Laser; valor fixo 7 | 4D20, maior, +7 |
| Fuzil de Assalto: dano | 1D8 da base + 2D8 do Calibre + 2 × 4 da Pólvora Densa | 3D8 + 8 Balístico |
| Fuzil de Assalto: mínimo, média e crítico | crítico maximiza os dados | 11, 21,5 e 32 |
| Fuzil de Assalto: dano furtivo a mais | Igual em todos os Níveis | 1D6 Balístico |
| Fuzil de Assalto: Eletrificado | DT de Intelecto 29 + 2 | DT 31, 1 turno |
| Granada de Fragmentação: teste | Pontaria contra a Destreza do alvo + 2 da Aerodinâmica | 3D20, maior, +9 |
| Granada de Fragmentação: dano | 3D12 da base + 2D12 da Potente + 2 × 18 da Detonante | 5D12 + 36 Explosão |
| Granada de Fragmentação: mínimo, média e crítico | crítico maximiza os dados | 41, 68,5 e 96 |
| Granada de Fragmentação: crítico dividido pela Estilhaços | 96 ÷ 2 para baixo no tipo novo | 48 Físico[Perfuração] e 48 Explosão |
| Torreta: teste | Pontaria: 3 dados; valor fixo 7 | 3D20, maior, +7 |
| Torreta: dano | 1D12 da base | 1D12 Balístico |
| Torreta: mínimo, média e crítico | crítico maximiza os dados | 1, 6,5 e 12 |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Reforço: resistência a mais numa proteção | 6 ÷ 2 | 3 |

## ESP-14: Especialista Analista, Nível 14

Fragmento que soma na DT, lesões Leve e Grave e um Trauma com o gatilho presente.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 2 | 3 | 1 | 1 | 1 | 2 | 1 | 1 | 2 | 2 |
| Ficha pronta | 4 | 6 | 1 | 3 | 1 | 6 | 3 | 3 | 4 | 4 |

- **Prestígio:** 50
- **Maestria:** Ponto Fraco
- **Classe ou Arquétipo/Subclasse:** Classificação de Campo, Enciclopédia Viva, Interferência Calculada, Olho Clínico, Dedução, Segunda Chance, Física Aplicada
- **Gerais:** Mira Relâmpago, Primeiros Socorros, Sangue Frio, Lábia, Evasão, Golpe Crítico
- **Outra classe ou outro arquétipo:** Pressentimento, Marcar Alvo
- **Fragmentos:** Módulo III, Na carne: Domínio (DT de Intelecto) e Percepção (ver no escuro)
- **Lesões:** Leve em LUT, Grave em SEN
- **Trauma:** peso Devastadora, não tratado

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Rifle de Precisão | 1 | Potência 2, Calibre 3, Alcance 2, Mira Dot 2, Mira Laser 1 | 10 | 1250 + 8 × 500 = D$ 5250 | 2 + 10 × 0,2 = 4 |
| 7.62mm | 2 | Instável 3, Ponta Oca 3, Perfurante 3 | 9 | 300 + 9 × 100 = D$ 1200 | 1 + 9 × 0,2 = 2,8 |
| Colete Tático | 1 | Revestida 2, Revestimento Cognitivo 3 | 5 | 1000 + 5 × 500 = D$ 3500 | 1 + 5 × 0,2 = 2 |
| Mochila Pequena | 1 | Compartimentos Extras 3 | 3 | 300 + 3 × 300 = D$ 1200 | vestida, não conta |
| Binóculos | 1 |  | 0 | D$ 250 | 0,5 |
| Medidor de Campo | 1 |  | 0 | D$ 800 | 1 |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 30 + 4 × 3 + 14 × (1 + 2) | 84 |
| Machucado | menos de 42 | com 41 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 84 | 84, 126 e 168 |
| Energia máxima sem fragmentos | 20 + 4 × 2 + 14 × (3 + 1) | 84 |
| Energia máxima | 84 − 10 (Módulo III) | 74 |
| Anomalia Biológica | fragmentos tiram 10; metade de 84 é 42 | não pode ativar |
| Piso da Energia máxima | 14 ÷ 2 + 1 | 8 |
| Limite de gasto | 2 + 14 | 16 |
| Limite com o gatilho do Trauma | 16 − 2 (peso Devastadora) | 14 |
| Faixa de Energia negativa | 2 + 14 | 16 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 4 ÷ 2 | 3D20, maior, +14 |
| Intelecto | 1 + 6 ÷ 2 | 4D20, maior, +14 |
| Força | 1 + 1 ÷ 2 | 1D20, +14 |
| Medicina | 1 + 3 ÷ 2 | 2D20, maior, +14 |
| Luta | 1 + 1 ÷ 2 − 1 da lesão Leve | 2D20, pior, +14 |
| Sentidos | 1 + 6 ÷ 2 | 4D20, maior, +11 (lesão Grave −3) |
| Pontaria | 1 + 3 ÷ 2 | 2D20, maior, +14 |
| Social | 1 + 3 ÷ 2 | 2D20, maior, +14 |
| Vigor | 1 + 4 ÷ 2 | 3D20, maior, +14 |
| Vontade | 1 + 4 ÷ 2 | 3D20, maior, +14 |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 14 | 24 |
| Esquivar | 24 + 4 | 28 |
| Bloquear | 24 + 4 | 28 |
| Resistir | 24 + 4 | 28 |
| Resistência a Físico | Colete Tático 3 + 2 | 5 |
| Resistência Mental | Revestimento Cognitivo 6 | 6 |
| Golpe de 50 Mental | 50 − 6 | 44 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 14 × 1,5 | 31 |
| DT de Intelecto | 10 + 14 + 6 × 2 + 5 do Domínio | 41 |
| DT de Força | 10 + 14 + 1 × 2 | 26 |
| DT de Destreza | 10 + 14 + 4 × 2 | 32 |
| DT de Social | 10 + 14 + 3 × 2 | 30 |
| Pontuação Corporal e soco | 1 + 4 = 5 | 1D4 Físico[Impacto] |
| Iniciativa | Destreza 4 | 4D6 |
| Iniciativa, dados que pode rerolar | Sentidos 6, com 4 dados | 4 |
| Deslocamento | Destreza 4: 9 m | 9 m |
| Área de Percepção | Sentidos 6 | alcance longínquo |
| Descanso: Energia curto, médio, longo | unidade 2 + 14 = 16; × 2, 4 e 8, até o máximo de 74 | 32, 64, 74 |
| Descanso: Vida médio, longo | unidade 4 × 3 + 14 = 26; × 1 e 3, até o máximo de 84 | 26, 78 |
| Limite de amplificadores | 4 ÷ 2 + 1 | 3 |
| Limite de Traumas | 4 + 1 | 5 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 1 × 5 + 3 da mochila + 6 dos Compartimentos Extras | 14 |
| Peso usado | soma da tabela de itens | 13,1 |
| Custo dos itens | soma da tabela de itens | D$ 13400 |
| Patente | Prestígio 50 | Operações Especiais: 3 empilhamentos, 10 vagas, salário D$ 5000, crédito Exclusivo |
| Bônus monetário se entrasse agora | 50 × 500 × 4 | D$ 100000 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Rifle de Precisão: teste | Pontaria: 2 dados + 1 da Mira Laser; valor fixo 14 + 4 da Mira Dot | 3D20, maior, +18 |
| Rifle de Precisão: dano | 1D12 da base, 1 degrau acima + 3D10 do Calibre + 3 × 10 da Instável | 1D12 + 3D10 + 30 Balístico |
| Rifle de Precisão: mínimo, média e crítico | crítico maximiza os dados | 34, 53 e 72 |
| Rifle de Precisão: dano furtivo a mais | Igual em todos os Níveis | 1D6 Balístico |
| Rifle de Precisão: resistência ignorada | 3 × 5 da Perfurante | 15 |
| Rifle de Precisão: Sangramento | DT de Intelecto 41 + 5 | DT 46, 1D10 por acúmulo |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Interferência Calculada: soma à Defesa do aliado | 6 ÷ 2 | 3 |
| Sangue Frio: perde de Vida | 2 + 14 | 16 |
| Evasão: reduz | 4 + 14 ÷ 2 | 11 |
| Ponto Fraco: dano a mais no alvo | 6 ÷ 2 | 3 |

### Fragmentos

| Número | Conta | Resultado |
| --- | --- | --- |
| Domínio (DT de Intelecto), Módulo III | números do Módulo III | +5 na DT |
| Percepção (ver no escuro), Módulo III | números do Módulo III | 18 m |

## ESP-20: Especialista Assassino, Nível 20

Dano furtivo no máximo, troca de tipo pela metade, metade do dano antes das reduções e Defesa somada de duas fontes.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 3 | 1 | 1 | 1 | 1 | 2 | 2 | 1 | 2 | 2 |
| Ficha pronta | 6 | 3 | 2 | 2 | 3 | 6 | 6 | 4 | 6 | 6 |

- **Prestígio:** 70
- **Maestria:** Reflexo
- **Classe ou Arquétipo/Subclasse:** Gatuno, Predador Invisível, Sombra, Camuflagem Rápida, Pressentimento, Segunda Chance, Física Aplicada, Eclético, Investigador Nato, Engenhosidade
- **Gerais:** Evasão, Passos Furtivos, Golpe Crítico, Ataque Duplo, Queima-Roupa, Reposicionar
- **Outra classe ou outro arquétipo:** Paiol, Couro Grosso, Classificação de Campo, Estilo Livre
- **Fragmentos:** Módulo II, Na carne: Movimento e Percepção (ouvir através de paredes); Módulo I, Na carne: Proteção (Defesa) e Fenômeno
- **Amplificadores:** Reflexos, Letalidade, Vida, Precisão

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Mediana | 1 | Veloz 2, Furtiva 2, Reforçada 3, Letal 3, Balanceada 1, Tática 1 | 12 | 1000 + 12 × 500 = D$ 7000 | 2 − 1 + 10 × 0,2 = 3 |
| Submetralhadora | 1 | Akimbo 1, Potência 3, Calibre 3, Explosiva 2, Mira Dot 3 | 12 | 600 × 2 + 9 × 750 = D$ 7950 | 1 × 2 + 11 × 0,2 = 4,2 |
| 10mm | 2 | Pólvora Densa 3, Supressora 3 | 6 | 180 + 5 × 100 = D$ 680 | 0,7 + 6 × 0,2 = 1,9 |
| Colete de Kevlar | 1 | Ajustada 3, Camuflada 2, Revestimento Cognitivo 3 | 8 | 1500 + 7 × 500 = D$ 5000 | 2 − 2, mínimo 1 + 6 × 0,2 = 2,2 |
| Mochila Mediana | 1 |  | 0 | D$ 750 | vestida, não conta |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 30 + 6 × 3 + 20 × (1 + 3) | 128 |
| Machucado | menos de 64 | com 63 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 128 | 128, 192 e 256 |
| Energia máxima sem fragmentos | 20 + 6 × 2 + 20 × (3 + 2) | 132 |
| Energia máxima | 132 − 13 (Módulo II) − 18 (Módulo I) | 101 |
| Anomalia Biológica | fragmentos tiram 31; metade de 132 é 66 | não pode ativar |
| Piso da Energia máxima | 20 ÷ 2 + 1 | 11 |
| Limite de gasto | 2 + 20 | 22 |
| Faixa de Energia negativa | 2 + 20 | 22 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 6 ÷ 2 | 4D20, maior, +20 |
| Intelecto | 1 + 3 ÷ 2 | 2D20, maior, +20 |
| Força | 1 + 2 ÷ 2 | 2D20, maior, +20 |
| Medicina | 1 + 2 ÷ 2 | 2D20, maior, +20 |
| Luta | 1 + 3 ÷ 2 | 2D20, maior, +20 |
| Sentidos | 1 + 6 ÷ 2 | 4D20, maior, +20 |
| Pontaria | 1 + 6 ÷ 2 | 4D20, maior, +20 |
| Social | 1 + 4 ÷ 2 | 3D20, maior, +20 |
| Vigor | 1 + 6 ÷ 2 | 4D20, maior, +20 |
| Vontade | 1 + 6 ÷ 2 | 4D20, maior, +20 |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 20 + Ajustada 2 + fragmento 4 | 36 |
| Esquivar | 36 + 6 | 42 |
| Bloquear | 36 + 6 | 42 |
| Resistir | 36 + 6 | 42 |
| Resistência a Físico | Colete de Kevlar 3 − 2 | 1 |
| Resistência a Balístico | Colete de Kevlar 3 − 2 | 1 |
| Resistência Mental | Revestimento Cognitivo 6 | 6 |
| Golpe de 100 Balístico | 100 − 1 | 99 |
| O mesmo golpe com Reflexo e Couro Grosso e Evasão | 100 ÷ 2 = 50; − 1 de resistências − 16 − 16 | 17 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 20 × 1,5 | 40 |
| DT de Intelecto | 10 + 20 + 3 × 2 | 36 |
| DT de Força | 10 + 20 + 2 × 2 | 34 |
| DT de Destreza | 10 + 20 + 6 × 2 | 42 |
| DT de Social | 10 + 20 + 4 × 2 | 38 |
| Pontuação Corporal e soco | 2 + 6 = 8 | 1D8 Físico[Impacto] |
| Iniciativa | Destreza 6 + 1 da Tática | 7D6 |
| Iniciativa, dados que pode rerolar | Sentidos 6, com 7 dados | 6 |
| Deslocamento | Destreza 6: 10 m + 6 do fragmento | 16 m |
| Área de Percepção | Sentidos 6 | alcance longínquo |
| Descanso: Energia curto, médio, longo | unidade 2 + 20 = 22; × 2, 4 e 8, até o máximo de 101 | 44, 88, 101 |
| Descanso: Vida médio, longo | unidade 6 × 3 + 20 = 38; × 1 e 3, até o máximo de 128 | 38, 114 |
| Limite de amplificadores | 6 ÷ 2 + 1 | 4 |
| Limite de Traumas | 6 + 1 | 7 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 2 × 5 + 6 da mochila | 16 |
| Peso usado | soma da tabela de itens | 13,2 |
| Custo dos itens | soma da tabela de itens | D$ 22060 |
| Patente | Prestígio 70 | Líder Operacional: 3 empilhamentos, 12 vagas, salário D$ 6000, crédito Irrestrito |
| Bônus monetário se entrasse agora | 70 × 500 × 4,5 | D$ 157500 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Mediana: teste | Destreza: 4 dados + 1 da Balanceada; valor fixo 20 | 5D20, maior, +20 |
| Mediana: dano | 2D6 da base + 3D6 da Reforçada + 3 × 6 da Letal + 6 de Destreza | 5D6 + 24 Físico |
| Mediana: mínimo, média e crítico | crítico maximiza os dados | 29, 41,5 e 54 |
| Mediana: dano furtivo a mais | Instinto Assassino, +1D8 a cada 5 Níveis | 5D8 Físico |
| Submetralhadora (par): teste | Pontaria: 4 dados; valor fixo 20 + 6 da Mira Dot | 4D20, maior, +26 |
| Submetralhadora (par): dano | 2D10 da base do par, 2 degraus acima + 3D6 do Calibre + 3 × 6 da Pólvora Densa | 2D10 + 3D6 + 18 Balístico |
| Submetralhadora (par): mínimo, média e crítico | crítico maximiza os dados | 23, 39,5 e 56 |
| Submetralhadora (par): crítico dividido pela Explosiva | 56 ÷ 2 para baixo no tipo novo | 28 Explosão e 28 Balístico |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Evasão: reduz | 6 + 20 ÷ 2 | 16 |
| Reposicionar: move até | 6 ÷ 2 | 3 m |
| Couro Grosso: reduz | 6 + 20 ÷ 2 | 16 |

### Fragmentos

| Número | Conta | Resultado |
| --- | --- | --- |
| Movimento, Módulo II | números do Módulo II | +6 m |
| Percepção (ouvir através de paredes), Módulo II | números do Módulo II | 24 m |
| Proteção (Defesa), Módulo I | números do Módulo I | +4 de Defesa |
| Fenômeno, Módulo I | números do Módulo I | 30 m, até o fim da cena |

## SUP-00: Suporte Paramédico, Nível 0

Cura com habilidades somadas e dinheiro inicial máximo.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 2 | 1 | 1 | 3 | 1 | 1 | 1 | 2 | 2 | 2 |
| Ficha pronta | 2 | 1 | 1 | 3 | 1 | 1 | 1 | 2 | 2 | 2 |

- **Prestígio:** 0
- **Classe ou Arquétipo/Subclasse:** Competente
- **Gerais:** Primeiros Socorros, Mãos Rápidas

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Pistola | 1 |  | 0 | D$ 500 | 1 |
| 9mm | 1 |  | 0 | D$ 100 | 0,5 |
| Colete Leve | 1 |  | 0 | D$ 500 | 0,5 |
| Pomada Médica | 1 |  | 0 | D$ 500 | 1 |
| Gel Cicatrizante | 2 |  | 0 | D$ 250 | 0,5 |
| Spray Medicinal | 1 |  | 0 | D$ 150 | 0,3 |
| Bandagem | 1 |  | 0 | D$ 50 | 0,2 |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 40 + 2 × 3 + 0 × (2 + 1) | 46 |
| Machucado | menos de 23 | com 22 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 46 | 46, 69 e 92 |
| Energia máxima | 15 + 2 × 2 + 0 × (2 + 0) | 19 |
| Piso da Energia máxima | 0 ÷ 2 + 1 | 1 |
| Limite de gasto | 2 + 0 | 2 |
| Faixa de Energia negativa | 2 + 0 | 2 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 2 ÷ 2 | 2D20, maior |
| Intelecto | 1 + 1 ÷ 2 | 1D20 |
| Força | 1 + 1 ÷ 2 | 1D20 |
| Medicina | 1 + 3 ÷ 2 | 2D20, maior |
| Luta | 1 + 1 ÷ 2 | 1D20 |
| Sentidos | 1 + 1 ÷ 2 | 1D20 |
| Pontaria | 1 + 1 ÷ 2 | 1D20 |
| Social | 1 + 2 ÷ 2 | 2D20, maior |
| Vigor | 1 + 2 ÷ 2 | 2D20, maior |
| Vontade | 1 + 2 ÷ 2 | 2D20, maior |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 0 | 10 |
| Esquivar | 10 + 2 | 12 |
| Bloquear | 10 + 2 | 12 |
| Resistir | 10 + 2 | 12 |
| Resistência a Físico | Colete Leve 2 | 2 |
| Golpe de 12 Físico | 12 − 2 | 10 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 0 × 1,5 | 10 |
| DT de Intelecto | 10 + 0 + 1 × 2 | 12 |
| DT de Força | 10 + 0 + 1 × 2 | 12 |
| DT de Destreza | 10 + 0 + 2 × 2 | 14 |
| DT de Social | 10 + 0 + 2 × 2 | 14 |
| Pontuação Corporal e soco | 1 + 2 = 3 | 1D3 Físico[Impacto] |
| Iniciativa | Destreza 2 | 2D6 |
| Iniciativa, dados que pode rerolar | Sentidos 1, com 2 dados | 1 |
| Deslocamento | Destreza 2: 9 m | 9 m |
| Área de Percepção | Sentidos 1 | alcance médio |
| Descanso: Energia curto, médio, longo | unidade 2 + 0 = 2; × 2, 4 e 8, até o máximo de 19 | 4, 8, 16 |
| Descanso: Vida médio, longo | unidade 2 × 3 + 0 = 6; × 1 e 3, até o máximo de 46 | 6, 18 |
| Limite de amplificadores | 2 ÷ 2 + 1 | 2 |
| Limite de Traumas | 2 + 1 | 3 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 1 × 5 | 5 |
| Peso usado | soma da tabela de itens | 4,5 |
| Custo dos itens | soma da tabela de itens | D$ 2300 |
| Patente | Prestígio 0 | Agente: 1 empilhamento, 2 vagas, salário D$ 1000, crédito Baixo |
| Dinheiro inicial, com 4D4 = 16 | 1000 + 16 × 250 | D$ 5000 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Pistola: teste | Pontaria: 1 dado; valor fixo 0 | 1D20 |
| Pistola: dano | 1D6 da base | 1D6 Balístico |
| Pistola: mínimo, média e crítico | crítico maximiza os dados | 1, 3,5 e 6 |
| Pistola: dano furtivo a mais | Igual em todos os Níveis | 1D6 Balístico |

### Cura

| Número | Conta | Resultado |
| --- | --- | --- |
| Pomada Médica | 3D8 + 3 | 3D8 + 3; crítico 27 |
| Pomada Médica com Curandeiro e Competente e Primeiros Socorros | 3D10 + 3 + 6 do Competente + 3 dos Primeiros Socorros | 3D10 + 12; crítico 42 |
| Gel Cicatrizante | 3D6 | 3D6; crítico 18 |
| Gel Cicatrizante com Curandeiro e Competente e Primeiros Socorros | 3D8 + 6 do Competente + 3 dos Primeiros Socorros | 3D8 + 9; crítico 33 |
| Spray Medicinal | 1D12 | 1D12; crítico 12 |
| Spray Medicinal com Curandeiro e Competente e Primeiros Socorros | 1D12 + 3 do Curandeiro + 6 do Competente + 3 dos Primeiros Socorros | 1D12 + 12; crítico 24 |
| Bandagem | 2D6 | 2D6; crítico 12 |
| Bandagem com Curandeiro e Competente e Primeiros Socorros | 2D8 + 6 do Competente + 3 dos Primeiros Socorros | 2D8 + 9; crítico 25 |

## SUP-07: Suporte Comandante, Nível 7

Vigor −1 por uma lesão Mortal: a divisão negativa vai para baixo. Par de escudos com Blindada e limite de gasto maior.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 2 | 3 | 2 | 1 | 1 | 1 | 1 | 2 | 1 | 2 |
| Ficha pronta | 4 | 6 | 2 | 2 | 1 | 2 | 2 | 3 | 1 | 3 |
| Com as lesões | 4 | 6 | 2 | 2 | 1 | 2 | 2 | 3 | −1 | 3 |

- **Prestígio:** 24
- **Classe ou Arquétipo/Subclasse:** Análise Tática, Marcar Alvo, Extrair Potencial, Recuar!, Incentivo
- **Gerais:** Guarda, Inabalável
- **Outra classe ou outro arquétipo:** Interferência Calculada
- **Fragmentos:** Módulo V, Na carne: Sustento (Energia)
- **Lesões:** Mortal em VIG

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Submetralhadora | 1 | Calibre 2, Mira Dot 1 | 3 | 600 + 3 × 500 = D$ 2100 | 1 + 3 × 0,2 = 1,6 |
| 10mm | 1 | Pólvora Densa 1, Atordoante 2 | 3 | 180 + 3 × 100 = D$ 480 | 0,7 + 3 × 0,2 = 1,3 |
| Escudo Médio | 1 | Akimbo 1, Blindada 2 | 3 | 750 × 2 + 1 × 750 = D$ 2250 | 2 × 2 + 2 × 0,5 = 5 |
| Colete Tático | 1 | Blindada 2 | 2 | 1000 + 1 × 500 = D$ 1500 | 1 + 2 × 0,5 = 2 |
| Mochila Pequena | 1 | Compartimentos Extras 2 | 2 | 300 + 2 × 300 = D$ 900 | vestida, não conta |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 40 − 1 × 3 + 7 × (2 − 1) | 44 |
| Machucado | menos de 22 | com 21 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 44 | 44, 66 e 88 |
| Energia máxima sem fragmentos | 15 + 4 × 2 + 7 × (2 + 1) | 44 |
| Energia máxima | 44 − 5 (Módulo V) | 39 |
| Anomalia Biológica | fragmentos tiram 5; metade de 44 é 22 | não pode ativar |
| Piso da Energia máxima | 7 ÷ 2 + 1 | 4 |
| Limite de gasto | 2 + 7 + 3 do fragmento | 12 |
| Faixa de Energia negativa | 2 + 7 | 9 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 4 ÷ 2 | 3D20, maior, +7 |
| Intelecto | 1 + 6 ÷ 2 | 4D20, maior, +7 |
| Força | 1 + 2 ÷ 2 | 2D20, maior, +7 |
| Medicina | 1 + 2 ÷ 2 | 2D20, maior, +7 |
| Luta | 1 + 1 ÷ 2 | 1D20, +7 |
| Sentidos | 1 + 2 ÷ 2 | 2D20, maior, +7 |
| Pontaria | 1 + 2 ÷ 2 | 2D20, maior, +7 |
| Social | 1 + 3 ÷ 2 | 2D20, maior, +7 |
| Vigor | atributo −1 | 3D20, pior, +7 |
| Vontade | 1 + 3 ÷ 2 | 2D20, maior, +7 |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 7 | 17 |
| Esquivar | 17 + 4 | 21 |
| Bloquear | 17 − 1 | 16 |
| Resistir | 17 + 3 | 20 |
| Resistência a Físico | Escudo Médio 4 + 3 + Colete Tático 3 + 3 | 13 |
| Resistência a Balístico | Escudo Médio 4 + 3 | 7 |
| Golpe de 35 Físico | 35 − 13 | 22 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 7 × 1,5 | 20 |
| DT de Intelecto | 10 + 7 + 6 × 2 | 29 |
| DT de Força | 10 + 7 + 2 × 2 | 21 |
| DT de Destreza | 10 + 7 + 4 × 2 | 25 |
| DT de Social | 10 + 7 + 3 × 2 | 23 |
| Pontuação Corporal e soco | 2 − 1 = 1 | 1 Físico[Impacto] |
| Iniciativa | Destreza 4 | 4D6 |
| Iniciativa, dados que pode rerolar | Sentidos 2, com 4 dados | 2 |
| Deslocamento | Destreza 4: 9 m | 9 m |
| Área de Percepção | Sentidos 2 | alcance médio |
| Descanso: Energia curto, médio, longo | unidade 2 + 7 = 9; × 2, 4 e 8, até o máximo de 39 | 18, 36, 39 |
| Descanso: Vida médio, longo | unidade −1 × 3 + 7 = 4; × 1 e 3, até o máximo de 44 | 4, 12 |
| Limite de amplificadores | 3 ÷ 2 + 1 | 2 |
| Limite de Traumas | 3 + 1 | 4 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 2 × 5 + 3 da mochila + 4 dos Compartimentos Extras | 17 |
| Peso usado | soma da tabela de itens | 9,9 |
| Custo dos itens | soma da tabela de itens | D$ 7230 |
| Patente | Prestígio 24 | Força Tarefa: 2 empilhamentos, 8 vagas, salário D$ 3600, crédito Elevado |
| Bônus monetário se entrasse agora | 24 × 500 × 3 | D$ 36000 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Submetralhadora: teste | Pontaria: 2 dados; valor fixo 7 + 2 da Mira Dot | 2D20, maior, +9 |
| Submetralhadora: dano | 1D6 da base + 2D6 do Calibre + 1 × 3 da Pólvora Densa | 3D6 + 3 Balístico |
| Submetralhadora: mínimo, média e crítico | crítico maximiza os dados | 6, 13,5 e 21 |
| Submetralhadora: dano furtivo a mais | Igual em todos os Níveis | 1D6 Balístico |
| Submetralhadora: Atordoado | DT de Intelecto 29 + 2 | DT 31, 1 turno |
| Escudo Médio: golpe sem Combativo | Um degrau abaixo da base e sem Força | 2D3 Físico[Impacto] |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Análise Tática: duração | Intelecto | 6 turnos |
| Extrair Potencial: duração | Intelecto | 6 turnos |
| Incentivo: repassa até | 3 × 2 | 6 E |
| Interferência Calculada: soma à Defesa do aliado | 6 ÷ 2 | 3 |

### Fragmentos

| Número | Conta | Resultado |
| --- | --- | --- |
| Sustento (Energia), Módulo V | números do Módulo V | +3 no limite de gasto |

## SUP-14: Suporte Diplomata, Nível 14

Dois Dons iguais: vale só o maior. A Força Interior sobe o limite de gasto sem mexer no descanso.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 2 | 2 | 1 | 2 | 1 | 1 | 1 | 3 | 1 | 2 |
| Ficha pronta | 3 | 6 | 2 | 3 | 1 | 4 | 1 | 6 | 3 | 6 |

- **Prestígio:** 50
- **Maestria:** Força Interior
- **Classe ou Arquétipo/Subclasse:** Acesso Privilegiado, Carta na Mesa, Intervenção, Quebrar a Vontade, Motivação, Incentivo, Eloquência Persuasiva, Inspirador Nato
- **Gerais:** Lábia, Sangue Frio, Rede de Conexões, Guarda
- **Outra classe ou outro arquétipo:** Extrair Potencial, Eclético
- **Fragmentos:** Módulo VI, Na carne: Proteção (RD); Módulo IV, Na carne: Proteção (RD); Módulo IV, Na carne: Sustento (Mental)
- **Amplificadores:** Interpessoal, Sinapses, Conservador, Defesa

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Pistola | 1 | Potência 3, Calibre 3, Mira Laser 1, Silenciada 1 | 8 | 500 + 7 × 500 = D$ 4000 | 1 + 8 × 0,2 = 2,6 |
| 9mm | 1 | Pólvora Densa 3, Tóxica 1 | 4 | 100 + 4 × 100 = D$ 500 | 0,5 + 4 × 0,2 = 1,3 |
| Colete de Kevlar | 1 | Revestida 3, Revestimento Cognitivo 3, Sintonizador Neural 2 | 8 | 1500 + 8 × 500 = D$ 5500 | 2 + 8 × 0,2 = 3,6 |
| Âncora Mnemônica | 1 |  | 0 | D$ 500 | 0,2 |
| Ponto de Comunicação | 1 |  | 0 | D$ 250 | 0,2 |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 40 + 3 × 3 + 14 × (2 + 1) | 91 |
| Machucado | menos de 45,5 | com 45 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 91 | 91, 137 e 182 |
| Energia máxima sem fragmentos | 15 + 3 × 2 + 14 × (2 + 1) | 63 |
| Energia máxima | 63 − 3 (Módulo VI) − 7 (Módulo IV) − 7 (Módulo IV) | 46 |
| Anomalia Biológica | fragmentos tiram 17; metade de 63 é 31,5 | não pode ativar |
| Piso da Energia máxima | 14 ÷ 2 + 1 | 8 |
| Limite de gasto | 2 + 14 + 3 da Força Interior | 19 |
| Faixa de Energia negativa | 2 + 14 | 16 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 3 ÷ 2 | 2D20, maior, +14 |
| Intelecto | 1 + 6 ÷ 2 | 4D20, maior, +14 |
| Força | 1 + 2 ÷ 2 | 2D20, maior, +14 |
| Medicina | 1 + 3 ÷ 2 | 2D20, maior, +14 |
| Luta | 1 + 1 ÷ 2 | 1D20, +14 |
| Sentidos | 1 + 4 ÷ 2 | 3D20, maior, +14 |
| Pontaria | 1 + 1 ÷ 2 | 1D20, +14 |
| Social | 1 + 6 ÷ 2 | 4D20, maior, +14 |
| Vigor | 1 + 3 ÷ 2 | 2D20, maior, +14 |
| Vontade | 1 + 6 ÷ 2 | 4D20, maior, +14 |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 14 | 24 |
| Esquivar | 24 + 3 | 27 |
| Bloquear | 24 + 3 | 27 |
| Resistir | 24 + 6 + Sintonizador 2 + Âncora Mnemônica 2 | 34 |
| Resistência a dano | fragmento 4 | 4 |
| Resistência a Físico | Colete de Kevlar 3 + 3 | 6 |
| Resistência a Balístico | Colete de Kevlar 3 + 3 | 6 |
| Resistência Mental | Revestimento Cognitivo 6 | 6 |
| Golpe de 55 Mental | 55 − 6 (a resistência a dano não vale contra Mental) | 49 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 14 × 1,5 | 31 |
| DT de Intelecto | 10 + 14 + 6 × 2 | 36 |
| DT de Força | 10 + 14 + 2 × 2 | 28 |
| DT de Destreza | 10 + 14 + 3 × 2 | 30 |
| DT de Social | 10 + 14 + 6 × 2 | 36 |
| Pontuação Corporal e soco | 2 + 3 = 5 | 1D4 Físico[Impacto] |
| Iniciativa | Destreza 3 | 3D6 |
| Iniciativa, dados que pode rerolar | Sentidos 4, com 3 dados | 3 |
| Deslocamento | Destreza 3: 9 m | 9 m |
| Área de Percepção | Sentidos 4 | alcance longo |
| Descanso: Energia curto, médio, longo | unidade 2 + 14 = 16; × 2, 4 e 8, até o máximo de 46 | 32, 46, 46 |
| Descanso: Vida médio, longo | unidade 3 × 3 + 14 = 23; × 1 e 3, até o máximo de 91 | 23, 69 |
| Limite de amplificadores | 6 ÷ 2 + 1 | 4 |
| Limite de Traumas | 6 + 1 | 7 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 2 × 5 | 10 |
| Peso usado | soma da tabela de itens | 7,9 |
| Custo dos itens | soma da tabela de itens | D$ 10750 |
| Patente | Prestígio 50 | Operações Especiais: 3 empilhamentos, 10 vagas, salário D$ 5000, crédito Exclusivo |
| Bônus monetário se entrasse agora | 50 × 500 × 4 | D$ 100000 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Pistola: teste | Pontaria: 1 dado + 1 da Mira Laser; valor fixo 14 | 2D20, maior, +14 |
| Pistola: dano | 1D10 da base, 2 degraus acima + 3D6 do Calibre + 3 × 3 da Pólvora Densa | 1D10 + 3D6 + 9 Balístico |
| Pistola: mínimo, média e crítico | crítico maximiza os dados | 13, 25 e 37 |
| Pistola: dano furtivo a mais | Igual em todos os Níveis | 1D6 Balístico |
| Pistola: Envenenado | DT de Intelecto 36 + 0 | DT 36, 1D6 por acúmulo |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Incentivo: repassa até | 6 × 2 | 12 E |
| Sangue Frio: perde de Vida | 2 + 14 | 16 |
| Extrair Potencial: duração | Intelecto | 6 turnos |

### Fragmentos

| Número | Conta | Resultado |
| --- | --- | --- |
| Proteção (RD), Módulo IV | números do Módulo IV, só o maior dos dois | resistência a dano 4 |
| Sustento (Mental), Módulo IV | números do Módulo IV | +4 em Resistir |

## SUP-20: Suporte Paramédico, Nível 20

Vida somada por fragmento, itens médicos pela metade do peso, arma exótica com Faz Parte e cura no teto.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 2 | 1 | 1 | 3 | 1 | 1 | 1 | 2 | 2 | 2 |
| Ficha pronta | 5 | 4 | 3 | 6 | 1 | 4 | 3 | 6 | 6 | 6 |

- **Prestígio:** 70
- **Maestria:** Curativo Reforçado
- **Classe ou Arquétipo/Subclasse:** Competente, Autopreservação, Estancar, Socorro Imediato, Resposta Rápida, Técnico de Emergência, Motivação, Marcar Alvo, Sempre Preparado, Incentivo
- **Gerais:** Primeiros Socorros, Carregar Ferido, Evasão, Inabalável, Mãos Rápidas, Resistir à Dor
- **Outra classe ou outro arquétipo:** Análise Tática, Interferência Calculada, Extrair Potencial, Couro Grosso
- **Fragmentos:** Módulo I, Na carne: Vitalidade e Proteção (RD); Módulo II, Na carne: Sustento (Vida) e Fenômeno

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Quebra-Átomos | 1 | Faz Parte 2, Potência 2, Calibre 3, Mira Dot 3, Alcance 2 | 12 | 3500 + 9 × 500 = D$ 8000 | 4 + 12 × 0,2 = 6,4 |
| Células de Plasma | 1 | Instável 3 | 3 | 400 + 3 × 100 = D$ 700 | 1,5 + 3 × 0,2 = 2,1 |
| Roupa Anti-Químico | 1 | Blindada 3, Antibombas 3 | 6 | 2500 + 5 × 500 = D$ 5000 | 2 + 3 × 0,5 + 3 × 0,2 = 4,1 |
| Mochila Mediana (alvo: Kit Médico) | 1 | Compartimento Médico 2, Camadas Extras 3 | 5 | 750 + 4 × 300 = D$ 1950 | vestida, não conta |
| Kit Médico | 3 |  | 0 | D$ 1000 | metade de 2, para baixo, mínimo 0,5: 1 = 1 |
| Unidade Médica Portátil | 1 |  | 0 | D$ 4000 | 4 |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 40 + 6 × 3 + 20 × (2 + 3) + 30 do fragmento | 188 |
| Machucado | menos de 94 | com 93 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 188 | 188, 282 e 376 |
| Energia máxima sem fragmentos | 15 + 5 × 2 + 20 × (2 + 1) | 85 |
| Energia máxima | 85 − 18 (Módulo I) − 13 (Módulo II) | 54 |
| Anomalia Biológica | fragmentos tiram 31; metade de 85 é 42,5 | não pode ativar |
| Piso da Energia máxima | 20 ÷ 2 + 1 | 11 |
| Limite de gasto | 2 + 20 | 22 |
| Faixa de Energia negativa | 2 + 20 | 22 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 5 ÷ 2 | 3D20, maior, +20 |
| Intelecto | 1 + 4 ÷ 2 | 3D20, maior, +20 |
| Força | 1 + 3 ÷ 2 | 2D20, maior, +20 |
| Medicina | 1 + 6 ÷ 2 | 4D20, maior, +20 |
| Luta | 1 + 1 ÷ 2 | 1D20, +20 |
| Sentidos | 1 + 4 ÷ 2 | 3D20, maior, +20 |
| Pontaria | 1 + 3 ÷ 2 | 2D20, maior, +20 |
| Social | 1 + 6 ÷ 2 | 4D20, maior, +20 |
| Vigor | 1 + 6 ÷ 2 | 4D20, maior, +20 |
| Vontade | 1 + 6 ÷ 2 | 4D20, maior, +20 |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 20 | 30 |
| Esquivar | 30 + 5 | 35 |
| Bloquear | 30 + 6 | 36 |
| Resistir | 30 + 6 | 36 |
| Defesa enquanto Machucado | 30 + 6 da Autopreservação | 36 |
| Resistência a dano | fragmento 7 | 7 |
| Resistência a Físico | Camadas Extras 3 | 3 |
| Resistência a Balístico | Camadas Extras 3 | 3 |
| Resistência a Explosão | Antibombas 6 | 6 |
| Resistência a Químico | Roupa Anti-Químico 4 + 6 | 10 |
| Golpe de 120 Químico | 120 − 10 − 7 da resistência a dano | 103 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 20 × 1,5 | 40 |
| DT de Intelecto | 10 + 20 + 4 × 2 | 38 |
| DT de Força | 10 + 20 + 3 × 2 | 36 |
| DT de Destreza | 10 + 20 + 5 × 2 | 40 |
| DT de Social | 10 + 20 + 6 × 2 | 42 |
| Pontuação Corporal e soco | 3 + 6 = 9 | 1D8 Físico[Impacto] |
| Iniciativa | Destreza 5 | 5D6 |
| Iniciativa, dados que pode rerolar | Sentidos 4, com 5 dados | 4 |
| Deslocamento | Destreza 5: 10 m | 10 m |
| Área de Percepção | Sentidos 4 | alcance longo |
| Descanso: Energia curto, médio, longo | unidade 2 + 20 = 22; × 2, 4 e 8, até o máximo de 54 | 44, 54, 54 |
| Descanso: Vida médio, longo | unidade 6 × 3 + 20 = 38; × 1 e 3, até o máximo de 188 | 38, 114 |
| Limite de amplificadores | 6 ÷ 2 + 1 | 4 |
| Limite de Traumas | 6 + 1 | 7 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 3 × 5 + 6 da mochila | 21 |
| Peso usado | soma da tabela de itens | 19,6 |
| Custo dos itens | soma da tabela de itens | D$ 22650 |
| Patente | Prestígio 70 | Líder Operacional: 3 empilhamentos, 12 vagas, salário D$ 6000, crédito Irrestrito |
| Bônus monetário se entrasse agora | 70 × 500 × 4,5 | D$ 157500 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Quebra-Átomos: teste | Pontaria: 2 dados; valor fixo 20 + 6 da Mira Dot | 2D20, maior, +26 |
| Quebra-Átomos: dano | 2D10 da base, 1 degrau acima + 3D8 do Calibre + 3 × 16 da Instável | 2D10 + 3D8 + 48 Químico[Fogo] |
| Quebra-Átomos: mínimo, média e crítico | crítico maximiza os dados | 53, 72,5 e 92 |
| Quebra-Átomos: dano furtivo a mais | Igual em todos os Níveis | 1D6 Químico[Fogo] |

### Cura

| Número | Conta | Resultado |
| --- | --- | --- |
| Kit Médico | 4D10 + 6 × 2 | 4D10 + 12; crítico 52 |
| Kit Médico com Curandeiro e Competente e Primeiros Socorros | 4D12 + 12 + 12 do Competente + 6 dos Primeiros Socorros | 4D12 + 30; crítico 78 |
| Unidade Médica Portátil | 8D12 + 6 × 3 | 8D12 + 18; crítico 114 |
| Unidade Médica Portátil com Curandeiro e Competente e Primeiros Socorros | 8D12 + 18 + 6 do Curandeiro + 12 do Competente + 6 dos Primeiros Socorros | 8D12 + 42; crítico 138 |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Incentivo: repassa até | 6 × 2 | 12 E |
| Evasão: reduz | 5 + 20 ÷ 2 | 15 |
| Resistir à Dor: resistência a dano; Machucado | 6; 6 × 2, por 6 turnos | 6; 12 |
| Análise Tática: duração | Intelecto | 4 turnos |
| Interferência Calculada: soma à Defesa do aliado | 4 ÷ 2 | 2 |
| Extrair Potencial: duração | Intelecto | 4 turnos |
| Couro Grosso: reduz | 6 + 20 ÷ 2 | 16 |
| Curativo Reforçado: resistência a dano do aliado | Medicina | 6 |

### Fragmentos

| Número | Conta | Resultado |
| --- | --- | --- |
| Vitalidade, Módulo I | números do Módulo I | +30 de Vida |
| Proteção (RD), Módulo I | números do Módulo I | resistência a dano 7 |
| Sustento (Vida), Módulo II | números do Módulo II | 1D12 + 1D8 |
| Fenômeno, Módulo II | números do Módulo II | 24 m, até o fim da cena |

## BES-00: Experimento Bestial, Nível 0

Equipamento inicial no limite exato: D$ 2.500 e 5 de peso.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 1 | 1 | 3 | 1 | 2 | 2 | 1 | 1 | 2 | 2 |
| Ficha pronta | 1 | 1 | 3 | 1 | 2 | 2 | 1 | 1 | 2 | 2 |

- **Prestígio:** 0
- **Classe ou Arquétipo/Subclasse:** Dilacerar, Regeneração

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Grande | 1 |  | 0 | D$ 1250 | 3 |
| Colete Tático | 1 |  | 0 | D$ 1000 | 1 |
| Bandagem | 5 |  | 0 | D$ 50 | 0,2 |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 50 + 2 × 3 + 0 × (4 + 1) | 56 |
| Machucado | menos de 28 | com 27 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 56 | 56, 84 e 112 |
| Energia máxima | 10 + 1 × 2 + 0 × (3 + 0) | 12 |
| Piso da Energia máxima | 0 ÷ 2 + 1 | 1 |
| Limite de gasto | 2 + 0 | 2 |
| Faixa de Energia negativa | 2 + 0 | 2 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 1 ÷ 2 | 1D20 |
| Intelecto | 1 + 1 ÷ 2 | 1D20 |
| Força | 1 + 3 ÷ 2 | 2D20, maior |
| Medicina | 1 + 1 ÷ 2 | 1D20 |
| Luta | 1 + 2 ÷ 2 | 2D20, maior |
| Sentidos | 1 + 2 ÷ 2 | 2D20, maior |
| Pontaria | 1 + 1 ÷ 2 | 1D20 |
| Social | 1 + 1 ÷ 2 | 1D20 |
| Vigor | 1 + 2 ÷ 2 | 2D20, maior |
| Vontade | 1 + 2 ÷ 2 | 2D20, maior |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 0 | 10 |
| Esquivar | 10 + 1 | 11 |
| Bloquear | 10 + 2 | 12 |
| Resistir | 10 + 2 | 12 |
| Resistência a Físico | Colete Tático 3 | 3 |
| Golpe de 20 Físico | 20 − 3 | 17 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 0 × 1,5 | 10 |
| DT de Intelecto | 10 + 0 + 1 × 2 | 12 |
| DT de Força | 10 + 0 + 3 × 2 | 16 |
| DT de Destreza | 10 + 0 + 1 × 2 | 12 |
| DT de Social | 10 + 0 + 1 × 2 | 12 |
| Pontuação Corporal e soco | 3 + 2 = 5 | 1D4 Físico[Impacto] |
| Iniciativa | Destreza 1 | 1D6 |
| Iniciativa, dados que pode rerolar | Sentidos 2, com 1 dado | 1 |
| Deslocamento | Destreza 1: 9 m | 9 m |
| Área de Percepção | Sentidos 2 | alcance médio |
| Descanso: Energia curto, médio, longo | unidade 2 + 0 = 2; × 2, 4 e 8, até o máximo de 12 | 4, 8, 12 |
| Descanso: Vida médio, longo | unidade 2 × 3 + 0 = 6; × 1 e 3, até o máximo de 56 | 6, 18 |
| Limite de amplificadores | 2 ÷ 2 + 1 | 2 |
| Limite de Traumas | 2 − 1 (Experimento) | 1 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 3 × 5 | 15 |
| Peso usado | soma da tabela de itens | 5 |
| Custo dos itens | soma da tabela de itens | D$ 2500 |
| Patente | Prestígio 0 | Agente: 1 empilhamento, 2 vagas, salário D$ 1000, crédito Baixo |
| Dinheiro inicial, com 4D4 = 11 | 1000 + 11 × 250 | D$ 3750 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Grande: teste | Luta: 2 dados; valor fixo 0 | 2D20, maior |
| Grande: dano | 2D8 da base + 3 de Força | 2D8 + 3 Físico |
| Grande: mínimo, média e crítico | crítico maximiza os dados | 5, 12 e 19 |
| Grande: dano furtivo a mais | Igual em todos os Níveis | 1D6 Físico |

### Cura

| Número | Conta | Resultado |
| --- | --- | --- |
| Bandagem | 2D6 | 2D6; crítico 12 |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Musculatura de Impacto: Fúria máxima | Vigor | 2 |
| Regeneração: recupera | 2D4 + 0 | 2D4 + 0 |

## BES-07: Experimento Bestial, Nível 7

Sangramento de fábrica com a DT trocada para Força e fragmento Módulo VII na forma natural.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 2 | 1 | 3 | 1 | 2 | 2 | 1 | 1 | 2 | 1 |
| Ficha pronta | 3 | 1 | 6 | 1 | 5 | 2 | 1 | 1 | 5 | 1 |

- **Prestígio:** 24
- **Classe ou Arquétipo/Subclasse:** Dilacerar, Regeneração, Carapaça Excessiva, Salto Bestial, Arremesso Brutal
- **Gerais:** Golpe Crítico, Esforço Extra
- **Outra classe ou outro arquétipo:** Golpe Certeiro
- **Fragmentos:** Módulo VII, Na carne, forma natural: Vitalidade

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Motosserra | 1 | Faz Parte 2, Pesada 2, Reforçada 2, Letal 2 | 8 | 2500 + 6 × 500 = D$ 5500 | 3 + 2 × 0,5 + 6 × 0,2 = 5,2 |
| Gasolina | 2 |  | 0 | D$ 300 | 2 |
| Colete de Kevlar | 1 | Hazmat 2, Antibombas 2 | 4 | 1500 + 4 × 500 = D$ 3500 | 2 + 4 × 0,2 = 2,8 |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 50 + 5 × 3 + 7 × (4 + 2) + 3 do fragmento | 110 |
| Machucado | menos de 55 | com 54 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 110 | 110, 165 e 220 |
| Energia máxima sem fragmentos | 10 + 3 × 2 + 7 × (3 + 1) | 44 |
| Energia máxima | 44 − 1 (Módulo VII, forma natural) | 43 |
| Anomalia Biológica | fragmentos tiram 1; metade de 44 é 22 | não pode ativar |
| Piso da Energia máxima | 7 ÷ 2 + 1 | 4 |
| Limite de gasto | 2 + 7 | 9 |
| Faixa de Energia negativa | 2 + 7 | 9 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 3 ÷ 2 | 2D20, maior, +7 |
| Intelecto | 1 + 1 ÷ 2 | 1D20, +7 |
| Força | 1 + 6 ÷ 2 | 4D20, maior, +7 |
| Medicina | 1 + 1 ÷ 2 | 1D20, +7 |
| Luta | 1 + 5 ÷ 2 | 3D20, maior, +7 |
| Sentidos | 1 + 2 ÷ 2 | 2D20, maior, +7 |
| Pontaria | 1 + 1 ÷ 2 | 1D20, +7 |
| Social | 1 + 1 ÷ 2 | 1D20, +7 |
| Vigor | 1 + 5 ÷ 2 | 3D20, maior, +7 |
| Vontade | 1 + 1 ÷ 2 | 1D20, +7 |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 7 | 17 |
| Esquivar | 17 + 3 | 20 |
| Bloquear | 17 + 5 | 22 |
| Resistir | 17 + 1 | 18 |
| Resistência a Físico | Colete de Kevlar 3 | 3 |
| Resistência a Balístico | Colete de Kevlar 3 | 3 |
| Resistência a Explosão | Antibombas 4 | 4 |
| Resistência a Químico | Hazmat 4 | 4 |
| Golpe de 45 Físico | 45 − 3 | 42 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 7 × 1,5 | 20 |
| DT de Intelecto | 10 + 7 + 1 × 2 | 19 |
| DT de Força | 10 + 7 + 6 × 2 | 29 |
| DT de Destreza | 10 + 7 + 3 × 2 | 23 |
| DT de Social | 10 + 7 + 1 × 2 | 19 |
| Pontuação Corporal e soco | 6 + 5 = 11 | 1D10 Físico[Impacto] |
| Iniciativa | Destreza 3 | 3D6 |
| Iniciativa, dados que pode rerolar | Sentidos 2, com 3 dados | 2 |
| Deslocamento | Destreza 3: 9 m | 9 m |
| Área de Percepção | Sentidos 2 | alcance médio |
| Descanso: Energia curto, médio, longo | unidade 2 + 7 = 9; × 2, 4 e 8, até o máximo de 43 | 18, 36, 43 |
| Descanso: Vida médio, longo | unidade 5 × 3 + 7 = 22; × 1 e 3, até o máximo de 110 | 22, 66 |
| Limite de amplificadores | 1 ÷ 2 + 1 | 1 |
| Limite de Traumas | 1 − 1 (Experimento) | 0 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 6 × 5 | 30 |
| Peso usado | soma da tabela de itens | 12 |
| Custo dos itens | soma da tabela de itens | D$ 9600 |
| Patente | Prestígio 24 | Força Tarefa: 2 empilhamentos, 8 vagas, salário D$ 3600, crédito Elevado |
| Bônus monetário se entrasse agora | 24 × 500 × 3 | D$ 36000 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Motosserra: teste | Luta: 3 dados; valor fixo 7 | 3D20, maior, +7 |
| Motosserra: dano | 2D10 da base, 1 degrau acima + 2D8 da Reforçada + 2 × 8 da Letal + 6 de Força | 2D10 + 2D8 + 22 Físico[Corte] |
| Motosserra: mínimo, média e crítico | crítico maximiza os dados | 26, 42 e 58 |
| Motosserra: dano furtivo a mais | Igual em todos os Níveis | 1D6 Físico[Corte] |
| Motosserra: Sangramento | DT de Força (Dilacerar) 29 + 0 | DT 29, 1D8 por acúmulo |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Musculatura de Impacto: Fúria máxima | Vigor | 5 |
| Regeneração: recupera | 5D4 + 7 | 5D4 + 7 |
| Carapaça Excessiva: Vida extra máxima | 5 × 5 | 25 |
| Salto Bestial: altura e dano | Força; soco com +1 dado | 6 m, 2D10 |
| Arremesso Brutal: distância e DT | Força; 10 + 7 + 6 × 2 | 6 m, DT 29 |
| Esforço Extra: bônus máximo e Vida gasta | 7 ÷ 2; 3 de Vida por ponto | +3, 9 de Vida |
| Golpe Certeiro: rerola dados com resultado até | 6 ÷ 2, mínimo 1 | 3 |

### Fragmentos

| Número | Conta | Resultado |
| --- | --- | --- |
| Vitalidade, Módulo VII | números do Módulo VII | +3 de Vida |

## BES-14: Experimento Bestial, Nível 14

Fragmentos consumindo mais da metade da Energia: pode ativar a Anomalia Biológica.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 2 | 1 | 3 | 1 | 2 | 1 | 1 | 1 | 2 | 2 |
| Ficha pronta | 5 | 1 | 6 | 1 | 6 | 3 | 1 | 2 | 6 | 4 |

- **Prestígio:** 50
- **Maestria:** Aparar
- **Classe ou Arquétipo/Subclasse:** Arremesso Brutal, Dilacerar, Carapaça Excessiva, Abrir Cabeças, Couro Grosso, Ruptura, Golpe Esmagador
- **Gerais:** Ataque Duplo, Fintar, Resistir à Dor, Evasão, Último Esforço, Golpe de Oportunidade
- **Outra classe ou outro arquétipo:** Golpe Certeiro, Contra-ataque
- **Fragmentos:** Módulo II, Acoplado: Dano (Físico[Corte]) e Fenômeno; Módulo III, Na carne: Vitalidade e Percepção (farejar sangue); Módulo II, Na carne: Proteção (RD) e Movimento; Módulo VI, Na carne: Teste (Luta)

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Pesada | 1 | Pesada 2, Reforçada 3, Lacerante 3, Sangramento 2 | 10 | 1500 + 9 × 500 = D$ 6000 | 5 + 2 × 0,5 + 8 × 0,2 = 7,6 |
| Colete de Kevlar | 1 | Blindada 3, Antibombas 3 | 6 | 1500 + 5 × 500 = D$ 4000 | 2 + 3 × 0,5 + 3 × 0,2 = 4,1 |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 50 + 6 × 3 + 14 × (4 + 3) + 18 do fragmento | 184 |
| Machucado | menos de 92 | com 91 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 184 | 184, 276 e 368 |
| Energia máxima sem fragmentos | 10 + 5 × 2 + 14 × (3 + 1) | 76 |
| Energia máxima | 76 − 13 (Módulo II) − 10 (Módulo III) − 13 (Módulo II) − 3 (Módulo VI) | 37 |
| Anomalia Biológica | fragmentos tiram 39; metade de 76 é 38 | pode ativar |
| Piso da Energia máxima | 14 ÷ 2 + 1 | 8 |
| Limite de gasto | 2 + 14 | 16 |
| Faixa de Energia negativa | 2 + 14 | 16 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 5 ÷ 2 | 3D20, maior, +14 |
| Intelecto | 1 + 1 ÷ 2 | 1D20, +14 |
| Força | 1 + 6 ÷ 2 | 4D20, maior, +14 |
| Medicina | 1 + 1 ÷ 2 | 1D20, +14 |
| Luta | 1 + 6 ÷ 2 | 4D20, maior, +16 (+2 do fragmento) |
| Sentidos | 1 + 3 ÷ 2 | 2D20, maior, +14 |
| Pontaria | 1 + 1 ÷ 2 | 1D20, +14 |
| Social | 1 + 2 ÷ 2 | 2D20, maior, +14 |
| Vigor | 1 + 6 ÷ 2 | 4D20, maior, +14 |
| Vontade | 1 + 4 ÷ 2 | 3D20, maior, +14 |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 14 | 24 |
| Esquivar | 24 + 5 | 29 |
| Bloquear | 24 + 6 | 30 |
| Resistir | 24 + 4 | 28 |
| Aparar (contra corpo a corpo) | 24 + 6 | 30 |
| Resistência a dano | fragmento 6 | 6 |
| Resistência a Físico | Colete de Kevlar 3 + 6 | 9 |
| Resistência a Balístico | Colete de Kevlar 3 + 6 | 9 |
| Resistência a Explosão | Antibombas 6 | 6 |
| Golpe de 80 Físico | 80 − 9 − 6 da resistência a dano | 65 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 14 × 1,5 | 31 |
| DT de Intelecto | 10 + 14 + 1 × 2 | 26 |
| DT de Força | 10 + 14 + 6 × 2 | 36 |
| DT de Destreza | 10 + 14 + 5 × 2 | 34 |
| DT de Social | 10 + 14 + 2 × 2 | 28 |
| Pontuação Corporal e soco | 6 + 6 = 12 | 1D12 Físico[Impacto] |
| Iniciativa | Destreza 5 | 5D6 |
| Iniciativa, dados que pode rerolar | Sentidos 3, com 5 dados | 3 |
| Deslocamento | Destreza 5: 10 m + 6 do fragmento | 16 m |
| Área de Percepção | Sentidos 3 | alcance longo |
| Descanso: Energia curto, médio, longo | unidade 2 + 14 = 16; × 2, 4 e 8, até o máximo de 37 | 32, 37, 37 |
| Descanso: Vida médio, longo | unidade 6 × 3 + 14 = 32; × 1 e 3, até o máximo de 184 | 32, 96 |
| Limite de amplificadores | 4 ÷ 2 + 1 | 3 |
| Limite de Traumas | 4 − 1 (Experimento) | 3 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 6 × 5 | 30 |
| Peso usado | soma da tabela de itens | 11,7 |
| Custo dos itens | soma da tabela de itens | D$ 10000 |
| Patente | Prestígio 50 | Operações Especiais: 3 empilhamentos, 10 vagas, salário D$ 5000, crédito Exclusivo |
| Bônus monetário se entrasse agora | 50 × 500 × 4 | D$ 100000 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Pesada: teste | Luta: 4 dados; valor fixo 14 + 2 do fragmento | 4D20, maior, +16 |
| Pesada: dano | 2D12 da base, 1 degrau acima + 3D10 da Reforçada + 6 de Força + 1D20 + 1D10 do fragmento | 2D12 + 3D10 + 6 Físico + 1D20 + 1D10 Físico[Corte] |
| Pesada: mínimo, média e crítico | crítico maximiza os dados | 13, 51,5 e 90 |
| Pesada: dano furtivo a mais | Igual em todos os Níveis | 1D6 Físico |
| Pesada: resistência ignorada | 3 × 10 da Lacerante | 30 |
| Pesada: Sangramento | DT de Força (Dilacerar) 36 + 2 | DT 38, 1D10 por acúmulo |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Musculatura de Impacto: Fúria máxima | Vigor | 6 |
| Arremesso Brutal: distância e DT | Força; 10 + 14 + 6 × 2 | 6 m, DT 36 |
| Carapaça Excessiva: Vida extra máxima | 6 × 5 | 30 |
| Couro Grosso: reduz | 6 + 14 ÷ 2 | 13 |
| Ruptura: derruba a resistência em, e no crítico | 6 e 6 × 2 | 6 e 12 |
| Golpe Esmagador: ignora de resistência, com Pesada | 6 × 3 | 18 |
| Resistir à Dor: resistência a dano; Machucado | 6; 6 × 2, por 6 turnos | 6; 12 |
| Evasão: reduz | 5 + 14 ÷ 2 | 12 |
| Golpe Certeiro: rerola dados com resultado até | 6 ÷ 2, mínimo 1 | 3 |

### Fragmentos

| Número | Conta | Resultado |
| --- | --- | --- |
| Dano (Físico[Corte]), Módulo II | números do Módulo II | 1D20 + 1D10 |
| Fenômeno, Módulo II | números do Módulo II | 24 m, até o fim da cena |
| Vitalidade, Módulo III | números do Módulo III | +18 de Vida |
| Percepção (farejar sangue), Módulo III | números do Módulo III | 18 m |
| Proteção (RD), Módulo II | números do Módulo II | resistência a dano 6 |
| Movimento, Módulo II | números do Módulo II | +6 m |
| Teste (Luta), Módulo VI | números do Módulo VI | +2 nos testes |

### Em Anomalia Biológica

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 24 + 1 da Proteção RD Desperta − 2 do Exposto | 23 |
| Resistência a dano | 6 | 6 |
| Dano do fragmento | Desperto | 1D20 + 2D10 |
| Teste de Vigor | 4 − 1 da Anomalia + 1 da Vitalidade | 4D20, maior, +14 |
| Teste de Vontade | 3 − 1 da Anomalia | 2D20, maior, +14 |
| Energia máxima | o custo não muda | 37 |

## BES-20: Experimento Bestial, Nível 20

Arma de duas mãos junto com escudo, e 0,1 de peso acima do limite: fica Sobrecarregado.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 2 | 1 | 3 | 1 | 2 | 1 | 1 | 1 | 2 | 2 |
| Ficha pronta | 5 | 2 | 6 | 2 | 6 | 5 | 2 | 4 | 6 | 6 |

- **Prestígio:** 70
- **Maestria:** Mão Pesada
- **Classe ou Arquétipo/Subclasse:** Regeneração, Salto Bestial, Arremesso Brutal, Carapaça Excessiva, Couro Grosso, Abrir Cabeças, Ruptura, Vem pra Cima!, Sacudir, Dilacerar
- **Gerais:** Golpe de Oportunidade, Ataque Duplo, Desengajar, Resistir à Dor, Inabalável, Evasão
- **Outra classe ou outro arquétipo:** Golpe Certeiro, Não Vou Cair, Emendar, Interferência Calculada

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Grande | 1 | Pesada 3, Reforçada 3, Letal 3, Balanceada 1, Empunhadura Sofisticada 2 | 12 | 1250 + 11 × 500 = D$ 6750 | 3 + 3 × 0,5 + 9 × 0,2 = 6,3 |
| Escudo Médio | 1 | Blindada 3, Antibombas 3, Isolante 3 | 9 | 750 + 8 × 500 = D$ 4750 | 2 + 3 × 0,5 + 6 × 0,2 = 4,7 |
| Armadura Pesada | 1 | Blindada 3, Hazmat 3, Antibombas 3, Revestimento Cognitivo 3 | 12 | 3000 + 11 × 500 = D$ 8500 | 4 + 3 × 0,5 + 9 × 0,2 = 7,3 |
| Bazuca | 1 |  | 0 | D$ 3000 | 7 |
| Míssil | 1 |  | 0 | D$ 1000 | 3 |
| Bandoleira | 1 |  | 0 | D$ 250 | 1 |
| Rádio Comunicador | 1 |  | 0 | D$ 100 | 0,5 |
| Lanterna Tática | 1 |  | 0 | D$ 200 | 0,3 |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 50 + 6 × 3 + 20 × (4 + 3) | 208 |
| Machucado | menos de 104 | com 103 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 208 | 208, 312 e 416 |
| Energia máxima | 10 + 5 × 2 + 20 × (3 + 1) | 100 |
| Piso da Energia máxima | 20 ÷ 2 + 1 | 11 |
| Limite de gasto | 2 + 20 | 22 |
| Faixa de Energia negativa | 2 + 20 | 22 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 5 ÷ 2 − 1 da Armadura Pesada − 2 do Sobrecarregado | 2D20, pior, +20 |
| Intelecto | 1 + 2 ÷ 2 | 2D20, maior, +20 |
| Força | 1 + 6 ÷ 2 − 2 do Sobrecarregado | 2D20, maior, +20 |
| Medicina | 1 + 2 ÷ 2 − 2 do Sobrecarregado | 2D20, pior, +20 |
| Luta | 1 + 6 ÷ 2 − 2 do Sobrecarregado | 2D20, maior, +20 |
| Sentidos | 1 + 5 ÷ 2 | 3D20, maior, +20 |
| Pontaria | 1 + 2 ÷ 2 − 2 do Sobrecarregado | 2D20, pior, +20 |
| Social | 1 + 4 ÷ 2 | 3D20, maior, +20 |
| Vigor | 1 + 6 ÷ 2 − 2 do Sobrecarregado | 2D20, maior, +20 |
| Vontade | 1 + 6 ÷ 2 | 4D20, maior, +20 |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 20 − 2 do Exposto (Sobrecarregado) | 28 |
| Esquivar | 28 + 5 − 2 da Armadura Pesada | 31 |
| Bloquear | 28 + 6 | 34 |
| Resistir | 28 + 6 | 34 |
| Resistência a Físico | Escudo Médio 2 + 6 + Armadura Pesada 6 + 6 | 20 |
| Resistência a Balístico | Escudo Médio 2 + 6 + Armadura Pesada 6 + 6 | 20 |
| Resistência a Explosão | Antibombas 6 + Antibombas 6 | 12 |
| Resistência a Químico | Isolante 6 + Hazmat 6 | 12 |
| Resistência Mental | Revestimento Cognitivo 6 | 6 |
| Golpe de 110 Balístico | 110 − 20 | 90 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 20 × 1,5 | 40 |
| DT de Intelecto | 10 + 20 + 2 × 2 | 34 |
| DT de Força | 10 + 20 + 6 × 2 | 42 |
| DT de Destreza | 10 + 20 + 5 × 2 | 40 |
| DT de Social | 10 + 20 + 4 × 2 | 38 |
| Pontuação Corporal e soco | 6 + 6 = 12 | 1D12 Físico[Impacto] |
| Iniciativa | Destreza 5 | 5D6 |
| Iniciativa, dados que pode rerolar | Sentidos 5, com 5 dados | 5 |
| Deslocamento | Destreza 5: 10 m; Lento corta pela metade | 5 m |
| Área de Percepção | Sentidos 5 | alcance longínquo |
| Descanso: Energia curto, médio, longo | unidade 2 + 20 = 22; × 2, 4 e 8, até o máximo de 100 | 44, 88, 100 |
| Descanso: Vida médio, longo | unidade 6 × 3 + 20 = 38; × 1 e 3, até o máximo de 208 | 38, 114 |
| Limite de amplificadores | 6 ÷ 2 + 1 | 4 |
| Limite de Traumas | 6 − 1 (Experimento) | 5 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 6 × 5 | 30 |
| Peso usado | soma da tabela de itens | 30,1, Sobrecarregado |
| Custo dos itens | soma da tabela de itens | D$ 24550 |
| Patente | Prestígio 70 | Líder Operacional: 3 empilhamentos, 12 vagas, salário D$ 6000, crédito Irrestrito |
| Bônus monetário se entrasse agora | 70 × 500 × 4,5 | D$ 157500 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Grande: teste | Luta: 2 dados + 1 da Balanceada; valor fixo 20 + 4 da Empunhadura Sofisticada | 3D20, maior, +24 |
| Grande: dano | 2D12 da base, 2 degraus acima + 3D8 da Reforçada + 3 × 8 da Letal + 6 de Força | 2D12 + 3D8 + 30 Físico |
| Grande: mínimo, média e crítico | crítico maximiza os dados | 35, 56,5 e 78 |
| Grande: dano furtivo a mais | Igual em todos os Níveis | 1D6 Físico |
| Escudo Médio: golpe sem Combativo | Um degrau abaixo da base e sem Força | 2D3 Físico[Impacto] |
| Míssil: teste | Pontaria contra a Destreza do alvo | 2D20, pior, +20 |
| Míssil: dano | 4D12 da base | 4D12 Explosão |
| Míssil: mínimo, média e crítico | crítico maximiza os dados | 4, 26 e 48 |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Musculatura de Impacto: Fúria máxima | Vigor | 6 |
| Regeneração: recupera | 6D4 + 20 | 6D4 + 20 |
| Salto Bestial: altura e dano | Força; soco com +1 dado | 6 m, 2D12 |
| Arremesso Brutal: distância e DT | Força; 10 + 20 + 6 × 2 | 6 m, DT 42 |
| Carapaça Excessiva: Vida extra máxima | 6 × 5 | 30 |
| Couro Grosso: reduz | 6 + 20 ÷ 2 | 16 |
| Ruptura: derruba a resistência em, e no crítico | 6 e 6 × 2 | 6 e 12 |
| Vem pra Cima!: DT de Vontade | DT de personagem | 40 |
| Resistir à Dor: resistência a dano; Machucado | 6; 6 × 2, por 6 turnos | 6; 12 |
| Evasão: reduz | 5 + 20 ÷ 2 | 15 |
| Golpe Certeiro: rerola dados com resultado até | 6 ÷ 2, mínimo 1 | 3 |
| Interferência Calculada: soma à Defesa do aliado | 2 ÷ 2 | 1 |

## ART-00: Experimento Artificial, Nível 0

Arma à distância de dano Físico e habilidades contra a DT de Intelecto.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 2 | 3 | 1 | 1 | 1 | 2 | 2 | 1 | 1 | 2 |
| Ficha pronta | 2 | 3 | 1 | 1 | 1 | 2 | 2 | 1 | 1 | 2 |

- **Prestígio:** 0
- **Classe ou Arquétipo/Subclasse:** Colapso, Descarga Elétrica

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Balestra | 1 |  | 0 | D$ 750 | 1,5 |
| Virotes | 1 |  | 0 | D$ 130 | 1 |
| Colete Leve | 1 |  | 0 | D$ 500 | 0,5 |
| Medidor de Campo | 1 |  | 0 | D$ 800 | 1 |
| Lanterna | 1 |  | 0 | D$ 50 | 0,5 |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 30 + 1 × 3 + 0 × (2 + 0) | 33 |
| Machucado | menos de 16,5 | com 16 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 33 | 33, 50 e 66 |
| Energia máxima | 20 + 2 × 2 + 0 × (4 + 0) | 24 |
| Piso da Energia máxima | 0 ÷ 2 + 1 | 1 |
| Limite de gasto | 2 + 0 | 2 |
| Faixa de Energia negativa | 2 + 0 | 2 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 2 ÷ 2 | 2D20, maior |
| Intelecto | 1 + 3 ÷ 2 | 2D20, maior |
| Força | 1 + 1 ÷ 2 | 1D20 |
| Medicina | 1 + 1 ÷ 2 | 1D20 |
| Luta | 1 + 1 ÷ 2 | 1D20 |
| Sentidos | 1 + 2 ÷ 2 | 2D20, maior |
| Pontaria | 1 + 2 ÷ 2 | 2D20, maior |
| Social | 1 + 1 ÷ 2 | 1D20 |
| Vigor | 1 + 1 ÷ 2 | 1D20 |
| Vontade | 1 + 2 ÷ 2 | 2D20, maior |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 0 | 10 |
| Esquivar | 10 + 2 | 12 |
| Bloquear | 10 + 1 | 11 |
| Resistir | 10 + 2 | 12 |
| Resistência a Físico | Colete Leve 2 | 2 |
| Golpe de 14 Químico | 14 − 0 | 14 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 0 × 1,5 | 10 |
| DT de Intelecto | 10 + 0 + 3 × 2 | 16 |
| DT de Força | 10 + 0 + 1 × 2 | 12 |
| DT de Destreza | 10 + 0 + 2 × 2 | 14 |
| DT de Social | 10 + 0 + 1 × 2 | 12 |
| Pontuação Corporal e soco | 1 + 1 = 2 | 1D3 Físico[Impacto] |
| Iniciativa | Destreza 2 | 2D6 |
| Iniciativa, dados que pode rerolar | Sentidos 2, com 2 dados | 2 |
| Deslocamento | Destreza 2: 9 m | 9 m |
| Área de Percepção | Sentidos 2 | alcance médio |
| Descanso: Energia curto, médio, longo | unidade 2 + 0 = 2; × 2, 4 e 8, até o máximo de 24 | 4, 8, 16 |
| Descanso: Vida médio, longo | unidade 1 × 3 + 0 = 3; × 1 e 3, até o máximo de 33 | 3, 9 |
| Limite de amplificadores | 2 ÷ 2 + 1 | 2 |
| Limite de Traumas | 2 − 1 (Experimento) | 1 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 1 × 5 | 5 |
| Peso usado | soma da tabela de itens | 4,5 |
| Custo dos itens | soma da tabela de itens | D$ 2230 |
| Patente | Prestígio 0 | Agente: 1 empilhamento, 2 vagas, salário D$ 1000, crédito Baixo |
| Dinheiro inicial, com 4D4 = 7 | 1000 + 7 × 250 | D$ 2750 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Balestra: teste | Pontaria: 2 dados; valor fixo 0 | 2D20, maior |
| Balestra: dano | 1D8 da base | 1D8 Físico[Perfuração] |
| Balestra: mínimo, média e crítico | crítico maximiza os dados | 1, 4,5 e 8 |
| Balestra: dano furtivo a mais | Igual em todos os Níveis | 1D6 Físico[Perfuração] |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Memória Perfeita: custo e dados guardados | 3 ÷ 2 + 1; Intelecto | 2 E, 3D20 |
| Colapso: Fraqueza e DT | 3 + 1; DT de Intelecto | 4, DT 16 |
| Descarga Elétrica: dano e DT | Intelecto em D4 | 3D4 Químico[Elétrico], DT 16 |

## ART-07: Experimento Artificial, Nível 7

Anomalia: custo dobrado e números do Módulo acima. Fragmento inerte no Estojo e um fragmento recusado pelo piso de Energia.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 2 | 3 | 1 | 1 | 1 | 2 | 2 | 1 | 2 | 1 |
| Ficha pronta | 5 | 6 | 1 | 1 | 1 | 4 | 3 | 1 | 2 | 2 |

- **Prestígio:** 24
- **Classe ou Arquétipo/Subclasse:** Anomalia, Pane, Estática, Física Aplicada
- **Gerais:** Evasão, Queima-Roupa, Reposicionar, Primeiros Socorros
- **Outra classe ou outro arquétipo:** Pressentimento
- **Fragmentos:** Módulo VI, Na carne: Dano (Químico[Elétrico]); Módulo V, Na carne: Controle (Atordoado); Módulo VII, Na carne, forma natural: Teste (Intelecto); Módulo IV, No Estojo: Movimento

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Escopeta | 1 | Potência 2, Calibre 2, Plasma 2 | 6 | 750 + 4 × 500 = D$ 2750 | 2 + 6 × 0,2 = 3,2 |
| Cartuchos 12GA | 1 | Instável 2, Incendiária 2 | 4 | 100 + 4 × 100 = D$ 500 | 0,5 + 4 × 0,2 = 1,3 |
| Colete Tático | 1 | Ajustada 2, Revestida 1 | 3 | 1000 + 2 × 500 = D$ 2000 | 1 + 3 × 0,2 = 1,6 |
| Mochila Mediana | 1 |  | 0 | D$ 750 | vestida, não conta |
| Estojo de Contenção | 1 |  | 0 | D$ 400 | 1 |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 30 + 2 × 3 + 7 × (2 + 1) | 57 |
| Machucado | menos de 28,5 | com 28 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 57 | 57, 86 e 114 |
| Energia máxima sem fragmentos | 20 + 5 × 2 + 7 × (4 + 1) | 65 |
| Energia máxima | 65 − 2 × 3 (Módulo VI) − 2 × 5 (Módulo V) − 2 × 1 (Módulo VII, forma natural) | 47 |
| Anomalia Biológica | fragmentos tiram 18; metade de 65 é 32,5 | não pode ativar |
| Piso da Energia máxima | 7 ÷ 2 + 1 | 4 |
| Impor mais um fragmento, Módulo Zero | 47 − 50 = −3, abaixo do piso 4 | recusado |
| Limite de gasto | 2 + 7 | 9 |
| Faixa de Energia negativa | 2 + 7 | 9 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 5 ÷ 2 | 3D20, maior, +7 |
| Intelecto | 1 + 6 ÷ 2 | 4D20, maior, +9 (+2 do fragmento) |
| Força | 1 + 1 ÷ 2 | 1D20, +7 |
| Medicina | 1 + 1 ÷ 2 | 1D20, +7 |
| Luta | 1 + 1 ÷ 2 | 1D20, +7 |
| Sentidos | 1 + 4 ÷ 2 | 3D20, maior, +7 |
| Pontaria | 1 + 3 ÷ 2 | 2D20, maior, +7 |
| Social | 1 + 1 ÷ 2 | 1D20, +7 |
| Vigor | 1 + 2 ÷ 2 | 2D20, maior, +7 |
| Vontade | 1 + 2 ÷ 2 | 2D20, maior, +7 |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 7 + Ajustada 1 | 18 |
| Esquivar | 18 + 5 | 23 |
| Bloquear | 18 + 2 | 20 |
| Resistir | 18 + 2 | 20 |
| Resistência a Físico | Colete Tático 3 + 1 | 4 |
| Golpe de 38 Balístico | 38 − 0 | 38 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 7 × 1,5 | 20 |
| DT de Intelecto | 10 + 7 + 6 × 2 | 29 |
| DT de Força | 10 + 7 + 1 × 2 | 19 |
| DT de Destreza | 10 + 7 + 5 × 2 | 27 |
| DT de Social | 10 + 7 + 1 × 2 | 19 |
| DT do Dom de Controle | 20 + 6 | 26 |
| Pontuação Corporal e soco | 1 + 2 = 3 | 1D3 Físico[Impacto] |
| Iniciativa | Destreza 5 | 5D6 |
| Iniciativa, dados que pode rerolar | Sentidos 4, com 5 dados | 4 |
| Deslocamento | Destreza 5: 10 m | 10 m |
| Área de Percepção | Sentidos 4 | alcance longo |
| Descanso: Energia curto, médio, longo | unidade 2 + 7 = 9; × 2, 4 e 8, até o máximo de 47 | 18, 36, 47 |
| Descanso: Vida médio, longo | unidade 2 × 3 + 7 = 13; × 1 e 3, até o máximo de 57 | 13, 39 |
| Limite de amplificadores | 2 ÷ 2 + 1 | 2 |
| Limite de Traumas | 2 − 1 (Experimento) | 1 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 1 × 5 + 6 da mochila | 11 |
| Peso usado | soma da tabela de itens | 7,1 |
| Custo dos itens | soma da tabela de itens | D$ 6400 |
| Patente | Prestígio 24 | Força Tarefa: 2 empilhamentos, 8 vagas, salário D$ 3600, crédito Elevado |
| Bônus monetário se entrasse agora | 24 × 500 × 3 | D$ 36000 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Escopeta: teste | Pontaria: 2 dados; valor fixo 7 | 2D20, maior, +7 |
| Escopeta: dano | 2D6 da base, 1 degrau acima + 2D4 do Calibre + 2 × 8 da Instável + 1D10 do fragmento | 2D6 + 2D4 + 16 Balístico + 1D10 Químico[Elétrico] |
| Escopeta: mínimo, média e crítico | crítico maximiza os dados | 21, 33,5 e 46 |
| Escopeta: crítico dividido pela Plasma | 36 ÷ 2 para baixo no tipo novo | 18 Químico[Fogo] e 18 Balístico |
| Escopeta: dano furtivo a mais | Igual em todos os Níveis | 1D6 Balístico |
| Escopeta: Em Chamas | DT de Intelecto 29 + 2 | DT 31, 1D4 por acúmulo |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Memória Perfeita: custo e dados guardados | 6 ÷ 2 + 1; Intelecto | 4 E, 6D20 |
| Pane: DT | DT de Intelecto | 29 |
| Estática: DT | DT de Intelecto | 29 |
| Evasão: reduz | 5 + 7 ÷ 2 | 8 |
| Reposicionar: move até | 5 ÷ 2 | 2 m |

### Fragmentos

| Número | Conta | Resultado |
| --- | --- | --- |
| Dano (Químico[Elétrico]), Módulo VI | números do Módulo V | 1D10 |
| Teste (Intelecto), Módulo VII | números do Módulo VI | +2 nos testes |
| Módulo IV no Estojo de Contenção | inerte | custo 0, sem Dom; o conjunto pesa 1 |

## ART-14: Experimento Artificial, Nível 14

Força 1 com inventário vindo da mochila, troca de tipo completa em arma de fogo e resistência ignorada por duas fontes.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 2 | 3 | 1 | 1 | 1 | 2 | 2 | 1 | 2 | 1 |
| Ficha pronta | 6 | 6 | 1 | 2 | 1 | 6 | 6 | 1 | 3 | 3 |

- **Prestígio:** 50
- **Maestria:** Tiro Limpo
- **Classe ou Arquétipo/Subclasse:** Descarga Elétrica, Pane, Colapso, Estática, Segunda Chance, Engenhosidade, Interferência Calculada, Eclético
- **Gerais:** Mira Relâmpago, Golpe Crítico, Evasão, Ataque Duplo
- **Outra classe ou outro arquétipo:** Controle de Variáveis, Reforço

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Metralhadora | 1 | Calibre 3, Explosiva 3, Mira Dot 3, Mira Laser 1 | 10 | 2000 + 9 × 500 = D$ 6500 | 4 + 10 × 0,2 = 6 |
| 12.7mm | 2 | Munição Extra 3, Perfurante 3, Cáustica 2 | 8 | 450 + 7 × 100 = D$ 1150 | 1,5 + 8 × 0,2 = 3,1 |
| Colete de Kevlar | 1 | Hazmat 3, Antibombas 3 | 6 | 1500 + 6 × 500 = D$ 4500 | 2 + 6 × 0,2 = 3,2 |
| Mochila Cargueira | 1 | Compartimentos Extras 2 | 2 | 2000 + 2 × 300 = D$ 2600 | vestida, não conta |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 30 + 3 × 3 + 14 × (2 + 1) | 81 |
| Machucado | menos de 40,5 | com 40 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 81 | 81, 122 e 162 |
| Energia máxima | 20 + 6 × 2 + 14 × (4 + 2) | 116 |
| Piso da Energia máxima | 14 ÷ 2 + 1 | 8 |
| Limite de gasto | 2 + 14 | 16 |
| Faixa de Energia negativa | 2 + 14 | 16 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 6 ÷ 2 | 4D20, maior, +14 |
| Intelecto | 1 + 6 ÷ 2 | 4D20, maior, +14 |
| Força | 1 + 1 ÷ 2 | 1D20, +14 |
| Medicina | 1 + 2 ÷ 2 | 2D20, maior, +14 |
| Luta | 1 + 1 ÷ 2 | 1D20, +14 |
| Sentidos | 1 + 6 ÷ 2 | 4D20, maior, +14 |
| Pontaria | 1 + 6 ÷ 2 | 4D20, maior, +14 |
| Social | 1 + 1 ÷ 2 | 1D20, +14 |
| Vigor | 1 + 3 ÷ 2 | 2D20, maior, +14 |
| Vontade | 1 + 3 ÷ 2 | 2D20, maior, +14 |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 14 | 24 |
| Esquivar | 24 + 6 | 30 |
| Bloquear | 24 + 3 | 27 |
| Resistir | 24 + 3 | 27 |
| Resistência a Físico | Colete de Kevlar 3 | 3 |
| Resistência a Balístico | Colete de Kevlar 3 | 3 |
| Resistência a Explosão | Antibombas 6 | 6 |
| Resistência a Químico | Hazmat 6 | 6 |
| Golpe de 70 Físico | 70 − 3 | 67 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 14 × 1,5 | 31 |
| DT de Intelecto | 10 + 14 + 6 × 2 | 36 |
| DT de Força | 10 + 14 + 1 × 2 | 26 |
| DT de Destreza | 10 + 14 + 6 × 2 | 36 |
| DT de Social | 10 + 14 + 1 × 2 | 26 |
| Pontuação Corporal e soco | 1 + 3 = 4 | 1D4 Físico[Impacto] |
| Iniciativa | Destreza 6 | 6D6 |
| Iniciativa, dados que pode rerolar | Sentidos 6, com 6 dados | 6 |
| Deslocamento | Destreza 6: 10 m | 10 m |
| Área de Percepção | Sentidos 6 | alcance longínquo |
| Descanso: Energia curto, médio, longo | unidade 2 + 14 = 16; × 2, 4 e 8, até o máximo de 116 | 32, 64, 116 |
| Descanso: Vida médio, longo | unidade 3 × 3 + 14 = 23; × 1 e 3, até o máximo de 81 | 23, 69 |
| Limite de amplificadores | 3 ÷ 2 + 1 | 2 |
| Limite de Traumas | 3 − 1 (Experimento) | 2 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 1 × 5 + 12 da mochila + 4 dos Compartimentos Extras | 21 |
| Peso usado | soma da tabela de itens | 15,4 |
| Custo dos itens | soma da tabela de itens | D$ 15900 |
| Patente | Prestígio 50 | Operações Especiais: 3 empilhamentos, 10 vagas, salário D$ 5000, crédito Exclusivo |
| Bônus monetário se entrasse agora | 50 × 500 × 4 | D$ 100000 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Metralhadora: teste | Pontaria: 4 dados + 1 da Mira Laser; valor fixo 14 + 6 da Mira Dot | 5D20, maior, +20 |
| Metralhadora: dano | 1D12 da base + 3D12 do Calibre | 4D12 Explosão |
| Metralhadora: mínimo, média e crítico | crítico maximiza os dados | 4, 26 e 48 |
| Metralhadora: dano furtivo a mais | Igual em todos os Níveis | 1D6 Explosão |
| Metralhadora: resistência ignorada | 3 × 6 da Perfurante + 6 do Tiro Limpo | 24 |
| Metralhadora: Corroído | DT de Intelecto 36 + 2 | DT 38, 1D12 por acúmulo |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Memória Perfeita: custo e dados guardados | 6 ÷ 2 + 1; Intelecto | 4 E, 6D20 |
| Descarga Elétrica: dano e DT | Intelecto em D4 | 6D4 Químico[Elétrico], DT 36 |
| Pane: DT | DT de Intelecto | 36 |
| Colapso: Fraqueza e DT | 6 + 1; DT de Intelecto | 7, DT 36 |
| Estática: DT | DT de Intelecto | 36 |
| Interferência Calculada: soma à Defesa do aliado | 6 ÷ 2 | 3 |
| Evasão: reduz | 6 + 14 ÷ 2 | 13 |
| Reforço: resistência a mais numa proteção | 6 ÷ 2 | 3 |

## ART-20: Experimento Artificial, Nível 20

Fragmentos dobrados pela Anomalia, com o Módulo I usando os números do Módulo Zero, e Anomalia Biológica disponível.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 2 | 3 | 1 | 1 | 1 | 2 | 2 | 1 | 2 | 1 |
| Ficha pronta | 6 | 6 | 3 | 3 | 2 | 6 | 4 | 4 | 6 | 4 |

- **Prestígio:** 70
- **Maestria:** Antecipar
- **Classe ou Arquétipo/Subclasse:** Anomalia, Colapso, Descarga Elétrica, Pane, Estática, Interferência Calculada, Física Aplicada, Segunda Chance, Eclético, Dedução
- **Gerais:** Evasão, Inabalável, Ataque Duplo, Sangue Frio, Reposicionar, Resistir à Dor
- **Outra classe ou outro arquétipo:** Reforço, Sobrecarregar, Couro Grosso, Olho Clínico
- **Fragmentos:** Módulo I, Na carne: Dano (sem tipo) e Proteção (Defesa); Módulo II, Na carne: Proteção (RD) e Controle (Exposto); Módulo III, Na carne: Vitalidade e Fenômeno

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Balestra | 1 | Potência 3, Calibre 3, Mira Dot 3, Mira Laser 1, Alcance 2 | 12 | 750 + 10 × 500 = D$ 5750 | 1,5 + 12 × 0,2 = 3,9 |
| Virotes | 2 | Instável 3, Congelante 3 | 6 | 130 + 6 × 100 = D$ 730 | 1 + 6 × 0,2 = 2,2 |
| Colete de Kevlar | 1 | Blindada 3 | 3 | 1500 + 2 × 500 = D$ 2500 | 2 + 3 × 0,5 = 3,5 |
| Mochila Mediana | 1 |  | 0 | D$ 750 | vestida, não conta |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 30 + 6 × 3 + 20 × (2 + 3) + 24 do fragmento | 172 |
| Machucado | menos de 86 | com 85 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 172 | 172, 258 e 344 |
| Energia máxima sem fragmentos | 20 + 6 × 2 + 20 × (4 + 2) | 152 |
| Energia máxima | 152 − 2 × 18 (Módulo I) − 2 × 13 (Módulo II) − 2 × 10 (Módulo III) | 70 |
| Anomalia Biológica | fragmentos tiram 82; metade de 152 é 76 | pode ativar |
| Piso da Energia máxima | 20 ÷ 2 + 1 | 11 |
| Limite de gasto | 2 + 20 | 22 |
| Faixa de Energia negativa | 2 + 20 | 22 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 6 ÷ 2 | 4D20, maior, +20 |
| Intelecto | 1 + 6 ÷ 2 | 4D20, maior, +20 |
| Força | 1 + 3 ÷ 2 | 2D20, maior, +20 |
| Medicina | 1 + 3 ÷ 2 | 2D20, maior, +20 |
| Luta | 1 + 2 ÷ 2 | 2D20, maior, +20 |
| Sentidos | 1 + 6 ÷ 2 | 4D20, maior, +20 |
| Pontaria | 1 + 4 ÷ 2 | 3D20, maior, +20 |
| Social | 1 + 4 ÷ 2 | 3D20, maior, +20 |
| Vigor | 1 + 6 ÷ 2 | 4D20, maior, +20 |
| Vontade | 1 + 4 ÷ 2 | 3D20, maior, +20 |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 20 + fragmento 4 | 34 |
| Esquivar | 34 + 6 | 40 |
| Bloquear | 34 + 6 | 40 |
| Resistir | 34 + 4 | 38 |
| Resistência a dano | fragmento 7 | 7 |
| Resistência a Físico | Colete de Kevlar 3 + 6 | 9 |
| Resistência a Balístico | Colete de Kevlar 3 + 6 | 9 |
| Golpe de 130 Explosão | 130 − 0 − 7 da resistência a dano | 123 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 20 × 1,5 | 40 |
| DT de Intelecto | 10 + 20 + 6 × 2 | 42 |
| DT de Força | 10 + 20 + 3 × 2 | 36 |
| DT de Destreza | 10 + 20 + 6 × 2 | 42 |
| DT de Social | 10 + 20 + 4 × 2 | 38 |
| DT do Dom de Controle | 40 + 10 | 50 |
| Pontuação Corporal e soco | 3 + 6 = 9 | 1D8 Físico[Impacto] |
| Iniciativa | Destreza 6 | 6D6 |
| Iniciativa, dados que pode rerolar | Sentidos 6, com 6 dados | 6 |
| Deslocamento | Destreza 6: 10 m | 10 m |
| Área de Percepção | Sentidos 6 | alcance longínquo |
| Descanso: Energia curto, médio, longo | unidade 2 + 20 = 22; × 2, 4 e 8, até o máximo de 70 | 44, 70, 70 |
| Descanso: Vida médio, longo | unidade 6 × 3 + 20 = 38; × 1 e 3, até o máximo de 172 | 38, 114 |
| Limite de amplificadores | 4 ÷ 2 + 1 | 3 |
| Limite de Traumas | 4 − 1 (Experimento) | 3 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 3 × 5 + 6 da mochila | 21 |
| Peso usado | soma da tabela de itens | 11,8 |
| Custo dos itens | soma da tabela de itens | D$ 10460 |
| Patente | Prestígio 70 | Líder Operacional: 3 empilhamentos, 12 vagas, salário D$ 6000, crédito Irrestrito |
| Bônus monetário se entrasse agora | 70 × 500 × 4,5 | D$ 157500 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Balestra: teste | Pontaria: 3 dados + 1 da Mira Laser; valor fixo 20 + 6 da Mira Dot | 4D20, maior, +26 |
| Balestra: dano | 1D12 da base, 2 degraus acima + 3D8 do Calibre + 3 × 8 da Instável + 2D20 do fragmento | 1D12 + 3D8 + 24 Físico[Perfuração] + 2D20 sem tipo |
| Balestra: mínimo, média e crítico | crítico maximiza os dados | 30, 65 e 100 |
| Balestra: dano furtivo a mais | Igual em todos os Níveis | 1D6 Físico[Perfuração] |
| Balestra: Enrijecido | DT de Intelecto 42 + 5 | DT 47, 1 turno |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Memória Perfeita: custo e dados guardados | 6 ÷ 2 + 1; Intelecto | 4 E, 6D20 |
| Colapso: Fraqueza e DT | 6 + 1; DT de Intelecto | 7, DT 42 |
| Descarga Elétrica: dano e DT | Intelecto em D4 | 6D4 Químico[Elétrico], DT 42 |
| Pane: DT | DT de Intelecto | 42 |
| Estática: DT | DT de Intelecto | 42 |
| Interferência Calculada: soma à Defesa do aliado | 6 ÷ 2 | 3 |
| Evasão: reduz | 6 + 20 ÷ 2 | 16 |
| Sangue Frio: perde de Vida | 2 + 20 | 22 |
| Reposicionar: move até | 6 ÷ 2 | 3 m |
| Resistir à Dor: resistência a dano; Machucado | 6; 6 × 2, por 6 turnos | 6; 12 |
| Reforço: resistência a mais numa proteção | 6 ÷ 2 | 3 |
| Couro Grosso: reduz | 6 + 20 ÷ 2 | 16 |

### Fragmentos

| Número | Conta | Resultado |
| --- | --- | --- |
| Dano (sem tipo), Módulo I | números do Módulo Zero | 2D20 |
| Proteção (Defesa), Módulo I | números do Módulo Zero | +4 de Defesa |
| Proteção (RD), Módulo II | números do Módulo I | resistência a dano 7 |
| Vitalidade, Módulo III | números do Módulo II | +24 de Vida |
| Fenômeno, Módulo III | números do Módulo II | 24 m, até o fim da cena |

### Em Anomalia Biológica

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 34 + 1 da Proteção RD Desperta − 2 do Exposto | 33 |
| Resistência a dano | 7 + 1 da Proteção Defesa Desperta | 8 |
| Dano do fragmento | Desperto | 3D20 |
| Teste de Vigor | 4 − 1 da Anomalia + 1 da Vitalidade | 4D20, maior, +20 |
| Teste de Vontade | 3 − 1 da Anomalia | 2D20, maior, +20 |
| Energia máxima | o custo não muda | 70 |

## HIB-00: Experimento Híbrido, Nível 0

Escudo que soma com o colete e Transfusão no Nível 0.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 2 | 1 | 1 | 2 | 1 | 2 | 1 | 1 | 3 | 2 |
| Ficha pronta | 2 | 1 | 1 | 2 | 1 | 2 | 1 | 1 | 3 | 2 |

- **Prestígio:** 0
- **Classe ou Arquétipo/Subclasse:** Exoesqueleto
- **Gerais:** Primeiros Socorros, Resistir à Dor

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Pistola | 1 |  | 0 | D$ 500 | 1 |
| 9mm | 1 |  | 0 | D$ 100 | 0,5 |
| Escudo Médio | 1 |  | 0 | D$ 750 | 2 |
| Colete Leve | 1 |  | 0 | D$ 500 | 0,5 |
| Gel Cicatrizante | 1 |  | 0 | D$ 250 | 0,5 |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 40 + 3 × 3 + 0 × (3 + 1) | 49 |
| Machucado | menos de 24,5 | com 24 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 49 | 49, 74 e 98 |
| Energia máxima | 15 + 2 × 2 + 0 × (3 + 0) | 19 |
| Piso da Energia máxima | 0 ÷ 2 + 1 | 1 |
| Limite de gasto | 2 + 0 | 2 |
| Faixa de Energia negativa | 2 + 0 | 2 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 2 ÷ 2 | 2D20, maior |
| Intelecto | 1 + 1 ÷ 2 | 1D20 |
| Força | 1 + 1 ÷ 2 | 1D20 |
| Medicina | 1 + 2 ÷ 2 | 2D20, maior |
| Luta | 1 + 1 ÷ 2 | 1D20 |
| Sentidos | 1 + 2 ÷ 2 | 2D20, maior |
| Pontaria | 1 + 1 ÷ 2 | 1D20 |
| Social | 1 + 1 ÷ 2 | 1D20 |
| Vigor | 1 + 3 ÷ 2 | 2D20, maior |
| Vontade | 1 + 2 ÷ 2 | 2D20, maior |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 0 | 10 |
| Esquivar | 10 + 2 | 12 |
| Bloquear | 10 + 3 | 13 |
| Resistir | 10 + 2 | 12 |
| Resistência a Físico | Escudo Médio 2 + Colete Leve 2 | 4 |
| Resistência a Balístico | Escudo Médio 2 | 2 |
| Golpe de 18 Balístico | 18 − 2 | 16 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 0 × 1,5 | 10 |
| DT de Intelecto | 10 + 0 + 1 × 2 | 12 |
| DT de Força | 10 + 0 + 1 × 2 | 12 |
| DT de Destreza | 10 + 0 + 2 × 2 | 14 |
| DT de Social | 10 + 0 + 1 × 2 | 12 |
| Pontuação Corporal e soco | 1 + 3 = 4 | 1D4 Físico[Impacto] |
| Iniciativa | Destreza 2 | 2D6 |
| Iniciativa, dados que pode rerolar | Sentidos 2, com 2 dados | 2 |
| Deslocamento | Destreza 2: 9 m | 9 m |
| Área de Percepção | Sentidos 2 | alcance médio |
| Descanso: Energia curto, médio, longo | unidade 2 + 0 = 2; × 2, 4 e 8, até o máximo de 19 | 4, 8, 16 |
| Descanso: Vida médio, longo | unidade 3 × 3 + 0 = 9; × 1 e 3, até o máximo de 49 | 9, 27 |
| Limite de amplificadores | 2 ÷ 2 + 1 | 2 |
| Limite de Traumas | 2 − 1 (Experimento) | 1 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 1 × 5 | 5 |
| Peso usado | soma da tabela de itens | 4,5 |
| Custo dos itens | soma da tabela de itens | D$ 2100 |
| Patente | Prestígio 0 | Agente: 1 empilhamento, 2 vagas, salário D$ 1000, crédito Baixo |
| Dinheiro inicial, com 4D4 = 9 | 1000 + 9 × 250 | D$ 3250 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Pistola: teste | Pontaria: 1 dado; valor fixo 0 | 1D20 |
| Pistola: dano | 1D6 da base | 1D6 Balístico |
| Pistola: mínimo, média e crítico | crítico maximiza os dados | 1, 3,5 e 6 |
| Pistola: dano furtivo a mais | Igual em todos os Níveis | 1D6 Balístico |
| Escudo Médio: golpe sem Combativo | Um degrau abaixo da base e sem Força | 2D3 Físico[Impacto] |

### Cura

| Número | Conta | Resultado |
| --- | --- | --- |
| Gel Cicatrizante | 3D6 | 3D6; crítico 18 |
| Gel Cicatrizante com Primeiros Socorros | 3D6 + 2 dos Primeiros Socorros | 3D6 + 2; crítico 20 |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Transfusão: perde até, e o aliado recupera | 3 × 2 + 0; o dobro | 6 e 12 |
| Exoesqueleto: resistência a Físico e Balístico | 3 + 2 | 5 |
| Resistir à Dor: resistência a dano; Machucado | 3; 3 × 2, por 3 turnos | 3; 6 |

## HIB-07: Experimento Híbrido, Nível 7

Maestria no Nível 7, par de Leves com metade do dano em outro tipo e proteção só contra Químico.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 2 | 1 | 1 | 2 | 1 | 2 | 1 | 2 | 3 | 1 |
| Ficha pronta | 3 | 1 | 2 | 4 | 1 | 3 | 1 | 2 | 6 | 1 |

- **Prestígio:** 24
- **Maestria:** De Pé
- **Classe ou Arquétipo/Subclasse:** Exoesqueleto, Conexão Bizarra, Enxerto, Fluido Medicinal, Mutável
- **Gerais:** Primeiros Socorros, Evasão
- **Outra classe ou outro arquétipo:** Autopreservação

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Leve | 1 | Akimbo 1, Galvânica 2, Reforçada 2, Letal 2, Tática 1 | 8 | 500 × 2 + 6 × 750 = D$ 5500 | 1 × 2 + 7 × 0,2 = 3,4 |
| Roupa Anti-Químico | 1 | Revestida 2, Hazmat 2 | 4 | 2500 + 4 × 500 = D$ 4500 | 2 + 4 × 0,2 = 2,8 |
| Pomada Médica | 2 |  | 0 | D$ 500 | 1 |
| Fones de Ruído Branco | 1 |  | 0 | D$ 300 | 0,2 |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 40 + 6 × 3 + 7 × (3 + 3) | 100 |
| Machucado | menos de 50 | com 49 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 100 | 100, 150 e 200 |
| Energia máxima | 15 + 3 × 2 + 7 × (3 + 1) | 49 |
| Piso da Energia máxima | 7 ÷ 2 + 1 | 4 |
| Limite de gasto | 2 + 7 | 9 |
| Faixa de Energia negativa | 2 + 7 | 9 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 3 ÷ 2 | 2D20, maior, +7 |
| Intelecto | 1 + 1 ÷ 2 | 1D20, +7 |
| Força | 1 + 2 ÷ 2 | 2D20, maior, +7 |
| Medicina | 1 + 4 ÷ 2 | 3D20, maior, +7 |
| Luta | 1 + 1 ÷ 2 | 1D20, +7 |
| Sentidos | 1 + 3 ÷ 2 | 2D20, maior, +7 |
| Pontaria | 1 + 1 ÷ 2 | 1D20, +7 |
| Social | 1 + 2 ÷ 2 | 2D20, maior, +7 |
| Vigor | 1 + 6 ÷ 2 | 4D20, maior, +7 |
| Vontade | 1 + 1 ÷ 2 | 1D20, +7 |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 7 | 17 |
| Esquivar | 17 + 3 | 20 |
| Bloquear | 17 + 6 | 23 |
| Resistir | 17 + 1 | 18 |
| Defesa enquanto Machucado | 17 + 1 da Autopreservação | 18 |
| Resistência a Químico | Roupa Anti-Químico 4 + 2 + Hazmat 4 | 10 |
| Resistência Mental | Fones 2 | 2 |
| Golpe de 50 Químico | 50 − 10 | 40 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 7 × 1,5 | 20 |
| DT de Intelecto | 10 + 7 + 1 × 2 | 19 |
| DT de Força | 10 + 7 + 2 × 2 | 21 |
| DT de Destreza | 10 + 7 + 3 × 2 | 23 |
| DT de Social | 10 + 7 + 2 × 2 | 21 |
| Pontuação Corporal e soco | 2 + 6 = 8 | 1D8 Físico[Impacto] |
| Iniciativa | Destreza 3 + 1 da Tática | 4D6 |
| Iniciativa, dados que pode rerolar | Sentidos 3, com 4 dados | 3 |
| Deslocamento | Destreza 3: 9 m | 9 m |
| Área de Percepção | Sentidos 3 | alcance longo |
| Descanso: Energia curto, médio, longo | unidade 2 + 7 = 9; × 2, 4 e 8, até o máximo de 49 | 18, 36, 49 |
| Descanso: Vida médio, longo | unidade 6 × 3 + 7 = 25; × 1 e 3, até o máximo de 100 | 25, 75 |
| Limite de amplificadores | 1 ÷ 2 + 1 | 1 |
| Limite de Traumas | 1 − 1 (Experimento) | 0 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 2 × 5 | 10 |
| Peso usado | soma da tabela de itens | 8,4 |
| Custo dos itens | soma da tabela de itens | D$ 11300 |
| Patente | Prestígio 24 | Força Tarefa: 2 empilhamentos, 8 vagas, salário D$ 3600, crédito Elevado |
| Bônus monetário se entrasse agora | 24 × 500 × 3 | D$ 36000 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Leve (par): teste | Luta: 1 dado; valor fixo 7 | 1D20, +7 |
| Leve (par): dano | 4D3 da base do par + 2D3 da Reforçada + 2 × 6 da Letal + 3 de Destreza | 6D3 + 15 Físico |
| Leve (par): mínimo, média e crítico | crítico maximiza os dados | 21, 27 e 33 |
| Leve (par): crítico dividido pela Galvânica | 33 ÷ 2 para baixo no tipo novo | 16 Químico[Elétrico] e 17 Físico |
| Leve (par): dano furtivo a mais | Igual em todos os Níveis | 1D6 Físico |

### Cura

| Número | Conta | Resultado |
| --- | --- | --- |
| Pomada Médica | 3D8 + 4 | 3D8 + 4; crítico 28 |
| Pomada Médica com Fluido Medicinal e Primeiros Socorros | 3D10 + 4 + 4 dos Primeiros Socorros | 3D10 + 8; crítico 38 |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Transfusão: perde até, e o aliado recupera | 6 × 2 + 7; o dobro | 19 e 38 |
| Exoesqueleto: resistência a Físico e Balístico | 6 + 2 | 8 |
| Mutável: resistência e Fraqueza da mutação de Corpo | 6 × 2 | 12 |
| Evasão: reduz | 3 + 7 ÷ 2 | 6 |

## HIB-14: Experimento Híbrido, Nível 14

Colete forjado: sai de graça e paga o dobro nas modificações. Exótica com condição de fábrica.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 2 | 1 | 1 | 2 | 1 | 2 | 1 | 1 | 3 | 2 |
| Ficha pronta | 6 | 3 | 3 | 5 | 1 | 4 | 1 | 4 | 6 | 4 |

- **Prestígio:** 50
- **Classe ou Arquétipo/Subclasse:** Fluido Medicinal, Mutável, Exoesqueleto, Enxerto, Competente, Socorro Imediato, Conexão Bizarra
- **Gerais:** Primeiros Socorros, Carregar Ferido, Evasão, Inabalável, Resistir à Dor, Guarda
- **Outra classe ou outro arquétipo:** Autopreservação, Análise Tática
- **Fragmentos:** Módulo IV, Forjado: Vitalidade

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Lança-Chamas | 1 | Faz Parte 2, Potência 3, Calibre 3, Mira Dot 2 | 10 | 3000 + 8 × 500 = D$ 7000 | 4 + 10 × 0,2 = 6 |
| Tanque de Propano | 1 | Pólvora Densa 2 | 2 | 500 + 2 × 100 = D$ 700 | 1 + 2 × 0,2 = 1,4 |
| Colete Tático (forjado) | 1 | Ajustada 3, Antibombas 2 | 5 | sai de graça + 4 × 1000 = D$ 4000 | 1 + 5 × 0,2 = 2 |
| Reanimador | 1 |  | 0 | D$ 1750 | 3 |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 40 + 6 × 3 + 14 × (3 + 3) + 12 do fragmento | 154 |
| Machucado | menos de 77 | com 76 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 154 | 154, 231 e 308 |
| Energia máxima sem fragmentos | 15 + 6 × 2 + 14 × (3 + 2) | 97 |
| Energia máxima | 97 − 7 (Módulo IV) | 90 |
| Anomalia Biológica | fragmentos tiram 7; metade de 97 é 48,5 | não pode ativar |
| Piso da Energia máxima | 14 ÷ 2 + 1 | 8 |
| Limite de gasto | 2 + 14 | 16 |
| Faixa de Energia negativa | 2 + 14 | 16 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 6 ÷ 2 | 4D20, maior, +14 |
| Intelecto | 1 + 3 ÷ 2 | 2D20, maior, +14 |
| Força | 1 + 3 ÷ 2 | 2D20, maior, +14 |
| Medicina | 1 + 5 ÷ 2 | 3D20, maior, +14 |
| Luta | 1 + 1 ÷ 2 | 1D20, +14 |
| Sentidos | 1 + 4 ÷ 2 | 3D20, maior, +14 |
| Pontaria | 1 + 1 ÷ 2 | 1D20, +14 |
| Social | 1 + 4 ÷ 2 | 3D20, maior, +14 |
| Vigor | 1 + 6 ÷ 2 | 4D20, maior, +14 |
| Vontade | 1 + 4 ÷ 2 | 3D20, maior, +14 |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 14 + Ajustada 2 | 26 |
| Esquivar | 26 + 6 | 32 |
| Bloquear | 26 + 6 | 32 |
| Resistir | 26 + 4 | 30 |
| Defesa enquanto Machucado | 26 + 4 da Autopreservação | 30 |
| Resistência a Físico | Colete Tático 3 | 3 |
| Resistência a Explosão | Antibombas 4 | 4 |
| Golpe de 75 Balístico | 75 − 0 | 75 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 14 × 1,5 | 31 |
| DT de Intelecto | 10 + 14 + 3 × 2 | 30 |
| DT de Força | 10 + 14 + 3 × 2 | 30 |
| DT de Destreza | 10 + 14 + 6 × 2 | 36 |
| DT de Social | 10 + 14 + 4 × 2 | 32 |
| Pontuação Corporal e soco | 3 + 6 = 9 | 1D8 Físico[Impacto] |
| Iniciativa | Destreza 6 | 6D6 |
| Iniciativa, dados que pode rerolar | Sentidos 4, com 6 dados | 4 |
| Deslocamento | Destreza 6: 10 m | 10 m |
| Área de Percepção | Sentidos 4 | alcance longo |
| Descanso: Energia curto, médio, longo | unidade 2 + 14 = 16; × 2, 4 e 8, até o máximo de 90 | 32, 64, 90 |
| Descanso: Vida médio, longo | unidade 6 × 3 + 14 = 32; × 1 e 3, até o máximo de 154 | 32, 96 |
| Limite de amplificadores | 4 ÷ 2 + 1 | 3 |
| Limite de Traumas | 4 − 1 (Experimento) | 3 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 3 × 5 | 15 |
| Peso usado | soma da tabela de itens | 12,4 |
| Custo dos itens | soma da tabela de itens | D$ 13450 |
| Patente | Prestígio 50 | Operações Especiais: 3 empilhamentos, 10 vagas, salário D$ 5000, crédito Exclusivo |
| Bônus monetário se entrasse agora | 50 × 500 × 4 | D$ 100000 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Lança-Chamas: teste | Pontaria: 1 dado; valor fixo 14 + 4 da Mira Dot | 1D20, +18 |
| Lança-Chamas: dano | 2D10 da base, 2 degraus acima + 3D6 do Calibre + 2 × 6 da Pólvora Densa | 2D10 + 3D6 + 12 Químico[Fogo] |
| Lança-Chamas: mínimo, média e crítico | crítico maximiza os dados | 17, 33,5 e 50 |
| Lança-Chamas: dano furtivo a mais | Igual em todos os Níveis | 1D6 Químico[Fogo] |
| Lança-Chamas: Em Chamas | DT de Intelecto 30 + 0 | DT 30, 1D6 por acúmulo |

### Cura

| Número | Conta | Resultado |
| --- | --- | --- |
| Reanimador | 6D10 + 5 × 2 | 6D10 + 10; crítico 70 |
| Reanimador com Fluido Medicinal e Competente e Primeiros Socorros | 6D12 + 10 + 10 do Competente + 5 dos Primeiros Socorros | 6D12 + 25; crítico 97 |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Transfusão: perde até, e o aliado recupera | 6 × 2 + 14; o dobro | 26 e 52 |
| Mutável: resistência e Fraqueza da mutação de Corpo | 6 × 2 | 12 |
| Exoesqueleto: resistência a Físico e Balístico | 6 + 2 | 8 |
| Evasão: reduz | 6 + 14 ÷ 2 | 13 |
| Resistir à Dor: resistência a dano; Machucado | 6; 6 × 2, por 6 turnos | 6; 12 |
| Análise Tática: duração | Intelecto | 3 turnos |

### Fragmentos

| Número | Conta | Resultado |
| --- | --- | --- |
| Vitalidade, Módulo IV | números do Módulo IV | +12 de Vida |

## HIB-20: Experimento Híbrido, Nível 20

Resistência a dano de duas fontes, armadura e barreira juntas (−2 dados em Destreza) e golpe que para quase todo na proteção.

|  | DES | INT | FOR | MED | LUT | SEN | PON | SOC | VIG | VON |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Criação | 2 | 1 | 1 | 2 | 1 | 2 | 1 | 1 | 3 | 2 |
| Ficha pronta | 6 | 4 | 3 | 6 | 1 | 5 | 1 | 6 | 6 | 6 |

- **Prestígio:** 70
- **Maestria:** Casca Grossa
- **Classe ou Arquétipo/Subclasse:** Exoesqueleto, Conexão Bizarra, Enxerto, Fluido Medicinal, Mutável, Competente, Socorro Imediato, Motivação, Marcar Alvo, Incentivo
- **Gerais:** Primeiros Socorros, Resistir à Dor, Evasão, Guarda, Inabalável, Último Esforço
- **Outra classe ou outro arquétipo:** Autopreservação, Couro Grosso, Recuar!, Resposta Rápida
- **Fragmentos:** Módulo VI, Na carne: Proteção (RD)

| Item | Qtd. | Modificações | Vagas | Custo de cada | Peso de cada |
| --- | --- | --- | --- | --- | --- |
| Escudo-Barreira Móvel | 1 | Blindada 3, Combativo 1, Arremesso 2, Espinhos 3, Letal 3 | 12 | 1750 + 11 × 500 = D$ 7250 | 4 + 3 × 0,5 + 9 × 0,2 = 7,3 |
| Armadura Pesada | 1 | Blindada 3, Hazmat 3, Antibombas 3, Sintonizador Neural 2 | 11 | 3000 + 10 × 500 = D$ 8000 | 4 + 3 × 0,5 + 8 × 0,2 = 7,1 |
| Mochila Pequena | 1 |  | 0 | D$ 300 | vestida, não conta |
| Kit Médico | 1 |  | 0 | D$ 1000 | 2 |

### Vida e Energia

| Número | Conta | Resultado |
| --- | --- | --- |
| Vida máxima | 40 + 6 × 3 + 20 × (3 + 3) | 178 |
| Machucado | menos de 89 | com 88 ou menos |
| Lesão Leve, Grave e Mortal | golpe de 1×, 1,5× e 2× 178 | 178, 267 e 356 |
| Energia máxima sem fragmentos | 15 + 6 × 2 + 20 × (3 + 2) | 127 |
| Energia máxima | 127 − 3 (Módulo VI) | 124 |
| Anomalia Biológica | fragmentos tiram 3; metade de 127 é 63,5 | não pode ativar |
| Piso da Energia máxima | 20 ÷ 2 + 1 | 11 |
| Limite de gasto | 2 + 20 | 22 |
| Faixa de Energia negativa | 2 + 20 | 22 |

### Testes

| Número | Conta | Resultado |
| --- | --- | --- |
| Destreza | 1 + 6 ÷ 2 − 1 do Escudo-Barreira − 1 da Armadura Pesada | 2D20, maior, +20 |
| Intelecto | 1 + 4 ÷ 2 | 3D20, maior, +20 |
| Força | 1 + 3 ÷ 2 | 2D20, maior, +20 |
| Medicina | 1 + 6 ÷ 2 | 4D20, maior, +20 |
| Luta | 1 + 1 ÷ 2 | 1D20, +20 |
| Sentidos | 1 + 5 ÷ 2 | 3D20, maior, +20 |
| Pontaria | 1 + 1 ÷ 2 | 1D20, +20 |
| Social | 1 + 6 ÷ 2 | 4D20, maior, +20 |
| Vigor | 1 + 6 ÷ 2 | 4D20, maior, +20 |
| Vontade | 1 + 6 ÷ 2 | 4D20, maior, +20 |

### Defesa e reações

| Número | Conta | Resultado |
| --- | --- | --- |
| Defesa | 10 + 20 | 30 |
| Esquivar | 30 + 6 − 2 da Armadura Pesada | 34 |
| Bloquear | 30 + 6 | 36 |
| Resistir | 30 + 6 + Sintonizador 2 | 38 |
| Defesa enquanto Machucado | 30 + 6 da Autopreservação | 36 |
| Resistência a dano | Casca Grossa 6 + fragmento 2 | 8 |
| Resistência a Físico | Escudo-Barreira Móvel 5 + 6 + Armadura Pesada 6 + 6 | 23 |
| Resistência a Balístico | Escudo-Barreira Móvel 5 + 6 + Armadura Pesada 6 + 6 | 23 |
| Resistência a Explosão | Antibombas 6 | 6 |
| Resistência a Químico | Hazmat 6 | 6 |
| Golpe de 150 Balístico | 150 − 23 − 8 da resistência a dano | 119 |

### DTs e corpo

| Número | Conta | Resultado |
| --- | --- | --- |
| DT de personagem | 10 + 20 × 1,5 | 40 |
| DT de Intelecto | 10 + 20 + 4 × 2 | 38 |
| DT de Força | 10 + 20 + 3 × 2 | 36 |
| DT de Destreza | 10 + 20 + 6 × 2 | 42 |
| DT de Social | 10 + 20 + 6 × 2 | 42 |
| Pontuação Corporal e soco | 3 + 6 = 9 | 1D8 Físico[Impacto] |
| Iniciativa | Destreza 6 | 6D6 |
| Iniciativa, dados que pode rerolar | Sentidos 5, com 6 dados | 5 |
| Deslocamento | Destreza 6: 10 m | 10 m |
| Área de Percepção | Sentidos 5 | alcance longínquo |
| Descanso: Energia curto, médio, longo | unidade 2 + 20 = 22; × 2, 4 e 8, até o máximo de 124 | 44, 88, 124 |
| Descanso: Vida médio, longo | unidade 6 × 3 + 20 = 38; × 1 e 3, até o máximo de 178 | 38, 114 |
| Limite de amplificadores | 6 ÷ 2 + 1 | 4 |
| Limite de Traumas | 6 − 1 (Experimento) | 5 |

### Inventário e carreira

| Número | Conta | Resultado |
| --- | --- | --- |
| Inventário máximo | 3 × 5 + 3 da mochila | 18 |
| Peso usado | soma da tabela de itens | 16,4 |
| Custo dos itens | soma da tabela de itens | D$ 16550 |
| Patente | Prestígio 70 | Líder Operacional: 3 empilhamentos, 12 vagas, salário D$ 6000, crédito Irrestrito |
| Bônus monetário se entrasse agora | 70 × 500 × 4,5 | D$ 157500 |

### Ataques

| Número | Conta | Resultado |
| --- | --- | --- |
| Escudo-Barreira Móvel: teste | Luta: 1 dado; valor fixo 20 | 1D20, +20 |
| Escudo-Barreira Móvel: dano | 2D8 da base + 3 × 8 da Letal + 3 de Força | 2D8 + 27 Físico[Impacto] |
| Escudo-Barreira Móvel: mínimo, média e crítico | crítico maximiza os dados | 29, 36 e 43 |
| Escudo-Barreira Móvel: dano furtivo a mais | Igual em todos os Níveis | 1D6 Físico[Impacto] |
| Espinhos | 1D4 por empilhamento | 3D4 Físico[Perfuração] |

### Cura

| Número | Conta | Resultado |
| --- | --- | --- |
| Kit Médico | 4D10 + 6 × 2 | 4D10 + 12; crítico 52 |
| Kit Médico com Fluido Medicinal e Competente e Primeiros Socorros | 4D12 + 12 + 12 do Competente + 6 dos Primeiros Socorros | 4D12 + 30; crítico 78 |

### Habilidades

| Número | Conta | Resultado |
| --- | --- | --- |
| Transfusão: perde até, e o aliado recupera | 6 × 2 + 20; o dobro | 32 e 64 |
| Exoesqueleto: resistência a Físico e Balístico | 6 + 2 | 8 |
| Mutável: resistência e Fraqueza da mutação de Corpo | 6 × 2 | 12 |
| Incentivo: repassa até | 6 × 2 | 12 E |
| Resistir à Dor: resistência a dano; Machucado | 6; 6 × 2, por 6 turnos | 6; 12 |
| Evasão: reduz | 6 + 20 ÷ 2 | 16 |
| Couro Grosso: reduz | 6 + 20 ÷ 2 | 16 |

### Fragmentos

| Número | Conta | Resultado |
| --- | --- | --- |
| Proteção (RD), Módulo VI | números do Módulo VI | resistência a dano 2 |
