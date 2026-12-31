# Discussão: genérica, services, repositórios e controllers

Anotações das conversas do autor sobre o padrão da [spec](../api-generica.spec.md). O que for decidido aqui vai para o
[`generico.md`](../../../../backend/src/core/generico/generico.md) ou para a spec; até lá, nada muda no código.

## Como está hoje (31/12/2026)

- **Dois padrões convivem.** O clássico (controller → service → `BaseRepository` com SQL escrito à mão) vale na maioria dos
  módulos. O genérico (`ServiceGenerica` + `RepositoryGenerico` + `.entidade.ts`) atende o `usuario` na API.
- **Duas provas sem consumidor:** `calendario-evento.*` e `ficha-acesso.*`. O calendário e os acessos da API seguem no
  código antigo.
- **Maiores arquivos do padrão clássico:** `ficha.service.ts` (~2.300 linhas), `quadro.service.ts` (~1.370),
  `encontro.service.ts` (~1.300).

## Pontos a olhar

Levantados pelo Claude na primeira leitura. Não são decisões.

1. `alterarTipo` e `resetarSenha` (`usuario.service.ts`) revogam os tokens e gravam em dois passos, sem transação.
2. Os métodos específicos (`alterarTipo`, `alterarSenha`, `resetarSenha`) gravam direto no repositório, fora da ordem da
   genérica: cada um lembra de chamar `validarEstrutura`, e `resetarSenha` nem passa por `recuperar`.
3. O tipo entre `< >` depende do `tools/dto-tipo.js` e dos DTOs gerados: é uma etapa de build própria do projeto.
4. O `CLAUDE.md` ainda diz "só SQL", `INSERT ... SELECT` e parâmetros nomeados, sem citar a exceção da genérica que o
   `SYSTEM.SPEC.md` já permite.

## Discussões

Uma entrada por assunto: a pergunta, o que foi dito, o que ficou decidido e o que ficou em aberto.

### 1. Organização e nomes do `core/` (31/12/2026)

**O que o autor disse:**

- O `core/` é o centro do app, e hoje mistura um pouco de tudo. Ele deve ter a sua base ali.
- O que serve em qualquer lugar (armazenamento, genérica, sessão com token e JWT, busca, OpenAPI) deve ter nome em
  inglês: `storage`, `generics`, `session`, `search`.
- `database/` quebra o padrão: ao lado de `sql-migration-source` há `transacao`, que deveria ser `transaction`.
- `tools/` precisa ser conferido para ver se também passa para o inglês.
- O `motor` talvez seja o caso diferente, a avaliar.

**O que já vale:** o `SYSTEM.SPEC.md` §4 manda inglês no que existiria em qualquer projeto. Os nomes abaixo contrariam isso.

| Hoje | Proposta |
|---|---|
| `core/armazenamento/` (`*.provedor.ts`, `arquivo-imagem`) | `core/storage/` (`*.provider.ts`, `image-file`) |
| `core/busca/` | `core/search/` |
| `core/generico/` (`service-generica`, `repository-generico`, `entidade`, `estrutura`) | `core/generics/` (`generic.service`, `generic.repository`, `entity`, `structure`) |
| `core/origem/` | `core/origin/` |
| `core/sessao/` | `core/session/` |
| `database/transacao.service.ts` | `database/transaction.service.ts` |
| `tools/armazenamento/`, `tools/ensaio/`, `tools/indices/`, `tools/dto-tipo.js` | `tools/storage/`, `tools/rehearsal/`, `tools/indexes/`, `tools/dto-type.js` |

**Regra de negócio que hoje mora no `core/`** (o nome em inglês sozinho não resolve):

- `gateway/`: `campanha.gateway`, `salas`, `salas-ficha-agente`, `quadro-presenca-conexao`.
- `motor/`: versão das regras do jogo em campanha e ficha.
- `armazenamento/`: conhece as pastas de ficha, documento e campanha.
- `sessao/`: emite a sessão a partir dos DTOs de usuário.
- `decorators/tipos-permitidos`: tipos de usuário.

**Cuidado:** os arquivos de `database/migrations/` não podem ser renomeados, porque o banco guarda o nome de cada um.

**Em aberto:**

- O que é de negócio sai do `core/`? Para onde?
- Onde fica o `motor`.

**Decidido sobre os métodos (31/12/2026): depende, caso a caso.**

- **Inglês** quando é o vocabulário padrão de uma peça técnica que se está recriando, como na transação
  (`start`, `commit`, `rollback`).
- **Português** nos verbos das services e dos repositórios, mesmo nos genéricos (`listar`, `criar`, `alterar`), porque ali
  já se mexe um pouco no negócio e o autor quer manter o jeito do projeto.

Aplicação aprovada pelo autor em 31/12/2026 (a renomeação ainda não foi feita):

| Peça | Hoje | Proposta |
|---|---|---|
| Transação | `executar`, `aposConfirmar` | `execute`, `afterCommit` |
| Armazenamento | `salvarImagem`, `excluirImagem`, `copiarImagem`, `listarImagens` | `saveImage`, `deleteImage`, `copyImage`, `listImages` |
| Armazenamento | `salvarTexto`, `lerTexto` | `saveText`, `readText` |
| `ServiceGenerica`, `RepositoryGenerico`, `BaseRepository` | `listar`, `criar`, `executarConsulta`… | ficam em português |

O `start`, o `commit` e o `rollback` não aparecem no código: o Knex faz os três por dentro do `executar`.

**A retomar (pedido do autor):** o que fazer com a regra de negócio que mora no `core/` (lista acima). O autor quer falar
disso depois.

### 2. Organização dos módulos (31/12/2026)

