# dependencia-circular-da-api.spec.md

> Task solta, só na API. Decisão do autor em 29/12/2026: os módulos ficam como estão, e a dependência circular entre
> eles sai. Execução pedida em 30/12/2026.

## Objetivo

Nenhum módulo da API depende de outro que dependa dele de volta. Hoje 12 módulos e o tempo real (`core/gateway`) formam um
círculo só, com 44 `forwardRef` em 27 arquivos.

## Entregáveis

1. **Sessão em `core/sessao`:** `sessao-token` e `jwt-payload` saem de `autenticacao`. Login, usuário e tempo real usam de lá.
2. **Regra de quem vê cada cena em `campanha`:** `cena-visibilidade.ts` sai de `cena`, porque o combate também a usa.
3. **Avisos do quadro em `modules/quadro-propagacao`:** o `QuadroPropagacaoModule`, já separado, ganha pasta própria, com
   o repositório, a audiência e a grade de que ele precisa.
4. **O tempo real só entrega.** O `CampanhaGateway` confere o token, guarda as conexões e emite. Não importa nada de
   `modules/`:
   - a entrada na sala da ficha vai para `modules/ficha/ficha.gateway.ts`;
   - a entrada e a saída da sala da campanha, e a presença do Caderno, vão para `modules/campanha/campanha-sala.gateway.ts`;
   - a presença de leitura vai para `modules/documento/documento.gateway.ts`;
   - rolagem, combate e documento se inscrevem em `core/gateway/avisos-internos.ts` para saber que uma ficha mudou, que um
     acesso mudou ou que uma conexão saiu. O tempo real avisa quem se inscreveu, sem conhecer ninguém.
5. **Saem todos os `forwardRef`.**
6. **A trava:** `backend/src/dependencia-circular.spec.ts` falha se dois módulos voltarem a depender um do outro, direto ou
   por um terceiro, ou se `core/` importar de `modules/`.

## Critérios de Aceite

- A trava passa com zero círculos, e falha quando um import de volta é posto de propósito.
- `grep -r "forwardRef(" backend/src` não acha nada.
- Testes, lint, tipos e build da API passam, com pelo menos os 1.674 testes de antes.
- A API sobe, com banco, e duas pessoas conectadas recebem os avisos de ficha, rolagem, combate, documento e quadro. A
  mesma conferência passa no código de antes, com os mesmos avisos.
- Rotas, nomes de sala, nomes de aviso e conteúdo dos avisos não mudam.

## Fora de Escopo

- Agrupar pastas por assunto, dividir `ficha.service.ts` ou juntar a conferência de Mestre repetida.
- O `listar` único por entidade.
- Migration, rota nova, regra do jogo e telas.
- Publicar.

## Dependências

`docs/SYSTEM.SPEC.md` §7 e §9.

## Riscos e Mitigação

- **Aviso perdido ou fora de ordem.** O tempo real sai em pedaços, um módulo por vez, e a conferência com duas pessoas roda
  no código de antes e no de depois.
- **Inscrição esquecida não dá erro.** Um teste confere que cada módulo se inscreve.
