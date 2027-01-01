# PROBLEMS.md — Problemas Conhecidos

> **O que entra aqui:** o que está **quebrado, degradado ou aceito como dívida agora**. Um item
> existe aqui enquanto o problema existe. Quando o problema é resolvido, o item **sai deste
> arquivo** — o relato da correção vive em [`HISTORY.md`](HISTORY.md), não aqui.
>
> **O que NÃO entra aqui:** feature que falta (isso é spec no `docs/specs/backlog/`), ideia
> (isso é [`IDEAS.md`](IDEAS.md)), e decisão consciente de design que está funcionando como
> desejado (isso é `CONTEXT.md` §5).
>
> **Estados:** `ABERTO` (dói e não tem contorno) · `CONTORNADO` (dói, mas existe um jeito de
> conviver — o contorno está descrito) · `ACEITO` (não vai ser corrigido; fica registrado para
> ninguém "descobrir" de novo).
>
> **Formato de entrada** — copie o bloco abaixo, numere sequencialmente e **não reaproveite
> número de item removido**:
>
> ```markdown
> ### P-0NN — <título curto> · `ABERTO|CONTORNADO|ACEITO` · <área>
>
> - **Sintoma:** o que se observa.
> - **Causa:** a raiz, se conhecida — ou "não investigada".
> - **Contorno:** como conviver, se houver.
> - **Correção:** o que resolveria de fato, se conhecido.
> - **Desde:** quando apareceu (task/commit/data).
> ```

---

## Ativos

### P-166 — Menu de ações dentro de `app-cartao` abre por baixo do cartão seguinte · `CONTORNADO` · frontend-v5/ui
- **Sintoma:** os itens do menu ficam cobertos pelo cartão de baixo e não respondem ao toque.
- **Causa:** `.cartao` tem `isolation: isolate`, e o painel de `app-menu-acoes` não sai da camada do cartão.
- **Contorno:** nas Combinações salvas, o cartão sobe de camada (`z-index` no host).
- **Correção:** o menu abrir na camada de topo (`popover`), como já faz no modo contextual.
- **Desde:** 2027-01-01.

### P-168 — Cartão de combatente fica com 176px na cena em 1280×720 · `ABERTO` · frontend-v5/cena

- **Sintoma:** os nomes partem no meio da palavra e o cartão fica muito alto.
- **Causa:** as colunas do painel de combate deixam pouco para os cartões nessa largura.
- **Contorno:** alargar a janela.
- **Correção:** rever a divisão das colunas do combate entre 1200 e 1360px.
- **Desde:** observado em 2027-01-01; acontecia igual com os botões pequenos.

### P-167 — Cabeçalho da lista do Caderno corta "Recolher páginas" perto de 700px · `ABERTO` · frontend-v5/caderno

- **Sintoma:** em 700px de janela, o terceiro botão de "Páginas" passa 12px da coluna.
- **Causa:** a coluna tem no mínimo 220px, e o rótulo com três botões de 44px não cabe.
- **Contorno:** alargar a janela.
- **Correção:** deixar o cabeçalho quebrar linha ou subir o mínimo da coluna.
- **Desde:** observado em 2027-01-01; o botão é igual ao do commit c769c2f1.

### P-171 — No celular, a lixeira da cor salva cobre o canto do cartão · `ABERTO` · frontend-v5/tema

- **Sintoma:** na janela de Tema em 360px, o botão de remover a cor salva tapa o canto direito do cartão dela.
- **Causa:** o botão é `mini` solto no canto, e abaixo de 820px todo botão de ícone passa a ter 44×44.
- **Contorno:** tocar na parte do cartão que sobra.

### P-165 — Janela de rolagens não oferece "Carregar mais" a Mestre e jogador · `ABERTO` · frontend-v5/campanha

- **Sintoma:** com 160 rolagens, a janela `/janela/campanha/:id/historico-rolagens` aberta pelo Mestre não mostra o botão.
- **Causa:** em `historico-rolagens-janela.page.ts`, os itens vêm de `this.rolagens`, mas `temMais` e `carregarMais()` vêm
  da projeção, que só é aberta para o espectador. Lido no código e visto na tela; não conferido no `frontend/`.
- **Contorno:** não há pela janela.
- **Correção:** ligar `temMais` e `carregarMais()` à mesma fonte dos itens.
- **Desde:** observado em 2027-01-01.

