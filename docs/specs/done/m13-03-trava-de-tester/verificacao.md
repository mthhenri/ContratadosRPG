# Verificação — m13-03, trava de tester e listas com ficha 5.0.0

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md). Só banco local, com os dados de
> teste apagados no fim. Roteiros e capturas ficam em `.artifacts/m13-03/`, só na máquina em que rodou.

## A 4.1.4 não mudou

495 respostas da API, de todos os usuários do banco de teste, tiradas antes e depois da mudança: acervo,
campanhas, membros, listas, fichas, acessos, encontros, cenas, médias e prévias. **Os dois arquivos são idênticos.**

## A 5.0.0 na API rodando

Uma campanha, dois agentes, uma criatura e um encontro 5.0.0 postos direto no banco. 46 de 46 conferências:

| Situação | Resultado |
| --- | --- |
| Jogador comum, **dono** da ficha e mestre da campanha: abrir, salvar, excluir, ver acessos, listar, abrir o encontro, com e sem o cabeçalho | 403 em todas |
| O mesmo no tempo real | não entra na sala da ficha nem na da campanha |
| Jogador comum pelo site novo, em qualquer rota com login | 403, "O Contratados 5 ainda está em teste e só abre para testers e admins" |
| Convite de campanha 5.0.0 pelo site atual | 400, com o aviso de abrir o outro site |
| Promovido a tester, e depois a admin | abre tudo, com Vida 104, Defesa 18 e Esquivar 24, como no motor |
| Acervo e campanhas | cada site só com a sua versão |
| Lista da campanha com criatura de formato estranho | abre; a criatura aparece sem números |
| Encontro 5.0.0 | abre em ordem; quem tem Destreza 0 vai para o fim |
| Criar ficha 5.0.0, mesmo tester ou admin | 400, segue fechado |
| Rebaixado | recusado no pedido seguinte e na sala |

## No site novo, em 1920×1080 e 360×800

A conta de jogador para na página de acesso negado em `/`, `/fichas`, `/campanhas`, `/perfil` e
`/admin/usuarios`; a página diz o motivo e o botão "Entrar com outra conta" encerra a sessão, também pelo
teclado. Tester e admin entram. Análogo: a mesma página para quem tem acesso, com a mesma moldura e altura de
botão (44 px no celular). Corrigido na inspeção: o motivo vinha depois do texto censurado, e agora vem primeiro.

## Suítes

| Suíte | Resultado |
| --- | --- |
| `shared` | 1.927 de 1.927 |
| API | 1.671 de 1.671, com 109 que pedem banco |
| API com banco, arquivo da marca do motor | 7 de 7, 2 deles novos |
| Site da 4.1.4 | 4.144, rodados em partes; 1 falhou na leva e passou à parte (P-151). Nenhum arquivo de `frontend/` mudou |
| Site da 5.0.0 | 778 de 778 |
| Lint e build | 0 erros |

## Limites

- Quem já estava numa sala do tempo real quando deixou de ser tester continua nela até a conexão cair.
- Um combatente avulso não tem Destreza, e por isso vai para o fim da ordem num encontro 5.0.0. Fica para a M15,
  quando houver campanha 5.0.0.
- Rodada, condições, resistências, cenas e médias do esquadrão na 5.0.0 ainda avisam que não existem (M15).
