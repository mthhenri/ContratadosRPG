# Verificação — m13-14, celular e computador

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md). Só banco local, com agentes
> inventados. Tudo foi feito pela tela, com a API de verdade, em 1920×1080 e em 360×800.

## As 24 fichas de prova

Um roteiro montou cada ficha do "Criar ficha" ao fim: Nível, classe, atributos, Maestria, habilidades, loja,
modificações, fragmentos, Amplificadores e lesões. Depois leu a ficha no banco e refez os números.

| Conferência | Resultado |
| --- | --- |
| Números esperados, com as 24 montadas no computador | 1.430 de 1.430 |
| Números esperados, com as 24 montadas no celular | 1.430 de 1.430 |
| Vida, Energia, Defesa, reações, resistências, testes e peso escritos na tela | iguais aos esperados nas 24, no computador |
| Contas abertas, em todas as abas | mais de 3.000 no computador e 167 no celular, em duas fichas; a soma das partes deu o total em todas |

## Um turno completo

Iniciativa com dados para rolar de novo, começo do turno, ataque com Golpe Crítico, dano, fim do turno e um golpe
recebido com Esquivar: 14 toques, os mesmos nos dois tamanhos, sem rolagem para o lado e sem botão menor que 44 px
entre os tocados no celular. A Energia, o gasto do turno e a Vida no banco batem com o que a tela mostrou.

## Duas pessoas e um minuto sem conexão

A dona no computador e o Mestre no celular, na mesma ficha.

| Situação | Resultado |
| --- | --- |
| Golpes de 40 e de 55 no mesmo instante | Vida de 188 para 93, nas duas telas |
| Um guarda uma arma e o outro gasta Energia, juntos | ficam as duas mudanças |
| Tamanho do que sai ao mudar a Vida | 134 bytes |
| API desligada: tirar 1 de Vida | a tela muda em 85 ms, sem resposta nenhuma |
| API desligada por 1 minuto, com mudanças nas duas telas | "Sem conexão. Guardado aqui"; ao voltar, nada se perdeu, sem recarregar |

## Tudo do livro cabe

- Os 108 itens, os 13 Amplificadores, os 8 Módulos e os 10 moldes, na mesma ficha.
- As 104 habilidades de escolha, somando as seis classes. As outras 12 são as iniciais, que a ficha já traz. O catálogo
  mostra o que a formação pode ter: o livro diz que arquétipo de outra classe nunca entra.
- Um ajuste de −10 na Vida máxima continuou lá depois de trocar classe, Nível, itens e fragmentos.

## O que só existe no computador

Um roteiro comparou os textos e botões visíveis nos dois tamanhos, tela a tela. Só some no celular:

1. a lista dos sete passos ao lado da criação, que vira "3/7" com uma barra;
2. o aviso "Rascunho neste aparelho" no alto da criação;
3. os nomes das abas e dos menus do alto, que viram ícones. Tema e Novidades ficam no menu da pessoa.

Nenhuma ação da ficha ou do turno falta no celular. A lista espera a aprovação do autor.

## Corrigido aqui

- O Deslocamento não aparecia na aba Rolagens. Agora está no cartão Turno, e abre a conta.
- "Resistência a Mental" virou "Resistência Mental", como no livro.
- Uma mochila com Compartimento sem item escolhido não aliviava nada e não dizia por quê. Agora avisa.
- Os dois ajustes vindos da m13-13: a Área de Amaldiçoado pelo Passado e os pontos do Treinamento e do Instrutor de
  Esquadrão, que a ficha guarda e a contagem mostra na conta.

## Análogo visual

Os campos novos usam o cartão Atributos, o passo Começo e a janela Origem que já existiam. Vistos nos dois tamanhos; no
celular, os dois campos de pontos herdados foram alinhados na mesma coluna. As abas da ficha também não rolam para o
lado em 960×1080 e 1366×768.

## Testes

Motor 5.0.0, 1.146. API, 1.706, mais 122 que pedem banco próprio e não rodaram. Site novo: ficha, 250; gravação, rotas e
serviços, 131. Os de `shared/ui` não foram repetidos, porque nada mudou ali desde a m13-13.

## Limites

- Só Chromium. O celular é o tamanho de tela e o toque emulados, não um aparelho.
- "Sem internet" é a API desligada: a rede do navegador continuou ligada.
