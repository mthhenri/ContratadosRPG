# Verificação — m13-09, habilidades e identidade

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md). Só banco local.

## Na tela, com a API de verdade

Um roteiro fez o caminho inteiro e apagou a ficha que criou.

| Situação | Resultado |
| --- | --- |
| Setas do teclado nas abas | trocam a aba; a que já abriu guarda o que estava sendo escrito |
| "Escolher" no Nível 0 | mostra só o que cabe; com duas de classe, o Nível e a lista fecham |
| Evasão pela lista inteira | a busca acha "evasao", e ela entra sozinha no Nível 2, o primeiro geral vago |
| Número do Couro Grosso | abre a conta, com Vigor e metade do Nível |
| Habilidade da mesa com +1 na Defesa | a Defesa sobe 1 na hora |
| Personalidade no Nível 7 | pede dois textos e vale o da 1ª Fortificação |
| Trocar a Fortificação por habilidade | avisa que o segundo texto não vale mais |
| Maestria sem o atributo | entra e avisa "pede 6 em Vigor"; as 30 aparecem na lista |
| Fobia diante do gatilho | tira um dado de todo teste |
| Mudar de Combatente para Suporte | nenhuma habilidade some; os Níveis dizem o que não cabe |
| Quem só visualiza | vê as habilidades, não recebe história nem anotações, e não tem o que tocar |

## Comparação com o análogo

Análogos: as abas, a lista de habilidades e o seletor da 4.1.4. Mesma barra de abas, filete por origem, custo em azul à
direita e lista em janela. Mudou de propósito: o texto do livro aparece já na lista, e a origem virou grupo em vez de
filtro. Vistos 1920×1080, 1366×768, 960×1080 e 360×800, sem rolagem para o lado e com alvos de 44 px no celular. No
celular, só a aba aberta mostra o nome, e ele pode sair cortado, como na 4.1.4.

Corrigido ao olhar: "0 E" nas passivas, texto da história dentro de uma caixa preta, "Ver tudo" fora do alinhamento e
"Escolher" num Nível que a mesa já tinha fechado.

## Testes

- Site novo: 898 de 898. `shared`: 2.248 de 2.248. API: 1.706 passaram; 122 pedem banco e ficam de fora.
- `motores/v5/textos` compara cada habilidade e cada Maestria com `docs/core/sistema-v5.0.0.md`.
- O site da 4.1.4 não mudou nenhum arquivo, e a suíte dele não rodou de novo.

## O que fica para depois

- Gastar a Energia da habilidade, os efeitos que duram, o +1 dado da Área e a Energia que a Cicatriz devolve: m13-12.
- Escolher tudo num passo a passo: m13-13.
