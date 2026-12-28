# m12-04-mover-as-contas.spec.md

> **[APROVADO e concluído em 27/12/2026]** [Verificação](m12-04-mover-as-contas/verificacao.md). Task 4/15 do milestone
> [`m12-motores-e-contas.spec.md`](../backlog/m12-motores-e-contas.spec.md), passos 4 e 9 do plano. O autor
> escolheu "Fazer e mostrar no fim".

## Objetivo

Pôr as contas da 4.1.4 numa pasta só delas, `shared/src/motores/v4`, para a 5.0.0 nascer ao lado sem
se misturar. Nenhuma conta muda, e ninguém que usa o site percebe diferença.

## Entregáveis

1. **Mudança de pasta.** As 13 pastas de `shared/src/regras` vão para `shared/src/motores/v4` com
   `git mv`, para o histórico de cada arquivo continuar legível. Só mudam os caminhos de importação e
   os três testes que leem arquivos por caminho relativo.
2. **Apelido.** `@contratados-rpg/shared/regras/*` continua valendo e aponta para `motores/v4`: no
   `exports` do `shared/package.json`, que a API usa, e em uma linha de `paths` do
   `frontend/tsconfig.json`, que o site usa. Nenhum importador da API ou do site é editado.
3. **Trava entre as pastas.** Regra de lint do `shared`, como erro, resolvida pelo caminho real do
   arquivo importado, e não pelo texto da importação:
   - `motores/v5` só importa de dentro de `motores/v5`. As listas e os formatos da 4.1.4 em
     `shared/src/enums` e `shared/src/dtos` ficam barrados;
   - nada em `shared/src` importa `motores/v5`, a não ser a própria pasta e o seletor
     `motores/motor.ts`, da m12-05. O seletor também não é importado por mais ninguém ali, porque
     traria a V5 junto;
   - vale para importação comum, de tipo, reexportação, `import()` e `require()`;
   - a trava tem teste próprio, porque a pasta `v5` ainda não existe.
4. **Documentos.** Caminho novo em `SYSTEM.SPEC.md`, `CONVENTIONS.md`, `SCHEMA.md`, `AGENTS.md` e
   `CLAUDE.md`, nas duas cópias das skills, em `docs/context/` e nas specs que ainda estão no backlog.
   `shared/regras/<área>` como nome de importação continua certo e não muda.

## Critérios de Aceite

1. Os 1.403 testes atuais do `shared` passam com os mesmos nomes. A diferença nos arquivos de teste é
   só de caminho, nunca de valor esperado.
2. O JavaScript compilado de cada arquivo movido é igual ao de antes, fora os caminhos de importação.
3. API: 1.547 testes passam e 102 não rodam por falta de banco, como na
   [base da m12-03](../done/m12-03-ambiente-de-teste/verificacao.md). Os 14 que rodaram com banco passam
   de novo.
4. Site: os mesmos 4.144 testes, pelo nome. Uma falha só conta como regressão se continuar quando o
   arquivo rodar à parte.
5. Lint sem erro e build dos três pacotes. Em `frontend/`, o único arquivo alterado é o
   `tsconfig.json`.
6. A trava recusa V4 que importa V5, V5 que importa V4 e V5 que importa as listas da 4.1.4, e aceita as
   importações certas.
7. Com a aplicação real, entrar, abrir uma ficha e mudar a Vida funcionam; as sete telas de Simulação e
   a de Regras abrem em `1920×1080` e `360×800`, com o mesmo conteúdo de texto da m12-03.
8. `diff CLAUDE.md AGENTS.md` e `diff -r .claude/skills .agents/skills` saem vazios. `repo:test` e
   `repo:verificar` passam.

## Fora de Escopo

- Mudar, corrigir ou simplificar qualquer conta. Erro antigo vai para o `PROBLEMS.md`.
- Criar `motores/v5`, o seletor `motor.ts` ou qualquer conta da 5.0.0. São da m12-05 e da m12-09.
- Tirar as listas e os formatos da 4.1.4 de `shared/src/enums` e `shared/src/dtos`.
- Editar tela, serviço, teste ou lint do site. Impedir que o site importe o seletor é da m12-05,
  quando ele existir.
- Specs em `done/`, `HISTORY.md` e `PARIDADE-M1.md`: contam o passado, com os caminhos da época.

## Dependências

- [`m12-03-ambiente-de-teste`](../done/m12-03-ambiente-de-teste.spec.md), pela base de comparação.

## Riscos e Mitigação

| Risco | Como evitar |
| --- | --- |
| Uma conta mudar junto com o caminho | Comparar o JavaScript compilado antes e depois, além dos testes |
| A pasta antiga em `shared/dist` esconder uma importação quebrada | Apagar `shared/dist` antes de compilar e medir |
| A trava parecer ligada e não barrar nada | Teste próprio, com casos que têm de falhar |
