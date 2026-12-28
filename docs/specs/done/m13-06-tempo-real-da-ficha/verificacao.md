# Verificação — m13-06, tempo real da ficha

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md). Só banco local.

## Três telas na API de verdade

A `SincroniaFicha` do site novo rodou fora do navegador, com a API compilada, o Postgres e o `socket.io-client`: duas
telas de quem edita e uma de quem só visualiza.

| Situação | Resultado |
| --- | --- |
| Dois golpes ao mesmo tempo, de 12 e 7 | 50 de Vida vira 31 nas três telas |
| Aviso de uma mudança de Vida | 352 bytes |
| Mudar história, anotações e aparência | quem só visualiza recebe a aparência e nunca o texto privado |
| Duas pessoas na mesma parte, sem se ver | vale a última, e só quem perdeu é avisado |
| API derrubada por 1 minuto, com mudanças nas duas telas | nada se perde; tudo é enviado 1,3 s depois de ela voltar |
| Fichas no fim | as duas de quem edita são idênticas à da API, e as três estão na mesma revisão |
| Quem não tem acesso | não abre a ficha nem entra na sala |
| Acesso retirado com a tela aberta | não recebe mais nada |

## Nos testes sem rede

- Resposta perdida, envio repetido, revisão que falta, revisão repetida, página recarregada no meio, mudança recusada,
  acesso perdido e números diferentes dos da API.
- 300 mudanças sorteadas em três telas, com quedas e avisos perdidos: as três terminam iguais à API.
- O aviso de "acesso retirado", da 4.1.4, agora vai também às duas salas da 5.0.0. A sala da 4.1.4 recebe o mesmo.

## Suítes

API 1.706 (122 pedem banco; as da ficha rodaram à parte, com banco), site novo 806, site da 4.1.4 4.152. Lint sem erro.

## Limites

- Ainda não há tela que use a sincronia: a conferência no navegador é da m13-08.
- Fechar a aba com mudanças por enviar pede confirmação, mas quem confirma perde o que faltava.
