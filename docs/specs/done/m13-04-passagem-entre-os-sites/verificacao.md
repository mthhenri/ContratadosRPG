# Verificação — m13-04, passagem entre os dois sites

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md). Só banco local. Roteiro e capturas
> ficam em `.artifacts/m13-04/`, só na máquina em que rodou.

## Nos dois sites abertos, com a API e o banco reais

46 de 46 conferências, em 1920×1080 e 360×800:

| Situação | Resultado |
| --- | --- |
| Tester e admin clicam no link | chegam logados no site novo, com sessão própria |
| Jogador comum | não vê o link; pedindo direto à API, 403 |
| Código usado pela segunda vez, depois de 61 s, inventado, ou com a sessão encerrada no meio | 400, com a mesma mensagem |
| Rebaixado entre pedir e trocar | 403 |
| 20 trocas do mesmo código ao mesmo tempo | uma sessão aberta |
| Onde o código aparece | só na resposta e no corpo da troca: nem no banco, nem em `GET`, nem no endereço depois de chegar |
| Recusa na chegada | diz o motivo e oferece entrar pelo login; botão de 44 px no celular |
| Sair de um site | a sessão do outro continua |

Análogos: o menu do perfil, para o link, e o acervo vazio, para a página de chegada. A migration subiu, desceu e subiu
de novo.

## Suítes

| Suíte | Resultado |
| --- | --- |
| API | 1.683 de 1.683, com 113 que pedem banco |
| Site da 4.1.4 | 4.152 de 4.152, em partes |
| Site da 5.0.0 | 781 de 781 |
| Lint | 0 erros |
| Site da 4.1.4 compilado para produção | sem o link: o endereço do site novo está vazio |

## Limites

- A forma final da entrada fica para perto da m13-15.
- Os códigos gastos ou vencidos ficam na tabela. São poucos, e não servem para nada.
