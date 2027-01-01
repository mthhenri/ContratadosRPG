# Padrão da API: como se constrói aqui

Este é o arquivo a abrir antes de escrever qualquer coisa no `backend/`. Ele diz **como** escrever. O que a genérica faz,
passo a passo, está no [`generics.md`](src/core/generics/generics.md). As regras do projeto inteiro estão no
[`SYSTEM.SPEC.md`](../docs/SYSTEM.SPEC.md), que vence em caso de conflito.

> **Onde o padrão já vale:** `core/generics` e as features `usuario`, `impersonacao`, `patchnote`, `rolagem`,
> `campanha-projecao`, `autenticacao`, `ficha-agente`, `calendario`, `pagina-caderno`, `cena`, `quadro-propagacao`
> e `quadro`. As outras ainda são do jeito antigo e passam para este, uma de cada vez. Código novo nasce no padrão.

## 1. As pastas

```
src/
  core/          peça técnica, que serviria em qualquer projeto. Não conhece feature nenhuma
  database/      conexão, migrations, transação
  features/
    usuario/
      usuario.module.ts
      controllers/   services/   repositories/   entities/   guards/
```

- Toda entidade é uma feature. Nem toda feature é uma entidade: a `impersonacao` só usa o `usuario`.
- O `*.spec.ts` fica ao lado do arquivo que ele testa.
- A dependência vai num sentido só. Se uma feature usa outra, a outra não a usa de volta. Nunca `forwardRef`.

## 2. Os nomes

| O quê | Idioma e forma | Exemplo |
|---|---|---|
| Peça técnica: pasta, arquivo, classe, decorator | inglês | `generics/`, `TransactionService`, `@Transactional()` |
| Verbo de service e repositório | português | `listar`, `recuperar`, `criar`, `alterar`, `excluir` |
| Negócio e jogo | português | `usuario`, `alterarTipo`, `validarMestre` |
| Método | sai do nome do DTO ([CONVENTIONS](../docs/CONVENTIONS.md), "Métodos"); sem abreviar e sem "de", "do", "por", "pela" | `UsuarioSenhaAlterarDto` → `alterarSenha` |
| DTO | `Entidade + Complemento? + Verbo + Dto` | `UsuarioSenhaAlterarDto` |
| O que é injetado | o nome da classe, com a inicial minúscula | `usuarioRepository` |
| Variável de um objeto montado | o nome do DTO | `usuarioExcluirDto` |

Nunca `atualizar`: é `alterar`. Nome de tipo ou de DTO é o do conceito, sem emendar "com" (`OperacaoComSaida` está errado).

## 3. Como o código é escrito

### Um passo por bloco

Um comentário dizendo o que se faz, o código, uma linha em branco. Vale para quem lê sem conhecer o método.

```ts
// A conta escolhida, que tem de existir.
const usuario = await this.usuarioService.recuperar(usuarioRecuperarDto, usuarioAtivo);

// Entrar como a própria conta não faz sentido.
if (usuario.id === usuarioAtivo.sub) {
    throw new BusinessException("Não é permitido logar como a própria conta");
}
```

### O objeto é declarado antes, uma propriedade por linha

Mesmo com uma propriedade só. Depois vai uma linha em branco.

```ts
// Errado: o objeto nasce dentro da chamada.
await this.usuarioRepository.revogarTokens({ id: valido.id });

// Errado: grudado numa linha.
const revogacao: UsuarioTokenRevogarDto = { id: valido.id };

// Certo.
const usuarioTokenRevogarDto: UsuarioTokenRevogarDto = {
    id: valido.id,
};

await this.usuarioRepository.revogarTokens(usuarioTokenRevogarDto);
```

### Sem spread, e a propriedade sempre escrita

```ts
// Errado: não dá para saber o que tem dentro, nem o que é "senha".
const usuario = { ...dto, senha, tokenVersao: 1 };

// Certo.
const usuarioInternoCriarDto: UsuarioInternoCriarDto = {
    login: dto.login,
    senha: senhaCriptografada,
    nome: dto.nome,
    tipo: dto.tipo,
    tokenVersao: 1,
};
```

Vale também para o resto do spread: `const { busca, ...filtros } = dto` não se escreve. Gastar linha para explicitar é
bom. O ruim é gastar sem dizer nada.

### A linha só quebra quando não cabe

O limite é de 120 colunas. Coube, fica numa linha. Não coube, é um parâmetro por linha.

