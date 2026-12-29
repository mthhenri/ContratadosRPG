# indices-dos-filtros.spec.md

> Pedido do autor em 29/12/2026: os filtros usados nas tabelas têm índice, para garantir velocidade. No mesmo dia ele
> aprovou escrever no SYSTEM.SPEC que regra do jogo não vira trava em tabela nova.

## Objetivo

Nenhuma consulta de tela lê a tabela inteira, nem todas as rolagens de uma campanha, para devolver poucas linhas.

## Problema

Foram conferidas as 271 consultas dos repositórios num banco cheio. Oito métodos liam bem mais do que devolviam:

- **Rolagens da campanha e da ficha:** o índice só separava por campanha ou por ficha. Para mostrar as 50 mais novas, o
  banco lia e ordenava todas.
- **Quadro:** apagar categoria, faixa de data ou item lia os lugares, ou os fios, de todas as campanhas.
- **Calendário e cena:** saber onde uma página está anexada, e tirar da cena um documento escondido, também.

## Entregáveis

1. Migration `0054`: seis índices. Os dois das rolagens entram no lugar de `ix_rolagem_campanha` e `ix_rolagem_ficha`.
2. `QuadroRepository.excluirLugaresDoItem` usa os índices das pontas do fio, que já existiam.
3. SYSTEM.SPEC §10.2, regras 13 e 14.

## Critérios de Aceite

- As mesmas linhas voltam, com menos leitura.
- A migration volta ao esquema anterior sem diferença.
- Nenhum índice novo é único: eles não conferem nada.

## Decisões de implementação

- **Só entrou índice com ganho medido.** Cada índice é regravado a cada linha nova.
- **As colunas `tipo_*` ficam sem índice:** têm dois a seis valores, e o filtro chega antes pela campanha ou pela ficha.
- **A lista de usuários da gestão continua lendo a tabela toda:** ela procura no meio do nome, são poucas linhas e só
  o administrador usa.
- **Tamanho dos campos: nada muda.** Os números já são `INTEGER`, e no PostgreSQL limitar um `VARCHAR` não acelera nada.

## Fora de Escopo

- Publicar. A migration vai junto com a [m12-08](../active/m12-08-publicar-a-separacao.spec.md).
- O `listar` único por entidade, que está em conversa. Quando os filtros mudarem, a conferência se repete.

## Dependências

Nenhuma. Evidências em [`verificacao.md`](indices-dos-filtros/verificacao.md).
