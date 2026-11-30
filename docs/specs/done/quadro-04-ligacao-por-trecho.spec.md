# quadro-04-ligacao-por-trecho.spec.md

> Task 4/9 de [`quadro-investigacao-campanha.spec.md`](quadro-investigacao-campanha.spec.md).

## Objetivo

Permitir que um fio saia de um **trecho** de uma página, em vez da página inteira. Assim a página e
o quadro se ligam de verdade: a frase "Disse que fechou a sala à meia-noite" puxa um fio até a
nota que a contradiz.

## Entregáveis

1. **Âncora de trecho** no formato JSONB reservado pela `quadro-01`, validada em `shared/`. Ela
   guarda:
   - o texto citado;
   - uma posição relativa estável. Na página do esquadrão, é a posição relativa do Yjs. Na página
     privada, é o índice do bloco mais o texto citado.

   Edições em outras partes da página não podem desfazer a âncora.
2. **Na folha do quadro:**
   - cada bloco ligado mostra um pino pequeno na margem direita, e o fio sai dali;
   - os blocos sem fio mostram o pino ao passar o mouse ou ao receber foco;
   - arrastar a partir desse pino cria o fio.
3. **No editor da página:** cada bloco tem a ação "Ligar este trecho". Ela fecha o editor e entra
   no modo Ligar, com a origem no trecho. A contagem "N trechos ligados" aparece no rodapé do
   editor.
4. **Trecho apagado:** se o texto ancorado deixa de existir, o fio não some. Ele passa a sair do
   pino da página, e o inspetor do fio mostra "Trecho apagado" com a citação antiga.
5. **Inspetor do fio:** mostra a citação do trecho de origem.

## Critérios de Aceite

1. Um fio criado a partir de um trecho continua ligado ao mesmo trecho depois de alguém inserir e
   apagar parágrafos acima dele, nas páginas privada e do esquadrão. Há teste de `shared/`.
2. Apagar o trecho leva o fio ao pino da página, com "Trecho apagado".
3. Gate visual em `1920×1080` e `360×800`, com capturas em `.artifacts/quadro-04-ligacao-por-trecho/`:
   - pino de trecho ao passar o mouse;
   - fio saindo do trecho;
   - "Ligar este trecho" no editor;
   - trecho apagado.
4. `npm run repo:test`, lint e builds passam.

## Fora de Escopo

- Ponto na foto (`quadro-05`).
- Âncora em trecho de **documento** da Biblioteca (o documento não é editado no quadro).

## Dependências

`quadro-03-paginas-no-quadro` em `done/`.

## Riscos e Mitigação

- **Página privada sem Yjs.** O índice do bloco quebra com inserções acima dele. Por isso a
  âncora guarda também o texto citado, e a resolução procura primeiro pela citação. A regra fica
  escrita e testada.

## Decisões do autor (2026-11-29)

1. **Corrigir o próprio trecho não solta o fio.** Sem Yjs: a âncora é o texto citado mais o índice do
   bloco, e um bloco muito parecido no mesmo lugar ainda vale. Substitui a posição relativa do
   entregável 1 (o mural não carrega o Yjs, e ela se perderia ao privar ou compartilhar).
2. **Compartilhar limpa citações antigas:** a citação que já não está na página é apagada do fio, e
   ele mostra "Trecho apagado" sem o texto.
3. **Todos os fios passam por cima dos papéis** e por baixo dos pinos, como diz o `design.md`.

## Desenho da execução

- **Âncora:** `{ tipo: TRECHO, citacao, indiceBloco }`, só na **origem** do fio e só em página.
  `citacao` vazia significa "apagada ao compartilhar".
- **Bloco:** parágrafo, título, item de lista (sem as sublistas), linha de tabela ou bloco de código.
  Parágrafo vazio não conta. A citação é o texto sem formatação, até 500 caracteres.
- **Resolução** (pura, em `shared/`): texto igual em qualquer posição (a mais próxima do índice);
  senão, o mais parecido até 3 blocos do índice, com semelhança mínima de 0,8; senão, apagado.
- A âncora nunca é regravada. "Trecho apagado" é derivado, e o trecho volta se o texto voltar.
- Dois fios podem ligar o mesmo par quando saem de trechos diferentes. Trecho não liga à própria
  página.
- "N trechos ligados" conta blocos distintos, resolvidos, no quadro aberto.
- No editor só de leitura não há a ação nem a contagem.
