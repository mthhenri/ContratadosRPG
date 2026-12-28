# m13-06-tempo-real-da-ficha.spec.md

> Task 6 do milestone [`m13-site-v5-e-ficha.spec.md`](../backlog/m13-site-v5-e-ficha.spec.md), passo 25 do plano.

## Objetivo

Quem está com uma ficha 5.0.0 aberta vê na hora o que outra pessoa mudou. Sem internet, a ficha continua na tela e o que
foi mudado segue quando ela volta.

## Entregáveis

1. **O aviso na API** (`backend/src/modules/ficha-agente/ficha-agente.gateway.ts`): `ficha-agente:entrar`,
   `ficha-agente:sair` e `ficha-agente:mudou`. O aviso leva só a revisão nova e o resumo. Sai depois da gravação.
2. **Duas salas por ficha:** a de quem edita e a de quem só visualiza. A segunda recebe a revisão sem as partes
   privadas. Entrar exige a permissão de visualização, conferida no banco, e quem perde o acesso sai das duas.
3. **A sincronia no site novo** (`frontend-v5/src/app/modules/ficha/sincronia/`), sem depender de tela:
   - a mudança aparece antes da resposta da API;
   - as mudanças seguem em série, em envios com código próprio, e o que não chegou é mandado de novo com o mesmo código;
   - cliques seguidos no mesmo número viram um envio só;
   - revisão que falta é buscada, e a que já veio é ignorada;
   - o que ainda não foi enviado fica guardado na aba e sobrevive a recarregar a página;
   - o resumo da API é comparado com o da tela, e a ficha é aberta de novo se forem diferentes.
4. **Os avisos à pessoa:** sem conexão, mudança dela trocada por outra pessoa na mesma parte, elemento que outra pessoa
   removeu, mudança recusada e acesso perdido.

## Critérios de Aceite

1. Com duas pessoas na mesma ficha, a mudança de uma aparece para a outra, e as duas terminam com a mesma ficha.
2. Dois golpes ao mesmo tempo, de duas telas, descontam os dois nas duas.
3. Com a API fora do ar por 1 minuto no meio de uma edição, nada se perde, e o outro lado recebe tudo depois.
4. A resposta que se perde no caminho não faz a mudança contar duas vezes.
5. Quem muda uma parte por cima de outra pessoa sem ter visto a mudança dela faz a tela dela avisar.
6. Quem só visualiza não recebe `textos.historia` nem `textos.anotacoes` em aviso nenhum.
7. O aviso de uma mudança de Vida tem menos de 1 KB.
8. As salas e os avisos da 4.1.4 não mudam.

## Fora de Escopo

- A tela da ficha (m13-08) e a conta aberta (m13-07).
- Avisos na campanha, na lista e no combate (M15).

## Decisões de implementação

- **Recuperar pelo número da revisão**, e não pelo recurso pronto do Socket.IO. O recurso guarda 2 minutos de avisos, e
  mudaria também a 4.1.4. A revisão recupera qualquer tempo, e sobrevive a reiniciar a API.
- **A sincronia não usa Angular.** Uma classe comum recebe por fora como falar com a API e onde guardar. Assim, ela é
  testada com a API de verdade, sem navegador.

## Dependências

- [`m13-05`](../done/m13-05-formato-e-gravacao.spec.md).

## Riscos e Mitigação

| Risco | Como evitar |
| --- | --- |
| A mudança da pessoa piscar na tela quando chega a de outra | A tela mostra a ficha confirmada com as mudanças pendentes por cima |
| Fila guardada de uma ficha que mudou de formato | Mudança que não se aplica mais é descartada, com aviso |
