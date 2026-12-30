import type {
    UsuarioAdministrativoCriarDto,
    UsuarioCriarDto,
    UsuarioInternoRecuperadoDto,
} from "@contratados-rpg/shared/dtos/usuario";
import { TipoUsuarioEnum, UsuarioSituacaoEnum } from "@contratados-rpg/shared/enums";
import * as bcrypt from "bcrypt";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BusinessException, ResourceNotFoundException } from "../../core/exceptions";
import type { JwtPayload } from "../../core/sessao/jwt-payload.interface";
import { USUARIO } from "./usuario.entidade";
import { UsuarioService } from "./usuario.service";

// O bcrypt é nativo e lento. Aqui ele só diz o que recebeu.
vi.mock("bcrypt", () => ({ hash: vi.fn(), compare: vi.fn() }));

const logado = (sub: number, tipo: TipoUsuarioEnum): JwtPayload => ({
    sub, login: "logado", tipo, tokenVersao: 1,
});
const AGENTE = logado(7, TipoUsuarioEnum.NORMAL);
const ADMIN = logado(1, TipoUsuarioEnum.ADMIN);

const CONTA: UsuarioInternoRecuperadoDto = {
    id: 7, login: "agente.zero", senha: "hash atual", nome: "Agente Zero",
    tipo: TipoUsuarioEnum.NORMAL, tokenVersao: 4,
};

