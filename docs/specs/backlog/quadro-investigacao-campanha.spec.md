# quadro-investigacao-campanha.spec.md

> **Guarda-chuva.** Promove a `I-042` (`docs/context/IDEAS.md`). A primeira versão (2026-11-25)
> tratava o quadro como uma superfície à parte. Em 2026-11-28, depois dos mockups da cena de
> Investigação e de um protótipo clicável, o autor redefiniu o quadro como **o lugar onde tudo da
> investigação se encontra**: notas, documentos e fotos da Biblioteca e as páginas do Caderno
> viram uma coisa só. Esta spec substitui a anterior e não se implementa direto: a implementação
> segue as tarefas `quadro-01` a `quadro-09`, listadas abaixo.
>
> Anexos em `quadro-investigacao-campanha/`:
> - `prototipo-cena.html`: o protótipo clicável aprovado, com dados fictícios. Mostra a cena, o
>   quadro unificado, as ligações por trecho, os itens privados e as mãos ao vivo. É a fonte de
>   comportamento e de forma.
> - `design.md`: o objeto (cortiça, papel, pino e fio) e a interface sobre o mural.
> - `pendencias.md`: a revisão de 2026-11-25 e as decisões que a fecharam.
> - `prototipo.html`: o protótipo da primeira versão. É histórico e vale só para o desenho do
>   objeto.

## Objetivo

Cada campanha tem **dois quadros de cortiça**, um do mestre e um dos jogadores. Neles, as pessoas
prendem **itens** com pino, movem-nos livremente, agrupam-nos por categoria e zona e os ligam com
fio vermelho. Um item é **o mesmo objeto** onde quer que apareça: editar uma página no quadro muda
a página no Caderno, e editar no Caderno muda no quadro.

## Modelo (o que todas as tarefas compartilham)

- **Item:** o conteúdo. Existe uma vez só e pode ter quatro formas:
  - **Nota:** papel pequeno com título e texto. É nova e nasce no quadro.
  - **Documento:** um documento de texto da Biblioteca (`documento` com tipo `TEXTO`).
  - **Foto:** um documento de imagem da Biblioteca (`documento` com tipo `IMAGEM`).
  - **Página:** uma página do Caderno (`pagina_caderno`). É folha grande, com texto rico.
- **Lugar:** a presença de um item num quadro, com posição, largura, rotação e categoria. O mesmo
  item pode ter um lugar em cada quadro ("Levar para o meu quadro"). Tirar do quadro apaga o
  lugar, nunca o item.
- **Fio:** liga dois lugares do mesmo quadro. Tem rótulo opcional e a marca "em dúvida", que
  deixa o fio tracejado. A ponta pode sair do item inteiro, de um **trecho** de página
  (`quadro-04`) ou de um **ponto** de foto (`quadro-05`). Os fios são do quadro: a teoria do
  mestre não aparece para os jogadores.
- **Categoria:** é de cada quadro. Tem nome e uma cor de papel de uma paleta fixa. Quem edita o
  quadro cria, renomeia, troca a cor e exclui. Excluir uma categoria deixa os lugares dela sem
  categoria. As categorias substituem os tipos fixos da versão anterior (`PISTA`, `AMEACA`,
  `ABERTO`, `BASTIDOR`).
- **Zona:** etiqueta de papel arrastável que nomeia uma região do quadro. A Linha do tempo
  (`quadro-09`) é um tipo especial de zona.

## Decisões do autor

As de 2026-11-25 e 2026-11-28, consolidadas aqui:

1. **Dois quadros por campanha**, um do mestre e um dos jogadores. O cargo vem do papel na
   campanha, nunca do cliente. Não existe quadro por cena nem quadro próprio por jogador.
2. **O mestre lê o quadro dos jogadores**, em só leitura. Ele pode levar um item dos jogadores
   para o quadro dele, e aí é o mesmo item, não uma cópia. O espectador lê o quadro dos
   jogadores.
3. **O quadro dos jogadores é colaborativo:** qualquer jogador cria, edita, move e tira itens de
   lá, e cria, edita e exclui categorias, zonas e fios.
