# Verificação — m12-07, API com os dois motores

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md). Só banco local. Logs e
> capturas ficam em `.artifacts/m12-07/`, só na máquina em que rodou.

## O que mudou

- `backend/src/core/motor/`: o middleware lê `X-Motor-Regras` e guarda a versão durante o pedido; as
  conferências e a lista do que já pode ser criado ficam em `motor-registro.util.ts`.
- Os cinco arquivos da spec pegam as contas em `obterMotorDoRegistro`. `motor-consumidores.spec.ts` recusa
  a volta de `shared/regras`.
- O motor da campanha chega no vínculo já consultado (`recuperarMembro`), na cena e no encontro; o da ficha,
  na linha do combatente. Nenhuma consulta nova.

## Provas na API rodando

| Situação | Resultado |
| --- | --- |
| Salvar, Vida, imagem, tirar imagem, mover, pegar item, duplicar e excluir ficha `V5`, sem cabeçalho | 400, "Esta ficha é das regras 5.0.0. Abra o site dessa versão para alterá-la." |
| As mesmas oito em ficha `V4`, com cabeçalho `V5` | 400, com 4.1.4 no aviso |
| As mesmas oito em ficha `V5`, por quem não pode vê-la | 403, sem citar versão |
| Vida e Energia pelo combate, ficha `V5` | 400, o mesmo aviso |
| Criar ficha em campanha `V5`, ou mover para lá | 400, "Esta campanha é das regras 5.0.0…" |
| Criar campanha ou ficha com `V5`, e duplicar `V5` | 400, "Ainda não é possível criar com as regras 5.0.0…" |
| Cabeçalho `V9` ou vazio | 400, dizendo os valores aceitos |
| Ler ficha das duas versões, com `V4`, `V5` e sem cabeçalho | 200, com a marca certa |
| Salvar, Vida, imagem, tirar imagem, mover, duplicar, médias e excluir ficha `V4`, sem cabeçalho | funcionam |

Importar, mandar item para a base, criatura e NPC estão nos testes: `ficha-motor.service.spec.ts` cobre 13
operações, nos dois sentidos e com quem não tem permissão.

## Suítes

| Suíte | m12-04 | m12-07 |
| --- | --- | --- |
| `shared` | 1.427 | 1.443 de 1.443 |
| API | 1.547 | 1.626 de 1.626, com 107 que pedem banco |
| API com banco | 19 | 18 de 18 dos arquivos `*-postgres`, 5 deles da marca |
| Site | 4.144 | 4.144 de 4.144, em duas partes |

Na suíte do site, a máquina ficou sem memória e interrompeu um arquivo com 12 testes pendentes,
`painel-sem-iniciativa-mestre.page.spec.ts` (o mesmo da `P-151`). Os outros 4.132 passaram, e o arquivo
inteiro, rodado à parte, também.

Nenhum valor esperado de conta mudou. Três testes antigos mudaram só a chamada, que agora recebe o motor.
Lint sem erro e build ok nos três pacotes.

## O site em uso

Mesmo roteiro da m12-04: a Vida mudou pelo jogador, foi salva, continuou depois de recarregar e apareceu
para o mestre sem recarregar. Nenhum erro no navegador. As 27 capturas, em `1920×1080` e `360×800`, são
idênticas às da m12-04, menos o número da Vida que o próprio teste mudou.

## Revisão independente

Um revisor leu as três tarefas sem receber conclusão. Nada bloqueava. Dois pontos menores:

- Vida e Energia pelo combate davam erro interno com ficha `V5`. **Corrigido**, com teste.
- Um mestre que move a ficha de um jogador para outra campanha fica sabendo a versão dela, mesmo sem ser
  membro. Ele já podia mover a ficha antes. **Mantido**: mudar quem pode mover é decisão do autor.

## Limites

- **Antes de liberar a criação da 5.0.0, a M13 tem de resolver as listas.** Uma ficha `V5` no acervo, na
  lista da campanha ou num combate dá erro interno na resposta inteira, porque a V5 ainda não tem contas.
  Hoje isso só acontece com uma ficha marcada à mão no banco.
- Edição da campanha, do inventário do esquadrão e do Caderno não conferem a versão. É da M15.
- Só Chrome. Nada foi publicado.