**O que o autor disse:**

- `features/` no lugar de `modules/`: "module" se confunde com o `*.module.ts` de dentro de cada um.
- `autenticacao` poderia ser `auth` ou `login`, embora o nome atual não seja ruim.
- Falta pasta dentro de cada feature: uma para o guard, uma para a service, uma para o repositório, e assim por diante.
- Pergunta: a `JwtStrategy` deveria estar ali, ou é do `core/`?

**Leitura do Claude, ainda sem decisão:**

- `auth` em vez de `login`: a pasta também cuida de registro, token e passagem entre os sites. Pelo `SYSTEM.SPEC.md` §4,
  autenticação existe em qualquer projeto, então o inglês vale.
- `JwtStrategy` e `JwtAuthGuard` (`autenticacao.guard.ts`) dependem só de configuração e de coisas do `core/`: pelo
  critério do autor, são do `core/session/`. O `AutorizacaoGuard` (`usuario/`) consulta tipo de usuário e motor, e é
  negócio.
- Pastas `controllers/`, `services/`, `repositories/`, `guards/`, `entities/`, com cada `spec.ts` ao lado do arquivo
  testado. O `*.module.ts` fica na raiz da feature.

**Em aberto:** se `features/` vale também para os dois frontends, que hoje usam `modules/`.

### 3. O que vira uma feature própria (31/12/2026)

**O que o autor disse:** feature é feature. A impersonação, por exemplo, ficaria fora de `usuario`. Como organizar?

**Proposta do Claude, ainda sem decisão:**

- É feature o que tem rota, regra e gravação próprias, e de que a outra não precisa para funcionar.
- Todas lado a lado em `features/`, sem feature dentro de feature.
- A dependência vai num sentido só (`SYSTEM.SPEC.md` §7.3): `impersonacao` usa `usuario`, e `usuario` não sabe dela.
- `features/impersonacao/` recebe o `impersonar` (hoje em `UsuarioService`), a rota dele e o
  `usuario-impersonacao.repository.ts`. O endereço `usuario/admin/impersonar` pode continuar o mesmo, sem mexer nos sites.
- O `UsuarioService` deixa de depender da sessão e do registro de impersonação.

**Em aberto:** o nome (`impersonacao` ou `impersonation`) e quais outras partes saem, como a `passagem` de dentro de
`autenticacao`.

**Aprovado pelo autor:** o critério serve. Na leitura dele, toda entidade é uma feature, mas nem toda feature é uma
entidade.

### 4. `UsuarioService` e `UsuarioRepository` (31/12/2026)

**O que o autor disse:**

- O código está grudado: falta linha em branco entre os passos e um comentário em cada um, como no `criarCustom` e no
  `alterarCustom`.
- Parâmetros ora quebram de linha, ora não.
- O `listarCustom` da service não agrada: a desestruturação fica exposta na assinatura e o retorno está estranho.
- O `criarCustom` recebe dois DTOs com `|`.
- No repositório, por que a `busca` não é genérica?
- `revogarTokens` abre o DTO só para pegar o `id` e usa o DTO de recuperar. Deveria ter um DTO próprio: o padrão está
  sendo quebrado.

**Proposta do Claude, aprovada pelo autor em 31/12/2026 (ainda não aplicada):**

- Um passo por bloco: comentário, linha, linha em branco.
- Um parâmetro, na mesma linha; mais de um, um por linha. Não há formatador no projeto que garanta isso hoje.
- Assinatura sempre `(dto: XDto)`, lendo `dto.id` no corpo. O mesmo vale para `recuperarSessao`, `validarMestre`,
  `validarAdminRestante` e `validarLoginLivre`, que ainda recebe primitivos soltos.
- `UsuarioListarDto` troca `apenasExcluidos` por `situacao`, que a genérica já entende, e o `listarCustom` da service
  some. Os dois sites mudam um ponto cada.
- Um só DTO para criar, com `tipo`: o registro público acrescenta `tipo: NORMAL` por cima do que recebeu. O `|` some.
  Não serve tornar `tipo` opcional no DTO público, porque quem se registra poderia escolher `ADMIN`.
- A entidade declara `busca: ["login", "nome"]` e a genérica filtra. O `listarCustom` do repositório some.
- `UsuarioTokenRevogarDto { id }`. Hoje o `resetarSenha` passa para `revogarTokens` o DTO de saída, e o `alterarTipo`,
  o de alterar tipo.

### 5. A service genérica (31/12/2026)

**O que o autor disse:**

- "Seria meio que generic service."
- Sem string no meio do código: valor que o código compara é enum, porque enum é rastreável.
- Tudo grudado, sem espaço.
- Função no meio do código (entendido pelo Claude como *arrow function*, a confirmar).

**Aprovado pelo autor em 31/12/2026**, que pediu o desenho completo em [`desenho.md`](desenho.md), para aplicar tudo de
uma vez:

- `GenericService` em `generic.service.ts`, com os métodos em português.
- `OperacaoEnum` (`LISTAR`, `RECUPERAR`, `CRIAR`, `ALTERAR`, `EXCLUIR`, `REATIVAR`). As entidades passam a usar o enum
  como chave. O `UsuarioSituacaoEnum` vira `SituacaoEnum`, porque vale para qualquer tabela. No repositório genérico
  faltam a direção (`ASC`, `DESC`) e o modo do texto (`contém`, `igual`).
- Um `@Transacional()` no método, no lugar do `executar(async () => { ... })`, e `this.avisar(this.criarConcluido, ...)`
  no lugar da seta. Não testado.
- As recusas com `throw new Error(...)` viram exceções com nome próprio.
- Um passo por bloco, com comentário, como no `usuario`.
