import { beforeEach, describe, expect, it, vi } from "vitest";
import {
    ArquetipoEnum, ClasseEnum, TipoFichaEnum, TipoMotorEnum, TipoUsuarioEnum,
} from "@contratados-rpg/shared/enums";
import {
    BusinessException, ResourceConflictException, ResourceNotFoundException,
    UnauthorizedAccessException,
} from "../../core/exceptions";
import { contextoMotor } from "../../core/motor";
import type { JwtPayload } from "../../core/sessao/jwt-payload.interface";
import { FichaCopiaService } from "./ficha-copia.service";

const { V4, V5 } = TipoMotorEnum;
const dono: JwtPayload = { sub: 10, login: "dono", tipo: TipoUsuarioEnum.TESTER, tokenVersao: 1 };

describe("FichaCopiaService (m14-02)", () => {
    const original = {
        id: 3, usuarioId: 10, campanhaId: 5, nome: "Agente", cor: null, motor: V4,
        imagemUrl: "/uploads/agentes/a.png" as string | null, tipo: TipoFichaEnum.JOGADOR,
        dados: {
            classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.LUTADOR, nivel: 2, prestigio: 0,
            atributos: {
                destreza: 1, forca: 1, luta: 1, pontaria: 1, vigor: 1, intelecto: 1, medicina: 1,
                sentidos: 1, social: 1, vontade: 1,
            },
        },
    };
    const fichaService = { recuperarFichaComPermissao: vi.fn(), listarCopiasParaMestre: vi.fn() };
    const fichas = {
        criarFicha: vi.fn(), listarPorUsuario: vi.fn(), listarCopias: vi.fn(),
        recuperarPorId: vi.fn(),
    };
    const agentes = { recuperarFicha: vi.fn() };
    const armazenamento = { copiarImagem: vi.fn(), excluirImagem: vi.fn() };
    const service = new FichaCopiaService(
        fichaService as never, fichas as never, agentes as never, armazenamento as never,
    );
    const trazer = (quem = dono, site = V5) =>
        contextoMotor.run(site, () => service.trazerFicha({ fichaId: 3 }, quem));
    const abrir = (mudanca: object = {}) => fichaService.recuperarFichaComPermissao
        .mockResolvedValue({ ficha: { ...original, ...mudanca }, podeEditar: true });

    beforeEach(() => {
        vi.resetAllMocks();
        abrir();
        fichas.criarFicha.mockResolvedValue({ id: 8 });
        armazenamento.copiarImagem.mockResolvedValue({ caminho: "/uploads/agentes/b.png" });
        agentes.recuperarFicha.mockResolvedValue({ id: 8 });
    });

    it("cria a cópia solta, na 5.0.0, com a origem e a imagem própria", async () => {
        await expect(trazer()).resolves.toEqual({ id: 8 });
        expect(fichas.criarFicha).toHaveBeenCalledWith(expect.objectContaining({
            campanhaId: null, usuarioId: 10, motor: V5, tipo: TipoFichaEnum.JOGADOR,
            fichaOrigemId: 3, imagemUrl: "/uploads/agentes/b.png",
        }));
    });

    it("traz sem foto quem não tem foto, ou quem perdeu o arquivo", async () => {
        abrir({ imagemUrl: null });
        await trazer();
        expect(armazenamento.copiarImagem).not.toHaveBeenCalled();
        abrir();
        armazenamento.copiarImagem.mockResolvedValue(null);
        await trazer();
        expect(fichas.criarFicha.mock.calls.map(([dto]) => (dto as { imagemUrl: null }).imagemUrl))
            .toEqual([null, null]);
    });

    it.each([
        ["Civil", { dados: { ...original.dados, classe: ClasseEnum.CIVIL, arquetipo: null } }],
        ["criatura", { tipo: TipoFichaEnum.CRIATURA }],
        ["NPC", { tipo: TipoFichaEnum.NPC }],
        ["ficha 5.0.0", { motor: V5 }],
    ])("recusa %s, sem copiar nada", async (_nome, mudanca) => {
        abrir(mudanca);
        await expect(trazer()).rejects.toThrow(BusinessException);
        expect(armazenamento.copiarImagem).not.toHaveBeenCalled();
        expect(fichas.criarFicha).not.toHaveBeenCalled();
    });

    it("só o dono traz, e só pelo site novo", async () => {
        await expect(trazer({ ...dono, sub: 11 })).rejects.toThrow(UnauthorizedAccessException);
        await expect(trazer(dono, V4)).rejects.toThrow(BusinessException);
        expect(fichas.criarFicha).not.toHaveBeenCalled();
    });

    it("a segunda cópia é recusada pelo banco, e a imagem dela não sobra", async () => {
        fichas.criarFicha.mockRejectedValue(Object.assign(new Error("dup"), { code: "23505" }));
        await expect(trazer()).rejects.toThrow(ResourceConflictException);
        expect(armazenamento.excluirImagem)
            .toHaveBeenCalledWith({ caminho: "/uploads/agentes/b.png" });
        fichas.criarFicha.mockRejectedValue(new Error("sem banco"));
        await expect(trazer()).rejects.toThrow("sem banco");
        expect(armazenamento.excluirImagem).toHaveBeenCalledTimes(2);
    });

    it("lê a original em texto, só para quem edita a cópia", async () => {
        const copiaDe = { fichaId: 3, data: "2026-12-28T12:00:00.000Z" };
        const estado = { vidaAtual: 1, energiaAtual: 1, sequelas: [], traumas: [], lesoes: [] };
        const inventario = { itens: [], amplificadores: [] };
        fichas.recuperarPorId.mockResolvedValue({
            ...original, dados: { ...original.dados, estado, inventario, habilidades: [] },
        });
        agentes.recuperarFicha.mockResolvedValue({ podeEditar: true, copiaDe });
        const { id, nome, partes } = await service.lerOriginal({ id: 8 }, dono);
        expect({ id, nome }).toEqual({ id: 3, nome: "Agente" });
        expect(JSON.stringify(partes)).toContain("Lutador");
        expect(fichas.recuperarPorId).toHaveBeenCalledWith({ id: 3 });

        agentes.recuperarFicha.mockResolvedValue({ podeEditar: false, copiaDe });
        await expect(service.lerOriginal({ id: 8 }, dono))
            .rejects.toThrow(UnauthorizedAccessException);
        agentes.recuperarFicha.mockResolvedValue({ podeEditar: true, copiaDe: null });
        await expect(service.lerOriginal({ id: 8 }, dono)).rejects.toThrow(BusinessException);
        expect(fichas.recuperarPorId).toHaveBeenCalledOnce();

        agentes.recuperarFicha.mockResolvedValue({ podeEditar: true, copiaDe });
        fichas.recuperarPorId.mockResolvedValue(null);
        await expect(service.lerOriginal({ id: 8 }, dono))
            .rejects.toThrow(ResourceNotFoundException);
    });

    it("lista só as fichas de jogador, com a cópia de cada uma", async () => {
        const resumo = { ...original, ...original.dados, campanhaNome: null };
        fichas.listarPorUsuario.mockResolvedValue([
            resumo, { ...resumo, id: 4, classe: ClasseEnum.CIVIL, arquetipo: null },
            { ...resumo, id: 5, tipo: TipoFichaEnum.CRIATURA },
        ]);
        const criadaEm = new Date("2026-12-28T12:00:00Z");
        fichas.listarCopias.mockResolvedValue([{ id: 8, fichaOrigemId: 3, criadaEm }]);
        const lista = await service.listarOriginais(dono);
        expect(fichas.listarPorUsuario).toHaveBeenCalledWith({ usuarioId: 10, motor: V4 });
        expect(lista).toMatchObject([
            {
                id: 3, formacao: { classe: "COMBATENTE", arquetipo: "GUERREIRO" },
                copia: { id: 8, data: "2026-12-28T12:00:00.000Z" },
            },
            { id: 4, formacao: null, copia: null },
        ]);
    });
});
