import { beforeEach, describe, expect, it, vi } from "vitest";
import { TipoMotorEnum } from "@contratados-rpg/shared/enums";
import type { FichaAgenteRevisoesDto, MudancaDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import { UnauthorizedAccessException } from "../../../core/exceptions";
import { FichaAgenteGateway } from "./ficha-agente.gateway";

const EDICAO = "ficha-agente:7";
const LEITURA = "ficha-agente:7:leitura";

describe("FichaAgenteGateway", () => {
    const fichaService = { recuperarFichaComPermissao: vi.fn() };
    const emitidos: { sala: string; evento: string; dados: FichaAgenteRevisoesDto }[] = [];
    const gateway = new FichaAgenteGateway(fichaService as never);
    Object.assign(gateway, {
        servidor: {
            to: (sala: string) => ({
                emit: (evento: string, dados: FichaAgenteRevisoesDto) =>
                    emitidos.push({ sala, evento, dados }),
            }),
        },
    });

    function criarCliente(usuario?: object) {
        const salas = new Set<string>();
        return {
            data: { usuario }, salas,
            join: (sala: string) => Promise.resolve(void salas.add(sala)),
            leave: (sala: string) => Promise.resolve(void salas.delete(sala)),
        };
    }

    beforeEach(() => {
        emitidos.length = 0;
        fichaService.recuperarFichaComPermissao.mockReset();
    });

    it.each([[true, EDICAO], [false, LEITURA]])(
        "quem edita (%s) entra na sala %s, e só nela", async (podeEditar, sala) => {
            fichaService.recuperarFichaComPermissao.mockResolvedValue({
                ficha: { motor: TipoMotorEnum.V5 }, podeEditar,
            });
            const cliente = criarCliente({ sub: 1 });
            cliente.salas.add(EDICAO).add(LEITURA);
            await expect(gateway.entrar(cliente as never, { id: 7 })).resolves
                .toEqual({ sucesso: true });
            expect([...cliente.salas]).toEqual([sala]);
            await gateway.sair(cliente as never, { id: 7 });
            expect(cliente.salas.size).toBe(0);
        });

    it("não entra sem usuário, sem permissão, sem id nem em ficha da 4.1.4", async () => {
        const entrar = async (usuario: object | undefined, dto: unknown) => {
            const cliente = criarCliente(usuario);
            const resposta = await gateway.entrar(cliente as never, dto as never);
            return [resposta.sucesso, cliente.salas.size];
        };
        expect(await entrar(undefined, { id: 7 })).toEqual([false, 0]);
        expect(await entrar({ sub: 1 }, undefined)).toEqual([false, 0]);
        fichaService.recuperarFichaComPermissao.mockResolvedValue({
            ficha: { motor: TipoMotorEnum.V4 }, podeEditar: true,
        });
        expect(await entrar({ sub: 1 }, { id: 7 })).toEqual([false, 0]);
        fichaService.recuperarFichaComPermissao.mockRejectedValue(new UnauthorizedAccessException());
        expect(await entrar({ sub: 1 }, { id: 7 })).toEqual([false, 0]);
    });

    it("avisa as duas salas, e só a de edição recebe o que é privado", () => {
        const vida: MudancaDto = { tipo: "SOMAR", parte: "estado.vidaAtual", diferenca: -12 };
        gateway.emitirMudanca({
            id: 7, revisao: 5, resumo: {} as never,
            revisoes: [{
                revisao: 5, revisaoBase: 4, codigo: "a", autorId: 1, autorNome: "A", data: "",
                mudancas: [vida, { tipo: "DEFINIR", parte: "textos.anotacoes", valor: "Segredo" }],
            }],
        });
        expect(emitidos.map(({ sala, evento }) => [sala, evento]))
            .toEqual([[EDICAO, "ficha-agente:mudou"], [LEITURA, "ficha-agente:mudou"]]);
        expect(emitidos[0].dados.revisoes?.[0].mudancas).toHaveLength(2);
        expect(emitidos[1].dados).toMatchObject({ revisao: 5, revisoes: [{ mudancas: [vida] }] });
    });
});
