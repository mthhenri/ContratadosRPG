# m12-08-publicar-a-separacao.spec.md

> Task 8/15 do milestone [`m12-motores-e-contas.spec.md`](../backlog/m12-motores-e-contas.spec.md), passo 10 do
> plano. **Cada publicação só anda com a autorização do autor na hora.**

## Objetivo

Levar ao site no ar a separação das versões das regras: a API nova e a marca de versão no banco. Tudo o que existe
fica marcado como 4.1.4, e nada muda para quem joga.

## Entregáveis

1. **Primeira publicação.** A `contratados-5` entra na `master`. O Cloud Build roda as migrations da `0048` em diante e
   depois troca a API. O site é compilado de novo, igual ao de hoje.
2. **Segunda publicação.** A migration
   ["Motor de regras obrigatório"](m12-08-publicar-a-separacao/Motor%20de%20regras%20obrigatorio%20em%20campanha%20e%20ficha.sql)
   marca o que sobrou e torna a marca obrigatória. Ela fica aqui, fora da pasta das migrations, até a primeira ter um
   dia no ar sem defeito: antes disso, a API anterior ainda pode voltar. O número dela sai quando entrar na pasta.
3. **[Passo a passo](m12-08-publicar-a-separacao/passo-a-passo.md)** com a cópia de segurança e o caminho de volta, e o
   [ensaio](m12-08-publicar-a-separacao/verificacao.md) num banco local.

Junto da segunda, os testes com banco e o SQL de ferramenta que criam campanha ou ficha sem marca passam a informá-la:
`glossario-postgres.spec.ts`, `dispositivo-postgres.spec.ts`, `transcricao-postgres.spec.ts` e
`explain-busca-campanha.sql`.

## Critérios de Aceite

- Ensaio das duas publicações e das duas voltas, com as imagens do `Dockerfile`, sem falha.
- Site compilado antes e depois: iguais, fora nomes gerados.
- No ar, depois de cada publicação: entrar, abrir uma ficha, mudar a Vida e recarregar.
- Uma sessão no site no ar corre sem diferença.

## Fora de Escopo

- Criar campanha ou ficha 5.0.0 e qualquer tela: M13.
- Número de versão novo e nota para os jogadores: nada muda para eles.

## Dependências

m12-04 a m12-07 em `done/`. Autorização do autor para cada publicação.

## Riscos e Mitigação

- **A API nova falhar no ar.** Volta pelo Cloud Run, sem mexer no banco: a API anterior funciona com a coluna nova.
- **Voltar depois da segunda.** A API anterior não cria nada com a marca obrigatória. É preciso desfazer
  essa migration antes.
- **Dia de jogo.** Publicar longe da sessão.
