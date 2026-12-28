import { Routes } from "@angular/router";

/** Fichas da 5.0.0 (m13-08): a lista de quem entrou, a criação (m13-13) e a ficha de um agente. */
export const fichaRoutes: Routes = [
  {
    path: "",
    pathMatch: "full",
    loadComponent: () =>
      import("./paginas/acervo/acervo.page").then((pagina) => pagina.AcervoPage),
  },
  {
    path: "nova",
    loadComponent: () => import("./paginas/criar/criar.page").then((pagina) => pagina.CriarPage),
  },
  {
    path: ":id",
    loadComponent: () =>
      import("./paginas/agente/agente.page").then((pagina) => pagina.AgentePage),
  },
];