### P-163 — Sair da campanha pode ultrapassar a entrada na sala · `ABERTO` · backend/gateway

- **Sintoma:** quem abre e fecha a tela da campanha muito rápido pode continuar na sala e receber os avisos dela até
  recarregar. Não reproduzido.
- **Causa:** `campanha:entrar` espera a consulta de permissão no banco, e um `campanha:sair` que chegue nesse intervalo
  roda antes do `join` (`campanha-sala.gateway.ts`).
- **Contorno:** nenhum necessário: os avisos são de uma campanha que a pessoa pode ver.
- **Correção:** ordenar entrada e saída por conexão.
- **Desde:** visto em 31/12, por leitura do código, na revisão da skill `tempo-real`.

### P-161 — Aviso em tempo real não cruza instâncias da API · `ABERTO` · backend/gateway

- **Sintoma:** com mais de uma instância, quem está conectado em uma não recebe o que foi gravado na outra. Não foi
  observado em produção.
- **Causa:** o Socket.IO guarda salas, presença e leitura na memória do processo, sem adaptador entre instâncias, e o
  `cloudbuild.yaml` não fixa o número máximo delas.
- **Contorno:** limitar o serviço a uma instância no Cloud Run. **Não conferido** o que está no console.
- **Correção:** fixar o máximo no deploy, ou um adaptador compartilhado.
- **Desde:** visto em 31/12, por leitura do código, na revisão da skill `tempo-real`.

### P-159 — Na 5.0.0, a lista de campanhas pode mostrar Vida atual acima da máxima · `ABERTO` · backend/campanha
- **Sintoma (lido no código, não reproduzido):** no cartão da campanha, a Vida atual vem crua do que está gravado e a
  máxima é recalculada; se a máxima caiu, a atual aparece maior que ela. A ficha limita a atual à máxima.
  **Causa:** `campanha.service.ts` (`listarCampanhas`) troca só a `vidaMaxima` do resumo que o motor devolve.
  **Contorno:** nenhum. **Correção:** usar também a `vidaAtual` do resumo do motor. **Desde:** visto em 2026-12-31, na
  revisão da skill `regras-do-jogo`.

### P-158 — Acúmulos de dados diferentes rolam todos o último dado · `ABERTO` · motor 5/ficha 5.0.0
- **Sintoma:** se uma arma põe 1D6 de Sangramento e outra põe 1D8, os dois acúmulos rolam 1D8. Pelo livro, cada um rola o dado da
  sua arma. No Corroído, um acerto renova só o prazo da linha do tipo dele. **Causa:** a ficha guarda um dado só (`faces`) por
  condição, e o Corroído em uma linha por tipo de golpe. **Contorno:** rolar à parte e ajustar na mão. **Correção:** guardar os
  acúmulos por dado, o que muda o formato da ficha. **Desde:** m13-05, visto na m12-18 (2026-12-29).

### P-157 — O acúmulo de uma condição passa do máximo na ficha da 5.0.0 · `ABERTO` · frontend-v5
- **Sintoma:** a janela de resistir soma 1 acúmulo a cada falha, sem olhar o máximo do ataque (o Intelecto de quem ataca).
  **Causa:** a tela (`janela-resistir.component.ts`) soma sozinha. **Contorno:** corrigir os acúmulos na mão. **Correção:** a
  tela chamar `acumularCondicao` (`combate/condicoes-combate.ts`), já pronta no motor; ela precisa saber o máximo de quem causa.
  **Desde:** m13-12, visto na prova geral da m12-18 (2026-12-29).

### P-154 — No Windows, 95 testes do motor 5 falham se o livro vier em CRLF · `CONTORNADO` · testes/ambiente
- **Sintoma:** "O livro não tem a seção …" em 17 arquivos de teste de `motores/v5`. **Causa:** com `core.autocrlf=true`, o
  Git grava `docs/core/sistema-v5.0.0.md` em CRLF, e `_livro/livro.ts` separa as linhas só por LF. **Contorno:** devolver o
  arquivo a LF (`sed -i 's/\r$//'`); o conteúdo do commit não muda. **Correção:** separar por `/\r?\n/` em `livro.ts` ou
  fixar `eol=lf` num `.gitattributes`. **Desde:** visto na m12-18 (2026-12-28), já existia antes dela.

