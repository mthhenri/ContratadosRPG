import { TipoMotorEnum } from "@contratados-rpg/shared/enums";

/**
 * Configuração de produção do site da 5.0.0. `apiBase` fica vazio de propósito até a publicação
 * deste site (m13-15), que pede autorização do autor: antes disso, um build não alcança API
 * nenhuma.
 */
export const environment = {
  producao: true,
  apiBase: "",
  motorRegras: TipoMotorEnum.V5,
  versaoRegras: "5.0.0",
  /** Vazio até a publicação deste site (m13-15): sem endereço, o botão não aparece. */
  enderecoSiteV4: "",
};
