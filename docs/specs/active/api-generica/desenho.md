# Desenho: a genérica e a organização da API

Junta o que foi decidido na [discussão](discussao.md). O autor aprovou e foi aplicado em 31/12/2026. O §8 continua em aberto.

## 1. Três regras para ler o código

1. **Inglês** no que é peça técnica (pasta, arquivo, classe, decorator, transação, armazenamento). **Português** nos verbos
   de service e repositório e em tudo que é do jogo ou do negócio.
2. **Um passo por bloco:** um comentário, a linha, uma linha em branco. A linha só quebra quando não cabe em 120 colunas,
   e aí é um parâmetro por linha. Objeto não se monta com spread, a propriedade é sempre escrita (`senha: senha`) e o objeto é declarado antes da chamada, uma propriedade por linha, numa
   variável com o nome do DTO.
3. **Sem valor solto:** o que o código compara é enum, a recusa é uma exceção com nome e não há função no meio do método.

## 2. Pastas

```
backend/src/
  core/
    base/  decorators/  exceptions/  filters/  interceptors/  openapi/  gateway/  motor/
    generics/   generic.service.ts  generic.repository.ts  entity.ts  structure.ts
    search/  storage/  session/  origin/
  database/     transaction.service.ts
  features/
    usuario/        usuario.module.ts + controllers/ services/ repositories/ entities/ guards/
    impersonacao/   impersonacao.module.ts + controllers/ services/ repositories/
    ...             (os demais módulos de hoje)
```

Cada `spec.ts` fica ao lado do arquivo que testa. Os arquivos de `database/migrations/` mantêm o nome.

## 3. A transação vira um decorator

Em `database/transactional.decorator.ts`:

```ts
/** O método inteiro é uma gravação só: se um passo falhar, nada fica gravado. */
export function Transactional() {
    return function (_alvo: object, _nome: string, descritor: PropertyDescriptor): void {
        const metodo = descritor.value;

        descritor.value = function (this: ComTransacao, ...argumentos: unknown[]) {
            const operacao = metodo.bind(this, ...argumentos);

            return this.transactionService.execute(operacao);
        };
    };
}
```

`ComTransacao` é `{ readonly transactionService: TransactionService }`. O `TransactionService` fica com `execute` e
`afterCommit`.

Uma diferença de comportamento: a validação do DTO passa a acontecer com a transação já aberta. O pedido inválido
continua sendo recusado sem gravar nada, mas ocupa uma conexão por um instante.

## 4. `GenericService`

Os tipos genéricos entre `< >` continuam os de hoje e foram omitidos aqui. `listar` e `recuperar` não abrem transação.

```ts
@Transactional()
async criar(dto, usuarioAtivo, entrada, saida) {
    // O DTO veio completo e no formato certo.
    const valido = this.validar(OperacaoEnum.CRIAR, dto, entrada);

    // A regra de negócio do módulo.
    const dados = await this.criarCustom(valido, usuarioAtivo);

    // A gravação.
    const registro = await this.repository.criar(dados, this.registro);

    // A mesa só é avisada depois de tudo gravado.
    this.avisar(this.criarConcluido, registro, usuarioAtivo);

    // A resposta.
    const apresentado = await this.apresentar(OperacaoEnum.CRIAR, registro, saida);

    return apresentado;
}

@Transactional()
async alterar(dto, usuarioAtivo, entrada, saida) {
    // O DTO veio completo e no formato certo.
    const valido = this.validar(OperacaoEnum.ALTERAR, dto, entrada);

    // O que diz qual é o registro.
    const quem = this.apontar(valido);

    // O registro como está hoje, se a pessoa puder vê-lo.
    const antes = await this.localizar(quem, usuarioAtivo);

    // A regra de negócio do módulo.
    const dados = await this.alterarCustom(valido, antes, usuarioAtivo);

    // A gravação.
    const registro = await this.repository.alterar({ ...dados, ...quem }, this.registro);

    // A mesa só é avisada depois de tudo gravado.
    this.avisar(this.alterarConcluido, registro, antes, usuarioAtivo);

    // A resposta.
    const apresentado = await this.apresentar(OperacaoEnum.ALTERAR, registro, saida);

    return apresentado;
}
```

