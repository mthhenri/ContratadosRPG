# m15-04-telas-do-mestre-e-do-jogador.spec.md

> Task 4 do milestone [`m15-campanhas.spec.md`](../backlog/m15-campanhas.spec.md).

## Objetivo

A campanha 5.0.0 ganha as telas de jogo: o Mestre acompanha o Esquadrão e abre qualquer ficha sem sair dela; o jogador
usa a própria ficha ali mesmo, com as rolagens da mesa ao lado.

## Entregáveis

1. **Tela do Mestre:** o Esquadrão em cartões (Vida, Energia, reações e estado), os últimos documentos revelados, a
   última página do Caderno e as rolagens ao lado. Tocar num agente abre a ficha dele numa janela que se arrasta.
2. **Tela do jogador:** a ficha dele inteira, com as rolagens ou o Esquadrão ao lado. Tocar em outro agente que ele pode
   ver mostra a ficha dele, só para ler.
3. **Tela estreita:** cada parte vira uma seção, escolhida no topo.
4. **Ações de cada ficha:** abrir completa, quem pode ver, duplicar, tirar da campanha e excluir.
5. **Rolar dados** do Mestre sem ficha, para a mesa ou só para ele.
6. **Criar agente** a partir da campanha, já ligado a ela.
7. **Prévia do jogador** com a ficha dele aberta, só para ler.

## Critérios de Aceite

1. Nenhuma linha do site atual muda.
2. O que o Mestre muda na ficha aparece para o jogador na hora, e o contrário também.
3. Quem perde o acesso a uma ficha deixa de vê-la sem recarregar.
4. Na prévia, nada muda nem rola em nome do jogador.
5. As telas funcionam nos quatro tamanhos, sem rolagem para o lado.

## Fora de Escopo

- Combate (m15-05 e m15-06).
- "Na Base/Em Missão", cenas e inventário do esquadrão (m15-07 em diante). O lugar delas é o centro da tela do Mestre.

## Decisões de implementação

- **A ficha é uma só.** `PartesFicha` é o miolo, usado pela página, pela campanha e pela janela do Mestre.
  `PROVEDORES_FICHA` reúne o que cada ficha aberta precisa ter só para ela.
- **Só leitura é da tela:** `FichaAgenteStore.abrir(id, true)` não deixa mudar nada, mesmo para quem poderia.
- **`MesaCampanha`** decide o que cabe na tela. A página cuida só das janelas e das ações.
- **Quem cria a partir da campanha** e não consegue ligar a ficha fica com ela solta, e pode ligar depois.

## Dependências

- [`m15-01`](m15-01-criar-convidar-entrar-e-ligar.spec.md), [`m15-03`](m15-03-caderno-quadro-e-espectador.spec.md).
