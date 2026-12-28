import type { NextFunction, Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";
import { TipoMotorEnum } from "@contratados-rpg/shared/enums";
import { BusinessException } from "../exceptions";
import {
    contextoMotor,
    MotorRequisicaoMiddleware,
    obterMotorDoRegistro,
    obterMotorParaCriarFicha,
    recuperarMotorDaRequisicao,
    validarMotorDaCampanha,
    validarMotorDaFicha,
} from ".";

const { V4, V5 } = TipoMotorEnum;

/** Passa um pedido com o cabeçalho pelo middleware e devolve a versão que o restante dele enxerga. */
async function versaoVista(cabecalho: string | undefined): Promise<TipoMotorEnum> {
    const requisicao = { header: () => cabecalho } as unknown as Request;
    return new Promise((resolver) => {
        const proximo: NextFunction = () => {
            // Depois de uma espera, como na consulta ao banco: o contexto não pode se perder.
            setTimeout(() => resolver(recuperarMotorDaRequisicao()), 0);
        };
        new MotorRequisicaoMiddleware().use(requisicao, {} as Response, proximo);
    });
}

/** O texto que chega ao usuário quando a operação é recusada; `null` quando ela passa. */
function avisoDe(operacao: () => unknown): string | null {
    try {
        operacao();
        return null;
    } catch (erro) {
        expect(erro).toBeInstanceOf(BusinessException);
        return ((erro as BusinessException).getResponse() as { mensagem: string }).mensagem;
    }
}

describe("versão das regras do pedido", () => {
    it("sem cabeçalho é V4; com ele, vale o que foi informado", async () => {
        expect(await versaoVista(undefined)).toBe(V4);
        expect(await versaoVista("V4")).toBe(V4);
        expect(await versaoVista("V5")).toBe(V5);
    });

    it("não mistura pedidos simultâneos", async () => {
        expect(await Promise.all(["V5", undefined, "V5", "V4"].map(versaoVista)))
            .toEqual([V5, V4, V5, V4]);
    });

    it("fora de um pedido HTTP é V4", () => {
        expect(recuperarMotorDaRequisicao()).toBe(V4);
    });

    it.each(["", "v4", "V6", "5.0.0", "constructor", "V4, V5"])("recusa o valor %j", (valor) => {
        const requisicao = { header: () => valor } as unknown as Request;
        const proximo = vi.fn();
        expect(() => new MotorRequisicaoMiddleware().use(requisicao, {} as Response, proximo))
            .toThrow(BusinessException);
        expect(proximo).not.toHaveBeenCalled();
    });
});

describe("motor do registro", () => {
    it("sai da marca, e sem marca é V4", () => {
        expect(obterMotorDoRegistro({}).codigo).toBe(V4);
        expect(obterMotorDoRegistro({ motor: V5 }).codigo).toBe(V5);
    });

    it("a ficha só é alterada pelo site da versão dela", () => {
        expect(avisoDe(() => validarMotorDaFicha({ motor: V4 }))).toBeNull();
        expect(avisoDe(() => validarMotorDaFicha({ motor: V5 })))
            .toBe("Esta ficha é das regras 5.0.0. Abra o site dessa versão para alterá-la.");
        contextoMotor.run(V5, () => {
            expect(avisoDe(() => validarMotorDaFicha({ motor: V5 }))).toBeNull();
            expect(avisoDe(() => validarMotorDaFicha({})))
                .toBe("Esta ficha é das regras 4.1.4. Abra o site dessa versão para alterá-la.");
        });
    });

    it("campanha e ficha têm de ser da mesma versão", () => {
        expect(avisoDe(() => validarMotorDaCampanha({ motor: V5 }, { motor: V5 }))).toBeNull();
        expect(avisoDe(() => validarMotorDaCampanha({ motor: V5 }, {}))).toBe(
            "Esta campanha é das regras 5.0.0 e não aceita ficha das regras 4.1.4. Use uma ficha da "
            + "mesma versão da campanha.",
        );
    });

    it("criar com a 5.0.0 ainda não foi liberado", () => {
        expect(obterMotorParaCriarFicha().codigo).toBe(V4);
        contextoMotor.run(V5, () => {
            expect(avisoDe(() => obterMotorParaCriarFicha()))
                .toBe("Ainda não é possível criar com as regras 5.0.0. Use o site das regras 4.1.4.");
        });
    });
});
