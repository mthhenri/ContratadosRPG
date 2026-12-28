import { Routes } from "@angular/router";

/** Campanhas da 5.0.0 (m15-01): a lista de quem entrou e a página de uma campanha. */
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
    loadComponent: () =>
      import("./paginas/campanha/campanha.page").then((pagina) => pagina.CampanhaPage),
  },
];