`excluir` e `reativar` seguem a mesma forma. O aviso deixa de receber uma função escrita na hora:

```ts
/** Roda o aviso depois que a transação for confirmada. Se ela for desfeita, ninguém é avisado. */
private avisar<TArgumentos extends unknown[]>(
    aviso: (...argumentos: TArgumentos) => void,
    ...argumentos: TArgumentos
): void {
    const avisoPronto = aviso.bind(this, ...argumentos);

    this.transactionService.afterCommit(avisoPronto);
}
```

## 5. `GenericRepository`

| Hoje | Fica |
|---|---|
| `"listar"`, `"criar"`… | `OperacaoEnum`, também como chave de `entradas` e `saidas` na entidade |
| `"ATIVOS"`, `"EXCLUIDOS"`, `"TODOS"` | `SituacaoEnum` (o `UsuarioSituacaoEnum` renomeado) |
| `"ASC"`, `"DESC"` | `DirecaoEnum` |
| `"contém"`, `"igual"` | `ComparacaoEnum` (`CONTEM`, `IGUAL`) |
| `throw new Error(...)` | uma exceção por recusa, com a mesma mensagem de hoje e ainda como erro 500 |
| `busca` escrita no repositório do módulo | a entidade declara `busca: ["login", "nome"]` |

As recusas: `DtoNotAcceptedException`, `EmptyFilterException`, `MissingPrimaryFilterException`, `UnknownFieldException`,
`ReadOnlyFieldException` e `NothingToSaveException`.

## 6. `usuario` e `impersonacao`

- `listarCustom` some das duas camadas: os sites passam a mandar `situacao`, e a busca é da genérica.
- Criar tem um DTO só, com `tipo`. O registro público acrescenta `tipo: NORMAL` por cima do que recebeu.
- `UsuarioTokenRevogarDto { id }` no `revogarTokens`.
- Assinaturas sempre com `dto`, sem desestruturar e sem valores soltos.
- `alterarTipo`, `alterarSenha` e `resetarSenha` ganham `@Transactional()`.
- `impersonar` e o registro dele saem para `features/impersonacao/`, com o mesmo endereço de hoje.

## 7. Ordem de aplicação

Cada passo termina com os testes passando.

1. Renomear pastas, arquivos e classes, sem mudar comportamento.
2. Genérica: texto do `generico.md` primeiro, depois enums, exceções, `@Transactional()` e espaçamento.
3. `usuario`: os ajustes da §6 e a mudança nos dois sites.
4. `features/` e a `impersonacao`.
5. Documentos: `SYSTEM.SPEC.md` (§3, §4 e §7.4), `CONVENTIONS.md`, `CLAUDE.md` e `AGENTS.md`.

**Cuidados.**

- O `generico.spec.ts` lê o código-fonte para conferir a ordem dos passos. Com o aviso sem parênteses, ele precisa
  aprender a reconhecer `this.avisar(this.criarConcluido, ...)`.
- O decorator com o `tools/dto-tipo.js` não foi testado. Pela leitura, convivem: o `dto-tipo` só mexe nas chamadas.
- Há mudanças não commitadas de outra frente em `frontend-v5/`, inclusive na tela de gestão, que o passo 3 toca.

## 8. Em aberto

| Assunto | Sugestão |
|---|---|
| Regra de negócio dentro do `core/` | o autor pediu para retomar |
| `JwtStrategy` e `JwtAuthGuard` em `core/session/` | mover |
| `autenticacao` vira `auth` | sim |
| `features/` também nos sites | decidir depois da API |
| `impersonacao` ou `impersonation` | `impersonacao` |
