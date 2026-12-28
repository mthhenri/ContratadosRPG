# m13-13-criacao-de-agente.spec.md

> Task 13 do milestone [`m13-site-v5-e-ficha.spec.md`](../backlog/m13-site-v5-e-ficha.spec.md), passo 31 do plano.

## Objetivo

Quem cria um agente é levado passo a passo, do Nível 0 a qualquer Nível, e sai com uma ficha 5.0.0 pronta para jogar.

## Entregáveis

1. **Página `/fichas/nova`**, aberta pelo botão "Criar ficha" da lista, no lugar da janela de nome e classe.
2. **Começo:** do zero, num esquadrão que já joga ou com o Nível dito pelo Mestre. No esquadrão, o Nível e o Prestígio saem
   do que os colegas têm e do motivo da entrada. O que o antecessor deixou (pontos de atributo e dinheiro) entra aqui.
3. **Agente:** nome, imagem, cor, classe, arquétipo, atributo bônus de quem escolhe e a habilidade inicial.
4. **Atributos:** a distribuição da criação e, acima do Nível 0, a dos Níveis, cada uma com a sua contagem. A Maestria entra
   na segunda.
5. **Habilidades:** o que cada Nível dá e o que falta escolher, Personalidade, Maestria, Peculiaridade e Mutações.
6. **Origem:** Nome, Área e Cicatriz, com aparência e história.
7. **Dinheiro e equipamento:** rola os 4D4 ou recebe o que saiu na mesa, soma o Bônus Monetário e o herdado, guia o
   equipamento inicial (D$ 2.500 e 5 de peso) e deixa gastar o resto na loja e em modificações.
8. **Revisão:** os números do agente, o que ficou faltando, com um atalho para o passo, e o botão que cria.
9. **Resumo à vista** em todos os passos, com cada número abrindo a sua conta.
10. **Rascunho** guardado no aparelho, por pessoa: sair e voltar continua de onde parou, e dá para começar de novo.

## Critérios de Aceite

1. As contas são do motor e têm teste contra o livro: Nível, Prestígio, Patente, Bônus Monetário, Dinheiro Inicial e
   atributos.
2. A criação avisa e não proíbe: só o nome é obrigatório. Todo passo abre a qualquer hora.
3. Mudar o começo, a classe ou o Nível refaz o que depende deles sem apagar as escolhas nem o dinheiro já gasto.
4. Na criação, tirar um item ou uma modificação devolve o preço inteiro: nada saiu da base ainda.
5. A ficha nasce com a Vida e a Energia cheias, e a imagem sobe logo depois. Se a criação falha, o rascunho fica.
6. Nada de usar habilidade, rolar ou gastar item enquanto se cria.
7. Funciona por teclado e nos quatro tamanhos, sem rolagem para o lado.

## Fora de Escopo

- Criar a ficha dentro de uma campanha ou em nome de outra pessoa: M15.
- Civil: fora do núcleo do livro.
- Item de herança, Fragmentos e Amplificadores: entram pela ficha, depois de criada.
- Copiar uma ficha da 4.1.4: M14.

## Decisões de implementação

- **Análogo visual:** o guia de criação da 4.1.4 (cabeçalho, trilha de passos, corpo, resumo e barra de baixo), com as
  partes da ficha 5.0.0 dentro dos passos.
- **Uma ficha de verdade desde o começo:** o rascunho é uma `AgenteFichaDto` numa store própria, com a mesma interface da
  ficha aberta. Os componentes da ficha servem à criação sem cópia. As mudanças valem no navegador, sem API.
- **As escolhas da criação** (`AgenteCriacaoDto`) ficam só no rascunho. A ficha guarda o resultado, como sempre.
- **A janela rápida sai:** nome e classe seguidos de "Criar ficha" na revisão dão o mesmo resultado.
