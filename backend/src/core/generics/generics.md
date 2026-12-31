# Service e repositório genéricos

> **Este texto é a regra.** O código de `generic.service.ts` e `generic.repository.ts` só faz o que está escrito aqui, e o
> teste `generics.spec.ts` confere. Como escrever o resto da API está no [`PADRAO.md`](../../../PADRAO.md).

Listar, recuperar, criar, alterar, excluir e reativar já vêm prontos. Uma feature escreve só o que é dela: a tabela, os
DTOs e a regra de negócio.

## Sumário

- [Em um minuto](#em-um-minuto)
- [Os arquivos](#os-arquivos)
- [Como criar uma feature](#como-criar-uma-feature)
- [As três camadas](#as-três-camadas) e [a ordem de todo pedido](#a-ordem-de-todo-pedido)
- [Onde escrever o que é específico](#onde-escrever-o-que-é-específico)
- [Uma gravação só e o aviso à mesa](#uma-gravação-só-e-o-aviso-à-mesa)
- [A service, método por método](#a-service)
- [O repositório, método por método](#o-repositório)
- [Os passos, em detalhe](#os-passos-em-detalhe)
- [As respostas de erro](#as-respostas-de-erro)
- [O que a genérica ainda não faz](#o-que-a-genérica-ainda-não-faz)

## Em um minuto

```mermaid
flowchart LR
    Pedido([Pedido]) --> Rota[Rota<br/>segurança]
    Rota --> Estrutura[validar<br/>o DTO está certo?]
    Estrutura --> Negocio[Custom<br/>pode acontecer?]
    Negocio --> Operacao[repository<br/>SQL]
    Operacao --> Aviso[Concluido<br/>depois de gravado]
    Aviso --> Resposta([DTO de saída])
```

| Quero | Escrevo |
|---|---|
| Listar com um filtro novo | um campo no `ListarDto` |
| Devolver outros campos | um DTO de saída, dito entre `< >` |
| Recusar uma operação | o `Custom` dela |
| Mudar o que vai ser gravado | o `criarCustom` ou o `alterarCustom` |
| Avisar a mesa | o `Concluido` da operação |
| Procurar em vários campos | `busca` na entidade |
| Fazer algo que não é nenhuma das seis operações | um método específico, com `@Transactional()` se grava |

## Os arquivos

| Arquivo | O que tem |
|---|---|
| `generic.service.ts` | os seis métodos da service, os espaços `Custom` e `Concluido` |
| `generic.repository.ts` | o SQL: consultar, gravar, excluir e reativar |
| `entity.ts` | o que uma entidade declara, e os tipos que conferem os DTOs |
| `structure.ts` | a conferência do formato do DTO |
| `values.ts` | a cópia de campos, no lugar do spread |
| `read-query.pipe.ts` | o DTO montado a partir do endereço (`?pagina=2`) |
| `generated-dtos.ts` | os campos de cada DTO com o programa rodando. **Gerado**, não edite |
| `generics.md` e `generics.spec.ts` | este texto e o teste que o confere |

## Como criar uma feature

A feature `usuario` é o modelo. São quatro arquivos e os DTOs.

**1. Os DTOs**, em `shared/src/dtos/`. Um por operação que a entidade aceita, e um por saída. Depois de mexer neles:

```bash
npm run build --workspace=shared
npm run dtos:gerar --workspace=backend
```

**2. A entidade**, em `entities/`. Diz a tabela, os campos e o DTO de cada operação:

```ts
export const USUARIO = criarEntidade({
    tabela: "usuario",
    nome: "Usuário",
    ordem: "nome",
    busca: ["login", "nome"],
    campos: {
        id: "id",
        login: "login",
        nome: "nome",
        tipo: "tipo_usuario.codigo",
    },
    entradas: {
        [OperacaoEnum.LISTAR]: [dto<UsuarioListarDto>()],
        [OperacaoEnum.RECUPERAR]: [dto<UsuarioRecuperarDto>()],
    },
    saidas: {
        [OperacaoEnum.LISTAR]: dto<UsuarioResumoDto>(),
        [OperacaoEnum.RECUPERAR]: dto<UsuarioRecuperadoDto>(),
    },
});
```

| Propriedade | Para que serve |
|---|---|
| `tabela` | o nome da tabela no banco |
| `nome` | o que aparece no "não encontrado" |
| `campos` | cada campo do DTO e a coluna dele. `outra.coluna` junta a outra tabela; `::text` lê a data como texto |
| `ordem` | a ordem das listas, como `"nome"` ou `"criadaEm DESC"` |
| `principais` | os filtros com índice. Declarados, toda consulta precisa trazer um |
| `busca` | os campos em que o filtro `busca` procura |
| `entradas` | os DTOs que cada operação aceita. O que não está aqui não existe |
| `saidas` | o DTO que sai quando a chamada não diz outro |

**3. O repositório**, em `repositories/`. Sem consulta própria, só o construtor:

```ts
@Injectable()
export class UsuarioRepository extends GenericRepository<typeof USUARIO> {
    constructor(@Inject(KNEX_CONNECTION) conexao: Knex) {
        super(conexao, USUARIO);
    }
}
```

**4. A service**, em `services/`. Sem regra de negócio, só o construtor:

```ts
@Injectable()
export class UsuarioService extends GenericService<typeof USUARIO> {
    constructor(private readonly usuarioRepository: UsuarioRepository) {
        super(usuarioRepository);
    }
}
```

**5. A controller**, em `controllers/`: monta o DTO e chama a service.

## As três camadas

- **Controller**: recebe o pedido e chama a service. No constructor entra só a service do módulo.
  Fora ele, só os métodos que expõem as rotas.
- **Service**: estende a `GenericService`. Sem regra de negócio, fica vazia.
- **Repository**: estende o `GenericRepository`. Sem consulta própria, fica vazio.

O que é injetado tem o nome da classe, com a inicial minúscula: `UsuarioRepository` vira `usuarioRepository`.

## A ordem de todo pedido

1. **Segurança**: a pessoa está logada e o tipo dela pode usar a rota? Quem confere é a rota.
2. **Estrutura**: o DTO veio completo e no formato certo? Quem confere é a genérica, lendo o próprio DTO.
3. **Negócio**: a operação pode acontecer? É o espaço `Custom` de cada service.
4. **Operação**: o repositório lê ou grava.
5. **Aviso**: tudo gravado, a mesa fica sabendo em tempo real. É o espaço `Concluido` de cada service.

O que se sabe só olhando o DTO é estrutura. O que precisa consultar alguma coisa é negócio.

## Onde escrever o que é específico

1. **Mudou só o filtro, os dados ou o que volta?** Crie um DTO, não um método.
2. **Tem regra de negócio no meio de uma operação?** Faça override do espaço dela, como `criarCustom`.
   Nunca faça override do `criar`.
3. **Precisa avisar a mesa depois de gravar?** Faça override do aviso, como `criarConcluido`.
4. **É outra coisa, como trocar a senha ou entrar com a conta de alguém?** Escreva um método específico.
5. **O mesmo específico apareceu em outro módulo?** Escreva o passo aqui e ensine a genérica.

## O return só devolve o que está pronto

O DTO final é montado antes, com nome. No `return` não entra operação nenhuma: nem chamada, nem `await`, nem conta,
nem objeto montado ali.

```ts
const usuarioCriado = await this.usuarioService.criar(dto, usuarioAtivo);
return usuarioCriado;
```

Vale nas três camadas, e o lint recusa o contrário.

## Como o código é escrito

O padrão de escrita da API inteira está no [`PADRAO.md`](../../../PADRAO.md). Em resumo:

- Um passo por bloco: um comentário, o código, uma linha em branco.
- O objeto é declarado antes da chamada, uma propriedade por linha, numa variável com o nome do DTO.
- Sem spread. Onde não se sabe o nome dos campos, o `values.ts` copia um por um.
- Toda propriedade é escrita: `senha: senha`.
- A linha só quebra quando não cabe em 120 colunas.
- Sem texto solto, e sem arrow function no meio do método.

## Como mudar uma regra

1. Mude o texto deste arquivo: um passo, a ordem dos passos, um exemplo ou uma recusa.
2. O teste `generics.spec.ts` fica vermelho e diz qual parte o código não segue.
3. Peça ao Claude Code: "faça o código seguir o generics.md". Quem muda é o código, nunca o texto.
4. Teste verde quer dizer que o texto e o código dizem a mesma coisa.

O teste confere os passos e a ordem deles, o SQL de cada exemplo e cada recusa. Ele não lê as explicações.

## Uma gravação só e o aviso à mesa

O método que grava mais de uma coisa leva o `@Transactional()` em cima dele: se um passo falhar, nada fica gravado.
Vale para o `criar`, o `alterar`, o `excluir` e o `reativar` da genérica, e para os métodos específicos.

```ts
@Transactional()
async resetarSenha(dto: UsuarioSenhaResetarDto): Promise<UsuarioSenhaResetadaDto> {
    // As duas gravações valem juntas, ou nenhuma vale.
}
```

O `@Transactional()` usa o `transactionService` da classe, que a genérica já tem. Todo repositório chamado dentro do método
entra na mesma transação, sem receber nada.

O aviso à mesa (`Concluido`) é marcado dentro e só roda depois que tudo ficou gravado. Se a gravação for desfeita, ninguém
é avisado.

```ts
protected override alterarConcluido(ficha: FichaRecuperadaDto, antes: FichaRecuperadaDto): void {
    // Aqui a mesa já pode saber.
}
```

---

# A service

Todo método recebe o DTO e quem está logado. Quem está logado só é `null` numa rota pública, como a do registro.

## Qual DTO entra e qual sai

Quem diz é o tipo, entre `< >`. O primeiro é o que entra, e o segundo, o que sai:

```ts
usuarioService.criar<UsuarioCriarDto>(dto, usuarioAtivo);
usuarioService.criar<UsuarioCriarDto, UsuarioResumoDto>(dto, usuarioAtivo);
```

Vale igual para listar, recuperar, criar, alterar, excluir e reativar. O excluir não tem saída.
No repositório só existe o que sai: `usuarioRepository.recuperar<UsuarioSessaoDto>({ id })`.

A entidade diz quais DTOs cada operação aceita, também pelo tipo:

```ts
entradas: {
    [OperacaoEnum.CRIAR]: [dto<UsuarioAdministrativoCriarDto>()],
},
```

- Se a operação aceita um DTO só, não precisa dizer: `usuarioService.recuperar({ id }, usuarioAtivo)`.
- Se aceita mais de um, como `[dto<A>(), dto<B>()]`, precisa dizer qual. Sem isso, não compila.
- Sem dizer o que sai, vale o DTO que a entidade declara em `saidas`.
- O que sai só pode ter campos da entidade.
- O espaço `Custom` recebe qualquer um dos DTOs da operação, e o tipo dele mostra quais são.
- Uma operação que não está em `entradas` não existe para aquela entidade.

Para usar um DTO novo: escreva o DTO, ponha ele na lista e, se a regra mudar, trate no `Custom`.

## Como o tipo chega no programa rodando

O TypeScript apaga o que está entre `< >` ao compilar. O `tools/dto-type.js` escreve o nome do DTO na chamada
antes disso, e a genérica recebe o nome nos últimos parâmetros. Ninguém escreve esses parâmetros à mão.

Se o código for compilado sem ele, o programa nem abre: a primeira entidade já avisa.

## service.listar

1. **validar**: confere o DTO de entrada.
2. **listarCustom**: quem pode listar, e o que muda nos filtros.
3. **repository.listar**

## service.recuperar

1. **validar**: confere o DTO de entrada.
2. **localizar**: acha o registro e confere se a pessoa pode ver.
3. **apresentar**: devolve o DTO de saída.

## service.criar

Do passo 2 em diante é tudo uma gravação só: se um passo falhar, nada fica gravado.

1. **validar**: confere o DTO de entrada.
2. **criarCustom**: quem pode criar. Devolve o que vai ser gravado.
3. **repository.criar**
4. **criarConcluido**: fica marcado aqui, e roda depois que tudo ficou gravado.
5. **apresentar**: devolve o DTO de saída.

## service.alterar

Do passo 3 em diante é tudo uma gravação só.

1. **validar**: confere o DTO de entrada.
2. **apontar**: separa o que aponta o registro, pelo `RecuperarDto`.
3. **localizar**: acha o registro como está hoje e confere se a pessoa pode ver.
4. **alterarCustom**: quem pode alterar. Recebe o DTO e o registro de hoje, e devolve o que vai ser gravado.
5. **repository.alterar**
6. **alterarConcluido**: recebe o registro novo e o de antes. Roda depois que tudo ficou gravado.
7. **apresentar**: devolve o DTO de saída.

## service.excluir

Do passo 3 em diante é tudo uma gravação só.

1. **validar**: confere o DTO de entrada.
2. **apontar**: separa o que aponta o registro, pelo `RecuperarDto`.
3. **localizar**: acha o registro e confere se a pessoa pode ver.
4. **excluirCustom**: quem pode excluir, e o que sai junto, como os anexos.
5. **repository.excluir**
6. **excluirConcluido**: roda depois que tudo ficou gravado.

## service.reativar

Do passo 3 em diante é tudo uma gravação só.

1. **validar**: confere o DTO de entrada.
2. **apontar**: separa o que aponta o registro, pelo `RecuperarDto`.
3. **localizar**: acha o registro entre os excluídos.
4. **reativarCustom**: quem pode reativar.
5. **repository.reativar**
6. **reativarConcluido**: roda depois que tudo ficou gravado.
7. **apresentar**: devolve o DTO de saída.

---

# O repositório

Cada tabela tem um arquivo `.entidade.ts`, com os campos, a ordem da lista e os DTOs de cada operação.

## repository.listar

1. **consultar**: monta a consulta com os filtros do `ListarDto` e os campos do `ResumoDto`.
   Texto procura o pedaço: `nome: "ana"` acha Ana e Mariana.
2. **ordenar**: usa a ordem que a tela pediu, se for um campo que ela mostra. Senão, a da entidade.
   A entidade pode ter mais de um campo, como `"inicioData, id"`, para o empate sair sempre igual.
3. **paginar**: se o DTO trouxer `pagina`, conta o total e traz só aquela página.

```ts
acessos.listar({ fichaId: 7 })
```
```sql
SELECT usuario_ficha_acesso.usuario_id AS "usuarioId", usuario.nome AS "nome"
FROM "usuario_ficha_acesso"
JOIN usuario ON usuario.id = usuario_ficha_acesso.usuario_id AND usuario.is_deleted = false
WHERE usuario_ficha_acesso.is_deleted = false
  AND usuario_ficha_acesso.ficha_id = 7
ORDER BY usuario.nome ASC
```

Trazer outros campos não pede outro método. Pede outro DTO de saída:

```ts
usuarios.listar<UsuarioCriadoDto>({ nome: "ana", tipo: "ADMIN", situacao: "EXCLUIDOS", ordenarPor: "login", direcao: "DESC", pagina: 3, itensPorPagina: 20 })
```
```sql
SELECT COUNT(*) AS "total"
FROM "usuario"
JOIN tipo_usuario ON tipo_usuario.id = usuario.tipo_usuario_id AND tipo_usuario.is_deleted = false
WHERE usuario.is_deleted = true AND usuario.nome ILIKE '%ana%' AND tipo_usuario.codigo = 'ADMIN';

SELECT usuario.id AS "id", usuario.login AS "login", usuario.nome AS "nome"
FROM "usuario"
JOIN tipo_usuario ON tipo_usuario.id = usuario.tipo_usuario_id AND tipo_usuario.is_deleted = false
WHERE usuario.is_deleted = true AND usuario.nome ILIKE '%ana%' AND tipo_usuario.codigo = 'ADMIN'
ORDER BY usuario.login DESC
LIMIT 20 OFFSET 40
```

## repository.recuperar

É um listar que só retorna um. Texto é igual exato, e não achar devolve `null`.

1. **consultar**

```ts
usuarios.recuperar<UsuarioCriadoDto>({ login: "ana" })
```
```sql
SELECT usuario.id AS "id", usuario.login AS "login", usuario.nome AS "nome"
FROM "usuario"
WHERE usuario.is_deleted = false AND usuario.login = 'ana'
LIMIT 1
```

## repository.contar

1. **consultar**
2. **totalizar**

```ts
usuarios.contar({ tipo: "ADMIN" })
```
```sql
SELECT COUNT(*) AS "total"
FROM "usuario"
JOIN tipo_usuario ON tipo_usuario.id = usuario.tipo_usuario_id AND tipo_usuario.is_deleted = false
WHERE usuario.is_deleted = false AND tipo_usuario.codigo = 'ADMIN'
```

## repository.criar

1. **criarCustom**: o espaço do repositório, para mudar os dados antes de gravar.
2. **traduzir**: troca cada campo pela coluna dele.
3. **responder**: devolve o `CriadoDto`.

```ts
usuarios.criar({ login: "ana", nome: "Ana", tipo: "NORMAL" })
```
```sql
INSERT INTO "usuario" ("created_date", "is_deleted", "login", "nome", "tipo_usuario_id", "updated_date")
VALUES (CURRENT_TIMESTAMP, false, 'ana', 'Ana',
        (SELECT "id" FROM "tipo_usuario" WHERE "codigo" = 'NORMAL' AND is_deleted = false),
        CURRENT_TIMESTAMP)
RETURNING "id";

SELECT usuario.id AS "id", usuario.login AS "login", usuario.nome AS "nome"
FROM "usuario"
WHERE usuario.is_deleted = false AND usuario.id = 1
LIMIT 1
```

## repository.alterar

Grava só os campos que vieram. Ninguém para alterar responde 404.
Se o DTO trouxer `updatedDate` e alguém tiver alterado depois dela, responde 409 e não grava nada.

1. **alterarCustom**: o espaço do repositório, para mudar os dados antes de gravar.
2. **apontar**: acha o registro pelos campos do `RecuperarDto`.
3. **conferirVersao**: se o DTO trouxer `updatedDate`.
4. **separar**: tira o que só aponta o registro, e sobra o que muda.
5. **traduzir**
6. **responder**: devolve o `AlteradoDto`.

```ts
usuarios.alterar({ id: 7, nome: "Ana", updatedDate: "2026-12-30" })
```
```sql
UPDATE "usuario" SET "nome" = 'Ana'
WHERE usuario.is_deleted = false AND usuario.id = 7
  AND usuario.updated_date = '2026-12-30'::timestamptz
RETURNING "id";

SELECT usuario.id AS "id", usuario.login AS "login", usuario.nome AS "nome"
FROM "usuario"
WHERE usuario.is_deleted = false AND usuario.id = 1
LIMIT 1
```

## repository.excluir

Marca como excluído. Nada é apagado do banco. Excluir de novo não é erro.

1. **apontar**

```ts
acessos.excluir({ fichaId: 7, usuarioId: 3 })
```
```sql
UPDATE "usuario_ficha_acesso" SET "is_deleted" = true, "deleted_date" = CURRENT_TIMESTAMP
WHERE usuario_ficha_acesso.is_deleted = false
  AND usuario_ficha_acesso.ficha_id = 7 AND usuario_ficha_acesso.usuario_id = 3
```

## repository.reativar

Desfaz o excluir. Só acha os excluídos, e não achar responde 404.

1. **apontar**
2. **responder**: devolve o `ReativadoDto`.

```ts
usuarios.reativar({ id: 7 })
```
```sql
UPDATE "usuario" SET "is_deleted" = false, "deleted_date" = NULL
WHERE usuario.is_deleted = true AND usuario.id = 7
RETURNING "id";

SELECT usuario.id AS "id", usuario.login AS "login", usuario.nome AS "nome"
FROM "usuario"
WHERE usuario.is_deleted = false AND usuario.id = 1
LIMIT 1
```

---

# Os passos, em detalhe

## Passo consultar

- Sem `situacao` no DTO, só entram os ativos. Os outros valores são `"EXCLUIDOS"` e `"TODOS"`.
- A `busca` procura o pedaço em qualquer um dos campos que a entidade lista em `busca`, como `["login", "nome"]`.
- `listarCustom` do repositório cuida de outro filtro que não seja um campo.
- Cada filtro que sobra é um campo da entidade. Uma lista de valores quer dizer "um deles".
- Código de tabela de tipo é sempre igual exato, mesmo no listar.
- Outra tabela só é juntada se um filtro ou um campo de saída precisar dela.
- Só vêm do banco os campos do DTO de saída.
- Se há uma transação aberta, a consulta entra nela.

Um filtro vazio traria os dados de todo mundo, por isso é recusado. E a entidade pode dizer quais filtros são os
`principais`, que têm índice no banco. Com eles declarados, toda consulta precisa trazer um.

| Chamada | Recusa |
|---|---|
| `acessos.listar({ fichaId: undefined })` | Filtro vazio: usuario_ficha_acesso.fichaId |
| `acessos.listar({ usuarioId: 3 })` | Consulta sem filtro principal: usuario_ficha_acesso |
| `usuarios.listar({ altura: 2 })` | Campo que não existe: usuario.altura |

## Passo apontar

Pede todos os campos do `RecuperarDto`, para nunca alterar nem excluir vários registros de uma vez.

| Chamada | Recusa |
|---|---|
| `acessos.excluir({ fichaId: 7 })` | Dados inválidos |
| `usuarios.alterar({ nome: "Ana" })` | Dados inválidos |

## Passo separar

| Chamada | Recusa |
|---|---|
| `usuarios.alterar({ id: 7 })` | Nada para gravar: usuario |

## Passo traduzir

O código de uma tabela de tipo vira o id dela. Objeto e lista viram JSON.
Na entidade, `::text` depois da coluna lê a data como texto, sem hora.
Campo de outra tabela, como o nome de quem tem o acesso, só se lê.

| Chamada | Recusa |
|---|---|
| `usuarios.alterar({ id: 7, is_deleted: true })` | Campo que não existe: usuario.is_deleted |
| `acessos.criar({ fichaId: 7, usuarioId: 3, nome: "Ana" })` | Campo que não se grava: usuario_ficha_acesso.nome |

## Passo localizar

Sem achar, responde 404, "não encontrado". Achando, chama o `recuperarCustom`, que diz se a pessoa pode ver.
Por isso, quem não pode ver um registro também não altera, não exclui e não reativa.

## Passo apresentar

Monta o DTO de saída com o registro que já está na mão. Só volta ao banco se a saída pedir um campo que o
`RecuperadoDto` não tem.

## Passo validar

Confere cada campo que o DTO declara: se é obrigatório, se é texto, número, sim ou não, ou um dos valores da lista.
O que veio a mais é descartado antes de chegar no espaço de negócio.
O erro é 400, e diz todos os campos errados de uma vez, como `login: obrigatório`.

Dentro de objeto e de lista ele não olha: a ficha, por exemplo, é o motor quem confere.
Texto vazio passa, porque apagar uma anotação é um texto vazio.

## As respostas de erro

| Resposta | Quando |
|---|---|
| 400, `Dados inválidos` | o DTO veio incompleto ou com formato errado. Diz todos os campos |
| 400, com a mensagem da regra | o `Custom` recusou, com `BusinessException` |
| 403 | a pessoa não pode, com `UnauthorizedAccessException` |
| 404 | o registro não existe, está excluído ou a pessoa não pode vê-lo |
| 409 | alguém alterou antes (`updatedDate`) |
| 500 | erro de quem programou: filtro vazio, campo que não existe, DTO que a operação não aceita |

As recusas do 500 são exceções com nome, em `core/exceptions`, como a `EmptyFilterException` e a
`NothingToSaveException`. Elas não chegam à tela de ninguém: servem para o teste e o log dizerem o que foi.

## O que a genérica ainda não faz

Antes de passar uma feature para o padrão, confira se ela precisa de algo daqui. Se precisar, ensine a genérica primeiro, e
escreva o passo neste texto.

- Juntar uma tabela que pode faltar. Hoje toda junção é obrigatória e é sempre pela coluna `<outra>_id`.
- Juntar os dados do dono e da campanha na mesma consulta.
- Travar o registro enquanto se grava.
- Trocar o GUID pelo ID na entrada.
- Entrar na medição dos índices (`tools/indexes/`).

Consulta que não é "uma tabela com filtros" (a busca do caderno, o quadro) continua escrita à mão, num método do
repositório.
