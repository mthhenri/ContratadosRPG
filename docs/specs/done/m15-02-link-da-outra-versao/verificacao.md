# Verificação — m15-02, o link da outra versão

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md), com os dois sites e a API no ar.

| Critério | Resultado |
| --- | --- |
| 1. Site atual | nenhum arquivo dele mudou; o link de uma 5.0.0 mostra "Campanha não encontrado(a)", o texto que ele já tinha |
| 2. Nada se cruza | onze rotas de seis módulos com três pessoas: 404 no site atual e 409 no novo; gravar também é recusado |
| 2. Quem não é membro | "Acesso não autorizado", como em qualquer campanha alheia |
| 3. Botão | chega à mesma campanha no site atual, passando pelo login quando a pessoa não estava nele |
| 4. Tamanhos | os quatro, sem rolagem para o lado e sem aviso de erro por cima; alvos de 44 no celular |

A campanha 4.1.4 continua abrindo normalmente no site dela.

## Testes

- API: 11 do guard e 1 contra o banco local. Site novo: 5.

## Limites

- **O site atual repete a frase uma vez por parte da página**, como já faz com qualquer campanha que não existe.
- Cenas, encontros e documentos abertos pelo id deles, e não pela campanha, seguem só com a permissão de membro. Nenhum
  link leva a eles sem passar pela campanha.