### Sem texto solto, sem função no meio

- O que o código compara é enum, em `shared/src/enums/`. Um nome de campo usado no código vira constante com nome.
- A recusa é uma exceção com nome. Nunca `throw new Error("...")`.
- Nada de arrow function no meio do método: um laço `for`, ou um método com nome.

### O `return` só devolve o que está pronto

Nem chamada, nem `await`, nem conta, nem objeto montado no `return`.

## 4. Os DTOs

- Entrada no infinitivo (`UsuarioCriarDto`), saída no particípio (`UsuarioCriadoDto`), lista é `ResumoDto`.
- O que vai para fora da API leva `Web` antes de `Dto`; o resto não leva marca. `Interno` não se usa em DTO novo, e os
  que existem saem quando forem renomeados ([CONVENTIONS](../docs/CONVENTIONS.md), "Web: o que vai para fora").
- **Cada uso tem o seu.** Para derrubar os tokens é `UsuarioTokenRevogarDto`, não o `UsuarioRecuperarDto` emprestado.
- A assinatura recebe o DTO inteiro, `(dto: XDto)`, sem desestruturar e sem primitivo solto. No corpo, `dto.id`.
- Um método não recebe `A | B`. Se dois caminhos gravam a mesma coisa, é um DTO só. A exceção é o espaço `Custom` da
  genérica: a operação que aceita mais de um DTO entrega a ele qualquer um dos que aceita.
- Campo que só o sistema decide não vira opcional no DTO público: quem se registra não pode escolher o `tipo`.
- Vivem em `shared/src/dtos/`, e nunca herdam de outro DTO de negócio.

## 5. As camadas

### Controller

Só rota, decorators, o DTO e a chamada. Sem `if`, sem `try`. No construtor entra só a service da feature.

```ts
@Patch("admin/:id/tipo")
async alterarTipo(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UsuarioTipoAlterarDto,
    @ActiveUser() usuarioAtivo: JwtPayload,
): Promise<UsuarioTipoAlteradoDto> {
    const usuarioTipoAlterarDto: UsuarioTipoAlterarDto = {
        id: id,
        tipo: dto.tipo,
    };

    const usuarioAlterado = await this.usuarioService.alterarTipo(usuarioTipoAlterarDto, usuarioAtivo);

    return usuarioAlterado;
}
```

### Service

Toda a regra de negócio e a permissão. Estende a `GenericService` e escreve só o que é dela: os `Custom`, os `Concluido`
e os métodos específicos. Nunca faz override de `criar`, `alterar` e companhia.

Um método específico que grava mais de uma coisa leva `@Transactional()`, e começa conferindo o DTO com
`validarEstrutura`.

### Repository

Só SQL. Estende o `GenericRepository`. Consulta própria é um método a mais, que só fala com o banco. O repositório é um
só: o `BaseRepository`, que as tabelas sem entidade declarada ainda estendem, vai ser juntado nele.

## 6. O que continua valendo do resto do projeto

- Permissão: `SYSTEM.SPEC.md` §14. A service dona é o único árbitro, também para o WebSocket.
- Soft delete sempre. Todo `SELECT` filtra `is_deleted = false`.
- SQL com parâmetros nomeados, sem interpolação; `INSERT ... SELECT`, nunca `VALUES`.
- Tempo real só depois de gravado (`Concluido` ou `transactionService.afterCommit`).
- Migrations: o nome do arquivo nunca muda.

## 7. Antes de dar por pronto

- [ ] Cada passo tem comentário e linha em branco.
- [ ] Nenhum objeto em uma linha, dentro de chamada ou com spread.
- [ ] Nenhum texto solto e nenhum `throw new Error`.
- [ ] Cada DTO é do seu uso, e a variável tem o nome dele.
- [ ] `npm run build --workspace=shared` e `npm run dtos:gerar --workspace=backend`, se um DTO mudou.
- [ ] `npm run lint`, `build` e `test` no `backend`.
- [ ] A rota respondendo igual a antes, numa cópia do banco.

**O que o lint cobra:** spread, propriedade abreviada, objeto em uma linha ou dentro de chamada, arrow function, linha
acima de 120 e `return` com operação. Ele só cobra nas pastas listadas no [`eslint.config.mjs`](eslint.config.mjs). Ao
passar uma feature para o padrão, **ponha a pasta dela na lista**. O resto (comentários, nomes, DTO de cada uso) ninguém
confere: é na leitura.
