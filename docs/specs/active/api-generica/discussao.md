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
