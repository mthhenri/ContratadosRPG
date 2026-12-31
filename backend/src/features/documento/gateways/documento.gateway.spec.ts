import type { Socket } from "socket.io";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UnauthorizedAccessException } from "../../../core/exceptions";
import { AvisosInternos } from "../../../core/gateway/avisos-internos";
import { DocumentoGateway } from "./documento.gateway";

describe("DocumentoGateway", () => {
    const usuario = { sub: 42 };
    const documentoService = { informarLeitura: vi.fn() };
    const leituraService = { removerLeituraConexao: vi.fn(), removerLeituraUsuario: vi.fn() };
    const avisos = new AvisosInternos();
    const gateway = new DocumentoGateway(documentoService as never, leituraService as never, avisos);
    gateway.onModuleInit();
    const criarSocket = (data: object) => ({ id: "socket-1", data }) as unknown as Socket;

    beforeEach(() => {
        vi.clearAllMocks();
        documentoService.informarLeitura.mockResolvedValue(undefined);
    });

    it("entrega a leitura à service, com o id da conexão", async () => {
        await gateway.informarLeitura(criarSocket({ usuario }), { campanhaId: 3, documentoId: 70 });

        expect(documentoService.informarLeitura).toHaveBeenCalledWith(
            { campanhaId: 3, documentoId: 70, conexaoId: "socket-1" }, usuario,
        );
    });

    it("conexão sem usuário não chega à service", async () => {
        await gateway.informarLeitura(criarSocket({}), { campanhaId: 3, documentoId: null });

        expect(documentoService.informarLeitura).not.toHaveBeenCalled();
    });

    it("a recusa da service é silenciosa", async () => {
        documentoService.informarLeitura.mockRejectedValue(new UnauthorizedAccessException());

        await expect(
            gateway.informarLeitura(criarSocket({ usuario }), { campanhaId: 3, documentoId: 70 }),
        ).resolves.toBeUndefined();
    });

    it.each([3, null])("a conexão que sai (campanha %s) deixa de aparecer como leitora", async (campanhaId) => {
        await avisos.avisar("conexaoSaiu", { conexaoId: "socket-1", campanhaId });

        expect(leituraService.removerLeituraConexao).toHaveBeenCalledExactlyOnceWith(
            { conexaoId: "socket-1", campanhaId },
        );
    });

    it("quem perde o acesso deixa de aparecer como leitor", async () => {
        await avisos.avisar("acessoMudou", { campanhaId: 3, usuarioId: 7 });

        expect(leituraService.removerLeituraUsuario).toHaveBeenCalledExactlyOnceWith(
            { campanhaId: 3, usuarioId: 7 },
        );
    });
});
