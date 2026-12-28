import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";

import { SessaoService } from "../services/sessao.service";

/**
 * Até o lançamento, o site da 5.0.0 é só de testers e admins (m13-03). Vem depois do
 * `autenticacaoGuard` e leva os demais à página que explica o motivo. Quem barra de verdade é a API,
 * que confere o tipo no banco a cada pedido: aqui só se evita abrir uma tela que não carregaria.
 */
export const acessoAntecipadoGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(SessaoService).temAcessoAntecipado() ? true : router.createUrlTree(["/acesso-negado"]);
};