### P-153 — Na 4.1.4, a duração das condições do combate não desce · `ABERTO` · backend/encontro
- **Sintoma:** uma condição de 2 ou mais rodadas nunca acaba sozinha; a de 1 rodada acaba. **Causa:**
  `EncontroService.virarRodada` só grava as condições de um combatente quando alguma expira, e a contagem das outras se
  perde. **Contorno:** o Mestre tira a condição à mão. **Correção:** gravar também quando a contagem só desceu. Muda o
  combate do site no ar, e por isso espera o autor. **Desde:** visto na m15-05 (2026-12-28), já existia na `master`.

### P-152 — `typecheck` do `shared` acusa nove erros nos testes do livro · `ABERTO` · testes/shared
- **Sintoma:** `npm run typecheck --workspace=shared` falha em arquivos `*.spec.ts` de `shared/src/livro`. **Causa:** os
  testes nunca passaram pela checagem de tipos; o Vitest não a faz. **Contorno:** o build e os testes não são afetados.
  **Correção:** acertar os tipos desses testes. **Desde:** visto na m12-05 (2026-12-27), já existia antes dela.

### P-151 — Alguns testes do site falham só na suíte completa · `CONTORNADO` · testes/frontend
- **Sintoma:** na suíte inteira, falham um teste de `ficha-termo.component.spec.ts` (limite de 5 s) e dois de
  `painel-sem-iniciativa-mestre.page.spec.ts` (botão ausente). Em 2026-12-28, um de
  `painel-espectador.page.spec.ts`, também por botão ausente. **Causa:** não investigada; à parte, passam.
  **Contorno:** rodar à parte o arquivo que falhar. **Correção:** desconhecida. **Desde:** medido na m12-03 (2026-12-27),
  sem mudança de código.

### P-150 — Título da cena cortado no celular do espectador · `ABERTO` · cena/UI
- **Sintoma:** em 360px o cabeçalho da cena mostra só "I…" no lugar do nome. **Causa:** a régua e o selo de
  status disputam a linha; a tela do mestre esconde a régua no celular, a do espectador não. **Contorno:** o
  nome aparece no Painel do espectador. **Correção:** igualar o cabeçalho ao do mestre. **Desde:** visto em 2026-12-01.

### P-144 — `detalhe-shell.page.spec` derruba a suíte do frontend com exceção não tratada · `ABERTO` · testes/frontend

- **Sintoma:** os 3.837 testes passam, mas o comando sai com erro: duas `Uncaught Exception: Cannot read
  properties of undefined (reading 'pipe')` originadas em
  `modules/campanha/paginas/detalhe/detalhe-shell.page.spec.ts`.
- **Causa:** não investigada; o formato sugere um dublê sem o Observable que a página assina.
- **Contorno:** conferir a contagem de testes, não o código de saída.
- **Correção:** completar o dublê no spec.
- **Desde:** observado na `quadro-01` (2026-11-29), sem arquivo-fonte do frontend alterado; rodado com o
  contorno da `P-138`.

### P-138 — Suíte do frontend falha em massa no Node 26 · `CONTORNADO` · testes/ambiente

- **Sintoma:** `npm run test --workspace=frontend` falha em 33 arquivos (688 testes) com
  `Cannot read properties of undefined (reading 'clear' | 'getItem')`.
- **Causa:** Node 26.13.0 na máquina do autor expõe um `localStorage` global próprio, sem armazenamento, que encobre o
  do jsdom (confirmado: com a opção abaixo passam os 3.685 testes).
- **Contorno:** rodar com `NODE_OPTIONS=--no-experimental-webstorage`.
- **Correção:** passar a opção na configuração do teste ou fixar a versão do Node no repositório.
- **Desde:** observado em `regras-sem-subtitulo` (2026-11-25).

### P-134 — Calculadora minimizada não reabre no primeiro acionamento da ficha completa · `CONTORNADO` · frontend/painéis

- **Sintoma:** minimizar a Calculadora na ficha completa e acionar a ação Calculadora alterna
  o booleano da página em vez de restaurar a janela; a mesma operação funciona pela coluna
  da campanha. O recorte desta task não alterou os handlers.
