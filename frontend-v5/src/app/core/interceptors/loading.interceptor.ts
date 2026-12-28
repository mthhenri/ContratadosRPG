import { HttpContextToken, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';

import { LoadingService } from '../services/loading.service';

/**
 * Pedido que a tela já mostra de outro jeito, como cada mudança da ficha: a barra do topo piscando a
 * cada clique distrai (m13-06).
 */
export const SEM_INDICADOR = new HttpContextToken<boolean>(() => false);

/**
 * Marca cada requisição HTTP como em andamento no `LoadingService` e a libera quando ela
 * termina (sucesso ou erro), permitindo ao shell exibir um indicador de carregamento
 * global. Registrado em `app.config.ts` via `withInterceptors`.
 */
export const loadingInterceptor: HttpInterceptorFn = (request, next) => {
  if (request.context.get(SEM_INDICADOR)) return next(request);
  const loadingService = inject(LoadingService);
  loadingService.start();
  return next(request).pipe(finalize(() => loadingService.finish()));
};
