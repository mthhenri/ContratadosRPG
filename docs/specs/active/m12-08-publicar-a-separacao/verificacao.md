# Verificação — m12-08, ensaio da publicação

> 2026-12-28, tudo local. Nada foi publicado. O roteiro e a saída ficam em `.artifacts/m12-08/`, só na máquina em que
> rodou.

> **Depois deste ensaio** a M13 trouxe outras migrations, a partir da `0049`
> ([m13-04](../../done/m13-04-passagem-entre-os-sites.spec.md)). A publicação precisa de um ensaio novo.
>
> **29/12:** a migration que aqui se chama `0049`, a que tornava a marca obrigatória, foi descartada pelo autor. As linhas
> dela na tabela ficam só como registro do que foi ensaiado.

Banco separado, cópia do banco de desenvolvimento com o esquema que a `master` tem hoje (16 campanhas, 36 fichas, 19
delas excluídas, 2 livros). Imagens feitas com o `Dockerfile` da `master` e da `contratados-5`, na ordem do
`cloudbuild.yaml`.

| Etapa | Resultado |
| --- | --- |
| `0048` com a API de hoje em uso | 28 salvamentos durante a migration, nenhum erro, o mais lento em 12 ms |
| Conteúdo e datas de todas as tabelas | idênticos, fora a ficha salva pelo próprio teste |
| Passo dos livros | não altera nada |
| API de hoje sobre o banco novo | cria campanha e ficha, salva, muda a Vida, duplica e exclui |
| API nova contra a de hoje | 220 leituras com três usuários, respostas iguais fora o campo novo `motor` |
| API nova | cria, salva, muda a Vida, duplica e exclui |
| Volta da primeira | a API de hoje abre e salva o que a nova criou |
| `0049` | marcou as 2 campanhas e 4 fichas que a API de hoje criou no meio, sem mudar conteúdo nem data |
| API nova com a marca obrigatória | funciona; a API de hoje deixa de criar, como esperado |
| Volta da segunda | desfeita a `0049`, a API de hoje volta a criar; desfeita a `0048`, também |
| Site compilado, antes e depois | 217 arquivos: 216 iguais fora os nomes gerados, e 1 em que só mudam nomes curtos de variável |

Testes sobre a mesma versão: na [m12-15](../../done/m12-15-conferencia-geral/verificacao.md).

## Limites

- A instalação das ferramentas de compilação do sistema (`apt-get`) saiu da imagem do ensaio, porque a rede daqui não a
  alcança. Ela é igual na `master`.
- O banco do site no ar não foi consultado. Se houver nele uma alteração feita à mão, o ensaio não a vê.
- O número de campanhas do site no ar é outro; o tempo da migration cresce com ele, mas são duas tabelas pequenas.