- **Causa:** `visualizar.page.ts` usa `calculadoraAberta.update`; a campanha usa
  `calculadoraRef()?.alternar()`, que trata `painel.minimizado()`.
- **Contorno:** reabrir pela campanha; na ficha, fechar/reabrir o estado da ação.
- **Correção:** alinhar o consumidor da ficha ao método público da Calculadora.
- **Desde:** confirmado em 22/10/2026 na verificação de `icones-acoes-genericas-adocao`.

### P-133 — Enter no Fechar da Calculadora executa cálculo · `CONTORNADO` · frontend/acessibilidade

- **Sintoma:** focar o botão Fechar da Calculadora e pressionar Enter não o aciona.
- **Causa:** `CalculadoraFlutuante.aoTeclado` trata qualquer Enter como cálculo e chama
  `preventDefault`, mesmo vindo de um botão. Handler preexistente, sem alteração nesta task.
- **Contorno:** fechar pelo ponteiro ou Escape.
- **Correção:** respeitar a ativação nativa de controles no handler de teclado.
- **Desde:** confirmado em 22/10/2026 na verificação de `icones-acoes-genericas-adocao`.

### P-132 — URL conhecida de avatar ignora a permissão atual da ficha · `ABERTO` · backend/armazenamento

- **Sintoma:** ficha de jogador oculta nega GET a B (403), mas nova leitura anônima da URL
  conhecida do avatar retorna 200 e os mesmos bytes, com cache desabilitado.
- **Causa:** `/uploads` é servido estaticamente; o provedor local devolve caminho público e
  R2 devolve URL pública, sem passar pelo árbitro de leitura da ficha.
- **Contorno:** nenhum para novas leituras do objeto público. Não é possível recolher cópias
  já baixadas. Produção/R2/CDN não foram testados; confirmação dinâmica é do provedor local.
- **Correção:** autor decidiu exigir permissão atual inclusive por URL conhecida;
  [spec de avatar autorizado](../specs/backlog/ficha-avatar-leitura-autorizada.spec.md).
- **Desde:** confirmado na retomada de 19/10/2026;
  [método e limites](../specs/done/auditoria-ficha-oculta-retomada-cobertura/verificacao.md).

### P-126 — Sem gate que compare `docs/design/tema/` e `frontend/src/styles/tema/` · `ABERTO` · design/tema

- **Sintoma:** as duas pastas são "espelhadas 1:1", mas nada impede nova divergência. Em 2026-10-13
  os valores foram realinhados (`--erro: #d62222`, independente de `--vida`; `--cor-ficha-legivel` e os
  mixins de `_breakpoints` levados ao handoff). Restam diferenças só de formatação/comentário em
  `_base`, `_glow` e `_tokens`.
- **Causa:** edições aplicadas só na cópia do runtime; nenhum gate compara valores.
- **Contorno:** em mudança de tema, editar as duas pastas e rodar `npm run impacto` nos `_tokens.scss`.
- **Correção:** acrescentar ao `repo:verificar` a comparação de valores (custom properties e
  variáveis/mixins Sass) das duas pastas.
- **Desde:** achado em `skills-10-gerenciamento-de-impacto` (2026-10-13).

### P-124 — Destaque não selecionado perde contraste sobre ameaça · `ABERTO` · frontend/regras

- **Sintoma:** Pesquisar Catastrófica no Guia, base escura: ocorrência não selecionada da tabela VD fica clara sobre o fundo claro do indicador. Na base clara, Apocalíptica não selecionada fica escura sobre fundo escuro. Página e painel, inclusive 360×800.
- **Causa:** Estilo preexistente `.regras__documento ::ng-deep .regras-pesquisa__marca` em `regras-leitor.component.scss` impõe `var(--text)` sobre fundos de ameaça que têm contraste próprio.
- **Contorno:** Navegar até a ocorrência para ativar o destaque contrastante, ou limpar a pesquisa.
- **Correção:** Preservar contraste do destaque não selecionado nos fundos semânticos sem alterar a identidade de NA; fora do ajuste de largura RV-03.
- **Desde:** identificado em 10/10/2026 durante RV-03; [evidências e limites](../specs/done/regras-visual-03-rotulos-ameaca-tabelas/verificacao.md).

### P-119 — Título de Amaldiçoado pelo Passado e nota de Armazenamento sem fronteira no dado · `ABERTO` · dados/regras

