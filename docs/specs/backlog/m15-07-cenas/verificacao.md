# Verificação da m15-07

Relatório parcial: a tarefa foi pausada antes do fecho.

## Testes

- `frontend-v5`, `modules/cena`, `modules/campanha` e as rotas: 160 passando, em 27 arquivos.
- `shared` (`motor` e `v5/cena`): 25 passando. `backend` (`cena`): 91 passando e 1 pulado.
- Tipos e lint do `frontend-v5` limpos.

## Na aplicação real

Mestre, dois jogadores e um espectador, com a API e o banco locais, em 1920×1080, 1366×768, 960×1080 e 360×800. O análogo foi
a tela de cenas do site atual.

| O que | Resultado |
| --- | --- |
| Planejar, ordenar, abrir, trocar de tipo e encerrar | Certo. O jogador é levado à cena e volta à espera |
| Resistência com Iniciativa; Investigação sem | Certo |
| Investigação: anexar, ordenar, revelar, palco, quadro, recolher, celular em abas | Certo. O oculto não chega ao jogador |
| Números do inimigo para o jogador, o espectador e a prévia | Não chegam |
| Rolagem para o lado | Nenhuma nas larguras medidas |

Corrigido durante a conferência: a cena encerrada dizia “Montando” no lugar de “Encerrada”.

## Pendente

- Derrubar a API no meio de uma Investigação e conferir a volta.
- As colunas da Investigação recolhem também para o jogador; no site atual, só para o Mestre e o espectador.
