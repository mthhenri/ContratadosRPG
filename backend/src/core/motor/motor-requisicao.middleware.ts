import { Injectable, type NestMiddleware } from "@nestjs/common";
import { TipoMotorEnum } from "@contratados-rpg/shared/enums";
import type { NextFunction, Request, Response } from "express";
import { BusinessException } from "../exceptions";
import { CABECALHO_MOTOR, contextoMotor } from "./motor-requisicao";

/** Lê a versão das regras no cabeçalho do pedido e recusa valor desconhecido (m12-07). */
@Injectable()
export class MotorRequisicaoMiddleware implements NestMiddleware {
    use(requisicao: Request, _resposta: Response, proximo: NextFunction): void {
        const valor = requisicao.header(CABECALHO_MOTOR) ?? TipoMotorEnum.V4;
        if (!(Object.values(TipoMotorEnum) as string[]).includes(valor)) {
            throw new BusinessException(
                `Versão das regras desconhecida no cabeçalho ${CABECALHO_MOTOR}: use `
                + Object.values(TipoMotorEnum).join(" ou "),
            );
        }
        contextoMotor.run(valor as TipoMotorEnum, proximo);
    }
}
