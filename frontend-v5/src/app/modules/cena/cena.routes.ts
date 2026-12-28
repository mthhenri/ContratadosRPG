import { Routes } from "@angular/router";

import { rascunhoDocumentoPainelGuard } from "../documento/rascunho-documento.guard";

/** As cenas de uma campanha 5.0.0 (m15-07): a lista do Mestre e a página de cada uma. */
export const cenaRoutes: Routes = [
  {
    path: "",
    pathMatch: "full",
    canDeactivate: [rascunhoDocumentoPainelGuard],
    loadComponent: () => import("./paginas/hub/hub.page").then((pagina) => pagina.HubCenasPage),
  },
  {
    path: ":cenaId",
    canDeactivate: [rascunhoDocumentoPainelGuard],
    loadComponent: () => import("./paginas/cena/cena.page").then((pagina) => pagina.CenaPage),
  },
];
