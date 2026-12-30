# guid-no-site-v5.spec.md

> Pedido do autor em 30/12/2026: no site da 5.0.0, o usuário só vê o GUID das coisas. O ID continua em todas as tabelas e
> no sistema inteiro. O site da 4.1.4 não muda.

## Objetivo

Links, respostas da API e avisos em tempo real do site da 5.0.0 trazem o GUID no lugar do ID.

## Entregáveis

1. **Feito em 30/12:** migration `0055`, com a coluna `identificador` em 20 tabelas (lista no
   [SCHEMA](../../SCHEMA.md), "Identificador público"). Nenhum código lê a coluna ainda.
2. Conversão na entrada e na saída da API, decidida pelo cabeçalho que o site da 5.0.0 já envia. Services e repositórios
   continuam com o ID. Entra em uma entidade por vez, junto com os repositórios genéricos.
3. A conexão em tempo real informa de qual site ela é, e os avisos saem no formato dele.
4. No site da 5.0.0: GUID inteiro no link e os 8 primeiros caracteres na tela (`FICHA-JGD-5CD24293`), só para ler.
5. O botão que abre a mesma campanha no outro site pede a tradução à API.

## Critérios de Aceite

- Nenhuma resposta ao site da 5.0.0 traz um ID; nenhuma resposta ao da 4.1.4 muda.
- A API acha o ID pelo GUID **antes** de listar. Medido com 202 mil rolagens: 0,07 ms assim, 191 ms filtrando a lista
  direto pelo GUID da campanha.
- No site da 5.0.0, sem acesso e inexistente respondem o mesmo "não encontrado".

## Decisões

- **UUID versão 4.** Na versão 7 o começo é a data de criação: 200 mil criados em seguida têm os mesmos 8 caracteres.
- **O banco preenche a coluna**, exceção escrita no SYSTEM.SPEC §10.2, regra 5. A API da 4.1.4 grava sem conhecê-la.
- **As tabelas `tipo_*` e as que só ligam uma coisa à outra ficam sem a coluna.** O usuário não vê o ID delas.

## Fora de Escopo

- Trocar chaves ou ligações entre tabelas pelo GUID.
- Mudar o site da 4.1.4 e publicar. A migration vai junto com a [m12-08](../active/m12-08-publicar-a-separacao.spec.md).

## Dependências

Os entregáveis 2 a 5 esperam a aprovação do desenho dos repositórios genéricos.
