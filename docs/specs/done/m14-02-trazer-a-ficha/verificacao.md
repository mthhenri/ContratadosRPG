# Verificação — m14-02, trazer a ficha

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md). Só banco local, com agentes
> inventados.

## Na tela, com a API e o banco de verdade

A dona trouxe a ficha no computador, o Mestre da campanha editou a cópia no celular, e um colega e um jogador comum
tentaram abrir. O banco foi lido a cada passo.

| Critério | Resultado |
| --- | --- |
| 1. Original intacta | a linha inteira no banco é a mesma depois de trazer, editar, trocar a foto e apagar a cópia; o arquivo da foto também |
| 2. Fora do site atual e da campanha | não aparece na lista de fichas, na da campanha nem abre por lá |
| 3. O que vem | nome, foto em outro arquivo, cor, história, anotações, Nível 6, 14 de Prestígio, atributos, D$ 1.750 e Analista; Vida e Energia cheias |
| 4. O que não vem | habilidades, itens, amplificadores, fragmentos, Maestria, Personalidade, Origem, lesões e marcas vazios |
| 5. Quem traz | o Mestre é recusado; Civil, criatura, NPC e ficha 5.0.0 também |
| 6. Uma cópia só | dois pedidos juntos criam uma; apagada, volta com o nome e o dinheiro de agora da original |
| 7. Mestre | abre, edita, e a dona vê na hora; o colega é recusado; se a original sai da campanha, o Mestre perde a cópia |
| 8. Jogador comum | recusado nas três rotas |
| 9. Migration | sobe, desce e sobe |

## Comparação com o análogo

Análogo: a própria lista de fichas. Mesma caixa, mesmo cartão com o retrato à esquerda, mesmos botões e a mesma janela
de confirmação. Vistos 1920×1080, 1366×768, 960×1080 e 360×800, sem rolagem para o lado e com alvos de 44 no celular.

Corrigido ao olhar: "Abrir a cópia" tinha a mesma cor de "Apagar a cópia", e o botão de trazer quebrava em duas linhas no
celular.

## Testes

- Motores: 2.316, com 11 novos da tradução. A trava de lint entre os motores ganhou 2, do ponto novo.
- API: 1.721, com 15 novos, mais 7 novos contra o banco local.
- Site novo: a ficha, a lista e a gravação, com 5 novos da lista.

## Limites

- A cópia da foto no armazenamento da nuvem foi testada só com o serviço imitado. No disco local, de verdade.
- Quem deixa de ser Mestre com a cópia aberta na tela para de gravar na hora, mas recebe os avisos até a tela reconectar.
