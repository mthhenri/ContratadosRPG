import { HttpInterceptorFn } from "@angular/common/http";

import { environment } from "../../../environments/environment";

/**
 * Cabeçalho em que um site diz à API com que regras trabalha (m12-07). Sem ele, a API entende
 * 4.1.4.
 */
export const CABECALHO_MOTOR_REGRAS = "X-Motor-Regras";

/**
 * Informa a versão das regras em todo pedido à API. Pedido a outro endereço segue intacto: o
 * cabeçalho não interessa a ele e ainda provocaria uma consulta de CORS.
 */
export const motorRegrasInterceptor: HttpInterceptorFn = (request, next) => {
  const externo = /^https?:\/\//.test(request.url)
    && !(environment.apiBase && request.url.startsWith(environment.apiBase));
  if (externo) {
    return next(request);
  }
  return next(request.clone({ setHeaders: { [CABECALHO_MOTOR_REGRAS]: environment.motorRegras } }));
};