- **Sintoma:** Restam dois trechos sem fronteira no dado: o título de Amaldiçoado pelo Passado fica colado à descrição (`⬦ Amaldiçoado pelo Passado Você é a sucessão…`) e a nota de Armazenamento junta "não agregam nenhum peso ao item" com "Modificações de Armazenamento custam 300 $". (Formação e os três itens ▢ do Amaldiçoado já saem estruturados na leitura — `regras-visual-06`.)
- **Causa:** A exportação do Docs achatou as passagens em células únicas; sem delimitador na fonte, o código não pode inventar o limite.
- **Contorno:** Nenhum; o texto está íntegro, só sem quebra.
- **Correção:** Edição editorial pela Oficina, a cargo do autor: quebra depois do nome da condição e ponto final depois de "item". Passo a passo na spec de execução do autor: [livro-correcoes-editoriais-producao](../specs/backlog/livro-correcoes-editoriais-producao.spec.md) (bloco 3). Edição proposta: [verificação da 06](../specs/done/regras-visual-06-notas-e-formacoes/verificacao.md#pendências-editoriais-não-resolvidas-por-código).
- **Desde:** observado em 09/10/2026; parcialmente corrigido em 15/10/2026.

### P-120 — Livro publicado ainda guarda `~~torturar psicologicamente~~` como texto literal · `ABERTO` · dados/regras

- **Sintoma:** Guia → Introdução, em produção: a frase aparece com os delimitadores `~~`. O leitor, o normalizador, a exportação e o editor já modelam o trecho `tachado` (`regras-visual-07`), mas o dado publicado no banco é um trecho `texto` com o Markdown cru.
- **Causa:** A importação inicial do Guia ocorreu antes de existir o token; o banco é a fonte da verdade e não é regenerado pelo normalizador.
- **Contorno:** Nenhum no site; o texto continua legível com os delimitadores.
- **Correção:** Converter o trecho no livro (rascunho e publicação) em `texto` + `tachado` + `texto` e republicar — execução do autor, por mexer em dado de produção, no bloco 4 de [livro-correcoes-editoriais-producao](../specs/backlog/livro-correcoes-editoriais-producao.spec.md). A Oficina ganhou o atalho `Ctrl+Shift+X` (tachado) em 15/10/2026 — vale depois do deploy do site com essa mudança.
- **Desde:** observado em 09/10/2026; código corrigido em 15/10/2026 ([verificação](../specs/done/regras-visual-07-tachado-inline/verificacao.md)).

### P-111 — Recorrência de falha nativa no build com cache local · `CONTORNADO` · frontend/ambiente

- **Sintoma:** build habitual fora do sandbox voltou a terminar com código `3221225477`,
  após a recuperação P-104 documentada em 09/10/2026.
- **Causa:** não diagnosticada nesta tarefa; não atribuir ao código do sumário ou a
  corrupção/concorrência sem investigação específica.
- **Nova tentativa (09/10/2026):** três builds de produção com o cache `.angular/cache-local` (dois
  simultâneos, com o `ng serve` do autor aberto) terminaram com código 0. Sem reprodução, não há causa a
  corrigir; mantido como contornado até a próxima ocorrência, que deve registrar o que rodava em paralelo.
- **Contorno:** `CI=true npm run build --workspace=frontend` passou, desabilitando o cache
  só nessa execução. Não muda `frontend/angular.json` nem remove o cache existente.
- **Recorrência (19/10/2026):** no gate de `caderno-vincular-trecho-biblioteca`, builds separados
  repetiram `3221225477` com o `ng serve` do autor e um servidor isolado abertos. Menos workers,
  outro runtime e saída isolada não resolveram. `CI=true`, com dois workers, aprovou produção
  em 20,387s; cache/configuração preservados. Evidências na verificação da task concluída.
- **Correção:** investigar recorrência a partir do diagnóstico de P-104 e dos limites
  da [verificação do sumário](../specs/done/regras-sumario-classes-subclasses/verificacao.md).
- **Desde:** gate de `regras-sumario-classes-subclasses`, 09/10/2026.

### P-093 — Sistema contradiz a si mesmo no arredondamento de bônus · `ACEITO` · docs/core

- **Sintoma:** `docs/core/sistema-v4.1.3.md:1363` (Ordem de Bônus) diz "assim como dito acima, quaisquer valores
  que não sejam inteiros, serão arredondados para cima"; a seção "Arredondamentos" logo acima (`:1353–1359`) manda
  arredondar **para baixo** (exemplo 27,5 → 27) e o motor (`shared/regras`) arredonda para baixo (`LUT/2`).
- **Causa:** provável erro de digitação na seção Ordem de Bônus — o "assim como dito acima" remete justamente à regra que diz
  "para baixo". A única exceção "para cima" documentada é a média de nível do esquadrão (`:1185`), outra regra.
- **Contorno:** vale "para baixo" (decisão confirmada pelo autor em 2026-10-02); o motor e o guia de fórmulas já se
  comportam assim, e a spec `rolagem-expressao-quantidade-dados` também.
- **Correção:** trocar "cima" por "baixo" na linha 1363 do Sistema v4.1.3. **O autor decidiu não alterar `docs/core` por ora**
  (2026-10-02) e pediu só o registro aqui; por isso o item fica `ACEITO`, para ninguém "corrigir" o documento ou o
  motor por conta própria. Reabrir se o autor mudar de ideia.
- **Desde:** identificado em 2026-10-02, ao especificar a quantidade de dados por expressão (I-041).

### P-003 — Backend não valida a estrutura do corpo das requisições · `ACEITO` · backend

- **Sintoma:** nenhum `ValidationPipe` está registrado. Um corpo malformado (campo ausente, tipo
  errado) chega **cru** no service.
- **Causa:** decisão consciente — DTOs são `interface readonly`, e o projeto não instala
  `class-validator` (ver `CONTEXT.md` §5). Sem classe não há decorator para o pipe ler.
- **Contorno:** as services validam regra de negócio e o TypeScript cobre o caminho do frontend
  próprio. O risco real é um cliente de terceiros ou uma chamada manual à API.
- **Correção:** ligar o `ValidationPipe` exigiria converter DTOs em classes — **não fazer sem
  pedir ao autor**, é reversão de decisão registrada.
- **Desde:** `m3-01`, quando a validação estrutural foi explicitamente adiada.

### P-004 — Budget do bundle vem sendo elevado em vez do bundle reduzido · `CONTORNADO` · frontend

- **Sintoma:** o bundle inicial de produção anda colado no teto. O budget do `angular.json` já foi
  elevado pelo menos quatro vezes (575kB → 580kB → 610kB inicial; 34kB → 35kB
  `anyComponentStyle`), sempre para acomodar o que entrou.
- **Causa:** cada task nova soma alguns kB e a saída mais barata é subir o número.
- **Contorno:** subir o budget de novo — é o que vem sendo feito.
- **Correção:** um passe de redução de verdade (auditar o que está no chunk inicial e empurrar para
  lazy). Nunca foi feito.
- **Desde:** `m1-06`, agravando desde então.

### P-008 — Aba "Extras" e a Origem estão no lugar errado para um humano · `ACEITO` · UX

- **Sintoma:** na auditoria ao vivo da `m3-60`, a tarefa "o mestre perguntou da minha origem" leva
  a pessoa à aba **História** (ícone de documento) — e a Origem não está lá, está em **Extras**.
  Some-se que o ícone que nomeia "Extras" é o `mais` (`+`), o mesmo dos botões "Adicionar" do app
  inteiro.
- **Causa:** "Extras" nasceu como posição vazia reservada no redesenho da `m3-38` e foi preenchida
  pela `m3-49` sem revisitar o nome.
- **Contorno:** nenhum.
- **Correção:** renomear a aba e/ou mover a Origem para História.
- **Desde:** `m3-60` — **adiado por decisão explícita do dono**, registrado como dívida de
  nomenclatura.

### P-018 — Guia de criação não respeita as regras específicas do Civil · `ABERTO` · frontend

- **Sintoma:** o dono reportou que o guia de criação de personagem não respeita a mecânica de Civil.
  Um caso concreto encontrado: o passo // Novo agente (nível inicial "arredonda a média da campanha
  − 1", teto de 20, mais o Prestígio) roda **igual pra Civil** — o rótulo, o range do campo manual
  (`min=0 max=20` em "Nível inicial exato") e o resumo mostram "Nível"/"Prestígio" pro Civil também,
  mas `docs/core/sistema-v4.1.3.md` só define Treinamento 0–5 pra Civil (sem noção de Prestígio;
  `dadosCivil` — `shared/src/motores/v4/dados/progressao-civil.dados.ts` — só tem entradas de 0 a 5). Um
  Civil que herda uma média de campanha acima de 5 vira um "Nível" fora da tabela, e
  `calcularProgressaoAcumulada`/`calcularBeneficiosNivel` devolvem lista vazia pra qualquer
  Treinamento > 5, sem avisar o jogador.
- **Causa:** não investigada por completo — o pipeline de "Novo agente"/progressão do guia
  (`criar.page.ts`: `novoAgente`, `nivelInicial`, `prestigioInicial`) não tem nenhum branch pra
  Civil; trata todas as classes com a mesma fórmula/teto/rótulo. Pode haver mais pontos do guia com
  o mesmo problema (o dono não detalhou todos) — escopo completo a confirmar com ele.
- **Contorno:** nenhum.
- **Correção:** escopo mapeado e specado em `docs/specs/backlog/civil-guia-criacao.spec.md`
  (2026-08-24) — cobre // Novo agente (Nível/Prestígio → Treinamento), // Atributos (base e
  orçamento de criação do Civil) e // Equipamento inicial (orçamento fixo, categorias vetadas).
  A spec depende de 4 decisões do dono antes de virar código; ver o arquivo. Outras divergências
  de Civil levantadas na mesma investigação (passo // Recursos, progressão pós-criação) ficaram
  fora do escopo escolhido pelo dono, registradas em "Fora de Escopo" da spec.
- **Desde:** reportado pelo dono em 2026-08-11.

### P-164 — Pedido incompleto recebe 500 em vez de 400 · `ABERTO` · backend

- **Sintoma:** erro interno em: login sem senha ou sem corpo; `POST` de rolagem sem corpo; criar página do Caderno
  (ou "+ Página" do quadro) sem título ou sem texto; `PUT /pagina-caderno/:id` sem corpo; `POST /cena/:id/documento`
  sem `documentoId`; `POST` de fio do quadro sem corpo; `PUT /campanha/:id/estado`, `PUT /campanha/:id`,
  `POST /campanha`, `POST /campanha/entrar`, mudar papel e transferir o Mestre sem corpo; em `/encontro`, incluir
  combatente, iniciativa, condição e Vida sem corpo; em `/ficha`, criar, alterar, conceder acesso e mudar de campanha
  sem corpo (agente, criatura e NPC); `POST /livros/:codigo/pecas` com `filhos` que não é lista.
- **Causa:** o campo que falta chega indefinido à regra ou ao SQL sem ser conferido. Já era assim antes do padrão de
  escrita, que manteve as respostas.
- **Contorno:** nenhum; os dois sites mandam os campos.
- **Correção:** conferir o campo na service e responder 400.
- **Desde:** achado em 31/12 e 01/01, na comparação das respostas.

### P-169 — Inventário de esquadrão aceita item vazio e quantidade nula · `ABERTO` · backend/campanha

- **Sintoma:** `POST /campanha/:id/inventario/item` sem corpo responde 201 e grava um item vazio; o `PATCH` de
  quantidade sem `delta` grava `quantidade: null`.
- **Causa:** os campos não são conferidos antes de gravar. Já era assim antes do padrão de escrita.
- **Contorno:** nenhum; os sites mandam os campos.
- **Correção:** conferir o item e o `delta` na service e responder 400.
- **Desde:** achado em 01/01, na comparação das respostas.

### P-170 — Médias do esquadrão respondem 500 numa campanha 5.0.0 · `ABERTO` · backend/ficha

- **Sintoma:** `GET /ficha/medias-esquadrao` com uma campanha 5.0.0 responde 500.
- **Causa:** o motor 5.0.0 ainda não tem `calcularMediasEsquadrao` (`MotorSemContaErro`), e o erro não vira resposta
  de regra. Já era assim antes do padrão de escrita.
- **Contorno:** nenhum; o site da 5.0.0 não chama a rota.
- **Correção:** calcular no motor 5.0.0 ou responder que a versão não tem a conta.
- **Desde:** achado em 01/01, na comparação das respostas.

