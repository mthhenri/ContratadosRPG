# m12-06-marca-no-banco.spec.md

> **[APROVADO em 27/12/2026, concluído em 28/12/2026]** [Verificação](m12-06-marca-no-banco/verificacao.md). Task 6/15 do milestone
> [`m12-motores-e-contas.spec.md`](../backlog/m12-motores-e-contas.spec.md), passo 6 do plano. Só no banco
> de teste: a publicação é da m12-08, com autorização do autor na hora.

## Objetivo

Cada campanha e cada ficha passa a guardar de qual versão das regras é. Tudo o que existe entra como
4.1.4, sem que nenhuma data de edição mude.

## Entregáveis

1. **Migration `0048`**, a da primeira publicação:
   - tabela `tipo_motor`, com `V4` (4.1.4) e `V5` (5.0.0);
   - coluna `tipo_motor_id` em `campanha` e em `ficha`, com chave estrangeira, **aceitando vazio**, porque
     a API antiga ainda cria registros entre a migration e a troca da API;
   - tudo o que existe marcado como `V4`, inclusive o que foi excluído, com o gatilho de `updated_date`
     desligado enquanto marca;
   - `DOWN` que desfaz tudo, também sem mudar data.
2. **A API grava e lê a marca.** Criar campanha e criar ficha (agente, criatura e NPC) gravam o código.
   Vazio no banco é lido como `V4`, no SQL, num lugar só por repositório.
3. **A marca viaja com o nome `motor`**, sempre o código e nunca o número interno: nas respostas de criar,
   recuperar e listar campanhas; e de criar, duplicar, recuperar, alterar e listar fichas dos três tipos.
   O campo é opcional nos contratos, como o `tipo` da ficha, para nenhum teste do site mudar.
4. **Duplicar** mantém a marca da original. **Importar** lê a marca do arquivo; arquivo sem marca é
   4.1.4. O site atual não muda, então o arquivo que ele exporta continua sem ela.
5. Nesta tarefa toda criação é `V4`. Quem escolhe a versão é a m12-07.
6. Seed de desenvolvimento, `SCHEMA.md` e contratos OpenAPI acompanham.

A segunda migration, que marca o que tiver ficado vazio e torna a coluna obrigatória, é da m12-08.

## Critérios de Aceite

1. Num banco com dados, depois da `0048` nenhuma campanha ou ficha fica sem marca, e `updated_date` de
   todas é idêntico ao de antes, inclusive nas excluídas. O gatilho volta a funcionar.
2. `db:migrate`, `db:rollback` e `db:migrate` rodam sem erro, com as datas ainda iguais.
3. A API antiga (o commit da m12-04), sobre o banco novo, cria campanha e ficha e salva a ficha. A API
   nova lê esses registros, sem marca no banco, como `V4`.
4. Criar, duplicar, importar e listar devolvem `motor`.
5. Testes da API, inclusive os que usam banco, lint e builds passam.

## Fora de Escopo

- Tornar a coluna obrigatória e publicar. É da m12-08.
- Recusar versões misturadas e aceitar pedido de 5.0.0. É da m12-07.
- Mostrar a versão em qualquer tela.

## Dependências

- [`m12-05-seletor`](../done/m12-05-seletor.spec.md).

## Riscos e Mitigação

| Risco | Como evitar |
| --- | --- |
| Todas as fichas aparecerem como editadas hoje | Gatilho desligado durante a marca e datas comparadas uma a uma |
| A API antiga quebrar no intervalo da publicação | Coluna aceita vazio, e o teste roda a API antiga de verdade |
| Vazio ser lido como erro ou como outra versão | Leitura com valor fixo `V4` no SQL e teste com registro sem marca |