describe("UsuarioService", () => {
    /** As contas que o repositório de mentira conhece. */
    let contas: UsuarioInternoRecuperadoDto[];
    let excluidas: UsuarioInternoRecuperadoDto[];

    const usuarioRepository = {
        entidade: USUARIO,
        transacaoService: {
            executar: (acao: () => unknown) => acao(),
            aposConfirmar: (acao: () => void) => acao(),
        },
        listar: vi.fn(),
        contar: vi.fn(),
        criar: vi.fn(),
        alterar: vi.fn(),
        excluir: vi.fn(),
        reativar: vi.fn(),
        revogarTokens: vi.fn(),
        recuperar: vi.fn(({ id, login, situacao }: { id?: number; login?: string; situacao?: string }) => {
            const lista = situacao === "EXCLUIDOS" ? excluidas : contas;
            const achada = lista.find((conta) => id ? conta.id === id : conta.login === login);
            return Promise.resolve(achada ?? null);
        }),
    };
    const usuarioImpersonacaoRepository = { registrar: vi.fn() };
    const campanhaRepository = { listarComoMestre: vi.fn() };
    const sessaoTokenService = { emitirSessao: vi.fn() };

    const usuarioService = new UsuarioService(
        usuarioRepository as never, usuarioImpersonacaoRepository as never,
        campanhaRepository as never, sessaoTokenService as never,
    );

    beforeEach(() => {
        vi.clearAllMocks();
        contas = [CONTA];
        excluidas = [];
        const encriptar = vi.fn((senha: string) => Promise.resolve(`hash de ${senha}`));
        vi.mocked(bcrypt.hash).mockImplementation(encriptar as never);
        usuarioRepository.criar.mockImplementation((dados: object) => Promise.resolve({ id: 12, ...dados }));
        usuarioRepository.alterar.mockImplementation((dados: object) => Promise.resolve({ ...CONTA, ...dados }));
        usuarioRepository.reativar.mockResolvedValue(CONTA);
        usuarioRepository.contar.mockResolvedValue(2);
        campanhaRepository.listarComoMestre.mockResolvedValue([]);
    });

    describe("listar", () => {
        const pagina = { pagina: 2, itensPorPagina: 10, ordenarPor: "nome", direcao: "ASC" as const };

        it("repassa os filtros", async () => {
            const dto = { ...pagina, login: "zero", tipo: TipoUsuarioEnum.NORMAL };
            await usuarioService.listar(dto, ADMIN);
            expect(usuarioRepository.listar).toHaveBeenCalledWith(dto, undefined);
        });

        it("troca apenasExcluidos pela situação", async () => {
            await usuarioService.listar({ ...pagina, apenasExcluidos: true }, ADMIN);
            const filtros = { ...pagina, situacao: UsuarioSituacaoEnum.EXCLUIDOS };
            expect(usuarioRepository.listar).toHaveBeenCalledWith(filtros, undefined);
        });
    });

    describe("recuperar", () => {
        it("devolve a conta sem a senha", async () => {
            const perfil = await usuarioService.recuperar({ id: 7 }, AGENTE);
            expect(perfil).toEqual({
                id: 7, login: "agente.zero", nome: "Agente Zero", tipo: TipoUsuarioEnum.NORMAL,
            });
        });

        it("responde não encontrado", async () => {
            const pedido = usuarioService.recuperar({ id: 99 }, AGENTE);
            await expect(pedido).rejects.toThrow(ResourceNotFoundException);
        });
    });

    describe("criar", () => {
        const dto = { login: "agente.novo", senha: "segredo123", nome: "Agente Novo" };

        it("quem se registra entra como conta normal, mesmo mandando outro tipo", async () => {
            const enviado = { ...dto, tipo: TipoUsuarioEnum.ADMIN };
            const criado = await usuarioService.criar<UsuarioCriarDto>(enviado, null);

            expect(usuarioRepository.criar.mock.calls[0][0]).toEqual({
                login: "agente.novo", senha: "hash de segredo123", nome: "Agente Novo",
                tipo: TipoUsuarioEnum.NORMAL, tokenVersao: 1,
            });
            expect(criado).toEqual({ id: 12, login: "agente.novo", nome: "Agente Novo" });
        });

        it("a gestão escolhe o tipo", async () => {
            const enviado = { ...dto, tipo: TipoUsuarioEnum.TESTER };
            await usuarioService.criar<UsuarioAdministrativoCriarDto>(enviado, ADMIN);
            expect(usuarioRepository.criar.mock.calls[0][0]).toMatchObject({ tipo: TipoUsuarioEnum.TESTER });
        });

        it("recusa o login que já existe", async () => {
            const pedido = usuarioService.criar<UsuarioCriarDto>({ ...dto, login: "agente.zero" }, null);
            await expect(pedido).rejects.toThrow(new BusinessException("Login já está em uso"));
            expect(usuarioRepository.criar).not.toHaveBeenCalled();
        });
    });

    describe("alterar", () => {
        it("grava o nome e o login, e devolve sem a senha", async () => {
            const dto = { id: 7, login: "agente.um", nome: "Agente Um" };
            expect(await usuarioService.alterar(dto, AGENTE)).toEqual(dto);
            expect(usuarioRepository.alterar.mock.calls[0][0]).toEqual(dto);
        });

        it("aceita o próprio login de volta", async () => {
            const dto = { id: 7, login: "agente.zero", nome: "Outro Nome" };
            expect(await usuarioService.alterar(dto, AGENTE)).toEqual(dto);
        });

        it("recusa o login de outra conta", async () => {
            contas.push({ ...CONTA, id: 99, login: "agente.um" });
            const pedido = usuarioService.alterar({ id: 7, login: "agente.um", nome: "Agente Um" }, AGENTE);

            await expect(pedido).rejects.toThrow(new BusinessException("Login já está em uso"));
            expect(usuarioRepository.alterar).not.toHaveBeenCalled();
        });
    });

    describe("excluir", () => {
        it("exclui a conta", async () => {
            await usuarioService.excluir({ id: 7 }, AGENTE);
            expect(usuarioRepository.excluir).toHaveBeenCalledWith({ id: 7 });
        });

        it("responde não encontrado", async () => {
            await expect(usuarioService.excluir({ id: 99 }, ADMIN)).rejects.toThrow(ResourceNotFoundException);
            expect(usuarioRepository.excluir).not.toHaveBeenCalled();
        });

        it("recusa quem é mestre, dizendo as campanhas", async () => {
            campanhaRepository.listarComoMestre.mockResolvedValue([
                { id: 3, nome: "Contenção Alfa" }, { id: 5, nome: "Contenção Beta" },
            ]);

            await expect(usuarioService.excluir({ id: 7 }, AGENTE)).rejects.toThrow(new BusinessException(
                "Não dá para excluir a conta de quem é mestre de campanha: Contenção Alfa, Contenção Beta. " +
                "Exclua cada uma ou transfira o mestre para outra pessoa.",
            ));
            expect(campanhaRepository.listarComoMestre).toHaveBeenCalledWith({ usuarioId: 7 });
            expect(usuarioRepository.excluir).not.toHaveBeenCalled();
        });

        it("recusa o último administrador", async () => {
            contas = [{ ...CONTA, tipo: TipoUsuarioEnum.ADMIN }];
            usuarioRepository.contar.mockResolvedValue(1);

            await expect(usuarioService.excluir({ id: 7 }, ADMIN)).rejects.toThrow(BusinessException);
            expect(usuarioRepository.excluir).not.toHaveBeenCalled();
        });

        it("pela gestão, exclui a dos outros e recusa a própria", async () => {
            contas.push({ ...CONTA, id: 1, tipo: TipoUsuarioEnum.ADMIN });
            await usuarioService.excluirAdministrativo({ id: 7 }, ADMIN);

            const propria = usuarioService.excluirAdministrativo({ id: 1 }, ADMIN);
            await expect(propria).rejects.toThrow(BusinessException);
            expect(usuarioRepository.excluir).toHaveBeenCalledOnce();
        });
    });

    describe("reativar", () => {
        beforeEach(() => {
            contas = [];
            excluidas = [CONTA];
        });

        it("traz a conta de volta", async () => {
            const reativada = await usuarioService.reativar({ id: 7 }, ADMIN);
            expect(reativada).toEqual({ id: 7, login: "agente.zero", nome: "Agente Zero" });
        });

        it("responde não encontrado", async () => {
            const pedido = usuarioService.reativar({ id: 99 }, ADMIN);
            await expect(pedido).rejects.toThrow(ResourceNotFoundException);
        });

        it("recusa se outra pessoa ficou com o login", async () => {
            contas.push({ ...CONTA, id: 99 });
            const pedido = usuarioService.reativar({ id: 7 }, ADMIN);
            await expect(pedido).rejects.toThrow(new BusinessException("Login já está em uso"));
        });
    });

    describe("alterarTipo", () => {
        it("troca o tipo e desconecta a conta", async () => {
            const dto = { id: 7, tipo: TipoUsuarioEnum.TESTER };
            await usuarioService.alterarTipo(dto, ADMIN);

            expect(usuarioRepository.alterar).toHaveBeenCalledWith(dto, "UsuarioTipoAlteradoDto");
            expect(usuarioRepository.revogarTokens).toHaveBeenCalledWith(dto);
        });

        it("recusa rebaixar o último administrador e trocar o próprio tipo", async () => {
            contas = [1, 2].map((id) => ({ ...CONTA, id, tipo: TipoUsuarioEnum.ADMIN }));
            usuarioRepository.contar.mockResolvedValue(1);

            for (const id of [1, 2]) {
                const pedido = usuarioService.alterarTipo({ id, tipo: TipoUsuarioEnum.NORMAL }, ADMIN);
                await expect(pedido).rejects.toThrow(BusinessException);
            }
            expect(usuarioRepository.alterar).not.toHaveBeenCalled();
        });
    });

    describe("a senha", () => {
        const dto = { senhaAtual: "segredo123", novaSenha: "novosegredo456" };

        it("a própria pessoa troca, dizendo a atual", async () => {
            vi.mocked(bcrypt.compare).mockResolvedValue(true as never);
            await usuarioService.alterarSenha(dto, AGENTE);

            expect(bcrypt.compare).toHaveBeenCalledWith("segredo123", "hash atual");
            expect(usuarioRepository.alterar).toHaveBeenCalledWith(
                { id: 7, senha: "hash de novosegredo456" }, "UsuarioSenhaAlteradaDto",
            );
        });

        it("recusa a senha atual errada", async () => {
            vi.mocked(bcrypt.compare).mockResolvedValue(false as never);
            const pedido = usuarioService.alterarSenha(dto, AGENTE);

            await expect(pedido).rejects.toThrow(new BusinessException("Senha atual incorreta"));
            expect(usuarioRepository.alterar).not.toHaveBeenCalled();
        });

        it("a gestão troca a de outra pessoa e desconecta a conta", async () => {
            await usuarioService.resetarSenha({ id: 7, novaSenha: "novaSenha123" });

            expect(usuarioRepository.alterar).toHaveBeenCalledWith(
                { id: 7, senha: "hash de novaSenha123" }, "UsuarioSenhaResetadaDto",
            );
            expect(usuarioRepository.revogarTokens.mock.calls[0][0]).toMatchObject({ id: 7 });
        });
    });

    describe("impersonar", () => {
        it("entra com a conta e registra só os ids", async () => {
            sessaoTokenService.emitirSessao.mockReturnValue({ token: "token da conta" });

            expect(await usuarioService.impersonar({ id: 7 }, ADMIN)).toEqual({ token: "token da conta" });
            expect(sessaoTokenService.emitirSessao).toHaveBeenCalledWith(CONTA);
            expect(usuarioImpersonacaoRepository.registrar).toHaveBeenCalledWith({
                adminOrigemId: 1, usuarioAlvoId: 7,
            });
        });

        it("recusa a conta que não existe e a própria, sem token e sem registro", async () => {
            contas.push({ ...CONTA, id: 1 });

            await expect(usuarioService.impersonar({ id: 99 }, ADMIN)).rejects.toThrow(ResourceNotFoundException);
            await expect(usuarioService.impersonar({ id: 1 }, ADMIN)).rejects.toThrow(BusinessException);
            expect(sessaoTokenService.emitirSessao).not.toHaveBeenCalled();
            expect(usuarioImpersonacaoRepository.registrar).not.toHaveBeenCalled();
        });
    });
});
