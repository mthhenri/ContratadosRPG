import { Routes } from '@angular/router';

import { autenticacaoGuard } from './core/guards/autenticacao.guard';
import { adminGuard } from './core/guards/admin.guard';
import { mestreCampanhaGuard } from './core/guards/mestre-campanha.guard';
import { espectadorCampanhaResolver } from './core/guards/espectador-campanha.guard';
import { previaJogadorCampanhaResolver } from './core/guards/previa-jogador-campanha.guard';
import { redirecionarEncontroParaCena } from './modules/cena/redirecionar-encontro-para-cena';
import { rascunhoDocumentoPainelGuard } from './modules/documento/rascunho-documento.guard';

export const routes: Routes = [
  {
    path: "regras",
    loadChildren: () => import("./modules/regras/regras.routes")
      .then((modulo) => modulo.regrasRoutes),
  },
  {
    path: 'janela/ficha/:fichaId/historico-rolagens',
    canActivate: [autenticacaoGuard],
    loadComponent: () =>
      import('./modules/ficha/paginas/historico-rolagens-janela/historico-rolagens-janela.page').then(
        (pagina) => pagina.HistoricoRolagensJanela,
      ),
  },
  {
    path: 'janela/ficha/:fichaId/anotacoes',
    canActivate: [autenticacaoGuard],
    loadComponent: () =>
      import('./modules/ficha/paginas/anotacoes-janela/anotacoes-janela.page').then(
        (pagina) => pagina.AnotacoesJanela,
      ),
  },
  {
    path: 'janela/campanha/:campanhaId/historico-rolagens',
    canActivate: [autenticacaoGuard],
    loadComponent: () =>
      import('./modules/campanha/paginas/historico-rolagens-janela/historico-rolagens-janela.page').then(
        (pagina) => pagina.HistoricoRolagensCampanhaJanela,
      ),
  },
  {
    path: 'janela/campanha/:campanhaId/caderno',
    canActivate: [autenticacaoGuard],
    loadComponent: () =>
      import('./modules/pagina-caderno/paginas/caderno-janela/caderno-janela.page').then(
        (pagina) => pagina.CadernoJanela,
      ),
  },
  {
    path: 'acesso-negado',
    loadComponent: () =>
      import('./modules/acesso-negado/acesso-negado.page').then(
        (pagina) => pagina.AcessoNegadoPage,
      ),
  },
  // Rota raiz leva direto a campanhas (destino padrão pós-login); sem sessão, o
  // `autenticacaoGuard` de `/campanhas` redireciona ao `/login` guardando o retorno.
  {
    path: '',
    pathMatch: 'full',
    redirectTo: '/campanhas',
  },
  {
    path: 'simulacao',
    loadChildren: () =>
      import('./modules/simulacao/simulacao.routes').then((modulo) => modulo.simulacaoRoutes),
  },
  // Notas de versão públicas, sem login (pn-04). O chip de versão da topbar leva para cá.
  {
    path: 'patchnotes',
    loadChildren: () =>
      import('./modules/patchnotes/patchnotes.routes').then((modulo) => modulo.patchnotesRoutes),
  },
  // Rotas públicas de autenticação (login/registro) — m2-06.
  {
    path: '',
    loadChildren: () =>
      import('./modules/autenticacao/autenticacao.routes').then(
        (modulo) => modulo.autenticacaoRoutes,
      ),
  },
  // Criação/edição de ficha de jogador (guardada) — m3-06. Montada sob
  // `/campanhas/:campanhaId/ficha` (nova / :id/editar). Precede a rota `campanhas` genérica para
  // ser casada antes do prefixo mais curto (o router não voltaria à irmã após consumir só
  // `campanhas`).
  {
    path: 'campanhas/:campanhaId/ficha',
    canActivate: [autenticacaoGuard],
    loadChildren: () => import('./modules/ficha/ficha.routes').then((modulo) => modulo.fichaRoutes),
  },
  // Criação de ficha de criatura (Ameaça) — só o mestre da campanha (m4-04). Mesma convenção de
  // `/campanhas/:campanhaId/ficha`, em módulo próprio (`criaturaRoutes`) — ver comentário lá.
  {
    path: 'campanhas/:campanhaId/criatura',
    canActivate: [autenticacaoGuard, mestreCampanhaGuard],
    loadChildren: () =>
      import('./modules/ficha/criatura.routes').then((modulo) => modulo.criaturaRoutes),
  },
  {
    path: "campanhas/:campanhaId/npc",
    canActivate: [autenticacaoGuard],
    loadChildren: () => import("./modules/ficha/npc.routes").then((modulo) => modulo.npcRoutes),
  },
  // Cenas (m7-23): o hub e o painel de cada cena — o painel de Iniciativa (m7-05 mestre, m7-06
  // jogador) passou a ser o de uma cena com iniciativa. Mesma convenção das rotas de
  // ficha/criatura: precede a rota `campanhas` genérica para ser casada antes do prefixo mais
  // curto. Só `autenticacaoGuard`: mestre e jogador entram pela mesma rota e a tela bifurca por
  // papel — o recorte de verdade é do backend (ver `cena.routes.ts`).
  {
    path: 'campanhas/:campanhaId/cenas',
    canActivate: [autenticacaoGuard],
    loadChildren: () => import('./modules/cena/cena.routes').then((modulo) => modulo.cenaRoutes),
  },
  // Biblioteca de documentos da campanha (m9-04). Mesma convenção das cenas: precede a rota
  // `campanhas` genérica para ser casada antes do prefixo mais curto, e só `autenticacaoGuard` — o
  // papel é resolvido na tela e o recorte de verdade (trava anti-vazamento) é do backend.
  {
    path: 'campanhas/:campanhaId/documentos',
    canActivate: [autenticacaoGuard],
    loadChildren: () =>
      import('./modules/documento/documento.routes').then((modulo) => modulo.documentoRoutes),
  },
  // Calendário do mundo do jogo (calendario-campanha-mundo). Mesma convenção das cenas e da
  // Biblioteca: precede a rota `campanhas` genérica e só tem `autenticacaoGuard` — a página lê o
  // recorte do papel e a trava dos acontecimentos ocultos é do backend.
  {
    path: 'campanhas/:campanhaId/calendario',
    canActivate: [autenticacaoGuard],
    loadChildren: () =>
      import('./modules/calendario/calendario.routes').then((modulo) => modulo.calendarioRoutes),
  },
  // Quadro de investigação do mestre e do jogador (quadro-02). Mesma convenção de precedência; o
  // papel é resolvido na tela e o recorte é do backend. A guarda cobre uma edição não salva na
  // Biblioteca flutuante da tela.
  {
    path: 'campanhas/:campanhaId/quadro',
    canActivate: [autenticacaoGuard],
    canDeactivate: [rascunhoDocumentoPainelGuard],
    loadComponent: () =>
      import('./modules/quadro/paginas/quadro/quadro.page').then((pagina) => pagina.QuadroPagina),
  },
  // Endereços da antiga tela "Iniciativa" (links salvos, abas abertas): a mesa vai para o hub, e o
  // combate do histórico para a cena dona do encontro (resolvida no backend).
  {
    path: 'campanhas/:campanhaId/iniciativa',
    pathMatch: 'full',
    redirectTo: 'campanhas/:campanhaId/cenas',
  },
  {
    path: 'campanhas/:campanhaId/iniciativa/:encontroId',
    redirectTo: redirecionarEncontroParaCena,
  },
  // Painel do espectador ao vivo (m8-03) — só o espectador real da campanha ou o mestre em
  // prévia (`espectadorCampanhaGuard`, que usa a própria projeção do painel como autoridade,
  // já que `ESPECTADOR` não pode chamar `listarMembros`). Mesma convenção de precedência das
  // rotas acima (ficha/criatura/cenas): casa antes do prefixo genérico `campanhas`.
  {
    path: 'campanhas/:id/espectador',
    canActivate: [autenticacaoGuard],
    resolve: { painelEspectador: espectadorCampanhaResolver },
    loadComponent: () =>
      import('./modules/campanha/paginas/espectador/espectador.page').then(
        (pagina) => pagina.CampanhaEspectador,
      ),
  },
  // Iniciativa do espectador (corrige P-073) — arquivo próprio e separado de
  // `PainelEncontroMestre`/`PainelEncontroJogador` (`cena.routes.ts`), reaproveitando o mesmo
  // `espectadorCampanhaResolver` do painel: nunca chama os endpoints que o backend recusa (403)
  // para `ESPECTADOR` (`listarMembros`/`GET /ficha?campanhaId`/`GET /campanha/:id`).
  {
    path: 'campanhas/:id/espectador/iniciativa',
    canActivate: [autenticacaoGuard],
    resolve: { painelEspectador: espectadorCampanhaResolver },
    loadComponent: () =>
      import('./modules/encontro/paginas/painel-espectador/painel-espectador.page').then(
        (pagina) => pagina.PainelEncontroEspectador,
      ),
  },
  // Biblioteca do espectador (m9-05) — mesma receita da Iniciativa acima: o resolver do painel dá o
  // nome da campanha e barra quem não pode abrir o painel; a página só chama a API de documento.
  {
    path: 'campanhas/:id/espectador/documentos',
    canActivate: [autenticacaoGuard],
    resolve: { painelEspectador: espectadorCampanhaResolver },
    loadComponent: () =>
      import('./modules/documento/paginas/biblioteca-espectador/biblioteca-espectador.page').then(
        (pagina) => pagina.BibliotecaEspectador,
      ),
  },
  // Calendário do espectador: o resolver do painel dá o nome da campanha (ele não pode chamar
  // `recuperarCampanha`) e a página só chama a API do calendário, que entrega o recorte público.
  {
    path: 'campanhas/:id/espectador/calendario',
    canActivate: [autenticacaoGuard],
    resolve: { painelEspectador: espectadorCampanhaResolver },
    loadComponent: () =>
      import('./modules/calendario/paginas/calendario/calendario.page').then(
        (pagina) => pagina.CalendarioPage,
      ),
  },
  // Quadro do espectador (quadro-02): só o dos jogadores, em leitura.
  {
    path: 'campanhas/:id/espectador/quadro',
    canActivate: [autenticacaoGuard],
    resolve: { painelEspectador: espectadorCampanhaResolver },
    loadComponent: () =>
      import('./modules/quadro/paginas/quadro-espectador/quadro-espectador.page').then(
        (pagina) => pagina.QuadroEspectador,
      ),
  },
  // Prévia de jogador (m8-04) — só o mestre da campanha, para um `usuarioAlvoId` `JOGADOR` ativo
  // (`previaJogadorCampanhaGuard`, mesmo racional de `espectadorCampanhaGuard`: usa a própria
  // projeção como autoridade). Mesma convenção de precedência das rotas acima.
  {
    path: 'campanhas/:id/previa/:usuarioAlvoId/investigacao',
    canActivate: [autenticacaoGuard],
    resolve: { previaJogador: previaJogadorCampanhaResolver },
    loadComponent: () =>
      import('./modules/cena/paginas/previa-investigacao-jogador/previa-investigacao-jogador.page').then(
        (pagina) => pagina.PreviaInvestigacaoJogador,
      ),
  },
  {
    path: 'campanhas/:id/previa/:usuarioAlvoId',
    canActivate: [autenticacaoGuard],
    resolve: { previaJogador: previaJogadorCampanhaResolver },
    loadComponent: () =>
      import('./modules/campanha/paginas/previa-jogador/previa-jogador.page').then(
        (pagina) => pagina.CampanhaPreviaJogador,
      ),
  },
  // Área privada de campanhas (guardada) — destino padrão pós-login. Montada sob `/campanhas`
  // (listar/criar/entrar/detalhe), consumindo o backend fechado nas m2-04/m2-05 — m2-07.
  {
    path: 'campanhas',
    canActivate: [autenticacaoGuard],
    loadChildren: () =>
      import('./modules/campanha/campanha.routes').then((modulo) => modulo.campanhaRoutes),
  },
  // Acervo de fichas do usuário (guardada) — m3-28: a ficha deixa de ser filha obrigatória da
  // campanha. Montada sob `/fichas` (acervo / :id), ao lado de `/campanhas`.
  {
    path: 'fichas',
    canActivate: [autenticacaoGuard],
    loadChildren: () =>
      import('./modules/ficha/ficha-acervo.routes').then((modulo) => modulo.fichaAcervoRoutes),
  },
  // Perfil self-service do usuário autenticado (editar nome/login, trocar senha, excluir a
  // conta), acessível pelo dropdown de perfil da topbar — m2-14.
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadChildren: () =>
      import('./modules/usuario/usuario-admin.routes').then((modulo) => modulo.usuarioAdminRoutes),
  },
  {
    path: 'perfil',
    canActivate: [autenticacaoGuard],
    loadChildren: () =>
      import('./modules/usuario/usuario.routes').then((modulo) => modulo.usuarioRoutes),
  },
];
