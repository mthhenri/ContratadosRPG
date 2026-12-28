# Verificação — m15-01, criar, convidar, entrar e ligar uma ficha

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md). Só banco local, com agentes
> inventados.

## Na tela, com a API e o banco de verdade

Mestre, dona da ficha, um colega e um jogador comum, cada um no próprio navegador, com os dois sites no ar.

| Critério | Resultado |
| --- | --- |
| 1. Versão | a campanha nasce 5.0.0 no banco, e cada site lista só as suas |
| 2. Jogador comum | recusado no convite e levado ao aviso; o mesmo código serviu depois para um tester |
| 3. Convite cruzado | recusado nas duas direções, com o motivo |
| 4. Só o dono liga | coberto por teste da API, com a recusa de versões misturadas |
| 5. Cópia de teste | ligada pelo celular; o Mestre viu chegar sem recarregar, e a original seguiu na 4.1.4 |
| 6. Colega | vê a carteirinha, e a resposta da API não traz Vida nem Energia |
| 7. Tamanhos | os quatro, sem rolagem para o lado, com alvos de 44 no celular |

Também: a Vida mudada na ficha aparece na campanha aberta pelo Mestre e pela dona, e quem é removido sai da tela na hora.

## Corrigido ao usar

- A página pedia tudo duas vezes, e não recebia aviso nenhum sem abrir antes uma ficha.
- A gravação da ficha 5.0.0 não avisava a campanha.
- Faltava "Campanhas" na barra do topo, e a etiqueta do papel era maior que a do site atual.

## Testes

- API: 1.727, mais os que pedem banco nos módulos de ficha, campanha e motor.
- Site novo: campanha e barra do topo, 47; ficha, páginas e rotas, 169.

## Limites

- **O espectador ainda não tem tela.** Ele lê "Esta campanha não está aberta para você" até a m15-03.
- No celular, as ações da campanha ficam dentro de "Mais" até a m15-03 trazer os atalhos.
