import { TipoMotorEnum, TipoUsuarioEnum } from "@contratados-rpg/shared/enums";

/**
 * Quem alcança cada versão das regras antes de ela ser de todos (m13-03). Versão fora da lista é
 * aberta. No lançamento da 5.0.0 a linha dela sai, e com ela saem as travas do pedido, da ficha e
 * da campanha.
 */
export const TIPOS_COM_ACESSO_ANTECIPADO: ReadonlyMap<TipoMotorEnum, readonly TipoUsuarioEnum[]> =
    new Map([[TipoMotorEnum.V5, [TipoUsuarioEnum.TESTER, TipoUsuarioEnum.ADMIN]]]);

/** Se a versão ainda pede um tipo de usuário. */
export function motorTemTrava(motor: TipoMotorEnum): boolean {
    return TIPOS_COM_ACESSO_ANTECIPADO.has(motor);
}

export function tipoAlcancaMotor(tipo: TipoUsuarioEnum, motor: TipoMotorEnum): boolean {
    return TIPOS_COM_ACESSO_ANTECIPADO.get(motor)?.includes(tipo) ?? true;
}
