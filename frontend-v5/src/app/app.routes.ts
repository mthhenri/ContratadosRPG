import { Routes } from "@angular/router";

import { acessoAntecipadoGuard } from "./core/guards/acesso-antecipado.guard";
import { autenticacaoGuard } from "./core/guards/autenticacao.guard";
import { adminGuard } from "./core/guards/admin.guard";
import { rotaAreaDesligada } from "./modules/area-desligada/areas-desligadas";

/** Conta aberta e, até o lançamento, de tester ou admin (m13-03). */
const COM_ACESSO = [autenticacaoGuard, acessoAntecipadoGuard];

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
