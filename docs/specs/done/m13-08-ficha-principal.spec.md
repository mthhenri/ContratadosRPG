# m13-08-ficha-principal.spec.md

> Task 8 do milestone [`m13-site-v5-e-ficha.spec.md`](../backlog/m13-site-v5-e-ficha.spec.md), passo 26 do plano.

## Objetivo

Um tester abre o site da 5.0.0, vê as suas fichas, cria uma e joga com a parte principal dela: atributos, Vida,
Energia, limite do turno, Defesa e reações, resistências, condições, lesões e Sanidade.

## Entregáveis

1. **Lista de fichas** (`/fichas`): cartão com nome, classe, Nível, Vida e Energia; criar, duplicar e excluir.
2. **Criar ficha:** pede nome, classe e arquétipo, e abre um agente de Nível 0 com a Vida e a Energia cheias. O passo a
   passo da criação é a m13-13.
3. **Página da ficha** (`/fichas/:id`), com o estado de gravação sempre à vista:
   - **Identidade:** nome, cor, imagem, classe e arquétipo, Nível, Prestígio, Patente, Dinheiro e dívida;
   - **Saúde:** Vida, Energia e gasto do turno, cada um com o máximo que abre a conta; Machucado; Morrendo com a DT do
     próximo teste; as faixas de Energia negativa com a penalidade de cada uma;
   - **Defesa:** Defesa, Esquivar, Bloquear, Resistir, Aparar (com a Maestria) e as resistências;
   - **Atributos:** o valor, os dados e o bônus do teste e a DT, com a edição dos pontos;
   - **Números de jogo:** deslocamento, Iniciativa, percepção, DT de personagem, inventário;
   - **Condições, Lesões e Sanidade:** pôr, mudar e tirar;
   - **Histórico:** quem mudou, quando e o quê, com a volta a um ponto.
4. **No motor:** o nome e o efeito curto de cada condição, de cada penalidade de Energia, das próteses, e os nomes dos
   graus de lesão e dos pesos de cena; a conta dos pontos de atributo que o Nível dá.

## Critérios de Aceite

1. Todo número calculado da tela abre a conta.
2. Marcar uma condição muda os números na hora, e a conta diz o nome dela. As que vêm de outra aparecem com a causa.
3. Vida e Energia vão como diferença. Digitar o total também manda a diferença.
4. Uma segunda lesão do mesmo grau no mesmo atributo vira uma do grau seguinte.
5. Vida em 0, faixa de Energia sem penalidade, pontos de atributo fora da conta, Patente que não é a do Prestígio, 3
   Mortais e Traumas acima do limite geram aviso, com o próximo passo, e nenhum impede nada.
6. Quem só visualiza vê tudo e não muda nada.
7. Voltar a um ponto anterior pede confirmação, e o histórico mostra a volta.
8. A lista só mostra fichas 5.0.0. O site da 4.1.4 continua igual.
9. Funciona por teclado e em 1920×1080, 1366×768, 960×1080 e 360×800, sem rolagem para o lado.

## Fora de Escopo

- Personalidade, Origem, Maestria, habilidades e o que depende da Cicatriz (m13-09); itens (m13-10); fragmentos
  (m13-11); rolar e receber um golpe pela ficha (m13-12); a criação guiada (m13-13).
- Dar acesso a outra pessoa: a ficha é avulsa até a M15.
- O visual novo.

## Decisões de implementação

- **Análogo visual:** `acervo.page`, `cartao-ficha-acervo`, `visualizar.page`, `ficha-visualizacao`, `ficha-reacoes`,
  `ficha-resistencias` e `ficha-sanidade` da 4.1.4: os mesmos cartões "//", ladrilhos, painéis com filete e coluna de
  ações.
- **Nada novo em `shared/ui/`.** Os componentes da ficha moram em `modules/ficha/componentes/` e compõem os primitivos.
- **A linha de Vida não usa `app-barra-recurso`:** ele não aceita Energia negativa nem abre a conta do máximo.
- **Contas e gravação fora das telas:** os componentes leem os sinais de `FichaAgenteStore` e mandam mudanças. As regras
  vêm do motor.
- **A DT de Morrendo fica guardada até o fim da cena**, porque quem cai de novo continua de onde parou.
- **Duplicar** abre a ficha e cria outra com o mesmo conteúdo, sem histórico nem imagem.

## Dependências

- [`m13-07`](m13-07-conta-aberta-e-ajuste.spec.md).

## Riscos e Mitigação

| Risco | Como evitar |
| --- | --- |
| A página virar um componente enorme, como a da 4.1.4 | Um componente por cartão, e a página só os arruma |
| O jogador perder o fio com avisos demais | O aviso mora ao lado do que ele explica, com um botão que resolve |
