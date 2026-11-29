# quadro-02-mural.spec.md

> Task 2/9 de [`quadro-investigacao-campanha.spec.md`](../backlog/quadro-investigacao-campanha.spec.md).
> O análogo de comportamento e de forma é `quadro-investigacao-campanha/prototipo-cena.html`.

## Objetivo

Entregar a tela do quadro com notas, documentos e fotos. Ela segue as regras da `quadro-01` e
serve aos três papéis. Páginas, trechos, pontos na foto, presença ao vivo e a cena vêm nas tarefas
seguintes.

## Entregáveis

1. **Rotas:**
   - `/campanhas/:campanhaId/quadro` para mestre e jogador, com entrada na navegação da campanha;
   - `/campanhas/:campanhaId/espectador/quadro` para o espectador, no padrão de rotas dele.

   O jogador cai no quadro dos jogadores. O mestre cai no dele, com o seletor "Meu quadro /
   Quadro dos jogadores · N novas"; o segundo é só leitura, com "Marcar como lidas".
2. **Mural:**
   - cortiça sem grade;
   - arrastar o fundo move a vista;
   - roda e pinça dão zoom no ponto;
   - "Ver tudo" enquadra;
   - tela cheia;
   - a vista é lembrada por quadro neste navegador, com `localStorage` em try/catch.
3. **Itens:**
   - **Nota:** papel na cor da categoria.
   - **Documento:** papel claro com "Documento · Biblioteca".
   - **Foto:** polaroide com a imagem da Biblioteca.

   Todos têm pino vermelho, leve rotação e autor. Os selos são:
   - "Nova", para o mestre no quadro dos jogadores;
   - "Só você vê", para item privado;
   - "Dos jogadores", para item levado ao quadro do mestre;
   - o nome de quem segura o item, reservado para a `quadro-06`.

   O arrasto é livre e grava ao soltar.
4. **Barra de quem edita:** "+ Nota", "Ligar", "+ Zona", "Categorias", "Sumário", "Ver tudo" e tela
   cheia. Só leitura mostra o chip "Só leitura" e esconde a criação.
5. **Fios:**
   - arrastar a partir do pino de um item e soltar em outro cria o fio;
   - o modo "Ligar" é a alternativa por clique e por teclado;
   - a curva tem caída, sombra e etiqueta no meio;
   - "em dúvida" deixa o fio tracejado;
   - tocar o fio abre rótulo, dúvida e "Cortar o fio".
6. **Categorias:**
   - o painel cria, renomeia, troca a cor (da paleta) e exclui;
   - a legenda flutuante mostra as categorias com contagem, e clicar destaca os itens delas;
   - na primeira abertura de um quadro sem categorias, aparece a sugestão da `quadro-01`;
   - no só leitura, o painel lista as categorias sem editar.
7. **Zonas:** criar, renomear, arrastar e excluir.
8. **Inspetor do item selecionado:**
   - na nota, título, texto e categoria;
   - "Só eu vejo" para o jogador nos itens dele;
   - "Ligar" e "Tirar do quadro".

   No só leitura do mestre aparece "Levar para o meu quadro". Ele vira "Já está no seu quadro"
   quando o item já está lá.
9. **Sumário:** itens agrupados por categoria e "ir até o item".
10. **Biblioteca no quadro:**
    - "Prender no quadro" a partir da Biblioteca;
    - para o jogador, só aparecem documentos revelados;
    - prender um documento que já está no quadro leva até ele.

    **Notas fora do quadro** (decisão do autor, 2026-11-29): tirar uma nota do quadro nunca a apaga.
    O quadro de origem dela mostra a lista das notas que não estão presas nele, com "Prender de
    novo". A lista segue a mesma regra de privacidade do quadro, e no só leitura não tem ação.
11. **Tempo real:**
    - aplica os eventos da `quadro-01`;
    - refaz o `GET` ao reconectar;
    - o item privado de outro jogador nunca é desenhado (já não chega).
12. **Teclado:**
    - Tab percorre os itens;
    - setas movem (Shift move mais);
    - Enter abre o inspetor;
    - Delete tira do quadro;
    - Esc sai do modo ou da seleção;
    - foco visível em itens e fios.
13. **Componentes de `shared/ui`** em barra, painéis, campos, segmentado, chips e confirmação. Se
    faltar variante, pergunte ao autor antes de contornar (`CLAUDE.md`, biblioteca obrigatória).
14. **Técnica de desenho:** decidida por medição com 300 itens e 600 fios, e registrada no
    relatório.
15. **`docs/design/DESIGN.md`:** seção do quadro, com a cortiça como exceção sancionada aos
    tokens.

## Critérios de Aceite

1. O jogador cria uma nota, e o outro jogador, o espectador e o mestre (no seletor) a veem sem
   recarregar.
2. A nota privada de um jogador aparece para o autor e para o mestre, e não aparece para outro
   jogador nem para o espectador.
3. "Levar para o meu quadro" põe o mesmo item no quadro do mestre. Uma edição do jogador aparece
   nos dois quadros.
4. O teclado cobre mover, ligar, abrir e tirar sem mouse.
5. Gate visual (`CLAUDE.md`, skills `design-fidelity` e `verify`):
   - **Análogo:** `prototipo-cena.html`.
   - **Viewports:** `1920×1080`, `1366×768`, `960×1080` e `360×800`.
   - **Estados:** quadro vazio com sugestão de categorias, cheio, arrastando, fio sendo puxado,
     modo Ligar, inspetor, painel de categorias, sumário, legenda com destaque, só leitura do
     mestre, espectador, jogador com item privado e quadro do mestre com item "Dos jogadores".
   - **Capturas** em `.artifacts/quadro-02-mural/`.
6. `npm run repo:test`, lint e builds passam.

## Fora de Escopo

- Páginas no quadro (`quadro-03`).
- Trecho e ponto na foto (tarefas 04 e 05).
- Mãos ao vivo (`quadro-06`).
- A cena de Investigação (`quadro-07`).
- Linha do tempo (`quadro-09`).

## Dependências

- `quadro-01-contrato-e-backend` em `done/`.
- `docs/design/DESIGN.md` e `docs/design/tema/`.
- O anexo `prototipo-cena.html`.

## Riscos e Mitigação

- **Gesto no celular.** Um toque não pode virar arrasto: o limiar de movimento é maior no toque, a
  pinça usa dois dedos e o pino tem alvo de 44px no toque. Isso é verificado em `360×800`.
- **Duplo clique com captura de ponteiro.** No protótipo, o `dblclick` nativo se perdeu com a
  captura de ponteiro. Detecte o toque duplo pelo próprio `pointerdown`.
