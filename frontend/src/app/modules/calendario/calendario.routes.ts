import { Routes } from '@angular/router';

/**
 * Rotas do módulo `calendario`, montadas sob `/campanhas/:campanhaId/calendario` pelo
 * `app.routes.ts` (mestre e jogador). **Sem guarda de papel**, como `documento.routes.ts`: a página
 * lê o recorte do papel de quem pede e quem barra é o backend, que nunca entrega um acontecimento
 * oculto a quem não é mestre. O espectador entra por `campanhas/:id/espectador/calendario`, atrás do
 * resolver do painel (ele não pode chamar `recuperarCampanha`).
 */
export const calendarioRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./paginas/calendario/calendario.page').then((modulo) => modulo.CalendarioPage),
  },
];
