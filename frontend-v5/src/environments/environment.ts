import { TipoMotorEnum } from "@contratados-rpg/shared/enums";

/**
 * Configuração de desenvolvimento (padrão) do site da 5.0.0. `apiBase` vazio mantém as chamadas
 * HTTP relativas, que o dev-server encaminha à API via `proxy.conf.json`. O build de produção troca
 * este arquivo por `environment.production.ts` (`fileReplacements` no `angular.json`).
 */
export const environment = {
  producao: false,
  apiBase: "",
  /** Versão das regras deste site, informada à API em todo pedido (`motor-regras.interceptor`). */
  motorRegras: TipoMotorEnum.V5,
  versaoRegras: "5.0.0",
  /** Endereço do site da 4.1.4 (m15-02). Vazio, o botão para ele não aparece. */
  enderecoSiteV4: "http://localhost:4300",
};
