import { TipoMotorEnum } from "@contratados-rpg/shared/enums";
import { obterMotor, type Motor } from "@contratados-rpg/shared/motores/motor";
import { BusinessException } from "../exceptions";
import { recuperarMotorDaRequisicao } from "./motor-requisicao";

/** Ficha, campanha ou vínculo lido do banco. O repositório sempre preenche; o contrato é opcional. */
interface RegistroComMotor {
    readonly motor?: TipoMotorEnum;
}

/** Versões em que já se pode criar campanha e ficha. A 5.0.0 entra na M13. */
const MOTORES_LIBERADOS_PARA_CRIACAO: readonly TipoMotorEnum[] = [TipoMotorEnum.V4];

/** As contas da versão marcada no registro. */
export function obterMotorDoRegistro(registro: RegistroComMotor): Motor {
    return obterMotor(registro.motor ?? TipoMotorEnum.V4);
}

/**
 * Recusa alterar uma ficha pelo site de outra versão: ele gravaria os dados no formato errado. Chamar
 * sempre **depois** da permissão, para o aviso não revelar a ficha a quem não pode vê-la.
 */
export function validarMotorDaFicha(ficha: RegistroComMotor): void {
    const motor = obterMotorDoRegistro(ficha);
    if (motor.codigo !== recuperarMotorDaRequisicao()) {
        throw new BusinessException(
            `Esta ficha é das regras ${motor.versaoRegras}. Abra o site dessa versão para alterá-la.`,
        );
    }
}

/**
 * Recusa ler ou gravar de uma vez o documento de uma ficha 5.0.0, mesmo pelo site dela: ele muda aos
 * pedaços e com registro, pelas rotas de `ficha/agente` (m13-05). Chamar depois da permissão.
 */
export function validarDocumentoInteiro(ficha: RegistroComMotor): void {
    const motor = obterMotorDoRegistro(ficha);
    if (motor.codigo === TipoMotorEnum.V5) {
        throw new BusinessException(
            `Esta ficha é das regras ${motor.versaoRegras}. Abra o site dessa versão para usá-la.`,
        );
    }
}

/** Recusa entrar numa campanha pelo site de outra versão, que nem a listaria depois (m13-03). */
export function validarMotorDoConvite(campanha: RegistroComMotor): void {
    const motor = obterMotorDoRegistro(campanha);
    if (motor.codigo !== recuperarMotorDaRequisicao()) {
        throw new BusinessException(
            `Este convite é de uma campanha das regras ${motor.versaoRegras}. `
            + "Abra o site dessa versão para entrar.",
        );
    }
}

/** Recusa pôr uma ficha numa campanha de outra versão. Chamar depois da permissão na campanha. */
export function validarMotorDaCampanha(campanha: RegistroComMotor, ficha: RegistroComMotor): void {
    const motorCampanha = obterMotorDoRegistro(campanha);
    const motorFicha = obterMotorDoRegistro(ficha);
    if (motorCampanha.codigo !== motorFicha.codigo) {
        throw new BusinessException(
            `Esta campanha é das regras ${motorCampanha.versaoRegras} e não aceita ficha das regras `
            + `${motorFicha.versaoRegras}. Use uma ficha da mesma versão da campanha.`,
        );
    }
}

/** O motor com que uma campanha ou ficha nasce: o do site que pediu, se a criação já foi liberada. */
export function obterMotorParaCriacao(): Motor {
    const motor = obterMotor(recuperarMotorDaRequisicao());
    if (!MOTORES_LIBERADOS_PARA_CRIACAO.includes(motor.codigo)) {
        throw new BusinessException(
            `Ainda não é possível criar com as regras ${motor.versaoRegras}. Use o site das regras `
            + `${obterMotor(TipoMotorEnum.V4).versaoRegras}.`,
        );
    }
    return motor;
}
