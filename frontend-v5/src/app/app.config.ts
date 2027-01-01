import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { REMOVE_STYLES_ON_COMPONENT_DESTROY, Title } from '@angular/platform-browser';

import { routes } from './app.routes';
import { loadingInterceptor } from './core/interceptors/loading.interceptor';
import { authTokenInterceptor } from './core/interceptors/auth-token.interceptor';
import { motorRegrasInterceptor } from './core/interceptors/motor-regras.interceptor';
import { errorHandlerInterceptor } from './core/interceptors/error-handler.interceptor';
import { TemaService } from './core/services/tema.service';
import { environment } from '../environments/environment';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // withComponentInputBinding: liga `data`/`params`/`query` da rota a `input()`s de mesmo nome
    // do componente. É como a página de área desligada recebe os textos.
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(
      withInterceptors([
        loadingInterceptor,
        authTokenInterceptor,
        motorRegrasInterceptor,
        errorHandlerInterceptor,
      ]),
    ),
    // A cópia que sai de cena depois de uma janela ser destruída ainda precisa do estilo dela
    // (`shared/ui/modal/saida-modal.ts`).
    { provide: REMOVE_STYLES_ON_COMPONENT_DESTROY, useValue: false },
    // Restaura e aplica a escolha de tema persistida antes da primeira renderização (sem flash).
    provideAppInitializer(() => inject(TemaService).iniciar()),
    // Em desenvolvimento, marca a aba do navegador com sufixo "- DEV" (produção mantém o
    // título do index.html). `environment.producao` é falso no build de dev.
    provideAppInitializer(() => {
      if (!environment.producao) {
        inject(Title).setTitle('Contratados RPG 5.0.0 - DEV');
      }
    }),
  ],
};
