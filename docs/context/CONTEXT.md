# CONTEXT.md — Painel do Projeto

> **Contratados 5 (branch `contratados-5`, 2026-12-27):** a versão 5.0.0 das regras entra no site por
> milestones próprios, M12 a M18 ([índice](../specs/backlog/INDEX-contratados-5.md)). Da
> [M12](../specs/backlog/m12-motores-e-contas.spec.md), motores e contas, estão prontas a
> [m12-03](../specs/done/m12-03-ambiente-de-teste.spec.md) (ambiente de teste e
> [base de comparação](../specs/done/m12-03-ambiente-de-teste/verificacao.md)), a
> [m12-04](../specs/done/m12-04-mover-as-contas.spec.md) (contas da 4.1.x em `shared/src/motores/v4`, com o
> apelido `shared/regras/*` e a trava de lint entre os motores), a
> [m12-05](../specs/done/m12-05-seletor.spec.md) (o seletor, `shared/src/motores/motor.ts`), a
> [m12-06](../specs/done/m12-06-marca-no-banco.spec.md) (migration `0048`: campanha e ficha guardam o motor,
> campo `motor` nas respostas; aplicada só no banco local) e a
> [m12-07](../specs/done/m12-07-api-com-dois-motores.spec.md) (a API calcula com o motor da marca, lê a versão do
> site em `X-Motor-Regras` e recusa misturar). As contas da 5.0.0 nascem em `shared/src/motores/v5`, conferidas
> com o [livro](../core/sistema-v5.0.0.md): prontas a [m12-09](../specs/done/m12-09-base-do-agente.spec.md) (base
> do agente), a [m12-10](../specs/done/m12-10-dano-e-equipamento.spec.md) (dano e equipamento), a
> [m12-11](../specs/done/m12-11-classes-e-habilidades.spec.md) (classes, habilidades e Maestrias), a
> [m12-12](../specs/done/m12-12-fragmentos-e-amplificadores.spec.md) (fragmentos e amplificadores), a
> [m12-13](../specs/done/m12-13-estado-e-recuperacao.spec.md) (condições, lesões, Sanidade, descanso e cura), a
> [m12-14](../specs/done/m12-14-carreira.spec.md) (carreira) e a
> [m12-15](../specs/done/m12-15-conferencia-geral.spec.md) (a ficha inteira, `calcularAgente`, igual às 24 fichas de
> prova). A [m12-08](../specs/active/m12-08-publicar-a-separacao.spec.md), a publicação do banco e da API, está
> ensaiada e só anda com autorização do autor na hora. Da [M13](../specs/backlog/m13-site-v5-e-ficha.spec.md), site
> novo e ficha, estão prontas a [m13-01](../specs/done/m13-01-site-novo.spec.md) (`frontend-v5/`, com login, perfil,
> gestão e as demais áreas desligadas), a [m13-02](../specs/done/m13-02-enderecos-na-api.spec.md) (a API aceita os
> dois endereços), a [m13-03](../specs/done/m13-03-trava-de-tester.spec.md) (só tester e admin alcançam a 5.0.0, cada
> site lista a sua versão, e as listas e o combate aceitam ficha 5.0.0) e a
> [m13-04](../specs/done/m13-04-passagem-entre-os-sites.spec.md) (passar de um site ao outro já logado), a
> [m13-05](../specs/done/m13-05-formato-e-gravacao.spec.md) (a ficha 5.0.0 tem formato, muda aos pedaços por
> `ficha/agente`, guarda cada mudança e volta a um ponto anterior), a
> [m13-06](../specs/done/m13-06-tempo-real-da-ficha.spec.md) (mudança na hora em todas as telas e fila sem internet), a
> [m13-07](../specs/done/m13-07-conta-aberta-e-ajuste.spec.md) (todo número abre a conta e aceita ajuste na mão), a
> [m13-08](../specs/done/m13-08-ficha-principal.spec.md) (lista de fichas e a ficha principal), a
> [m13-09](../specs/done/m13-09-habilidades-e-identidade.spec.md) (habilidades por Nível, Maestria, Personalidade,
> Origem e história), a [m13-10](../specs/done/m13-10-inventario-e-loja.spec.md) (inventário, loja, modificações e
> item da mesa), a [m13-11](../specs/done/m13-11-fragmentos-e-amplificadores.spec.md) (Fragmentos e Amplificadores), a
> [m13-12](../specs/done/m13-12-rolagens-e-reacoes.spec.md) (o turno jogado pela ficha), a
> [m13-13](../specs/done/m13-13-criacao-de-agente.spec.md) (criação de agente passo a passo) e a
> [m13-14](../specs/done/m13-14-celular-e-computador.spec.md) (a ficha conferida no computador e no celular). Depois da M13, o
> [seletor de habilidades](../specs/done/seletor-habilidades.spec.md) da ficha foi refeito em abas. Da M13
> falta só a m13-15, a publicação, que anda com autorização do autor na hora e depois da m12-08. Da M14
> estão prontas a [m14-02](../specs/done/m14-02-trazer-a-ficha.spec.md) (cópia de teste de uma ficha da 4.1.4) e a
> [m14-03](../specs/done/m14-03-ficha-antiga-ao-lado.spec.md) (a ficha antiga ao lado). A m14-04 usa o site publicado e
> espera a m13-15. Da [M15](../specs/backlog/m15-campanhas.spec.md), as campanhas,
> estão liberadas a m15-01 a m15-06; prontas a [m15-01](../specs/done/m15-01-criar-convidar-entrar-e-ligar.spec.md), a
> [m15-02](../specs/done/m15-02-link-da-outra-versao.spec.md), a
> [m15-03](../specs/done/m15-03-caderno-quadro-e-espectador.spec.md), a
> [m15-04](../specs/done/m15-04-telas-do-mestre-e-do-jogador.spec.md) a
> [m15-05](../specs/done/m15-05-iniciativa-e-turno.spec.md) (o combate) e a
> [m15-06](../specs/done/m15-06-dano.spec.md) (o dano). **Desde 28/12, por decisão do autor, só o motor anda**
> (`shared/src/motores/v5`): telas, API, gravação e modelagem da 5.0.0 esperam o visual novo, inclusive a
> [m15-07](../specs/backlog/m15-07-cenas.spec.md) (cenas), guardada quase pronta. A
> [m12-18](../specs/done/m12-18-motor-por-assunto.spec.md), o motor reescrito para uma pessoa ler, está concluída: um motor
> por assunto, na [lista](../specs/done/m12-18-motor-por-assunto/ordem-dos-motores.md), o `PreparadorFicha`, que confere uma
> ficha e que nenhuma tela ou API usa ainda, os de Criatura, NPC e Bando e a prova geral, um combate inteiro só pelo motor.
> As funções antigas que sobraram só chamam os motores, e cada uma sai quando a tela que a usa for refeita; as 98 que nem o
> site nem a API usavam já saíram. A
> [m12-19](../specs/done/m12-19-atualizar-ficha.spec.md) deu a ele o passo Atualizar, que leva uma ficha guardada ao formato
> de hoje, e o preparador de criatura, NPC e Bando; **tirar ou renomear um campo ou código da ficha agora pede uma
> atualização**, e um teste cobra. O Guia de Mestre da 5.0.0 ainda não tem cópia em `docs/core/`. O visual novo do
> `frontend-v5` está entrando em oito partes ([visual-site-v5](../specs/backlog/visual-site-v5.spec.md)): a
> [base](../specs/done/visual-01-base.spec.md), o [login](../specs/done/visual-02-login.spec.md) com o criar
> conta e a [barra](../specs/done/visual-03-barra.spec.md) estão prontos. O conteúdo das outras telas segue com a disposição antiga até a parte
> de cada uma. A parte 4, a
> [visual-04](../specs/done/visual-04-fichas.spec.md) (lista de fichas, ficha do agente e criação), está
> pronta. A parte 5, a
> [visual-05](../specs/done/visual-05-campanhas.spec.md) (lista de campanhas e a campanha do Mestre, do
> jogador e de quem assiste), está pronta. Os ícones seguem em paralelo ([icones-v5](../specs/active/icones-v5.spec.md)): genéricos da
> Lucide, refino e volta à Lucide prontos; as condições, a lesão e a ficha também; ainda sem uso em tela.
> A ficha do agente recebeu os [ajustes do autor](../specs/done/ficha-ajustes-v5.spec.md): um toque já rola, o
> resultado sai num cartão no canto, "Levei dano" aceita vários tipos, "Novo turno", e a aba Ficha voltou ao desenho da
> cópia. O autor vai rever primeiro essa aba, depois o resto.
> **Próxima tarefa:** a parte 6 do visual (combate e cenas), quando o autor mandar. O resto da 5.0.0 espera
> o visual ou a autorização para publicar a m12-08. Nada desta branch vai à
> `master` sem autorização do autor. **API:** o padrão de escrita foi aprovado ([`backend/PADRAO.md`](../../backend/PADRAO.md)) e vale em `usuario`,
> `impersonacao`, `patchnote`, `rolagem`, `campanha-projecao`, `autenticacao` e `ficha-agente`; falta espalhar pelas outras features ([spec](../specs/active/api-generica.spec.md)).

> **Telas do mestre (2026-11-28):** [`ui-43`](../specs/done/ui-43-mestre-defeitos-navegacao.spec.md)
> concluída. A coluna de ações é uma barra só para o site (aberta numa tela, aberta em todas) e recolhe
> com o ícone de barra lateral (não mais a seta de Voltar).
> "Encerrar cena" usa `parar` e "Trocar tipo" usa `trocar`. O hub de Cenas (mestre) e a Biblioteca
> do mestre ganharam a coluna com as Ferramentas. Os cartões do Esquadrão não quebram mais com a
> coluna aberta nem em 1366. [`ui-44`](../specs/done/ui-44-mestre-defeitos-pequenos.spec.md) fechou os
> defeitos pequenos: cenas com iniciativa falam do próprio tipo ("Iniciar perseguição"), o palco da
> Investigação mostra o título do documento em foco, a contagem das abas tem rótulo e as abas
> compactas do celular têm nome acessível (`P-129`, `P-142` e `P-141` corrigidos).
> [`ui-45`](../specs/done/ui-45-campanha-mestre-roteiro.spec.md) redesenhou a tela de campanha do
> mestre (direção "Roteiro no topo"): estado da equipe em segmentado, missão em uma linha, faixa do
> roteiro (cena ativa ou próxima, planejadas, encerradas), cartões compactos sem "última rolagem",
> Documentos e última página do Caderno embaixo das fichas, e a lateral só para as rolagens (em linha),
> com a página travada na altura da tela.
> A coluna de ações virou três andares em todas as telas: "Ir para" (os lugares da campanha, iguais
> por papel), "Nesta tela" (com Excluir por último, em perigo) e "Ferramentas" presas ao pé. No
> celular, a barra mostra "Ir para" + "Mais". A exceção são as telas com a ficha embutida, que
> mantêm o menu ⋯ por decisão do autor
> ([ui-46](../specs/done/ui-46-coluna-acoes-tres-andares.spec.md)).
> A Biblioteca virou **uma peça só** ([ui-47](../specs/done/ui-47-biblioteca-uma-peca.spec.md)): página e
> painel têm as mesmas ações (Remover e a ordem no ⋯), a lista tem uma linha por documento, sem setas, e a
> Biblioteca abre no último documento lido quando lista e documento cabem lado a lado.
> **Cena de Investigação refeita (`quadro-07`, 2026-11-30):** o quadro é o centro da cena, com um palco
> compartilhado (`no_palco`, separado do foco do mestre), documentos à esquerda e agentes e rolagens à
> direita; vale para mestre, jogador, espectador e prévia (esta lê o quadro como o jogador-alvo, endpoint novo).
> [Verificação](../specs/done/quadro-07-cena-investigacao/verificacao.md).
> Na tela do mestre as colunas recolhem, o palco minimiza e os agentes são retratos
> ([investigacao-mestre-menos-poluida](../specs/done/investigacao-mestre-menos-poluida.spec.md), 2026-12-01).
> Com a Biblioteca fechada, agentes e rolagens ficam lado a lado e fecham cada um
> ([investigacao-mesa-lado-a-lado](../specs/done/investigacao-mesa-lado-a-lado.spec.md)).
> O espectador tem a mesma Mesa e os mesmos recolhimentos
> ([investigacao-espectador-como-mestre](../specs/done/investigacao-espectador-como-mestre.spec.md)).
> **Calendário do mundo pronto** ([spec](../specs/done/calendario-campanha-mundo.spec.md), 2026-12-01):
> `/campanhas/:id/calendario` para mestre, jogador e espectador; anexos de documento e página do Caderno; o
> Quadro entra depois como terceiro tipo de anexo.
> **Próximo (ordem do autor):** os mockups das
> [outras telas de cena](../specs/backlog/cenas-redesign-outras-telas.spec.md). O quadro
> segue editável em cena encerrada (é da campanha). O **quadro de investigação** foi
> redefinido em 2026-11-28: notas, documentos, fotos e páginas do Caderno viram um item só, em dois
> quadros por campanha ([guarda-chuva](../specs/done/quadro-investigacao-campanha.spec.md)). A
> [quadro-01](../specs/done/quadro-01-contrato-e-backend.spec.md) (contrato e backend) e a
> [quadro-02](../specs/done/quadro-02-mural.spec.md) (a tela), a
> [quadro-03](../specs/done/quadro-03-paginas-no-quadro.spec.md) (páginas do Caderno como itens) e a
> [quadro-04](../specs/done/quadro-04-ligacao-por-trecho.spec.md) (fio que sai de um trecho), a
> [quadro-05](../specs/done/quadro-05-ponto-na-foto.spec.md) (ponto na foto) e a
> [quadro-06](../specs/done/quadro-06-presenca-ao-vivo.spec.md) (presença ao vivo) estão prontas, e a [quadro-07](../specs/done/quadro-07-cena-investigacao.spec.md) (cena de Investigação) e a
> [quadro-08](../specs/done/quadro-08-revelar-no-quadro.spec.md) (revelar no quadro) e a
> [quadro-09](../specs/done/quadro-09-linha-do-tempo.spec.md) (linha do tempo). A frente do quadro está fechada.

> **Organização documental:** tarefas, planos, propostas e relatórios agora ficam
> juntos em `docs/specs/<estado>/`, conforme [política §3.1](../SYSTEM.SPEC.md#31-documentação-de-tarefa-e-artefatos-de-execução)
> e [mapa](../specs/README.md). Capturas/saídas brutas ficam em `.artifacts/`, local
> e ignorada; `repo:verificar` e CI conferem destinos e espelhos. As duas avaliações de usabilidade
> voltaram ao backlog por decisão do autor; a [conferência dos quatro recortes legados](../specs/done/legado-superpowers-conferir-fecho.spec.md)
> está encerrada documentalmente, com os anexos preservados e a identidade do Caderno concluída.
> A [retomada investigativa de ficha oculta](../specs/done/auditoria-ficha-oculta-retomada-cobertura.spec.md)
> foi executada; correções e decisões implementáveis estão em specs próprias no backlog.
> Estado da M10 preservado.
> [Inventário, destinos e gates desta organização](../specs/done/organizacao-documentacao-e-artefatos/verificacao.md).

> **Caderno — identidade concluída em 2026-10-09:** a inicial, o cursor e a seleção de cada
> colaborador usam a cor da sua ficha alterada mais recentemente na campanha, com atualização
> durante a edição e após reconexão. [Spec e evidências](../specs/done/caderno-cor-identidade-colaborador.spec.md).

> **Biblioteca em pastas — concluída em 2026-10-20:** duas organizações por cargo (mestre; jogadores+espectador,
> este só lê), teto de 5 níveis, raiz da mesa na ordem de criação. [Spec e verificação](../specs/done/biblioteca-pastas.spec.md).

> **Auditoria de ficha oculta — retomada investigativa de 19/10 concluída:**
> [cobertura por consumidor, decisões e limites](../specs/done/auditoria-ficha-oculta-retomada-cobertura/verificacao.md).
> [Matriz histórica](../specs/done/auditoria-ficha-oculta-todos-consumidores/ficha-oculta-todos-consumidores.md).
> [Spec investigativa arquivada em `done/`](../specs/done/auditoria-ficha-oculta-todos-consumidores.spec.md);
> o relatório não comprova fecho integral. As três divergências confirmadas (eventos FO-02,
> concessão/leitura FO-03, identidade no encontro FO-01) estão corrigidas. Regras decididas
> (SYSTEM.SPEC §14): ocultar ficha de jogador **suspende** a concessão; no encontro, o agente
> oculto some do recorte de terceiros e, durante o turno dele, a vez aparece no próximo visível.
> P-130/P-131 corrigidos: flutuante e páginas completas revalidam leitura após
> reconexão; negação limpa documento/identidade e callbacks anteriores não restauram
> a janela ou histórico. Erro transitório permite nova tentativa; dono/mestre
> conservam leitura. Detalhe/Investigação/prévias já limpavam a ficha alheia.
> H-02 confirmou leitura anônima de avatar por URL conhecida no provedor local (P-132),
> sem teste de produção. Autor decidiu: novas leituras exigem permissão atual;
> rolagens públicas ocultam identidade da ficha para terceiros, inclusive histórico (D-01);
> médias usam fichas visíveis **por observador**, preservando recortes de dono/mestre (D-02).
> P-130/P-131 e D-01 entregues: rolagens públicas conservam resultado/autoria da conta,
> com identidade da ficha reservada por observador também no histórico e nas prévias;
> invalidadores/reconexão rejeitam respostas anteriores. D-02 implementada: médias e quantidade
> reutilizam a listagem autorizada; guia reconcilia médias ao retomar rascunho, inclusive zero.
> Sistema 4.1.5 publicado/exportado em banco isolado de verificação; o banco original e suas
> edições de Oficina foram preservados. Publicação no ambiente final exige seu gate operacional.
> Resta a spec de leitura autorizada de avatar no backlog.

> **Requests — revisão de 2026-09-26 fechada:** as seis tasks do guarda-chuva
> [requests-correcoes](../specs/done/requests-correcoes.spec.md) (`p-082`…`p-086` +
> `requests-inventario-sob-demanda`) estão concluídas, specs em `done/`; `P-082`…`P-086` fechados
> em `PROBLEMS.md`. [Evidências e limites da revisão original](../specs/done/requests-correcoes/requests-2026-09-26.md).

> **Avaliação de usabilidade no backlog:** [relatório e cobertura dos quatro viewports](../specs/backlog/usabilidade-2026-09-13/RELATORIO.md).
> Oito propostas de melhoria aguardam revisão; specs no backlog somente após aprovação do autor.
> Retomada adiada pelo autor em 09/10. O bloqueio de Docker/Postgres de setembro foi superado;
> a cobertura restante e os dados de teste mantidos continuam discriminados no relatório.
> **Classes, dados e condições — retomada no backlog:** [inspeção de 09/10](../specs/backlog/usabilidade-classes-condicoes-2026-10-09/RELATORIO.md).
> Jornadas públicas observadas nos quatro viewports; escolha de classe/arquétipo e explicação
> dos dados precisam de revisão. Tooltips canônicos implementados em labels e Regras; retomada aberta
> por login local aguardando autorização, cobertura do EditorMarkdown aguardando decisão e gates
> reais de mouse/toque. [Verificação e retomada](../specs/backlog/usabilidade-classes-condicoes-2026-10-09/verificacao.md).
> Pontilhado de descoberta das condições nas Regras autorizado e implementado por
> opção do Tooltip; quatro viewports observados. [Recorte e limites](../specs/backlog/usabilidade-classes-condicoes-2026-10-09/indicador-condicoes.md).
> Por solicitação do autor, recomendações públicas divididas em seis tasks `usabilidade-01`…`06`
> no backlog, sem execução iniciada: escolha, arquétipos, navegação móvel, estatísticas,
> progressão e entrada de agente. [Mapa das specs](../specs/backlog/usabilidade-classes-condicoes-2026-10-09/RELATORIO.md#ordem-sugerida-de-trabalho).

> **Formatação do frontend:** `frontend/.prettierrc.json` governa exclusivamente HTML/SCSS
> (`printWidth: 100`, quatro espaços); `npm run format:html-scss --workspace=frontend` é o corte
> manual. `.prettierignore` e `requirePragma` mantêm `.ts`/`.tsx` fora do alcance do Prettier.

> **Sem subtítulo (2026-11-25):** a publicação não grava mais "Nova Era"; o site muda quando o autor publicar a
> próxima versão de cada livro. [Spec](../specs/done/regras-sem-subtitulo.spec.md).

> **PDF das Regras (2026-11-26):** livro de sistema desenhado por código (`modules/regras/pdf/`, jsPDF), baixado
> direto pelo botão "Exportar PDF" nos dois livros (Sistema reativado), sempre da publicação atual e no tema de quem
> exporta. A impressão antiga foi removida e `P-108` encerrado. Tipo de bloco novo no livro exige desenhista no
> gerador. [Spec](../specs/done/revisao-formatacao-pdf-regras.spec.md) ·
> [verificação e limites](../specs/done/revisao-formatacao-pdf-regras/verificacao.md).
>
> **Ataques e Habilidades da criatura (2026-11-26):** habilidades em grupos por tipo e ataques em grupos
> por custo, cada grupo compactável (só nomes; ataque compactado rola pelos três dadinhos); "Ver mais"
> no cartão, restrição destacada, fórmula visível. Criar/alterar/excluir direto em cada item, numa caixa
> única no lugar do cartão (sem modo de edição geral). O resto do redesenho segue em
> `ficha-criatura-npc-revamp-visual` (backlog). Specs: [leitura](../specs/done/criatura-ataques-habilidades-leitura.spec.md),
> [edição](../specs/done/criatura-ataques-habilidades-edicao.spec.md). Mudar a VD recalcula Vida Máxima e
> Defesa (Tenacidade, só a Vida); Resistências mostram usado/limite e o mínimo da Fraqueza e editam pelo
> selo; salvamento recusado vira "Não salvo" fixo com o motivo
> ([spec](../specs/done/criatura-vd-resistencias-salvamento.spec.md)). A página da ficha de Agente
> (`/fichas/:id`) ganhou o mesmo "Não salvo" (`app-aviso-nao-salvo`, P-140 corrigido); as telas de jogador
> em campanha/cena/encontro e a ficha flutuante ainda não mostram estado de salvamento.
>
> **Fichas em JSON (2026-11-26):** administrador copia/baixa o JSON de Criatura e NPC no menu ⋯ do acervo ou no
> "Exportar ▾" do cabeçalho da ficha, e
> importa por "Importar JSON" (`POST /ficha/importar`, só `ADMIN`), que cria a ficha solta validando **como edição**
> — a criação recusaria criaturas ajustadas depois de criadas. Agente não é importável. **Campanha em ZIP
> (2026-11-30):** qualquer mestre baixa, por "Exportar campanha" na coluna de ações, um JSON por ficha da campanha
> (agentes inclusive), montado no navegador ([spec](../specs/done/campanha-exportar-fichas-zip.spec.md)). Serve para
> trazer fichas reais à análise de balanceamento e ao redesenho de Ataques/Habilidades. Export por ficha:
> [spec](../specs/done/ficha-json-exportar-importar-admin.spec.md) ·
> [verificação](../specs/done/ficha-json-exportar-importar-admin/verificacao.md).
>
> **Última revisão:** 2026-10-09 · `regras-mobile-tabelas-e-rodape`: amplificadores sem
> quebra no nome, módulos associados aos efeitos, rolagem local sem sobreposição da última
> coluna, Sumário alinhado ao seletor, ícone da topbar e marca funcional no rodapé.
> Página e painel observados nos quatro viewports; [evidências e limites](../specs/done/regras-mobile-tabelas-e-rodape/verificacao.md).
> Revisão anterior `regras-segunda-revisao-visual`: categorias/notas de
> equipamentos, roteiros sem duplicação, tabelas legíveis no mobile, topo, busca com ×,
> debounce de 300 ms, separadores e highlight do tema.
> [Auditoria visual e limites](../specs/done/regras-segunda-revisao-visual/verificacao.md).
> M10-11: leitor e arquivos antigos removidos;
> publicação verificada contra os Markdown vigentes. M10-10 commitada em
> `af475bec`. [Verificação da remoção](../specs/done/m10-11-remocao-pdf-antigo/verificacao.md).
> M10-10: exportação nativa dos dois livros,
> capa/sumário/margens e papel claro entregues; PDFs de 109/41 páginas conferidos
> integralmente em Chromium/Edge, quatro viewports e claro/escuro. M10-09 commitada
> em `251455ad`. [Verificação da exportação](../specs/done/m10-10-exportar-pdf/verificacao.md).
> M10-09: pesquisa nos dois livros, destaques,
> contador/teclado e memória entre página/painel entregues; quatro viewports,
> claro/escuro e estados de busca conferidos. M10-08 commitada em `95cdfad6`.
> [Verificação da pesquisa](../specs/done/m10-09-pesquisa-regras/m10-09-verificacao.md).
> M10-08: painel global, gaveta mobile e memória
> por livro entregues; cinco viewports, claro/escuro, topbar/ficha, Biblioteca,
> navegação e teclado conferidos. M10-07 commitada em `348f76f2`.
> [Verificação e limites](../specs/done/m10-08-painel-flutuante-e-celular/m10-08-verificacao.md).
> M10-07: blocos ricos e trio de recursos entregues;
> quatro viewports, claro/escuro, nove arquétipos, tabelas e tooltips conferidos.
> [Verificação e limites](../specs/done/m10-07-blocos-ricos/m10-07-verificacao.md).
> M10-06 commitada em `5faec0f6`: página pública de Regras, blocos básicos,
> sumário/URL e troca de livro entregues; quatro viewports,
> duas bases e estados de navegação/carga/erro conferidos.
> [Verificação e limites](../specs/done/m10-06-pagina-regras/m10-06-verificacao.md).
> M10-04: marcas aprovadas incorporadas,
> catálogo `scp`/`criatura`/`contratados`, tokens e licença; 16–96px, duas bases e
> quatro viewports conferidos. [Verificação e limites](../specs/done/m10-04-svg-scp-definitivo/m10-04-verificacao.md).
> M10-05: `app-gaveta` concluída, model e contenção
> local, foco/teclado/toque e quatro viewports verificados;
> [evidências e limites dos gates](../specs/done/m10-05-primitivo-gaveta/m10-05-verificacao.md).
> M10-03: 17 ícones de identidade adicionados e
> verificados em 14/16/24px, claro/escuro e quatro viewports; [evidências](../specs/done/m10-03-icones-identidade/m10-03-verificacao.md).
> Preparo/publicação e testes alinhados ao Sistema v4.1.4 na M10-11 (P-105 corrigido).
> **M4 fechada:** guarda-chuva [`m4-ficha-criatura-npc`](../specs/done/m4-ficha-criatura-npc.spec.md) em `done/`, sem tasks restantes.
> M4-21 concluída: ficha de NPC revista para se aproximar
> do Jogador — Patente e Categoria só na Identidade, cor pelo retrato, Competência no ladrilho,
> equipamento no layout do inventário, Biblioteca de Referência nas habilidades, abas Conduta ·
> Equipamento · Habilidades · Sanidade. Três viewports: [evidências](../specs/done/m4-21-ficha-npc-revisao-visual-usabilidade/m4-21-verificacao.md).
> M4-20 concluída: equipamento e Patente Equivalente
> explícita do NPC, ataques privados e bônus sobre snapshots. Gates completos, cinco
> Categorias e quatro viewports: [evidências](../specs/done/m4-20-npc-ataques-e-equipamentos/m4-20-verificacao.md).
> M4-19 concluída: Competências, ajustes, dadinho e
> rolagens privadas do NPC. Crítico +2 uma vez pelo D20 mantido; indicador fixo
> “Rolagens ocultas”; legado preservado. Gates completos e app real nos quatro
> viewports: [evidências](../specs/done/m4-19-npc-testes-de-atributo-regra-e-rolagem/m4-19-verificacao.md).
> P-101 e tasks01/02/03 concluídas após autorização
> de execução conjunta: realocação total3/negativos, DT compartilhada e referências
> do Guia alinhadas. Gates e app real nos quatro viewports aprovados; evidências em
> [P-101](../specs/done/p-101-criaturas-guia-v4.2.0/p-101-verificacao.md), commitada com as três filhas em `767b47bf`.
> P-102 concluiu o alinhamento dos ponteiros operacionais, com histórico/livros preservados;
> [checagens documentais](../specs/done/p-102-referencias-documentos-vigentes/p-102-verificacao.md), versionadas em commit próprio
> após autorização do autor. P-095/P-096/P-098/P-100
> já versionadas separadamente; P-097 e livros/leitor em grupos próprios.
> Dados sintéticos/resíduos limpos. M10 (Regras): `m10-01`…`m10-10` concluídas,
> normalizador, ícones/marcas e gaveta entregues. Desenhos, paleta/fundos e crédito
> aprovados; marca própria atual preservada, com detalhes condensados em 16–24px.
> SCP oficial somente na identidade de Criatura; marca própria SCP + D20 nos níveis e
> usos gerais; botão Regras da topbar com o livro aberto (`documentos`). [Contrato de marcas](../design/MARCAS.md).
> Revisão visual das Regras concluída: subclasses, termos, abertura e grades no leitor, cor
> de Vida/Energia; [verificação](../specs/done/revisao-visual-regras/verificacao.md).
> M10 implementada, 11/11; a exportação em PDF foi refeita em `revisao-formatacao-pdf-regras`.
> `icones-recursos-sistema` arquivada em `done/` por decisão do autor: entrega 1 concluída;
> entrega 2 (ícone ao lado do texto) com verificação ao vivo registrada em 09/10 e três defeitos corrigidos
> ([relato](../specs/done/icones-recursos-sistema/entrega-2-verificacao.md)). Glifos, tooltip por extenso e limites
> restantes foram tratados na [continuação concluída](../specs/done/icones-recursos-glifos-e-pendencias.spec.md).
> As 14 ações genéricas votadas foram adotadas e encerradas em 22/10 na
> [adoção concluída](../specs/done/icones-acoes-genericas-adocao.spec.md), com testes/build/lint
> aprovados e inspeção pública/autenticada nos quatro viewports e duas bases; cenário
> temporário autorizado removido por soft delete. Dois glifos ficam somente no catálogo;
> [cobertura, componentes sem consumidor e limites](../specs/done/icones-acoes-genericas-adocao/verificacao.md);
> votação da prancha da entrega 3 concluída (21 itens). `icones-dano-habilidade-fragmento-reacao` concluída:
> 19 ícones novos + 2 fragmentos redesenhados no `app-icone`, ponte `shared/icone/icones-dominio.ts`,
> adoção nas telas ([verificação](../specs/done/icones-dano-habilidade-fragmento-reacao/verificacao.md)).
> [Gates, contagens e avisos dos casos explícitos](../specs/done/m10-02-normalizador-casos-explicitos/m10-02-verificacao.md).
> **Fonte vigente:** Sistema do Jogador v4.1.4
> incorporado em `p-097-01`: crítico soma +2 uma vez no teste; dano/cura continuam
> dobrando dados e valores. Motor, média do montador e leitor de documentos corrigidos.
> Guia de Mestre v4.2.0 incorporado na m4-19 para Nível + Competências,
> dadinho, ajustes e privacidade, com execução autorizada pelo autor. Proposta global
> P-099 permanece descartada: contexto explícito do teste NPC não infere dano/cura posteriores.
> [Revisão consolidada fechada em 2026-10-07](../specs/done/revisao-documentos-sistema-v4.1.3-guia-v4.2.0.spec.md):
> NPC (m4-19), documentação P-102, Criaturas P-101-01/02/03, fixtures P-095/096
> e documentação P-098 concluídas por autorizações próprias. M4-20 também concluída;
> sem pendência técnica do guarda-chuva. Questões editoriais dos livros permanecem
> registradas sob decisão do autor, sem bloquear o fecho autorizado.
> Ataques/equipamentos NPC: [investigação concluída](../specs/done/npc-ataques-e-equipamentos-guia-v4.2.0/npc-ataques-equipamentos-investigacao.md)
> (spec em `done/`); decisões do autor (Civil segue restrição do Civil jogador; mestre
> escolhe a Patente Equivalente por NPC dentro da faixa da Categoria) incorporadas na spec
> executável [`m4-20`](../specs/done/m4-20-npc-ataques-e-equipamentos.spec.md), concluída
> após continuação da implementação: inventário opcional, limite da patente escolhida,
> veto Civil, defesa/resistências por motor compartilhado e leitor sem gestão/rolagem.
> Autor autorizou versionar a preparação documental das specs.
> [P-095](../specs/done/p-095-fixture-rolagens-feed-deterministica.spec.md) e
> [P-096](../specs/done/p-096-fixture-resumo-rolagem-deterministica.spec.md) concluídas:
> fixtures com datas fixas, ordem `[2, 1]` e comparação completa de espectador preservadas.
> [P-098](../specs/done/p-098-ponteiros-auditoria-ficha-oculta.spec.md) concluída:
> ponteiros da auditoria alinhados; investigação parcial e decisões reais permanecem abertas.
> P-099 descartada pelo autor: arquivo preservado como memória, sem execução futura.
> Antes: `m4-18-ficha-npc-atributos-como-jogador` concluída
> (spec em `done/`): Jogador e NPC usam `app-atributo-ficha`; no NPC, siglas/DT e steppers com a
> mesma caixa/grade do Jogador, sem Maestria, lesão, modificador, dados ou rolagem. Regressão do
> Jogador: 24 pares de capturas idênticos. Evidências em `docs/specs/done/m4-18-ficha-npc-atributos-como-jogador/m4-18-verificacao.md`.
> Antes: `m4-17-ficha-npc-coluna-identidade-compacta` concluída
> (spec em `done/`): cartão Identidade do NPC extraído para `npc-identidade`, foto 175, `app-stat` `fino` (com slot
> `[appStatValor]`), Vida/Energia compactas e Cooperação no novo primitivo `app-barra-escala`; Identidade com a altura da Criatura.
> Antes: `m4-16-ficha-npc-usabilidade-edicao` concluída (spec em
> `done/`): a ficha de NPC edita como Criatura/Jogador — valor avulso por `app-valor-editavel` (Enter salva só aquele campo) e
> bloco com lápis que some + Salvar/Cancelar no próprio bloco (`npc-bloco-acoes`), um de cada vez, sem rascunho acumulado.
> Antes: `m4-14-ficha-npc-aparencia-estrutura` concluída: a ficha completa de NPC usa o casco `ficha-pagina__*` e a estrutura da ficha de Criatura (lápis e selos no lugar de
> botões soltos, listas com modo de edição, abas com ícone) — **fecha a revisão do NPC** (`m4-12`…`m4-15`). Antes:
> `m4-13-guia-criacao-npc-casco-guia` (guia de NPC no casco `guia__*`). Antes:
> `m4-15-campanha-mestre-abas-esquadrao-criaturas-npcs` (campanha do mestre em abas). Antes: `m4-12-acervo-misto-alfabetico` (acervo misto A–Z com etiqueta de tipo). Antes:
> `P-094` (frase do guia de fórmulas estourando no
> mobile) e `P-092` (fixture de agente quebrando o `typecheck` do `shared`) corrigidos (ver `HISTORY.md`). Antes: as quatro
> tasks do experimento do montador (`montador-exp-01`…`04`) concluídas, guarda-chuva em `active/` à espera da avaliação
> do autor (ver "Próxima Task"). Antes: `rolagem-expressao-quantidade-dados` concluída
> (spec em `done/`; ver `HISTORY.md`): a quantidade de dados e o bônus fixo de uma fórmula aceitam uma **conta**
> `+ − * /` com parênteses (`((FOR+VIG)*2)d4`, `2d6+(FOR+VIG)*2`), piso uma vez no fim, para todos os usuários; desde
> 2026-10-05 a conta da **quantidade** também aceita dados (`(1d6)d20`, `(1d4+FOR)d6`), rolados antes do pool.
> Antes: `P-075`, `P-078`, `P-087` e `P-088`
> corrigidos (ver `HISTORY.md`): jogador sem ficha vê o painel lateral no mobile; `tsc` completo do
> backend limpo e dentro do `lint`; upload de avatar sem arquivo responde 400. Antes:
> `m7-27-investigacao-jogador-visao-esquadrao` concluída: Investigação do jogador abre com
> Esquadrão/Rolagens alternáveis; a prévia do mestre usa o recorte do alvo em leitura. Ver seção
> "Módulo de Cenas". Antes:
> `patchnotes-versao-sistema` (`pn-01`…`pn-04` concluídas, `pn-05` aberta — falta publicar no R2 real e
> enviar as tags): o sistema passa a ter versão (`1.4.0`, fonte única no `package.json` da raiz) exibida
> na topbar e página pública `/patchnotes` com notas em Markdown lidas do R2 (ver "Versão e patchnotes"
> na seção 4). Antes: `m9-13-criar-documentos-biblioteca-flutuante` concluída (spec em `done/`): no painel flutuante o
> mestre também cria ("Novo documento", o dialog da página) e edita (texto, imagem, conflito 409)
> sem sair da cena, ficha ou campanha. A edição saiu da página para `DocumentoEdicao`, a mesma nos
> dois lugares; o rascunho do painel pergunta antes de trocar, fechar e sair da tela
> (`rascunhoDocumentoPainelGuard` nas rotas hospedeiras). Remover e ordem seguem só na página.
> Antes: `m9-12-biblioteca-painel-flutuante-espectador` concluída (spec em `done/`): no Painel do
> espectador, o item "Biblioteca" também abre o painel flutuante (forma leitura), e o botão "Abrir
> página da Biblioteca" leva à página do espectador (input `paginaRota` do `BibliotecaFlutuante`). A
> Iniciativa do espectador ficou de fora (decisão do autor). Antes:
> `m9-11-biblioteca-painel-flutuante` concluída (spec em `done/`): a Biblioteca abre também como
> painel flutuante (`BibliotecaFlutuante`, casca do Caderno) nas quatro telas de cena, na ficha
> completa (com campanha) e na tela da campanha, onde o item "Biblioteca" deixou de navegar (a página
> fica no botão "Abrir página da Biblioteca" do painel). No painel só se lê e busca; o mestre vê os
> ocultos e alterna Revelar/Ocultar. Corpo da página extraído para `BibliotecaCorpo` (página idêntica
> pixel a pixel); `BibliotecaLeituraStore` ganhou a forma mestre, a pausa da presença e o erro de
> carga; Revelar/Ocultar virou `DocumentoRevelacaoService`, único para página e painel. Detalhes em
> "Biblioteca de documentos" (seção 4) e em `DESIGN.md`.
> Antes: `m7-25-painel-investigacao` concluída (spec em `done/`) — **`m7-cenas` em 5/6, falta só `m7-26`**
> (passe responsivo do módulo): o painel de cena sem iniciativa (`m7-24`) ganhou a coluna Documentos
> da Investigação, consumindo a biblioteca da M9 (`m9-02`/`m9-04`) sem duplicar o estado de
> visibilidade — "apresentar" chama `DocumentoService.revelarDocumento`, nunca o repository dela.
> Nova tabela `cena_documento` (migration `0035`, molde `usuario_ficha_acesso`), só `ordem`/`em_foco`
> como estado próprio da cena; `CenaDocumentoRepository`/`CenaDocumentoService` novos em
> `backend/src/features/cena/` (listar/anexar/remover/reordenar/focar/apresentar, mestre-only, cena
> `ENCERRADA` é somente leitura); `CenaModule` importa `DocumentoModule` (mão única).
> `CampanhaGateway.emitirCenaDocumentoAlterado` — dataless (`{ campanhaId, cenaId }`, molde de
> `campanha:inventario-alterado`) — quem recebe refaz o `GET` já no próprio recorte; "focar" (palco
> do mestre) não emite. Frontend: `EncontroPainelDadosService` ganhou `documentosCena`/
> `ehInvestigacao`/`documentoEmFoco` + os métodos de mutação (cada um troca o sinal pela lista
> completa que o backend devolve). `PainelCenaSemIniciativaMestre` ganhou a coluna Documentos
> (subir/descer como o hub de cenas, apresentar, remover), "Anexar documento" na coluna de ações
> (modal listando a biblioteca) e `app-leitor-documento` (M9) no palco acima da grade de Agentes.
> `PainelCenaSemIniciativaJogador` ganhou "Documentos apresentados" — clicar abre o leitor num modal,
> nada automático. Espectador tratado como jogador (ponto em aberto do milestone, decidido aqui por
> falta de cenário que exija diferenciar os dois). Verificado ao vivo (Postgres nativo, backend/
> frontend reais, mestre 1920×1080/jogador 360×800): mestre anexa, foca (sem revelar) e apresenta um
> documento; o jogador, sem recarregar, vê "Documentos apresentados" aparecer via tempo real e abre o
> documento num modal — sem overflow em nenhum viewport.
> Antes: `requests-inventario-sob-demanda` concluída (spec em `done/`) — **`requests-correcoes`
> fechado, 6/6**: o inventário de esquadrão saiu da carga inicial de `CampanhaDetalheDadosService.carregar()`
> e só busca quando o painel "Inv. Esquadrão"/"Inventário" fica visível (`app-inventario-esquadrao`
> é sempre montado, `[hidden]` — "abrir" é só o signal `painelLateralAtivo` da página mudando, sem
> ciclo de vida do Angular pra ganchar). Novo `EstadoInventario`
> (`NAO_CARREGADO|CARREGANDO|PRONTO|DESATUALIZADO|ERRO`) no service base, com
> `solicitarInventario`/`fecharInventario` (chamados por um `effect()` novo nas duas páginas,
> observando `painelLateralAtivo`), `aplicarInventarioLocal` (mutação aplica sem GET) e
> `invalidarInventario` (evento `campanha:inventario-alterado`/reconexão: só marca `DESATUALIZADO`
> com o painel fechado, busca na hora se aberto) — mesmo padrão de reentrada por `finalize()` que
> `invalidarMembros`/`invalidarFichas` já usavam. Prévia de jogador perdeu o caminho paralelo que
> tinha pra inventário dentro do coordenador (`bufferTime`+`switchMap`); agora só sobrescreve
> `buscarInventario()` com o gate de permissão, herdando o resto do service base.
> `app-inventario-esquadrao` ganhou `estado`/`tentarNovamente`: `CARREGANDO`/`NAO_CARREGADO`/
> `DESATUALIZADO` mostram o mesmo esqueleto de "Carregando rolagens"; `ERRO` reusa o par
> `app-estado-vazio`+retry de `busca-documentos` (análogo aprovado). Verificado ao vivo (Postgres
> nativo, backend/frontend reais, mestre 1920×1080/jogador 360×800): carga inicial com **zero**
> GETs de inventário nos dois clientes; abrir a aba faz **exatamente 1** GET; reabrir sem mudança,
> **zero** adicionais; mestre adiciona item com o painel aberto (aplica local + 1 GET do próprio
> eco, aceito) enquanto o **jogador com o painel fechado não faz nenhuma requisição**; jogador abre
> depois e vê o item novo após **exatamente 1** GET. Cenário limpo ao final (inventário resetado via
> SQL no banco de dev).
> Antes: `p-086-estado-campanha-sem-refetch` concluída (spec em `done/`, `P-086` fechado em
> `PROBLEMS.md`): `CampanhaEstadoAlteradaDto` (`{ id, naBase }`) passou a ser aplicado direto no
> signal `campanha` (mestre, jogador e prévia de jogador do mestre) em vez de refazer
> `recarregarCampanhaEInventario` (2 GETs) — o inventário nunca muda por esse evento, só
> `campanha:inventario-alterado` o invalida de verdade. Reconciliação por geração
> (`aplicarEstadoOperacional`/`mesclarEstadoOperacional`, no service base) protege tanto o eco do
> evento quanto a resposta do próprio PUT do mestre (antes escrita direto no signal por fora)
> contra uma leitura de campanha já em voo (reconexão) que responda depois e restaure o `naBase`
> anterior à mutação. Na prévia de jogador, `podeAcessarInventarioEsquadrao` ficou de fora de
> propósito — é `identidade.naBase` 1:1 só no backend (`campanha-projecao.service.ts`); uma
> primeira tentativa de espelhar essa igualdade no frontend duplicava a regra do lado errado da
> fronteira e quebrou um teste existente que as mantém deliberadamente independentes — revertida,
> o campo continua atualizado só pela próxima invalidação real de `'projecao'`. Verificado ao vivo
> (Postgres nativo, sem Docker no ambiente; backend/frontend reais; mestre 1920×1080/jogador
> 360×800 em dois navegadores): cada clique produziu exatamente 1 PUT e 0 GETs, convergindo os
> dois clientes só por Socket.IO.
> Antes: `p-085-invalidacao-seletiva-ficha` concluída (spec em `done/`, `P-085` fechado em
> `PROBLEMS.md`): `FichaService`, com o estado persistido antes/depois, decide se os recortes
> `fichas` e/ou `membros` mudaram e emite um único `ficha:recortes-alterados`; o gateway só
> transporta. O frontend agrupa por recurso e protege a corrida entre invalidação e GET em voo —
> resposta antiga é descartada e uma releitura é garantida. Dinheiro/anotações fazem zero GETs de
> listas; nome/condição fazem no máximo um por lista afetada; criatura nunca invalida membros.
> `ficha:alterada` privado e a ponte para o Encontro foram preservados. Verificado com mestre
> 1920×1080 e jogador 360×800, inclusive condição visível na carteirinha sem acesso ao documento.
> Antes: `p-084-ressincronizacao-recursos` concluída (spec em `done/`, `P-084` fechado em `PROBLEMS.md`):
> `reconexao$` (P-083) agora coordena tudo que uma queda sem broadcast pode ter deixado antigo
> (§9, nenhum evento tem replay). `CampanhaDetalheDadosService` passou a refazer também
> campanha/estado + inventário (`recarregarCampanhaEInventario`, o par de `estadoAlterado$`) e o
> feed de rolagens ao reconectar — antes só membros/fichas refaziam ali. `CampanhaDetalheJogador`
> ganhou `recarregarFichaExibidaAoReconectar`: a ficha embutida (dinheiro, energia, inventário…)
> não tinha **nenhum** refetch ao reconectar, mesmo com o `id` exibido continuando o mesmo — usa o
> merge de três vias de `absorverFichaExibidaRemota` (P-082, preserva edição local pendente) e,
> por reusar `dados.recuperarFicha` polimórfico, já funciona sem código extra na prévia de jogador
> do mestre (m8-04). Um 403/404 na releitura (acesso revogado durante a queda, ou ficha removida)
> limpa a seleção — o `effect` de semeadura reaponta sozinho pra uma ficha própria restante ou cai
> no estado vazio existente; outra falha não mexe no estado (recuperável na próxima reconexão, sem
> retry em loop). `EncontroPainelDadosService.carregar()` (mestre/jogador/espectador e Cenas — um
> serviço só) ganhou a mesma releitura do feed.
> **Reconciliação do feed por id — bug real corrigido em verificação ao vivo.** A 1ª versão
> mesclava a resposta do servidor contra `rolagensFeed()`/`rolagensDoFeed()` **atual** pra não
> perder um registro chegado por socket durante o GET, mas isso ressuscitava uma rolagem excluída
> **direto no Postgres durante a queda total** (sem nenhum evento de socket possível pra marcar a
> exclusão) — bastava faltar na resposta do servidor pra virar "extra a preservar". Corrigido
> preservando como extra só o que chega por `rolagemRegistrada$` **durante a própria releitura**
> (assinatura com o tempo de vida do GET, não o estado acumulado do signal); `mesclarFeedRolagens`
> (novo `frontend/src/app/shared/rolagem-feed.util.ts`) ainda filtra a resposta contra
> `idsRolagensExcluidas` (permanente, por instância). O bug só apareceu na verificação ao vivo —
> os testes com dublês escritos antes da reprodução não cobriam esse caminho; regressão
> acrescentada depois do achado.
> Verificado ao vivo (REST + Playwright + Postgres real, backend derrubado de verdade — TCP cai na
> hora, mutação direto no banco): estado da campanha, dinheiro/energia da ficha embutida, item de
> inventário e rolagem feita durante a queda convergem sem reload; uma rolagem excluída direto no
> banco durante a queda não reaparece — repetido também no painel de uma Cena (Encontro).
> `requests-correcoes` estava em 3/6 (`p-082`, `p-083`, `p-084`). Antes:
> `p-083-reconexao-sem-carga-duplicada` concluída (spec em `done/`, `P-083` fechado em
> `PROBLEMS.md`): `TempoRealService` ganhou `reconexao$` — um `Observable<void>` emitido a cada
> reconexão real, no lugar do padrão `effect(() => reconexao() > 0)` que os 12 consumidores
> espalhados pelo frontend usavam. Um `Subject` nunca reproduz eventos passados pra quem assina
> depois; o `effect` antigo lia o contador **já** maior que zero no primeiro ciclo se qualquer
> reconexão tivesse ocorrido antes da montagem, duplicando a carga inicial (achado da revisão:
> reabrir a campanha depois de reconectar fazia 8 GETs em vez de 6, membros e fichas duplicados).
> Migrados: `campanha-detalhe-dados.service.ts`, `campanha-previa-jogador-dados.service.ts`,
> `encontro-painel-dados.service.ts`, `biblioteca-leitura.store.ts`, `biblioteca-mestre.page.ts`,
> `hub-cenas.page.ts`, `busca-documentos.component.ts`, `anotacoes-janela.page.ts`,
> `historico-rolagens-janela.page.ts` (campanha e ficha, esta sem spec até então — ganhou um
> novo) e `visualizar.page.ts`/`visualizar-criatura.page.ts`. Nenhum coordenador genérico novo:
> onde já existia `merge(...)+switchMap` pra recarga (hub de cenas, bibliotecas), `reconexao$`
> só entrou nesse `merge`; os demais mantiveram a forma de recarregar que já tinham. Verificado
> ao vivo contra backend real (matando e religando o processo — TCP cai na hora, sem esperar o
> timeout de ping): carga inicial 2 GETs, reconexão com a tela aberta refaz os mesmos 2, e
> reabrir a campanha depois da reconexão mede só 2 no total (não 4) — a reprodução exata do
> achado original, confirmada corrigida. Antes:
> `p-082-ficha-autosave-e-selecao` concluída (spec em `done/`, `P-082` fechado em `PROBLEMS.md`):
> a intenção de salvamento do autosave debounced (`FichaEdicaoService`) agora é capturada com o
> ID e o documento de origem no instante do ajuste (`agendarPersistencia`), não relidos na hora
> de montar o PUT (`disparar`) — trocar a ficha exibida entre o ajuste e o fim do debounce (500ms)
> não muda mais o destino da escrita. Escritas da mesma ficha serializam (nunca cancelam uma já em
> voo); uma resposta antiga nunca apaga edição posterior (compara por referência e, se obsoleta,
> dispara a intenção mais nova na hora). O documento vivo ainda é preferido no corpo do PUT quando
> a origem não mudou (preserva o merge remoto de três vias de `VisualizarPage.absorverRemoto`,
> m3-17) — só cai para o "retrovisor" (documento como estava no agendamento) quando a origem trocou
> por baixo. Em `CampanhaDetalheJogador.selecionarFichaExibida`, o novo `FichaEdicaoService.antecipar()`
> força o envio imediato (sem esperar o debounce) e bloqueia edição concorrente/outra troca efetiva
> (`trocandoFichaExibida`) até a gravação confirmar; numa falha, mantém a ficha e a edição de
> origem (o interceptor global de erro já notifica; tentar de novo reenvia). O efeito que busca a
> ficha completa ao trocar `fichaExibidaId` agora limpa o documento antigo antes do GET (a região
> editável não mostra mais a ficha anterior enquanto a nova carrega) e ignora respostas de leitura
> obsoletas por ID (mesma trava que já existia em `recarregarFichaExibida`). Verificado ao vivo
> (Playwright + REST, dois cenários com atraso deliberado de rede): PUT só na ficha de origem com
> seus dados corretos, botão "Ver ficha" desabilitado durante o flush, e a resposta de leitura
> atrasada de uma seleção anterior não substitui a seleção mais recente. `requests-correcoes` é
> guarda-chuva de 6 tasks (`P-082`…`P-086` + inventário sob demanda); esta foi a 1ª (`p-082`) —
> seguem abertas `p-084`…`p-086` e a última (`p-083` também concluída, ver acima). Antes:
> `m9-06-refinamento-mobile-biblioteca` concluída (spec em `done/`): passe de apresentação nos
> quatro viewports (`360×800`, `960×1080`, `1366×768`, `1920×1080`) das três visões da Biblioteca.
> Dois defeitos reais encontrados ao vivo (nenhum por leitura de CSS): (1) `.documento-cartao__nome`
> não truncava — um título de 120 caracteres (caso de teste da spec) estourava o cartão em ~8
> linhas; corrigido com a mesma receita de `.trilha__nome` (`-webkit-line-clamp: 2`), sem clamp no
> título do painel aberto (precisa ficar legível por inteiro). (2) Em `360×800`, só focar o editor
> ao editar um documento curto já cobria `Salvar`/`Cancelar` com a barra do editor — sem precisar
> de teclado nenhum, porque na Biblioteca o rodapé vem depois do editor no fluxo da página, ao
> contrário do Caderno/anotações da ficha; corrigido com o signal `editorFocado` (ligado ao
> `(focadoChange)` que o `EditorMarkdown` já expunha) reservando `padding-bottom: 64px` no rodapé só
> em mobile e só com o editor focado, sem tocar o primitivo compartilhado. `561–1080px` não precisou
> de breakpoint próprio — decisão registrada em `DESIGN.md` "Biblioteca de documentos". Confirmados
> sem alteração: ações do mestre (Revelar/Ocultar/Editar/Remover) cabem em 360px com alvo ≥44px;
> tabela larga do leitor rola dentro do bloco (`overflow-x` do `EditorMarkdown`, testado com scroll
> real); imagem grande ajusta/tamanho real; busca, dialog "Novo documento" e os estados "documento
> indisponível"/conflito de versão sem overflow. **Pendência sem fechamento possível nesta sessão:**
> depois do defeito (2) corrigido, uma simulação sintética mais agressiva de teclado (não
> reprodutível de verdade no Playwright, mesma limitação da `editor-markdown-barra-e-mobile`) ainda
> mostra a barra do editor sobre parte do `Título` acima dela (só
> a Biblioteca combina os dois) não foi confirmada em aparelho. M9 (`m9-01` a `m9-06`) está
> **concluída**. Antes:
> `m9-05-frontend-biblioteca-jogador-espectador` concluída (spec em `done/`): **Biblioteca** do
> jogador (casca da rota comum) e do espectador (`/campanhas/:id/espectador/documentos`, pelo
> resolver do painel, sem endpoint proibido) — só o revelado, somente leitura, ao vivo (revelado
> entra sem abrir; oculto/removido do aberto fecha com aviso; versão nova recarrega em silêncio;
> reconexão refaz). **Busca** nas três visões (`BuscaDocumentos`, trecho em `<mark>` sem
> `innerHTML`). Estrutura comum extraída (`BibliotecaLayout`, `ListaDocumentos`,
> `DocumentoCartao`); `app-campo` ganhou o input `icone` (decisão do autor). Itens "Biblioteca" nas
> colunas do jogador e do espectador, desabilitados nas prévias. Próxima: `m9-06` (ver §1). Antes:
> `m9-03-backend-busca-documento` concluída (spec em `done/`): `GET campanha/:id/documento/busca`
> (`DocumentoService.buscarDocumentos`), busca textual no molde da do caderno, com o recorte de
> `podeLerNaoReveladas` no mesmo `WHERE` da contagem — jogador e espectador nunca veem um oculto,
> nem no total. Provada contra o Postgres real; `EXPLAIN` com 10 000 documentos usa
> `ix_documento_busca` para termo seletivo. Só backend. Antes:
> `m9-04-frontend-biblioteca-mestre` concluída (spec em `done/`): página **Biblioteca** do mestre
> (`/campanhas/:id/documentos`, item na coluna de ações) — lista com chips Revelado/Oculto e setas de
> ordem, documento lido e editado no próprio lugar (salvar explícito, conflito 409 com "Recarregar",
> "Descartar alterações?" ao trocar/fechar/sair), revelar/ocultar com toast, upload de imagem,
> `LeitorDocumento` compartilhado (a `m7-25` já pode começar), `documentoAlterado$`, quatro glifos
> novos e `ERROS_TRATADOS_NA_TELA` no interceptor. Quem não é mestre volta à campanha até a `m9-05`.
> Antes:
> `m9-02-backend-documento` concluída (spec em `done/`): módulo `backend/documento` (CRUD, ordem,
> revelar/ocultar, upload de imagem em `documentos/`), `documento:alterado` com trava anti-vazamento
> e `core/armazenamento` com pasta parametrizada. Só backend; próximas: `m9-04` (desbloqueia a
> `m7-25`) e `m9-03` (ver §1). Antes:
> `m9-01-contrato-migration-documento` concluída (spec em `done/`): `TipoDocumentoEnum`, limites em
> `shared/src/validators/documento.validators.ts` (imagem até 10 MB), DTOs da entidade em
> `shared/src/dtos/documento/` e migration `0034` (`tipo_documento` + `documento` com busca textual
> mantida por trigger). Sem endpoint nem tela; próxima: `m9-02` (ver §1). Antes: M9 quebrada em seis
> specs no backlog e decisões do guarda-chuva confirmadas pelo autor. Antes:
> `m7-24-frontend-painel-cena-sem-iniciativa` concluída (spec em `done/`): cenas de Resistência e
> Investigação abrem um painel sem trilha de turnos — mestre com coluna de ações (Abrir/Encerrar
> cena + Ferramentas) | Rolagens | grade de agentes do Esquadrão ao vivo; jogador com a própria
> ficha no palco. Sem backend novo. Próxima do milestone: `m7-25` (Investigação completa), que
> espera o backend de documento da M9. Antes: `m7-23-frontend-hub-cenas`
> concluída (spec em `done/`): hub de cenas (`/campanhas/:id/cenas`), dialog "Nova cena" com o tipo
> obrigatório (Planejar / Abrir agora), chips por tipo, reordenação por setas, `PainelCenaShell`
> (`/cenas/:cenaId`, bifurca por `cenaTemIniciativa` e por papel), redirects de `/iniciativa` e
> `/iniciativa/:encontroId`, item "Iniciativa" → "Cenas" na navegação do mestre e do jogador,
> `cenaId` em `EncontroRecuperadoDto`/`EncontroResumoDto` e a entrada `/cena` no `proxy.conf.json`.
> Com ela, `m7-22` + `m7-23` estão prontas para subir juntas. Antes: `m7-22-backend-cena` concluída
> (spec em `done/`): módulo `backend/cena` (CRUD de cena, `cena:alterada`, trava anti-vazamento de
> cena `PLANEJADA`), `TransacaoService` (primeira transação em runtime do backend), "Encerrar" do
> encontro encerra a cena-mãe e migration `0033` (`encontro.cena_id NOT NULL` + reconciliação). Só
> backend — a tela é a `m7-23`, que **sobe junto** (ver §1). Antes:
> `m7-21-contrato-migration-cena` concluída: contrato da Cena em `shared` e migrations `0031`/`0032`
> (schema `cena` + backfill de uma cena `COMBATE` por encontro). Antes:
> `i-027-caderno-janela-externa` concluída (spec em `done/`) e, com ela, a `I-027` inteira: o Caderno da campanha abre em janela
> externa (`/janela/campanha/:id/caderno`, `960×720`) pelo ícone "Abrir em janela" do painel (fora
> do mobile). O corpo do painel virou `CadernoConteudo` e o selo de salvamento `CadernoSalvamento`
> (`modules/pagina-caderno/`), usados pelo painel e pela página `CadernoJanela`; a fachada é
> `CadernoJanelaService`. Com a janela aberta, o `CadernoFlutuante` de qualquer página da mesma aba
> fica recolhido e os cliques em "Caderno" focam a janela; ao fechá-la, o painel volta e recarrega
> lista e página aberta. Verificado ao vivo em `1920×1080`/`360×800`. Antes: `P-081` corrigido — o
> `EditorMarkdown` ganhou `confirmarValor()` (lê o markdown na hora, sem o debounce do `listener`
> do Milkdown), chamado no `focusout` do próprio editor e pelos Salvar de Anotações e História;
> gate ao vivo **pendente**. Antes: `i-027-anotacoes-janela-externa`
> concluída (spec em `done/`): as anotações das fichas de jogador e criatura abrem em janela
> externa (`/janela/ficha/:id/anotacoes`, `640×720`) pelo ícone "Abrir em janela" do painel, que
> sai da tela enquanto a janela existe e volta ao fechá-la; o editor duplicado virou
> `AnotacoesFichaEditor` e o mecanismo de janela virou `JanelaExternaService`
> (`shared/janela-externa/`). `P-080` corrigido: o backend preserva `anotacoes`/`historia`
> gravadas quando o PUT chega sem a chave, e dono/mestre buscam o documento completo pelo REST ao
> receber `ficha:alterada` (o broadcast omite esses campos). Verificado ao vivo nos dois
> viewports. Antes: ajuste das prévias de jogador
> e de espectador pedido pelo autor — a barra de prévia saiu do topo das duas páginas e virou o
> primeiro grupo da coluna de ações ("Prévia · X" + item "Sair da prévia"; no mobile do jogador, o
> primeiro item do menu "⋯"; no espectador, a barra inferior); a Iniciativa fica sempre
> desabilitada nas duas prévias (o modal de leitura do jogador saiu); `app-coluna-acoes-item`
> ganhou `:host(:disabled)` (`P-079` corrigido). Gate visual ao vivo **pendente**. Antes: `previa-jogador-visao-real`
> concluída (spec em `done/`): "ver como jogador" monta a própria `CampanhaDetalheJogador` com a
> fonte de dados trocada por `CampanhaPreviaJogadorDadosService` (projeção do alvo) e a tela em
> somente leitura por `CampanhaDetalheDadosService.previa()`; "ver como espectador" continua no
> `CampanhaEspectador` real, que agora filtra as `PRIVADA` que o mestre recebe pela sala `:mestre`
> (painel, Iniciativa do espectador e janela externa `?origem=espectador`). Verificado ao vivo nos
> 4 viewports. Achado: item desabilitado da coluna de ações sem estado visual (`P-079`, já
> corrigido). Antes: `P-077` corrigido — `npm run lint`
> da raiz volta a sair com 0 erros (laços síncronos no lugar de `Promise.all` sobre
> `RemoteSocket.join`/`leave` em `CampanhaGateway`, asserção redundante removida em
> `FichaService.alterarVitalidade`); salas conferidas ao vivo. Antes:
> `p-076-rolagem-rapida-mestre-campanha` concluída (spec em `done/`), fecha o `P-076`: a migration
> `0030` troca o CHECK `chk_rolagem_origem` por "no máximo um entre ficha e combatente, e nenhum dos
> dois só com `campanha_id`", e a rolagem rápida do mestre na campanha volta a salvar (201) e a
> chegar ao feed em tempo real (pública: mestre, jogador, espectador e janela externa; privada: só o
> mestre). `RolagemResumoDto.nomeFicha` passou a `string | null` (`null` = avulsa do mestre) e a
> linha de autoria do cartão de rolagem tem fonte única em `montarAutoriaRolagem`
> (`shared/cartao-rolagem/autoria-rolagem.util.ts`): `autor · ficha`, `autor · Mestre` ou só o
> autor quando a tela omite a ficha. `SCHEMA.md` (`rolagem`) alinhado ao schema real. O `DOWN` da
> `0030` falha enquanto houver rolagem avulsa gravada, inclusive soft-deletada — reverter exige
> decidir antes o destino dessas linhas. Testes de repositório contra Postgres real ficaram como
> `IDEAS.md` `I-034`.
> Antes:
> `i-027-rolagens-janela-contextos` concluída (spec em `done/`): o histórico de rolagens abre em
> janela externa nas oito visões (fichas de jogador e criatura; campanha e Iniciativa de mestre,
> jogador e espectador), recolhe a área local enquanto a janela existe e a devolve ao fechar —
> verificado ao vivo com a janela real. A rolagem rápida permanece na campanha. A janela da
> campanha oferece "Voltar à campanha"; aberta por uma visão do espectador
> (`abrirCampanha(id, 'espectador')` → `?origem=espectador`) volta a `/campanhas/:id/espectador`.
> Antes:
> `criatura-ataques-habilidades-editor-alinhado` concluída — `CriaturaAtaqueLista`/
> `CriaturaHabilidadeLista` alinhadas ao editor-no-lugar de `FichaHabilidades` (jogador): editar um
> item mantém o card na própria célula da grade (removido o `grid-column: 1/-1` + moldura
> tracejada que empurrava os cards seguintes), o formulário de Adicionar virou o 1º item da lista
> (era `&__form-novo` no fim, fora do `<ul>`), as duas listas ordenam por nome
> (`localeCompare('pt-BR')`) e as 3 fórmulas de Ataque (Teste/Dano/Dano crítico) empilharam numa
> coluna só. `@container (min-width: 480px)` novo em `.ataque-lista__linha-inicial` evita squeeze
> da fileira custo/nome/área agora que o card de edição não força mais largura cheia. Reconciliado
> à mão contra o trabalho concorrente de `criatura-ataque-lista`/`criatura-habilidade-lista` que
> chegou primeiro em `master` (selos de custo/tipo coloridos, `EditorMarkdown`/
> `HabilidadeDescricao`, `ConfirmacaoService` no lugar da confirmação inline, rolagem interna
> `&__rolagem`) — as duas features convivem: a rolagem interna e o formulário de item novo
> (`viewChild('formNovo')`/`scrollIntoView`) preservados, só a posição de montagem migrou do fim
> pro início da lista. Suíte focada `criatura-ataque-lista`/`criatura-habilidade-lista` com 2 casos
> novos por componente (ordenação, formulário como 1º item). Verificado ao vivo nos 4 viewports
> padrão. Task solta, sem spec. Detalhe em `HISTORY.md`.
> Antes: `espectador-coluna-acoes-e-iniciativa` concluída: Painel do espectador ganhou `app-coluna-acoes`
> ("Iniciativa" sempre visível + "Rolagens" como toggle que esconde a coluna e expande a grade de
> fichas), cabeçalho no molde "shell" (índice `//` + chip + régua) e o ícone "i" de descrição da
> campanha (mesmo padrão de `detalhe-jogador`). Nova página **separada**
> `PainelEncontroEspectador` (`modules/encontro/paginas/painel-espectador/`, nunca misturada com
> `PainelEncontroMestre`/`PainelEncontroJogador`) — mesma casca (`_casca-iniciativa.scss`), sem
> `app-coluna-acoes` e sem nenhum controle de condução, reaproveitando a derivação pura de
> `encontro-leitura.util.ts`. Rota nova `campanhas/:id/espectador/iniciativa`, mesmo
> `espectadorCampanhaResolver` do painel — **fecha o `P-073`** (a causa raiz era essa tela reusar a
> visão do mestre, que chama `listarMembros`/`GET /ficha?campanhaId`/`GET /campanha/:id`, recusados
> pro papel `ESPECTADOR`). Precedido por um POC aprovado em conversa (artifact "Central do
> Espectador"). Achado ao vivo, corrigido antes do fecho: `auto-fill` na grade de fichas expandida
> espremia o(s) cartão(ões) na 1ª faixa em vez de esticar — trocado por `auto-fit`. Testes:
> `espectador.page.spec.ts` 18/18 (4 testes do antigo modal substituídos), `painel-espectador.page.
> spec.ts` novo 11/11; `npm run test --workspace=frontend` completo 141/141 arquivos, 2037/2037
> testes; lint/build sem erros novos (só o warning de budget pré-existente, `P-004`, alheio à
> task — nenhum arquivo tocado entra no chunk inicial). Verificado ao vivo nos dois viewports
> obrigatórios, painel (4 estados) e Iniciativa (combate ativo e encerrado). Spec em
> `docs/specs/done/espectador-coluna-acoes-e-iniciativa.spec.md`. Detalhe completo em `HISTORY.md`.
> Antes: Fecham os dois skeletons pendentes da rodada anterior (pedido direto do autor): **ficha de
> criatura** ganhou `CriaturaEsqueleto` reaproveitando a casca real (mesma família de
> `FichaEsqueleto`), substituindo a silhueta ad-hoc de 1 coluna de `visualizar-criatura.page`;
> **campanha do mestre** ganhou vida — `CampanhaLista` repassa `papel` via `[state]` da navegação,
> `CampanhaDetalheShell` lê `papelHint` do `Router` e monta `CampanhaDetalheMestre` já enquanto
> `dados.carregando()` quando o hint é `MESTRE` (antes esse skeleton nunca rodava, sempre caía em
> jogador). Sem hint, comportamento de sempre. `npm run test --workspace=frontend` 140/140/2030/2030;
> verificação ao vivo em `1920×1080`/`360×800` confirmou as duas silhuetas contra a tela real, sem
> "pulo" de layout, sem overflow. Detalhe completo em `HISTORY.md`.
> Antes: `criatura-designacao-fonte-unica` concluída (2026-09-21) — o nome da criatura tinha dois campos
> divergentes: `ficha.nome` (relacional, usado no título da página/`CriaturaEsquadraoCard`/listas) e
> `FichaCriaturaIdentidadeDto.designacao` (JSONB, editável pelo card Identidade). Só nasciam iguais
> na criação; editar a Designação depois não propagava pra `ficha.nome` (achado do autor por
> screenshot: "0 Eco" na Identidade vs. "Eco" no card da campanha). `designacao` saiu do DTO —
> Designação agora lê/edita `ficha.nome` direto (`confirmarNome`/`nomeMudou`/`ajustarNome`, que já
> existiam de ponta a ponta mas nenhum template chamava), mesmo padrão que `FichaVisualizacao`
> (jogador) já usava pro próprio nome — conferido a pedido do autor que **não** tem a mesma
> duplicação (`FichaIdentidadeDto` do jogador não tem campo de nome nenhum). Rótulo/posição/classes
> CSS "Designação" intactos — só a fonte do valor mudou. `shared`/`backend`/`frontend`: 49+32+140
> arquivos, 759+565+2028 testes, 0 erro novo de lint; contrato OpenAPI regenerado. Verificado ao
> vivo (Postgres local sem Docker + backend + frontend reais): renomear pela Identidade atualiza o
> cabeçalho da página **sem reload** e o card `CriaturaEsquadraoCard` da campanha, persiste após
> reload, em `1920×1080` e `360×800`. Detalhe completo em `HISTORY.md`.
> Antes: Brainstorming aprovado (2026-09-21): o M7 "Encontro de Combate" amplia para um módulo de
> **Cenas** — pedido do autor para tipar a cena na criação (Combate/Investigação/Furtiva/
> Perseguição/Resistência, `docs/core/sistema-v4.1.5.md` "⬡ Cenas") e abrir caminho para uma cena de
> Investigação que organiza documentos e fichas dos jogadores numa mesma tela. `cena` nasce como
> raiz nova (tipo, status `PLANEJADA→ATIVA→ENCERRADA`, ordem); `encontro` continua intocado em
> nome/código, passando a pendurar numa `cena_id` — é a estrutura que só Combate/Furtiva/
> Perseguição têm (`cenaTemIniciativa`). A cena de Investigação depende de uma M9 nova (biblioteca
> de documentos da campanha, promovendo `I-014`), cuja spec de milestone também foi escrita nesta
> rodada. Specs em `docs/specs/backlog/`: `m7-cenas.spec.md`, `m9-documentos-campanha.spec.md`,
> `m7-21-contrato-migration-cena.spec.md`, `m7-22-backend-cena.spec.md`,
> `m7-23-frontend-hub-cenas.spec.md` (as três últimas já detalhadas — juntas entregam o pedido
> imediato do autor sem esperar a M9). Nenhum código alterado; detalhe completo em `HISTORY.md`.
> Antes: `rede-01` fechou o ciclo de vida de salas Socket.IO: referência por consumidor no cliente, saída efetiva no gateway
> e recalibração pós-revogação/vínculo/papel. A próxima otimização de rede é `rede-02` (carga inicial de projeções).
> Antes: Iniciativa (`ui-39`): o `PainelEncontro` monolítico (mestre e jogador por `@if`) foi separado em
> `PainelEncontroShell` (resolve o papel; provê o `EncontroPainelDadosService`) →
> `PainelEncontroMestre`/`PainelEncontroJogador`, no molde de `detalhe-shell`. A visão do jogador ganhou a
> composição do mestre (coluna de ações · trilha · Rolagens · palco) com a **própria ficha** no palco e o
> bloco de ação (`app-acao-jogador`: rolar iniciativa / avançar turno) no topo da trilha; a trilha ganhou
> `[trilhaAcao]`/`meuCombatenteId` ("Você"); o layout comum vive em `paginas/_casca-iniciativa.scss`.
> Faixa 1081–1599px: trilha e Rolagens dividem uma coluna (o cartão de ficha só empilha por janela).
> Frontend 139 arquivos / 2005 testes, lint sem erros, build ok. Detalhe em `HISTORY.md` e
> `docs/design/DESIGN.md` ("Iniciativa — visão do jogador"). `P-073` (espectador) — fechado depois,
> ver entrada `espectador-coluna-acoes-e-iniciativa` no topo deste arquivo.
> Antes: `app-editor-markdown` compacto tinha `:host { flex: 1; }` herdado do modo página-cheia do
> Caderno — dentro de um card `display:flex; flex-direction:column` sem altura fixa
> (`habilidade-lista__item`), 2 instâncias compactas na mesma coluna (Descrição+Restrição)
> dividiam o espaço ao meio em vez de crescer pro próprio conteúdo, sobrepondo texto (achado pelo
> autor, print). Corrigido com `flex: none` no `:host(.editor-markdown--compacto)`. Selo de custo
> de ação (Ataque)/tipo (Habilidade) trocou `--cor-ficha` por 3 tokens novos e fixos
> (`--selo-cinza`/`--selo-tema`/`--selo-branco`, cada um com glow próprio) — Habilidade: Passiva
> branco, Gatilho cinza, Ativa tema; Ataque: Movimento cinza, Padrão tema, Completa branco (pedido
> do autor, não gostou do resultado anterior com `--cor-ficha`). `CustoAcaoEnum` ganhou
> `ACAO_LIVRE`/`TURNO` (pedido do autor, documento oficial ainda não formaliza — ele atualiza
> depois): `obterDanoReferenciaPorVd` aponta Turno pra mesma coluna "Turno" já existente na
> tabela, Ação Livre devolve `'—'` (sem peso de dano no guia); cor proposta por mim (Ação Livre
> sem glow, Turno = branco de Completa com glow mais largo). `npm run test --workspace=shared`
> 49/49/759/759, `--workspace=frontend` 130/130/1840/1840; build/lint 0 erros novos. Detalhe em
> `HISTORY.md`.
> Antes: continuação de `editor-markdown-campos-texto-livre`: `ul`/`ol`/`li` no `EditorMarkdown` não
> tinham nenhum marcador visual (mesma causa do blockquote/P-072 — o Milkdown usa `data-label` +
> `::before`, não `list-style` nativo), corrigido com regras próprias em
> `editor-markdown.component.scss`, verificado ao vivo (bullets/numeração/recuo aninhado corretos
> nos 2 viewports e nos 3 contextos: página cheia, painel flutuante, peek compacto). Descrição de
> Sequela/Trauma/Lesão (`ficha-sanidade.component.html`) virou `<textarea>` (a pedido explícito do
> autor, **sem** Markdown — só multi-linha). Ícone `olho-fechado` (`icone.component.html`) não
> tinha a `<line>` diagonal do "eye-off" original — parecia um olho semicerrado, não riscado —,
> corrigido em `olho-fechado`/`olho-fechado-rolagens` (truncada nesta última pra não cortar o selo
> de dado). `npm run test --workspace=frontend` 130/130/1840/1840; build/lint 0 erros novos.
> Detalhe em `HISTORY.md`.
> Antes: `editor-markdown-campos-texto-livre` concluída — história/anotações da ficha de jogador,
> anotações/efeito adicional de Ataque/descrição+restrição de Habilidade da ficha de criatura e
> descrição de Habilidade de jogador agora usam o mesmo editor Markdown do Caderno de Campanha
> (`EditorMarkdown`, Milkdown), promovido de `modules/pagina-caderno/` para
> `shared/ui/editor-markdown/` — ganhou `ControlValueAccessor` (uso com `formControlName` nos
> formulários de Ataque/Habilidade), `[compacto]` (campo de formulário, não página inteira) e
> `[rotulo]` (nome acessível, exigido pelo lint quando o `<label>` em volta virou `<div>`). Nenhuma
> migração de schema — os 6 campos continuam `string`/`string | null` no JSONB, texto plano
> existente aparece sem alteração. Achado ao vivo corrigido: o "peek" de leitura compacta (Efeito
> adicional, Descrição/Restrição) ganhava uma 2ª caixa escura dentro do card que já o envolvia —
> `:host(.editor-markdown--compacto.editor-markdown--somente-leitura)` zera fundo/`min-height`/
> padding interno só nesse combo. Divergência assumida: `restricao` de Habilidade de criatura era
> uma "tag clara" pequena/itálica, virou parágrafo maior sem itálico (aceito — o campo passou a
> suportar Markdown completo). Blockquote (`>`) não tem estilo visual próprio no primitivo — gap
> pré-existente do Caderno, não corrigido nesta task. `npm run test --workspace=frontend` completo:
> 130/130 arquivos, 1840/1840 testes (5 testes pré-existentes reescritos — dependiam de `<textarea>`
> ou de `raiz.textContent` síncrono que o Milkdown assíncrono não preenche a tempo); build/lint 0
> erros novos. Verificado ao vivo (Postgres local sem Docker + backend + frontend reais, cenário via
> REST) nos 2 viewports obrigatórios, leitura e edição dos 6 campos — pendente apenas o painel de
> Anotações do jogador isoladamente no mobile (mecanismo idêntico já confirmado no mobile pelo
> equivalente de criatura). Spec em `docs/specs/done/editor-markdown-campos-texto-livre.spec.md`.
> Detalhe em `HISTORY.md`.
> Antes: Ficha de criatura: `criatura-ataque-lista`/`criatura-habilidade-lista`/`criatura-resistencia-lista`
> tinham a confirmação de remoção num antipadrão inline anterior ao `ConfirmacaoService` (ui-15) —
> migradas, junto de "Tornar rolagens públicas" e (por pedido explícito do autor, numa segunda
> rodada) "Excluir ficha". Esse último exigiu ampliar o primitivo: `ConfirmacaoPedido` ganhou
> `aoConfirmar?: () => Promise<void>` — com ele, `ConfirmacaoService`/`Confirmacao` mantêm o diálogo
> aberto com o botão de confirmar em `carregando` até a promessa assíncrona terminar, em vez de
> fechar na hora (erro mantém o diálogo aberto pra nova tentativa). Além disso:
> descrição/efeito/restrição de Habilidades e Ataques ganharam `white-space: pre-wrap`; chip de tipo
> de Habilidade (Ativa/Gatilho/Passiva) e selo de custo de ação do Ataque (Completa/Padrão/Movimento)
> ganharam cor por `--cor-ficha` (a cor de identidade da própria ficha, promovida pro `<article
> class="criatura">` raiz) com brilho/sem brilho/grayscale 50% pelos 3 níveis; a caixa de Anotações
> da criatura ganhou o padding/fundo que faltava (só existia o modificador `--painel`, sem a regra
> base) e as duas fichas (criatura e jogador) ganharam botões explícitos "Salvar"/"Cancelar" no modo
> de edição de Anotações. Avaliado e recusado (rules-first): "ação livre" não existe como custo de
> ataque de criatura — a 4ª coluna da tabela de regras é "Turno", que `shared/regras` já trata
> corretamente como soma agregada da rodada, não custo de uma ação isolada; `CustoAcaoEnum`
> permanece com 3 valores. `npm run test --workspace=frontend` completo: 130/130 arquivos,
> 1837/1837 testes; lint dos arquivos tocados sem erros. **Verificação visual (`verify`) executada**
> nos dois viewports obrigatórios, com cenário isolado via REST — confirmado pessoalmente por
> captura de tela (cores, quebras de linha, tags, os 5 diálogos migrados, painel de Anotações).
> Único ponto não verificado ao vivo: o spinner de `carregando` do botão de excluir durante a
> chamada assíncrona (coberto só por teste automatizado). Detalhe em `HISTORY.md`.
> Antes: Lote de 6 problemas de `PROBLEMS.md` fechado a pedido direto do autor — P-068/P-021 (mesmo teste
> de duplicar ficha do jogador, seletor pegava o item errado do menu "⋯"), P-069 (guard `!= null`
> replicado em `EspectadorFichaCard`, e `eslint.config.mjs` ganhou `allowNullOrUndefined` pra esse
> idioma parar de reprovar lint), P-020 (busca do catálogo priorizando nome sobre descrição, que
> cruzava referência com outro item), P-022 (PROF/NIV do Montador sem cor apagada, mesma correção
> de especificidade já aplicada em "Tipo de dano") e P-019 (`window.innerWidth`/`innerHeight`
> vazando entre `caderno-flutuante`/`leitor-documentos` e o resto da suíte — `afterAll` restaurando
> o valor original nos dois arquivos). Achado no processo, fora do escopo e registrado como novo
> `P-071`: `ficha-visualizacao.component.spec.ts` tem um teste do Montador sensível a ordem de
> suíte, causa não investigada. `npm run test --workspace=frontend` completo: 1829/1829 (só o novo
> P-071, alheio a esta task); lint dos arquivos tocados sem erros. Verificação visual do ajuste de
> PROF/NIV (P-022) **pendente** — aplicação real não foi levantada nesta task. Detalhe em
> `HISTORY.md`.
> Antes: `criatura-card-esquadrao-mestre` concluída — o card de criatura da grade "Criaturas" (visão de
> mestre) saiu de markup hand-rolled dentro de `detalhe-mestre.page.html` (sem menu "⋯", sem barra
> de Vida, sem última rolagem) para `CriaturaEsquadraoCard`, componente próprio que segue a mesma
> receita visual do análogo `EspectadorFichaCard` (Esquadrão de jogadores da mesma tela — pedido
> do autor: "seguir o mesmo que tem do jogador"): avatar (mantido em 100×100, tamanho que a
> criatura já usava — só o jogador é 128×128), botão "Abrir ficha" sobre o avatar, menu "⋯" (abrir
> ficha completa/duplicar/remover da campanha/excluir, reusando o mesmo dropdown genérico do
> cartão de jogador — `menuFichaAberto` ganhou `tipo`/`donoNome` opcional pra servir os dois),
> `app-barra-recurso` de Vida (sem Energia — criatura não tem), linha de reação só com Defesa
> (criatura não tem Esquiva/Bloqueio/Contra-ataque de verdade) e a faixa "Última rolagem" no
> rodapé. A legenda que antes dizia só "Ameaça" (texto estático, sem dado nenhum) virou o registro
> real da criatura (`FichaCriaturaDadosDto.registro`, ex. "SCP-049", placeholder "SCP - ?????"); a
> linha abaixo do nome virou "Porte · Comportamento · Nível de Ameaça" (antes só "NA {{na}}").
> `FichaResumoDto` (shared) e `colunasResumo()` (backend) ganharam `registro`/`porte`/
> `comportamento` — não existiam no resumo, só no documento completo. "Abrir ficha completa" para
> criatura foi corrigido pra ir em `/campanhas/:id/criatura/:id` (rota própria da criatura), não
> `/fichas/:id` (acervo, só entende `FichaVisualizacao` de jogador — abriria quebrado). Achado ao
> vivo, corrigido antes do fecho: o guard `defesa !== undefined` (copiado do análogo) não cobre o
> `null` que a SQL devolve pra uma criatura sem Defesa salva — virou `!= null`; o mesmo padrão em
> `EspectadorFichaCard` (jogador) ficou registrado como problema aberto (`P-069`), fora do escopo
> desta task — corrigido depois (ver `HISTORY.md` 2026-09-18). Testes: `criatura-esquadrao-card`
> (novo, 9/9) + `detalhe-mestre` focado 38/39 (1 falha pré-existente e alheia — `P-068`, também
> corrigida depois); build/lint dos três workspaces 0 erros novos.
> Verificado ao vivo (Postgres + backend + frontend reais, seed via REST) em `1920×1080`/
> `360×800`: grid com uma criatura completa e uma crítica (Vida 0, sem registro) lado a lado,
> abertura do menu "⋯", duplicar (mensagem sem "de" para criatura), e "Abrir ficha completa"
> confirmada abrindo `CriaturaVisualizacao` de verdade, sem erro de console. Task solta, sem spec.
> Detalhe em `HISTORY.md`.
> Antes: `icones-olho-selo` concluída — os 3 itens de "olho" da coluna de ações ("Tornar rolagens
> públicas"/"Ocultar rolagens", "Acesso de visualização", "Exibir/Ocultar ficha") ficavam
> parecidos demais entre si; ganharam a mesma técnica de "base + selo" de `fragmento-construtor`/
> `fragmento-potencializador` — 3 ícones novos (`olho-rolagens`/`olho-fechado-rolagens` com selo
> de dado; `olho-membros` com selo de uma pessoa), aplicados nos 5 lugares que renderizavam esses
> itens (coluna de ações + menu mobile "⋯" de criatura/jogador, coluna de ações de
> `detalhe-jogador`). `olho`/`olho-fechado` sem selo seguem só pro toggle "Exibir/Ocultar ficha".
> Suíte focada `icone`/`visualizar-criatura`/`visualizar`/`detalhe-jogador` 102/102; build/lint 0
> erros. Verificado ao vivo com captura em `deviceScaleFactor: 4` de cada ícone isolado (selos
> distintos) e no tamanho real da coluna (`1920×1080`) e do menu mobile (`360×800`). Task solta,
> sem spec. Detalhe em `HISTORY.md`.
> Antes: `criatura-registro-scp-editavel` concluída — "REGISTRO — 0009" (calculado a partir do id da
> ficha, nunca editável) virou `dados().registro` de verdade: texto livre (`app-valor-editavel`,
> mesmo padrão de `designacao`), placeholder `"SCP - ?????"` quando vazio, sem rótulo fixo (autor
> escolheu via `AskUserQuestion`, comparando com o Contrato do jogador — que mantém "CONTRATO — "
> fixo e só o número editável, formato descartado aqui). Editável por quem já pode editar a
> criatura (`ajustavel()`) — sem gate extra de "só mestre" como o Contrato, porque toda criatura já
> pertence ao mestre. Campo novo em `FichaCriaturaDadosDto` (JSONB, sem migration). Correção do
> autor no mesmo dia ("alinha ao centro" + cor cinza igual ao Contrato): `[alinhamento]="'centro'"`
> e `[variante]="'herdado'"` no `app-valor-editavel` — os dois escapes que o primitivo já previa
> pra esse caso, sem os quais `align-self` (nasce `flex-start`) e a cor `secundario` (`var(--text)`)
> venciam o CSS do consumidor. Suíte focada `criatura-visualizacao` 43/43 + `ficha-flutuante`/
> `visualizar-criatura` 30/30; build/lint 0 erros. Verificado ao vivo (Postgres + backend +
> frontend reais, cenário via REST) em `1920×1080`/`360×800`, leitura, edição, persistência após
> reload, centralização e cor medidas via `getBoundingClientRect`/`getComputedStyle`. Task solta,
> sem spec. Detalhe em `HISTORY.md`.
> Antes: `criatura-classificacao-ordem-mobile` concluída — só no mobile (`bp.mobile`, `&__ident-corpo` já
> em 1 coluna), a fileira de Classificação (leitura ou edição — mesma posição entre si, ver entrada
> abaixo) voltou pra logo abaixo da foto, antes da coluna Combate, em vez do fim do card inteiro.
> `order` do CSS Grid dentro de `bp.mobile` (`&__ident-coluna--combate: order 2`;
> `&__chips`/`&__classificacao-grade: order 1`; Perfil no padrão 0) — sem tocar o HTML nem a ordem
> de DOM que o desktop usa pra grade de 2 colunas. Acima do breakpoint, sem mudança (Classificação
> continua no fim do card, como a entrada abaixo deixou). Sem mudança de comportamento; build/lint
> 0 erros; suíte focada 56/56. Verificado ao vivo nos 4 viewports, leitura e edição em cada um.
> Task solta, sem spec. Detalhe em `HISTORY.md`.
> Antes: `criatura-classificacao-leitura-e-edicao-unificadas` concluída — o autor esclareceu de vez o
> pedido de duas entradas anteriores: leitura (chips) e edição (grade de 4 selects) da
> Classificação devem ficar na MESMA posição, e é a leitura que se muda pro lugar da edição (não o
> contrário). Os 4 chips saíram da coluna Perfil (`&__ident-coluna--perfil`, abaixo da foto) e
> foram pro 3º/4º item direto de `&__ident-corpo` — largura cheia, abaixo das duas colunas, onde a
> grade de edição já morava. `&__chips-coluna`/`&__chips-linha` (2 linhas empilhadas, só cabiam 2
> chips por linha nos 230px da coluna) viraram uma única classe `&__chips` (fileira só, os 4 chips
> de uma vez, já que não precisam mais caber em 230px); o lápis continua antes do chip de Origem.
> Clicar o lápis não move mais nada — leitura e edição renderizam na mesma posição vertical exata,
> só trocando o conteúdo da fileira.
> Antes: `criatura-classificacao-grade-largura-cheia` — corrigiu só a largura da grade de edição
> (voltou a `grid-column: 1/-1`, revertendo uma tentativa anterior de espremê-la em 2×2 na coluna
> Perfil), mas não resolveu leitura/edição ficarem em lugares diferentes — resolvido pela entrada
> acima.
> Antes: `criatura-polimento-visual-lote` concluída — 6 ajustes visuais pontuais em
> `CriaturaVisualizacao`/`visualizar-criatura.page`, pedidos numa mensagem só com 2 screenshots:
> (1) chip de classificação `FICHA-CRT-NNNN` saiu da `.ficha-pagina__acoes` do cabeçalho da
> página; (2) `shared/ui/abas/aba.component.scss` (primitivo compartilhado com `FichaVisualizacao`)
> parou de encolher abas mobile inativas pro tamanho do conteúdo — agora todas dividem a largura
> igualmente (`flex: 1 1 0`), com `min-width`/`min-height` como piso de alvo de toque; (3) o lápis
> de edição da Classificação migrou pra antes do chip de Origem; (4) Tenacidade entrou na linha de
> VD/Defesa (`&__stats--compacta`, `0.5fr 0.5fr 1fr`), as 3 caixas com texto menor; (5)
> "SCP-00000" virou "REGISTRO — 0000", no formato de `FichaVisualizacao.contratoTexto`
> ("CONTRATO — 0000"); (6) Resistências viraram chips finos em linha (`flex-wrap`, era grade
> quadriculada) e Fraquezas ganharam padding/fonte menores. Sem teste novo (só layout/formato de
> texto); suíte focada 70/70 + `ficha-visualizacao` 163/163 (primitivo compartilhado); build/lint 0
> erros. Verificado ao vivo nos 4 viewports padrão em `CriaturaVisualizacao`, mais a barra inferior
> de `FichaVisualizacao` em `360×800` (sem regressão). Task solta, sem spec. Detalhe em
> `HISTORY.md`.
> Antes: `criatura-fusao-geral-descricao` concluída — as abas Geral e Descrição de `CriaturaVisualizacao`
> viraram uma só (`AbaCriatura` perdeu `'descricao'`; 4 abas → 3). Pedido exploratório do autor,
> respondido com recomendação + trade-off (mais altura empilhada) antes de implementar; autor
> confirmou e pediu resolução pro trade-off. Cadência/Bônus de Iniciativa/Deslocamento e Descrição
> (Gancho/Motivação) continuam como antes; Regeneração/Natureza/Tema de Horror — 3 cards que
> empilhariam cheios — entraram numa grade (`&__info-grade`, renomeada de `&__info-duas`) que cabe
> 1 a 3 colunas por `auto-fit`, dependendo da largura real da coluna Status: 3 numa fileira só em
> `1920×1080` (zero scroll), 2 no notebook, 1 no mobile (mesmo breakpoint que já existia pro grid
> antigo). Suíte focada 56/56; build/lint 0 erros. Verificado ao vivo nos 4 viewports padrão, com
> Regeneração preenchida pra exercitar o card "com dado". Task solta, sem spec. Detalhe em
> `HISTORY.md`.
> Antes: `criatura-selos-identidade-mobile` concluída — os selos "Ficha visível"/"Rolagem oculta" do
> cabeçalho de Identidade (`CriaturaVisualizacao`) ficavam cortados em `360×800` (2 selos, um a
> mais que o análogo de jogador, não cabiam na mesma fileira do índice/título/régua). Os 2 selos
> entraram num wrapper (`&__cartao-metas`) que, só em `bp.mobile`, ganha `flex-basis: 100%` e cai
> pra uma 2ª linha alinhada sob o título; acima do breakpoint, nada muda. Achado ao vivo pelo
> autor a partir de screenshots. Verificado ao vivo em `360×800`/`1920×1080`; suíte focada 55/55
> (sem teste novo — só layout responsivo). Task solta, sem spec. Detalhe em `HISTORY.md`.
> Antes: `criatura-anotacoes-painel-flutuante` concluída — Anotações da ficha de criatura saiu da aba
> Geral pra um `app-painel-flutuante` (arrastável/redimensionável, folha cheia no mobile), mesmo
> mecanismo (não extraído — bespoke por consumidor, como já era) de `FichaVisualizacao`
> ("igual temos no usuário", pedido do autor); Caderno da campanha entrou na coluna de ações de
> `CriaturaVisualizar` (só com `campanhaId`), carregamento preguiçoso igual `FichaVisualizar.
> alternarCaderno`. Achado ao vivo não corrigido (herança consciente do análogo, não regressão):
> o painel de Anotações nasce sobrepondo a própria coluna de ações (posição inicial padrão do
> primitivo) — mesmo comportamento já existente na ficha de jogador; arrastar resolve. Testes:
> `criatura-visualizacao`/`visualizar-criatura` focado 60/60; suíte completa `frontend` 1752/1754
> (2 falhas pré-existentes sem relação). Verificado ao vivo (Postgres local sem Docker + backend +
> frontend reais) em `1920×1080`/`360×800`: abrir/editar/salvar Anotações, arrastar o painel,
> Caderno mostrando o nome da campanha e as abas corretas pro mestre, folha cheia no mobile.
> Task solta, sem spec. Detalhe em `HISTORY.md`.
> Antes: `criatura-identidade-duas-colunas` concluída — o card de Identidade de `CriaturaVisualizacao`
> virou 2 colunas internas (pedido em conversa pelo autor, com desenho de referência à mão): grade
> `230px minmax(0,1fr)` idêntica à de `.ficha-identidade__corpo` (`FichaVisualizacao`, ui-34).
> Coluna Perfil — nome, registro no formato `SCP-00000` (novo `registroExibido`, 5 dígitos,
> substitui "Registro — N"), foto 175×175 com 20px de padding ao redor (era full-bleed 100×100),
> 2 linhas de chips (Origem/Porte, Comportamento/Ameaça — antes numa fileira só). Coluna Combate —
> VD/Defesa (Tenacidade saiu da grade de 3, virou linha própria abaixo de Vida), Vida, Tenacidade,
> Resistências, Fraquezas. Os 4 selects de edição da Classificação (antes 2×2 espremidos na coluna
> estreita) subiram pra uma 3ª linha de largura cheia do grid (`grid-column: 1 / -1`, mesma técnica
> de `.ficha-identidade__meta-bloco`), numa fileira só de 4 agora que têm o card inteiro. Em
> paralelo, `CriaturaResistenciaLista` ganhou cor por `TipoDanoEnum` nos boxes de Resistência e nas
> linhas de Fraqueza (mesmo padrão `SUFIXO_TIPO_DANO`/`classe*` de `resultado-rolagem`/
> `ficha-campanha-card-resistencias-coloridas`, tokens `--dano-*` já existentes) — novidade: item
> com subtipo (ex.: Físico Cortante) fica um `color-mix` mais escuro do mesmo matiz em vez de trocar
> de cor, guardado contra `--editando` via `:not()` (as duas classes empatam em especificidade, não
> dá pra confiar na ordem do arquivo). Divergência consciente do mockup de fidelidade
> `docs/design/examples/ficha-de-criatura.html` (mostra Identidade numa coluna só) — nota em
> `docs/design/examples/README.md`. Build+lint 0 erros; suíte focada `criatura-visualizacao`/
> `criatura-resistencia-lista`/`visualizar-criatura` 58/58. Verificado ao vivo (Postgres 16 local
> sem Docker — daemon indisponível no ambiente — + backend + frontend reais, seed dev) nos 4
> viewports padrão, inclusive o modo de edição da Classificação e um item de Resistência/Fraqueza
> com subtipo. Task solta, sem spec. Detalhe em `HISTORY.md`.
> Antes: `criatura-visualizacao-shell-ui34` concluída — cabeçalho e coluna de ações de
> `visualizar-criatura.page`/`CriaturaVisualizacao` alinhados ao padrão que `ui-34` deu à ficha de
> jogador: `app-coluna-acoes` (categorias "Ficha" — Histórico, Calculadora, Rolagem oculta — e
> "Gestão", atrás de `podeGerenciar()`) no lugar do kebab solto; cabeçalho com índice "//", nome,
> chip de campanha, régua e classificação (`FICHA-CRT-NNNN`, subiu do componente pra página).
> Identidade e Atributos, antes colunas irmãs, viraram uma coluna só (Atributos empilhado abaixo,
> largura somada das duas antigas) — a grade de Atributos ganhou `@container(min-width:440px)`
> pra caber os 5 atributos de cada grupo numa linha (mesma régua de `ficha-cartao--atributos` na
> ficha de jogador). Cabeçalho de Identidade ganhou dois selos só-leitura (Ficha oculta/visível,
> Rolagem oculta/pública, mesmo padrão do selo de visibilidade do jogador); os cards de
> Atributos/Regeneração/Anotações/Descrição/Natureza/Tema de Horror ganharam o índice "//".
> Correção do autor no meio da task: Histórico/Calculadora, que a 1ª versão deixou com gatilho
> flutuante próprio (fora da coluna), migraram pra dentro da coluna de ações — sempre visíveis
> (qualquer papel), diferente de Rolagem oculta/Gestão (só pra quem gerencia). Mockup mantido à
> mão `ficha-de-criatura.html` não foi atualizado — divergência registrada em
> `docs/design/examples/README.md`; conteúdo interno dos cards continua fiel a ele. Fora de
> escopo: card de criatura na visão de mestre da campanha (`EspectadorFichaCard`/grid de
> Criaturas), pra uma task futura. Testes: `criatura-visualizacao`/`visualizar-criatura` focado
> 50/50; suíte completa `frontend` 1745/1747 (2 falhas pré-existentes sem relação). Verificado ao
> vivo (Postgres + backend + frontend reais, REST cru) em `1920×1080`/`360×800`: mestre com
> criatura em campanha e solta, visualizador com acesso concedido (rail/kebab restritos a
> Histórico/Calculadora), fluxo completo do toggle de rolagem oculta com confirmação, fusão de
> colunas com a grade de 5 atributos renderizando de verdade. Spec em
> `docs/specs/done/criatura-visualizacao-shell-ui34.spec.md`. Detalhe em `HISTORY.md`.
> Antes: pós-`ui-34`, ficha completa no mobile: `.ficha-pagina`/`.ficha-pagina__conteudo` tinham o mesmo
> `padding` duplicado (achado da `ui-34`) — corrigido e depois reduzido ainda mais, cancelando
> também o padding mobile de `.conteudo` via margem negativa em `:host` (total de respiro nas
> laterais caiu de 36px pra 12px); Nome + "CONTRATO — 0000" viraram `flex-direction: column` e
> centralizados (`::ng-deep .valor-editavel__botao { align-self/justify-self: center }` só no
> mobile, pro caso dono/mestre). Tudo escopado a `@include bp.mobile`; tela dividida/notebook/
> desktop intactos. Detalhe em `HISTORY.md`.
> Antes: a classificação (`FICHA-JGD-NNNN`) saiu do card `FichaVisualizacao` (linha própria
> `.ficha-visao__topo`, removida) e subiu para o cabeçalho de `visualizar.page`, na mesma linha do
> nome: `Voltar // Nome [Campanha] --- FICHA-JGD-0090`.
> Antes: rodadas de feedback do autor concluídas — edição de Atributos virou grade de caixas
> (mesmo shell da leitura), com nova variante `discreto` e tamanhos `micro`/`grande` em
> `shared/ui/stepper`; DT/Proficiência/Maestria só ficam lado a lado acima de um novo
> `$bp-desktop` (1600px), a grade de 5 atributos (leitura) usa `repeat(auto-fit, minmax(120px,
> 1fr))`, e o d20 de rolagem voltou a ficar sempre no canto superior direito (revertendo m3-60 só
> pro mobile). Em seguida: `app-coluna-acoes` ficava inalcançável no mobile (colidia com a
> `.ficha-nav` própria da ficha) — restaurado um menu "⋯" mobile-only que duplica a coluna inteira,
> mesmo padrão de `CampanhaDetalheJogador`; o cabeçalho ganhou a tipografia mono 20px/700 e o chip
> `//` em caixa, iguais a `detalhe-mestre`; novo ícone `caderno` (antes reaproveitava `anotacoes`,
> indistinguível ao lado de "Anotações"); e o painel de Anotações deixou de forçar `[mobile]`
> fixo — agora arrasta/redimensiona como Calculadora/Caderno fora do mobile real. Verificado ao
> vivo nos 4 viewports padrão. Detalhe em `HISTORY.md`.
> Antes: `ui-34-ficha-completa-redesenho` concluída — a ficha completa agora usa a mesma casca do
> detalhe de campanha: `app-coluna-acoes`, cabeçalho com contexto da campanha, duas colunas 40/60
> no desktop e colapso no tablet. Histórico, Anotações, Calculadora e Caderno são acionados pela
> coluna; Nível, Prestígio, Dinheiro, Salário e Patente ficaram reunidos em Informações. Anotações
> passaram ao painel flutuante. A coluna esquerda usa `//` numa caixa compacta nos cabeçalhos e põe o perfil ao lado
> do resumo tático, com cinco atributos por grupo no desktop. O resumo de Atributos usa faixas de
> 2px verticais; DT mostra só a fórmula, sem título duplicado. Verificado na aplicação real em
> 1920×1080, 1366×768, 960×1080 e 360×800; detalhe em `HISTORY.md`.
> Antes: `ficha-campanha-card-resistencias-coloridas` concluída — no card de Identidade do
> `FichaCampanhaCard` (visão de campanha do jogador), "Reações" e "Resistências" (antes duas
> legendas "só leitura" separadas por um divisor) viraram uma legenda única "Reações e
> Resistências" sem divisor entre os dois blocos; cada caixa de Resistência ganhou cor por
> `TipoDanoEnum` (mesma paleta `--dano-*` do chip de resumo de rolagem). Pedido em conversa pelo
> autor, revisando o adiamento de `ui-34-ficha-completa-redesenho` que tinha deixado esse ajuste
> "pra decidir depois" só pro card de campanha — a ficha completa continua fora, sem mudança.
> Verificado ao vivo nos 4 viewports padrão. Detalhe em `HISTORY.md` e `CONTEXT.md` §1.
> Antes: `ficha-separar-completa-e-campanha-card` concluída — `FichaVisualizacao` (tinha
> `@Input() modo: 'padrao'|'compacto'`) virou dois componentes sem arquivo em comum:
> `FichaVisualizacao` (ficha completa, era `modo="padrao"`) e `FichaCampanhaCard` (novo,
> `app-ficha-campanha-card`, era `modo="compacto"`). Refactor estrutural puro — zero mudança de
> comportamento/regra, só descompartilhamento; os 5 consumidores reais trocaram a tag/import,
> `visualizar.page` sem mudança de atributo. Extração de sub-componentes (Identidade/Reações/
> Resistências, item 2 da spec) avaliada e **adiada** por decisão consciente — ver `HISTORY.md` e
> `IDEAS.md`. Pré-requisito de `ui-34-ficha-completa-redesenho`, já consumido pela tarefa concluída
> acima.
> Antes: `ui-33` concluída — painel
> lateral do jogador vira 3 abas (Rolagens/Esquadrão/Inv. Esquadrão): Rolar+Histórico fundidos,
> aba Sessão removida, card "Equipe" virou a aba "Esquadrão" com avatar 60px (era 28px, passou por
> 80px) e teto de altura casando com a ficha só no desktop. Onze rodadas de revisão do autor sobre
> o resultado, 20 achados reais no total — a maioria squeeze de largura/altura sem `overflow`/
> `min-width`/teto defensivo (telas e o primitivo `shared/ui/cartao`), mais 4 pedidos de design
> (título do jogador igualado ao do mestre; Habilidades em 1 coluna sem teto no viewport Notebook,
> novo `@include bp.altura-notebook`; seta "Voltar" do jogador ao lado do "//", como no mestre;
> painel de Rolagens do mobile só visível com "Rolagens" selecionado na `.ficha-nav`, antes sempre
> montado) e 1 investigação sem bug (preset "Iniciativa" da aba Rolagens é decisão de produto já
> implementada, `m3-47` — autor escolheu **esconder só na campanha** via `AskUserQuestion`,
> mantendo o botão próprio de rolar no glance de Combate). Todos corrigidos na mesma sessão.
> Verificado ao vivo nos 4 viewports padrão, tela de campanha (`modo="compacto"`), ficha completa
> (`modo="padrao"`) e varreduras pontuais de largura/altura; spec movida para `docs/specs/done/`.
> Detalhe em `HISTORY.md` e `CONTEXT.md` §1.
> Antes: lote de ajustes do autor (2026-09-11) — os 5 itens fechados. Deslocamento Indeterminado/
> Infinito na ficha de criatura implementado; "Fraqueza não aumenta o Limite de Resistências"
> investigado e fechado **sem defeito**, a regra já funcionava; "Espaço Reservado" (mod de mochila)
> ganhou efeito mecânico de verdade — autor escolheu "selecionar item no inventário" (via
> `AskUserQuestion`) entre as 3 opções de desenho propostas; duas ideias só registradas em
> `IDEAS.md`, sem código.
> Antes: `P-066` fechado em duas rodadas.
> 1ª: a barra inferior de `app-coluna-acoes` estourava 360px no mobile (7 itens com rótulo abaixo
> do ícone somavam mais largura que o viewport, sem rolagem); o autor escolheu, entre 3 caminhos
> propostos (rolagem com fade / menu "mais" / ícone só), **itens compactos (só ícone) no mobile** —
> `flex: 1 1 0` por item e rótulo visualmente oculto (presente no DOM pro leitor de tela; o
> `appTooltip` cobre a leitura), mesma técnica do retraído no desktop. 2ª: com isso no ar, o autor
> viu a barra "zoada" no celular — os 7 ícones espremidos à esquerda. Causa raiz: a barra nascia
> com **200px** porque `:host(.coluna-acoes--expandida)` (declarado fora do bloco mobile, (0,2,0))
> vence o `:host { width: auto }` de dentro do `@include bp.mobile` ((0,1,0)) — **media query não
> soma especificidade** — e a classe vem persistida do desktop por `localStorage`. Defeito
> pré-existente que a 1ª rodada só desmascarou (antes os itens transbordavam os 200px e fingiam
> largura cheia). Corrigido com o reset explícito do estado expandido dentro do bloco mobile, mais
> `gap: 2px` (era `var(--space-8)`, herdado da pilha vertical, comendo 64px dos 348px úteis — 2px é
> o valor da `.ficha-nav`, a barra inferior canônica) e o sumiço do divisor de categoria que abria
> a lista (tique mudo encostado na borda, separando nada). Medido a 360×800 nos dois estados:
> barra de 360px, itens de **44.84 × 44px** — cumpre o alvo de toque nas duas dimensões, superando
> o trade-off de ~37px anotado na 1ª rodada. Desktop conferido sem regressão (56px retraída,
> 200px expandida, 960×1080 expandida).
> Antes: Calculadora/Caderno do mestre da campanha realmente não abriam — causa raiz achada depois
> que o autor confirmou que o problema sobrevivia a um hard refresh (descartando a hipótese de
> bundle desatualizado da rodada anterior). `PainelFlutuante` persiste `minimizado` entre sessões
> por `[id]` (contrato intencional pros consumidores com gatilho próprio, que viram "Reabrir X"),
> mas `[mostrarGatilho]="false"` (Calculadora/Caderno da coluna de ações) não tem gatilho nenhum —
> a 1ª abertura de uma sessão nova herdava `minimizado: true` salvo silenciosamente e não mostrava
> nada, para sempre, até limpar o `localStorage` na mão. Corrigido com
> `[ignorarMinimizadoPersistido]` novo em `PainelFlutuante` (zera minimizado herdado só na 1ª
> abertura, só quando o consumidor pede); descoberto no caminho que o item "Calculadora" da coluna
> de ações manipulava `calculadoraAberta` direto em vez de chamar `CalculadoraFlutuante.alternar()`
> (que já sabia restaurar-em-vez-de-fechar quando minimizado **na mesma sessão** —
> `CadernoFlutuante.alternar()` nem tinha essa checagem). Ciclo completo
> (abrir/minimizar/restaurar/fechar) testado ao vivo.
> Antes: 4ª rodada — achada a causa raiz da série inteira de queixas "os botões não parecem os
> nossos": `coluna-acoes-item.component.scss` estilizava `.coluna-acoes__item` como classe pura em
> vez de `:host(.coluna-acoes__item)`; sob encapsulamento emulado do Angular essa regra nunca batia
> no host — nenhum item da coluna jamais teve `display:flex`/padding/cor/hover aplicados, só o CSS
> nativo do navegador. Segundo bug real: tooltip de ação invisível sempre que o balão caía dentro do
> retângulo de um `<dialog>` aberto (`<dialog>` pinta na top layer do navegador, acima de qualquer
> `z-index`) — `Tooltip.mostrar()` passou a portar o balão pro próprio `<dialog>` aberto. Dialog
> "Membros": chip de texto do papel removido (vira tooltip do avatar); cores simplificadas.
> Antes: 3ª rodada — separadores da coluna ganharam título/subtítulo ("Gestão"/"Ferramentas") e mais
> espaçamento; dialog "Membros" trocou o quadrado cinza decorativo por ícone de papel com contorno
> quadrado; popup de Calculadora/Caderno preso atrás da coluna corrigido com `[pisoX]` em
> `PainelFlutuante`; tooltip "Fechar" grudado em todo `app-modal` corrigido focando o próprio
> `<dialog>` ao abrir. Achado nesta rodada, corrigido depois (ver acima): barra inferior de
> `app-coluna-acoes` estourava 360px no mobile (`P-066`).
> Antes: 2ª rodada — `app-coluna-acoes` ganhou separadores (sem título) categorizando os 7 itens em
> 3 grupos; `app-segmentado` ganhou `[fluido]` (opt-in, só usado no painel Rolagens/Inventário);
> dialog "Membros" virou `960px`/grade de 2 colunas por categoria (mestre|vazio, Jogadores,
> Espectadores); "Editar campanha" virou dialog (era formulário inline); Calculadora/Caderno
> alternam abre/fecha no mesmo item da coluna de ações.
> Antes: `campanha-detalhe-mestre-coluna-acoes` concluída — `CampanhaDetalhe` monolítico dividido em
> `CampanhaDetalheShell`/`CampanhaDetalheJogador`/`CampanhaDetalheMestre`; o mestre ganhou
> `app-coluna-acoes` (primitivo novo), dialogs Membros/Convites, grid de 3 colunas reusando
> `EspectadorFichaCard` (modo interativo novo) e o painel fixo Rolagens/Inventário.
> Antes: `I-024`/`I-025`/`I-026` fecharam (2026-09-07). `I-024` (perigo = primário) já estava
> resolvida por `ui-12`, sem diff — só o registro em `IDEAS.md`. `I-025`/`I-026` (fundidas) deram
> ao `app-step-input` um modo sem digitação — `[digitavel]="false"` troca o `<input>` central por
> texto só-leitura e os botões passam a segurar-para-repetir (`appHoldRepeat`); `[comSinal]`
> antepõe `+`/marca `--ativo`. Substitui o stepper de "segurar" duplicado em 7 lugares
> (`ficha-visualizacao` ×3, `criatura-visualizacao` ×1, `ficha-habilidades` ×2, `ficha-sanidade`
> ×1), convergindo pra `tamanho="mini"`. Antes disso, na mesma sessão: `app-valor-editavel` ganhou
> foco real (era no-op num app zoneless) e a fórmula de Iniciativa virou editável (commit
> `34c87a7`, sessão concorrente).
> Antes: `P-057`/`P-058` fecharam. Nasceu o primitivo `app-valor-editavel` (`shared/ui/
> valor-editavel/`) — máquina de estado
> exibição↔edição + identidade do estado de exibição (via `app-botao[estilo="texto"]` interno),
> adotado nas ~30 ocorrências de "valor clicável" de `barra-recurso`, `ficha-visualizacao`,
> `criatura-visualizacao` e `ficha-inventario`. `ficha-flutuante` (módulo Encontro) migrou para
> hospedar seu conteúdo dentro de `app-painel-flutuante` (ui-17), como os outros três consumidores.
> Antes disso: a dívida de adoção da UI-27 fechou por completo — `P-055` (estados vazios densos sem
> variante compacta) e `P-056` (três controles segmentados com identidade local) fecharam na mesma
> sessão de `P-053`/`P-054`. `app-estado-vazio` ganhou `[tamanho]="compacto"` (mesma moldura
> tracejada, padding menor); nasceu o primitivo `app-segmentado`/`app-segmentado-item`
> (`role="group"`/`aria-pressed`, diferente de `app-abas`), com a identidade pill/`--accent-dim` já
> usada por Caderno e Leitor de Documentos — Inventário da ficha migrou pra ela. Antes disso, na
> mesma sessão: `P-053` (três modais de campanha duplicavam a casca de `app-modal`) e `P-054` (5
> telas de Simulação mantinham `.agente-stat`/`.calc-stat` paralelos a `app-stat`, que ganhou
> `[tamanho]="hero"`, `[statInfo]` e `[pulso]`; um 5º stat ficou local, registrado como `P-064` —
> fechado em 2026-09-06 com a variante `destaque` do `app-stat`, junto do `P-063` (drift de
> `description` em `contratos-gerados.ts`)).
> Antes ainda: `m8-07` deu ao Painel do espectador um painel de jogadores (grade de cartões);
> `P-062` (diff espúrio de CRLF no gerador OpenAPI) e `P-052` (cabeçalho de `app-cartao` duplicado
> na Iniciativa, que ganhou `[semCaixa]`) também fecharam. Detalhe completo, achados e viewports
> verificados de cada um em `HISTORY.md`. Ainda pendente: desligar o Render e reescrever
> `docs/DEPLOY.md` (cutover pro Cloud Run) — ver seção 1.
> O relato de cada decisão anterior (o *porquê* e o *como*, task a task) está em `HISTORY.md`.
>
> Este arquivo diz **o que é verdade agora**. Ele é **reescrito**, nunca acrescido — teto de
> ~400 linhas. O relato de *como se chegou aqui* está em [`HISTORY.md`](HISTORY.md).
>
> Vizinhos: [`PROBLEMS.md`](PROBLEMS.md) (o que está quebrado) ·
> [`MEMORY.md`](MEMORY.md) (onde fica o quê) · [`IDEAS.md`](IDEAS.md) (o que ainda não é sistema) ·
> [`HISTORY.md`](HISTORY.md) (o que aconteceu e por quê).

---

## 1. Próxima Task

**Segunda rodada da revisão do NPC (pedido do autor, 2026-10-05) — `m4-16`, `m4-17` e
[`m4-18`](../specs/done/m4-18-ficha-npc-atributos-como-jogador.spec.md) concluídas (`done/`);
[`m4-19`](../specs/done/m4-19-npc-testes-de-atributo-regra-e-rolagem.spec.md) concluída
após fechar decisões e executar os gates:**
Contrato: maior D20 + Nível + dados de Categoria nos atributos escolhidos como Competência,
além dos ajustes manuais; Competência não altera DT e seus dados não recebem crítico.
Civil Nível0 soma zero, sem zerar fichas ou criar exceção para outros Níveis.
Dadinho por atributo; leitor vê bônus sem editar/rolar/histórico; Anotações privadas.
Servidor força rolagem privada; indicador fixo “Rolagens ocultas”. Crítico +2 uma vez
pelo D20 mantido, sem dobrar Competência/Nível/ajustes, por contexto explícito no shared.
Legado abre/salva recursos sem configuração automática; conflitos mantêm escolhas.
[Gates completos, REST/socket e limpeza](../specs/done/m4-19-npc-testes-de-atributo-regra-e-rolagem/m4-19-verificacao.md).
[M4-20](../specs/done/m4-20-npc-ataques-e-equipamentos.spec.md) concluída: seis etapas de
criação, aba Equipamento, Patente Equivalente escolhida dentro da Categoria, limites do
catálogo/patente e veto Civil. Defesas efetivas/resistências consomem motores compartilhados,
sem alterar bases manuais ou aplicar orçamento/peso máximo. Ataques encaminham M4-19 e
dano interpretável usa bandeja privada; leitor apenas consulta. Cinco Categorias e quatro
viewports, REST/socket/legado e limpeza: [gates](../specs/done/m4-20-npc-ataques-e-equipamentos/m4-20-verificacao.md).
[M4-21](../specs/done/m4-21-ficha-npc-revisao-visual-usabilidade.spec.md) concluída (pedido do
autor): Patente e Categoria editadas só na Identidade (troca que invalida a ficha abre Atributos
com a nova no rascunho), cor pelo retrato, Competência marcada no ladrilho, Equipamento no layout
do inventário do Jogador e "＋ Da biblioteca"/"＋ Personalizada" nas habilidades
([gates](../specs/done/m4-21-ficha-npc-revisao-visual-usabilidade/m4-21-verificacao.md)). Assistente de criação ainda no arranjo antigo (`I-057`).
Sem próxima implementação de NPC automaticamente autorizada. Fontes preservadas.
P-097-01 corrigiu crítico de teste com um pool;
P-099 teve a proposta
global descartada pelo autor; arquivo preservado como memória, sem execução ou dependência
executável. [P-100](../specs/done/p-100-npc-criacao-atributo-zero.spec.md)
concluída: criação aceita zero, devolve o ponto e preserva teto/orçamento, exceções Civil
e zeros escolhidos na troca de Categoria. Foco do StepInput corrigido com autorização;
[gates e app real nos quatro viewports](../specs/done/p-100-npc-criacao-atributo-zero/p-100-verificacao.md) aprovados.
Adequações de Criaturas
[P-101](../specs/done/p-101-criaturas-guia-v4.2.0.spec.md) e tasks01/02/03 concluídas:
realocação de até três retirados no total, negativos e DT contextual centralizados;
criação validada sem reaplicar orçamento na edição. Vida/Defesa/ataques livres preservados.
Cadência já drena turnos excedentes ao fim; referências do exemplo alinhadas.
[Gates e matriz](../specs/done/p-101-criaturas-guia-v4.2.0/p-101-verificacao.md) aprovados nos quatro viewports.
Propostas editoriais Fraco+6→+5 e narrativa de Social três→dois aguardam o autor;
fontes intactas, sem pendência técnica na P-101.
Ponteiros P-098 e [P-102](../specs/done/p-102-referencias-documentos-vigentes/p-102-verificacao.md) concluídos; investigação de
equipamento/ataques NPC em M4-20 própria; Competências/testes entregues na m4-19.
[revisão consolidada](../specs/done/revisao-documentos-sistema-v4.1.3-guia-v4.2.0.spec.md)
fechada por autorização do autor em 2026-10-07, incluindo M4-20 concluída;
questões editoriais preservadas para decisão autoral, sem pendência técnica do guarda-chuva.
[P-095](../specs/done/p-095-fixture-rolagens-feed-deterministica.spec.md) concluída:
fixture determinística, datas distintas na reconexão e expectativa `[2, 1]` preservada.
[P-096](../specs/done/p-096-fixture-resumo-rolagem-deterministica.spec.md) concluída:
data fixa, resumo único no mock/expectativa e permissão de espectador preservada.
[P-098](../specs/done/p-098-ponteiros-auditoria-ficha-oculta.spec.md) concluída:
MEMORY/CONTEXT apontam a spec histórica em `done/`, sem declarar a cobertura integral
da auditoria encerrada. P-099 descartada; demais adequações permanecem em suas specs.
Revisão P-097 em `done/`; correção anterior mantida pelo autor.
Decisões de abertura **já tomadas pelo autor** estão dentro de cada spec; o que sobra para
perguntar é só o que cada uma marca como tal.
**Revisão do NPC, primeira rodada (pedido do autor, 2026-10-04) — concluída: `m4-12`, `m4-13`, `m4-14` e `m4-15` em `done/`.**
Pendências do autor no fim do bloco da `m4-14` em `HISTORY.md` (`I-043`/`I-044`/`I-045`/`I-046`). **Ficha de NPC (`m4-14`):** `visualizar-npc.page.*` usa `ficha-pagina__*`
(campanha em chip, `textoPersistencia`); `npc-visualizacao` tem selos redondos no retrato; `NpcHabilidadesLista`/`NpcSanidadeLista` têm cabeçalho com lápis e "+",
itens em linhas e ícones por item só em `modoEdicao()`. **Edição (`m4-16`):** `NpcEdicaoFormulario` tem `campoAvulso`
(valores de Identidade/Recursos/Cooperação em `app-valor-editavel`, `confirmarAvulso` → `salvarCampo`, PUT só daquele campo) e
`grupo` (blocos Atributos/Conduta/Habilidades/Sequelas/Traumas/Anotações com `app-npc-bloco-acoes` no próprio bloco); `ocupado`/
`bloqueadoPorOutro`/`tooltipBloqueio` garantem um por vez, e erro aparece no bloco. O merge do formulário usa a ficha
confirmada como 3º lado (`edicao.ficha()`), nunca o rascunho. **Identidade (`m4-17`):** cartão em
`npc-identidade.component.*` (perfil 215px com foto 175, Categoria/Nível/Defesa/Bloquear/Esquivar em `app-stat` `fino` com o
`app-valor-editavel` no slot `[appStatValor]`, Vida/Energia `compacto` com chip Pool/Reserva no `[barraRecursoAcao]`,
Cooperação em `app-barra-escala` sob a foto — editada na própria barra, que confirma uma vez ao soltar/Enter).
**Atributos (`m4-18`):** cartão em `npc-atributos.component.*`, com o mesmo
`app-atributo-ficha` do Jogador; siglas/tooltip Nome — DT, valor base (inclui zero), grade
fluida com piso 120px/gap 6px e stepper `grande`/`discreto` sem digitação. As cinco linhas
opcionais estão desligadas no NPC; aviso de recursos só em edição. Formulário, limites e PUT
existentes preservados. Criatura ainda tem receita própria (`I-048`).
**Guia de NPC (`m4-13`):**
`criar-npc.page.*` usa `main.ficha-pagina.guia` (cabeçalho com `NPC // ACERVO|CAMPANHA`, Roteiro com `visitado` liberando só
até a etapa mais distante, `guia__secao`, rodapé em grade, resumo em painel/modal); campos das etapas em `npc-etapa.scss`
(subconjunto de `guia__introducao`/`__campos`/`__metricas`/`.atributo`); P-100 permite zero e
redistribuição, preserva orçamento/tetos e a base Civil, com foco de teclado no StepInput.
Sem rascunho local nem diálogo de sair (a saída é o
`canDeactivate`); sem imagem de registro (`I-046`); casco copiado, não compartilhado (`I-045`). **Campanha do mestre (`m4-15`):**
`CampanhaFichasAbas` (`campanha/componentes/campanha-fichas-abas/`) traz as três abas (`app-abas`), cada uma com o mesmo
cabeçalho de seção (contagem + botão de criar) e a mesma grade. Abas usam `membros`,
`criatura` (SCP) e `npc` (peão), com nomes acessíveis também no mobile.
Esquadrão e NPC usam `EspectadorFichaCard` (generalizado: dados
são um `Pick<ItemFicha>`, `donoNome` = categoria no NPC, `mostrarEnergia` falso no Civil), criatura usa
`CriaturaEsquadraoCard`; ordem A–Z por `ordenarPorNome` (`ficha/ordenacao-nome.ts`, também do acervo). "Abrir ficha": criatura
na janela flutuante, NPC em nova aba (a janela não suporta NPC — `I-044`). Menu ⋯ (raiz da página) nos três tipos; criatura e
NPC têm "Acesso de jogadores" (`CampanhaFichaAcesso`). A visão do jogador segue com `campanha-fichas-especiais`, só leitura
(`I-043`).

**Montador de rolagem (I-041) — experimento fechado em 2026-10-20.** O autor escolheu o **Completo** como montador
único e o liberou para **todos** os usuários que rolam (ficha de jogador, criatura/NPC, cartão da campanha, rolagem do
mestre). Saíram o gate `podeUsarMontador`, o seletor de versão, a preferência em `localStorage` e as versões Atual,
Essencial e Blocos; o código vive em `frontend/src/app/shared/montador-rolagem/` (`MontadorRolagem`, editor
`montador-editor-pecas`, modelo, leitura e peças puras), com a fórmula em peças no `shared/regras/rolagem`. A barra de
"Rolagem rápida" e o rolador de combatente avulso consomem o montador. NPC tem barra privada;
cenas do mestre, com/sem iniciativa, têm rolador avulso da campanha, com visibilidade pública/privada.
A cobertura por telas está concluída: P-135 corrigido sem máscara no ancestral; Rolagens internas
das fichas parciais/flutuantes permanecem visíveis no celular. O montador do avulso é hospedado fora
da seção fixa para não ficar sob a bandeja. Fontes: [fechamento](../specs/done/montador-rolagem-fechamento.spec.md),
[experimento](../specs/done/montador-rolagem-experimento.spec.md) e
[auditoria de cobertura](../specs/done/montador-rolagem-cobertura-telas/auditoria.md).
O layout atual segue a POC aprovada: atributos antes da combinação; Proficiência/Nível antes dos
dados extras e bônus; modelos acessíveis por seleção fixa, com montagens locais preservadas.
Dano/Livre têm lista de termos com destaque da linha selecionada e editor independente de
valor, sinal, tipo/divisão e opções. Fontes admitem multiplicador/divisor, incluindo PROF/NIV.
Responsabilidades separadas entre editor de teste, lista/adição e editor de termo; fórmula textual
continua sendo a fonte única. O cabeçalho oferece o guia de uso em `shared/guia-montador`,
complementar ao guia de expressões agora em `shared/guia-formula` (gramática preservada).
Fonte e evidências: [interface e guia](../specs/done/montador-rolagem-interface-e-guia.spec.md),
[verificação](../specs/done/montador-rolagem-interface-e-guia/verificacao.md).

**Requests-correcoes (guarda-chuva de 6 tasks, `P-082`…`P-086` + inventário sob demanda) —
concluído, 6/6**: `p-082` (autosave/seleção da ficha), `p-083` (reconexão sem carga duplicada),
`p-084` (ressincronização de recursos), `p-085` (invalidação seletiva da ficha), `p-086` (estado Na
Base/Em Missão aplicado sem refetch) e `requests-inventario-sob-demanda` (inventário só busca ao
abrir o painel — ver cabeçalho deste arquivo). Specs todas em `done/`; nenhuma pendência do
guarda-chuva. Fontes: [requests-correcoes](../specs/done/requests-correcoes.spec.md).

**Biblioteca — melhorias (2026-09-28):** `m9-07` (segundo clique fecha), `m9-08` (importar
Markdown como rascunho), `m9-09` (presença de leitura — contrato, backend e envio do cliente;
`documento:leitura`/`documento:leitores` gravados na §9 do `SYSTEM.SPEC.md` com aprovação do autor)
e `m9-10` (presença na tela do mestre — chip "N lendo" no cartão e "Lendo agora" no documento
aberto), `m9-11` (Biblioteca em painel flutuante nas cenas, na ficha completa e na tela da
campanha) e `m9-12` (o mesmo painel no Painel do espectador) concluídas, specs em `done/`. Nenhuma task da Biblioteca no backlog.
Antes:

**Módulo de Cenas — 5/6, falta só `m7-26` (passe responsivo dedicado do módulo inteiro).**
Há também a task complementar `m7-27-investigacao-jogador-visao-esquadrao` concluída, spec em
`done/`: o jogador alterna Esquadrão/Rolagens com Esquadrão inicial; a prévia do mestre mostra a
Investigação em leitura no recorte do alvo. Ocultação, revogação e reconexão foram observadas ao vivo
com três jogadores sintéticos. Ela amplia o painel após `m7-25`, sem alterar a contagem das seis
tasks originais do milestone.
`m7-21` (contrato + schema), `m7-22` (backend + tempo real), `m7-23` (hub + "Nova cena" tipada),
`m7-24` (painel de cena sem iniciativa) e `m7-25` (coluna Documentos da Investigação, ver cabeçalho
deste arquivo) concluídas — specs em `done/`. **Deploy: `m7-22` e `m7-23` sobem juntas** (os
encontros de backfill em `MONTAGEM` vivem em cenas `PLANEJADA`, que só o hub deixa o mestre abrir);
as demais são só frontend/backend aditivo e podem ir junto ou depois. A mecânica da Resistência
(Atributo, DT, Limiar) ficou fora e está em `IDEAS.md` `I-035`. A Iniciativa do espectador
(`campanhas/:id/espectador/iniciativa`) ficou fora da `m7-23` e segue com a rota e o rótulo de
antes (ela já mostra só o encontro da cena ativa). Fonte: `docs/specs/active/m7-cenas.spec.md`
(guarda-chuva, ainda ativo até a `m7-26` fechar).

**M9 — Documentos de campanha ("Biblioteca"): concluída — `m9-01` a `m9-06`
(2026-09-27).** `m9-01` (contrato +
migration `0034` `documento`) → `m9-02` (backend + `documento:alterado` com trava anti-vazamento) →
`m9-04` (biblioteca do mestre + `LeitorDocumento`) → `m9-03` (busca no backend) → `m9-05` (jogador,
espectador e busca nas três visões) → `m9-06` (passe responsivo — truncamento de título na lista,
comportamento de `561–1080px` registrado em `DESIGN.md`). Decisões do guarda-chuva **confirmadas pelo autor** (espectador lê o revelado, URL
pública da imagem, salvar explícito, revelar sem confirmação, teto de imagem de **10 MB**, glifos
`biblioteca`/`imagem`/`tamanho-real`/`ajustar-largura`). Pendência sem verificação possível em
Playwright: barra do `EditorMarkdown` ancorada sobre o teclado virtual com o campo `Título` acima
dela (só a Biblioteca combina os dois) — precisa de conferência em aparelho real, mesma limitação
já registrada para `editor-markdown-barra-e-mobile`.

**Antes: `espectador-coluna-acoes-e-iniciativa` concluída (2026-09-21):** Painel do espectador
padronizado (coluna de ações, cabeçalho "shell", toggle de descrição) e Iniciativa própria do
espectador — fecha o `P-073`. Resumo completo no cabeçalho deste arquivo (acima) e relato integral
em `HISTORY.md`. Spec em `docs/specs/done/espectador-coluna-acoes-e-iniciativa.spec.md`.

**Antes: Sobreposição no `EditorMarkdown` compacto + repaint dos selos de custo/tipo concluído
(2026-09-18):** `flex: none` corrige a sobreposição de Descrição+Restrição no card de Habilidade
de criatura; selo de custo de ação/tipo de habilidade trocou `--cor-ficha` por 3 tokens fixos
(cinza/tema/branco, cada um com glow); `CustoAcaoEnum` ganhou `ACAO_LIVRE`/`TURNO`. Resumo
completo no cabeçalho deste arquivo (acima) e relato integral em `HISTORY.md`. Task solta, sem
spec — continuação direta da task abaixo.

**Antes: polimento de `editor-markdown-campos-texto-livre` concluído (2026-09-18):** listas
ordenada/desordenada sem marcador no `EditorMarkdown` (mesma causa do P-072/blockquote),
descrição de Sequela/Trauma/Lesão virou `<textarea>` (sem Markdown) e ícone `olho-fechado` sem a
`<line>` diagonal do "eye-off" original. Resumo completo no cabeçalho deste arquivo (acima) e
relato integral em `HISTORY.md`. Task solta, sem spec — continuação direta da task abaixo.

**Antes: `editor-markdown-campos-texto-livre` concluída (2026-09-18):** história/anotações do jogador,
anotações/efeito adicional/descrição+restrição da criatura e descrição de habilidade do jogador
ganharam o editor Markdown do Caderno (`EditorMarkdown`, promovido para `shared/ui/`). Resumo
completo no cabeçalho deste arquivo (acima) e relato integral em `HISTORY.md`. Spec em
`docs/specs/done/editor-markdown-campos-texto-livre.spec.md`.

**Antes: `icones-olho-selo` concluída (2026-09-14):** os 3 itens de "olho" da coluna de ações
("Tornar rolagens públicas"/"Ocultar rolagens", "Acesso de visualização", "Exibir/Ocultar
ficha") ganharam a técnica de "base + selo" de `fragmento-construtor`/`fragmento-potencializador`
— `olho-rolagens`/`olho-fechado-rolagens` (selo de dado) e `olho-membros` (selo de uma pessoa),
aplicados nos 5 lugares que renderizavam esses ícones. Resumo completo no cabeçalho deste arquivo
(acima) e relato integral em `HISTORY.md`. Task solta, sem spec.

**Antes: `criatura-registro-scp-editavel` concluída (2026-09-14):** "REGISTRO — 0009" (calculado do id
da ficha, nunca editável) virou `dados().registro` de verdade — texto livre, sem rótulo fixo,
placeholder `"SCP - ?????"` quando vazio, mesmo padrão clique-para-editar de `designacao`,
centralizado e em cinza (`--text-dim`) via `[alinhamento]="'centro'"`/`[variante]="'herdado'"` do
`app-valor-editavel`. Task solta, sem spec.

**Antes: `criatura-visualizacao-shell-ui34` concluída (2026-09-14):** cabeçalho e coluna de ações da
ficha de criatura alinhados ao padrão `ui-34` (jogador); Identidade+Atributos fundidos numa
coluna (grade de 5 atributos via `@container`); selos de estado na Identidade; Histórico/
Calculadora migraram pro próprio gatilho pra dentro da coluna de ações (correção do autor no meio
da task). Spec em `docs/specs/done/criatura-visualizacao-shell-ui34.spec.md`.

**Antes: `ficha-campanha-card-resistencias-coloridas` concluída (2026-09-13):** No card de Identidade do
`FichaCampanhaCard` (visão de campanha do jogador), as legendas separadas "Reações" (só leitura) e
"Resistências" (só leitura) — com um `.ficha-cartao__divisor` entre os dois blocos — viraram uma
legenda única "Reações e Resistências", sem divisor entre `.ficha-combate-rapido` e
`.ficha-resistencias`. Cada caixa de `.ficha-resistencia` ganhou um modificador BEM por
`TipoDanoEnum` (`--fisico`/`--balistico`/`--explosao`/`--quimico`/`--geral`): valor na cor do tipo
(`--dano-<tipo>`), borda sutil (`--dano-<tipo>-border`, 40% opacidade) — mesma paleta já usada no
chip de resumo de rolagem (`resultado-rolagem.component.scss`, `__grupo--<tipo>`), replicada (não
extraída) via um `SUFIXO_TIPO_DANO`/`classeResistencia` próprio em `FichaCampanhaCard` (duplicar o
mapa de 5 entradas foi decisão consciente de escopo, registrada na spec, não achado). Pedido em
conversa pelo autor (com uma imagem de referência fora do repositório), revisando a decisão de
escopo de `ui-34-ficha-completa-redesenho` que tinha adiado esse ajuste de cor pro card de campanha
"pra decidir depois" — `FichaVisualizacao`/ficha completa continuam de fora, sem nenhuma mudança.
Testes: `ficha-campanha-card` focado 125/125 (123 de antes + 2 novos — legenda única/ausência do
divisor, classe de cor correta nas 5 resistências); suíte completa `frontend` 1734/1735 (mesma
falha pré-existente, `detalhe-mestre` duplicar-ficha, sem relação com esta task); lint 0 erros nos
arquivos tocados. Verificação ao vivo (Postgres + backend + frontend reais, cenário via REST —
mestre dono da campanha + jogador convidado + ficha com Colete Kevlar equipado, resistência
Balístico 3) nos 4 viewports padrão: legenda única sem divisor, 5 caixas de Resistência com cor/
borda por tipo, sem overflow em nenhum viewport. Ajuste fino pedido pelo autor depois de ver o
resultado: `.ficha-resistencias` ganhou `margin-top: 10px` (o divisor removido tinha levado junto o
único espaço entre os dois blocos) e `.ficha-resistencia` ficou mais rasa (`padding` vertical
`8px→5px`). Spec em `docs/specs/done/ficha-campanha-card-resistencias-coloridas.spec.md`.
Antes: `ficha-separar-completa-e-campanha-card` concluída (2026-09-13): `app-ficha-visualizacao` era
um componente só (2767 linhas de template) com `@Input() modo: 'padrao'|'compacto'` alternando
layout via `@if`/`@else` espalhados pelo template — pré-requisito decidido pelo autor antes do
redesenho visual da ficha completa (`ui-34-ficha-completa-redesenho`), pra um ajuste em um dos dois
não arriscar vazar pro outro. Bifurcado em dois componentes que não compartilham mais arquivo:
`FichaVisualizacao` (mantém o nome, vira só o template completo de sempre — 3 colunas, 6 abas de
Status, Sanidade/Prestígio/Extras/História inclusos) e `FichaCampanhaCard` (novo,
`frontend/src/app/modules/ficha/componentes/ficha-campanha-card/`, o antigo `modo="compacto"` — 2
colunas, 3 abas de Status, Atributos+glance de Combate dentro de Informações). `modo` não existe
mais como `@Input()` em nenhum dos dois; nenhum `@if (modo...)`/`@else` de alternância sobrou.
Método: duplicar o componente inteiro primeiro (zero regressão garantida por construção, já que
cada ramo mantido é literalmente o código de hoje), só depois remover o ramo que não se aplica em
cada cópia — nunca os dois ao mesmo tempo (risco identificado pelo próprio autor na spec). SCSS
não precisou de nenhuma mudança: a classe `.ficha-visao--compacto` que already controlava o layout
virou estática no HTML de `FichaCampanhaCard` (sempre presente) em vez de um binding condicional —
os seletores `&--compacto`/`:not(&--compacto)` continuam corretos em ambos os arquivos (idênticos,
puramente CSS, nunca precisaram saber de `modo`).
Os 5 consumidores reais (`visualizar.page` — `FichaVisualizacao`, sem `[modo]`, já não passava;
`detalhe-jogador.page`, `previa-jogador.page`, `painel-encontro.page`,
`ficha-flutuante-conteudo.component` — os 4 trocaram `<app-ficha-visualizacao modo="compacto">`
por `<app-ficha-campanha-card>`) e um 6º achado só no `git grep` de conferência —
`ficha-edicao.service.ts` só importa os tipos de evento (`AjusteVitalidade` etc.), que continuam
declarados em `FichaVisualizacao` e replicados (estruturalmente idênticos, TypeScript por forma)
em `FichaCampanhaCard`, sem importar um do outro. Extração de sub-componentes de apresentação
(item 2 da spec — Identidade/Reações/Resistências, candidatos citados) foi avaliada individualmente
como manda a spec: os três compensariam pelo critério (menos props do que linhas duplicadas), mas
a própria spec veta fazer bifurcação e extração "na mesma leva de commits" (risco de mexer nos dois
ao mesmo tempo) — decisão consciente de **adiar**, registrada como ideia em `IDEAS.md`, não perdida.
Testes: `ficha-visualizacao`/`ficha-campanha-card` focado 282/282 (specs remodelados — casos de
`modo="compacto"` migraram pro spec novo; um punhado de testes que assumiam `ajustavelAmplo` sempre
ligado com `ajustavel=true` — herança do tempo em que o componente confundia os dois — corrigidos
pra refletir que `FichaCampanhaCard` nunca libera edição "ampla", mesmo dono/mestre); suíte completa
`frontend` 1732/1733 (mesma falha pré-existente, `detalhe-mestre` duplicar-ficha, sem relação,
reproduz isolada); lint 0 erros nos arquivos tocados; build de produção limpo. Verificação ao vivo
(Postgres + backend + frontend reais, cenário via REST cru — 1 mestre + 1 jogador + ficha +
encontro de Iniciativa) nos 4 viewports padrão e nos 5 consumidores: ficha completa, ficha embutida
do jogador (+ edição de Dinheiro no próprio lugar, + aba Inventário), prévia do mestre, painel de
Iniciativa e ficha flutuante — todos idênticos ao comportamento documentado, sem overflow, sem
regressão. Spec em `docs/specs/done/ficha-separar-completa-e-campanha-card.spec.md`.
`ui-34-ficha-completa-redesenho` já foi concluída (ver entrada no topo deste arquivo e em
`HISTORY.md`) — spec em `docs/specs/done/`.

**Antes: `ui-33-esquadrao-aba-detalhe-jogador` concluída (2026-09-12):** painel lateral do jogador
(`CampanhaDetalheJogador`) reorganizado de 4 abas (Rolar/Sessão/Histórico/Invent.) + o card sempre
visível "Equipe" para **três** abas — Rolagens, Esquadrão, Inv. Esquadrão. Rolar e Histórico se
fundiram num só container rolável (`app-ficha-rolagens-painel` no topo, rótulo "Histórico" + feed
completo logo abaixo); a aba Sessão saiu — só sobrevive o link Iniciativa, agora um botão fixo
(ícone + tooltip) ao lado das abas, sempre alcançável. O card "Equipe" virou a aba "Esquadrão",
preservando sem alteração de regra toda a lógica (cabeçalho do mestre, colega sem ficha, múltiplas
fichas, ficha completa vs. carteirinha sem acesso, preview de avatar no hover) — só o avatar da
ficha saiu de 28px (`--radius-control`) para 60px `--radius-card` (passou por 80px numa rodada
intermediária, calibrado ao vivo contra um esquadrão de 6 pessoas, depois reduzido a pedido do
autor). Altura da lista casa com a altura do card da ficha só acima de `bp.tablet`
(`max-height: 800px`, contra ~913px medidos da ficha em 1920×1080, com folga visível abaixo do
último colega); em tablet/mobile volta a ser um teto de conteúdo próprio (420px, inalterado). Fora
de escopo, deliberado: o cabeçalho do mestre na lista manteve o `chip-papel` "Mestre" + nome — o
mockup que validou o resto testou uma linha única "Nome (Mestre)" só como atalho de protótipo, não
decisão aprovada. Spec em `docs/specs/done/ui-33-esquadrao-aba-detalhe-jogador.spec.md`. Testes:
`frontend` focado 3 novos (3 abas sem Sessão, fusão Rolagens+Histórico sem painel de Sessão
separado, aba Esquadrão sempre montada) + suíte completa 1613/1615 (2 falhas pré-existentes,
`painel-flutuante`/`detalhe-mestre` duplicar-ficha, sem relação, reproduzem isoladas); lint 0
erros; `tsc --noEmit` limpo. Verificação ao vivo (Postgres + backend + frontend reais, cenário via
REST cru com 1 mestre + 5 colegas com ficha + 1 sem ficha) em `1920×1080`/`960×1080`/`360×800`, as
3 abas, os 3 estados de colega (ficha ativa destacada, carteirinha sem acesso, sem ficha), botão de
Iniciativa (tooltip + navegação), nome de ficha muito longo (ellipsis limpo, sem overflow em
nenhum viewport) — sem rolagem horizontal em nenhum dos três.

**Revisão do autor sobre `ui-33` (mesmo dia) achou 4 divergências, todas corrigidas:** espectador
na aba Esquadrão ganhou chip cinza próprio (`fantasma`/"Espectador", era tratado como jogador sem
ficha); "Iniciativa" entrou em `app-coluna-acoes` do jogador (categoria "Campanha", espelhada no
kebab mobile) — faltava, só o mestre tinha; botão de Iniciativa do painel ganhou `[tamanho]="padrao"`
(era `compacto`, destoava do `app-segmentado` ao lado); avatar principal da ficha
(`FichaVisualizacao`) foi de 100px/`--radius-control` para 150px/`--radius-card` — **em toda tela**
que usa o componente (autor confirmado via `AskUserQuestion`, componente não diferencia `[modo]`).
Detalhe em `HISTORY.md`.

**Segunda revisão do autor sobre `ui-33` (mesmo dia) achou mais 5 divergências, todas corrigidas:**
Calculadora/Caderno entraram na categoria "Ferramentas" de `app-coluna-acoes` do jogador (+ kebab
mobile), com `[mostrarGatilho]="false"` nos dois — mesmo padrão já usado pelo mestre, faltava só no
jogador; ícone de "Vincular ficha" trocou de `duplicar` (emprestado, sem relação semântica) para um
`vincular` novo (glifo "link" da Tabler Icons); o botão fixo de Iniciativa ao lado das abas — que a
revisão anterior tinha acabado de ajustar de tamanho — saiu de vez, por duplicar a mesma ação que já
mora em `app-coluna-acoes`/kebab; avatar do Esquadrão foi de 80px para 60px; e classe/subclasse
(`&__chips`) + Nível/Prestígio subiram de uma faixa abaixo do bloco de identidade pra **ao lado** do
avatar, dentro de `&__coluna-texto` — mesmo agrupamento do `poc-jogador.html`. Nome/contrato
continuam ao lado do avatar (não embaixo, como no POC): decisão de m3-62, mais antiga que o POC e
fora do pedido desta rodada. Detalhe em `HISTORY.md`.

**Terceira e quarta revisão do autor sobre `ui-33` (mesmo dia) acharam 2 divergências no mesmo
bloco, corrigidas:** efeito colateral do reagrupamento acima — Personalidade/Origem, dividindo
`&__coluna-texto` com o avatar em 2 colunas, ficaram estreitas demais em qualquer viewport desktop
real (~99px em `1920×1080`, ~75px em `1366×768` — este último **mais** estreito que o FullHD por
ficar entre os breakpoints, acima do `$bp-tablet` mas sem a largura de um FullHD). Dois sintomas
distintos da mesma causa: o lápis de editar Origem pulava pra uma 2ª linha sozinho (`1920×1080`) e
o rótulo "PERSONALIDADE" invadia visualmente a coluna vizinha sem quebrar (`1366×768`, achado só
depois que o autor cobrou o 4º viewport padrão do projeto — os 3 primeiros não expunham esse
sintoma). Corrigido na raiz, não sintoma a sintoma: **Personalidade e Origem empilham** (`&__meta`
virou `flex-direction: column`) em vez de dividir em 2 colunas — cada campo fica com a largura
inteira disponível (sempre ≥165px em qualquer viewport real do produto) e nunca mais disputa
espaço com o outro nem com o lápis. Diferença assumida do `poc-jogador.html` (que mostra as duas
colunas lado a lado): o POC não tinha a restrição real de largura da coluna "solo" da ficha.
Verificado nos 4 viewports padrão do projeto. Detalhe em `HISTORY.md`.

**Quinta revisão do autor sobre `ui-33` achou um 3º bug, em outro bloco da mesma tela (Atributos),
mesma largura `1366×768`, corrigido:** o dadinho de rolar teste (`&__rolar`, posição absoluta no
canto superior direito, 22px) cobria a sigla do atributo (ex.: "DES") — "o dado de rolagem tá quase
em cima do nome dele". Causa: `.ficha-atributos--2col` do card `--compacto` força 5 colunas em vez
das 2 do `--2col` padrão (decisão de uma rodada anterior, assumindo folga de largura sempre
disponível na coluna "agente", `max-width: 500px`) — verdade em `1920×1080`/`960×1080`, falsa em
`1366×768`, onde a caixa de atributo encolhia a 61px. Em vez de outro breakpoint de viewport (a
lição da rodada anterior: a largura que quebra é a do card, não a do viewport), a régua de 5
colunas agora só entra em vigor dentro de `@container (min-width: 440px)`
(`container-type: inline-size` no `.ficha-cartao--atributos`); fora disso cai pro `--2col` padrão,
a mesma régua que `modo="padrao"` já usa sem problema nessa largura. O fallback mobile local
duplicado (`repeat(3, ...)`) ficou redundante e foi removido — o fallback mobile *base* volta a
vencer sozinho. Verificado nos 4 viewports padrão, tela de campanha (`modo="compacto"`) e ficha
completa (`modo="padrao"`). Detalhe em `HISTORY.md`.

**Sexta revisão do autor sobre `ui-33` achou o mesmo defeito de squeeze num 3º bloco — desta vez no
primitivo compartilhado, não numa tela — corrigida:** com a coluna de ações lateral expandida
(`app-coluna-acoes`) numa tela de notebook, o título do card do personagem (nome dinâmico, ex.:
"Paramédico Matheus") quebrava no meio do nome, encavalando a linha seguinte. Causa:
`.cartao__titulo` (`shared/ui/cartao`) é um item flex comum na régua do cabeçalho (ícone + título +
régua + botão "Abrir completa") — sem espaço de sobra, o `h2` encolhe até seu min-content e quebra
ali. O primitivo já tinha uma saída pra isso (`[cabecalhoQuebravel]`, usado aqui e em
`previa-jogador`/`iniciativa-leitura`/`compras`), mas só ligava `flex-wrap: wrap` dentro de
`bp.mobile` — a mesma lição das duas rodadas anteriores, tratando a largura de um elemento como se
fosse a do viewport. Ficou **incondicional**: `flex-wrap: wrap` não muda nada quando cabe tudo numa
linha, só age quando falta espaço — sem precisar escolher um breakpoint, já que o primitivo não
controla o tamanho do título nem do conteúdo que o consumidor põe no cabeçalho. Verificado numa
varredura de largura do card (618px → 333px, sem quebra feia em nenhum ponto) e nos 4 viewports
padrão. Detalhe em `HISTORY.md`.

**Sétima revisão do autor sobre `ui-33` trouxe 3 pedidos numa mensagem, mais uma investigação —
todos fechados nesta rodada:** (1) o mesmo defeito de squeeze das duas rodadas anteriores, agora no
**cabeçalho da página** — `.detalhe__titulo` (`detalhe-jogador.page.html`) sem `overflow`/
`white-space`/`min-width`, igual aos casos anteriores, com um detalhe a mais: `.detalhe-mestre__titulo`
(página do mestre, mesmo módulo) **já tinha** a tríade certa (`min-width: 0; overflow: hidden;
text-overflow: ellipsis; white-space: nowrap`) desde sempre — só faltou aplicar a mesma coisa no
jogador. Corrigido copiando a tríade; verificado forçando um nome de campanha comprido em `700×768`
com a coluna de ações expandida (`scrollWidth` 853px vs. `clientWidth` 288px truncado, zero overlap
com o botão Voltar). (2) o cabeçalho do mestre nunca teve o índice `"//"` que o do jogador sempre
teve — adicionado `.detalhe-mestre__cabecalho-indice`, réplica do estilo do jogador. (3) ícone da
aba "Rolagens" trocado de `nome="dado"` (cubo genérico) pra `nome="d20"` (icosaedro, já usado no
dadinho de rolar teste de atributo). **Investigação:** por que a "Iniciativa" aparece na aba
Rolagens da campanha — não é defeito, é o preset `PRESET_INICIATIVA_PADRAO` (`ficha.service.ts`,
decisão `m3-47` já implementada e documentada), semeado em toda ficha nova e tratado como preset
comum, editável/removível, sem UI própria — aparece em qualquer lista de rolagens da ficha,
campanha incluída. Distinto do link "Iniciativa" de `app-coluna-acoes` (rastreador de combate,
`m7`) e do campo "INICIATIVA · 1d6" do bloco Combate (referência fixa, não preset rolável).
Perguntado ao autor (`AskUserQuestion`, já que esconder desfaria parte de uma decisão de produto):
**esconder só na campanha**. `FichaRolagensPainel` já tinha `[esconderIniciativa]` pronto pra isso
(usado pela ficha completa, que tem "Rolar Iniciativa" na aba Informações) — só faltava ligar nos
outros dois consumidores do painel: `detalhe-jogador.page.html` (o pedido) e `previa-jogador.page.html`
(mesmo padrão de ficha embutida + painel ao lado, achado por analogia). Docstring do input
corrigida (dizia que a lateral da campanha "não tem aba Informações pra hospedar o preset" — não é
mais verdade desde que Informações entrou no trio de abas do compacto). Verificado: aba Rolagens
sem menção a "Iniciativa"; botão "Rolar Iniciativa" próprio continua no glance de Combate do card —
ninguém perde a capacidade de rolar. Testes: `detalhe-jogador`/`detalhe-mestre`/`previa-jogador`/
`ficha-visualizacao` 199/199; suíte completa 1617/1618 (mesma falha pré-existente). Detalhe em
`HISTORY.md`.

**Oitava e nona rodadas do autor sobre `ui-33` — dois pedidos de design, não bug, fechados:**
(1) mandou o cabeçalho do mestre ("Campanha do Matheus", mono 20px, sem caixa alta) como referência
pro jogador — `.detalhe__titulo` (jogador) usava `font-size: 15px` + caixa alta + tracking,
diferente de `.detalhe-mestre__titulo` (mesmo módulo, 20px, sem nenhum dos dois). Igualado ao
mestre; overflow-protection da rodada anterior mantida. (2) aba Habilidades em 2 colunas ficando
apertada "na visão de Notebook" (`1366×768`) — pediu 1 coluna + a lista consumindo "a altura
completa que pode consumir". `.habilidades__lista` tinha `grid-template-columns: repeat(2,...)` e
`max-height: 476px` (490px no `--compacto`) fixos, sem nenhum tratamento pra 768px de altura — só
existia fallback de 1 coluna por LARGURA (`640px`) e um precedente de remover o teto em
`bp.mobile` pela mesma razão ("768px é bem menos folga vertical que os 1080px dos outros dois
desktops"). Novo `@mixin altura-notebook` em `tema/_breakpoints.scss` (1º breakpoint de altura do
tema, `max-height: 768px`) — dentro dele, 1 coluna + `max-height: none` + `overflow-y: visible`,
repetido dentro de `&--compacto` (mesma armadilha de especificidade do `bp.mobile` ali). Verificado
com 6 habilidades reais: `1366×768` sem rolagem interna, página rolando como uma coisa só;
`1920×1080`/`960×1080` sem regressão (ainda 2 colunas, ainda 476px de teto). Testes:
`ficha-habilidades` 37/37, `detalhe-jogador` 18/18; suíte completa 1617/1618. Detalhe em
`HISTORY.md`.

**Décima rodada do autor sobre `ui-33`: seta de Voltar do jogador ao lado do "//", como no mestre —
fechada.** "A seta de voltar no player deveria ficar atrás do '//'", seguindo a mesma referência do
mestre da rodada anterior. O botão "Voltar às campanhas" vivia em `&__cabecalho-acoes`, um grupo
flex separado na ponta direita do cabeçalho (junto dos gatilhos ocultos de Calculadora/Caderno e do
menu "⋯" mobile) — o mestre nunca teve essa separação, é uma linha flex única (voltar → "//" →
título → chip → régua). Movido o `<a class="detalhe__cabecalho-voltar">` pro primeiro filho de
`&__cabecalho-titulo-linha`, antes do índice — mesma ordem do mestre, sem CSS novo (classe BEM não
depende de onde no DOM mora). Verificado em `1920×1080` (seta encostada no "//") e `360×800` (seta
e "//" na mesma linha do título, que trunca um pouco mais cedo, esperado). Testes:
`detalhe-jogador` 18/18; suíte completa 1617/1618. Detalhe em `HISTORY.md`.

**Décima primeira rodada do autor sobre `ui-33`: painel de Rolagens do mobile aparecia com
qualquer destino selecionado — fechada.** "Essa parte de rolagens só deveria aparecer quando tiver
com o Rolagens selecionado" (recorte mobile mostrando o painel com "Agente" ativo na barra
inferior). `.detalhe__jogador-lateral` (a coluna do painel Rolagens/Esquadrão/Inv. Esquadrão) nunca
teve tratamento condicional — sempre montada e visível, correto no desktop/tablet (sem barra de
destino ali), mas no mobile `.ficha-nav` de `FichaVisualizacao` já documentava "Rolagens" como "o
único destino que não é uma aba" (as outras 4 escondem/mostram de verdade via `@if`; Rolagens só
avisa a página, que rola até o painel — sempre lá, só mais embaixo). Fix:
`[class.detalhe__jogador-lateral--oculto-mobile]` ligado a `destinoMobileFicha() !== 'rolagens'`,
com `display: none` só dentro de `bp.mobile` (tablet/desktop sem mudança, painel sempre visível).
`scrollIntoView` existente mantido. Verificado em `360×800`: "Agente" → painel fora da página
inteira; toque em "Rolagens" → painel aparece, aba ativa na barra; volta pra "Agente" → some de
novo. Sem regressão em `1920×1080`/`960×1080`/`1366×768`. Testes: `detalhe-jogador` 18/18; suíte
completa 1617/1618. Detalhe em `HISTORY.md`.

**Lote de ajustes do autor (2026-09-11) — os 5 itens fechados:** Deslocamento Indeterminado/
Infinito na ficha de criatura **concluído** — cada um dos 4 modos (Terrestre/Voador/Aquático/
Sobrenatural) aceita o valor especial `DeslocamentoValorEspecialEnum.INDETERMINADO` no lugar de um
número, via checkbox "Indeterminado" no assistente de criação e nas tags editáveis da ficha salva;
`app-campo` (primitivo) e o campo numérico local de `criatura-visualizacao` ganharam estado
`:disabled` que não existia antes. "Fraqueza não aumenta o Limite de Resistências" **investigado e
fechado sem defeito** — a regra (+25% por Fraqueza extra além da 1ª) já funciona corretamente em
todo o caminho (motor, validação, os dois formulários), confirmado ao vivo; hipótese é o relato ter
testado com só 1 Fraqueza, que não soma bônus por regra. "Espaço Reservado" (mod de mochila)
**ganhou efeito mecânico** — `ModificacaoAplicadaDto.itemAlvo` referencia o `nome` de um item
Operacional/Medicinal do inventário (autor escolheu "selecionar item no inventário" entre 3 opções
de desenho, via `AskUserQuestion`); `calcularTotaisCarrinho` isenta de peso as unidades que a mod
concede (`calcularItensIsentosEspacoReservado`), item removido do carrinho não quebra nada — a
isenção só para de valer. As ideias de janela externa e busca por descrição foram registradas
em `IDEAS.md` (`I-027`/`I-028`); ambas avançaram depois (ambas concluídas — I-027 em 2026-09-25).
Detalhe completo,
achados, testes e viewports verificados em `HISTORY.md`.

**`campanha-detalhe-mestre-coluna-acoes` concluída (2026-09-08):** `CampanhaDetalhe` (o componente
monolítico que renderizava mestre e jogador no mesmo lugar) virou três: `CampanhaDetalheShell`
(resolve o papel, provê `CampanhaDetalheDadosService` — fetch/tempo-real compartilhado),
`CampanhaDetalheJogador` (reprodução byte a byte do comportamento antigo) e `CampanhaDetalheMestre`
(redesenho completo). O mestre ganhou o primitivo novo `app-coluna-acoes` (`shared/ui/coluna-acoes/`,
expansível/retrátil, empurra o conteúdo, vira barra inferior no mobile) no lugar do menu kebab e
dos botões flutuantes de calculadora/caderno; Esquadrão/Criaturas viraram grid de 3 colunas reusando
`EspectadorFichaCard` (que ganhou o modo interativo `[mostrarAcoes]`, default `false`, espectador
inalterado); Membros e Convites saíram da área sempre visível e viraram dialogs; Rolagens/Inventário
viraram um painel fixo de 2ª coluna (nunca mais overlay, `app-segmentado` alternando por
`[hidden]`); "Abrir ficha" dispara `FichaFlutuante` (realocada de `modules/encontro` pra
`modules/ficha`) em vez de navegar. Decisão tomada com o autor durante a implementação: "Prévia de
jogador" (ausente da lista de itens da coluna de ações na spec) virou ação por linha na dialog
"Membros". Testes: `shared` 744/744, `backend` 551/551, `frontend` 1583/1583 (~280 novos entre os
arquivos desta task); lint 0 erros; build limpo (só o aviso de budget conhecido, `P-004`).
Verificação ao vivo (Postgres + backend + frontend reais, cenário via REST cru) em
`1920×1080`/`360×800`, mestre e jogador, comparada ao análogo aprovado `CampanhaEspectador`:
coluna de ações, as duas dialogs, alternância do painel lateral, `FichaFlutuante` abrindo com
documento real editável, regressão do jogador confirmada idêntica. Achado só na verificação ao
vivo, corrigido antes do fecho: avatar de criatura nascia esticado (não quadrado) — mesmo pitfall
de `width:100%+aspect-ratio+max-height` já documentado em `m8-07`; card de criatura reestruturado
pro mesmo layout horizontal do `EspectadorFichaCard`. Dívida `P-065` (`detalhe-jogador.page.scss`
copiado por inteiro do monolito antigo, com seletores mortos do mestre) corrigida em 2026-09-11 —
arquivo caiu de 2099 para 1238 linhas; ver `HISTORY.md`. Detalhe completo, achados por task e
viewports verificados em `HISTORY.md`.

**`I-024`/`I-025`/`I-026` fechados (2026-09-07):** as três ideias abertas mais recentes de
`IDEAS.md`, a pedido do autor. `I-024` (perigo = primário) já estava resolvida por `ui-12` —
fechada sem diff de código, só bookkeeping em `IDEAS.md`. `I-025`/`I-026` foram fundidas: o
`StepInput` (`shared/ui/stepper/`) ganhou `[digitavel]` (default `true`, idêntico aos 6
consumidores atuais) e `[comSinal]` — com `digitavel=false` o valor central vira texto só-leitura
e os botões usam `appHoldRepeat` em vez de clique único, cobrindo o padrão de "ajuste rápido sem
digitação" duplicado em 7 lugares (`ficha-visualizacao` ×3 — valor/modificador/dados do atributo,
`criatura-visualizacao` ×1, `ficha-habilidades` ×2, `ficha-sanidade` ×1), todos convergidos pra
`tamanho="mini"`. Spec em `docs/specs/done/i-024-025-026-stepper-passo-e-cores-perigo.spec.md`.
Testes: focado 254/254, suíte completa `frontend` 1648/1648 (duas rodadas — um `git checkout --`
sem conferir diff antes derrubou o SCSS desta task no meio da sessão, redigitado); lint sem erro
novo. Verificado ao vivo (Postgres + backend + frontend reais, REST cru) em `1920×1080`/`360×800`:
os três steppers de Atributos (Agente e Criatura), segurar-para-repetir, formatação `+`/`--ativo`,
sem overflow no card de Atributos (coluna mais estreita do app); custo de habilidade e pontos de
lesão confirmados no desktop.

**`P-063`/`P-064` fechados (2026-09-06):** duas dívidas `ACEITO` pequenas, a pedido do autor.
`P-063` — `npm run openapi:gerar-contratos --workspace=backend` rodado de verdade; o diff confirmou
que só `CampanhaRecuperadaDto.codigoConvite`/`.codigoConviteEspectador` tinham `description`
desatualizada (nada além, já sem o ruído de CRLF que o `P-062` eliminou antes). `P-064` — `Stat`
(`shared/ui/stat/`) ganhou a variante `destaque` (fundo `--accent-dim`, borda `--accent-border`,
valor `--accent`) depois de o autor confirmar ampliar o primitivo mesmo com um único consumidor
real; `compras.page` ("Total de Venda") migrou pra ela e o `.calc-stat`/`.compras-venda-total`
locais saíram do SCSS. Testes: `backend/src/core/openapi` focado 3/3; `Stat` focado 8/8;
`compras.page` focado 19/19; lint do `frontend` sem erro novo. Verificado ao vivo em
`1920×1080`/`360×800` (`/simulacao/vendas`, rota pública): mesmo visual de antes, alinhado à
mesma grade dos outros stats, inclusive com valor não-zero.

**`P-059`/`P-060` fechados (2026-09-06):** dois botões sem `app-botao-icone`, achados fora do
escopo de `ui-31`/`ui-32`. `P-059` — o "✕" solto de remover uma melhoria escolhida
(`criar.page.html`, `.guia__vaga-item`) virou `app-botao-icone tamanho="mini"` (`guia__vaga-remover`)
com `app-icone nome="excluir"`; `tamanho="mini"` já reproduz a geometria antiga sem override e
resolve o alvo de toque mobile sozinho, então a regra manual equivalente em `criar.page.scss` saiu.
`P-060` — o olho de mostrar/ocultar senha em `gestao.page.html` (`.gestao__senha button`) virou
`app-botao-icone tamanho="padrao"` (`gestao__senha-olho`), copiando ponto a ponto o `perfil__olho`
de `perfil.page.html` (mesmo análogo já citado no `PROBLEMS.md`). Testes: `frontend` focado 90/90 e
suíte completa 1644/1644; lint sem erro novo. Verificação ao vivo em `1920×1080`/`360×800`: sessão
admin fabricada via `tipo_usuario_id` no Postgres para alcançar `/admin/usuarios`; passo //
Habilidades do guia alcançado via `window.ng.getComponent()` chamando os mesmos métodos que
`criar.page.spec.ts` já usa (atalho até o estado, não até o DOM — o app rodando é o real).

**`P-057`/`P-058` fechados (2026-09-06):** nasceu `app-valor-editavel`
(`frontend/src/app/shared/ui/valor-editavel/`) — primitivo de "valor da ficha que vira campo de
edição ao clicar". Não genereciza o **tipo** do campo (`number`/`text`/`select`/`textarea` — cada
consumidor projeta o próprio, via `<ng-content />`); o primitivo só é dono da máquina de estado
exibição↔edição (`[editando]`, controlado como `[aberto]` do `app-modal`) e da identidade visual do
estado de exibição, que reaproveita `app-botao[estilo="texto"]` interno em vez de duplicar cor/
hover/cursor. API: `[variante]` (cor semântica — `perigo`/`aviso` mapeiam exatamente pra `--vida`/
`--warning` que os consumidores já usavam), `[desabilitado]`, `[tooltip]` (não dá pra anexar
`appTooltip` direto no host porque ele é `display: contents`, retângulo zerado), `[alinhamento]`
(`inicio`/`centro`/`auto` — evita que o botão interno estique preenchendo o contêiner flex/grid do
consumidor, já que o host `display: contents` não participa do layout), `[bloco]` (cartão inteiro
clicável, ex. VD/Tenacidade/Defesa da Criatura) e `[flex]` (escape-hatch de `flex` bruto pro caso
de crescer/encolher num flex-row, ex. Gancho Único/Motivação). Migrado nas ~30 ocorrências que o
`P-057` mapeou: `barra-recurso` (atual/máximo), `ficha-visualizacao` (Nome, Contrato, Personalidade,
Nível, Prestígio, Dinheiro, Derivados, Contra-ataque, Resistências), `criatura-visualizacao`
(Designação, VD, Tenacidade, Defesa, Vida atual/máxima, Cadência, Turnos por Rodada, Bônus de
Iniciativa, 4 tags de Deslocamento, 4 campos de Regeneração, Gancho Único, Motivação) e
`ficha-inventario` (carga do inventário, contagem de munição atual/máxima). Achado só no gate
visual: os botões `[bloco]` (VD/Tenacidade/Defesa) ficavam com hover **invisível** — a superfície
do próprio card já é `--surface-2`, a mesma cor do `dim` de hover da variante `secundario` — corrigido
com um contorno (`outline`) em vez de preenchimento, único pro modificador `--bloco`. Convergência
de identidade aceita conscientemente: cor de repouso de campos que eram `--text-dim`/`--text-mute`
(ex. `ficha-ident__contrato`, `ficha-resistencia__valor`, o campo "máximo" de `barra-recurso`)
passou a `--text` (o `secundario` do primitivo) — ganho de legibilidade, perda de hierarquia
tipográfica sutil; nenhuma queixa esperada, mas é a mudança visual mais visível do corte. Achado
incidental corrigido como efeito colateral (não uma correção deliberada à parte): Cadência/Turnos
por Rodada da Criatura, que antes podiam mostrar botão de exibição E campo de edição
simultaneamente (estrutura `@if`/`@else` com uma condição solta fora do par), viraram XOR limpo ao
adotar o primitivo. `ficha-flutuante` (`modules/encontro/`) migrou pra hospedar seu conteúdo dentro
de `app-painel-flutuante` (ui-17) — arraste, posição, empilhamento de z-index, minimizar e focus-
trap vieram de graça; só redimensionar por arraste e maximizar continuam do consumidor, mesmo
padrão de `painel-flutuante`/`caderno-flutuante`. Posição da ficha agora persiste em
`localStorage` entre reloads (decisão do autor — antes não persistia); pro mestre isso é invisível
na prática, porque `abrir()` sempre reposiciona pra geometria ampla (`GEOMETRIA_INICIAL_FICHA_
FLUTUANTE_MESTRE`) quando a janela estava fechada, como já fazia antes da migração. Efeito
colateral aceito conscientemente (não pedido explícito, mas inerente a adotar o primitivo): no
mobile, minimizar deixou de fechar a ficha (armadilha de UX pré-`ui-17`, já resolvida pro gatilho
padronizado) — agora minimizar/restaurar funciona igual aos outros três consumidores. Testes:
`frontend` 1644/1644 (suíte completa; a falha ocasional isolada de
`painel-flutuante.component.spec.ts` por vazamento de `window.innerWidth` entre specs é conhecida,
não reproduz sozinha, não relacionada a este diff); lint sem erro novo; build limpo (aviso de
budget conhecido, `P-004`). Verificação ao vivo (Postgres + backend + frontend reais, cenário via
REST cru — usuário/campanha/ficha de Agente/ficha de Criatura/encontro criados e depois removidos)
em `1920×1080`/`360×800`: exibição, hover, clique→edição, `Enter`/`Escape`→confirma/cancela em
Agente e Criatura; arraste, redimensionar, minimizar, restaurar, maximizar, restaurar tamanho,
fechar, reabrir (mesma geometria), abrir junto do Caderno (z-index correto ao focar cada um),
Escape fecha com foco preso dentro da janela, mobile full-sheet da ficha e minimizar/restaurar no
mobile — todos conferidos, sem regressão pendente.

**`m8-07-espectador-painel-jogadores` concluída** (spec em `docs/specs/done/`): Painel do
espectador ganhou uma grade com o painel de jogadores da campanha — um cartão por agente
(`JOGADOR`) não oculto, com avatar quadrado 96×96 à esquerda, dono/nome/classe, Vida/Energia lado a
lado, Def/Esq/Blo/Con abreviados e faixa "Última rolagem" (com tempo relativo) no rodapé, mesmo
layout **horizontal** do análogo `.detalhe__ficha-card` (corrigido de uma primeira versão vertical
após feedback visual do autor) — ao lado do histórico de rolagens que já existia (layout de 2
colunas, `--largura-painel-lateral`). Backend: `CampanhaPainelEspectadorDto` ganhou
`fichas`/`membros`, alimentados por `FichaService.listarFichasParaEspectador` (novo — reusa
`listarPorCampanha` e filtra `tipo === JOGADOR && !oculta` em memória, nunca a matriz de
visibilidade por dono de `listarFichas`/`listarFichasParaAlvo`, porque o espectador não possui
ficha nenhuma) e `CampanhaRepository.listarMembros` (mesmo padrão de `recuperarPreviaJogador`, só
para o nome do dono). Frontend: novo componente `EspectadorFichaCard`, reusando
`agruparFichasPorMembro`/`ordenarMembros` (`campanha-equipe.util.ts`, m8-04) para montar a grade.
"Última rolagem" é derivada no cliente do feed já paginado (primeira ocorrência do `fichaId`),
nunca uma consulta nova. Crítico usa as marcas do resultado recebido para mostrar o ícone
antes da rolagem e brilho canônico na cor da ficha, sem selo/texto visível; nome longo
elide, ícone e total permanecem. [Verificação](../specs/done/ultima-rolagem-indicador-critico/verificacao.md).
Testes: `shared` 744/744, `backend` 551/551 (13 novos), `frontend`
1631/1631 (18 novos); lint sem erro novo nos três workspaces; build limpo (frontend com o aviso de
budget conhecido, `P-004`). Verificação ao vivo (Postgres + backend + frontend reais, cenário via
REST cru) em `1920×1080`/`960×1080`/`360×800`: ficha oculta nunca apareceu, nome do dono resolvido
por `usuarioId`, "Nenhuma rolagem carregada ainda" onde esperado, e paridade byte a byte entre
espectador real e mestre em prévia confirmada tanto via REST quanto visualmente. Achado só na
verificação ao vivo, corrigido antes do fecho: o avatar 128×128 nasceu como faixa esticada (não um
quadrado) por causa de `width:100%` + `aspect-ratio` + `max-height` não produzirem um quadrado
quando a largura do card excede o lado desejado.

**`P-062`/`P-052` fechados (2026-09-06):** `gerar-openapi-contratos.ts` normaliza `\r\n`→`\n` nas
descrições extraídas de JSDoc antes de serializar — o diff espúrio de CRLF em checkout Windows some
(o diff residual de descrições de campo desatualizadas na fonte é causa independente, registrada
agora como `P-063`). `painel-encontro.page` (Iniciativa) passou a consumir `app-cartao` nos 3
estados; o 3º (combate aberto) precisava de cabeçalho sem caixa, então `app-cartao` ganhou
`[semCaixa]`. Suíte completa do frontend depois da mudança no primitivo: 1632/1632.

**`P-053`/`P-054` fechados (2026-09-06, mesma sessão):** os três modais de campanha (Vincular,
Duplicar, Acesso de visualização) pararam de projetar um segundo cabeçalho/rodapé dentro de
`app-modal` — passaram a usar `[titulo]` (já correto) + `[modalIcone]`/`[modalAcoes]`, como
`confirmacao.component` já fazia. As 5 telas de Simulação (Agente, Novo Agente, Patente, Descanso,
Compras) adotaram `app-stat` no lugar de `.agente-stat`/`.calc-stat`; o primitivo ganhou 3
ampliações decididas pelo autor antes de implementar — `[tamanho]="hero"` (30px), `[statInfo]`
(ícone no rótulo) e `[pulso]` (pulso de escala interno, sem `ElementRef` externo da página). Um 5º
stat (`compras-venda-total`, fundo preenchido) não tem variante equivalente e ficou local —
`P-064`. Suíte completa do frontend depois das duas mudanças: 1635/1635.

**`P-055`/`P-056` fechados (2026-09-06, mesma sessão):** 15 ocorrências de `<p class="…__vazio">`/
`<li class="…__vazio">` locais (iniciativa, seletor de combatentes, log de encontro, listas de
habilidade/ataque/resistência de criatura, habilidades/inventário/sanidade/presets/combos da
ficha, e os dois `@empty` de grade — seletor de habilidade e loja de equipamento) migraram para
`app-estado-vazio tamanho="compacto"` (decisão do autor: manter a moldura tracejada, só reduzir o
padding). Caderno, Leitor de Documentos e Inventário da ficha (nas versões completa e "só ícone")
pararam de reimplementar cada um seu próprio grupo `role="group"`/`aria-pressed` — passaram a usar
o novo `app-segmentado`/`app-segmentado-item`, com a identidade pill (fundo `--surface-2`, item
ativo `--accent-dim` + `box-shadow` interno) que Caderno e Leitor já usavam byte a byte antes
(decisão do autor); Inventário mudou de aparência (era um bloco preenchido copiado das abas do
Status) para casar com o par. Suíte completa do frontend depois das duas mudanças: 1640/1640; lint
sem erro novo; build limpo (aviso de budget conhecido, `P-004`).

**Painéis laterais: vão real contra o conteúdo no desktop concluído** (relato ao vivo do autor,
sem spec própria — duas faixas brancas marcadas em captura de `Campanha do Matheus`/`Sentinela
Matheus`): `detalhe.page.scss`, `visualizar.page.scss` e `painel-encontro.page.scss` trocaram
`width: calc(100vw - var(--largura-painel-lateral) - (var(--space-20) * 2))` por `width: auto` no
estado `--lateral-aberta`. A conta em `vw` ignorava o padding de `.conteudo`
(`layout.component.scss`) e sobre-restringia a equação do box model, descartando o valor de
`margin-right` (CSS 2.1 §10.3.3) — o painel encostava no conteúdo sem vão nenhum, medido ao vivo em
`1420px` para os dois (histórico e inventário, `1920×1080`). Com `width: auto`, o navegador resolve
a largura a partir das duas margens, e o vão passou a 40px dos dois lados (conteúdo↔painel e
conteúdo↔borda esquerda) em `1920×1080`/`960×1080`, confirmado ao vivo em `CampanhaDetalhe`
(histórico e inventário) e em `Iniciativa` (histórico, combate em andamento); `360×800` não muda
(painel full-bleed por desenho). Reaproveitada a sessão para reconfirmar ao vivo as quatro specs
móveis abaixo (nenhuma regressão encontrada). Suíte frontend 1553/1553, lint sem erros (15.329 avisos históricos), build
passou com os avisos de budget conhecidos (`P-004`).

**`acervo-fichas-mobile-margem-conteudo` concluída** (spec em `docs/specs/done/`): o acervo de
fichas não limita mais a área útil a 80vw no mobile. Em `360×800`, `.acervo` passou de 288px para
326px de largura, zerando a margem adicional de 19px por lado e preservando o padding canônico da
rota; cartões, ações e filtro ficaram sem corte ou overflow. Em `960×1080` e `1920×1080`, a regra
desktop de 80vw permaneceu centralizada. Teste focado 24/24 e suíte frontend 1553/1553; lint sem
erros (15.329 avisos históricos) e build passaram com os avisos de budget conhecidos (`P-004`).

**`ficha-completa-mobile-margem-conteudo` concluída** (spec em `docs/specs/done/`): a rota de
ficha completa não conserva mais os 7,5vw desktop no mobile; em `360×800`, o contêiner passou de
x=39–365 (27px de margem em cada lado) para x=12–338, com margem computada em 0px e sem overflow.
As sete seções móveis (Agente, Informações, Inventário, Habilidades, Rolagens, Extras e História)
foram percorridas sem corte. Em `960×1080` e `1920×1080`, a composição desktop preservou as
margens de 72px e 144px. Teste focado 56/56 e suíte frontend 1553/1553; lint sem erros (15.329
avisos históricos) e build passaram com os avisos de budget conhecidos (`P-004`).

**`campanha-mobile-margem-conteudo` concluída** (spec em `docs/specs/done/`): `.detalhe` não herda
mais a margem de 7,5vw em telas até 560px; jogador e mestre passam a começar no padding canônico
da rota, sem deslocamento/corte lateral. Em `360×800`, a margem computada foi de 27px para 0px nas
duas visões; `960×1080` e `1920×1080` preservaram a margem desktop e nenhuma das três larguras teve
overflow horizontal. A navegação móvel de jogador também foi percorrida de Agente a Rolagens.
Testes focados 118/118 e suíte frontend 1553/1553; lint sem erros (15.329 avisos históricos) e
build passou com os avisos conhecidos de budget (`P-004`).

**`campanha-jogador-mobile-abas-isoladas` concluída** (spec em `docs/specs/done/`): a barra móvel
da ficha compacta agora separa o destino externo **Rolagens** das abas internas. Na campanha, o
painel externo só aparece no destino Rolagens e a coluna Status fica invisível nesse recorte; em
Agente, Informações, Inventário e Habilidades, Rolagens não vaza. Mudar a ficha exibida restaura
Agente. Desktop mantém a composição Equipe → Rolagens → Sessão. Testes focados 285/285 e suíte
frontend 1553/1553; lint sem erros (avisos históricos) e build passaram. Inspeção real com
`Campanha do Matheus` em `1920×1080` e `360×800` confirmou uma superfície por destino, sem
overflow horizontal.

**Painéis laterais: exclusão mútua e colapso de grade proporcional concluído** (relato ao vivo do
autor, duas rodadas, sem spec própria): `HistoricoRolagensSidebar`/`InventarioEsquadraoSidebar`
passaram a reagir a `aberto()` num único `effect()`, então fechar um pelo `[(aberto)]` do outro
agora desmonta de verdade (antes o painel forçado a fechar ficava preso renderizado por baixo do
que abriu depois). `tema/_breakpoints.scss` ganhou `bp.tablet-lateral-aberta`/`bp.mobile-lateral-
aberta` (limiares normais + reserva máxima do painel, 540px): `detalhe.page.scss`/`painel-
encontro.page.scss` os usam para colapsar a grade só quando a largura que sobrou já é estreita de
verdade — a 1ª tentativa colapsava sempre que um painel estava aberto, mesmo com espaço de sobra
("ficou em linha" num desktop cheio, regressão relatada e corrigida na mesma rodada). `Ficha
Visualizacao`/`CriaturaVisualizacao` ganharam um input `apertado` novo, alimentado pelo
`historicoSidebarAberto()` da própria página, disparando o mesmo colapso que `bp.tablet` já fazia
na grade de 3 colunas Identidade/Atributos/Status. Suíte frontend completa 1549/1549, build
passou. Inspeção ao vivo com dados reais (ficha/criatura criadas via API) em `1920×1080`,
`1400×900` e `960×1080`: grades preservam colunas com espaço de sobra e colapsam só quando
squeezadas de verdade; a troca de painel visível ao alternar também foi reconfirmada. `P-045`
fechado. Ainda aberto, sem relação com os painéis laterais: `P-044` (sobreposição pré-existente da
topbar em `~960px`).

**`painel-lateral-transicao-fluida` concluída** (spec em `docs/specs/done/`, commit `1d397b5`):
histórico e inventário preservam a superfície por `260ms` ao fechar e deslizam para fora enquanto
campanha, ficha de jogador, ficha de criatura e Iniciativa devolvem a largura reservada. A mesma
curva de animação mantém o painel à direita do conteúdo durante a saída, e reabrir antes do fim
anula a remoção agendada. `prefers-reduced-motion` continua sem movimento perceptível. A expressão
das rolagens rápidas de atributo permanece propositalmente ausente do histórico: o rótulo do
atributo é persistido e a fórmula só é mostrada na bandeja. Testes focados 10/10, suíte frontend
1549/1549, lint sem erros e build passaram. Inspeção real em `1920×1080`/`960×1080`/`360×800`
confirmou topbar em 52px, painel abaixo dela e ausência de sobreposição na abertura e no retorno.

**`painel-lateral-abaixo-topbar-e-contexto-historico` concluída** (spec em `docs/specs/done/`,
commit `aa5fa82`): `--altura-topbar` é o token que alinha a barra institucional com os painéis
laterais. Histórico e inventário abrem a partir do fim da barra, sem pintura, sombra ou backdrop
acima dela; no mobile eles mantêm largura total somente na área restante. O histórico usa
“Histórico de Rolagens da Campanha” no detalhe e na Iniciativa, e “Histórico de Rolagens da
Ficha” nas duas visualizações de ficha, também nos nomes acessíveis e dicas. Testes focados 9/9,
suíte frontend 1548/1548, lint sem erros novos e build passaram. Inspeção real em
`1920×1080`/`960×1080`/`360×800`: topbar com 52px permaneceu acionável, painel/fundo começaram
em 52px e o título contextual coube integralmente no mobile.

**`fix-paineis-flutuantes-corpo-flex` concluída** (spec em `docs/specs/done/`, ainda sem commit):
o corpo projetado por `app-painel-flutuante` agora é uma coluna flexível. O `CadernoFlutuante`, que
projeta escopo, busca e `.caderno__corpo` diretamente nela, volta a expandir lista e editor até a
base da janela, em vez de deixar a maior parte do painel vazia. Filhos naturalmente compactos,
como a calculadora, preservam sua altura porque não recebem `flex: 1`. Testes focados, suíte
frontend completa (1510/1510) e inspeção real no tamanho compacto do relato, `1920×1080` e
`360×800` passaram; build de produção também passou e lint terminou sem erros (mantém os avisos
históricos do repositório).

**Leitor legado removido na M10-11.** As correções históricas de altura e
abertura continuam registradas nas respectivas specs em `done/`; o leitor
atual é `modules/regras/`, publicado a partir de Markdown/JSON.

**`fix-coluna-vitalidade-energia` concluída** (commit `306a971`, spec em `docs/specs/done/`): a
grade do bloco Vida/Energia da ficha passou a se ajustar pela largura disponível da própria coluna,
em vez do viewport. Com menos de espaço para duas barras completas, Energia reflui para a linha
seguinte e os steppers continuam integralmente dentro do cartão. Teste focado e build de produção
passaram; lint sem erro novo (somente avisos preexistentes). Verificação ao vivo em `1920×1080` e
`360×800`: `scrollWidth` ficou igual à largura do bloco nos dois casos, sem overflow horizontal.

**`ui-12-tokens-semanticos-de-estado` concluída** (commit `4529cd8`, spec em `docs/specs/done/`):
`--erro`/`--accent-press` desacoplam erro e a severidade `perigo` do `--accent` trocável pelo
usuário; testes focados 36/36, build e lint limpos, verificação visual em
`1920×1080`/`360×800`. Registrou `P-043` (`PROBLEMS.md`), defeito pré-existente exposto durante o
gate, sem relação com o diff de tokens/SCSS.

**`ui-13-chip-com-severidade` concluída** (spec em `docs/specs/done/`, ainda sem commit): `app-chip`
ganhou `[severidade]`/`[tom]` e slot de ícone; as cinco cópias locais da mesma receita
(`indicador-tempo-real`, `historico-rolagens__privada`, `bandeja__visibilidade--privada`,
`combatente__condicao`, `combatente__etiqueta--ameaca`) migraram para o primitivo e perderam a
identidade BEM local. `--radius-selo` promovido a token; `DESIGN.md` documenta as quatro
severidades e a escolha entre chip de rótulo e chip de severidade. Testes focados 33/33, suíte
completa 1462/1463 (única falha é `P-043`, preexistente, sem relação com este diff), lint sem erro
novo, verificação visual em `1920×1080`/`360×800` nos quatro consumidores.

**`swagger-documentacao-api` concluída** (spec em `docs/specs/done/`, ainda sem commit): o
backend expõe Swagger UI em `/api/docs` e JSON OpenAPI em `/api/docs-json`. Uma ponte gerada a
partir dos DTOs públicos e das controllers preserva as interfaces de `shared` como fonte de
verdade, documenta os 87 pares REST atuais com JWT/envelopes/erros e protege deriva por teste.
`npm run openapi:gerar-contratos --workspace=backend` deve acompanhar toda alteração de endpoint
ou DTO público. Testes backend 476/476, build limpo e lint sem erros novos; ver `HISTORY.md`.

**`ui-14-estados-de-lista-vazio-e-esqueleto` concluída** (spec em `docs/specs/done/`): dois
primitivos novos em `shared/ui/` — `app-estado-vazio` (ícone opcional + título mono + linha de
apoio + ação projetada opcional, borda tracejada `--border-strong`, mesmo componente para vazio de
verdade e vazio por filtro) e `app-esqueleto` (bloco `--surface-2` pulsante, identidade só; o
consumidor dimensiona pela própria classe BEM, mesma composição de `app-botao`). Adotados em
**cinco** consumidores (a spec citava quatro; "inventário" resolveu ambíguo entre o do esquadrão e
o da ficha — decisão do autor: os dois): `HistoricoRolagensSidebar` (esqueleto novo — antes só
texto "Carregando…" — e estado vazio), `FichaAcervo`, `CampanhaLista` (as duas já tinham esqueleto/
vazio ad-hoc com `.esqueleto-bloco`/`@keyframes esqueleto-pulso` copiados por página, apagados),
`InventarioEsquadrao` e `FichaInventario` (as duas só tinham vazio — nenhuma carrega
assincronamente depois do primeiro paint, então não ganharam esqueleto). `DESIGN.md` documenta a
escolha entre `app-esqueleto` (lista com geometria conhecida) e a linha `.carregando-global` já
existente (2px no topo, navegação/requisição global sem geometria pra antecipar). Testes focados
41/41 (13 dos dois primitivos novos + 4 do histórico + os já existentes ajustados), suíte completa
frontend 1470/1471 (única falha é `P-043`, preexistente, sem relação com este diff), lint sem erro
novo. Verificação visual ao vivo (Postgres + backend + frontend reais) em `1920×1080`/`360×800`,
estados vazio/carregando/preenchido dos cinco consumidores (carregando via `page.route()` com
atraso, preenchido via mock de payload nos dois casos onde montar o dado real — rolagem/item de
esquadrão — seria desproporcional ao risco; vazio sempre real) — nenhum overflow, dashed border
visível nos dois viewports, `prefers-reduced-motion: reduce` confirmado zerando a animação do
esqueleto (`getComputedStyle().animationName === 'none'`).

**`ui-15-confirmacao-destrutiva` concluída** (spec em `docs/specs/done/`, ainda sem commit): a
spec original (herdada da auditoria) foi corrigida antes de implementar — "sair da campanha" não
existia como ação do jogador, e dois dos quatro fluxos citados não tinham confirmação nenhuma, não
uma cópia duplicada dela (ver spec para o detalhe). `app-modal` ganhou os slots `[modalIcone]`
(cabeçalho) e `[modalAcoes]` (rodapé, régua acima, some por completo via `:empty` quando vazio).
Novo primitivo `app-confirmacao` (`ConfirmacaoService.confirmar(...): Promise<boolean>` + um único
`<app-confirmacao />` no `layout`, mesmo padrão de singleton de `Notificacoes`) substitui os três
padrões concorrentes que o produto praticava: modal ad-hoc duplicado (excluir ficha, em
`acervo.page` e `detalhe.page`), área inline `role="alertdialog"` (excluir campanha, remover
membro) e nenhuma confirmação (encerrar combate, remover combatente — ganharam confirmação pela
primeira vez). Achado ao vivo: os quatro diálogos existentes confirmavam com `variante="primario"`
mesmo sendo destrutivos — nenhum usava a `variante="perigo"` que `app-botao` já tinha; os cinco
call sites migrados agora usam `perigo` (default do serviço) e ganharam alvo de toque de 44px no
mobile (`app-botao` não define tamanho por conta própria — a régua seguiu o padrão de
`ReceberDanoDialog`, o outro consumidor de `app-modal` com esse rodapé). `DESIGN.md` documenta o
primitivo e a regra de quando escrever "Esta ação não pode ser desfeita." (só quando não há
alternativa de fato). Testes focados 12/12 nos dois arquivos novos (`confirmacao.service.spec.ts`,
`confirmacao.component.spec.ts`) + consumidores ajustados, suíte completa frontend 1487/1487, lint
sem erro novo. Verificação visual ao vivo (Postgres local + backend + frontend reais, sem Docker
disponível no ambiente) em `1920×1080`/`360×800`, nos cinco fluxos migrados — ordem dos botões,
severidade, ícone, negrito da entidade e alvo de toque conferidos; achado e corrigido durante o
próprio gate: os dois botões nasceram sem `gap` (elemento projetado único dentro do slot em vez de
cada botão marcado com `[modalAcoes]`) e sem tamanho (`app-botao` não herda um por padrão).

**`ui-16-barra-de-recurso-e-cartao-de-combatente` concluída** (spec em `docs/specs/done/`). A spec
herdada da auditoria foi corrigida antes de implementar (commit `9bdad49`): Sanidade não é um
recurso numérico (`sistema-v4.1.3.md` §Sanidade: "não é uma barra de valor convencional"), o
"painel do mestre" não tinha marcação própria de recurso (só embrulha `app-cartao-combatente`) e
`app-chip` nunca teve severidade `info`. Novo primitivo `app-barra-recurso`
(`shared/ui/barra-recurso/`) — rótulo + valor atual/máximo + trilho, cor fixa por recurso
(`--vida`/`--energy`) e alerta abaixo de 25% (`--warning`, vence a cor do recurso) — substitui três
desenhos divergentes: o HUD sticky mobile da ficha, o bloco de vitalidade desktop da mesma ficha
(edição por clique preservada via `[editavel]`, com `[maximoEditavel]` para a base armazenada
quando o máximo exibido já soma bônus de amplificador) e o cartão de combatente, que não tinha
trilho algum (Vida/Energia eram texto puro). `criatura-visualizacao` ficou de fora (m4-04b, fora de
escopo de revisões de tema). O recuo do estado "já agiu" trocou de `opacity: .62` no cartão inteiro
para recuo pela moldura (retrato a 0,55; números e barras seguem em contraste cheio — confirmado ao
vivo: brilho médio do retrato caiu de 43,9 para 36,7 entre "ativo" e "agiu", brilho dos números de
Vida/Energia ficou estável, 35,1 → 35,6). A precedência entre `--ativo`/`--agiu`/`--morrendo` virou
decisão registrada (`DESIGN.md`): `--morrendo` vence `--ativo` no fundo/borda do cartão — mesma
prioridade que a etiqueta de texto já usava —, `--agiu` só mexe em opacidade do retrato e por isso
soma sem conflito com `--morrendo`. A Cadência virou `<app-chip severidade="secundario">` ao lado
da origem, em vez de sufixo concatenado na mesma string. Testes focados nos arquivos alterados
173/173 (`barra-recurso`, `cartao-combatente`, `ficha-visualizacao`), suíte completa frontend
1495/1495, lint sem erro novo (só os avisos preexistentes de aspas, repositório inteiro). Verificação
visual ao vivo (Postgres local nativo + backend + frontend reais, Docker bloqueado pela política de
rede do ambiente) em `1920×1080`/`360×800`: HUD mobile, bloco de vitalidade desktop (edição,
dica de progressão via tooltip), painel de Iniciativa nos dois viewports, com um combatente
`ativo+morrendo`, o mesmo depois de `agiu+morrendo`, uma criatura de Cadência 2 abaixo de 25% de
Vida (chip + trilho em alerta) e steppers mobile medidos em 44×44px. A spec cravava dois riscos
como "validar em sessão real antes de fechar" (legibilidade do recuo e a escolha `--morrendo` >
`--ativo`) que uma sessão de agente sozinha não resolve; o autor (mthhenri) revisou as capturas —
inclusive o par antes/depois de avançar o turno com o mesmo combatente `ativo+morrendo` →
`agiu+morrendo` — e aprovou.

**`ui-17-painel-flutuante` concluída** (spec em `docs/specs/done/`) — a última da série de tasks
derivadas da auditoria visual. Novo primitivo `app-painel-flutuante` (`shared/ui/painel-flutuante/`)
absorve arraste, posição (persistida em `localStorage` por `[id]`), empilhamento de z-index,
minimizar (idem persistido — novo pros três; nenhum media isso antes) e fechar — os cinco
comportamentos que `CalculadoraFlutuante`, `CadernoFlutuante` e `LeitorDocumentos` reimplementavam
cada um à sua maneira, inclusive um defeito real só visível ao unificar (o z-index fixo da
calculadora, 66, nunca vencia a faixa dinâmica dos outros dois, 1200+). Redimensionar e maximizar
continuam do consumidor (fora de escopo da spec); o primitivo expõe `obterElemento()`/
`moverPara()`/`obterPosicaoAtual()` pra quem precisa. A janela some com `[hidden]`, não `@if`, ao
minimizar, preservando o estado dos consumidores; o leitor legado foi removido na M10-11. Prende o foco (`Tab`/`Shift+Tab` só circulam dentro da janela) e fecha por `Escape` —
nenhum dos três fazia os dois juntos antes. `CadernoFlutuanteEstado` perdeu `minimizado` e `x`/`y`
de `geometria` (renomeada `tamanho`); `LeitorDocumentosEstado` perdeu `recolhido` e `x`/`y` de
`geometria` (idem, `tamanho`) — os dois não sabem mais que o próprio utilitário pode estar
minimizado ou onde está na tela, o primitivo sabe sozinho. A lista de páginas vazia do caderno
("Nenhuma página ainda") migrou pra `app-estado-vazio` (`ui-14`); os outros dois `.caderno__vazio`
("Nada encontrado" da busca, "Selecione uma página" do editor) ficaram como estavam — não são o
mesmo tipo de vazio que a spec pediu. `DESIGN.md` ganhou a seção "Painel flutuante, modal e painel
lateral" com a régua prática de quando usar cada um. Testes focados 80/80, suíte completa frontend
1506/1506, lint sem erro novo, build de produção limpo. Verificação visual ao vivo (Postgres nativo
— Docker indisponível no ambiente) em `1920×1080`/`360×800`: os três utilitários em normal/
minimizado/fechado, vazio do caderno, foco preso por 12 `Tab`s, `Escape` fechando com foco
devolvido ao gatilho, arraste real, z-index correto entre os três, e posição+minimizado
sobrevivendo a um `reload()` de verdade (`localStorage` conferido, painel reaberto na posição
exata); achado e corrigido durante o próprio gate — o cabeçalho completo (marca "//" + régua)
truncava o título "Calculadora" no popup compacto de 280px, mais no mobile (botões de 44px); agora
o popup compacto esconde marca/régua, mantendo só o essencial.

**`ui-28-primitivo-botao-icone-shared-campanha` concluída** (spec em `docs/specs/done/`, 1/5 da
série que fecha `P-048`): `app-botao-icone` ganhou seletor `button[app-botao-icone], a[app-botao-icone]`
(aceita âncora) e o tamanho `mini` (16px, sem borda — ícone inline dentro de outro controle, ex.
dadinho de um pill de rolagem), documentado em `DESIGN.md`. Adotado em `shared/`
(`bandeja-dados`, `configuracoes-tema`, `inventario-esquadrao-sidebar`, `notificacao`, `layout`) e
`modules/campanha` (`detalhe.page`, `espectador.page`, `previa-jogador.page`,
`inventario-esquadrao`), removendo CSS de identidade duplicado — inclui os 5 controles originais
do `P-048`. Exceção descoberta na implementação: os gatilhos `utilitario-flutuante` (calculadora,
histórico de rolagens, inventário) são um botão de ação flutuante `position: fixed` já
compartilhado por 6 consumidores, papel diferente do primitivo — ficam de fora, documentado no
`INDEX` da série. Suíte completa frontend 1603/1603, lint sem erro novo. Gate visual ao vivo
(Postgres nativo, Docker indisponível) em `1920×1080`/`360×800` no detalhe da campanha e no
inventário de esquadrão, comparado com o análogo já aprovado (`.detalhe__copiar`/`.modal__fechar`).
`ui-29` (encontro), `ui-30` (ficha), `ui-31` (criatura) e `ui-32` (simulação/usuário) fecharam a
série depois — ver adiante; `P-048` está resolvido e não consta mais em `PROBLEMS.md`.

**`ui-29-adocao-botao-icone-encontro` concluída** (spec em `docs/specs/done/`, 2/5 da série que
fecha `P-048`): `modules/encontro` adota `app-botao`/`app-botao-icone` — `cartao-combatente`
(abrir-ficha, rolar-avulso, receber-dano, remover, "remover imagem" → ícone; "Ajustar/Fechar" →
texto), `log-encontro` (ações de rodada + gatilho mobile), `rolagem-avulso` (fechar + visibilidade)
e `painel-encontro.page` (voltar, histórico, "Minha ficha" — a maioria dos botões da página já
usava `app-botao` antes desta tarefa). Achado fora do escopo listado: os três botões de janela
(minimizar/maximizar/fechar) de `ficha-flutuante.component`, sem classe própria — migrados para
`app-botao-icone`; ao investigá-los, descobriu-se que `ficha-flutuante` reimplementa à mão a mesma
mecânica de `app-painel-flutuante` (ui-17), já compartilhada por três outros consumidores —
registrado como `P-058`, fora do escopo desta série. Suíte do módulo 126/126, lint sem erro novo.
Gate visual ao vivo (Postgres nativo) em `1920×1080`/`360×800`, mestre e jogador: um combatente
avulso nasce não revelado para o jogador, satisfazendo o par revelado/não-revelado sem precisar de
uma ficha de criatura completa.

**`ui-30-adocao-botao-icone-ficha` concluída** (spec em `docs/specs/done/`, 3/5 da série que fecha
`P-048`, a maior): 12 arquivos do lado não-criatura de `modules/ficha` (+ `guia-equipamento-loja`,
`guia-formula`, `pagina-caderno/caderno-flutuante`) adotam `app-botao`/`app-botao-icone` — detalhe
completo por arquivo em `HISTORY.md`. Dois desvios do texto da spec a favor do código real
(`.sanidade__add` e `.ficha-hud__vitais` foram para `app-botao`, não `app-botao-icone` — ambos têm
estado com texto/conteúdo rico incompatível com a caixa fixa do primitivo de ícone). Achado que
virou decisão do autor (via pergunta, não escolha unilateral): `app-botao-icone` ganhou o input
`[redondo]` (raio 50%) para os selos circulares de avatar/informação
(`ficha-ident__avatar-enquadrar`/`-remover`, `ficha-mini__info`), que a caixa de raio padrão do
primitivo quebraria. Suíte focada 38 arquivos/868 testes, lint sem erro novo. Gate visual ao vivo
em `1920×1080`/`360×800` cobrindo Habilidades, Rolagens (+ guia de fórmula), Inventário, Sanidade,
"Receber dano" e os dois selos `[redondo]` com um avatar de teste enviado de propósito (circulares,
confirmados); `ficha-combos` (componente sem rota/consumidor no app hoje) e
`guia-equipamento-loja` (só na etapa 7/8 do guia de criação) não puderam ser abertos ao vivo —
migrados conforme a spec e cobertos pela suíte própria, reusando padrões (`mini`/`compacto`) já
confirmados ao vivo em outros arquivos desta mesma task. `ui-31`/`ui-32` fecharam a série depois —
ver adiante.

**`ui-31-adocao-botao-icone-criatura` concluída** (spec em `docs/specs/done/`, 4/5 da série que
fecha `P-048`): lado Criatura/NPC de `modules/ficha` adota `app-botao`/`app-botao-icone` —
`criatura-ataque-lista` (cabeçalho editar/adicionar, ×3 rolar Teste/Dano/Crítico, ações
editar/confirmar/cancelar/remover por item), `criatura-habilidade-lista` e
`criatura-resistencia-lista` (mesmo padrão cabeçalho + ações por item),
`criatura-visualizacao` (`avatar-enquadrar`/`-remover` com `[redondo]`, `receber-dano`,
`atributo-rolar` em `mini`, `info-acao` de Regeneração, `ficha-rolagem-oculta` com texto),
`criar.page`/`criar-criatura.page` (`guia__sair`, `guia__formacao-remover` ×4,
`guia__resumo-abrir`/`-toggle`/`-fechar`) e `visualizar.page`/`visualizar-criatura.page`
(`ficha-pagina__voltar`, `__menu-botao`, `__menu-item` ×3–4). `guia-equipamento-loja` já estava
migrado pela `ui-30`, sem trabalho adicional. Achado fora do escopo, registrado como `P-059`: um
botão "Remover" sem classe nenhuma em `criar.page.html` (vaga de habilidade escolhida) — invisível
a um levantamento por classe CSS. Suíte focada 8 arquivos/219 testes, lint sem erro novo. Gate
visual ao vivo em `1920×1080`/`360×800`: guia completo de agente e de criatura do zero até o
registro (incluindo `[Modo livre]` nos passos que aceitam, distribuição de Modificadores por cota
2/3/3/2 e o orçamento de Atributos fechado em pontos líquidos, não em saldo zero), visualização da
criatura criada com upload de avatar de teste (selos `[redondo]` confirmados), abas Ataques/
Habilidades/Resistências em modo de edição, e o dropdown de ações da página em ambos os
viewports — **achado só na verificação ao vivo**: o primeiro corte de `.guia__resumo-fechar`
removera `display: grid` junto com o resto da identidade, mas essa propriedade não duplicava o
primitivo — era o mecanismo que trocava `display: none` (estado fechado) por visível; sem ela o
botão de fechar o resumo no mobile ficava permanentemente invisível. Corrigido nos dois arquivos
(`criar.page.scss`/`criar-criatura.page.scss`) antes do fecho.

**`ui-32-adocao-botao-icone-simulacao-usuario` concluída** (spec em `docs/specs/done/`, 5/5 e
última da série — `P-048` fechado e removido de `PROBLEMS.md`; o `INDEX-adocao-total-botao-icone.md`
também moveu para `docs/specs/done/`): `modules/simulacao` e `modules/usuario` adotam
`app-botao`/`app-botao-icone` — `compras.page` (`compras-efeito__remover` ícone,
`compras-limpar` ×6 — item custom/importar/exportar/confirmar-esvaziar/cancelar/esvaziar —,
`compras-modificar`, `compras-porte`, `compras-efeito__adicionar`, todos `app-botao` puro exceto
o `__remover`), `patente.page` (`calc-stat__info`, ícone "ⓘ" circular com `[redondo]`, mesmo
padrão do selo de avatar da `ui-30`) e `gestao.page` (`gestao__limpar-filtros`,
`gestao__tipo-confirmar`/`-cancelar` ícones, `gestao__tipo` com texto). Um bloco `.gestao__tipo`
totalmente duplicado (mesmas propriedades repetidas em dois seletores idênticos, o segundo
superset do primeiro) foi consolidado num só ao tocar a classe para a migração. Achado fora do
escopo, registrado como `P-060`: o botão de mostrar/ocultar senha em `gestao.page` (`.gestao__senha
button`) tem identidade própria (posição absoluta, 44×44px) e não passa por `app-botao-icone`,
mesmo padrão que `perfil.page` já resolve com `perfil__olho` — não listado no entregável 3 da spec.
Suíte focada 3 arquivos/30 testes, suíte completa 117 arquivos/1604 testes, lint sem erro novo.
Gate visual ao vivo em `1920×1080`/`360×800`: Compras (toggle de item custom, adicionar item ao
carrinho, abrir painel Modificar, criar modificação custom com efeito adicionado/removido,
confirmação inline de remoção, modal Exportar), Patente (hover do ícone de informação do Limite de
Crédito) e Gestão de usuários — sessão admin promovida via `UPDATE usuario` local, já que a conta
admin fixa da migration usa senha pessoal do autor (login `senhor.contratados` não tem senha
conhecida em dev) — com o menu de trocar tipo aberto, `Confirmar`/`Cancelar` do tipo pendente e
`Limpar filtros` em ambos os viewports. Observação sem ação (limitação resolvida depois — ver
`ui-29b-variante-botao-icone` em `HISTORY.md`, 2026-09-07): o ícone de confirmar tipo (sempre
preenchido em accent, sem variante equivalente em `app-botao-icone`) recebia o hover padrão do
primitivo (troca para contorno) em vez de manter o preenchimento — limitação do primitivo (que não
tinha variantes de cor, ao contrário de `app-botao`), não regressão desta task.

**`ui-24-ordem-dos-controles-do-painel-flutuante` concluída** (spec em `docs/specs/done/`): o slot
`[painelAcoesExtras]` do primitivo passou de antes de minimizar para entre minimizar e fechar. Assim,
os painéis com maximização (Caderno e Documentos) seguem `Minimizar → Maximizar/Restaurar → Fechar`
também no DOM e na navegação por teclado; sem ação extra, a sequência permanece `Minimizar → Fechar`.
Teste focado 14/14, suíte completa frontend 1521/1521 e build de produção limpo. Lint sem erros
novos, com 15.139 avisos preexistentes. Gate visual ao vivo em `1920×1080` e `360×800` conferiu a
janela de Documentos: ordem e densidade corretas no desktop; no mobile, onde maximizar não existe,
sem overflow horizontal.

**`ui-18-escala-de-espaco` concluída** (spec em `docs/specs/done/`): cinco degraus de espaço
congelados em `_tokens.scss` — `--space-4`/`--space-8`/`--space-12`/`--space-16`/`--space-20` —
fecham a última dimensão do tema sem escala (forma e tipografia já eram tokenizadas). Escopo real
(a nota "Fora de Escopo" da spec confirma `shared/ui` inteiro, não só os quatro exemplos citados):
os 13 primitivos com `padding`/`gap`/`margin` literal — `stat`, `chip`, `campo`, `cartao`, `botao`,
`abas`/`aba`, `modal`, `confirmacao`, `notificacao`, `stepper`, `painel-flutuante`,
`barra-recurso`, `estado-vazio` — mais o item de `HistoricoRolagensSidebar`. Cada literal foi para
o degrau mais próximo (a maioria a ≤2px do valor anterior); duas exceções documentadas ficaram
fora da escala (comentário `// ui-18` no SCSS): o `1px` de compensação fina em
`chip--tom-contorno` e em `barra-recurso__entrada` (abaixo do primeiro degrau, arredondar mudaria
visivelmente um controle miniatura). O `32px` de `estado-vazio` virou `calc(var(--space-16) * 2)`
— exato, não arredondado. `DESIGN.md` documenta a escala e a regra: literal de espaço novo só com
justificativa no PR. Suíte completa frontend 1506/1506, lint sem erro novo. Verificação visual ao
vivo (Postgres nativo, Docker bloqueado pela rede do ambiente) em `1920×1080`/`360×800`: comparação
direta contra as capturas congeladas de `docs/design/examples/` confirmou pixel a pixel o mesmo
espaçamento de antes em `stat`/`chip`/`cartao`/`botao`/`barra-recurso`; `campo`, `modal`,
`painel-flutuante`, `estado-vazio`, `abas` e `stepper` exercitados ao vivo sem regressão.
`notificacao`/`confirmacao` isoladas e o item de histórico com dados reais não foram exercitados ao
vivo nesta rodada (mudança de uma linha cada, mesmo mecanismo já confirmado no resto).

**`ui-20-fila-de-notificacoes` concluída** (spec em `docs/specs/done/`): `app-notificacoes` ganhou
ícone por severidade (`check`/`olho`/`alerta`/`excluir`, sem glifo novo — `olho`/`excluir` sobraram
por eliminação para informação/erro), slot de ação opcional (`acao?: { rotulo, executar }` em
`NotificacaoService.notificar(...)`, renderizado como `app-botao` `estilo="link"` com `[variante]`
da própria severidade — `executarAcao` chama `executar()` e só depois `fechar(id)`, nunca ao
contrário) e barra de duração de 3px com pausa no hover (mesma receita da bandeja de dados,
`m3-22`), alimentada por `entrada.duracaoMs` (4 valores por severidade, não um número fixo no CSS
como a bandeja tem). Achado lateral: a barra da bandeja de dados não honra
`prefers-reduced-motion` — registrado como `PROBLEMS.md` P-019, não corrigido (fora do recorte).
`DESIGN.md` ganhou a seção "Fila de notificações" com a régua de quando uma ação de toast basta e
quando o caso precisa de `ConfirmacaoService`/`app-modal`. Suíte completa frontend 1516/1516 (8
testes novos), build e lint limpos. Verificação visual ao vivo (Postgres nativo) em
`1920×1080`/`360×800`: quatro severidades com e sem ação, hover pausando/restaurando a barra,
ativação da ação só por teclado, `prefers-reduced-motion` emulado confirmando a animação
desligada. Sem call site real usando `acao` ainda (o candidato natural,
`error-handler.interceptor.ts`, exigiria reenviar a requisição original — fora do escopo do
entregável) — verificado com uma notificação disparada manualmente, mesmo padrão que a guarda de
teclado da `ui-19` já usou sem consumidor real. Detalhe completo em `HISTORY.md`.

**`ui-21-chrome-da-topbar` concluída** (spec em `docs/specs/done/`): cinco ajustes na mesma barra
de 52px. Item ativo ganhou régua de 2px em `--accent` (`box-shadow` inset, sem tocar fundo/texto);
novo `TopbarContextoService` alimenta um slot mono entre a marca e a nav (`// <campanha ou
ficha>`), alimentado por `CampanhaDetalhe`/`FichaVisualizar`/`FichaVisualizarCriatura`/
`PainelEncontro`, oculto abaixo de 900px e ausente do DOM quando vazio; `app-indicador-tempo-real`
saiu das quatro páginas que o duplicavam e virou singleton no `Layout` — exigiu o novo signal
`TempoRealService.ativo` (`true` desde a 1ª `conectar()` até `desconectar()`) para não acender
"offline" em página nenhuma tiver aberto ficha/campanha ainda; dropdown de perfil fecha por
`Escape` com foco devolvido ao gatilho; `.config-modal` (segunda implementação de modal em
paralelo ao `app-modal` da `ui-02`) foi substituído pelo primitivo, com o botão "Fechar" no slot
`modalAcoes`. Testes focados 63/63 + 243/243 nas quatro páginas, suíte completa frontend
1537/1537, lint sem erros (15.214 avisos preexistentes), build limpo. Verificação visual ao vivo
em `1920×1080`/`360×800`: régua vermelha do item ativo, contexto vazio/preenchido, painel de tema
sem `.config-modal`, `Escape` fechando tema e dropdown de perfil, e o selo "Tempo real offline"
forçado via bloqueio de rede do `socket.io` (sem depender do socket real nem derrubar o backend
compartilhado) — apareceu certo nos dois viewports, sem overflow. Detalhe completo em
`HISTORY.md`.

**`ui-22-resultado-rolagem-compacto` concluída, com ajuste pós-revisão** (spec em
`docs/specs/done/`): `app-resultado-rolagem` ganhou `[compacto]` (total 22px, pool/grupos/legenda
numa linha só) — `HistoricoRolagensSidebar` passa `true` no único call site, cobrindo os dois
consumidores (painel lateral da ficha, feed da campanha; é o mesmo componente para os dois, não
existiam dois lugares separados); a bandeja (carta de 640px) fica na forma cheia. Dado descartado
pelo `kh`/`kl` ganhou `aria-label` (antes só opacidade + risco); a duração da barra da bandeja
passou a vir do serviço por custom property (`--bandeja-duracao`, sem literal solto no CSS); o
glow do crítico/chip de dano (`text-shadow` + `color-mix()`, três vezes calculado inline) virou
mixin em `frontend/src/styles/tema/_glow.scss` (espelhado em `docs/design/tema/`). A primeira
entrega ficou compacta demais na revisão do autor — rótulo fora da caixa, padding apertado; a
caixa (`--surface-2`/`--border`) migrou de `resultado-rolagem--compacto` para
`historico-rolagens__item` (agora envolve rótulo + rolagem, um cartão só) e os paddings
cresceram. Medido ao vivo com as mesmas 10 rolagens reais: 1864px → 843px (`2,2×`). Testado
contra as 27 formas de expressão da gramática de rolagem (grupos de dano, `kh`/`kl`/`cm`/`!`/`?`,
atributo como dado/escalado/offset, repetição `#N`, crítico, desvantagem intrínseca — detalhe em
`HISTORY.md`), 38 rolagens reais na mesma lista sem overflow. 3 POCs visuais gerados e enviados ao
autor para escolha (cartão/tira colorida/linha corrida); escolheu a **tira colorida**, pedindo
mais padding e a "curvinha" da topbar — `historico-rolagens__item` trocou `border-left` por
`box-shadow` inset + `border-radius`, a mesma receita do item ativo da topbar
(`layout.component.scss` `&--ativo`, ui-21) que faz a régua curvar nos cantos; a régua migrou de
embaixo (`inset 0 -2px 0`) para a lateral esquerda (`inset 2px 0 0`) num terceiro ajuste da mesma
revisão. Medido de novo: 780px pras mesmas 10 rolagens. Num quarto ajuste, os cards passaram a
exibir a expressão de dados usada (ex.: `2d6+3[Físico]`) como legenda discreta abaixo do rótulo
(mono, `--text-dim` a 75% de opacidade, 10px — mesmo tamanho do horário), **exceto** no teste de
Atributo direto (rótulo já é o nome do atributo). A fórmula nunca tinha sido persistida —
`RolagemRegistrarDto`/`RolagemInternoRegistrarDto`/`RolagemResumoDto` ganharam `formula: string |
null` (migration `0028`, coluna nova em `rolagem`); `FichaRolagemRegistroService.registrar()`
passou a repassá-la; as duas chamadas de teste de Atributo (ficha de jogador e criatura) passaram
a omiti-la deliberadamente nesse registro (a bandeja/toast continua mostrando, como sempre).
Testes focados 8/8, suíte completa frontend 1541/1542 (única falha,
`painel-flutuante.component.spec.ts`, não reproduz isolada nem tem relação com este diff), backend
476/476, shared 744/744, lint sem erro novo, build limpo (backend e frontend). Verificação visual
ao vivo (Postgres nativo) em `1920×1080`/`360×800`, painel da ficha e feed da campanha, com dados
reais gerados pela rolagem rápida (fórmula curta e uma longa com Composto) e teste de Força — sem
overflow horizontal em nenhum dos dois, legenda ausente exatamente onde deveria (Força, rolagens
pré-migration). Num quinto ajuste, o dado descartado por `kh`/`kl` (ou qualquer expressão que não
conta todos os dados do pool) trocou `text-decoration: line-through` por um risco na diagonal —
`&--descartado` ganhou `position: relative` + `::after` com `linear-gradient(to top right, …)` em
`currentColor` (a cor de tipo de dano por trás continua a mesma de sempre), `border-radius:
inherit` pra não vazar pelos cantos do chip. Verificado com `6d6kh3[Físico]` e
`8d10kl2cm2[Explosão]` em `1920×1080`/`360×800`, bandeja e histórico compacto — diagonal legível
nos dois tamanhos de chip, `cm`/glow do crítico intactos. Testes 6/6 do componente + 22/22 de
`historico-rolagens-sidebar`/`bandeja-dados` (sanity, só CSS mudou). Detalhe completo em
`HISTORY.md`.

**`m8-06-validacao-integrada` concluída** (spec em `docs/specs/done/`): sexta e última task do
módulo `m8-espectadores-campanha` — gate de integração, não produto novo. Cenário de 4 identidades
reais (mestre, jogador com ficha, jogador dono de uma ficha nunca compartilhada, espectador) contra
o backend de verdade via REST cru + `socket.io-client` cru (o próprio risco da spec: teste unitário
com service dublada não prova isolamento de dados entre contas). 30 verificações passaram — nenhum
bug de backend encontrado, `m8-01`…`m8-05` compõem corretamente: espectador nega `403` em toda
superfície de ficha/caderno/inventário/membros/convites e só lê a fatia `PUBLICA` do feed de
rolagem; sala de socket certa (nunca a cheia, nunca a de campanha alheia, nunca a de uma ficha);
recorte do NPC não revelado idêntico byte a byte entre jogador e espectador; prévia do mestre
idêntica à visão real do alvo (só os dois códigos de convite ausentes, diferença esperada). Dois
achados reais na verificação visual (`1920×1080`/`360×800`, cenário próprio com um jogador sem
ficha na campanha), os dois corrigidos: (1) o botão "Ver Iniciativa" (m8-05, nas duas páginas)
usava `app-botao` sem `[tamanho]` **e** sem a classe local de receita que todo outro botão dessa
densidade no projeto sempre teve — renderizava como texto solto colado no chip ao lado; corrigido
com `&__ver-iniciativa` (mesma receita de `&__preview-sair`) nos dois SCSS; (2)
`contratos-gerados.ts` nunca tinha sido regenerado depois que a `m8-05` acrescentou `encontroAtivo`
às duas projeções — corrigido rodando `npm run openapi:gerar-contratos`. Também corrigido 1 erro de
lint (`@typescript-eslint/require-await`) deixado pela `m8-05` em `campanha.gateway.spec.ts`.
Nenhum teste automatizado novo (mudança de escopo foi CSS + regeneração de contrato + 1 mock) —
`shared` 744/744, `backend` 540/540, `frontend` 1602/1602 inalterados, `npm run lint` limpo nos
três workspaces. Detalhe completo, os 30 pontos verificados e os viewports em `HISTORY.md`.

**`m8-05-visao-iniciativa-encontro` concluída** (spec em `docs/specs/done/`): quinta task do módulo
`m8-espectadores-campanha` — visão read-only da tela "Iniciativa" para `ESPECTADOR` e Prévia de
jogador, reusando a mesma composição/serviço/mapper do jogador (nunca uma segunda leitura do
encontro). Gap de backend encontrado na investigação: `EncontroService.montarEstadoParaUsuario`
chamava `FichaService.listarFichas` para qualquer não-mestre — e `listarFichas` sempre rejeita
`ESPECTADOR` (decisão de produto #4), então um espectador conectado no socket faria a montagem do
broadcast estourar exceção. Corrigido tratando `ESPECTADOR` como conjunto de fichas visíveis vazio,
sem chamar a service (o fato já é conhecido, não uma segunda consulta de permissão). Dois métodos
novos, `recuperarEncontroAtivoParaEspectador`/`recuperarEncontroAtivoParaAlvo`, devolvem o encontro
não-encerrado da campanha redigido — mas **sem depender da identidade de quem pediu**: o mestre em
prévia chamando com a própria identidade real receberia o estado sem redação nenhuma (branch
`MESTRE` de `montarEstadoParaUsuario`), então esses dois métodos ignoram o requisitante de propósito
e são chamados só por `CampanhaProjecaoService` (que já validou mestre-ou-espectador/mestre
requisitante antes). `CampanhaGateway.emitirEncontroAlterado` passou a buscar sockets também em
`campanha:<id>:espectador` (mesmo padrão de `emitirRolagemRegistrada`) — sem isso um espectador real
nunca receberia o evento, preso na sala errada desde a `m8-02`. Frontend: `IniciativaLeitura`
(`app-iniciativa-leitura`) reusa `CartaoCombatente`/`LogEncontro` sem outputs conectados
(`podeAjustar`/`ehMestre`/`emEdicao` nem são passados — ficam no `false` padrão dos próprios
primitivos); a derivação de apresentação de `painel-encontro.page.ts` (ordenação visual, "de quem é
a vez", colunas da grade) foi extraída para `encontro-leitura.util.ts` e a própria página do
jogador/mestre foi refatorada para consumi-la, em vez de manter uma cópia paralela. Gatilho "Ver
Iniciativa" (`app-modal`) aparecia em `espectador.page`/`previa-jogador.page` só quando
`encontroAtivo !== null` (hoje o espectador tem tela própria e a prévia de jogador abre o modal
pelo item "Iniciativa" da coluna de ações); `encontro:alterado` nunca é lido diretamente por essas duas páginas — só
dispara um refetch REST (`recuperarPainelEspectador`/`recuperarPreviaJogador`, ambos sempre
redigidos), porque o payload do socket carregaria o recorte de mestre para quem está conectado como
mestre de verdade. Achado só na verificação ao vivo: `app-cartao` sem `[cartaoIndice]` deixava uma
caixa vazia no cabeçalho — corrigido com `//`, igual a todo outro cartão do sistema. `shared`
744/744, `backend` 540/540 (12 novos), `frontend` 1620/1620 (18 novos: 9 do componente novo, 9 das
páginas), lint sem erro novo, nenhuma rota REST nova (campo embutido nos DTOs existentes, sem
regenerar `openapi:gerar-contratos`). Verificação ao vivo completa (Postgres nativo, backend+
frontend reais, `1920×1080`/`360×800`): espectador com encontro ativo vendo NPC não revelado (sem
identidade nenhuma) ao lado da ficha de Vera com carteirinha mas sem números; a mesma tela na Prévia
de Vera já mostrando os números da própria Vera (Vida/Energia/Defesa) e o NPC continuando oculto; o
mestre avançando o turno via REST em paralelo e o espectador recebendo a virada de turno/rodada sem
recarregar (sentinela sobrevivendo). Detalhe completo em `HISTORY.md`.

**`m8-04-preview-jogador-fidedigno` concluída** (spec em `docs/specs/done/`): quarta task do módulo
`m8-espectadores-campanha` — troca o antigo "Ver como jogador" (toggle local em `CampanhaDetalhe`
que carregava dados **como mestre**, só travando `pointer-events`) por uma prévia de verdade. Nova
rota `/campanhas/:id/previa/:usuarioAlvoId` (`CampanhaPreviaJogador`, `previaJogadorCampanhaGuard`)
reusa os componentes da visão de jogador (`FichaVisualizacao`/`FichaRolagensPainel`/
`InventarioEsquadrao`/`app-cartao`) sobre dados só da projeção do alvo — nunca do mestre. Backend:
`FichaService.recuperarFichaParaAlvo` (núcleo de `validarPermissaoVisualizacao` extraído para
`avaliarVisibilidadePara(ficha, usuarioId)`, parametrizável por outro usuário que não o
requisitante) e `CampanhaPreviaJogadorDto.membros` (mesma consulta de `listarMembros`, identidade
do alvo). Controles com `@Output` puro (pai decide, nunca conectado) espelham a permissão real do
alvo; controles que o próprio componente dispara sozinho (`podeRolar`, `InventarioEsquadrao.
somenteLeitura` — chamam serviço diretamente, sem `@Output` que a página possa recusar) ficam
sempre no valor mais restrito. `fichasPorMembro`/`equipeExibicao`/`membrosOrdenados` extraídos para
`campanha-equipe.util.ts`, reusado pelas duas páginas. `previewJogador`/`exibirComoMestre`/
`usuarioIdPreview` saíram de `CampanhaDetalhe` por inteiro; o item de menu virou "Prévia de
jogador". `P-047` (barra "Visualizando como X" sem tratamento mobile) deixou de existir como
problema — o código que descrevia foi removido nesta task, não só corrigido. Dois achados só na
verificação ao vivo: nomes da Equipe quebrando letra a letra (faltava o wrapper
`flex-direction:column` que o análogo tem) e a barra fixa da ficha compacta cobrindo o fim da
"Sessão" no mobile (`--piso-flutuante` precisa ser **definida**, não só consumida, em cada
container de página — não há cascata global). `shared` 744/744, `backend` 530/530 (72 novos),
`frontend` 1585/1585 (46 novos), lint/`tsc` sem erro novo, `openapi:gerar-contratos` regenerado.
Verificação ao vivo completa (`1920×1080`/`360×800`): fluxo real do menu, ficha própria sem
controle de mutação ativo, ficha concedida de colega sem vazar anotação privada, alvo sem ficha,
guard bloqueando não-mestre. Detalhe completo em `HISTORY.md`.

**`m8-03-frontend-painel-visualizador` concluída** (spec em `docs/specs/done/`): terceira task do
módulo `m8-espectadores-campanha` — frontend inteiro do papel `ESPECTADOR`, todo em cima do que a
`m8-02` já expõe (nenhum backend novo). `CampanhaEntrar` bifurca pós-entrada por
`CampanhaEntradaDto.papel` (toast confirmando o papel obtido + navegação a `/campanhas/:id` ou
`/campanhas/:id/espectador`, o formulário continua com um único campo). `CampanhaDetalhe` (mestre)
ganhou o tile "Convite de espectador" (copiar/regenerar próprios, mesma confirmação que passou a
valer também pro convite de jogador), o chip de papel `olho` e um botão "Alternar papel"
(`JOGADOR ↔ ESPECTADOR`, com confirmação, recarrega membros/fichas) na lista de Membros —
"Transferir mestre" ficou restrito a `papel === JOGADOR`. Rota nova `/campanhas/:id/espectador`
(`espectadorCampanhaGuard`, que usa a própria projeção do painel como autoridade — `ESPECTADOR` não
pode chamar `listarMembros`/`recuperarCampanha`, então um guard nesses moldes não serviria) leva ao
Painel do espectador: composição própria (não máscara sobre mestre/jogador) com cabeçalho compacto,
selo "Modo espectador", barra "Modo prévia · Sair da visualização" só para o mestre
(`ehMestrePreview`, resolvido via `listarCampanhas`) e um feed dominante de rolagens `PUBLICA`
paginado com prepend em tempo real deduplicado — nenhum controle de escrita existe no template.
Achado e corrigido ao vivo: a barra de prévia não tinha tratamento mobile (texto sobrepondo o botão,
botão abaixo do alvo de toque de 44px) — corrigido só na página nova; o mesmo defeito na barra
original "Ver como jogador" (`CampanhaDetalhe`) ficou registrado como `P-047` até a `m8-04` remover
aquele código por completo. Corrigido também, como pré-requisito do próprio gate: 4 fixtures de
teste que a `m8-01` deixou sem `codigoConviteEspectador` (o frontend não compilava). Suíte frontend
1576/1576 (era 1553), lint sem
erro novo, build limpo (avisos de budget conhecidos, `P-004`); `shared`/`backend` inalterados, não
re-executados. Verificação ao vivo completa (Postgres nativo, backend+frontend reais, `1920×1080`/
`360×800`): entrada pelos dois códigos via UI real, tira de convites e gestão de papel do mestre,
Painel do espectador em prévia e como espectador real, rolagem pública chegando sem recarregar
(sentinela) nos dois simultaneamente, sem overflow horizontal em nenhum viewport.

**`m8-02-backend-permissoes-projecoes` concluída** (spec em `docs/specs/done/`): segunda task do
módulo `m8-espectadores-campanha` — entrada por qualquer um dos dois códigos com papel resolvido no
servidor (`CampanhaRepository.recuperarPorCodigoConviteOuEspectador`, um `CASE` sobre os dois
índices únicos), gestão de papel pelo mestre (`regenerarConviteEspectador`/`alterarPapelMembro`,
este emitindo `campanha:membro-papel-alterado`) e `transferirMestre` recusando alvo `ESPECTADOR`
(precisa virar `JOGADOR` primeiro). Predicados `ehMestre`/`ehJogador`/`ehEspectador` e `validarMembro`
(agora devolve o vínculo) centralizados em `CampanhaService`, reusados por `ficha`/`rolagem`/
`pagina-caderno` — nenhum desses módulos compara `papel === TipoCampanhaMembroPapelEnum.X` por
conta própria. `ESPECTADOR` é recusado explicitamente em ficha (visualização, edição, concessão de
acesso — inclusive o rebaixamento de um jogador que já possuía ficha própria), inventário de
esquadrão e caderno; `GET /campanha/:id`/`listarMembros` também recusam (dados de gestão fora do
recorte do papel). `CampanhaGateway` roteia a sala de WebSocket por papel — `ESPECTADOR` entra em
`campanha:<id>:espectador`, sala própria que só recebe rolagem `PUBLICA`, nunca `ficha:criada`/
`campanha:inventario-alterado`/`caderno-esquadrao:*`/`campanha:membro-papel-alterado` (fechado por
construção, não por filtro por evento). Duas projeções de leitura novas em
`backend/src/features/campanha-projecao/` (módulo próprio para não criar ciclo entre
`campanha`/`ficha`/`rolagem`): painel do espectador (identidade segura + feed paginado só-`PUBLICA`,
legível por espectador e por mestre em prévia) e prévia de jogador (fichas visíveis, feed e
capacidade de inventário calculados com a identidade do alvo — só o mestre pede, alvo precisa ser
`JOGADOR` ativo). Testes shared 744/744, backend 520/520, lint sem erro novo,
`openapi:gerar-contratos` rodado (precisou registrar `CampanhaProjecaoController` no mapa estático
da ferramenta).

**`m8-01-papel-convite-contratos` concluída** (spec em `docs/specs/done/`): primeira task do módulo
`m8-espectadores-campanha` — banco e contratos compartilhados para o terceiro papel de campanha,
`ESPECTADOR`, sem mudar ainda fluxos REST ou telas (objetivo explícito da spec). Migration `0029`
insere `ESPECTADOR` em `tipo_campanha_membro_papel` e adiciona `campanha.codigo_convite_espectador`
(convite independente do de jogador, backfill único + `NOT NULL` + índice único parcial, mesmo
padrão de `0015`/`0020`); testada `db:migrate` → `db:rollback` → `db:migrate` contra o Postgres
real (266 campanhas existentes). `TipoCampanhaMembroPapelEnum` ganha `ESPECTADOR`;
`CampanhaCriadaDto`/`CampanhaResumoDto`/`CampanhaRecuperadaDto` documentam
`codigoConviteEspectador` (mestre-only em `CampanhaResumoDto`, mesmo recorte não-gateado que
`codigoConvite` já tinha em `CampanhaRecuperadaDto` — decisão de não estender esse gap de
permissão nesta task, fica registrada para quem implementar o endpoint); dois pares de contrato
novos ainda sem service/controller: `CampanhaConviteEspectadorRegenerarDto`/`...RegeneradoDto` e
`CampanhaMembroPapelAlterarDto`/`...AlteradoDto` (troca `JOGADOR ↔ ESPECTADOR` pelo mestre, `papel`
tipado sem permitir `MESTRE`). `criarCampanha` passa a gerar e persistir os dois convites.
`SCHEMA.md`/`SYSTEM.SPEC.md §14` documentam a diferença entre papel por campanha
(`tipo_campanha_membro_papel`) e papel global da conta (`tipo_usuario`, M6). Testes shared
744/744, backend 476/476, lint sem erro novo, `openapi:gerar-contratos` rodado. Verificado ao vivo
contra o Postgres real (script descartável, sem subir o Nest — porta 3100 já ocupada por sessão
concorrente): criação/leitura/listagem dos dois códigos confirmadas, script removido sem deixar
rastro.

**⚠ Pendente operacional — cutover Render → Cloud Run:** o backend de produção já roda no Google
Cloud Run (migrado em 2026-09-01, detalhe completo em `HISTORY.md`); `apiBase` do frontend já
aponta para lá e o smoke test end-to-end (registro real gravando no Supabase) passou. Falta, a
pedido do autor (quer manter o Render como fallback por mais alguns dias antes do desligamento
definitivo): (1) desligar/suspender o serviço no Render; (2) remover `render.yaml`; (3) reescrever
`docs/DEPLOY.md` trocando a seção do Render pelo runbook do Cloud Run (setup de projeto GCP,
secrets, IAM, trigger do Cloud Build — todo esse conhecimento foi extraído ao vivo durante a
migração e está em `HISTORY.md`).

`m4-08b-frontend-visualizacao-npc` está concluída, spec em `done/`: ficha dedicada lazy,
edição por rascunho, entradas por tipo, leitura concedida, metadados e utilitários compatíveis.
Gates e verificação pessoal nos quatro viewports em `docs/specs/done/m4-08b-frontend-visualizacao-npc/m4-08b-verificacao.md`.
`m4-09` está concluída, spec em `done/`: listagem integrada, acesso seletivo, atalhos
e filtro do acervo. Gates e reconexão real em `docs/specs/done/m4-09-frontend-listagem-revelacao-mestre/m4-09-verificacao.md`.
`m4-10` está concluída, spec em `done/`: progresso/navegação mobile, resumos dos dois
assistentes em Modal inferior, piso de toque dos primitivos, reflow e ações inferiores.
Autor autorizou ampliar Modal/ValorEditavel/BarraRecurso/ColunaAcoes. Gate pessoal nos
seis viewports, 2703 testes frontend, build/lint aprovados e revisão independente sem
achados. Evidência em `docs/specs/done/m4-10-refinamento-mobile-criatura-npc/m4-10-verificacao.md`; cenário próprio limpo.
M4-09 foi commitada/enviada em `03926a60`; M4-10 fecha com commit/envio separado.
`m8-06` está concluída; módulo inteiro fechado.
`ui-23` (stat sem valor/rodapé do cartão) já foi concluída — ver `HISTORY.md`
2026-09-02; a fila abaixo estava desatualizada. As tasks do **M4** estão concluídas,
incluindo refinamento mobile e integração de acesso. `m3-53` foi descartada pelo autor em 2026-10-29 para ser repensada (`docs/specs/discarded/`).
M0, M1, M2, M6, M7 e M8 estão concluídos,
incluindo todos os ajustes avulsos de pós-milestone.

### Fila do backlog (`docs/specs/backlog/`)

| Spec | Frente | O que é |
|---|---|---|
| `transcricoes-01`…`09` | Transcriber | **ABANDONADA em 17/10/2026**, por decisão do autor: o fluxo Python pessoal já resolve a necessidade. Integração sem endpoints, rotas web ou atalhos; link residual de dispositivos no Perfil removido e desativação reconferida em 22/10 ([verificação](../specs/done/transcricoes-desativacao-acessos-residuais/verificacao.md)). 01/03 preservadas como histórico; 02/04–09 e guarda-chuva arquivados como abandonados. Em 29/12/2026 o código e as tabelas foram removidos ([m15-13](../specs/done/m15-13-transcricao.spec.md), migration `0053`), ainda sem publicar. [Desativação](../specs/done/transcricoes-desativacao.spec.md) |
| `civil-guia-criacao` | ficha | mapeia o escopo de `PROBLEMS.md` `P-018` (o guia de criação trata a classe Civil como um agente comum em vários passos) — spec de levantamento, ainda não implementa |
| `ficha-exportar-criatura-npc-agente` | ficha | exportar Agente, Criatura e NPC em PDF, modelo vazio, Markdown e HTML (substitui a `m3-53`, descartada) |
| ~~`revisao-formatacao-pdf-regras`~~ | regras | concluída; [verificação](../specs/done/revisao-formatacao-pdf-regras/verificacao.md) |
| `regras-glossario` | regras | esboço independente do M10: termos marcados com cartão; pontos a fechar com o autor |
| ~~`m11-10`~~ | regras | concluída; ver [guarda-chuva](../specs/done/m11-oficina-regras.spec.md) |
| `regras-visual-06`…`10` | regras | cinco correções restantes após bateria visual; textos e contraste; [mapa e prioridades](../specs/done/regras-auditoria-visual-completa/auditoria.md) |

`icones-recursos-sistema` e sua continuação `icones-recursos-glifos-e-pendencias` estão em `done/`;
as 14 ações genéricas foram votadas em 20/10 e a adoção `icones-acoes-genericas-adocao`
foi concluída em 22/10, com gates técnicos e inspeção pública/autenticada nas duas bases
e quatro viewports. Sem consumidor atual para `apagar-termo`/`rolar-fim`; componentes
inativos e limites no relatório. P-133…P-135 registram achados de painéis fora desse escopo.
Concluídos e em `done/`, com relatórios nos anexos: Maestria B,
Crítico (dado em silhueta com brilho grande, escolhido em 20/10), Energia em Utilizar, T3 (nome em barras/fichas/cards,
"N de Energia" só nos custos avulsos do inventário e das habilidades de NPC), **VD A e Tenacidade B** da criatura
(`valor-desafio`/`tenacidade` em `app-icone`, adotados na ficha de criatura, no `criar-criatura`, no Acervo e no seletor
de combatentes; card do mestre intacto) e a **identidade de classe/arquétipo** (`iconesIdentidade` +
`app-identidade-classe`, sem ícone de tipo, Civil sozinho) nos cards, ficha completa, Esquadrão, Investigação, Acervo,
seletor e encontro; NPC e criatura ficam sem ícone de identidade (`I-063`).
As duas avaliações de usabilidade permanecem no backlog.

Milestones ainda não abertos: `m5-guia-missao`. M10 `m10-regras` implementada: `m10-01`…`m10-11`
concluídas; a exportação em PDF foi refeita depois. O M8 `m8-espectadores-campanha` está **concluído**
(`m8-01`…`m8-06`).

---

## 2. Estado Geral

Monorepo npm workspaces (`shared/`, `backend/`, `frontend/`) rodando de ponta a ponta: Angular 21
SPA → NestJS 11 REST + Socket.IO → PostgreSQL 16. **M0, M1, M2, M6 e M7 concluídos; M3 (ficha de
jogador) em fase de refino avançado, a `m3-53` foi descartada para repensar; M4 (criatura/NPC) com todas as tasks concluídas** — a ficha lê, edita, rola dados, persiste e sincroniza em tempo real; listagem/revelação concluída e enviada. O Encontro
de Combate roda ponta a ponta com tempo real (ver seção 3 e seção 4).

Deploy em produção por **integração nativa das plataformas**, sem GitHub Actions no deploy: push em
`master` → um trigger do Cloud Build compila, migra e reimplanta o backend no **Google Cloud Run**,
e a Cloudflare Pages reimplanta o frontend sozinha; banco no Supabase. O backend migrou do Render
para o Cloud Run em 2026-09-01 (ver `HISTORY.md`); falta desligar o serviço no Render e reescrever
`docs/DEPLOY.md` — ver seção 1. O GitHub Actions só roda **CI** (lint + testes nos 3 workspaces em
todo PR).

**Suítes:** cada fecho de task registra a contagem da rodada em `HISTORY.md` — não repita a suíte
completa sem mudança relevante desde a última. A mais recente completa foi a da `ui-21`
(2026-09-02): frontend 1537/1537 — o defeito `P-043` que rondava a suíte completa em rodadas
anteriores não reproduziu nesta. `P-001`/`P-009`/`P-010`/`P-011` descrevem outras falhas que só
reproduzem isoladas (arquivo único), não na suíte completa.

---

## 3. Milestones

| # | Milestone | Status |
|---|---|---|
| M0 | Fundação (workspaces, docs, Docker, `core/`, CI, deploy) | **concluído** |
| M1 | Calculadora com paridade | **concluído** (`m1-01`…`m1-20`), incluindo os 2 passos operacionais de plataforma (Cloudflare Pages no ar, repo antigo arquivado) |
| M2 | Auth + Campanhas | **concluído**, incluindo o redesenho do painel (`m2-01`…`m2-09` + extensões `m2-10`…`m2-17`; `m2-18` lista, `m2-19` detalhe/mestre, `m2-20` detalhe/jogador, `m2-21` abas + Rolagens na lateral + menu de ficha do jogador) |
| M3 | Ficha de Jogador | **sem tasks abertas no milestone** — `m3-53` descartada em 2026-10-29; a exportação foi reaberta no backlog como `ficha-exportar-criatura-npc-agente`. CRUD, editores, tempo real e rolagens prontos; guia de criação completo (`m3-57`/`m3-58`/`m3-59` — base, melhorias de nível, equipamento inicial); cor (`m3-61`) e avatar (`m3-62`) de identidade por ficha prontos; falta só `m3-53` |
| M4 | Ficha de Criatura/NPC | **tasks concluídas** — `m4-01`…`m4-08b`, ajustes de criatura, `m4-11`, `m4-12`, `m4-13`, `m4-14` e `m4-15` concluídos; revisão do NPC encerrada. NPC tem motor puro, API tipada, criação dedicada e ficha própria em `/fichas/npc/:id` e `/campanhas/:campanhaId/npc/:id`. Edição do mestre por valor avulso (Enter) ou bloco (Salvar/Cancelar no próprio bloco), um de cada vez, snapshots preservados (`m4-16`); cartão Identidade compacto com a altura da Criatura e Cooperação em `app-barra-escala` (`m4-17`); Atributos em `npc-atributos` com `app-atributo-ficha` compartilhado com o Jogador e cinco linhas opcionais desligadas no NPC (`m4-18`, 24 pares de regressão visual idênticos); jogador concedido só lê. Notas privadas, retrato/cor/foco e utilitários compatíveis usam APIs existentes. Revogação limpa/redireciona; eventos e reconexão recuperam GET autorizado. Entradas por criação/acervo/painel funcionam; filtro/botão do acervo e revelação integrada concluídos na `m4-09`; refinamento mobile concluído na `m4-10`, incluindo os primitivos autorizados. Gates em `docs/specs/done/m4-08b-frontend-visualizacao-npc/m4-08b-verificacao.md`, `m4-09-verificacao.md`, `m4-10-verificacao.md` e `m4-18-verificacao.md`. Checagem global do shared limpa desde a correção do `P-092` (2026-10-04) |
| M5 | Guia de Missão | não iniciado |
| M6 | Gestão de Usuários e Papéis | **concluído** — `m6-01`…`m6-08` (`m6-08`: impersonação administrativa auditável) |
| M7 | Encontro de Combate | **concluído** — 8 tasks originais (`m7-01` contrato, `m7-02` motor puro, `m7-03` backend de montagem, `m7-04` backend de condução/tempo real, `m7-05` painel do mestre, `m7-06` visão do jogador, `m7-07` log da rodada, `m7-08` refinamento mobile) + 9 ajustes de pós-milestone (`m7-09`…`m7-17`, ver seção 4 "Encontro de Combate"). Numeração M7 é sugestão, não decisão de roadmap |
| M8 | Espectadores e Prévias de Campanha | **concluído** — `m8-01`…`m8-06` (banco + contratos do papel ESPECTADOR; backend de permissões e as duas projeções de leitura; frontend de entrada/gestão de convites-membros/Painel do espectador ao vivo/Prévia de jogador fidedigna/visão read-only de Iniciativa; `m8-06` fechou com gate de validação integrada entre 4 contas reais). Numeração M8 é sugestão, não decisão de roadmap — ver `docs/context/IDEAS.md` |
| M11 | Oficina das Regras (editor da estrutura dos livros no site) | **concluída (10/10)** — `m11-01` (contrato da árvore no `shared/`) e `m11-02` (tabelas e repositórios) `m11-03` (importador) e `m11-04` (publicação e leitura por papel) e `m11-05` (comparador puro) e `m11-06` (núcleo da Oficina: API de edição e edição no lugar) e `m11-07` (inserir e estruturar) e `m11-08` (blocos ricos), `m11-09` (mudanças e publicar) e `m11-10` (troca da fonte da verdade) concluídas; [guarda-chuva](../specs/done/m11-oficina-regras.spec.md) |
| M10 | Regras (documentos do sistema no site) | **implementada, 11/11** — PDF refeito em `revisao-formatacao-pdf-regras`; fonte visual `docs/specs/done/m10-regras/m10-regras-exemplao.html` |

---

## 4. O Que o Sistema Faz Hoje

> Catálogo por capacidade. O detalhe task a task (o **porquê** de cada decisão) está no
> `HISTORY.md` — busque pelo código da task.

### Regras — formato canônico e casos explícitos (M10-01/02)

`frontend/scripts/normalizar-regras.mjs` converte os Markdown em JSON de leitura; desde a `m11-10`
é só ferramenta do importador (fonte inicial em `scripts/fixtures/fonte-inicial/`), fora do
`prestart`/`prebuild`, e o site lê a API.
Contrato em `modules/regras/regras.model.ts`; 68 testes do normalizador integram o `test`
do frontend. Casos explícitos em `scripts/regras-personagens.mjs`, `regras-equipamentos.mjs`,
`regras-termos.mjs` e `regras-guia.mjs`: abertura dos dois livros, 3 classes, 3 subclasses,
9 arquétipos, 2 origens, termos (Atributos, Maestrias, Penalidades de Energia, Sequelas), 5 módulos, 100 equipamentos,
67 modificações, 8 níveis de ameaça; Guia com 2 roteiros, identidade, atributos,
3 habilidades de criatura e ficha completa da Estátua. Fonte e campos ricos preservados,
sem cálculo; tabela de layout sem assinatura vira `grade` (uma célula por caixa) com aviso e
linha de origem; definições de imagem do Docs não são publicadas. Restam 27 avisos (11 grades
e 16 âncoras repetidas), justificados na [verificação da revisão visual](../specs/done/revisao-visual-regras/verificacao.md).
Build de produção atual aprovado com `CI=true`, contorno da recorrência P-111.
P-104 recuperou o cache local, mas a falha nativa reapareceu no gate seguinte.
`frontend/angular.json` usa `.angular/cache-local/`; a base antiga que derrubava a abertura
LMDB foi preservada. Primeiro build e reutilização com outro processo mantendo o banco aberto
passaram; [diagnóstico e limites](../specs/done/p-104-build-cache/verificacao.md).
Leitura publicada em JSON derivado do Markdown; download provisório retirado na M10-11.
Blocos ricos entregues na M10-07.

### Contrato da árvore do livro — `shared/src/livro`, `shared/src/dtos/livro` (M11-01)

Peça (`LivroPecaDto`) é o nó do livro: `identificador` estável, `ancora` opcional (única por livro),
`tipo` (`TipoRegraPecaEnum`), `ordem`, `dados` tipado por tipo e `filhos`. O texto rico é
`LivroTrechoDto` (o leitor usa como `RegrasTrecho`); link interno aponta para o `identificador`.
A apresentação refinada pelo leitor (`GRADE.apresentacao`, `TABELA.emPares`, `FAIXAS`) é dado da
peça, não dedução. `validarArvoreLivro` valida a árvore (`trabalho` ou `fotografia`) e devolve
pendências `ESTRUTURAL` (impedem qualquer publicação) ou `CONTEUDO` (impedem só a versão); a tabela
de aninhamento (`LIVRO_FILHOS_PERMITIDOS`) alimenta também o menu de inserção da Oficina. API e UI vêm nas
`m11-03`…`m11-09`. Banco (M11-02): migration `0036`, módulo
`backend/src/features/livro` (`LivroRepository`, `RegraPecaRepository`, `LivroVersaoRepository`);
ver `docs/SCHEMA.md`. Importador (M11-03): `backend/src/features/livro/importador/` converte a saída do
normalizador em peças (`converterRegrasEmPecas`), projeta de volta no formato do leitor
(`projetarPecasEmRegras`, ponte para a `m11-04`) e grava livro, peças e a 1ª fotografia `PUBLICADA` numa
transação (`npm run regras:importar --workspace=backend -- --usuario=<id>`; ainda **não executado** no
banco de dev do autor). O selo "VERSÃO x.y.z" viaja em `ABERTURA.selo`; o título "Contratados" da capa é
fixo no leitor. [Diagnóstico](../specs/done/m11-03-importador-livros/diagnostico.md).

Publicação e leitura (M11-04): `LivroService` (`backend/src/features/livro`) fotografa a cópia de trabalho
(links → âncora atual, `ancorasAntigas` no envelope) e publica rascunho ou versão (só `ADMIN`; versão
exige zero pendência, rascunho passa com pendência de conteúdo, estrutural recusa ambos). Rotas
`GET /livros`, `GET /livros/:codigo` (login opcional via `@AutenticacaoOpcional()`: visitante e `NORMAL`
leem a publicada, `TESTER`/`ADMIN` a mais recente entre rascunho e publicada, `no-store`), e as de
`ADMIN` `/versoes`, `/versoes/:id`, `POST /publicacoes`. O leitor (`RegrasService`) lê a API com cache
por livro e por sessão e cai no JSON estático só em 404/rede, sem guardá-lo (sai na `m11-10`); a projeção
fotografia → formato do leitor mora em `shared/src/livro/projetar-pecas-em-regras.ts`. Reiniciar o
`ng serve` para o proxy `/livros`. Comparador (M11-05): `compararLivros` em `shared/src/livro` (nova/removida/alterada/movida por `identificador`, diff por palavras do texto rico, resumo agregado); consumido pela Oficina (`m11-09`). [Verificação](../specs/done/m11-04-publicacao-e-leitura-por-papel/verificacao.md).

Oficina (M11-06): API de edição da cópia de trabalho, só `ADMIN` (`RegraPecaController`/`RegraPecaService`,
`/livros/:codigo/pecas`: listar, criar, alterar `dados`, mover, duplicar, excluir, restaurar; `revisao`
otimista → 409, trava por livro nas operações estruturais, soft delete restaurável). No leitor, o modo
Oficina (`?modo=oficina`, só `ADMIN`, só na página e só com o livro vindo da API) vive em
`frontend/src/app/modules/regras/oficina/`: `OficinaStore` (cópia de trabalho em memória, salvamento
automático por peça com uma requisição em voo, conflito, Desfazer de 100 passos só da sessão, pendências
pelo `validarArvoreLivro`), `OficinaApi`, `oficina-trechos.ts` (texto rico ↔ DOM editável, selo `NA`),
`app-oficina-texto` (`contenteditable`), `app-oficina-custo`, `app-oficina-peca` (invólucro com as
ferramentas) e `app-oficina-barra`; o `RegrasInline` e os blocos editam quando há `OficinaStore` ativo. A
projeção com `incluirPecas` põe o `identificador` em `peca` de cada bloco. Edição ainda limitada a título de
seção, parágrafo/exemplo/nota/fórmula, habilidade e citação de classe/subclasse; demais blocos foram a `m11-08`,
publicar a `m11-09` (concluída). Primitivo novo `app-barra-ferramentas` (`docs/design/DESIGN.md`).
[Verificação e decisões](../specs/done/m11-06-oficina-nucleo/verificacao.md).

Estrutura (M11-07): o "+" (`app-oficina-insercao`, depois de cada peça e no fim das listas) e o "/" num
parágrafo vazio abrem o primitivo `app-menu-insercao` com os tipos que a tabela de aninhamento aceita no pai
(hoje os que a tela já edita: parágrafo, seção, habilidade, nota, exemplo, fórmula, classe, subclasse,
arquétipo). A peça nasce do esqueleto de `criarEsqueletoPeca` (`shared/src/livro/esqueletos.ts`): arquétipo e
subclasse com a habilidade inicial vazia, criados com a filha numa transação (`POST /livros/:codigo/pecas`
aceita `filhos`). O sumário da Oficina (`app-oficina-sumario`, `@angular/cdk/drag-drop`, dependência nova do
frontend) lista seções, classes, subclasses e arquétipos; arrastar muda de pai e de posição (a distância
horizontal escolhe o nível), Alt+setas é a alternativa por teclado e F2 renomeia. A regra de destino é a
função pura `oficina-estrutura.ts`; só movimentos permitidos pela tabela passam. Renomear
(`PATCH /livros/:codigo/pecas/:id/nome`) troca nome e âncora e guarda a antiga em `regra_peca_ancora_antiga`
(colisão com âncora atual ou antiga de outra peça vira sufixo `-2`, `-3`…); a URL antiga resolve na leitura
pelas `ancorasAntigas` da fotografia. Peça nova nasce sem âncora até ser renomeada.
[Verificação e decisões](../specs/done/m11-07-oficina-inserir-e-estruturar/verificacao.md).

Blocos ricos (M11-08, concluída): equipamentos/modificações/amplificadores, classe/arquétipo/subclasse, origem/termos,
ficha de criatura/habilidade de criatura/roteiro e tabela/grade/faixas/níveis de ameaça se editam no lugar, cada um no
renderer do próprio bloco (`regras/blocos/`), sobre a base comum `oficina-dados.ts` (campo aninhado por caminho),
`OficinaTexto` (`caminho`, `opcional`), `OficinaStore.alterarCampo`/`alterarMatriz` e `oficina-matriz.ts`. O "+" do
fim de cada lista cria o item. [Verificação por fatia](../specs/done/m11-08-oficina-blocos-ricos/verificacao.md).
Listas (`oficina-edicao-de-listas`, 13/10/2026): o texto de cada item (e de sublistas) se edita no lugar pelo caminho
`[...,"itens", i, j, "trechos"]` (`RegrasLista` recursivo, `RegrasParagrafo` com `campo`/`caminho`/`peca`); com a lista
selecionada há "Remover item" e "+ Item"; "Lista" entra no menu "+"; o validador pede itens e texto em cada item.
Abertura (título, corpo e selo), Módulos, Genérico, Níveis de ameaça e propriedades estruturais (glifo/nível de seção, glifo/inicial/
melhorada de habilidade, variante de termos, saúde↔cartões, tabela em pares, lista numerada/início/sublista, itens de grade de
saúde, rótulos de identidade e nomes de atributo; `app-oficina-propriedades`) se editam no lugar desde
`oficina-edicao-blocos-restantes` (13/10/2026). A `referenciaImagem` dos níveis é id interno da importação (preservado, sem campo);
a habilidade inicial só muda de mãos (uma por arquétipo/subclasse, conferida pelo validador). Reauditoria dos dois livros:
[relatório](../specs/done/oficina-edicao-blocos-restantes/reauditoria.md) — nada do conteúdo fica fora da Oficina.
Fonte da verdade (M11-10, concluída): o banco; `docs/core/` é cópia gerada por `npm run regras:exportar`
(Markdown legível, cabeçalho com hash do corpo; `-- --conferir` compara com o banco; também regenera
`condicoes.dados.ts`). `repo:verificar` acusa cópia editada à mão. O leitor depende só da API: **antes de subir
este frontend em qualquer ambiente é preciso ter rodado `regras:importar` (ou publicado os livros) no banco dele**,
senão `/livros/<código>` responde 404 e as Regras mostram erro. [Verificação](../specs/done/m11-10-troca-fonte-da-verdade/verificacao.md).
Mudanças e publicar (M11-09, concluída): `OficinaMudancas` (por leitor; versões, última publicada, comparação com
debounce de 600 ms, marcas por peça, `publicar`), gaveta `app-oficina-mudancas`, `app-oficina-publicar` (menu + diálogo),
estados na `app-oficina-barra` e seletor de versão do admin (versão antiga só leitura) no leitor. Primitivo novo
`app-menu-acoes`; `sugerirNumeroVersao` em `shared/src/livro`. Voltar da Oficina para a Leitura invalida e relê a
leitura em cache. [Verificação](../specs/done/m11-09-oficina-mudancas-e-publicar/verificacao.md).

**Mudanças publicadas para leitores — concluída em 2026-10-22:** “O que mudou” na página
e no painel, notas em Markdown pelo editor canônico e somente blocos afetados; anterior → atual
por padrão, origem mais antiga opcional. API pública `/livros/:codigo/mudancas` não expõe
rascunho/trabalho; links carregam a regra oficial por `/livros/:codigo/publicada`, inclusive
em sessão admin/tester e após retry. Nota permanece em `livro_versao.nota`, sem migration.
Gates e **38 casos reais** nos quatro viewports, claro/escuro e página/painel aprovados;
[spec e evidências](../specs/done/livros-mudancas-publicadas-para-leitores.spec.md).
**Transporte dos livros publicados — concluído em 2026-10-23:** ADMIN exporta Sistema
e Guia pela Oficina; `GET /livros/pacotes/publicados` entrega somente a publicação
atual, em pacote versionado com hash. Ferramentas locais `regras:importar-pacote` e
`regras:restaurar-pacote` têm simulação, guard de desenvolvimento, administrador local,
substituição explícita e recuperação verificada antes da transação. Preservam UUIDs,
links, nota/data originais e mapa de âncoras. Fluxo em [DEVELOPMENT](../DEVELOPMENT.md).
[Spec e evidências](../specs/done/livros-exportacao-publicada-e-importacao-dev.spec.md):
UI nos quatro viewports/claro/escuro, CLI e PostgreSQL isolado, geração/conferência
canônica aprovados. Produção e banco do autor preservados. Transporte leva só a atual;
consulta de diferenças depende das publicações preservadas no banco, sem reconstruir
histórico ausente.

### Ícones de identidade (M10-03)

`app-icone` (`frontend/src/app/shared/icone/`) oferece 17 desenhos aprovados no
exemplão de Regras (`ICO`, `dec`): classes, nove arquétipos, três subclasses, Civil e NPC.
Catálogo e SVGs preservam o contrato atual; o leitor rico M10-07 consome os ícones.
`criatura` disponível pela M10-04. Família documentada em
`DESIGN.md`; [capturas e gates](../specs/done/m10-03-icones-identidade/m10-03-verificacao.md). Build Angular e
suítes de aplicação aprovados; preparo/publicação e normalização agora também
passam no comando npm com os livros vigentes (P-105 corrigido na M10-11).

### Gaveta de consulta (M10-05)

`frontend/src/app/shared/ui/gaveta/` oferece `app-gaveta`: `[(aberta)]`, `lado`
(`inicio`/`fim`), `rotulo` acessível e projeção. Sobrepõe somente o ancestral
posicionado, mantém uma faixa do texto visível, fecha por Esc/véu/botão e devolve
foco ao gatilho; Tab circula dentro dela sem acionar o painel flutuante pai.
Corpo rolável, conteúdo preservado fechada/inert, movimento reduzido respeitado.
API e contenção em `DESIGN.md`; leitor usa a gaveta desde M10-08.
[Gates e inspeção real nos quatro viewports](../specs/done/m10-05-primitivo-gaveta/m10-05-verificacao.md).

### Motor de regras — `shared/regras/` (funções puras, zero dependências)

Desde a m12-04, os arquivos ficam em `shared/src/motores/v4/`; `shared/regras/*` é o apelido de importação.

Dez domínios implementados e testados: `agente/` (15 fórmulas — vida, energia,
defesa/esquiva/bloqueio, proficiência, deslocamento, dano de corpo/furtivo, inventário),
`compras/` (catálogo, limites por patente, modificações, amplificadores, fragmentos, venda),
`dados/`, `descanso/`, `dt/`, `identidade/`, `novo-agente/`, `patente/`, `rolagem/` — todos
contra `docs/core/sistema-v4.1.5.md` — e `criatura/` (`m4-02`, 10 módulos de fórmula do "Guia
de Criação de Ameaças" — atributos, modificadores, saúde, defesa, resistências/fraquezas,
regeneração, deslocamento, cadência/iniciativa (Frenética declara `turnosPorRodada` >= 4, inclusive
para combatentes avulsos; após o cálculo, a Iniciativa desenha um cartão por slot intercalado de
`ordemRodada`, com iniciativa travada nas ocorrências adicionais), ataques, `validarFichaCriatura` — contra
`docs/core/guia_de_mestre-v4.2.0.md`, caso de teste completo "A Estátua" revisto na P-101).
`encontro/` (ordem
intercalada, condições, receber dano) e `cena/` (`m7-21`: `cenaTemIniciativa`, a fonte única de
"este tipo de cena tem iniciativa") completam o motor.

`rolagem/` aceita, desde 2026-10-03 (I-041), uma **conta** (`+ − * /` e parênteses sobre números, atributos, `PROF`
e `NIV`) na quantidade de dados (`(<conta>)dM`) e no bônus fixo (`(FOR+VIG)*2`): `rolagem.conta.ts` avalia em frações
exatas e arredonda para baixo **uma vez, no fim**; no crítico a quantidade dobra e, no bônus, só o que vem de atributos
e números dobra (não `PROF`/`NIV`). A regra de uso vive no guia de fórmulas do app, não em `docs/core` (`P-093`).
Desde `montador-exp-01`, o motor também lê a fórmula como **lista ordenada de peças** (`tokenizarFormula`/
`montarFormula`, `rolagem.pecas.ts`) — o modelo que o montador edita; devolve `null` quando a remontagem não seria lida
igual pelo motor (fórmula "avançada"). Os auxiliares de leitura são comuns às duas leituras (`rolagem.leitura.ts`).

**Fonte única:** frontend e backend consomem o mesmo motor. Nenhuma regra de jogo é reimplementada
em nenhum dos dois lados.

### Autenticação e conta — `backend/autenticacao`, `backend/usuario`, `frontend/autenticacao`, `frontend/usuario`

Registro e login com JWT (bcrypt, guard global, `@Public()` para abrir rota, `@ActiveUser()` para o
payload). Telas `/login` e `/registro` (split-panel). Perfil self-service em `/perfil`: alterar
nome/login, trocar senha e excluir a própria conta (recusado para quem é mestre de campanha ativa,
com o nome de cada uma). Desde a `m6-01`, toda conta tem tipo global
(`NORMAL`, `ADMIN` ou `TESTER`) e `token_versao`; a conta `senhor.contratados` foi promovida a
`ADMIN`, contas anteriores receberam `NORMAL` e o registro público sempre persiste `NORMAL`.
Desde a `m6-02`, todo request não público relê tipo, versão e exclusão da conta no banco: sessão
ausente, excluída ou com versão divergente recebe 401; `@TiposPermitidos(...)` usa o tipo fresco e
responde 403 quando ele não está autorizado. Para testar um módulo restrito, anote a controller com
`@TiposPermitidos(TipoUsuarioEnum.ADMIN, TipoUsuarioEnum.TESTER)`; remova o decorator para permitir
qualquer usuário autenticado.
Desde a `m6-03`, administradores podem listar contas ativas ou excluídas com busca, filtro de tipo,
ordenação e paginação; criar contas; alterar nome/login; fazer soft delete; e reativar uma
conta preservando seus dados públicos. A `m6-04` acrescentou troca de tipo e reset administrativo
de senha, ambos com incremento de `token_versao`; bloqueia auto-exclusão/auto-rebaixamento pela
gestão, preserva ao menos um `ADMIN` ativo inclusive no self-service e impede excluir mestre de
campanha ativa antes de transferir o papel ou excluir a campanha. As rotas ficam sob
`usuario/admin` e permanecem restritas a `ADMIN`.
Desde a `m6-05`, `/admin/usuarios` expõe essas operações em uma tela inline protegida por
`adminGuard`: busca única por nome/login com debounce, filtros reativos de tipo e situação,
criação com escolha de tipo, edição, reset de senha, troca de tipo com confirmação, exclusão e
reativação. O perfil identifica o tipo atual sem permitir editá-lo, e a topbar sinaliza contas
`ADMIN`/`TESTER`.
Desde a `m6-06`, módulos futuros podem restringir suas rotas com
`tipoGuard([TipoUsuarioEnum.ADMIN, TipoUsuarioEnum.TESTER])`. Sem sessão, o guard preserva o
retorno no redirecionamento ao login; uma sessão sem tipo permitido segue para a página pública
`/acesso-negado`. Ao abrir o módulo para todo usuário autenticado, substitua-o por
`autenticacaoGuard`; nenhuma rota funcional existente foi restringida pela entrega.
Desde a `m6-08`, a gestão administrativa ganhou **impersonação auditável**: o botão "Logar como",
em cada conta ativa diferente do admin da sessão, abre uma confirmação inline (nome + login do
alvo, aviso de que a sessão administrativa será encerrada); confirmar chama
`POST /usuario/admin/impersonar` (`@TiposPermitidos(ADMIN)`, recusa conta excluída/inexistente e
autoimpersonação) e o `SessaoTokenService` — o mesmo emissor do login — devolve um JWT com id,
login, tipo e `tokenVersao` atuais do alvo, nunca senha/hash. O frontend **substitui** a sessão
inteira (`SessaoService`, sem sessão dupla nem "voltar ao admin") e navega a `/campanhas`; recuperar o
admin exige logar de novo. A migration `0016` grava `usuario_impersonacao` (origem, alvo, data) só
após a validação bem-sucedida.

### Campanhas — `backend/campanha`, `frontend/campanha`

CRUD de campanha com papéis (mestre/jogador/espectador — M8), entrada por `codigo_convite` com
regeneração pelo mestre, listagem de membros, remoção de jogador e transferência de mestre. UI sob
`/campanhas` (guardada): lista de campanhas (`/campanhas`) é um **painel de controle** (m2-18) — linhas densas por
campanha com tira de 4 estatísticas agregadas no topo (Campanhas/Você mestra/Fichas em
campo/Alertas), alerta visual + nome da ficha crítica por linha, resumo da própria ficha
(Vida atual/máxima, jogador) e convite copiável direto na linha (mestre), sem abrir o detalhe. O
detalhe (`/campanhas/:id`) tem banner de alerta condicional no topo (ficha crítica, com link direto
pra ela), tira de estatísticas — só o tile **Convite** (só mestre; ajuste pós-m4-04b: Membros/
Fichas/Alertas saíram da tira — a contagem de cada um já aparece no cabeçalho da própria coluna, e
o alerta crítico já tem o banner acima) — e tira horizontal rolável de rolagens da última hora (sem limite fixo de itens — a lista completa/sem limite de
tempo só na sidebar de histórico, aberta pelo seu próprio gatilho D20; cada pill tem rótulo +
dadinho d20 lado a lado na mesma linha flex — hover/foco no d20 mostra o resultado completo na
bandeja de dados flutuante, `BandejaDados`, a mesma que exibe rolagens ao vivo, mas sem timer/
barra de auto-sumir — `semAutoSumir`, a prévia só fecha no `mouseleave`/`blur`) — compartilhados
pelos dois papéis. Abaixo disso, o corpo diverge por papel (`@if (ehMestre())`/`@else`):

- **Mestre** (m2-19) — duas colunas: **Membros** (450px no desktop; nome/papel/gestão, sem
  fichas; mestre sempre primeiro, depois jogadores em ordem alfabética) e **Esquadrão** (grid fixo
  de 2 colunas — 1 no mobile, e antes de Membros quando a grade empilha; segue a mesma ordem
  mestre→alfabética da coluna Membros — com as fichas de **jogador** (`tipo === JOGADOR`) da
  campanha achatadas, nome do dono em cada mini-card, duas `app-barra-recurso` **compactas**
  (Vida/Energia com ajuste rápido ±) sem abrir a ficha — lado a lado no desktop e empilhadas no
  mobile (operação dedicada que só altera `dados.estado.vidaAtual`/`energiaAtual`, sem regravar
  identidade, cor, avatar ou visibilidade), reações
  (Defesa/Esquiva/Bloqueio/Contra-ataque, cada uma só aparece se a ficha tiver o valor — Contra-
  ataque recalculado ao vivo no backend quando o snapshot não foi persistido) e o kebab de ações da
  ficha — duplicar/remover-da-campanha/excluir). Cabeçalho da coluna tem dois botões — **Nova
  Criatura** (`/painel/:campanhaId/criatura/nova`) e **Novo Agente** (assistente de jogador,
  ex-"Nova ficha", m4-04b). Abaixo do grid, a mesma coluna se divide com a subseção **Criaturas**
  (m4-04b) — todas as fichas `tipo === CRIATURA` da campanha, cards enxutos (nome/imagem/cor/NA/
  Vida/Defesa, sem classe/energia/condições, que uma criatura não tem) e **sem link de navegação**:
  `FichaVisualizacao` ainda não sabe renderizar dados de criatura (pendência da `m4-04`, ver seção
  7) — abrir a ficha completa quebraria a tela. `FichaResumoDto` ganhou `tipo`/`na` (opcionais, para
  não quebrar fixtures de teste pré-m4-04) e a query de resumo (`FichaRepository.colunasResumo`)
  passou a resolver `vidaAtual`/`vidaMaxima`/`defesa` também no formato raiz que a criatura usa
  (`COALESCE` entre os dois formatos de `dados`), além de um `JOIN tipo_ficha` novo.
- **Jogador** (m2-20 + m2-21) — a ficha exibida na coluna principal (a própria, por padrão, ou a de
  um colega via "Ver ficha") como card embutido (`<app-ficha-campanha-card>`, componente próprio
  desde `ficha-separar-completa-e-campanha-card` — bifurcado de `FichaVisualizacao`, que perdeu o
  antigo `@Input() modo`): 2 colunas que **repartem a linha** — Identidade/Vitalidade/Reações/
  Resistências à esquerda, card de Status à direita com uma barra de **3 abas** (Informações ·
  Inventário · Habilidades). **Informações** = Atributos (o mesmo bloco `#blocoAtributos` que em
  `FichaVisualizacao` mora na coluna própria, via `ng-template`) + glance de Combate só leitura
  (com os dadinhos de rolar dano) + Anotações editáveis inline; Sanidade, Extras, História e
  Prestígio ficam de fora, alcançáveis por "Abrir ficha completa" (link no cabeçalho do card +
  botão no rodapé) → `/painel/:campanhaId/ficha/:id` (`FichaVisualizacao`, sem corte). Inventário e
  Habilidades rolam por dentro com teto de 420px (subiu de 230/250px pós-m2-21, a pedido do autor —
  o teto antigo datava de quando Atributos ainda morava na coluna ao lado). Ao lado, uma coluna
  lateral de 450px com um único painel segmentado de **três** abas — **Rolagens**, **Esquadrão** e
  **Inv. Esquadrão** (`ui-33`, substitui os antigos cards separados Equipe/Rolagens/Sessão) —
  sempre montado, cada aba em `[hidden]` (nunca `@if`, não perde scroll/formulário ao trocar),
  mesmo padrão `app-segmentado` do painel do mestre. **Rolagens** funde num só container rolável o
  `<app-ficha-rolagens-painel>` (presets/rolagem avulsa + o toggle "Rolagem oculta"; **só rola** os
  presets existentes — `editavel` fixo em `false`, criar/duplicar/editar/remover preset continua
  exclusivo da ficha completa) com o Histórico completo da campanha logo abaixo (rótulo de seção +
  feed de `rolagensFeed()`, mesmo conteúdo que antes vivia numa aba própria); a antiga tira
  "Sessão" (rolagens da última hora) saiu — o Histórico completo está sempre a um scroll de
  distância. O link **Iniciativa** mora só na categoria "Campanha" de `app-coluna-acoes` (espelhado
  no kebab "⋯" mobile) — mesma convenção do mestre. Chegou a ganhar também um botão fixo ao lado do
  `app-segmentado`, mas isso duplicava a mesma ação dentro da própria barra lateral (achado da
  revisão do autor) e foi removido. **Esquadrão** é o antigo card "Equipe" — roster com avatar
  quadrado maior (60px, `var(--radius-card)`, era 28px; passou por 80px numa rodada intermediária)
  para reconhecer o colega à distância da mesa; preserva sem mudança de regra o cabeçalho do mestre
  (chip vermelho, ícone `coroa`), o cabeçalho do espectador (chip cinza — "cinza apenas", decisão
  do autor desde o m8-01 —, ícone `fantasma`, mesma identidade de `detalhe-mestre__avatar--
  espectador`), colega sem ficha, múltiplas fichas por colega, ficha completa (clicável, troca a
  ficha exibida) vs. carteirinha sem acesso, e o preview ampliado de avatar no hover sustentado.
  Acima de `bp.tablet` (lateral ao lado da ficha, só `1920×1080`), o teto de altura da lista
  acompanha a altura do card da ficha, com folga visível abaixo do último colega; empilhado
  (tablet/mobile) volta a ser um teto dimensionado só pro próprio conteúdo. **Inv. Esquadrão** é o
  antigo "Invent.", sem mudança de comportamento. `app-coluna-acoes` (espelhada no kebab "⋯" mobile,
  mesmo lugar do kebab do mestre — a coluna some no mobile desta página por colidir com a
  `.ficha-nav` da ficha embutida) reúne **Iniciativa**; **Criar nova ficha** e **Vincular ficha
  existente** (`PUT /ficha/:id/campanha` da m3-28, só fichas com `campanhaId === null`, ícone
  `vincular` dedicado — não mais o `duplicar` emprestado de clonar ficha; as duas ações também
  aparecem no estado vazio, e nenhuma delas tira o jogador da página); **Acesso de visualização**,
  **Remover da campanha**/**Excluir ficha**; e, na categoria "Ferramentas", **Calculadora**/
  **Caderno** (`[mostrarGatilho]="false"` nos dois — mesmo padrão do mestre, sem gatilho flutuante
  próprio solto na tela). No mobile a barra inferior (`.ficha-nav`, m3-60) lista 5 destinos (Agente/
  Status/Inventário/Habilidades/Rolagens) — e `Rolagens` é o **único que não é uma aba**: rola a
  página até o card da lateral (forçando a aba "Rolagens" ativa antes do scroll). Os handlers de
  edição (`ajustar*`) vêm de `FichaEdicaoService` e a flag/registro de rolagem de
  `FichaRolagemRegistroService`, os dois composables reusados com `VisualizarPage` — a ficha de um
  colega aparece só leitura (`ajustavel=false`) quando o usuário não é dono nem mestre.

O cabeçalho tem nome da campanha em linha própria (mais destaque no mobile) e, abaixo/ao lado,
indicador de tempo real, botão "Voltar às campanhas", gatilho de histórico de rolagens e (mestre)
o menu kebab de ações da campanha (editar nome/descrição, excluir). Também mostra o estado
operacional `Na Base`/`Em Missão`: o mestre pode alterná-lo e abrir o inventário compartilhado numa
sidebar; o jogador abre o inventário na coluna lateral somente quando está na base. O inventário de
esquadrão aceita itens do catálogo, ajustes de quantidade e transferência nos dois sentidos com
fichas próprias (`Pegar`/`Mandar pra base`). Durante uma missão, jogadores ainda podem consultar os
itens, mas não podem adicionar, ajustar quantidade, remover ou transferir; essas operações continuam
restritas à base. O atalho do jogador se chama
`Inventário do esquadrão`; `Na Base` usa a cor neutra adaptada à base clara/escura e `Em Missão`
usa o vermelho fixo de Vida. O catálogo repete busca, categorias com quebra de linha e densidade do
inventário da ficha, sem rolagem horizontal; adicionar preserva o catálogo aberto e sinaliza o card
acionado. A ação `Item custom` replica o formulário da ficha, com categoria iconográfica, quantidade,
descrição e campos mecânicos condicionais (`dano`, `informação`, `resistência` e `bônus`) limitados ao
contrato que o inventário coletivo já preserva. Usável em ~360px.
Operacionais e Medicinais com todos os campos descritivos idênticos compartilham um stack ao serem
adicionados; as demais categorias e qualquer variação descritiva permanecem em registros separados.
Remover um registro exige confirmação inline no próprio card. Modificações estruturadas são
preservadas nos dois sentidos da transferência ficha ↔ base; itens empilháveis só compartilham
stack quando as modificações também são estruturalmente iguais. O card da base exibe as
modificações como chip somente leitura, usando o mesmo texto de efeitos da ficha.
Antes de adicionar, tanto o item do catálogo quanto o Item custom podem abrir o seletor de
modificações canônicas: ele aplica categoria, restrições do item, conflitos e empilhamentos de
`shared/regras/compras`, enquanto a base deliberadamente não calcula prestígio, custo pessoal,
fragmentos ou modificações livres. O catálogo preserva a adição simples e oferece **Modificar**;
o Item custom mostra uma prévia de seus chips antes da criação.
No desktop, as sidebars compartilhadas de inventário de esquadrão e histórico de rolagens têm até
500px; ao abrir, reservam essa faixa à direita e a campanha/ficha/Iniciativa usam somente a área
restante, sem fundo bloqueador. Em tela dividida, a largura é limitada a 48% da viewport para manter
uma coluna de trabalho útil. A pilha de atalhos flutuantes (inventário, histórico e calculadora,
conforme a tela) fica a 24px do canto inferior esquerdo tanto na campanha quanto na ficha. No mobile,
esses controles continuam inline no cabeçalho com alvos de 44px e as sidebars ocupam toda a largura
com fundo de fechamento.

O **Caderno** também integra os utilitários da campanha. Cada membro possui um caderno privado por
campanha, formado por páginas com título e Markdown, sem imagens ou anexos. A página usa Milkdown
para edição visual direta: o conteúdo formatado é a própria superfície editável, sem alternância
entre fonte e prévia. O Markdown puro continua sendo o formato persistido. A barra (a mesma em todo
`app-editor-markdown`: caderno e campos de ficha/criatura) tem desfazer/refazer fixos à esquerda
(Ctrl+Z, Ctrl+Y e Ctrl+Shift+Z em todos os modos — histórico local fora do Esquadrão, pilha do Yjs
dentro; troca de página zera o histórico; cada ação da barra é um passo próprio), formatos que
acendem no cursor e desligam com um segundo clique (código só em linha), e uma faixa contextual de
tabela com rótulos completos ("Texto abaixo", "+ Linha abaixo"… "Apagar tabela"). "+ Linha acima"
no cabeçalho cria um cabeçalho novo; remover o cabeçalho promove a 1ª linha; a tabela pode ficar
só com o cabeçalho (schema `table_row*`, `tabelaAdmiteSoCabecalho`) e só some ao remover a última
linha. No mobile a barra rola de lado com
degradê, mostra uma faixa por vez dentro de tabela ("Formatar"/"Tabela") e, com foco, se prende
acima do teclado virtual (`editor-markdown-desfazer-e-tabelas`, `editor-markdown-barra-e-mobile`,
`editor-markdown-usabilidade-rodada-2`, 2026-09-23). O hover do `app-botao-icone` só vale com
ponteiro que paira (no toque ficava grudado e um formato desligado parecia ligado). No celular,
escrevendo numa página editável, escopo e busca do caderno saem da frente e voltam ao sair do texto
(saída `focadoChange` do editor). Nos campos curtos (`[compacto]`) a barra só aparece com o campo
em uso, numa linha, embaixo do texto (`editor-markdown-espaco-para-escrever`). O autor administra suas
páginas com salvamento automático e controle de versão; em conflito, o texto local permanece visível
até o usuário recarregar a versão persistida. O mestre alterna entre o próprio caderno editável e os
cadernos dos jogadores em modo estritamente somente leitura; jogadores não veem cadernos alheios.
Sincronizações internas do Milkdown — como a troca da página ativa — não são tratadas como digitação
e, portanto, não disparam autosave nem avançam indevidamente o controle otimista de versão. As datas
usadas como versão são devolvidas pelo backend com os seis dígitos de microssegundos do PostgreSQL,
evitando perda de precisão entre um salvamento e o seguinte. Os controles `Salvar agora` e `Excluir`
têm hover contextual, resposta de pressão ao clique e respeitam `prefers-reduced-motion`.
No desktop, a janela pode ser arrastada, redimensionada e minimizada e preserva sua geometria no
navegador. A lista de páginas pode ser recolhida e se recolhe ao criar uma página; em janelas de
640px ou menos ela se sobrepõe ao editor para não estreitá-lo, e a largura mínima da janela é 440px.
O seletor de arquivo do fluxo de importação é acionado por um botão real e fica totalmente oculto;
sua área interativa nunca ultrapassa o botão de 32px no desktop ou 44px no mobile.
No mobile, o gatilho fica inline
ao lado de histórico e calculadora, ocupa a área útil ao abrir e alterna entre lista e editor.

A mesma janela oferece busca textual unificada com fontes combináveis conforme o papel: caderno do
mestre, cadernos dos jogadores e anotações das fichas. A autorização é aplicada no backend antes da
consulta; um resultado de página abre o caderno correspondente e um resultado de ficha navega para
a visualização completa em `#anotacoes`. A implementação usa full-text search português do
PostgreSQL (`websearch_to_tsquery`, `tsvector` e índices GIN); o banco continua autoritativo. O termo passa
por `backend/src/core/busca`, que aceita também o outro número de cada palavra e o começo dela.

O Caderno tem um terceiro modo, **Esquadrão** (`caderno-esquadrao-colaborativo.spec.md`): uma
página por campanha, editada em tempo real por todos os membros ativos ao mesmo tempo, com o mesmo
editor Milkdown das demais. O documento é um `Y.Doc` (Yjs, CRDT) persistido no Postgres com
projeção Markdown pesquisável (entra na mesma busca unificada acima); a sincronização usa REST
autorizado para o snapshot inicial e broadcast Socket.IO pós-gravação para o resto. Todo membro cria,
renomeia e edita páginas do Esquadrão; só o mestre exclui. A busca inclui o caderno do Esquadrão sem
expor conteúdo a quem não é membro da campanha. Presença e cursores remotos (`y-protocols/awareness`)
foram implementados na `P-039`: o `Awareness` roda sobre o mesmo `Y.Doc`, o gateway retransmite o
payload bruto (`caderno-esquadrao:presenca`) sem persistir nem decodificar, e o editor mostra o
cursor/seleção de cada colaborador (nome e cor) via `yCursorPlugin`, mais um indicador de
participantes no cabeçalho. A identidade usa a cor da ficha própria mais recentemente alterada
na campanha (`updatedDate` no resumo de membros; empate por maior id), com reserva estável se
não houver ficha válida ou a escolhida não tiver cor. Painel e janela externa renovam a cor
sem recriar o documento ao abrir, editar fichas próprias, reler membros e reconectar
(`caderno-cor-identidade-colaborador`, concluída). No mobile, a `P-041` corrigiu a navegação: abrir uma página existente ou
criar uma nova no modo Esquadrão agora troca a vista de lista para o editor, como já acontecia no
caderno privado. A spec fechou (`docs/specs/done/`).

**Vínculos à Biblioteca:** no Caderno pessoal e no Esquadrão, selecionar um trecho permite
“Vincular à Biblioteca…” pelo botão direito ou botão da barra (toque/teclado). O vínculo
Markdown guarda apenas ID e texto autoral; abre o leitor no modal, respeitando o recorte da
campanha e as permissões da API. Ocultação/exclusão retiram metadados do leitor sem apagar o
trecho. `CadernoVinculoBiblioteca` reaproveita busca/cartões/leitor e desliga presença na store
auxiliar para preservar a Biblioteca já aberta. O editor colaborativo propaga Markdown
sincronamente para manter a projeção persistida alinhada ao Y.Doc. Painel e janela externa
compartilham o fluxo. [Spec e evidências](../specs/done/caderno-vincular-trecho-biblioteca.spec.md).

**Papel ESPECTADOR (M8, `m8-01`…`m8-06` concluídas — módulo fechado).** Terceiro papel de campanha, independente de
`TipoUsuarioEnum`: entra por um convite próprio (`codigoConviteEspectador`, gerado junto do de
jogador e regenerado independentemente pelo mestre) e acompanha, em tempo real, só as rolagens
`PUBLICA` da campanha — nunca ficha, caderno, inventário, convite, membro ou controle de rolagem
(o backend recusa `ESPECTADOR` explicitamente em cada um desses módulos, não só esconde na UI). O
mesmo campo "Código de convite" da entrada resolve o papel no servidor a partir de qual dos dois
códigos bateu; o cliente nunca escolhe. O mestre gere os dois convites e troca um membro entre
`JOGADOR ↔ ESPECTADOR` em `CampanhaDetalhe` (nunca promove espectador direto a mestre — isso exige
virar jogador primeiro). O destino do espectador é uma rota própria,
`/campanhas/:id/espectador` (Painel do espectador) — cabeçalho compacto, selo "Modo espectador" e
um feed dominante e paginado de rolagens públicas, sem nenhum controle de escrita; o mestre pode
abri-la como prévia (mesmo payload que um espectador real recebe, nunca com privilégio de mestre) a
partir de um link no tile "Convite de espectador". O mestre também tem a Prévia de jogador
(`/campanhas/:id/previa/:usuarioAlvoId`, m8-04) — para um `JOGADOR` específico, monta a própria
visão de jogador (`CampanhaDetalheJogador`) com os dados calculados com a identidade dele (nunca do
mestre), em somente leitura: controles de edição e ações de ficha barrados, e nenhuma saída para
tela com o privilégio do mestre (`previa-jogador-visao-real`). O espectador e a prévia têm o acesso
"Cena atual" na rota compatível `/campanhas/:id/espectador/iniciativa`: resolve cena ativa pela
projeção própria, mesmo sem encontro. Com iniciativa preserva ordem/rodada/turnos; Investigação e
Resistência mostram agentes autorizados e rolagens públicas. Só Investigação monta
`DocumentosCenaEspectador`, com vínculos revelados ordenados, `DocumentoCartao` e `LeitorDocumento`
em modal voluntário. Lista e leitura direta usam endpoints de projeção que aplicam o mesmo recorte
ao mestre em prévia. Eventos e reconexão refazem consultas autorizadas; cancelamento e geração
impedem respostas antigas. Ocultação, remoção, troca de cena e `campanha:acesso-alterado` encerram
leitura indisponível. Nenhum controle de condução, edição ou presença de outros leitores aparece.
`m8-06` fechou o módulo com um gate de validação integrada — 4
contas reais (mestre, jogador com ficha, jogador dono de ficha nunca compartilhada, espectador)
contra o backend de verdade via REST + Socket.IO cru, confirmando que as cinco tasks anteriores
compõem corretamente entre contas (nenhum bug de backend achado) e corrigindo dois achados da
verificação visual integrada: o botão "Ver Iniciativa" sem receita de estilo nas duas páginas
(m8-05) e `contratos-gerados.ts` desatualizado desde que a `m8-05` acrescentou `encontroAtivo`.

### Ficha de jogador — `backend/ficha`, `frontend/ficha`

CRUD completo com a matriz de permissões §14 arbitrada **só no service**, validação do documento
contra `shared/regras` antes de persistir, e concessão/revogação de acesso de visualização
(`usuario_ficha_acesso`).

As habilidades permanentes de custo 0 E entram nas fórmulas compartilhadas, sem regra duplicada
na UI ou no backend: `Tanque` (e a Maestria de Vigor) alteram Vida e resistência das Proteções
equipadas, mas só somam nos tipos de dano **nativos** da Proteção-base do catálogo — um tipo criado
por uma modificação (ex. Químico da modificação Hazmat sobre uma Armadura Pesada, cuja resistência
nativa é Físico/Balístico) recebe só o bônus da própria modificação, nunca o de Vigor/Tanque
(`P-029`, corrigido). Adicionar/remover a habilidade aplica apenas o delta à Vida máxima persistida,
preservando ajustes manuais. Criação, edição, visualização e Encontro usam o mesmo motor e propagam
`habilidades` aos fallbacks; o resumo público da ficha (mini-card do Esquadrão) e o mapper do
Encontro (cartão da Iniciativa) aplicam a mesma soma "efetiva" (amplificadores + equipamento) que a
ficha já mostrava — os três lugares exibem sempre os mesmos números de Vida/Energia/Defesa/
Esquiva/Bloqueio (`P-030`, corrigido).

A tela de visualização (`FichaVisualizacao`, componente reusável) é um **layout de três colunas**
(Identidade · Atributos · Status com abas internas), com **toda edição no próprio lugar** — nada
de página de formulário separada. Editores prontos: atributos e maestria (com modificador de teste
e ajuste manual de dados/`dadosTeste` por atributo, este último só afetando a contagem de dados
rolada, nunca o valor exibido nem os derivados; em edição, os atributos viram uma lista vertical —
nome completo + steppers — em vez da grade compacta do modo leitura), vitais, sanidade e
lesões, habilidades (com filtro e contador), inventário completo (itens, modificações,
amplificadores, fragmentos Potencializador — "Aplicar em..." num item (`m3-35`; cardápio "em um
item" com 4 destinos exclusivos — dano [`N× maior dado do alvo`, dano de verdade], teste, **efeito**
[`m3-68`: tipo `EFEITO` próprio, descritivo — reforça o efeito do item, ex.: "Em Chamas" de uma
granada, nunca soma no dano] e resistência; "uma única função" por item, checado por
`existeFragmentoNaMesmaFuncao`) ou "Consumir" pro bônus permanente do agente (teste/Defesa/dano do
Corpo, cardápio fechado por módulo, `m3-64`;
consumir sempre deixa um registro incondicional na aba Extras, acima da Afinidade — não depende da
sequela "Rejeição Biológica", que é evitável — e é **removível**: desfaz o bônus, a Energia Máxima e
devolve o item ao inventário, mas não mexe na sequela já gerada) — e fragmentos Construtor (nascem
com o bônus fixo do módulo já aplicado como modificação automática — Arma ganha dano/teste, Proteção
ganha resistência/Esquiva/Bloqueio/Defesa, `m3-65`; Munição não modifica item, tem a ação própria
"Recarregar" que debita Energia e concede dano por 1 cena, reset manual; modificações comuns
adicionadas a um Construtor custam o dobro e não pesam; `m3-69`: o form de item custom ganhou um
seletor "Base" — escolher uma arma/proteção real de `CATALOGO_ITENS[categoriaEmprestada]` trava
dano/informação/resistência com os valores daquele item e pré-preenche o peso, "Outra" continua livre
pra homebrew; `calcularStatItem` funde a Resistência de um Construtor Proteção com o bônus do módulo
desde essa task — antes só Proteções/Armazenamento eram elegíveis a esse bloco) —, sub-inventários,
custom), Limite mínimo
Itens custom do inventário do agente podem ter nome, descrição, custo e peso corrigidos pelo lápis
“Editar informações”. A ação abre uma `p-dialog` real que reutiliza integralmente o formulário e o
contrato visual da criação, já preenchido; categoria e campos mecânicos ficam bloqueados, e salvar
preserva quantidade, modificações e todos os demais dados. Item de catálogo não oferece a ação. O
inventário do esquadrão não participa desse fluxo e permanece sem edição de informações.

O card de cada item também resume as modificações que têm efeito estruturado ou nota livre, no
formato `Nome: descrição`; efeitos de uma mesma modificação mantêm o separador ` · ` do motor e
modificações diferentes usam `; `. A linha fica imediatamente acima da contagem de cenas/disparos
e não aparece para modificação puramente cosmética. É derivação exclusiva do frontend; chips e
contratos compartilhados permanecem inalterados (`descricao-modificacoes-item-inventario`).

de Energia/Anomalia Biológica (`m3-67`: `(Vigor + Destreza) × 2` — abaixo dele, aviso não-bloqueante
na aquisição de fragmento e, na aba Extras, os efeitos calculados como texto informativo (−15
testes, −10 Defesa, teto de 10% da Vida Máxima) + atalho pra pré-preencher o trauma "Limiar da
Humanidade" na aba Sanidade, sem nunca disparar sozinho), identidade (origem,
personalidade, afinidade de fragmentos), história privada, anotações e dinheiro. Extras possui a
subnavegação persistente **Identidade / Fragmentos** (`m3-71`), com ícones canônicos e painel interno
rolável limitado à altura de Agente/Atributos no desktop e ao viewport em telas empilhadas.
Persistência **otimista + em lote**, com
merge de edição concorrente — a lógica (~18 handlers `ajustar*` + progressão) mora em
`FichaEdicaoService` (`@Injectable()` sem `providedIn: 'root'`, uma instância por página via
`providers: []`), reusado por `VisualizarPage` (`/painel/:campanhaId/ficha/:id` e `/fichas/:id`) e
por `CampanhaDetalhe` (m2-20, ficha embutida na visão do jogador). O mesmo padrão vale para
`FichaRolagemRegistroService` (m2-21): a flag "Rolagem oculta" e o registro do histórico (m3-27)
moram na página porque no painel do jogador o toggle está **fora** do card (coluna lateral)
enquanto o teste de atributo e o dano continuam sendo rolados de dentro dele.
O controle relacional de visibilidade da ficha completa pede confirmação antes de persistir: fica
compacto junto ao avatar no desktop e migra para o menu de ações no mobile. Mudanças reais de
`oculta` em ficha vinculada emitem `ficha:visibilidade-alterada` na sala da campanha — só com
`campanhaId`, como `ficha:removida-da-campanha`; vincular ficha já oculta (ou criatura) não emite o
resumo `ficha:criada`, só o invalidador `ficha:recortes-alterados` (`FichaService.
emitirFichaEntrouNaCampanha`). Detalhe, prévia e a grade da cena sem iniciativa refazem o recorte
REST autorizado, fazendo a ficha sumir ou reaparecer sem F5.
Na visualização completa, o menu de dono/mestre oferece **Remover da campanha** somente para ficha
vinculada; a desatribuição é direta e retorna ao acervo após o backend confirmar.

Item custom ganhou a categoria de sistema `SEM_CATEGORIA` (`ItemCategoriaEnum`, sem capítulo
correspondente em `sistema-v4.1.3.md` — bucket organizacional puro, nunca ganha item de catálogo):
disponível só no seletor de categoria do form de item custom (ficha, esquadrão, calculadora
"Compras"), nunca como aba do catálogo navegável. Item dessa categoria é sempre empilhável (cai na
grade dupla, junto de Medicinal/Operacional) e nunca modificável (sem Dano/Resistência/"encaixa em"
no form, sem painel "Modificar").

Input `modo: 'padrao' | 'compacto'` no componente: `'compacto'` reduz as 3 colunas pra 2
(Identidade/Vitalidade/Reações/Resistências ao lado do card de Status) e corta a barra de abas ao
trio Informações/Inventário/Habilidades, some com Prestígio, Sanidade, Extras e História, e leva
Atributos + Combate pra aba Informações (uso de `CampanhaDetalhe`, coluna estreita numa tela larga
— ver seção "Painel de campanhas" acima). No mobile a tela vira **HUD fixo no topo + barra de
navegação no rodapé** (não empilhamento de colunas) — por breakpoint real de viewport, não pelo
`modo`; em `'compacto'` a barra some com os destinos que não existem nesse modo. As barras de
Vida/Energia usam `app-barra-recurso[tamanho="compacto"]`: a grade as mantém lado a lado quando a
coluna comporta as duas e as reflui no mobile; a variante do primitivo reduz apenas sua densidade
interna, nunca impõe largura ao consumidor. A aba História tem caixa própria expansível (não herda
o teto de leitura de Anotações), preenchendo a coluna de Status no desktop e liberando o texto para
crescer no mobile.

Rolagem de dados: gramática v4 (mais **contas** na quantidade de dados e no bônus fixo, 2026-10-03: o guia de
fórmulas ganhou quatro seções sobre elas), presets, teste de atributo, dano de item, iniciativa automática,
calculadora flutuante e **histórico persistido** com visibilidade `PUBLICA`/`PRIVADA`. A "Rolagem
rápida" ganhou um **montador de expressões** opcional (`ui-35`/`ui-36`/`montador-rolagem-ajustes`,
`MontadorRolagem`, `frontend/.../shared/montador-rolagem/`): caixa flutuante arrastável (mesmo
primitivo `app-painel-flutuante` da `CalculadoraFlutuante`, gatilho inline no início do input,
estilo do botão "Rolar") com um teclado de tokens (dado — ícone real + rótulo `D{faces}`
sobreposto, clicar de novo soma quantidade no lugar de duplicar o termo, `incrementarUltimoDado`
em `montador-rolagem.util.ts` —, atributo, `kh`/`kl` sempre 1, `cm` com N ajustável, tipo de dano,
atalhos `CORPO`/`FURTIVO`) que escreve na mesma `FormControl` do input de texto original — o
input continua existindo e editável, os dois convivem — mais duas ações compostas ("Dado por
Propriedade + Ajuste" → `(ATR±n)dM`, "Repetir tudo" → `(<fórmula>)#N`) que fecham parênteses
sozinhas para evitar o erro mais comum de montar essas duas formas na mão, e um rodapé fixo
(Apagar último/Limpar/Rolar) sempre visível dentro do painel. `validarFormula` continua sendo
quem decide o que é aceito; a `montador-rolagem-ajustes` estendeu o motor
(`shared/src/motores/v4/rolagem/`) só nas duas formas sancionadas pela spec —
`(ATR*Y)dM` (quantidade `atributo*multiplicador`, piso zero, sem desvantagem intrínseca) e
`(termos-de-dado)[TIPO]` (grupo fechado tipando todos os pools internos) — e corrigiu a
composição por botão: todo clique de dado novo entra como termo aditivo (`+dM`),
`reposicionarOperadorPool` repõe `kh`/`kl`/`cmN` num dado elegível (`kh`/`kl` mutuamente
exclusivos, `cm` convive com qualquer um dos dois), e o tipo de dano só escreve com um
alvo elegível. Um segundo relato ao vivo do autor (2026-09-17) corrigiu mais um defeito e três
ajustes de UI do painel: clicar num atributo "bare" (sem dado ainda) e depois num dado volta a
fechar `ATRdM` (atributo como fonte de dados, ex.: `FORd20`) em vez de somar `+dM` do lado —
`adicionarDado`/`ATRIBUTO_NO_FINAL` em `montador-rolagem.util.ts` reconhecem esse caso e concatenam
direto, igual ao comportamento original da `cd1205a` que um `fix` seguinte (`242c5b0`, ao introduzir
o `+` automático de segurança dos outros casos) tinha quebrado sem perceber; a seção "Editar"
(operadores, parênteses, dígitos) passou a vir antes de "Dado" no teclado; o corpo do painel ganhou
padding (texto/tiles encostavam nas paredes internas da caixa); no mobile a caixa agora preenche a
tela inteira (só recuando por `safe-area-inset` de notch/home indicator, não mais por uma margem
decorativa de 16px que sobrava nos quatro lados); no desktop o tamanho de base subiu +50% de largura
e +25% de altura (380×580 → 570×725) e a janela ganhou uma alça de redimensionar por arraste no
canto inferior direito (`iniciarRedimensionamento`/`aoMoverPonteiroRedimensionar`, mesmo racional de
`CadernoFlutuante.iniciarRedimensionamento`, mas com estado local — sem store, sem persistência —
e **sem** maximizar, pedido explícito do autor). Um terceiro relato ao vivo do autor, ainda
2026-09-17, mudou dois comportamentos de composição: `⌫` (`apagarUltimoBloco`) agora remove o
**último bloco aditivo** inteiro (o último termo top-level com o `+`/`-` que o antecede, sem
cortar dentro de `(...)`/`[...]`) em vez de um caractere por vez; e `reposicionarOperadorPool`
(que reposicionava sempre no **último** dado) passou a varrer da **esquerda pra direita** — ou a
partir do dado sob o **cursor do visor**, quando o jogador clicou/digitou ali (`cursorVisor`,
atualizado só por interação real com o `<input>`, nunca por clique nos outros botões) — e usa o
primeiro dado que ainda não tem **exatamente** aquele operador; um clique redundante (dado já tem
exatamente `kh`, ou já tem exatamente `cm1`) pula pro próximo dado. O critério é o operador exato,
não a família: um dado com `kh` não bloqueia um clique de `kl` nele (troca em vez de pular),
preservando o toggle `kh`↔`kl` já estabelecido. Um quarto relato, ainda 2026-09-17, refinou o
apagar pra blocos menores ainda: `apagarUltimoBloco` virou uma cadeia de regras (tag `[...]` → `cmN`
→ `kh`/`kl` → `#N` → dado cru `NdM` → grupo `(...)` inteiro → atributo/atalho → número → operador
solto), cada uma removendo só a peça mais específica do final da fórmula — em `VIGd20khcm1`, `⌫`
agora desfaz `cm1`, depois `kh`, depois `d20`, depois `VIG`, um clique por vez. E achou por que os
botões de "Tipo de dano" (F/B/E/Q/G) não tinham cor nenhuma apesar do SCSS já prever `--dano-*` por
tipo: especificidade — `app-botao[variante="secundario"][estilo="contorno"]` tinha uma regra de
severidade em `botao.component.scss` mais específica que a do componente pai, sempre vencendo.
Corrigido pelo padrão já estabelecido na `ui-29d` (`ValorEditavel`/`variante="herdado"`): omitir
`[variante]`/`[estilo]` desses cinco botões, deixando o SCSS do montador pintar livre (cor + fundo
`-dim` + borda, mesma paleta do chip de `resultado-rolagem`). O mesmo defeito de especificidade
existia em PROF/NIV (`--extra`) — `P-022`, corrigido depois com o mesmo padrão (ver `HISTORY.md`
2026-09-18). A instância do
painel subiu para um nível
persistente da visualização da ficha —
uma única caixa que sobrevive à troca de aba, gatilho continua só na aba Rolagens.
`FichaRolagensPainel` (visor+presets **e** o botão "Rolagem oculta") também sobrevive à troca de
aba assim, alternando só `oculto()` — desde que a raiz inteira do template (não só
`<app-ficha-rolagens>` de dentro) receba a classe `--oculto` quando escondido, senão o botão
"Rolagem oculta" (que é irmão dela, não filho) vaza visível pras outras abas de Status (achado ao
vivo pelo autor, corrigido). A barra "Rolagem
rápida" em si (visor + `MontadorRolagem` + "Rolar") foi extraída de `FichaRolagens` pro componente
`RolagemRapida` (`frontend/.../ficha/componentes/rolagem-rapida/`, controlado por inputs
`atributos`/`proficiencia`/`nivel`/`atalhosDano`/`podeRolar`/`rolagemOculta`/`cor`/`oculto` + output
`rolagemFeita`) — reusada pela aba Ataques da ficha de criatura (`CriaturaVisualizacao`, sem
`proficiencia`/`nivel`/`atalhosDano`, que a criatura não tem), que nunca teve rolagem avulsa por
fórmula livre antes disso. O ícone da aba "Rolagens" (jogador) é `'d6'` (era `'rolagens'`, removido
do `IconeNome` por ficar sem consumidor); o gatilho do Montador usa `'dado-mais'` (`'dado'` + selo de
"+" no canto, mesma técnica de `olho-rolagens`); o dado D3 do teclado de tokens ganhou ícone próprio
(`'d3'`, prisma triangular desenhado à mão) em vez de cair no fallback genérico — `ICONE_POR_FACES`
de `montador-rolagem.component.ts` e `resultado-rolagem.component.ts` (os dois mapas sempre andam
juntos) ganharam a entrada `3: 'd3'`. Cada ficha
tem uma **cor de identidade** própria (`m3-61`, coluna `ficha.cor`, swatch no cabeçalho —
`ajustavelAmplo()`), independente do `--accent` de tema por usuário: colore o total/crítico de toda
rolagem daquela ficha (bandeja de dados, histórico, feed "Rolagens Recentes" do painel de
campanha), via REST e WebSocket; sem cor definida, cai no `--accent` de quem visualiza. Cada ficha
também tem um **avatar** opcional (`m3-62`, coluna `ficha.imagem_url`): `<img>` real no lugar do
placeholder decorativo no cabeçalho (com selos de trocar/remover, `ajustavelAmplo()`) e no card do
acervo — upload/remoção via `POST`/`DELETE /ficha/:id/imagem` (multipart, endpoint dedicado fora do
`PUT` genérico), persistidos **imediatamente** (sem o debounce dos demais campos), com o arquivo
guardado em disco local (dev) ou Cloudflare R2 (produção) atrás de `ArmazenamentoProvedor`
(`backend/src/core/storage/`), escolhido por `ARMAZENAMENTO_PROVEDOR`. O card do acervo usa a
mesma receita visual do card de ficha do Esquadrão (`CampanhaDetalhe`, `m3-52`): borda + listras
diagonais do avatar seguem `--cor-ficha` (`color-mix` sobre `--border-strong` sem cor definida) e o
hover sustentado sobre o avatar abre um preview 300×300 sem recorte
(`agendarPreviewAvatar`/`cancelarPreviewAvatar`).

**Acervo (`/fichas`, `FichaAcervo`): lista única, A–Z, com filtro por tipo (`m4-11`, `m4-12`).** A tela mistura
agentes, criaturas e NPCs numa só grade (`.acervo__lista`), ordenada por nome (`itensExibidos`:
`Intl.Collator('pt-BR', { sensitivity: 'base' })`, acento e caixa ignorados, desempate por `id`; ordem de apresentação,
o `ORDER BY ficha.nome` do backend não tem essa colação) — sem cabeçalhos de bloco, sem a trava de duas linhas e sem
rolagem interna: quem rola é a página, e os cartões de uma linha se igualam em altura (`align-items: stretch`). O
`<select>` "Filtrar por tipo" (Todos/Agentes/Criaturas/NPCs, `TIPOS_ACERVO`) filtra essa lista; um tipo sem ficha mostra o
estado vazio do tipo ("Nenhuma criatura ainda."), e a contagem do cabeçalho do card acompanha a lista exibida. O card é um
componente único (`CartaoFichaAcervo`, `frontend/.../ficha/componentes/cartao-ficha-acervo/`) com recorte por tipo —
comum a todos (moldura, avatar, chip de campanha, kebab); agente mostra
`rotuloClasseCompleto(classe, arquetipo)` · Nível · **Patente** (`rotuloPatente`) · Vida/Energia; criatura mostra Ameaça ·
NA · VD · Vida/Defesa; NPC mostra Categoria/Nível e recursos salvos, sem Energia para Civil. Com os tipos misturados, o
cartão ganha uma **etiqueta de tipo** (AGENTE/CRIATURA/NPC, `app-chip variante="sutil"`, `rotuloTipoFicha` em
`rotulos-ficha.ts`) ligada pelo input `mostrarTipo` — só o acervo a liga; a campanha do mestre usa abas (o tipo vem da aba,
`m4-15`) e a do jogador (`campanha-fichas-especiais`) não a liga. O menu (⋯) e o preview do avatar continuam na raiz da
página (`position: fixed`). Link do card por tipo: agente → `/fichas/:id`; criatura → `/fichas/criatura/:id`; NPC →
`/fichas/npc/:id`.

**Criar criatura fora de campanha (`m4-11`).** `FichaCriaturaCriarDto.campanhaId` passou a aceitar
`null` — botão "Criar criatura" no acervo, visível só a quem é mestre de **alguma** campanha
(`CampanhaRepository.contarCampanhasComoMestre`, já existente, reusado sem SQL novo); o backend
aplica a mesma trava (`FichaService.criarFichaCriatura`), recusando com 403 quem não é mestre de
campanha nenhuma. As rotas `/fichas/criatura/nova`/`:id` (sem `mestreCampanhaGuard` — não há
`:campanhaId` de campanha nenhuma pra guardar) reusam `CriaturaCriar`/`CriaturaVisualizar` com
`campanhaId` opcional, mesmo padrão de `FichaCriar`/`FichaVisualizar` (m3-28): resolvido da rota
quando presente, ou do próprio payload da ficha carregada quando não. Atribuir uma criatura/NPC
solta a uma campanha agora exige que o dono seja **mestre** daquela campanha (não só membro) —
coerente com quem pode criá-la — e **nunca** emite `ficha:criada` na sala (o evento monta o resumo
na forma de jogador e vazaria nome/vida a todo membro antes de qualquer revelação deliberada,
mesma razão já valendo para a criação). Dois defeitos vivos, alcançáveis pelos mesmos controles do
acervo desde que criaturas passaram a listar lá, foram corrigidos junto: `duplicarFicha` fixava
sempre `tipo: JOGADOR` (duplicar uma criatura pelo menu criava um agente com `dados` de criatura) —
agora ramifica pelo `tipo` da ficha original (`FichaRepository.recuperarPorId` passou a devolver
`tipo` via o mesmo `JOIN tipo_ficha` de `colunasResumo()`).

### Ficha de criatura — `backend/ficha` (`m4-03`) + assistente de criação (`m4-04`)

`POST /ficha/criatura` cria uma ameaça: dentro de uma campanha, só o **mestre** daquela campanha
pode (`UnauthorizedAccessException` para qualquer outro papel); solta (`campanhaId: null`, `m4-11`
— ver o bloco no topo do arquivo), exige ser mestre de **alguma** campanha. Dono é sempre o próprio
mestre (sem delegação como em jogador). `GET`/`PUT /ficha/criatura/:id` reusam as mesmas checagens de
permissão de `recuperarFicha`/`alterarFicha` (dono/mestre/concessão, §14); exclusão
(`DELETE /ficha/:id`) e concessão/revogação/listagem de acesso (`/ficha/:id/acesso*`) são 100%
agnósticos de tipo e reusam as rotas de jogador sem endpoint próprio. Validação de domínio é só
`validarFichaCriatura` (`shared/regras/criatura`, `m4-02`) — nenhuma regra de criação duplicada
no backend. Invisível a jogadores por padrão — **não** é o campo `oculta` (que aqui só nasce
`false` e serve pra outra coisa, revelação manual futura de `m4-09`) quem garante isso, é a
própria condição de acesso: `listarVisiveisParaUsuario`/`recuperarFicha` só liberam o dono
(sempre o mestre) ou quem tem `usuario_ficha_acesso` — confirmado ao vivo na `m4-04` (jogador
sem concessão recebe lista vazia e 403 direto na criatura). A criação **não** transmite
`ficha:criada` na sala `campanha:<id>` (diferente de jogador) — esse evento vazaria nome/vida da
criatura a todo membro antes de qualquer revelação deliberada, contradizendo a regra de
invisibilidade; a edição segue transmitindo `ficha:alterada`, seguro porque a sala `ficha:<id>`
já exige a mesma permissão de visualização para entrar. DTOs de operação próprios
(`shared/src/dtos/ficha/ficha-criatura-operacao.dtos.ts`) — ver seção 6. Importação administrativa
(`POST /ficha/importar`, `FichaImportarDto` em `ficha-arquivo.dtos.ts`) cria criatura/NPC solta a partir do
arquivo JSON do acervo com a validação da **edição** (sem `validarRealocacaoAtributos` da criação). Listagem de criaturas
por campanha (mini-cards, sem abrir a ficha completa) ganhou a subseção "Criaturas" do painel do
mestre no `m4-04b` — ver o parágrafo do `CampanhaDetalhe` acima; revelação/visibilidade seletiva
continua em aberto para `m4-09`.

**Assistente de criação** (`frontend/src/app/modules/ficha/paginas/criar-criatura/`,
`CriaturaCriar`) — rota `/painel/:campanhaId/criatura/nova`, guardada por
`mestreCampanhaGuard` (`frontend/core/guards/`, novo: consulta `CampanhaService.listarMembros`
e redireciona a `/acesso-negado` quem não é mestre daquela campanha — mesmo espírito de UX do
`adminGuard`, mas escopado à campanha em vez do tipo global). Trilha vertical + resumo
operacional progressivo, mesma filosofia visual do guia de jogador (`FichaCriar`), mas
componente e roteiro totalmente separados — 12 passos fixos (Identidade → Ameaça → Atributos →
Modificadores → Saúde → Defesa → Resistências → Regeneração → Porte e Deslocamento → Ataques →
Habilidades → Revisão), sem passos condicionais (o roteiro do "Guia de Criação de Ameaças" não
varia por escolha, diferente do de agente). Todo cálculo vem de `shared/regras/criatura`
(`m4-02`) via `computed`; nenhuma fórmula reimplementada. O passo // Revisão chama
`validarFichaCriatura` (a mesma função que o backend chama antes de persistir) para decidir se
o botão "Registrar criatura" habilita — em vez de replicar cada regra de coerência como trava de
passo separada. Sem rascunho persistido (decisão de abertura: a task não pede retomada, e
diferente da ficha de jogador o risco de perda é baixo — o mestre não perde a própria ficha).
`nome` da ficha (nível DTO) é sempre a `designacao` da Ficha de Identidade — sem campo
duplicado. Verificado ao vivo (Postgres+backend+frontend reais, dois usuários — mestre e
jogador): reproduz "A Estátua" ponta a ponta com os mesmos valores do documento (Vida Máxima
1.050, Defesa 30, custo de resistências 52/60, Atributo Efetivo de cada linha), persiste
corretamente e o jogador sem concessão não a vê (§14). Pendência registrada — ver seção 7.

**Visualização/edição** (`frontend/src/app/modules/ficha/componentes/criatura-visualizacao/`,
`CriaturaVisualizacao` + página `paginas/visualizar-criatura/`) — rota
`/painel/:campanhaId/criatura/:id`, mesma guarda de mestre da rota `nova`; resolve a pendência da
`m4-04` com tela dedicada (não um `modo` novo em `FichaVisualizacao`). O cabeçalho da página
(`visualizar-criatura.page.html`) não tem menu "⋯" (removido — duplicava 100% de
`app-coluna-acoes`, que já vira barra fixa de ícones no rodapé no mobile); todas as ações
(Histórico, Anotações, Calculadora, Caderno, Rolagem oculta, Acesso, Ocultar/Excluir ficha) vivem
só na coluna. Barra superior própria do
componente (`criatura__topo`, rótulo + régua + `chip-classificacao` `FICHA-CRT-{id zero-padded}`,
igual estrutura de `ficha-visao__topo` do jogador — não fica na página) seguida de dashboard de 3
colunas — Identidade (avatar com cor de identidade via `<input type="color">`, upload de imagem e
seletor de enquadramento — ver adiante —, designação, chips de classificação Origem/Porte/
Comportamento, NA em destaque, VD/Tenacidade/Defesa, Vida, Resistências em grade compacta,
Fraquezas em grade de **2 colunas**, divergência deliberada do mockup — que mostra 1) · Atributos
(grade Físicos/Mentais de cards "sigla + valor + Atributo Efetivo + rolar"; o seletor de Modificador
de 4 barras não fica no card — só dentro do modo de edição) · Status com **4 abas** (`AbaCriatura =
'geral' | 'descricao' | 'ataques' | 'habilidades'`, também divergência deliberada do mockup — que
mostra 2): Geral (Cadência + Bônus de Iniciativa + Deslocamento na mesma linha — deslocamento é um
terceiro item de `.criatura__stats--info`, não card próprio — e Regeneração opcional abaixo),
Descrição (Conceito/Gancho/Motivação, Natureza Física/Tema de Horror, Anotações), Ataques (com a
barra "Rolagem rápida" — `app-rolagem-rapida` — acima da lista de ataques, mesma barra/Montador da
ficha de jogador) e Habilidades (cada uma sua própria aba, grades de cards, Ataque com botões Teste
e Dano) — mesmo
shell/padrões de `FichaVisualizacao` (jogador) e dos blocos canônicos de
`docs/design/tema/_componentes.scss`, alvo de fidelidade
`docs/design/examples/ficha-de-criatura.html`. Abas sempre ocupam 100% da barra (`flex: 1 1 0` em
cada `.criatura__aba` — divergência deliberada do `.abas` canônico, que é do tamanho do conteúdo).
Edição no próprio lugar campo a campo, igual liberdade da ficha de jogador; `FichaEdicaoCriaturaService`
faz o mesmo papel de `FichaEdicaoService` (debounce + `PUT` em lote). Nas listas de item
(`criatura-ataque-lista`/`criatura-habilidade-lista`/`criatura-resistencia-lista`, esta última
reusada por Resistências e Fraquezas) editar/remover por item só aparecem depois de um clique no
botão "Editar"/"Concluir" do cabeçalho da lista (`modoEdicao`, local a cada lista) — "Adicionar"
continua sempre visível, só as ações destrutivas/por-item exigem entrar no modo. Dois blocos fogem
do "edita direto no valor" e usam lápis de seção, como o lápis de Atributos da ficha de jogador:
**Classificação** (os quatro chips viram selects rotulados de uma vez, porque trocar um chip por um
select fazia a linha saltar) e **Atributos**, este com **rascunho + Salvar/Cancelar** — a
distribuição de Modificadores é cota fixa (2 Forte / 3 Médio / 3 Fraco / 2 Frágil,
`shared/regras/criatura`), então emitir a cada clique deixava a ficha inválida e o backend recusava
a gravação; o Salvar só libera quando `validarFichaCriatura` não acusa mais violação de modificador.
No editor de Ataques, a primeira linha é Custo de ação/Nome/Atinge área; Teste/Dano/Dano crítico
dividem a linha seguinte em três colunas iguais e Efeito adicional é um `textarea` inteiro. No
editor compartilhado de Resistências/Fraquezas, Tipo/Subtipo/Valor dividem uma linha única; os dois
desenhos foram confirmados em `1920×1080` e `360×800` sem overflow.
Dois cuidados que valem pra qualquer tela: `<select>` de edição usa `[selected]` na `<option>` (com
`[value]` no `<select>` as opções do `@for` ainda não existem e o controle abre na 1ª), e `.botao`
precisa ser copiado pro SCSS de cada componente (a definição da página não atravessa o
encapsulamento). O refinamento mobile mais amplo de criatura/NPC foi concluído em `m4-10`; ver `docs/specs/done/m4-10-refinamento-mobile-criatura-npc/m4-10-verificacao.md`.

**Enquadramento do avatar (pan/zoom) — jogador e criatura.** Retomada do que `m3-62` tinha deixado
fora de escopo ("crop/editor de imagem no client"), sem processamento de imagem no servidor: só um
metadado (`FichaImagemFocoDto { x, y, escala }`, percentual + zoom, coluna `imagem_foco` JSONB) se
soma a `imagemUrl`, aplicado no avatar via `object-position` + `transform: scale()`. Componente
reusável `AjusteEnquadramentoImagem` (`frontend/.../componentes/ajuste-enquadramento-imagem/`) —
arraste nativo (`pointerdown/move/up`, sem lib) + slider de zoom — renderiza como painel sobreposto
abaixo do avatar nos dois componentes (`FichaVisualizacao`/`CriaturaVisualizacao`). Selecionar um
arquivo novo abre o seletor automaticamente antes do upload; um selo dedicado (canto livre do
avatar) reabre o seletor pra reajustar uma imagem já salva, sem reenviar arquivo. `imagemFoco`
viaja pelo `PUT /ficha/:id` genérico (como `cor`), não pelo endpoint multipart de imagem — são só
números. O rodapé do seletor é `Cancelar` (secundário) → `Confirmar` (primário), ambos no degrau
`medio` de `app-botao`; no mobile o painel se centraliza sob o avatar e mantém dois alvos de 44px
sem corte. Remover a imagem zera o enquadramento junto (sem metadado órfão). Ícone de rolagem
**d20** (não d6) em todo gatilho da ficha de jogador — o sistema só tem testes `Nd20kh1±mod`, então
a troca de `nome="dado"` → `nome="d20"` (`app-icone`) foi total, sem glifo de d6 sobrando em lugar
nenhum.

**Polimento de UI — `m4-04b`:** passo // Identidade ganhou upload de imagem de registro (mesmo
padrão de avatar do guia de jogador, `FichaService.alterarImagem`, segundo request em sequência
após criar a ficha — layout `.guia__campos--base`, caixa à esquerda + Designação/Origem à
direita); revisão de espaçamento entre campos consecutivos fora de um `.guia__campos` (regra
`.campo + .campo` que faltava — campos ficavam colados sem gap) e entre um grid de cards
(Resistências/Fraquezas/Ataques/Habilidades) e o botão "+ Adicionar" logo abaixo.

**Polimento de UI — `m4-04c`:** passo // Atributos trocou o bloco único "Base do VD" (texto
corrido, cortava o stepper no mobile por `.atributo` não ajustar `grid-template-columns` nesse
breakpoint) por 3 cards `.stat` — Base e Limite estáticos, Pontos de Ajuste com um contador real
`gasto/total` (`pontosAjuste()`, mesma fórmula soma-acima-da-Base de
`validarDistribuicaoAtributos` do guia de agente) que trava `passoValido()` em saldo 0, mesmo
padrão do "Saldo de distribuição" do guia de jogador. Dois ajustes decorrentes: os dez atributos
agora nascem na Base ao definir o VD (`mudarVd()`, só na primeira visita ao passo — não apaga uma
distribuição já feita ao voltar e reajustar o VD) em vez de ficarem fixos em `1`; e o piso da
Realocação por atributo passou de `0` para `max(0, Base − 3)`, respeitando o teto de "até 3 pontos"
do documento (sem efeito para VD ≤ 40, onde `Base − 3` já é negativo).

### Guia de criação de ficha — `frontend/src/app/modules/ficha/paginas/criar/`

Rota `/painel/:campanhaId/ficha/nova` (`m3-57`/`m3-58`/`m3-59`) — mesmo componente `FichaCriar`
montado de novo, sem `campanhaId`, em `/fichas/nova` (acervo, m3-28: ficha avulsa, sem campanha).
`FichaCriarDialog` (o formulário único antigo) **não existe mais no código**: era a última
consumidora quem faltava migrar. Tela única por passos — trilha vertical + resumo operacional
progressivo que nunca antecipa classe/Nível/dinheiro antes da escolha real —, rodando sobre
`shared/regras` sem nenhuma chamada ao backend até o "Criar ficha" final. Sem `campanhaId`
(`null`), o guia pula `listarMembros`/`listarFichas` (sem esquadrão, sem seletor de dono no passo
01) e o passo 03 solicita Nível e Prestígio exatos; em campanha, as médias calculadas continuam
como padrão e podem ser sobrescritas manualmente. Ao final, `POST /ficha` sai sem a chave
`campanhaId` quando a ficha é avulsa e
o guia termina em `/fichas/:id`, não em `/painel/.../ficha/:id`. Passos: **01 Base** (dono, só
mestre — não aparece sem campanha —, + codinome + cor de identidade, `m3-61`, + avatar opcional,
`m3-62`: o `File` fica só num signal local até "Criar ficha" — nunca no rascunho salvo em
`localStorage` — e sobe num segundo request, em sequência, logo após o `POST /ficha`) · **02 Classe** (classe/arquétipo, bônus fixo de
atributos, Habilidade Inicial, Saúde base sem Nível/atributos ainda) · **03 Novo agente** (motivo
de entrada + médias de Nível/Prestígio pré-calculadas da campanha, `calcularNovoAgente`, memorial
de cálculo e sobrescrita exata; sem campanha, valores exatos informados diretamente)
· **04 Atributos** (orçamento de 4 pontos de criação,
`calcularOrcamentoAtributos`/`validarDistribuicaoAtributos`) · **05 Habilidades** (só existe com
classe escolhida; vem **antes** de Identidade na trilha — só depois de escolher habilidades o guia
sabe se um Experimento vai ter Peculiaridade, e portanto não vai ter Origem; sempre presente: pacote
inicial obrigatório de 4 Gerais, 2 Gerais + 1 de Classe/Arquétipo ou 2 de Classe/Arquétipo; Civil
escolhe 3 Civis; compõe ainda as vagas de `calcularProgressaoAcumulada`, sem duplicatas —
Experimento não ganha vaga extra, escolhe Peculiaridade pelo mesmo pacote de qualquer outra classe;
o seletor "Adicionar do sistema" (`FichaHabilidadeSeletor`, mesmo componente da ficha viva) busca
por Título, Descrição ou Ambos — `I-028`, `escopoBusca`, padrão Título)
· **06 Identidade** (Personalidade + Origem com catálogo de Formações e `Outra`, imutáveis para o
dono após a criação; desde `m3-75`, `criar()` trima as pontas de todo campo de texto livre —
`personalidade`, `origem.nome/.descricao/.saberDeCampo`, cada `formacao[].texto/.parametro` e
`especialidade.gatilho/.efeito` — só na montagem persistida, nunca durante a digitação; desde
`m3-78`, a Habilidade de Personalidade também vive aqui, logo abaixo do campo "Traço de
personalidade" — 3 blocos sempre visíveis, Base/1ª/2ª Fortificação (níveis 7/14), cada um com
descrição e custo em Energia próprios; a Base é sempre exigida para avançar deste passo, cada
Fortificação só quando o Nível de criação já a desbloqueou, sem bypass de "modo livre" — mesmo
padrão sem-bypass da palavra de Personalidade e da Origem; implementada primeiro no passo
Habilidades, movida para cá no mesmo dia por pedido do autor; `identidade.habilidade` guarda os 3,
só o estágio mais alto desbloqueado é materializado em `dados.habilidades`) · **07 Recursos** (rolagem única e definitiva de `1000 + 4D4×250` +
Bônus Monetário — ou, desde `m3-74`, ignorar a rolagem por um botão dedicado ao lado de "Rolar
dados": ficha final com `$0` de dinheiro base, mesma trava de escolha única, sem gerar entrada de
rolagem) · **08 Equipamento inicial** (kit da loja, orçamento **à parte** do dinheiro —
nunca descontado —, teto $2500/peso 5 do documento — mesma regra para toda classe, inclusive Civil
—, sem modificação; componente próprio `GuiaEquipamentoLoja`, catálogo + carrinho sobre
`CATALOGO_ITENS`/`calcularTotaisCarrinho` de `shared/regras/compras`; pulável, kit vazio é válido;
abas de categoria com `app-icone`/`ICONES_CATEGORIA` local — mesmo padrão de `FichaInventario` —,
busca acima das abas e cruzando todas as categorias, não só a ativa) ·
**09 Revisão** (resumo completo + `POST /ficha`, erro do backend não perde o estado do guia). Os
passos 04/05/08 têm **trava dura** por padrão (não avança com saldo/vaga/orçamento em aberto) com
um "modo livre" que ignora as travas (sempre disponível ao mestre) — regra só do guia, client-side;
o passo 06 (Identidade) também tem trava dura própria (personalidade, Habilidade de Personalidade,
Origem), mas sem bypass de "modo livre" — mesmo padrão de todo campo de identidade obrigatório;
o backend segue com a liberdade de edição da `m3-10`. Rascunho (`GuiaCriacaoRascunhoService`)
serializa o estado em `localStorage` por campanha, oferece "retomar"/"começar do zero" ao reabrir e
some ao concluir; sair do guia usa um `<dialog>` nativo (não `confirm()` nem `beforeunload`, que não
permite UI customizada), com aviso de que o progresso está salvo. Mobile: trilha vira barra de
progresso no topo, resumo operacional vira bottom sheet aberto por um botão dedicado no cabeçalho.

### Encontro de Combate — `backend/encontro`, `frontend/src/app/modules/encontro`

**Cena-mãe (`m7-21`/`m7-22`).** Todo encontro pendura numa `cena` (`encontro.cena_id NOT NULL`,
migrations `0032`/`0033`) e só nasce dentro dela, pela `CenaService` (`backend/src/features/cena/`),
na mesma transação — só para os tipos em que `cenaTemIniciativa` é verdadeiro. O ciclo de vida é o
da cena: abrir (`PLANEJADA → ATIVA`) torna o encontro visível à mesa, encerrar a cena encerra o
encontro junto, e no máximo uma cena `ATIVA` por campanha (abrir/criar já ativa encerra a atual na
mesma operação). **Troca de tipo (`cena-trocar-tipo`).** O mestre troca o tipo da cena
`PLANEJADA` ou `ATIVA` (`POST cena/:id/tipo`, item "Trocar tipo" na coluna de ações dos dois painéis
do mestre, `CenaTrocarTipoDialog`). Na mesma transação: encerra o encontro aberto, altera o tipo e,
se o tipo novo tem iniciativa, abre outro em `MONTAGEM` — não existe "retomar" combate, e a regra
vale também entre Combate/Furtiva/Perseguição. Em cena `PLANEJADA` a montagem descartada é excluída
(soft delete), não encerrada, para não vazar ao histórico da mesa. A cena é travada
(`CenaRepository.travarPorId`, `FOR UPDATE`) e relida na transação de troca e de encerramento. Uma cena acumula encontros `ENCERRADO`
(migration `0041` trocou `uix_encontro_cena_ativo` pelo índice comum `ix_encontro_cena`); no
máximo um aberto por cena é invariante da `CenaService`. O `CenaRepository` lê o encontro mais
recente (`LEFT JOIN LATERAL`) e a service o descarta quando o tipo atual não tem iniciativa
(`linhaNoTipo`). `cena_documento` não é tocado: voltar à Investigação mostra os mesmos documentos.
No painel, `cena:alterada` com tipo diferente refaz a carga da cena (a casca troca de painel para
todos, sem recarregar a página). Como a cena acumula combates, o painel aceita `?encontro=<id>`:
mostra aquele combate (só leitura, no painel de Iniciativa mesmo com o tipo atual sem iniciativa);
o menu de combates encerrados e o redirect de `/iniciativa/:encontroId` levam o parâmetro. `POST campanha/:id/encontro` e `POST encontro/:id/encerrar` mantêm a URL no
`CenaController` (criam uma cena `COMBATE` ativa / encerram a cena-mãe), mas desde a `m7-23`
nenhuma tela os chama — o frontend cria e encerra pelos endpoints de cena (`CenaService` do
frontend, `modules/cena/`). **Trava anti-vazamento:** encontro de cena `PLANEJADA` é só do mestre — `GET` 403,
listagem omite, broadcast descarta o recorte de jogador/espectador; iniciar e pedir iniciativa
exigem a cena aberta. **Jogador só na cena atual** (`jogador-acesso-somente-cena-atual`): o jogador
lê apenas a cena `ATIVA` — `GET cena/:id`, `GET cena/:id/documento`, `GET encontro/:id` (antes de
ler o log) e o broadcast recusam a `ENCERRADA`, e as listagens de cenas/encontros a omitem. A
política única por papel é `backend/src/features/campanha/cena-visibilidade.ts` (mestre: tudo;
jogador: `ATIVA`; espectador: `ATIVA` + `ENCERRADA`, sem ampliação).

**Hub e painel de cena (`m7-23`, `frontend/src/app/modules/cena/`).** `/campanhas/:campanhaId/cenas`
é o `HubCenas`. Para o **jogador** o hub é só um resolvedor: com cena ativa navega a ela
(`replaceUrl`, esqueleto enquanto isso); sem, mostra "Nenhuma cena no momento." e entra sozinho
quando a `cena:alterada`/reconexão trouxer uma. No painel, o voltar do jogador vai à campanha, e
encerramento da cena (evento) ou 403 no refetch (F5, link antigo, reconexão) descarta
cena/encontro/documentos e volta ao hub; a carga da cena é um `switchMap` (resposta atrasada
descartada). Para o **mestre**: cena ativa em destaque, planejadas na ordem manual (setas),
encerradas; "Nova cena" (`CenaCriarDialog`: nome + tipo obrigatório,
"Planejar"/"Abrir agora", confirmação quando já há cena ativa), "Abrir" e "Encerrar". Qualquer
`cena:alterada` da campanha refaz a listagem. `/campanhas/:campanhaId/cenas/:cenaId` é o
`PainelCenaShell`: `cenaTemIniciativa(tipo)` → o painel de Iniciativa abaixo; senão, o painel sem
iniciativa (`m7-24`), também bifurcado por papel. As URLs antigas redirecionam: `/iniciativa` → hub; `/iniciativa/:encontroId`
→ a cena dona do encontro (`redirecionarEncontroParaCena`, consulta `EncontroRecuperadoDto.cenaId`;
falha → hub). No painel, o voltar vai ao hub, "Nova cena" leva ao dialog do hub (`?nova=1`), o menu
de encerrados abre a cena dona de cada combate, e cena `PLANEJADA` ganha o selo "Cena planejada" +
o item "Abrir cena" (pedir iniciativa/iniciar avisam em vez de chamar o backend). `/cena` precisa
estar no `frontend/proxy.conf.json` (entrou na `m7-23`) — sem ele, `GET /cena/:id` não sai do dev
server.

**Painel de cena sem iniciativa (`m7-24`, `modules/cena/paginas/painel-sem-iniciativa-*`).**
Resistência e Investigação, com a coluna de Documentos da `m7-25` acrescentada ao mesmo componente
para a Investigação (ver abaixo). Casca `casca` da Iniciativa sem trilha — **coluna de ações | Rolagens | palco**; blocos
BEM `cena-mestre`/`cena-jogador`. Mestre: categoria "Cena" com "Abrir cena" (`PLANEJADA`) ou
"Encerrar cena" (`ATIVA`), confirmação + `CenaService` + `definirCena`; encerrada é só leitura (só
Ferramentas); palco "Agentes" = `app-espectador-ficha-card` das fichas `JOGADOR` de membros, na
ordem de `ordenarMembros`/`agruparFichasPorMembro` (`campanha-equipe.util.ts`), com
`[mostrarAcoes]` + `[mostrarMenu]="false"` (só o abrir da ficha flutuante; o input `mostrarMenu`
entrou no card nesta task, `true` por padrão). Grade com colunas de `min(440px, 100%)` — o card do
Esquadrão tem ~460px e abaixo de ~440px o rótulo "Energia" encosta no valor. Jogador: só
Ferramentas, a própria ficha (primeira ficha `JOGADOR` dele na campanha) no mesmo
`app-ficha-campanha-card` da `ui-39`, estado vazio sem ficha. **Fichas ao vivo:** o
`EncontroPainelDadosService` entra nas salas `ficha:<id>` do conjunto exibido **só quando
`semIniciativa()`** e refaz `listarFichas` a cada `ficha:alterada` de uma delas; o painel de
Iniciativa não entra em sala de ficha nenhuma (teste da casca prova).

**Coluna Documentos — Investigação (`m7-25`, `backend/src/features/cena/cena-documento.*`,
tabela `cena_documento`, migration `0035`).** Vínculo cena↔documento da biblioteca da M9
(`documento`, M9-02/M9-04): só `ordem`/`em_foco` são estado próprio da cena — quem sabe se um
documento está revelado continua sendo `documento.revelado`, e "apresentar" chama
`DocumentoService.revelarDocumento` (nunca o repository dela). `CenaDocumentoService`:
`listar` (mestre vê tudo; jogador/espectador só o revelado; cena `PLANEJADA` nega quem não é
mestre), `anexar`/`remover`/`reordenar` (mestre-only, cena `ENCERRADA` é só leitura), `focar` (abre
no palco do mestre — não emite, não sincroniza entre dispositivos dele), `limparFoco`
(`DELETE cena/:id/documento/foco`, mesmas permissões, sem revelar/remover/emissão) e `apresentar` (revela +
marca em foco). `CampanhaGateway.emitirCenaDocumentoAlterado` — dataless (`{ campanhaId, cenaId }`,
molde de `campanha:inventario-alterado`) para as três salas; quem recebe refaz o `GET`.
Rolagem rápida/público-oculto ficam no topo da coluna de rolagens, acima do histórico,
no mesmo padrão compacto da campanha; destacar o histórico preserva o rolador.
[Layout e ícones das abas](../specs/done/investigacao-rolagem-coluna-e-icones-abas/verificacao.md).
`EncontroPainelDadosService.documentosCena`/`ehInvestigacao`/`documentoEmFoco` carregam só quando
`cena.tipo === INVESTIGACAO` e assinam `cenaDocumentoAlterado$` (`TempoRealService`) filtrado pela
cena da tela. No mestre: coluna Documentos entre a de ações e Rolagens (`app-documento-cartao` da
M9, subir/descer como `moverPlanejada` do hub, apresentar só quando oculto, remover), "Anexar
documento" na categoria "Cena" (modal listando a biblioteca via `DocumentoService.listar`, menos o
já anexado) e `app-leitor-documento` (M9) no palco acima da grade de Agentes quando há foco (busca
o documento completo por `DocumentoService.recuperar`). No jogador: seção "Documentos apresentados"
(a mesma lista, já recortada pelo backend) — clicar abre o leitor num modal, nada automático.
O segundo clique no focado limpa o palco, mantendo a grade de agentes e a Biblioteca intactas.
`CenaDocumentoLeituraService` (`modules/cena/`, provido por painel) concentra as cargas canceláveis,
erro com retry e atualização de texto/imagem por `documento:alterado`/reconexão: fechar, trocar
documento ou cena e perder acesso invalidam a recuperação pendente. A listagem acompanha os eventos
da Biblioteca e protege GETs/respostas de escrita por geração; troca de cena limpa o foco anterior
antes de publicar a nova identidade. Foco usa transação e bloqueio da cena, liberando o índice
único parcial antes de marcar outro vínculo. O espectador usa a projeção dedicada e
`DocumentosCenaEspectador`, com a mesma abertura voluntária, independente do foco do mestre.
Evidências da correção em `docs/specs/done/fix-documentos-investigacao-selecao-e-leitura/VERIFICACAO.md`.

Tela de Iniciativa (painel de uma cena com iniciativa) com
duas visões em páginas separadas (`ui-39`): `PainelCenaShell` (antes `PainelEncontroShell`) resolve o papel
(`EncontroPainelDadosService.visaoDoMestre`) e monta `PainelEncontroMestre` (todos os controles de
condução) ou `PainelEncontroJogador` (rola a própria iniciativa e só pode avançar o turno da própria
ficha — o backend confirma que o combatente do slot atual pertence à ficha do usuário ativo). O
`EncontroPainelDadosService` (`@Injectable()`, provido pela casca) é o único ponto de carga e de
assinatura de socket; papel desconhecido (membros a caminho) monta a página do mestre, que traz o
esqueleto de carregamento.

**Visão do mestre (`ui-37`).** Com um encontro carregado, o mestre vê o palco de uma só vista
(`PainelEncontroMestre`): `app-coluna-acoes` (Combate/Ferramentas) | `app-trilha-turnos` | coluna fixa de
Rolagens (`app-historico-rolagens-sidebar [fixo]`) | palco com `app-conducao-turno`,
`app-resumo-combatente` (ficha resumida de quem age) e a grade `.grade--compacta.grade--palco`.
Sem combate aberto
(`ui-38`) o mestre mantém a mesma casca, com estado vazio e o dialog "Novo combate" (`app-modal`)
no lugar do antigo formulário inline; "Combate atual" só aparece havendo combate aberto.
Os combates encerrados: menu ancorado no gatilho "N encerrados" (com combate na tela) ou seção
"Combates anteriores" em cartões (sem combate) — ver DESIGN. As leituras puras (turnos por rodada, origem, defesas, sigla) vivem
em `encontro-leitura.util.ts` e são compartilhadas com o cartão. Composição em
`docs/design/DESIGN.md` ("Iniciativa — visão do mestre").

**Visão do jogador (`ui-39`).** Mesma casca (coluna de ações só com Ferramentas | `app-trilha-turnos` |
Rolagens fixas | palco), com a própria ficha (`app-ficha-campanha-card`, `mostrarTopo=false`, sem
cabeçalho de seção) e o bloco `app-acao-jogador` no topo da trilha — rolar a própria
iniciativa (preset da ficha ou `iniciativaFormulaCustom`), avançar turno só na própria vez, "Faltam N
turnos" (`turnosAteAVez`), o chamado do mestre (`iniciativaPedida`) e o aviso "Sua vez!". Sem combatente
com ficha em campo o palco é a grade de leitura. Layout comum às duas visões no parcial
`paginas/_casca-iniciativa.scss`; apoio de teste compartilhado em `painel-encontro.testing.ts`
(excluído do build em `tsconfig.app.json`). Composição em `docs/design/DESIGN.md` ("Iniciativa — visão do
jogador").

**Foto ampliada na trilha.** Nas duas visões, o avatar de quem tem foto (ficha ou avulso com
`imagemUrl`) abre o preview ampliado em hover sustentado de mouse (600 ms, foto inteira em 300×300,
`contain`) — o mesmo do Esquadrão da campanha, via `appPreviewAvatar`
(`shared/preview-avatar/`). Avatar de sigla e toque não abrem nada.

Um combatente **avulso** (sem ficha) só existe dentro do encontro: cor obrigatória + imagem
opcional persistidas em `encontro_combatente` (`cor_avulso`/`imagem_url_avulso`); o modo "Editar
combatentes" troca cor, substitui e remove imagem. `EncontroCombatenteResumoDto` expõe a forma
unificada `corFicha`/`imagemUrl` (ficha ou avulso, conforme a origem) para o cartão não duplicar
apresentação. O mestre tem um atalho de rolagem livre por avulso (expressão de dados livre,
sempre iniciada como oculta; revelar pede a mesma confirmação usada por criaturas); sem ficha,
`PROF`/`NIV` são rejeitados na expressão.

Identidade "de carteirinha": um agente de ficha **não oculta** mostra avatar, dono e
classe/arquétipo para qualquer membro, mesmo sem `usuario_ficha_acesso` — essa concessão protege
só os **números** (vida, defesas, condições, Destreza), nunca a identidade de quem está na mesa;
sem a concessão, o cartão simplesmente não desenha a linha de recursos. Criatura/NPC e um agente
com a própria ficha `oculta` continuam sem vazar nada, imagem inclusive. A ordem de turno em si é
sempre pública.

"Receber dano" (`ReceberDanoDialog`, reusado no cartão do combatente e no rótulo "Vida" da ficha
de agente/criatura) aplica `calcularDanoRecebido` (`shared/regras/encontro`): os quatro tipos
bloqueáveis reduzem por resistência de ficha + custom (piso 0), a resistência **Geral** reduz a
soma dos residuais uma única vez, e o dano **Geral** é irredutível; o delta é sempre clampado para
nunca levar a Vida abaixo de 0 (o backend rejeita Vida negativa, nunca clampa sozinho).

O log (`log-encontro`) é um componente burro: renderiza só o que `EncontroRecuperadoDto.eventos`
já traz recortado pela revelação (§14) — nunca filtra de novo. Qualquer evento novo que carregue
estado de combatente precisa do mesmo cuidado: `emitirEncontroAlterado` é **por usuário**, não por
sala, porque o payload varia conforme o que cada um pode ver.

Mobile (padrão de referência para telas novas): nenhum componente lê `matchMedia` diretamente — um
sinal de intenção (`ajustando`, `aberto`, `acoesAbertas`) é consumido só pelo CSS do breakpoint;
rótulos alternativos (`Energia`/`En`) ficam os dois no DOM, escondidos por `display: none` (também
some da árvore de acessibilidade, sem leitura duplicada). Em 360px: cabeçalho condensado, steppers
atrás de "Ajustar", ações secundárias atrás de "Mais ações", log atrás do próprio gatilho, e
"Avançar turno" fixo no rodapé — mesma receita do rodapé do guia de criação de ficha. No desktop,
abrir uma ficha pela Iniciativa limita a janela a `1100×600` (mestre) ou geometria compacta
(jogador); o jogador com combatente próprio tem o atalho "Minha ficha" fixo, ausente no desktop.

### Tempo real — `backend/core/gateway`

Gateway Socket.IO **broadcast-only**: toda mutação passa por REST, o gateway nunca recebe escrita.
Handshake autenticado pelo mesmo `JwtService` do Passport. Salas `ficha:<id>` e `campanha:<id>`,
reusando a permissão §14 das services: o `CampanhaGateway` só confere o token e emite, e quem entra em
cada sala fica no gateway do módulo dono (`SYSTEM.SPEC.md` §7.3 e §9). Eventos: `ficha:criada`, `ficha:alterada`,
`ficha:recortes-alterados`, `membro:entrou`,
`rolagem:registrada`, `campanha:estado-alterado`, `campanha:inventario-alterado`,
`encontro:alterado` (por usuário — ver "Encontro de Combate" abaixo), `cena:alterada` (`m7-22`:
cena `PLANEJADA` só na sala `campanha:<id>:mestre`; aberta/encerrada na sala cheia + espectador) e
`documento:alterado` (`m9-02`: o que nunca foi visível à mesa só na sala do mestre — ver "Biblioteca
de documentos" abaixo) e os `quadro:*` (`quadro-01`, com a sala por usuário
`campanha:<id>:usuario:<usuarioId>` para o item privado — `SYSTEM.SPEC.md` §9). **Presença de leitura (`m9-09`):** o cliente envia `documento:leitura`
(`{ campanhaId, documentoId | null }`) e o mestre recebe `documento:leitores` — ver "Biblioteca de
documentos".
Os eventos de inventário/estado sinalizam o frontend para reler a fonte de verdade por REST.
`ficha:recortes-alterados` leva `{ campanhaId, fichas, membros }`: `FichaService` compara as
projeções persistidas antes/depois e decide os flags; o gateway somente transporta. Os consumidores
agrupam invalidações por recurso e garantem uma releitura quando outra alteração chega durante um
GET, sem deixar a resposta anterior sobrescrever o estado mais novo.

O `EncontroOuvinte` chama `EncontroService.sincronizarFichaAlterada` depois de todo `ficha:alterada`, pelo
aviso interno `fichaMudou` (correção pós-`m7-17`, ver topo do arquivo): se a ficha alterada for
combatente de algum encontro aberto da mesma campanha (desde a `m7-22` pode haver vários — o da
cena ativa e os das planejadas), o encontro é remontado e `encontro:alterado` é
retransmitido — sem isso, qualquer edição de Vida/Energia/Condição feita **fora** do
`EncontroService` (ficha flutuante do próprio Encontro, ou a ficha "solta" de um combatente ativo)
persistia corretamente mas nunca atualizava os cartões da Iniciativa em tempo real. `Ficha` → `Encontro` continua proibido: a ficha não sabe
que o combate ouve.

### Quadro de investigação — `backend/quadro` e `modules/quadro` (quadro-01 a 09)

Dois quadros por campanha, escolhidos pelo papel: o mestre cria no dele e **lê** o dos jogadores; os
jogadores editam o deles juntos; o espectador só lê. **Item** (nota, documento ou página) existe uma
vez; **lugar** é a presença dele num quadro; há ainda fios, zonas e categorias. REST em
`GET campanha/:id/quadro` e `quadro-jogadores`, e `quadro-{nota,lugar,fio,zona,categoria}`. "Só eu
vejo" é do autor e do mestre, em REST e em evento. Nota tirada do quadro vira **nota solta**,
recuperável; documento ocultado some do quadro dos jogadores sem perder o lugar. O espectador lê as
páginas compartilhadas do esquadrão por aqui.

**Páginas (quadro-03):** a de mestre privada mora no quadro do mestre; as demais, no dos jogadores.
Nascem com lugar (as do Caderno, na zona "Do Caderno"), podem ser tiradas (ficam soltas, no Sumário)
e toda mutação pelo Caderno emite os eventos do quadro. "Só eu vejo": qualquer jogador privatiza uma
do esquadrão e vira o autor; só o autor compartilha. O mestre escreve nas do esquadrão só pelo
Caderno. O editor sobre o quadro reusa o store e o serviço Yjs do Caderno
(`componentes/quadro-pagina-editor`).

**Fio de trecho (quadro-04):** sai de um parágrafo, título, item de lista, linha de tabela ou bloco
de código. A âncora é o texto citado mais o índice do bloco, sem Yjs, e nunca é regravada: "Trecho
apagado" é derivado (`resolverTrecho`, `shared/validators/quadro.trecho.ts`). A extração dos blocos
no frontend é uma só (`modules/quadro/quadro-trecho.ts`; no editor, `editor-markdown-trechos.ts`) e
as duas precisam concordar. Todos os fios passam por cima dos papéis.

**Ponto na foto (quadro-05):** a âncora `{x, y, rotulo}` fica no fio, só na origem. A foto aparece
inteira; a conversão está em `shared/validators/quadro.ponto.ts` e a rotação do papel é aplicada à
ponta do fio em `quadro-geometria.ts`.

**Linha do tempo (quadro-09):** `PUT quadro-lugar/:id/quando`; "Quando" (data do jogo, com ano opcional, `HH:MM`, ou as duas) é do lugar. O
eixo em colunas e as posições na linha são calculados em `modules/quadro/quadro-tempo.ts`, nunca gravados.

**Revelar no quadro (quadro-08):** `POST quadro-documento/:id/revelar`, só do mestre — revela e prende no quadro
dos jogadores (espaço livre ou zona "Do mestre"). `presoPeloMestre` é calculado pelo papel atual de quem prendeu.

**Presença ao vivo (quadro-06):** `quadro:presenca`, efêmera (regra no `SYSTEM.SPEC`, tempo real).
No frontend, `quadro-presenca.store.ts` (provida pela `QuadroTela`) emite e recebe, e
`quadro-presenca.ts` tem as regras puras (mão parada 60 s, sumiço sem batimento em 75 s). Os eventos
de gravação levam `acao` (quem e o quê), de onde sai a linha "No quadro" (`quadro-acao.ts`).

A tela é `/campanhas/:id/quadro` (mestre e jogador) e `/campanhas/:id/espectador/quadro`, as três
com "Quadro" no "Ir para". O
mestre alterna entre o dele e o dos jogadores, em leitura, com "N novas" contadas no navegador. Há
notas, documentos e fotos, fios pelo alfinete ou pelo modo "Ligar", zonas, categorias, sumário com as
notas fora do quadro, "Levar para o meu quadro" e "Prender no quadro" a partir da Biblioteca.
Nota e página assinam quem escreveu ("por X"); documento e foto, quem prendeu **naquele quadro**
("preso por X", `quadro_lugar.usuario_autor_id`) — lugar anterior à migration `0043` não assina.
Papéis são DOM e os fios um SVG único (medição no
[relatório](../specs/done/quadro-02-mural/verificacao.md)).

### Biblioteca de documentos — `backend/documento` (M9)

Documento de campanha `TEXTO` (markdown) ou `IMAGEM` (upload em `documentos/` do armazenamento),
tabela `documento` da migration `0034`. Só o mestre cria, edita, ordena, revela e oculta; todo
documento nasce **oculto**. `DocumentoService.podeLerNaoReveladas` é o recorte único: jogador e
espectador leem só o revelado — a listagem filtra no SQL, e um oculto responde **404** a quem não é
mestre, no `GET` e em qualquer mutação (a mesma resposta de um id inexistente). `documento:alterado`
leva só `{ campanhaId, documentoId, alteracao }` (nunca título, conteúdo ou URL): criar, alterar ou
remover um oculto vai só à sala do mestre; revelar, ocultar, reordenar e mexer num revelado vão à
sala cheia + espectador. Toda escrita avança o `updatedDate` (inclusive revelar/reordenar), e o
`PUT` usa-o como versão otimista (409). A URL da imagem é pública e não revogável (decisão
confirmada da M9); a imagem de um documento removido fica no armazenamento até a faxina (`npm run
armazenamento:faxinar`, I-038: simula por padrão, carência de 30 dias). O
`DocumentoModule` exporta a `DocumentoService` para a `m7-25`.

**Busca (`m9-03`):** `GET campanha/:campanhaId/documento/busca?termo=&pagina=&limite=` →
`PaginatedResult<DocumentoBuscaResultadoDto>` (com `revelado`, para o mestre distinguir o oculto).
Endpoint próprio, fora da busca do caderno (`campanha/:id/busca`): papel e recorte são outros — o
espectador busca o revelado. Mesmo molde (`consultaBusca`, com `contratados_portugues`,
`ts_rank`, trecho com `⟦ ⟧`) e os mesmos limites `BUSCA_CAMPANHA_*`. O recorte
`apenasRevelados = !podeLerNaoReveladas(papel)` está no `WHERE` que a contagem também usa, então o
total não revela quantos ocultos existem.

**Frontend (`m9-04`/`m9-05`, `frontend/src/app/modules/documento/`):** rota
`campanhas/:campanhaId/documentos` (antes do prefixo `campanhas`, só `autenticacaoGuard` +
`rascunhoDocumentoGuard` no `canDeactivate`); a casca `BibliotecaDocumentos` resolve o papel pelos
membros e monta a `BibliotecaMestre` ou a `BibliotecaJogador` — outro papel (ou quem não pode listar
membros) volta à campanha. O espectador tem a rota própria `campanhas/:id/espectador/documentos`
(`espectadorCampanhaResolver`, como a Iniciativa dele): o nome vem do painel resolvido e a página só
chama a API de documento. As três visões montam o `BibliotecaLayout` (casca, lista com a
`BuscaDocumentos` no topo, painel e duas vistas no celular; o que é do mestre entra por projeção) e
o `DocumentoCartao`. A lista alterna abrir/fechar pelo segundo clique (`aria-pressed`);
a busca apenas abre pelo output `abrir`. O mestre mantém a confirmação de descarte no fechamento.
Jogador e espectador dividem o `BibliotecaLeituraStore` (provido por página):
todo `documento:alterado` e a reconexão refazem a lista; `OCULTADO`/`REMOVIDO` do aberto — ou o
aberto que sumiu da lista — fecham o painel com "Este documento não está mais disponível."; versão
nova recarrega em silêncio; `REVELADO` só entra na lista. A busca refaz a primeira página em
silêncio a cada evento e segmenta o trecho por `⟦ ⟧` (`trecho-destacado.ts`) — nunca `innerHTML`.
Mestre: a página guarda a versão otimista de onde a edição partiu e adota a que cada escrita do
próprio mestre devolve; com edição aberta, as ações de versão (revelar, remover, setas) saem de
alcance. Todo `documento:alterado` (e a reconexão) refaz a lista; versão do aberto diferente e sem
edição → recarrega; `REMOVIDO` de outra sessão fecha o painel com aviso. `LeitorDocumento`
(`componentes/leitor-documento/`) é somente leitura e serve à mesa e à `m7-25`. O 409 do salvar e o
400 do upload não viram toast: `ERROS_TRATADOS_NA_TELA`
(`core/interceptors/error-handler.interceptor.ts`). Composição visual em `docs/design/DESIGN.md`,
"Biblioteca de documentos".

**Presença de leitura (`m9-09`):** efêmera, sem banco e sem REST. O cliente envia
`documento:leitura` `{ campanhaId, documentoId | null }`; o `DocumentoGateway` só delega à
`DocumentoService.informarLeitura` (exige vínculo pela `validarAcessoSalaCampanha`; um id que o
usuário não pode ler — oculto, inexistente, de outra campanha — vira `null`), que registra na
`DocumentoLeituraService`: mapa em memória `socketId → { campanhaId, usuarioId, papel, documentoId }`,
por processo (como as salas; várias instâncias em `IDEAS.md` `I-039`). O retrato
(`DocumentoLeitoresDto`, sempre completo) agrupa por usuário+documento, omite o mestre e só sai —
para `campanha:<id>:mestre` — quando muda; um socket do mestre que informa recebe o retrato atual
direto. Limpeza: `handleDisconnect`, `campanha:sair`, `recalibrarSalasCampanhaUsuario` (papel
alterado ou acesso revogado tira o usuário da campanha) e ocultar/remover (a `DocumentoService` tira
os leitores não-mestre do documento). No cliente, `TempoRealService.informarLeitura`; a
`BibliotecaLeituraStore` informa ao abrir/trocar, fechar, destruir e em cada `reconexao$`.

**Presença na tela do mestre (`m9-10`):** `BibliotecaLeitoresStore` (provida pela
`BibliotecaMestre`, extraída para não inchar a página) informa `null` ao montar e em cada
`reconexao$` — é o que entrega o retrato — e substitui o retrato a cada `documento:leitores`
(`TempoRealService.documentoLeitores$`), filtrado pela campanha. Os nomes vêm dos membros que a
casca `BibliotecaDocumentos` já carregou (input `membros` da página, sem GET novo); `usuarioId`
desconhecido aparece como "Membro" e recarrega `listarMembros` uma vez por id. O mapa
`documentoId → leitores` (`documento-leitores.ts`, tipos de apresentação) desce pelo
`BibliotecaLayout` à lista, à busca e ao painel; jogador e espectador ficam com o mapa vazio.

**Importar Markdown (`m9-08`):** na edição de TEXTO, o mestre lê .md/.markdown localmente,
confirma substituir quando há texto e mantém o título. Conteúdo normalizado é rascunho até Salvar;
aviso inline some ao salvar/cancelar/trocar. Normalização e validação comum ao Caderno vivem em
`frontend/src/app/shared/markdown/importar-markdown.ts` (1 MB, vazio e limite de caracteres
recebido do consumidor, recusa sem truncar). Leitura pendente é invalidada ao trocar/reiniciar a
edição e destruir a página. Sem upload do arquivo ou mudança de backend.

**Painel flutuante (`m9-11`):** `BibliotecaFlutuante` (`componentes/biblioteca-flutuante/`) sobre
`app-painel-flutuante` `id="biblioteca"`, montado — sem gatilho próprio, com `alternar()` pelo item
da coluna de ações/menu "⋯"/atalho de cabeçalho — em `painel-sem-iniciativa-mestre`/`-jogador`,
`painel-mestre`/`painel-jogador` (encontro), `visualizar.page` (só com `campanhaId`) e
`detalhe-mestre`/`detalhe-jogador` e `espectador.page` (`m9-12`) — fora da prévia; nessas três o item
abre o painel em vez de navegar. O input `paginaRota` dá ao espectador a rota da página dele.
Inputs `campanhaId`, `campanhaNome`, `ehMestre` (o papel vem da tela, sem `listarMembros`). Provê a
própria `BibliotecaLeituraStore` e só a inicia na **primeira abertura** — tela que nunca abre não faz
requisição de documento; fechar só pausa a presença (`pausarLeitura`/`retomarLeitura`, informa `null`
sem esquecer o aberto), e a store morre com a tela. A store ganhou a **forma mestre**
(`iniciar(id, { mestre: true })`: o aberto não fecha no `OCULTADO`, só no `REMOVIDO`) e o
`erroLista`/`tentarNovamente`. `entrarSalaCampanha`/`sairSalaCampanha` contam referência no
`TempoRealService`, então a store do painel não tira a tela da sala (verificado ao vivo). Revelar/
Ocultar vive em `documento-revelacao.service.ts` (`DocumentoRevelacaoService.alternar` + a trava
`podeRevelarDocumento`), consumido pela `BibliotecaMestre` e pela store. O miolo lista | documento é o
`BibliotecaCorpo` (`componentes/biblioteca-corpo/`, host = `.biblioteca__corpo`), montado pelo
`BibliotecaLayout` (reprojeta os slots de documento; o leitor padrão é o fallback do próprio layout,
porque o `ng-container` reprojetado sempre ocupa o slot do corpo) e pelo painel (`emPainel`: colunas
rolando por dentro e vista única por `@container` abaixo de 800px de janela). O espectador não
alcança a ficha completa (403; acesso não pode ser concedido a ele, `m8-02`); a Iniciativa dele
(sem coluna de ações) segue sem o painel.

**Criar e editar no painel (`m9-13`):** a edição no próprio lugar (título, editor + importar
Markdown, escolher/trocar imagem com a validação de `shared`, aviso 409 com "Recarregar", rodapé
Cancelar/Salvar) saiu da `BibliotecaMestre` para `DocumentoEdicao`
(`componentes/documento-edicao/`, host = `.biblioteca__edicao`), montada pela página e pelo painel
(`emPainel`: o editor estica até o rodapé da janela). Ela guarda o rascunho e faz `alterar`/
`enviarImagem`/`recuperar`; quem monta só adota `salvo`/`imagemEnviada`/`versaoRecarregada`/
`encerrada` e pergunta o descarte por `confirmarDescarte()`. No painel, o "Novo documento" (slot
`[bibliotecaAcaoLista]` do `BibliotecaCorpo`, no fim do divisor da lista) abre o
`DocumentoCriarDialog` **fora** da janela (o `Escape` do dialog não fecha o painel); o criado entra
por `BibliotecaLeituraStore.acrescentarCriado` já em edição. A store, na forma mestre, só sabe *que*
há edição (`editando`): com ela, não recarrega versão nova do aberto (vale o 409) nem fecha o aberto
por uma lista anterior à criação, e Revelar/Ocultar trava. Trocar/fechar documento, criar outro e
fechar o painel perguntam antes (sem rascunho, agem na hora); minimizar/maximizar não mexem na
edição. Sair da tela hospedeira pergunta pelo `RascunhoDocumentoRegistro` (o painel se registra ao
nascer) e o `rascunhoDocumentoPainelGuard`, posto nas rotas `campanhas/:id`,
`campanhas/:campanhaId/cenas/:cenaId`, `campanhas/:campanhaId/ficha/:id` e `fichas/:id`; fechar a
aba avisa pelo `beforeunload`.

`emitirRolagemRegistrada` (m3-27/`m3-77`) usa **duas salas mutuamente exclusivas**, nunca as duas:
com campanha, só `campanha:<id>` (como sempre); ficha solta (`campanhaId === null`, m3-28), só
`ficha:<id>` — a única sala que ela tem. Emitir nas duas ao mesmo tempo duplicaria o evento pra quem
está nas duas salas simultaneamente (`campanha/detalhe`, que ingressa o mesmo socket em
`campanha:<id>` e em `ficha:<id>` de cada ficha visível). `visualizar.page.ts`/
`visualizar-criatura.page.ts` (a ficha numa tela só) assinam `rolagemRegistrada$` desde a `m3-77`:
entram também em `campanha:<id>` quando a ficha pertence a uma, prependam o histórico local e chamam
`BandejaDadosService.mostrar()` — uma rolagem feita por outro caminho (outra aba do dono, o mestre
rolando pela ficha, o Encontro) aparece sem F5. Dedupe contra o eco do broadcast pra quem acabou de
rolar tem duas camadas: histórico por `id` (topo do array, qualquer ordem de chegada) e bandeja por
"rolagem local em voo" (`FichaRolagemRegistroService.enviando$`/`finalizada$`, um contador na página)
— **não** dá pra deduplicar a bandeja só por `id` porque o eco do socket pode chegar **antes** da
resposta HTTP do próprio POST (confirmado ao vivo com clique real), quando o `id` real ainda não
existe no histórico local.

### Simulação pública — `frontend/src/app/modules/simulacao`

Seis abas públicas e 100% client-side (consomem `shared/regras` direto, sem backend): `agente`,
`dt`, `novo-agente`, `patente`, `descanso`, `compras` (com modo Vender). Paridade com a calculadora
antiga confirmada. A aba `descanso` também recebe Medicina, Vontade e as opções Segundo Fôlego e
Metabolismo Acelerado; faixa, fórmula e rolagem vêm integralmente de `shared/regras/descanso`.
Módulo renomeado de "Calculadora" (M1) para "Simulação" (rota `/simulacao`, topbar "Simulação") —
o nome antigo colidia com a calculadora aritmética real da ficha
(`shared/calculadora-flutuante/`, botão "Abrir calculadora"), que não muda de nome nem de escopo.

### Leitor, painel e pesquisa de Regras (M10-06/07/08/09) — `frontend/modules/regras`

As aberturas do Sistema e Guia mantêm o centro e agora usam parágrafos por assunto
(oito/sete), corpo sem itálico generalizado e fechamento isolado em itálico. Lista de nomes,
pausas do Guia, palavras e tarjas preservadas; ajustes na fonte Markdown, sem narrativa
duplicada no frontend. Página/painel nos quatro viewports e duas bases verificados;
[evidências e limites](../specs/done/regras-aberturas-leitura/verificacao.md).

**Auditoria visual de 09/10:** [relatório e mapa das dez specs](../specs/done/regras-auditoria-visual-completa/auditoria.md).
`regras-visual-01` concluída em 10/10: Formação, Níveis, Pontuação Corporal e
Treinamentos projetam 57 pares em duas colunas, metade esquerda seguida da direita,
mantendo fonte original, valores, vazios, busca e âncoras. Tabelas relacionais permanecem
inalteradas. Página e painel normal/maximizado verificados nos quatro viewports;
[evidências e limites](../specs/done/regras-visual-01-pares-tabelas/verificacao.md).
`regras-visual-02` concluída em 10/10: Chip oferece `[quebravel]` optativo
(autorizado pelo autor, padrão `false`); bônus de subclasse/arquétipo usam a opção,
preservando o texto integral dentro da coluna. Híbrido/Acadêmico, bônus curtos,
página e painel conferidos nos quatro viewports;
[evidências e limites](../specs/done/regras-visual-02-bonus-longos/verificacao.md).
`regras-visual-03` concluída em 10/10: tabelas com ameaça na primeira coluna
garantem mínimo de 160px para indicador completo. No mobile a coluna fica fixa e
as colunas seguintes cabem no espaço restante, inclusive no fim da rolagem.
Sete níveis, duas bases, página/painel normal/maximizado nos quatro viewports e
busca conferidos; [evidências e limites](../specs/done/regras-visual-03-rotulos-ameaca-tabelas/verificacao.md).
`regras-visual-04` concluída em 10/10: Saúde do Civil associa recurso, fórmula e
progressão; Afinidade preserva seis pares sob “Nível de Criatura”; Deslocamento e
Alcances usam cartões com condição/tipo e conteúdo associados. Fonte, limites,
vazios e fallback preservados; duas bases, página/painel normal/maximizado nos
quatro viewports e busca conferidos;
[evidências e limites](../specs/done/regras-visual-04-grades-semanticas/verificacao.md).
`regras-visual-05` concluída em 10/10: abas de arquétipo preservam largura
intrínseca de nome/ícone e quebram entre alvos quando necessário, com altura
canônica de 44px no contêiner mobile. Tipografia e primitivos preservados;
nove seleções, página/painel normal/maximizado nos quatro viewports, foco,
teclado e busca em aba oculta conferidos;
[evidências e limites](../specs/done/regras-visual-05-abas-arquetipos-mobile/verificacao.md).
`regras-visual-07` (tachado inline) e `regras-visual-10` (busca: singular e seta) concluídas em 15/10:
[tachado](../specs/done/regras-visual-07-tachado-inline/verificacao.md) · [busca](../specs/done/regras-visual-10-busca-microcopy-mobile/verificacao.md).
`P-120` segue aberto só pelo dado em produção (o Guia publicado ainda traz `~~` literal).
`regras-visual-09` (contraste dos rótulos na base clara) concluída em 15/10 com tokens `--*-texto`:
[verificação](../specs/done/regras-visual-09-contraste-base-clara/verificacao.md).
`regras-visual-08` (passivas de NPC como bloco de habilidade, só na leitura) concluída em 15/10:
[verificação](../specs/done/regras-visual-08-habilidades-passivas-npcs/verificacao.md).
`regras-visual-06` (Formação, efeitos ▢ e ressalva estruturados na leitura) concluída em 15/10:
[verificação](../specs/done/regras-visual-06-notas-e-formacoes/verificacao.md); `P-119` reescopado para dois trechos
editoriais (título do Amaldiçoado e nota de Armazenamento). A `regras-visual-11` foi encerrada com inventário; a execução na produção (Descanso, Defesa de NPC, notas, tachado) é do autor na spec
[livro-correcoes-editoriais-producao](../specs/backlog/livro-correcoes-editoriais-producao.spec.md).
P-124 registra contraste preexistente das marcas não selecionadas de pesquisa
sobre os fundos semânticos de ameaça; permanece aberto.
Há ainda notas/passivas degradadas, tachado literal, contraste na base clara
e acabamento de busca.
Páginas percorridas nos viewports extremos; painel e bases por recortes nos quatro viewports.
Esta auditoria encerra a investigação documental, não certifica o leitor como corrigido.

Topbar Regras e ação da ficha abrem painel global; ↗ abre `/regras/sistema` ou
`/regras/guia` na seção atual. `RegrasLeitor` é o corpo comum, `RegrasPage` cuida
da URL e `RegrasFlutuante` da janela; memória por livro em `RegrasLeituraStore`
durante a sessão. No painel compacto, Sumário e Sistema/Guia dividem uma linha e
a pesquisa fica visível abaixo; resultados continuam no sumário, destaques e contador
no livro. Alça permite redimensionar, com tamanho preservado ao maximizar/restaurar
e posição confinada mesmo após reduzir o viewport. Mobile mantém folha cheia.
[Layout e verificação](../specs/done/regras-flutuante-layout-e-redimensionamento/verificacao.md).
IDs locais isolam página e painel simultâneos. Rotas públicas
lazy, JSON com cache por livro, versão do asset, sumário até nível 3 e títulos até nível 4
navegáveis. O sumário inclui também as três classes e três subclasses sob suas seções;
os cartões têm âncoras próprias, seleção por leitura e IDs isolados por leitor.
Categorias de equipamentos e seus subtítulos de modificações, originados de tabelas,
também aparecem no corpo e no menu: 117 entradas no Sistema, 61 no Guia.
[Verificação](../specs/done/regras-sumario-classes-subclasses/verificacao.md).
URL acompanha a seção sem acumular histórico por scroll; links internos
focam e piscam o título, com movimento reduzido respeitado. Âncora inexistente abre no
topo com aviso. Blocos básicos separados por tipo, cartões nos dois trilhos, documento
máximo 960px à esquerda e tabelas com rolagem própria/coluna fixa no celular.
Painel normal e página mobile usam gaveta; painel maximizado desktop usa dois
trilhos. Rolagem local no painel, cache compartilhado e carga somente ao abrir.
Skeleton e erro/retry próprios; crédito CC BY-SA no rodapé. Botão de topo local a cada
hospedeiro conserva pesquisa, limpa seleção/fragmento e respeita movimento reduzido.
Pesquisa literal a partir de dois caracteres, sem caixa/acento, sobre a projeção
canônica, com debounce de 300 ms; × ao final do campo limpa imediatamente e devolve foco.
Caminho/trecho substituem sumário, com separadores entre resultados. Destaques seguem
o accent do usuário; ocorrência atual preenchida com texto contrastante. Contador e Enter/Shift+Enter,
setas e Esc; outro livro abre com o mesmo termo. Abas ocultas são reveladas ao
navegar, tarjas não casam. Termo e ocorrência por livro são memória da sessão entre
página/painel. Projeção oculta do outro livro tem IDs próprios e não participa do
observador de seção; painel aberto não muda URL/rolagem da página de fundo.
[Verificação da pesquisa](../specs/done/m10-09-pesquisa-regras/m10-09-verificacao.md).
M10-11 retirou o antigo leitor e seus assets/dependência. O site lê
`frontend/public/regras/{sistema,guia}.json`, derivados do Markdown canônico. Blocos ricos entregues na M10-07:
dossiês/arquétipos/origens, equipamentos/modificações/módulos, Guia e ficha completa;
componentes separados em `blocos/`, sem duplicar fórmulas. Notas excepcionais de custo/peso
apresentadas; roteiros distinguem introdução/etapas/conclusão sem repetir conteúdo.
Tabelas mantêm largura mínima legível e rolagem local no mobile. NAs usam marca própria.
[Segunda revisão completa e preparação do editor](../specs/done/regras-segunda-revisao-visual/verificacao.md).
Trio preenchido `vida`/`energia`/`defesa` disponível no catálogo; no leitor, valores
com tooltip por extenso. Vida A, coração cheio sem pulso, confirmada pelo autor.
[Verificação dos blocos ricos](../specs/done/m10-07-blocos-ricos/m10-07-verificacao.md).
[Verificação do painel/celular](../specs/done/m10-08-painel-flutuante-e-celular/m10-08-verificacao.md).
[Verificação e limites](../specs/done/m10-06-pagina-regras/m10-06-verificacao.md).

### Biblioteca de componentes própria — `frontend/src/app/shared/ui/`

Camada de primitivos criada pela `ui-01` para acabar com o bloco BEM copiado (`P-034`). **`app-botao`**
(seletor de atributo — `<button app-botao variante="primario">`, com a fresta
`--botao-opacidade-desabilitado` para a tela que ainda diverge do 0.55 canônico) e **`app-campo`**
(invólucro de campo com rótulo, dica e erro em volta do controle projetado, `[tamanho]` em
`compacto`/`padrao`/`amplo`). Ambos consumidos por `login` e `registro`, que perderam suas cópias
locais. A `ui-04` adotou os primitivos por todos os módulos e eliminou os seletores-base locais;
o `CampoRotulado` permite migrar formulários densos existentes com `<label app-campo>` sem criar
um nó intermediário. O `app-campo` é invólucro, **não** `ControlValueAccessor`: o consumidor continua
escrevendo o controle nativo com `formControlName`, e ele tem de ficar filho DIRETO do `<label>`,
senão a regra global de asterisco obrigatório (`styles/tema/_base.scss`) para de casar — contrato
travado em `campo.component.spec.ts`. `Stat` ganhou a densidade `compacto` e `StepInput` as
variações `compacto`/`mini`, para preservar os guias de criação e a loja sem cópia local.

A `ui-08` adicionou **`app-botao-icone`** ao mesmo diretório: um seletor de atributo aplicado ao
`<button>` nativo para ações unitárias sem rótulo visual. O consumidor informa obrigatoriamente
`aria-label` e `appTooltip`; o primitivo concentra borda, cor, hover, foco e desabilitado, com
`[tamanho]="compacto"` (26 px) ou `padrao` (32 px), ambos promovidos para o alvo de toque de 44 px
no mobile. Senha visível, copiar convite, lápis de edição, ações do caderno e fechar modal usam esse
contrato. Keypads, `app-step-input`, abas, backdrop do modal e controles de domínio compostos ficam
fora dele.

A `ui-09` estendeu a adoção à ficha e à Simulação: ações rotuladas de Inventário, Compras/Vendas e
cartões da ficha usam `app-botao`; confirmações, remoções e ações unitárias por ícone usam
`app-botao-icone`; os três seletores de quantidade em modal do inventário usam `app-step-input`.
Classes `ficha-inv__btn`, `compras-btn` e `ficha-cartao__acao` sobrevivem apenas como ganchos de
layout ou animação de feedback. Incrementos e edições derivadas que são controles de domínio
permanecem fora da API de botão, conforme `I-025`/`I-026`.

A `ui-12` (2026-09-01) separou semântica de estado do accent trocável pelo usuário: `--erro`
referencia o vermelho fixo de `--vida` e é usado por erro de campo e `app-botao
variante="perigo"`, sem depender do accent; `--accent-text` é obrigatório em qualquer
preenchimento de accent (abas ativas, tecla `=` da calculadora); `TemaService` calcula
`--accent-press` para o estado pressionado de botões preenchidos e de contorno, com inversão
controlada nos extremos branco/preto para os três estados não colapsarem.

A `ui-01b` completou a API de `app-botao` com **8 severidades** (`primario`, `secundario`,
`positivo`, `info`, `aviso`, `perigo`, `ajuda`, `contraste`) × **4 estilos** (`preenchido`,
`contorno`, `texto`, `link`, com um padrão por severidade), mais `[tamanho]`, `[posicaoIcone]`,
`[fluido]` e `[carregando]`. Tudo o que a `ui-01` não tinha é **opt-in**: sem `[tamanho]` o
primitivo continua sem definir dimensão, e a base segue exatamente como estava — é o que mantém
`login`/`registro` sem mover um pixel. Ficaram deliberadamente de fora `rounded` e `raised`
(contrariam o raio máximo e a regra de sombra do `DESIGN.md`) e `badge` (é outro componente, não
uma variante). As cores `--help` e `--contrast` nasceram aqui e são as duas únicas da paleta sem
papel de domínio.

A `ui-02` (2026-08-28) acrescentou **`app-modal`** e **`Notificacao`**/`app-notificacoes`.
`app-modal` é elemento (não atributo, como o `Botao`) sobre o
`<dialog>` nativo — `[aberto]`/`[titulo]` obrigatórios, `[largura]` opcional (CSS livre) e
`(fechou)` unificando Escape, clique no `::backdrop` e o "×". O top layer do `<dialog>` elimina o
`P-025` (overlay preso a `position: static` num container rolável) e qualquer `z-index` só para
vencer CSS de terceiro — inclusive o de `GuiaFormula`, que virou consumidor do primitivo e perdeu
o overlay próprio. Três armadilhas relevantes para o próximo primitivo a construir sobre
`<dialog>` (ver `HISTORY.md` do dia para o relato completo): (1) `.modal { display: flex }` puro
perde para `dialog:not([open]) { display: none }` do UA stylesheet **só depois** que a
encapsulação de view do Angular acrescenta `[_ngcontent-xxx]` — o `display` tem que morar em
`&[open] { ... }`; (2) `[largura]` nunca deve virar `[style.max-width]` inline — um `style` inline
vence qualquer media query de responsividade; vira `[style.--modal-largura]` consumida via `var()`
no SCSS; (3) o `<dialog>` só ganha caixa se **nenhum ancestral** tiver `display: none` — `showModal()`
resolve empilhamento (top layer), não geração de caixa —, então um modal cujo gatilho vive numa
aba/rota diferente de onde o modal está fisicamente declarado precisa morar fora de qualquer
container de aba, como `app-receber-dano-dialog` já fazia. `Notificacao` segue o mesmo padrão de
fila em Signals de `BandejaDadosService` (sem RxJS); a severidade `erro` usa `--vida` (fixo), não
`--accent`, para não repetir o `I-024`.

A `ui-03` (2026-08-29) fechou o conjunto de composição visual: **`app-cartao`** (`[titulo]`
opcional — sem ele é só a caixa; índice do cabeçalho por projeção `[cartaoIndice]`, cobre texto e
ícone com um mecanismo só; `[semCaixa]`, adicionado na `P-052`, larga fundo/borda/padding e deixa
só o cabeçalho como divisor de seção solto), **`app-stat`** (`[rotulo]`/`[valor]`/`variante` em
`vida`/`energia`/`positivo`/`alerta` — só exibição pura; um campo editável com rolagem de dado é
outro primitivo, ainda não construído, `IDEAS.md` `I-025`; a `P-054`, 2026-09-06, ampliou
`[tamanho]` com `hero` (30px, destaque das simulações), `[statInfo]` — `ng-content` opcional ao
lado do rótulo para um botão de ajuda — e `[pulso]` — contador que dispara internamente o mesmo
pulso de escala que uma página antes fazia via `ElementRef`), **`app-chip`** (`variante` `padrao`/`sutil`
para rótulo; `severidade` `primario`/`secundario`/`aviso`/`perigo` + `tom` `sutil`/`contorno` para
estado, com slot opcional de `app-icone` — a `ui-13`, 2026-09-01, migrou as cinco cópias locais da
mesma receita para esse modo)
e **`app-abas`**/**`app-aba`**/**`AbaPainel`** (tablist/tab/tabpanel — só para troca de painel no
lugar, não navegação de rota; setas/Home/End com ativação automática, recuperado de um algoritmo
que já existia **escrito e correto** mas nunca ligado a nenhum template em
`ficha-visualizacao.component.ts`, m3-11). A `P-056` (2026-09-06) deu ao mesmo par um irmão:
**`app-segmentado`**/**`app-segmentado-item`** (`role="group"`/item `aria-pressed` — grupo de
seleção única que troca dado ou filtro no lugar, não `tablist`/`tab`; sem `tabpanel` dono, sem
navegação por seta) — Caderno, Leitor de Documentos e Inventário da ficha reimplementavam cada um
o próprio grupo; a identidade (pill, fundo `--surface-2`, item ativo `--accent-dim` + `box-shadow`
interno) seguiu Caderno/Leitor (2 dos 3 consumidores reais já batiam byte a byte); tamanho/conteúdo
do item (ícone só, ícone+texto) ficam pela classe BEM do consumidor no mesmo elemento, como `Aba`.
O `StepInput` (`app-step-input`) foi promovido de
`modules/simulacao/componentes/step-input/` para `shared/ui/stepper/` com o contrato intocado —
mesmo seletor, sem piloto novo (as 4 cópias locais restantes têm obstáculo real: duas mostram um
valor **derivado** — atributo + bônus — que digitação direta editaria errado, duas outras
precisam de um `[tamanho]` compacto que o primitivo ainda não tem, `IDEAS.md` `I-026`).

A `ui-23` complementou esses dois primitivos: o valor de `app-stat` pode faltar sem ser confundido
com zero, e o conteúdo projetado em `[cartaoRodape]` só cria o encerramento com régua quando existe.

Dois bugs só apareceram na verificação ao vivo, nenhum pego por teste unitário isolado: a
navegação por teclado usava o sinal `ativa()` do consumidor (atualiza só no próximo ciclo do
Angular) em vez do foco real de DOM, perdendo passos em setas rápidas; e `.abas__rotulo`, sendo
conteúdo **projetado** pelo consumidor, precisa de `:host ::ng-deep` para o colapso mobile
alcançá-lo — um seletor simples no `.scss` do `Aba` nunca bate no `<span>` de fora (encapsulamento
de view aplica o atributo do TEMPLATE DO CONSUMIDOR, não o do componente).

### Versão e patchnotes — `shared/versao`, `backend/patchnote`, `frontend/patchnotes` (pn-01…pn-07)

A **versão do sistema** tem fonte única: o `version` do `package.json` da raiz (hoje `1.12.0`, publicada em produção em 25/10/2026).
Nota 1.12.0 publicada no R2, tag criada e deploy confirmado: mudanças dos livros, exportação
das publicações, montador em mais telas e ajustes de Regras/Investigação e críticos nos cartões.
API e frontend validados em produção; evidências em `docs/specs/done/publicar-v1-12-0/verificacao.md`.
`npm run versao:sincronizar` alinha os três workspaces e o lock e gera `shared/src/versao.ts`
(`VERSAO_SISTEMA`); um teste de `shared` falha se algo divergir. Ela aparece na topbar (chip ao lado
da marca, com ponto enquanto a última versão vista neste navegador for outra — `VersaoService`, que
o abrir de `/patchnotes` apaga; no mobile vira o item "Novidades" do menu do perfil) e em
`GET /health`. Versões históricas (tags retroativas, uma por bloco de entregas): `v1.0.0` = fim de 01/09/2026 (`306a9714`),
`v1.1.0` = até 08/09 (`641a8529`), `v1.2.0` = até 17/09 (`09381c10`), `v1.3.0` = até 25/09 (`8a405ec0`),
`v1.4.0` = 26–29/09 (o HEAD que carrega a versão).

Os **patchnotes** são públicos e sem tabela: `patchnotes/<versao>.md` (front matter `versao`/`data`/
`titulo` + Markdown com abertura, grupos `# PARA OS PLAYERS`/`# PARA O MESTRE`, blocos `## <emoji> Funcionalidade`
e `# RESUMO…` final; os blocos de balanço Novidades/Melhorias/Correções seguem aceitos) e `patchnotes/indice.json` no
armazenamento — as notas são **versionadas** em `docs/patchnotes/` (front matter com `commit:` nas retroativas) e o **R2 é a
cópia servida**, publicada pelo workflow `versao.yml`. O backend (`PatchnoteService`, sem repository) serve `GET /patchnote` e
`GET /patchnote/:versao` (`@Public()`) com cache em memória de 24 h (o deploy o zera). Uma correção
de nota sem deploy espera o TTL **ou** o `ADMIN` usa o botão "Reiniciar o cache dos patchnotes" no
canto do cabeçalho da página (`POST /patchnote/cache/reiniciar`, `@TiposPermitidos(ADMIN)`, pn-06),
que esvazia o cache e relê índice e nota furando o cache do navegador (`Cache-Control: no-cache` no
pedido). O cache é **por processo**: com mais de uma instância da API, só a que atendeu o `POST` é
esvaziada. A página `/patchnotes[/:versao]` renderiza com
`renderizarMarkdownSeguro` e, para versão inexistente (404) e falha (503), usa o
`DocumentoContencao` compartilhado com a tela de Acesso negado. **Publicar** é ação externa: skill
`publicar-versao` + `npm run patchnotes:publicar` (local, com credencial de escrita do R2 no ambiente
do comando; `--dry-run` mostra o destino). `pn-05` segue aberta até a publicação no R2 real.
Revisão da página: guarda-chuva `pn-revisao-pagina-patchnotes.spec.md` (backlog), cinco tasks `pn-07`…`pn-11` (capítulos,
trilhos, sumário, lista de versões, resumo no topo). **`pn-07` (capítulos e âncoras) pronta:** `capitularPatchnote` em
`patchnote-formato.ts` deriva do Markdown os capítulos (grupo `#` → filhos `##`) com slug estável (sem emoji/acento, `-2`… nos
repetidos) e `publico`; os títulos da nota têm `id`, o fragmento da URL (`/patchnotes/1.4.0#para-o-mestre`) rola até o capítulo
depois que a nota renderiza (espera `document.fonts.ready`, senão mira o texto de reserva) e cada título tem "copiar link".
**Renomear um título de grupo ou bloco numa nota já publicada muda o slug e quebra os links já compartilhados.**

### Tema — `frontend/tema`

"Terminal de Contenção" dark-first com **troca em runtime** (`TemaService`: presets + color picker
com trava de contraste). Tokens CSS + Tailwind apontam para as CSS custom properties, única fonte
de verdade em runtime; o serviço aplica também `color-scheme` no `<html>` para controles nativos
acompanharem a base clara/escura. Botão preenchido sobre `--accent` usa `--accent-text`: o serviço
escolhe dinamicamente branco ou preto pelo maior contraste, e `--accent-hover` ajusta o fundo na
mesma direção para preservar WCAG AA no hover sem restringir presets ou cores customizadas.
`--cor-ficha` (`m3-61`) é um token **separado**, por personagem, não por usuário — nunca ganha
valor fixo em `_tokens.scss`, sempre `[style.--cor-ficha]` inline por instância; ver "Ficha de
jogador" acima e `docs/design/DESIGN.md`.

### Infraestrutura

40 migrations, Knex + Docker Compose local, CI de lint+testes em PR, deploy nativo.
O ambiente local é descartável e reproduzível por `npm run db:reset:dev`: o comando trava o alvo em
`development`/localhost/`contratados_rpg`/`postgres`/armazenamento local, remove o volume sem backup,
reaplica migrations e semeia 5 usuários (incluindo um espectador), 2 campanhas com briefings de
missão, 10 vínculos, 8 fichas de jogador coloridas, 6 NPCs (Civil/Operativo/Elite por campanha) e 3 criaturas de teste
(`CENARIO_DEV.criaturas`, sempre de posse do mestre da respectiva campanha, validadas contra
`shared/regras/criatura`). Cada ficha de jogador tem Personalidade (Base e as duas Fortificações),
Origem completa, habilidade Base materializada, pacote inicial e escolhas de Nível, Iniciativa,
atributos dentro do orçamento e inventário de itens do catálogo. NPCs têm equipamentos, competências,
habilidades e conduta completos, pertencem ao mestre e não são compartilhados automaticamente.
Os agentes têm retrato PNG em
`backend/tools/database/assets/agentes/`, copiado para `backend/uploads/agentes/dev/` a cada seed;
cada usuário possui uma ficha diferente em cada campanha. O seed transacional isolado é
`npm run db:seed:dev`; cenário e credenciais estão em `docs/DEVELOPMENT.md`. Na visão do mestre,
os cartões do **Esquadrão** e a equipe do jogador usam `PreviewAvatar` para ampliar a
foto inteira em 300 px após 600 ms de hover de mouse, sem estado duplicado nas páginas.
A Investigação do mestre e as duas telas do espectador também têm o preview (UI-40;
espectadores aprovados pelo autor); Resistência do mestre fica sem ele. O card de
criatura da campanha usa o ícone canônico de Defesa (UI-42). Os cinco tipos de cena
possuem glifos próprios em `ICONE_TIPO_CENA`; sem cena ativa, Cenas usa a claquete.
Coluna/menu do jogador e prévia acompanham abertura, encerramento e reconexão por
leitura autorizada, incluindo confirmação de ingresso na sala. O autor aprovou
estender os ícones ao mestre, hub, cabeçalhos e tipo selecionado de Nova cena
([UI-41 concluída](../specs/done/ui-41-cenas-icone-por-tipo/verificacao.md)); Furtiva
usa o homem encapuzado. O antigo glifo `combate` permanece nos demais usos.
Nova cena usa o primitivo reutilizável `shared/ui/seletor` para mostrar os ícones
também nas opções abertas, com formulário reativo, teclado e toque; o controle
anterior nativo foi substituído somente nesse local
([correção](../specs/done/ui-41-seletor-opcoes-com-icones/verificacao.md)).
`npm run lint --workspace=backend` também roda `tsc --noEmit -p tsconfig.json` (specs e `tools/`
incluídos, que o build exclui): checagem de tipos completa faz parte do gate do backend.
Orquestração multiagente: o agente principal (Claude Code ou Codex) delega por conta própria a
subagentes Claude (`.claude/agents/`: `implementador` sonnet, `revisor` opus, `testador` haiku, além
do `Explore` embutido) e ao outro agente externo por `scripts/agentes/codex-delegar.sh` /
`claude-delegar.sh` (sandbox read-only ou workspace-write sem rede no Codex; ferramentas restritas no
Claude; profundidade 1 — hook `PreToolUse` impede subagente de chamar os wrappers —, deduplicação
24 h, 2 simultâneas por destino). Política na skill
`orquestracao`. No ambiente cloud o Codex depende de `api.openai.com` liberado na rede do ambiente e
de `CODEX_API_KEY`; sem isso o wrapper sai com `7`/`8` e o orquestrador segue sem delegar.

---

## 5. Decisões Vigentes

Decisões que **continuam governando código novo**. Não as re-litigue sem falar com o autor.

- **P-099 descartada (2026-10-06):** não rastrear nem inferir dano/cura futuros a partir
  de um teste para executar essa proposta. Spec preservada como memória, sem execução
  ou dependência da m4-19; reabrir só por nova decisão expressa do autor. Pasta de
  descarte é apenas ideia registrada em `IDEAS.md` I-049, sem mudar o fluxo das specs.
- **DTOs são `interface readonly`, não classes** — o projeto não instala `class-validator` e o
  backend **não liga o `ValidationPipe`**. A validação estrutural fica documentada campo a campo na
  spec; a validação real é de regra de negócio, no service. Não converter DTOs em classes nem
  instalar `class-validator` sem pedir.
- **Deploy nativo, não Actions** — o autor prefere Cloud Build/Cloudflare puxando do Git a
  pipelines de deploy no GitHub Actions. O Actions fica só com o CI.
- **Busca de anotações e documentos começa no PostgreSQL** — usar full-text search nativo
  (`tsvector`/`websearch_to_tsquery`) com índice GIN, respeitando sempre o recorte de permissões no
  backend. Elasticsearch não entra na infraestrutura atual; fica como evolução opcional, com
  PostgreSQL preservado como fonte de verdade e o índice externo reconstruível.
- **Cadernos de campanha são privados por autor** — cada membro tem conceitualmente um caderno por
  campanha, composto por páginas Markdown. O autor administra as próprias páginas; o mestre apenas
  lê e pesquisa páginas dos jogadores; jogadores nunca acessam cadernos entre si. A busca unifica
  cadernos e anotações de ficha com fontes combináveis conforme o papel. O Caderno é um utilitário
  flutuante junto de Calculadora e Documentos; contrato e decisões em
  `docs/specs/done/registro-cadernos-privados-e-busca/2026-08-12-cadernos-campanha-busca-design.md`.
- **Edição no próprio lugar** — toggle inline na mesma tela, nunca uma página de formulário
  separada. Vale para ficha, campanha e perfil.
- **Enum de coluna relacional é tabela `tipo_*`** (SYSTEM.SPEC §10.2.12, proibição #24). A exceção
  "enum só em `shared/`" vale **apenas** para conteúdo dentro do JSONB `ficha.dados` (classes,
  patentes, categorias de item). Enum que vira coluna ganha tabela de referência — foi assim com
  `tipo_rolagem_visibilidade` na `m3-27`.
- **Rolagem `PRIVADA` nunca trafega por WebSocket** — o gateway só emite `rolagem:registrada` para
  rolagens públicas. A privada só chega por REST, a quem tem permissão.
- **A UI é de componentes próprios** (decisão do autor, 2026-08-28). A auditoria
  mediu o uso real: `p-dialog` (13 tags reais em 5 arquivos — a spec original contava 14 por
  incluir uma menção em comentário), `p-toast`/`MessageService` e o preset de tema — nenhum
  `pButton`, `p-select`, `p-inputtext`, `p-table`, `p-tabs`, `p-tooltip`. Os controles são nativos
  (723 `<button>`, 219 `<input>`, 71 `<select>`, 31 `<textarea>`) estilizados à mão. A biblioteca
  própria passa a existir como **código** em `frontend/src/app/shared/ui/`, não como blocos
  copiados de `_componentes.scss` (`P-034`). Série `ui-01`…`ui-05`; `ui-01`…`ui-04`
  fecharam (ver acima). A `ui-05` removeu a última dependência de biblioteca de componentes e o
  tema segue exclusivamente pelas CSS custom properties.
  A reauditoria estática UI-27 (2026-09-03), aberta desde então, **fechou por completo em
  2026-09-06**: esqueletos em quatro telas, cabeçalho de cartão da Iniciativa, casca interna de
  três modais, stats da Simulação, estados vazios densos e os três seletores segmentados — todos
  já cobertos pelos primitivos (o último par, `P-055`/`P-056`, ganhou `[tamanho]="compacto"` em
  `app-estado-vazio` e o novo primitivo `app-segmentado`, ver `HISTORY.md`). Matriz original em
  `docs/specs/done/ui-27-auditoria-componentes-fantasma/AUDITORIA-COMPONENTES-FANTASMA.md` (registro histórico — os itens já não estão mais
  ativos): `P-051` — esqueletos — fechou em 2026-09-05; `P-052` — cabeçalho de cartão da Iniciativa
  — fechou em 2026-09-06, `app-cartao` ganhou `[semCaixa]`; `P-053` — casca interna dos três modais
  — e `P-054` — stats da Simulação — fecharam também em 2026-09-06, `app-stat` ganhou
  `hero`/`[statInfo]`/`[pulso]`; `P-055` — estados vazios densos — e `P-056` — três segmentados com
  identidade local — fecharam na mesma data.
  Decisão associada: **não** migrar para React — o estudo de esforço (6–9 meses-dev) está no
  `HISTORY.md` de 2026-08-28 e concluiu que o problema real é o design system, não o framework.
- **Na biblioteca própria, o primitivo é dono da identidade e o consumidor é dono do tamanho**
  (`ui-01`, 2026-08-28). O primitivo carrega cor, raio, fonte, transição e estado; padding,
  `font-size`/`weight`, `min-height` e alvo de toque continuam na classe BEM do consumidor,
  aplicada no **mesmo elemento**. Por isso o `Botao` é componente de **seletor de atributo**
  (`<button app-botao variante="primario">`, no padrão do `<button matButton>`): o host é o
  próprio `<button>`/`<a>`, sem nó novo em container flex/grid e sem perder a classe-companheira
  que dimensiona. `@angular-eslint/component-selector` aceita `['element', 'attribute']` por causa
  disso; o prefixo `app` continua obrigatório. Invólucros que acrescentam DOM (`app-campo`)
  seguem sendo elemento. Não inventar `[tamanho]` sem duplicação medida atrás.
- **A ficha aposentou o sistema de abas de página inteira da `m3-11`** (substituído pelas 3 colunas
  da `m3-38`). `AbaFicha`/`ABAS_FICHA`/`ehAbaFicha` ainda existem no código mas estão **fora do
  template** — não estenda esse sistema, mesmo que uma spec antiga peça.
- **`docs/specs/active/m3-38-*.spec.md` é uma spec deliberadamente permanente** — ela documenta
  retroativamente o redesenho da tela de ficha e novos ajustes dessa mesma frente entram nela em vez
  de virar spec solta. É a **exceção** consciente ao "active/ = task da sessão atual".
- **A ficha permite estado incoerente de propósito** — a validação do backend só checa **teto**
  (Vida ≤ máximo, Nível no intervalo da classe). Morrendo/Inconsciente continuam alternadas à mão e
  nunca validadas; exceder o Inventário máximo é **aviso**, não trava. **Machucado é a exceção**
  desde a I-032 (2026-09-22): derivado da Vida a cada ajuste de vitalidade (`resolverMachucadoPelaVida`,
  `shared/regras/agente/machucado.ts`) com histerese (liga ≤ 50%, mantém entre 50%-99%, desliga só
  em 100%), calculado tanto no backend (`FichaService.alterarVitalidade`) quanto no frontend
  (`FichaEdicaoService.ajustarVitalidade`) — o toggle manual continua existindo (Anestesia etc.) e
  vale até a próxima mudança de Vida. As três condições de qualquer ficha `JOGADOR` da campanha
  (I-031) chegam a **todo** membro via `CampanhaMembroFichaResumoDto` — únicos campos que atravessam
  a carteirinha sem `acessoCompleto` — e se propagam em tempo real pelo recorte `membros` de
  `ficha:recortes-alterados` (sala `campanha:<id>`), emitido somente quando a projeção realmente
  muda. Ausente e `false` são equivalentes nessa comparação.
- **Gate de qualidade é definição de pronto** — toda tarefa exige evidência contra a spec e as
  convenções, revisão do diff e verificação proporcional. UI exige verificação ao vivo conforme
  `verify`; item sem uma verificação obrigatória permanece aberto. **Qualidade acima de velocidade**
  é decisão expressa do autor: nenhuma pressa, delegação ou limite de execução autoriza atalhos. UI
  exige análogo aprovado e inspeção pessoal do agente principal em 1920×1080 e 360×800; build,
  testes, tokens e relato de subagente não substituem a comparação visual. O checklist canônico está
  em `AGENTS.md` e `CLAUDE.md` “Gate obrigatório de qualidade e conclusão”; os
  dois arquivos devem permanecer cópias integrais.

---

## 6. Sempre Lembrar

Armadilhas que já custaram retrabalho neste repositório. Cada uma tem um episódio no `HISTORY.md`.

**CSS / layout**

- **`overflow-x: clip` + `overflow-y: visible`** é a combinação usada em `html` (`styles.scss`) e
  `.conteudo` (`layout.component.scss`). Trocar qualquer um desses `clip` por `hidden`/`auto`
  **mata todo `position: sticky` da tela em silêncio** — é a tentação natural de quem está caçando
  overflow horizontal. Está comentado no SCSS; leia antes de mexer.
- **`@extend` + media query:** o seletor é injetado no media query, mas uma declaração **posterior**
  no arquivo com a **mesma especificidade** vence lá dentro. Foi assim que um `width: 18px` anulou
  um alvo de toque de 44px que "parecia" corrigido.
- **Especificidade anula media query:** `.bloco--modificador` (0,2,0) vence uma regra de media query
  em `.bloco` (0,1,0), e a regra simplesmente nunca roda. A correção é repetir o media query
  **dentro** do bloco do modificador, empatando a especificidade.
- **Nunca hardcodar hex/fonte/raio** (proibição #29) — sempre `var(--token)`. O tema troca em
  runtime; um hex solto não acompanha.
- **Base fixa + `min-width` num flex row transborda em silêncio.** `flex: 0 0 500px` numa coluna e
  `min-width: 260px` na irmã pedem 776px; numa linha de 644px o flexbox **não** encolhe nenhuma das
  duas — a segunda simplesmente sai por baixo do que estiver à direita, sem barra de rolagem e sem
  erro. Achado na `m2-21` (o card de Status do painel do jogador ficava por baixo da coluna lateral
  desde a m2-20). Em duas colunas que dividem uma linha de largura desconhecida, use `flex: 1 1
  <base>` + `min-width: 0` nas duas e trave o teto com `max-width`, nunca o piso.

**Angular**

- **Ler `input.required()` no corpo do construtor causa `NG0950` em runtime** e os testes **não
  pegam** (o TestBed injeta o input antes do primeiro change detection). Envolva em `effect()`.

**Backend / SQL**

- Todo SELECT precisa de `WHERE [tabela].is_deleted = false`; parâmetros nomeados (`:nome`), nunca
  posicionais nem interpolação; INSERT via `INSERT ... SELECT ... RETURNING`, nunca `VALUES`;
  nenhuma coluna com `DEFAULT`; soft delete sempre, `DELETE` físico nunca.
- **`COUNT(*)` do Postgres é `bigint`, e o driver `pg` devolve `bigint` como `string`** (evita
  perda de precisão) — um `COUNT(*)` sem `::int` explícito quebra silenciosamente qualquer DTO
  tipado `number` (TypeScript não pega; só aparece numa soma/comparação estranha em runtime).
  Sempre `COUNT(*)::int` quando o resultado alimenta um campo `number`. Achado na `m2-18`.
- **Controller é burro** — sem lógica, sem `try/catch`, sem `if`. A única micro-inteligência aceita
  é fundir id de `@Param`/`@Query` no DTO.

**Regras de jogo**

- **Amplificadores e Modificações escalam por COMPRA, não por stack bruto** — a 1ª compra em ■■
  (Flexível/Resistente/Potente/Conservador/Veloz) **não** dobra o bônus; a penalidade continua no
  bruto.
- Se código e `docs/core/sistema-v4.1.5.md` divergirem, **o documento vence** (proibição #27).
- **`docs/core/guia_de_mestre-v4.2.0.md` — "Guia de Criação de Ameaças" mantém divergências
  entre regra e exemplo "A Estátua"**: Fraco em VD 30 (fórmula dá +5, exemplo mostra "+6") e
  narrativa de Social base2→zero (“três pontos”, retirada efetiva de dois). Fraqueza agora
  consta26 no livro e no produto (P-101); propostas editoriais restantes em
  `docs/specs/done/p-101-criaturas-guia-v4.2.0/p-101-verificacao.md`. Quando o próprio documento se contradiz entre regra
  geral e exemplo pontual, a **fórmula geral vence** (decisão de abertura da `m4-02`) — o exemplo é
  mais sujeito a erro de transcrição. Ver `shared/src/motores/v4/criatura/modificadores.ts` e
  `a-estatua.spec.ts`. Relevante para `m4-06` (`shared/regras/npc`) se a Biblioteca de Referência
  tiver o mesmo tipo de inconsistência.
- **Criatura tem DTOs de operação próprios, não união com jogador (decisão de abertura da
  `m4-03`)** — `FichaCriaturaCriarDto`/`*CriadaDto`/`*RecuperadaDto`/`*AlteradaDto`
  (`shared/src/dtos/ficha/ficha-criatura-operacao.dtos.ts`), espelhando a decisão de "dois
  contratos, não um" já fechada em `m4-01` para o documento de jogo. `FichaRepository`
  continua único e sem duplicação (`criarFicha`/`recuperarPorId`/`alterarFicha` são SQL
  agnóstico da forma do JSONB); a ponte de tipos entre os dois contratos acontece só dentro de
  `FichaService`, num cast documentado (`paraCriaturaCriada`/`*Recuperada`/`*Alterada`). Mesma
  decisão foi aplicada na `m4-07` (NPC), com `ficha-npc-operacao.dtos.ts` próprio,
  validação estrutural extraída em `ficha-npc-validacao.util.ts` e mesma matriz de permissões.

**Processo**

- **Antes de qualquer UI**, ler `docs/design/DESIGN.md` e consumir `docs/design/tema/`. Isso já foi
  esquecido uma vez (`m0-05`) e a tela nasceu com preset Aura base + hex hardcoded.
- **Sessões concorrentes na mesma branch acontecem** — reconferir `git status`/`HEAD` antes de
  commitar ou revisar um diff.

---

## 7. Decisões Pendentes

**m4-19 — decisões fechadas e implementadas:** Nível + Competências, ajustes e dadinho;
crítico +2 uma vez no teste NPC, sem dobrar dados de Categoria; indicador fixo
“Rolagens ocultas”, servidor força privacidade. Sem pendência da task.
[Fecho e evidências](../specs/done/m4-19-npc-testes-de-atributo-regra-e-rolagem/m4-19-verificacao.md).
**Crítico — contexto da operação preservado:** a publicação define +2 no teste
sem dado resultante e dobra no dano/cura. Autor esclareceu que teste e rolagem
resultante posterior são separados; API não pode deduzir a segunda da primeira.
Proposta global P-099 descartada/ACEITO; nenhum trabalho de implementação pendente nela.
Correção P-097-01 mantida, sem rollback.
M4-19 identifica explicitamente o teste NPC, distinguindo Competência dentro do teste
de dano/cura posteriores; classificador de fórmulas livres preservado.
P-095/096/098/100, P-101-01/02/03 e P-102 concluídas. P-101 e as três filhas
versionadas no commit `767b47bf`; P-102 documental executada após autorização,
com evidências em `docs/specs/done/p-102-referencias-documentos-vigentes/p-102-verificacao.md`, versionadas em commit próprio
após autorização do autor.
Versionamento da preparação documental autorizado pelo autor.
NPC ataques/equipamento foi especificado e entregue na M4-20; sem pendência técnica da task.
Fórmulas narrativas com faixa/Corpo continuam exigindo escolha manual, sem nova regra de NPC.
Exemplos autorais incoerentes
registrados para revisão, sem alterar fontes; fórmula geral prevalece sobre exemplo.

A única que existia — **identidade visual do site** — está **resolvida**: tema "Terminal de
Contenção", handoff completo em `docs/design/`, com troca em runtime entregue na `m1-13`.

**Resolvida na `m4-04b`:** a pendência registrada na `m4-04` (`FichaVisualizacao`, a tela de ficha
de jogador, não sabia ler `ficha.dados` no formato de criatura — abrir uma criatura recém-criada
por `/painel/:campanhaId/ficha/:id` lançava `TypeError`) foi fechada com a opção prevista pela
própria spec: **tela dedicada** (`CriaturaVisualizacao`, `/painel/:campanhaId/criatura/:id`), não
um `modo`/tipo novo em `FichaVisualizacao` — ver seção 4, parágrafo "Visualização/edição".
`FichaVisualizacao` continua sem entender o formato de criatura, mas não precisa mais: a navegação
pós-criação e o card de criatura no painel do mestre (`m4-04b`) já levam à tela certa.

Questões que precisam de resposta do autor mas não são decisões de rumo estão marcadas com **⚠** na
seção 1 e em [`PROBLEMS.md`](PROBLEMS.md).
