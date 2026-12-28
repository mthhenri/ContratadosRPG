import { Routes } from "@angular/router";

import { rascunhoDocumentoPainelGuard } from "../documento/rascunho-documento.guard";

/**
 * Campanhas da 5.0.0 (m15-01): a lista de quem entrou, a página de uma campanha e ela como um
 * espectador ou um jogador a vê (m15-03).
 */
export const campanhaRoutes: Routes = [
  {
    path: "",
    pathMatch: "full",
    loadComponent: () =>
      import("./paginas/lista/lista.page").then((pagina) => pagina.ListaCampanhasPage),
  },
  {
    path: ":id",
    pathMatch: "full",
    canDeactivate: [rascunhoDocumentoPainelGuard],
    loadComponent: () =>
      import("./paginas/campanha/campanha.page").then((pagina) => pagina.CampanhaPage),
  },
  {
    path: ":id/espectador",
    loadComponent: () =>
      import("./paginas/projecao/projecao.page").then((pagina) => pagina.ProjecaoPage),
  },
  {
    path: ":id/previa/:usuarioAlvoId/cena",
    data: { naCena: true },
    loadComponent: () =>
      import("./paginas/projecao/projecao.page").then((pagina) => pagina.ProjecaoPage),
  },
  {
    path: ":id/previa/:usuarioAlvoId",
    loadComponent: () =>
      import("./paginas/projecao/projecao.page").then((pagina) => pagina.ProjecaoPage),
  },
];
