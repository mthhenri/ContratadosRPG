import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FichaJogadorDadosDto, FichaRecuperadaDto } from "@contratados-rpg/shared/dtos/ficha";
import {
    TipoCampanhaMembroPapelEnum,
    TipoFichaEnum,
    TipoMotorEnum,
    TipoUsuarioEnum,
} from "@contratados-rpg/shared/enums";
import { BusinessException, UnauthorizedAccessException } from "../../../core/exceptions";
import { contextoMotor } from "../../../core/motor";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { FichaService } from "./ficha.service";

const { V4, V5 } = TipoMotorEnum;
const { MESTRE, JOGADOR, ESPECTADOR } = TipoCampanhaMembroPapelEnum;
const CAMPANHA = 3;
const OUTRA_CAMPANHA = 4;

function criarUsuario(sub: number, tipo = TipoUsuarioEnum.NORMAL): JwtPayload {
    return { sub, login: `agente.${sub}`, tipo, tokenVersao: 1 };
}

/** Recusas por versão das regras (m12-07). As contas e permissões estão em `ficha.service.spec.ts`. */
describe("FichaService: versão das regras", () => {
    const dono = criarUsuario(10);
    const estranho = criarUsuario(99);

    const escritas = {
        criarFicha: vi.fn(), alterarFicha: vi.fn(), alterarVitalidade: vi.fn(),
        alterarVitalidadeCriatura: vi.fn(), alterarVitalidadeNpc: vi.fn(), alterarImagem: vi.fn(),
        alterarInventario: vi.fn(), excluirFicha: vi.fn(), atribuirCampanha: vi.fn(),
    };
    const leituras = {
        recuperarPorId: vi.fn(), listarPorCampanha: vi.fn(), recuperarAcesso: vi.fn(),
        listarPorUsuario: vi.fn(), avaliarAcessoMotor: vi.fn(),
    };
    const armazenamento = { saveImage: vi.fn(), deleteImage: vi.fn() };
    const campanhas = {
        recuperarMembro: vi.fn(), contarCampanhasComoMestre: vi.fn(),
        recuperarInventario: vi.fn(), alterarInventario: vi.fn(),
    };
    const campanhaService = {
        validarAcessoInventario: vi.fn(),
        ehEspectador: ({ papel }: { papel: TipoCampanhaMembroPapelEnum }) => papel === ESPECTADOR,
        ehJogador: ({ papel }: { papel: TipoCampanhaMembroPapelEnum }) => papel === JOGADOR,
        ehMestre: ({ papel }: { papel: TipoCampanhaMembroPapelEnum }) => papel === MESTRE,
    };
    // Aceita qualquer emissão: nenhuma recusa pode chegar a emitir.
    const emissao = vi.fn();
    const gateway = new Proxy({}, { get: () => emissao });
    let service: FichaService;

    function criarFicha(motor: TipoMotorEnum, tipo = TipoFichaEnum.JOGADOR): FichaRecuperadaDto {
        return {
            id: 5, campanhaId: CAMPANHA, usuarioId: dono.sub, nome: "Agente", cor: null,
            imagemUrl: null, imagemFoco: null, oculta: false, tipo, motor,
            dados: {} as FichaJogadorDadosDto,
        };
    }

    /** O aviso da recusa. Falha se a operação passar ou for recusada por outro motivo. */
    async function avisoDe(operacao: Promise<unknown>): Promise<string> {
        const erro: unknown = await operacao.then(() => null, (motivo: unknown) => motivo);
        expect(erro).toBeInstanceOf(BusinessException);
        return ((erro as BusinessException).getResponse() as { mensagem: string }).mensagem;
    }

    function esperarNadaGravado(): void {
        for (const escrita of [...Object.values(escritas), ...Object.values(armazenamento)]) {
            expect(escrita).not.toHaveBeenCalled();
        }
        expect(campanhas.alterarInventario).not.toHaveBeenCalled();
        expect(emissao).not.toHaveBeenCalled();
    }

    beforeEach(() => {
        vi.resetAllMocks();
        campanhas.recuperarMembro.mockImplementation(
            ({ campanhaId, usuarioId }: { campanhaId: number; usuarioId: number }) =>
                Promise.resolve(usuarioId === dono.sub
                    ? { papel: MESTRE, motor: campanhaId === CAMPANHA ? V4 : V5 }
                    : null),
        );
        campanhas.contarCampanhasComoMestre.mockResolvedValue(1);
        leituras.avaliarAcessoMotor.mockResolvedValue(true);
        service = new FichaService(
            { ...escritas, ...leituras } as never, campanhas as never, campanhaService as never,
            gateway as never, armazenamento as never,
            { execute: (operacao: () => Promise<unknown>) => operacao() } as never,
        );
    });

    const { JOGADOR: AGENTE, CRIATURA, NPC } = TipoFichaEnum;
    const id = 5;
    const dados = {} as never;
    const arquivo = { conteudo: Buffer.from("x"), mimetype: "image/png", tamanho: 1 };
    const operacoes: [string, TipoFichaEnum, (usuario: JwtPayload) => Promise<unknown>][] = [
        ["alterarFicha", AGENTE, (u) => service.alterarFicha({ id, nome: "x", dados }, u)],
        ["alterarFichaCriatura", CRIATURA,
            (u) => service.alterarFichaCriatura({ id, nome: "x", dados }, u)],
        ["alterarFichaNpc", NPC, (u) => service.alterarFichaNpc({ id, nome: "x", dados }, u)],
        ["alterarVitalidade", AGENTE,
            (u) => service.alterarVitalidade({ id, estado: { vidaAtual: 1 } }, u)],
        ["alterarVitalidadeCriatura", CRIATURA,
            (u) => service.alterarVitalidadeCriatura({ id, vidaAtual: 1 }, u)],
        ["alterarVitalidadeNpc", NPC, (u) => service.alterarVitalidadeNpc({ id, vidaAtual: 1 }, u)],
        ["alterarImagem", AGENTE, (u) => service.alterarImagem({ id, arquivo }, u)],
        ["excluirImagem", AGENTE, (u) => service.excluirImagem({ id }, u)],
        ["excluirFicha", AGENTE, (u) => service.excluirFicha({ id }, u)],
        ["duplicarFicha", AGENTE, (u) => service.duplicarFicha({ id }, u)],
        ["atribuirCampanha", AGENTE, (u) => service.atribuirCampanha({ id, campanhaId: null }, u)],
        ["pegarItemInventario", AGENTE,
            (u) => service.pegarItemInventario({ fichaId: id, campanhaItemId: "a" }, u)],
        ["mandarItemInventarioParaBase", AGENTE,
            (u) => service.mandarItemInventarioParaBase({ fichaId: id, indice: 0 }, u)],
    ];

    describe.each(operacoes)("%s", (_nome, tipo, operar) => {
        it.each([
            { ficha: V5, site: V4, versao: "5.0.0" },
            { ficha: V4, site: V5, versao: "4.1.4" },
        ])("recusa ficha $ficha pelo site $site", async ({ ficha, site, versao }) => {
            leituras.recuperarPorId.mockResolvedValue(criarFicha(ficha, tipo));
            const aviso = await contextoMotor.run(site, () => avisoDe(operar(dono)));
            expect(aviso)
                .toBe(`Esta ficha é das regras ${versao}. Abra o site dessa versão para alterá-la.`);
            esperarNadaGravado();
        });

        it("não conta a versão a quem não pode editar", async () => {
            leituras.recuperarPorId.mockResolvedValue(criarFicha(V5, tipo));
            await expect(operar(estranho)).rejects.toThrow(UnauthorizedAccessException);
            esperarNadaGravado();
        });
    });

    const criacoes: [string, (campanhaId: number | null, u: JwtPayload) => Promise<unknown>][] = [
        ["criarFicha", (campanhaId, u) =>
            service.criarFicha({ campanhaId: campanhaId ?? undefined, nome: "x", dados }, u)],
        ["criarFichaCriatura", (campanhaId, u) =>
            service.criarFichaCriatura({ campanhaId, nome: "x", dados }, u)],
        ["criarFichaNpc", (campanhaId, u) =>
            service.criarFichaNpc({ campanhaId, nome: "x", dados }, u)],
    ];

    describe.each(criacoes)("%s", (_nome, criar) => {
        it("recusa criar em campanha de outra versão", async () => {
            expect(await avisoDe(criar(OUTRA_CAMPANHA, dono)))
                .toContain("Esta campanha é das regras 5.0.0 e não aceita ficha das regras 4.1.4.");
            esperarNadaGravado();
        });

        it("recusa criar com a 5.0.0, com e sem campanha", async () => {
            for (const campanhaId of [OUTRA_CAMPANHA, null]) {
                expect(await contextoMotor.run(V5, () => avisoDe(criar(campanhaId, dono))))
                    .toContain("Ainda não é possível criar com as regras 5.0.0.");
            }
            esperarNadaGravado();
        });

        it("não conta a versão da campanha a quem não é dela", async () => {
            await expect(criar(OUTRA_CAMPANHA, estranho)).rejects.toThrow(UnauthorizedAccessException);
        });
    });

    it.each([AGENTE, CRIATURA, NPC])("recusa mover %s para campanha de outra versão", async (tipo) => {
        leituras.recuperarPorId.mockResolvedValue(criarFicha(V4, tipo));
        expect(await avisoDe(service.atribuirCampanha({ id, campanhaId: OUTRA_CAMPANHA }, dono)))
            .toContain("Esta campanha é das regras 5.0.0");
        esperarNadaGravado();
    });

    it("recusa duplicar uma 5.0.0 até a criação ser liberada", async () => {
        for (const tipo of [AGENTE, CRIATURA, NPC]) {
            leituras.recuperarPorId.mockResolvedValue(criarFicha(V5, tipo));
            expect(await contextoMotor.run(V5, () => avisoDe(service.duplicarFicha({ id }, dono))))
                .toContain("Ainda não é possível criar com as regras 5.0.0.");
        }
        esperarNadaGravado();
    });

    it("recusa importar arquivo de outra versão ou de versão desconhecida", async () => {
        const admin = criarUsuario(1, TipoUsuarioEnum.ADMIN);
        const importar = (motor?: string): Promise<unknown> => service.importarFicha({
            ficha: { formato: "contratados-rpg.ficha", versao: 1, tipo: CRIATURA, nome: "x", motor, dados },
        } as never, admin);
        expect(await avisoDe(importar(V5))).toContain("Este arquivo é de uma ficha das regras 5.0.0.");
        expect(await avisoDe(importar("V9"))).toContain("versão não suportada");
        expect(await contextoMotor.run(V5, () => avisoDe(importar())))
            .toContain("Este arquivo é de uma ficha das regras 4.1.4.");
        expect(await contextoMotor.run(V5, () => avisoDe(importar(V5))))
            .toContain("Ainda não é possível criar com as regras 5.0.0.");
        esperarNadaGravado();
    });

    it("lê a ficha de qualquer versão, pelos dois lados, com a marca", async () => {
        for (const motor of [V4, V5]) {
            leituras.recuperarPorId.mockResolvedValue(criarFicha(motor));
            for (const site of [V4, V5]) {
                expect(await contextoMotor.run(site, () => service.recuperarFicha({ id }, dono)))
                    .toMatchObject({ motor });
            }
        }
    });

    it("nem o site da 5.0.0 lê ou grava a ficha dela de uma vez só (m13-05)", async () => {
        leituras.recuperarPorId.mockResolvedValue(criarFicha(V5));
        const inteiras: (() => Promise<unknown>)[] = [
            () => service.recuperarFichaInteira({ id }, dono),
            () => service.alterarFicha({ id, nome: "x", dados }, dono),
            () => service.alterarVitalidade({ id, estado: { vidaAtual: 1 } }, dono),
            () => service.pegarItemInventario({ fichaId: id, campanhaItemId: "a" }, dono),
            () => service.mandarItemInventarioParaBase({ fichaId: id, indice: 0 }, dono),
        ];
        for (const operar of inteiras) {
            expect(await contextoMotor.run(V5, () => avisoDe(operar())))
                .toBe("Esta ficha é das regras 5.0.0. Abra o site dessa versão para usá-la.");
        }
        esperarNadaGravado();
        leituras.recuperarPorId.mockResolvedValue(criarFicha(V4));
        await expect(service.recuperarFichaInteira({ id }, dono)).resolves.toMatchObject({ id });
    });

    it("as médias usam o motor da campanha", async () => {
        leituras.listarPorCampanha.mockResolvedValue([]);
        await expect(service.calcularMediasEsquadrao({ campanhaId: CAMPANHA }, dono)).resolves.toBeDefined();
        expect(await avisoDe(service.calcularMediasEsquadrao({ campanhaId: OUTRA_CAMPANHA }, dono)))
            .toContain("As médias do esquadrão ainda não existem nas regras 5.0.0");
    });

    describe("trava da 5.0.0 (m13-03)", () => {
        beforeEach(() => leituras.avaliarAcessoMotor.mockResolvedValue(false));

        it.each(operacoes)("%s: nem o dono passa sem ser tester", async (_nome, tipo, operar) => {
            leituras.recuperarPorId.mockResolvedValue(criarFicha(V5, tipo));
            await expect(operar(dono)).rejects.toThrow();
            esperarNadaGravado();
        });

        it("recusa abrir, em qualquer um dos sites, e pergunta ao banco pela ficha e a pessoa", async () => {
            leituras.recuperarPorId.mockResolvedValue(criarFicha(V5));
            for (const site of [V4, V5]) {
                await expect(contextoMotor.run(site, () => service.recuperarFicha({ id }, dono)))
                    .rejects.toThrow(UnauthorizedAccessException);
            }
            await expect(service.listarAcessos({ fichaId: id }, dono))
                .rejects.toThrow(UnauthorizedAccessException);
            expect(leituras.avaliarAcessoMotor)
                .toHaveBeenCalledWith({ fichaId: id, usuarioId: dono.sub });
        });

        it("não consulta nada a mais para uma ficha da 4.1.4", async () => {
            leituras.recuperarPorId.mockResolvedValue(criarFicha(V4));
            await expect(service.recuperarFicha({ id }, dono)).resolves.toMatchObject({ id });
            expect(leituras.avaliarAcessoMotor).not.toHaveBeenCalled();
        });
    });

    describe("listas com ficha 5.0.0 (m13-03)", () => {
        const dadosMotor = {
            escolhas: {
                formacao: { classe: "COMBATENTE", arquetipo: "VANGUARDA" }, nivel: 7,
                atributos: {
                    DESTREZA: 6, INTELECTO: 1, FORCA: 1, MEDICINA: 1, LUTA: 1, PONTARIA: 1,
                    SENTIDOS: 1, VIGOR: 4, VONTADE: 1, SOCIAL: 1,
                },
                personalidade: { palavra: "Calmo", habilidade: "", estagios: [] },
                itens: [{
                    id: "colete", item: "COLETE_TATICO", quantidade: 1,
                    modificacoes: { AJUSTADA: 2 }, emUso: true,
                }],
            },
            estado: { vidaAtual: 500, energiaAtual: 12, prestigio: 9 },
        };
        const linha = {
            id: 7, campanhaId: null, campanhaNome: null, usuarioId: 10, nome: "Agente", cor: null,
            imagemUrl: null, tipo: AGENTE, motor: V5, dadosMotor,
        };

        it("pede ao banco só a versão do site", async () => {
            leituras.listarPorUsuario.mockResolvedValue([]);
            await contextoMotor.run(V5, () => service.listarAcervo({ usuarioId: 10 }));
            expect(leituras.listarPorUsuario).toHaveBeenCalledWith({ usuarioId: 10, motor: V5 });
        });

        it("resume o agente pelo motor da 5.0.0, sem devolver o documento", async () => {
            leituras.listarPorUsuario.mockResolvedValue([linha]);
            const [resumo] = await contextoMotor.run(V5, () => service.listarAcervo({ usuarioId: 10 }));
            expect(resumo).toEqual({
                id: 7, campanhaId: null, campanhaNome: null, usuarioId: 10, nome: "Agente", cor: null,
                imagemUrl: null, tipo: AGENTE, motor: V5, classe: "COMBATENTE", arquetipo: "VANGUARDA",
                nivel: 7, vidaAtual: 104, vidaMaxima: 104, energiaAtual: 12, energiaMaxima: 50,
                defesa: 18, esquiva: 24, bloqueio: 22, morrendo: false, machucado: false,
                inconsciente: false, sobrecarregado: false, prestigio: 9, personalidade: "Calmo",
                origemNome: null,
            });
        });

        it("criatura e NPC, ainda sem conta, não derrubam a lista", async () => {
            leituras.listarPorCampanha.mockResolvedValue([
                linha, { ...linha, id: 8, tipo: CRIATURA }, { ...linha, id: 9, tipo: NPC },
            ]);
            const fichas = await service.listarFichas({ campanhaId: OUTRA_CAMPANHA }, dono);
            expect(fichas.map((ficha) => [ficha.id, ficha.vidaMaxima]))
                .toEqual([[7, 104], [8, undefined], [9, undefined]]);
        });
    });
});
