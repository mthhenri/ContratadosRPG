# Verificação — m13-12, rolagens e reações

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md). Só banco local, com um agente
> inventado de Nível 12.

## Na tela, com a API de verdade

Os roteiros jogaram pela tela, leram o banco depois de cada passo e apagaram as fichas que criaram.

| Situação | Resultado |
| --- | --- |
| Começar o turno com Sangramento | a ficha manda rolar o dano dele uma vez; 10 de dano, passam 7 pela resistência |
| Combo de dois golpes | o ataque, o dano e o golpe seguinte vêm em sequência; a Fúria sobe de 5 para 6 no acerto |
| Terminar o turno | a condição perde um turno e o limite de gasto volta no próximo começo |
| Golpe de 200 com Metade e Resistente | 200 vira 50 e, com a resistência, passam 47; a Vida vai de 80 a 33 |
| A mesma ficha aberta em outra tela | mostra a Vida nova sem recarregar |
| Abrir a conta da Defesa dentro do golpe | a conta abre por cima e, ao fechar, o golpe continua preenchido |
| Teste com −1 dado e Segunda Chance | saem 6, 13 e 1; o 1 é descartado, vale o 6, e o teste passa |
| Habilidade da mesa de 3 E | a Energia desce 3 e o gasto do turno sobe 3 |
| Item com teste, montar Explosivo, consertar em campo, Dom de dano | cada um abre a sua janela, rola e muda só o que devia |
| Só com o teclado | abre o teste, rola e fecha; o foco vai para o resultado e, ao fechar, volta ao botão |

## Comparação com o análogo

Análogos: as partes Rolagens e Combos e a janela de rolagem da 4.1.4, os cartões de Em jogo e a lista do Inventário 5.0.0.
Mesmos dados desenhados, o total grande em vermelho, as ações à direita e os botões contornados. Mudou de propósito: a
janela anda um passo de cada vez e só mostra o que o agente tem e que serve ali. Vistos 1920×1080, 1366×768, 960×1080 e
360×800, sem rolagem para o lado.

Corrigido ao olhar: a Sucata aparecia como ataque e derrubava a aba, a margem de crítico era lida como "1 a 20", "Até o
fim da cena" aparecia em munição e em Itens Medicinais, o Nível de dois dígitos saía cortado no celular, e o foco do teclado se perdia ao rolar.

## Testes

- Motor da 5.0.0: 1.127. As 24 fichas de prova seguem iguais, com 1.430 números.
- API: 1.706 (122 pedem banco e são puladas nesta suíte).
- Site novo: 1.024. Lint e tipos sem erro. A 4.1.4 não mudou.

## O que ficou de fora

- O turno completo com duas pessoas na mesma ficha, dois golpes ao mesmo tempo e 1 minuto sem internet: m13-14.
- Mandar a rolagem para a campanha e aplicar o golpe na ficha de outra pessoa: M15.
