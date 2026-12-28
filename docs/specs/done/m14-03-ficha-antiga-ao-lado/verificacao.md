# Verificação — m14-03, a ficha antiga ao lado

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md). Só banco local, com agentes
> inventados.

## Na tela, com a API e o banco de verdade

A dona terminou uma cópia de Nível 6 inteira no celular, abrindo a ficha antiga entre um passo e outro. O Mestre leu a
mesma ficha ao lado, no computador.

| Critério | Resultado |
| --- | --- |
| 1. Os mesmos números da 4.1.4 | o mesmo agente aberto nos dois sites, sem nada e depois com Maestria, duas lesões, proteção, arma modificada e dois amplificadores: atributos, números, resistências e itens iguais |
| 2. Só leitura | nenhum campo no painel; as linhas das duas fichas no banco iguais depois de ler |
| 3. Editar com o painel aberto | sem sobreposição em 1920×1080 (duas colunas e o painel) e 1366×768 (uma coluna e o painel) |
| 4. Folha | em 960×1080 e 360×800, fechar volta à mesma altura da cópia, e abrir volta à mesma altura e aba da antiga |
| 5. Quem lê | dona e Mestre; o colega recebe 403. Com a original apagada, o painel diz isso, e a cópia segue |
| 6. Selo | na cópia, com o dia; nas outras fichas, nada |
| 7. O que falta | de 8 habilidades a nenhuma, uma por escolha, depois a Personalidade e a Origem, e o aviso some |
| 8. Igual à criada do zero | uma ficha nova com as mesmas escolhas deu todas as contas iguais |

## Comparação com o análogo

No computador, o dia aberto do calendário, com a altura presa da coluna de ações. No celular, a folha do histórico da
ficha. Mesmos cabeçalhos, linhas de lista e caixas de número da ficha. Sem rolagem para o lado nos quatro tamanhos, e
alvos de 44 no celular.

Corrigido ao olhar: "Habilidades" não cabia na aba do celular, os botões do aviso tinham menos de 44, e a barra
de rolagem encostava nas linhas do painel.

## Testes

- Motores: 2.328, com 12 novos da leitura e das faltas.
- API: os módulos de ficha e o contrato, 401, com 1 novo, mais 1 novo contra o banco local.
- Site novo: 399 da ficha, da gravação e do núcleo, com 13 novos.

## Limites

- **As janelas da Loja e da lista de habilidades escurecem a tela inteira**, e a ficha antiga fica atrás delas. Quem
  escolhe precisa fechar a janela para reler. Mudar isso mexe na janela de todo o site, e é escolha do autor.
- O painel começa aberto toda vez que a cópia é aberta. Fechar vale até sair da página.
