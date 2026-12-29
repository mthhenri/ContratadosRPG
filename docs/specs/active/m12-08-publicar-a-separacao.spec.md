# m12-08-publicar-a-separacao.spec.md

> Task 8/15 do milestone [`m12-motores-e-contas.spec.md`](../backlog/m12-motores-e-contas.spec.md), passo 10 do
> plano. **A publicação só anda com a autorização do autor na hora.**

## Objetivo

Levar ao site no ar a separação das versões das regras: a API nova e a marca de versão no banco. Tudo o que existe
fica marcado como 4.1.4, e nada muda para quem joga.

## Entregáveis

1. **Publicação.** A `contratados-5` entra na `master`. O Cloud Build roda as migrations da `0048` em diante e
   depois troca a API. O site é compilado de novo, igual ao de hoje.
2. **[Passo a passo](m12-08-publicar-a-separacao/passo-a-passo.md)** com a cópia de segurança e o caminho de volta, e o
   [ensaio](m12-08-publicar-a-separacao/verificacao.md) num banco local.

> **Uma publicação só, por decisão do autor em 29/12/2026.** Havia uma segunda, que preenchia o `tipo_motor_id` vazio e
> o tornava obrigatório. Ela saiu: a coluna continua aceitando vazio, e vazio vale `V4`, resolvido em
> `backend/src/core/motor/motor.sql.ts`. Nenhum código dependia da coluna obrigatória.

## Critérios de Aceite

- Ensaio da publicação e da volta, com as imagens do `Dockerfile`, sem falha.
- Site compilado antes e depois: iguais, fora nomes gerados.
- No ar, depois da publicação: entrar, abrir uma ficha, mudar a Vida e recarregar.
- Uma sessão no site no ar corre sem diferença.

## Fora de Escopo

- Criar campanha ou ficha 5.0.0 e qualquer tela: M13.
- Número de versão novo e nota para os jogadores: nada muda para eles.

## Dependências

m12-04 a m12-07 em `done/`. Autorização do autor na hora.

## Riscos e Mitigação

- **A API nova falhar no ar.** Volta pelo Cloud Run, sem mexer no banco: a API anterior funciona com a coluna nova.
- **Dia de jogo.** Publicar longe da sessão.
