---
name: dto
description: >
  Criar, nomear, alterar ou revisar DTO do ContratadosRPG. Use ao escrever qualquer interface ou
  classe terminada em Dto, ao acrescentar um campo de entrada ou saída, uma rota, um filtro de
  listagem, um método de service ou repository que recebe ou devolve dados, ou ao ouvir "web DTO",
  "Interno", "payload", "resposta da API" ou "o que vai para a tela" — mesmo sem a palavra "DTO".
---

# DTO — nome, campos e lugar

> A regra vive em `docs/CONVENTIONS.md` ("DTOs" e "Web: o que vai para fora"), `docs/SYSTEM.SPEC.md`
> §5 e `backend/PADRAO.md` §4. Em conflito, o documento vence e esta skill é corrigida.

## 1. Antes de nomear

1. **Procure o par análogo** em `shared/src/dtos/`. Um nome que já existe é o melhor argumento contra
   um nome inventado, e o DTO novo vai no arquivo em que o par está.
2. **Ele sai da API?** Só o que sai se marca.

| O DTO | Nome |
|---|---|
| Vai para fora: corpo, filtro, resposta ou aviso em tempo real | `CampanhaCriarWebDto` |
| Fica dentro da API | `CampanhaCriarDto` |

**Não crie `Interno`.** O código ainda está no nome antigo (`CampanhaInternoCriarDto` dentro,
`CampanhaCriarDto` para fora): renomear é tarefa própria, nunca carona de outra. Se o nome de que
você precisa já é de um DTO antigo que vai para fora, **pergunte ao autor** antes de renomeá-lo: os
dois sites o importam.

## 2. O nome

`Entidade + Complemento? + Verbo + Dto`. No que vai para fora, `Web` entra logo antes de `Dto`.

| Tipo | Forma | Exemplo |
|---|---|---|
| Entrada | verbo no infinitivo | `FichaCriarDto` |
| Saída | particípio, concordando com a entidade | `FichaCriadaDto`, `UsuarioCriadoDto` |
| Item de listagem | `Resumo`, no lugar do verbo | `FichaResumoDto` |
| Página da listagem | particípio no plural, estende `PaginatedResult` | `UsuarioListadosDto` |
| Parte da entidade | complemento antes do verbo | `UsuarioSenhaAlterarDto` |
| Coleção | complemento no plural | `CampanhaMembrosListarDto` |
| Achar por outro campo | o campo no complemento | `UsuarioLoginRecuperarDto` |
| Entrada de consulta própria | o recorte no complemento, com verbo | `UsuarioAdminAtivoContarDto` |
| Saída de consulta computada | `Entidade + Recorte`, sem verbo | `FichaMediasEsquadraoDto` |
| Value-object | só o conceito | `FichaImagemArquivoDto` |

- Todo o complemento vem antes do verbo: `CampanhaInventarioItemQuantidadeAjustarDto`.
- Complemento é um substantivo. Sem um que junte os campos, é alteração completa: sem complemento.
- `Alterar`/`Alterado`, nunca `Atualizar`/`Atualizado`.
- A variável tem o nome do DTO: `const usuarioExcluirDto: UsuarioExcluirDto`.
- O nome do método que recebe o DTO sai dele: skill `padrao-codigo` §2.

## 3. Os campos

- **Cada uso tem o seu.** Para derrubar os tokens é `UsuarioTokenRevogarDto`, não o
  `UsuarioRecuperarDto` emprestado, mesmo com os mesmos campos.
- O repositório recebe o mesmo DTO da service quando grava o que veio (`UsuarioReativarDto`). Grava
  outra coisa, como um campo que o sistema decide, tem DTO próprio.
- **`interface`, sem genérico.** O `dtos:gerar` ignora `class` e `type`, e a genérica não os enxerga.
  A única classe é a página da listagem.
- **Todo campo declarado.** DTO de negócio não herda de outro, nem vazio, e não há alias nem
  re-export. Herança só de core (`PaginatedResult<T>`).
- **O que só o sistema decide** não vira opcional no DTO que vem do navegador: quem se registra não
  escolhe o `tipo`. Vai no DTO de dentro da API.
- `EntidadeRecuperarDto` é `{ id: number }`. Achar por outro campo é outro DTO, não um opcional.
- Web DTO leva o `id`, como hoje, até o GUID chegar ao site da 5.0.0; aí a dele passa a levar
  `identificador`. Em aberto: o nome dos campos que apontam para outro registro e o que o site da
  4.1.4 recebe. **Pergunte ao autor**, não invente.

## 4. Na assinatura e na controller

- Service e repository recebem o DTO inteiro, `(dto: XDto)`: sem primitivo, sem desestruturar, sem
  `A | B`.
- O `id` de `@Param`/`@Query` entra no DTO pela controller, campo por campo, sem spread. Se o DTO da
  tela não tem `id`, a controller monta o de dentro, com o `id` e os campos do corpo:

```ts
const usuarioTipoAlterarDto: UsuarioTipoAlterarDto = {
    id: id,
    tipo: dto.tipo,
};
```

## 5. Depois de mexer

1. O DTO fica em `shared/src/dtos/<pasta>/`, exportado pelo barrel, nunca em `backend/` ou nos
   sites.
2. Rode, nesta ordem:

```bash
npm run build --workspace=shared
npm run dtos:gerar --workspace=backend
```

Sem o primeiro, o backend no ar lê o `shared/dist` velho. Sem o segundo, a genérica não conhece os
campos e um teste acusa.

3. Na feature que usa a genérica, declare o DTO na entidade (`entradas`/`saidas`). A saída só pode
   ter campos da entidade. Passos em `backend/src/core/generics/generics.md`.
4. Campo renomeado ou removido: skill `gerenciamento-de-impacto` antes.