4. **Privado:** o jogador pode marcar um item dele como **"Só eu vejo"**. Esse item, e os fios que
   tocam nele, aparecem só para o autor e para o mestre. Isso herda a regra do caderno pessoal de
   hoje, que o mestre também lê. Outros jogadores e o espectador não recebem nada do item privado,
   nem em REST nem em evento.
5. **Os Cadernos viram páginas do quadro:**
   - página pessoal de jogador → página privada no quadro dos jogadores;
   - página do esquadrão → página compartilhada no quadro dos jogadores;
   - página do mestre → página no quadro do mestre.

   O **Caderno flutuante continua**, como uma lista das mesmas páginas, para escrever fora da
   cena. Ele não guarda nada próprio (`quadro-03`).
6. **"Nota", não "ficha"**, no texto, na UI e nos DTOs.
7. **Só IBM Plex.** Sem Special Elite. A cortiça, o papel, o pino e o fio são a exceção de cor do
   objeto. Barra, painéis e textos de interface usam os tokens.
8. **Espectador** segue o padrão de rotas dele (`/campanhas/:id/espectador/...`).
9. **Sem importar nem exportar JSON.**
10. **Acessibilidade:**
    - alternativa por teclado para mover, ligar e abrir itens;
    - nomes acessíveis;
    - foco visível;
    - `prefers-reduced-motion`;
    - alvos de toque de 44px.
11. **A cena de Investigação usa o quadro como palco** (direção "1 · O quadro é o palco" do canvas
    de 2026-11-28). A disposição é:
    - documentos da cena à esquerda;
    - o quadro no centro;
    - o documento apresentado num cartão flutuante;
    - agentes e rolagens à direita.

    Isso responde à questão b) das pendências: o quadro é tela da campanha e também o centro da
    cena (`quadro-07`).
12. **Ideias aprovadas para entrar:**
    - revelar direto no quadro (`quadro-08`);
    - ligar a partir de um ponto na foto (`quadro-05`);
    - linha do tempo (`quadro-09`).

    As outras ideias da conversa ficaram de fora: comparar quadros, "desde a última sessão",
    seguir alguém, item lembrar a cena e fio confirmado pelo mestre.

13. **O espectador vê as páginas compartilhadas** do esquadrão no quadro dos jogadores, só para
    leitura (2026-11-29). Isso muda o `SYSTEM.SPEC.md` §14, que negava o Caderno ao espectador: ele
    continua sem acessar o Caderno flutuante e as rotas do Caderno, e passa a ler essas páginas pelo
    quadro.
14. **Nota solta é recuperável** (2026-11-29): tirar do quadro nunca apaga a nota. O quadro de origem
    lista as notas que não estão presas nele, para prender de novo (`quadro-01` entrega a leitura,
    `quadro-02` a lista).

15. **A cortiça segue o tema** (2026-11-29): no claro, a do protótipo; no escuro, a **cortiça
    noturna**, com o fio um tom acima. Valores no `docs/design/DESIGN.md`; vale para a cena
    (`quadro-07`).

## Regras de visão e escrita

Valem para REST e WebSocket, arbitradas na service (`SYSTEM.SPEC.md` §14):

| Ação | Mestre | Jogador | Espectador |
|---|---|---|---|
| Quadro do mestre: ver | ✅ | ❌ (404) | ❌ (404) |
| Quadro do mestre: criar, editar, mover, tirar | ✅ | ❌ | ❌ |
| Quadro dos jogadores: ver | ✅ (só leitura, inclui privados) | ✅ (sem os privados dos outros) | ✅ (sem nenhum privado) |
| Quadro dos jogadores: criar, editar, mover, tirar | ❌ (403) | ✅ | ❌ (403) |
| Levar item dos jogadores para o quadro do mestre | ✅ | — | — |
| "Revelar no quadro": documento no quadro dos jogadores (`quadro-08`) | ✅ | — | — |

- **Conteúdo do item:**
  - **Nota e página de jogador:** quem pode alterar é o autor, ou qualquer jogador quando o item
    é compartilhado.
  - **Nota e página do mestre:** só o mestre altera.
  - **Item dos jogadores levado ao quadro do mestre:** continua só leitura para o mestre. Ele move
    e categoriza o lugar dele, mas não o conteúdo.
  - **Documento e foto:** o conteúdo nunca é editado no quadro. Ele é editado na Biblioteca, pelo
    mestre.
