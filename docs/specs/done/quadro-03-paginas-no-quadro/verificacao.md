# quadro-03 — verificação

## O que foi entregue

- Páginas do Caderno como itens do quadro: folha pautada, "+ Página", editor sobre o quadro,
  páginas soltas no Sumário, "Só eu vejo" e "Ver no quadro".
- Rotas novas: `POST campanha/:id/quadro-pagina` e `PUT pagina-caderno/:id/privacidade`.
- Migration `0044` (colocação das páginas existentes).
- Toda mutação de página emite os eventos do quadro.

As decisões do autor e o desenho da execução estão na spec.

## Decisões além da spec

- A página "Só eu vejo" de jogador **não cria** a zona "Do Caderno": a etiqueta denunciaria a
  existência dela. Sem a zona, a folha cai abaixo do que o quadro já tem.
- O limite de 500 lugares não vale para a colocação automática.
- Onde a página mora segue o papel atual do autor: transferir o mestre muda o quadro de origem.
- Compartilhar exige a versão salva (`updatedDate`) e o documento Yjs montado no navegador.
- O editor não fecha pelo fundo; `Esc` fecha, inclusive com o foco no texto.
- "Ver no quadro" fecha o Caderno flutuante, que cobriria a página.
- A página do próprio mestre não leva selo de privada, como a nota dele.

## Migração (ensaio numa cópia do banco)

O banco de desenvolvimento não tinha página nenhuma, então o ensaio semeou 15 numa cópia (12
privadas e 3 do esquadrão). Antes: 15 páginas sem lugar. Depois: 15 com exatamente um (12 no quadro
dos jogadores, 3 no do mestre), 2 zonas "Do Caderno" e o hash de título, texto e data inalterado.
A segunda execução não criou nada. Aplicada depois no banco de desenvolvimento.

**Limite:** não houve ensaio sobre um dump com páginas reais. A migration roda sozinha no deploy.

## Gates

- `shared`: 1.359 testes. `backend`: 1.453 (mais o de PostgreSQL, rodado com
  `TESTAR_POSTGRES_QUADRO=1`). `frontend`: 318 arquivos, com as exceções conhecidas do `P-144` e
  `NODE_OPTIONS=--no-experimental-webstorage` (`P-138`).
- Lint sem erros nos tocados; builds de backend e frontend; aviso de orçamento do bundle já
  conhecido. `repo:test` 14 e `repo:verificar`.
- Revisão independente do backend: sem vazamento por REST ou socket; três defeitos médios
  corrigidos (compartilhar texto velho, zona denunciando página privada, corrida na zona).

## Ao vivo

Frontend próprio na 4301 sobre o backend 3100 (o 4300 do autor servia o bundle anterior). Dois
jogadores, mestre e espectador, em `1920×1080`; jogador em `360×800`. Análogos: o mural da
`quadro-02` e o modal de vínculo da Biblioteca. Capturas locais em
`.artifacts/quadro-03-paginas-no-quadro/` (fora do Git).

Conferido: folha; "+ Página" com foco no título; texto aparecendo no outro jogador sem recarregar;
duas pessoas na mesma página com cursor e presença; leitura do mestre e do espectador; confirmação
de privar, e a página sumindo de outro jogador e do espectador; compartilhar de volta com lista e
tabela intactas; tirar e prender de novo; zona "Do Caderno"; Caderno como lista e "Ver no quadro";
mesa do mestre ("Caderno · última editada"); sem overflow no celular.

Achados na tela e corrigidos: `Esc` não fechava com o foco no texto; "Ver no quadro" deixava o
Caderno sobre a página; selo "Só você vê" nas páginas do mestre.

Antes do commit, teste rápido repetido em `1920×1080` e `360×800` com dois jogadores: "+ Página",
escrever, `Esc`, e o outro vendo a página e o texto; sem overflow. Único erro de console: o do
`P-147`.

## Impacto

O Caderno flutuante tem 11 consumidores (campanha do mestre e do jogador, cenas, encontros,
Biblioteca, fichas e quadro). Todos passam a mostrar os rótulos "Minhas"/"Do esquadrão" e "Ver no
quadro", **que sai da tela atual** (inclusive de um painel de combate).

## Não verificado e limites

- Tema claro, tela cheia, janela externa do Caderno e `960×1080`/`1366×768`.
- No celular, "Ver no quadro" centraliza a página no zoom lembrado, sem aproximar.
- Cada gravação do esquadrão (a cada pausa de 180 ms) reenvia a folha inteira à campanha; não foi
  medido com páginas grandes.
- Página privatizada enquanto aberta no Caderno flutuante some da lista e não reabre sozinha.
- Os filtros da busca do Caderno continuam "Meu caderno"/"Caderno do esquadrão".
- `MilkdownError: Context "editorState" not found` ao fechar página do esquadrão: anterior a esta
  tarefa, reproduzido no frontend antigo (`P-147`).

## Conferência posterior (2026-11-30)

Tema claro (`1920×1080` e `360×800`), `960×1080` e `1366×768`: quadro, inspetores, editor e janela do ponto, sem overflow. Capturas em `.artifacts/quadro-pendencias-visuais/` (fora do Git).

Janela externa do Caderno: a página abre com "Ver no quadro". Tela cheia: a dica não aparecia; corrigido junto com a `quadro-06`.
