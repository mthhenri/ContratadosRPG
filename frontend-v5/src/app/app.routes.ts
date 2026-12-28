import { Routes } from "@angular/router";

import { acessoAntecipadoGuard } from "./core/guards/acesso-antecipado.guard";
import { autenticacaoGuard } from "./core/guards/autenticacao.guard";
import { adminGuard } from "./core/guards/admin.guard";
import { espectadorCampanhaResolver } from "./core/guards/espectador-campanha.guard";
import { rotaAreaDesligada } from "./modules/area-desligada/areas-desligadas";
import { rascunhoDocumentoPainelGuard } from "./modules/documento/rascunho-documento.guard";

/** Conta aberta e, até o lançamento, de tester ou admin (m13-03). */
const COM_ACESSO = [autenticacaoGuard, acessoAntecipadoGuard];
/** O espectador não lê a campanha pela rota de quem joga: o nome dela vem com o painel dele. */
const PAINEL_DO_ESPECTADOR = { painelEspectador: espectadorCampanhaResolver };

/**
 * Rotas do site da 5.0.0. Os endereços são os mesmos do site da 4.1.4, porque um troca de lugar com
 * o outro no lançamento. O que depende das regras começa desligado e volta uma área por vez.
 */
export const routes: Routes = [
  // Destino padrão depois do login. Sem sessão, o `autenticacaoGuard` de `/fichas` leva ao `/login`
  // guardando o retorno.
  {
    path: "",
    pathMatch: "full",
    redirectTo: "/fichas",
  },
  {
    path: "fichas",
    canActivate: COM_ACESSO,
    loadChildren: () =>
      import("./modules/ficha/ficha.routes").then((modulo) => modulo.fichaRoutes),
  },
  // As páginas de uma campanha vêm antes da rota "campanhas", que casa com o começo delas. O papel
  // é conferido na tela, e o que cada um pode ver, na API.
  {
    path: "campanhas/:campanhaId/documentos",
    canActivate: COM_ACESSO,
    loadChildren: () =>
      import("./modules/documento/documento.routes").then((modulo) => modulo.documentoRoutes),
  },
  {
    path: "campanhas/:campanhaId/calendario",
    canActivate: COM_ACESSO,
    loadChildren: () =>
      import("./modules/calendario/calendario.routes").then((modulo) => modulo.calendarioRoutes),
  },
  {
    path: "campanhas/:campanhaId/quadro",
    canActivate: COM_ACESSO,
    canDeactivate: [rascunhoDocumentoPainelGuard],
    loadComponent: () =>
      import("./modules/quadro/paginas/quadro/quadro.page").then((pagina) => pagina.QuadroPagina),
  },
  {
    path: "campanhas/:campanhaId/cenas",
    canActivate: COM_ACESSO,
    loadChildren: () =>
      import("./modules/cena/cena.routes").then((modulo) => modulo.cenaRoutes),
  },
  {
    path: "campanhas/:id/espectador/documentos",
    canActivate: COM_ACESSO,
    resolve: PAINEL_DO_ESPECTADOR,
    loadComponent: () =>
      import("./modules/documento/paginas/biblioteca-espectador/biblioteca-espectador.page").then(
        (pagina) => pagina.BibliotecaEspectador,
      ),
  },
  {
    path: "campanhas/:id/espectador/calendario",
    canActivate: COM_ACESSO,
    resolve: PAINEL_DO_ESPECTADOR,
    loadComponent: () =>
      import("./modules/calendario/paginas/calendario/calendario.page").then(
        (pagina) => pagina.CalendarioPage,
      ),
  },
  {
    path: "campanhas/:id/espectador/quadro",
    canActivate: COM_ACESSO,
    resolve: PAINEL_DO_ESPECTADOR,
    loadComponent: () =>
      import("./modules/quadro/paginas/quadro-espectador/quadro-espectador.page").then(
        (pagina) => pagina.QuadroEspectador,
      ),
  },
  {
    path: "janela/campanha/:campanhaId/historico-rolagens",
    canActivate: COM_ACESSO,
    loadComponent: () =>
      import("./modules/campanha/paginas/historico-rolagens-janela/historico-rolagens-janela.page")
        .then((pagina) => pagina.HistoricoRolagensJanelaPage),
  },
  {
    path: "janela/campanha/:campanhaId/caderno",
    canActivate: COM_ACESSO,
    loadComponent: () =>
      import("./modules/pagina-caderno/paginas/caderno-janela/caderno-janela.page").then(
        (pagina) => pagina.CadernoJanela,
      ),
  },
  {
    path: "campanhas",
    canActivate: COM_ACESSO,
    loadChildren: () =>
      import("./modules/campanha/campanha.routes").then((modulo) => modulo.campanhaRoutes),
  },
  rotaAreaDesligada("simulacao"),
  rotaAreaDesligada("regras"),
  {
    path: "acesso-negado",
    loadComponent: () =>
      import("./modules/acesso-negado/acesso-negado.page").then(
        (pagina) => pagina.AcessoNegadoPage,
      ),
  },
  // Notas de versão públicas, sem login. O chip de versão da topbar leva para cá.
  {
    path: "patchnotes",
    loadChildren: () =>
      import("./modules/patchnotes/patchnotes.routes").then((modulo) => modulo.patchnotesRoutes),
  },
  // Rotas públicas de autenticação (login e registro).
  {
    path: "",
    loadChildren: () =>
      import("./modules/autenticacao/autenticacao.routes").then(
        (modulo) => modulo.autenticacaoRoutes,
      ),
  },
  {
    path: "admin",
    canActivate: [adminGuard],
    loadChildren: () =>
      import("./modules/usuario/usuario-admin.routes").then((modulo) => modulo.usuarioAdminRoutes),
  },
  {
    path: "perfil",
    canActivate: COM_ACESSO,
    loadChildren: () =>
      import("./modules/usuario/usuario.routes").then((modulo) => modulo.usuarioRoutes),
  },
];