- **Documento no quadro dos jogadores:** só pode ser documento revelado. Ocultar o documento
  esconde os lugares dele no quadro dos jogadores sem apagá-los, e revelar de novo traz de volta na
  mesma posição. Excluir o documento apaga os lugares e os fios dele nos dois quadros.
- **Edição simultânea:** vence a última gravação, sem estado corrompido. Mover grava uma vez, ao
  soltar. O que acontece durante o arrasto é presença (`quadro-06`) e não é gravado.

## Tarefas

| Tarefa | Entrega | Depende de |
|---|---|---|
| `quadro-01-contrato-e-backend` | Schema, contrato em `shared/`, REST, regras e eventos de item, lugar, fio, zona e categoria | — |
| `quadro-02-mural` | A tela do quadro: notas, documentos, fotos, fios pelo alfinete, categorias, zonas, sumário, legenda, privado e "Levar para o meu quadro" | 01 |
| `quadro-03-paginas-no-quadro` | Páginas do Caderno como itens, editor da página, migração dos cadernos e Caderno flutuante como lista | 02 |
| `quadro-04-ligacao-por-trecho` | Fio que sai de um trecho de página | 03 |
| `quadro-05-ponto-na-foto` | Fio que sai de um ponto marcado na foto | 02 |
| `quadro-06-presenca-ao-vivo` | Mãos, arrasto e fio sendo puxado ao vivo | 02 |
| `quadro-07-cena-investigacao` | A cena de Investigação com o quadro como palco, para mestre, jogador e espectador | 02 |
| `quadro-08-revelar-no-quadro` | O mestre revela um documento direto no quadro dos jogadores | 07 |
| `quadro-09-linha-do-tempo` | Zona de linha do tempo com itens ordenados por hora | 02 |

Depois de `quadro-02`, as tarefas 03, 05, 06, 07 e 09 são independentes entre si. A 04 espera a
03, e a 08 espera a 07.

## Fora de Escopo (de toda a frente)

- Mais de dois quadros por campanha, quadro por cena, por missão ou por jogador.
- Importar e exportar JSON.
- Comparar quadros, resumo "desde a última sessão", seguir a vista de alguém, item que lembra a
  cena de origem e fio "confirmado pelo mestre". Este último criaria mecânica e só entra com
  decisão no livro de regras.
- Desenho livre, comentários nos itens, histórico de versões e desfazer entre sessões.
- Tabletop tático, mapas e tokens (`I-016`/M11).

## Dependências

- `docs/SYSTEM.SPEC.md` §9 (tempo real) e §14 (permissões).
- `docs/CONVENTIONS.md`, `docs/SCHEMA.md` e `docs/design/DESIGN.md`.
- Specs concluídas que este trabalho altera ou reaproveita:
  - `docs/specs/done/m9-documentos-campanha.spec.md`;
  - `docs/specs/done/biblioteca-pastas.spec.md`: organização por cargo, 404 para a do outro cargo
    e eventos por sala;
  - `docs/specs/done/caderno-esquadrao-colaborativo.spec.md`: Yjs e presença do caderno;
  - `docs/specs/done/ui-45-campanha-mestre-roteiro.spec.md`: "Caderno · última editada" na tela do
    mestre.
- Os anexos desta pasta.

## Riscos (de toda a frente)

- **Vazar o quadro do mestre ou um item privado.** É o risco central. O cargo vem do papel na
  campanha. Os eventos do quadro do mestre vão só para a sala do mestre. Evento de item privado
  vai só para o mestre e para o autor. Os testes de service e de gateway que provam isso entram na
  `quadro-01`, antes de qualquer tela.
- **Quebrar o Caderno que existe.** A `quadro-03` migra dados reais. A tabela `pagina_caderno`, o
  Yjs do esquadrão e a busca continuam sendo a fonte do conteúdo da página. O quadro guarda só o
  lugar.
- **Desempenho.** Durante o arrasto só o item e os fios dele se redesenham. A técnica de desenho
  (DOM, SVG ou canvas) é decidida na `quadro-02`, medida com 300 itens e 600 fios.
