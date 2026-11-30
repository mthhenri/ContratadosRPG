# quadro-03-paginas-no-quadro.spec.md

> Task 3/9 de [`quadro-investigacao-campanha.spec.md`](quadro-investigacao-campanha.spec.md).

## Objetivo

Transformar as páginas do Caderno em itens do quadro. Uma página aparece como folha grande no
quadro e, quando aberta, usa o mesmo editor e o mesmo conteúdo de hoje. Os cadernos existentes
migram para os quadros. O Caderno flutuante passa a ser só uma lista das mesmas páginas.

## Entregáveis

1. **Página no quadro:**
   - folha pautada com título e o texto inteiro;
   - largura própria;
   - sem rotação, para as âncoras da `quadro-04`;
   - "+ Página" na barra.
2. **Abrir a página** (toque duplo, Enter ou "Abrir e escrever" no inspetor):
   - abre o editor que já existe (`EditorMarkdown`);
   - página do esquadrão abre no modo colaborativo Yjs, com a presença de hoje;
   - página privada abre no modo de hoje.

   O que se escreve aparece na folha do quadro na hora, para quem vê o item.
3. **Privado na página:**
   - "Só eu vejo" troca a página entre `PRIVADA` (do autor) e `ESQUADRAO`;
   - a troca preserva o conteúdo e é decidida na service;
   - a regra de quem lê segue a guarda-chuva: autor e mestre leem a privada.

   A conversão de `ESQUADRAO` para `PRIVADA` precisa de autor. Se a página não tem autor, quem
   converte passa a ser o autor. Essa conversão também pede confirmação, porque tira a página dos
   outros jogadores.
4. **Migração dos cadernos** (`sql-migrations`, idempotente, com relatório de contagens):
   - toda página existente ganha um lugar no quadro certo, sem tocar no conteúdo:
     - pessoal de jogador → quadro dos jogadores, privada;
     - do esquadrão → quadro dos jogadores;
     - pessoal do mestre → quadro do mestre;
   - as páginas entram numa zona "Do Caderno", em grade, mais recentes primeiro.
5. **Página nova fora do quadro:** criar uma página pelo Caderno flutuante cria também o lugar dela
   no quadro certo, na zona "Do Caderno". Não existe página sem lugar.
6. **Caderno flutuante como lista:**
   - lista, busca, abre e edita as mesmas páginas;
   - os escopos são "Minhas", "Do esquadrão" e, no mestre, as de cada jogador;
   - tem o atalho "Ver no quadro";
   - não guarda estado próprio além do que já guarda hoje (janela, posição).

   A janela externa (`janela/campanha/:campanhaId/caderno`) continua.
7. **Tela do mestre (ui-45):** "Caderno · última editada" continua funcionando sobre as mesmas
   páginas. Se o texto do bloco precisar mudar, isso é decidido pela skill
   `gerenciamento-de-impacto` e levado ao autor.
8. **Impacto:** a seção de impacto no relatório lista todos os consumidores de `pagina_caderno` e
   do Caderno flutuante. Entre eles:
   - `detalhe-jogador`;
   - `detalhe-mestre`;
   - a mesa do mestre;
   - a busca da campanha;
   - o vínculo `#biblioteca-documento-<id>`.

## Critérios de Aceite

1. Depois da migração, toda página ativa tem exatamente um lugar. As contagens por tipo batem com
   o banco antes da migração. Rodar a migração de novo não cria nada.
2. Editar uma página do esquadrão no quadro aparece na hora no Caderno flutuante de outro jogador,
   e o contrário também vale. O Yjs e a presença continuam funcionando.
3. Uma página privada de jogador:
   - aparece para o autor e para o mestre;
   - não aparece para outro jogador nem para o espectador, em REST e em evento.
4. Criar uma página pelo Caderno flutuante a faz aparecer no quadro, na zona "Do Caderno".
5. Gate visual em `1920×1080` e `360×800`, com capturas em `.artifacts/quadro-03-paginas-no-quadro/`:
   - folha no quadro;
   - editor aberto sobre o quadro;
   - edição ao vivo em duas abas;
   - Caderno flutuante como lista;
   - confirmação de tornar privada.
6. `npm run repo:test`, lint e builds passam.

## Fora de Escopo

- Fio saindo de trecho (`quadro-04`).
- Mudar o editor de Markdown ou o Yjs.
- Apagar a tabela `pagina_caderno`, que continua sendo a fonte do conteúdo.

## Dependências

- `quadro-02-mural` em `done/`.
- `docs/specs/done/caderno-esquadrao-colaborativo.spec.md`.
- Skills `sql-migrations` e `gerenciamento-de-impacto`.

## Riscos e Mitigação

- **Migração de dado real.** Teste num dump de desenvolvimento e confira as contagens antes e
  depois no relatório.
- **Privada ⇄ esquadrão.** A página do esquadrão guarda estado Yjs, e a privada não. A conversão
  decide o que fazer com o estado colaborativo e tem teste nos dois sentidos.

## Decisões do autor (2026-11-29, na abertura da execução)

1. **Página pode ser tirada do quadro onde mora**, como a nota: vira **página solta**, continua no
   Caderno e aparece no sumário do quadro de origem para ser presa de novo. Isto substitui o "Não
   existe página sem lugar" do entregável 5: página **nasce** com lugar, e o critério 1 vale logo
   depois da migração.
2. **Qualquer jogador** pode tornar "Só eu vejo" uma página do esquadrão, com confirmação; quem
   converte passa a ser o autor. Ao voltar a compartilhar, a autoria se perde (o banco não muda).
3. **O mestre escreve nas páginas do esquadrão só pelo Caderno.** Aberta pelo quadro dos jogadores,
   a página é só leitura para ele.

## Desenho da execução

- **Quadro de origem:** página privada de quem é mestre → quadro do mestre; todo o resto → quadro
  dos jogadores.
- **Atualização ao vivo:** toda mutação de página emite os eventos do quadro que já existem
  (`quadro:lugar-alterado`; `quadro:item-alterado`, que passa a aceitar página; `quadro:removido`).
- **"+ Página":** no quadro dos jogadores nasce compartilhada; no do mestre, privada dele. Ambas no
  ponto da vista, não na zona "Do Caderno" (que é para a migração e para o Caderno flutuante).
- **Abrir:** quem pode escrever recebe o editor de hoje (autosave na privada, Yjs na do esquadrão);
  quem não pode (mestre em página de jogador, espectador) recebe a leitura do texto que o quadro já
  traz, sem rota do Caderno.
- **Compartilhar uma privada:** o cliente gera o estado Yjs a partir do markdown e o envia; a
  service decide e grava.
- **Migração:** só alcança página que **nunca** teve lugar, então rodar de novo não prende outra vez
  o que alguém tirou. O limite de 500 lugares não vale para a colocação automática.
