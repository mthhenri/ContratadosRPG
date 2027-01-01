# api-generica.spec.md

> Pedido do autor entre 29 e 30/12/2026: listar, recuperar, criar, alterar e excluir ficam prontos numa service e num
> repositório genéricos, e cada módulo só escreve o que é dele.
>
> **Estado: padrão aprovado em 31/12.** O `usuario` e a `impersonacao` estão nele; as outras features passam uma de cada vez.

## Objetivo

Uma variação de tela vira um DTO novo, e não um método novo. O DTO diz o que entra e o que sai.

## Por onde ler

1. [`generics.md`](../../../backend/src/core/generics/generics.md): a regra, passo a passo. O teste ao lado falha se o código
   não fizer o que está escrito.
2. `backend/src/features/usuario/`: o primeiro módulo no padrão, já em uso pela API.
3. `backend/src/core/generics/generic.service.ts` e `generic.repository.ts`: a genérica.
4. `calendario/calendario-evento.*` e `ficha/ficha-acesso.*`: duas provas do padrão. **Nenhuma tela usa ainda**; a API segue
   com o `calendario.service.ts` e os acessos de sempre.

## Decisões do autor

- O DTO vai entre `< >`, nunca em texto: `criar<UsuarioCriarDto>(dto, usuarioAtivo)`.
- A service põe a regra dela no espaço `Custom` da operação, e nunca faz override do `criar`.
- A ordem é segurança, estrutura e negócio.
- O controller recebe só a service do módulo. O que é injetado tem o nome da classe.
- Nome de método não tem "por", "pela", "de" nem "do".
- **O repositório é um só** (01/01/2027). `BaseRepository` e `GenericRepository` deveriam ser a mesma coisa: as duas
  classes de hoje são passagem, não escolha.

## Como o tipo entre `< >` funciona

O TypeScript apaga o tipo ao compilar. O `backend/tools/dto-type.js` escreve o nome do DTO na chamada antes disso, no Nest
(`nest-cli.json`), nos testes (`vitest.config.ts`) e nos scripts (`tsconfig.json`). Sem ele, a API nem abre, e a mensagem diz
o motivo. É o mesmo recurso que o plugin do Swagger do Nest usa.

Ao mudar um DTO, rode `npm run dtos:gerar --workspace=backend`. Um teste avisa se esquecer.

## Segunda rodada (31/12)

O autor leu o código, discutiu e aprovou o [desenho](api-generica/desenho.md), aplicado no mesmo dia: peças técnicas em
inglês, `modules/` virou `features/` com uma pasta por camada, `@Transactional()`, enums e recusas com nome, a `busca` na
entidade, a `impersonacao` fora do `usuario` e um DTO só para criar conta. A [discussão](api-generica/discussao.md) guarda o
porquê, e o que ficou em aberto está no §8 do desenho.

## O que mudou para quem usa a API

- Pedido com campo faltando ou de tipo errado responde 400 e diz qual campo. Antes, uma parte virava erro interno.
- Reativar uma conta cujo login já é de outra responde "Login já está em uso". Antes, erro interno.
- A lista de contas não aceita mais `apenasExcluidos`; os sites já pediam por `situacao`.
- A recusa de excluir a conta de um Mestre tem uma mensagem só, na gestão e no Perfil, e diz as campanhas.

## Entregáveis

1. **Feito:** a genérica, o usuário no padrão e as duas provas, com testes.
2. **Falta:**

- [x] O autor aprovar o padrão (31/12). O padrão de escrita está em [`backend/PADRAO.md`](../../../backend/PADRAO.md), e o
  [prompt para espalhar](api-generica/prompt-espalhar.md) abre a próxima sessão.
- [ ] Ligar o calendário e os acessos, e depois os outros módulos, um de cada vez.
- [ ] Na genérica, para a ficha: ligação que pode faltar, dados de dono e campanha juntos, e travar o registro.
- [ ] O repositório genérico entrar na medição dos índices.
- [ ] Juntar o `BaseRepository` na genérica, e sobrar uma classe de repositório.
- [ ] O [GUID](../backlog/guid-no-site-v5.spec.md) no site da 5.0.0, com a genérica trocando o GUID pelo ID na entrada.

## Critérios de Aceite

- `generics.spec.ts` passa, e com ele o texto e o código dizem a mesma coisa.
- Cada módulo trocado responde igual ao código anterior num PostgreSQL local. Feito em 30/12: 636 casos de usuário e 1.235
  de acesso, nenhuma diferença; 432 de calendário, com 5 diferenças, todas o aviso à mesa ao ocultar o que já estava oculto.

## Fora de Escopo

- Trocar os outros módulos antes da aprovação do autor.
- Consultas especiais, como a busca do caderno e o quadro, que seguem escritas à mão.
- Publicar.

## Dependências

Nenhuma. A gravação da ficha da 5.0.0 e o GUID dependem desta.
