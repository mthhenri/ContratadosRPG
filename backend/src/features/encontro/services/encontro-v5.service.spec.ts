import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
    EncontroCombatenteLinhaDto, EncontroEventoInternoRegistrarDto, EncontroLinhaDto,
} from "@contratados-rpg/shared/dtos/encontro";
import {
    CadenciaEnum, CenaStatusEnum, EncontroStatusEnum, NivelAmeacaEnum, TipoFichaEnum, TipoMotorEnum,
    TipoUsuarioEnum,
} from "@contratados-rpg/shared/enums";
import { AtributoEnum, CondicaoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { criarFichaVazia, separarDados } from "@contratados-rpg/shared/motores/v5/gravacao";
import { BusinessException, UnauthorizedAccessException } from "../../../core/exceptions";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { EncontroV5Service } from "./encontro-v5.service";

const mestre: JwtPayload = {
    sub: 1, login: "mestre", tipo: TipoUsuarioEnum.TESTER, tokenVersao: 1,
};

function montarDados(destreza: number): EncontroCombatenteLinhaDto["fichaDados"] {
    const vazia = criarFichaVazia("Agente");
    const { atributos } = vazia.escolhas;
    return separarDados({
        ...vazia, escolhas: {
            ...vazia.escolhas, atributos: { ...atributos, [AtributoEnum.DESTREZA]: destreza },
        },
    }) as never;
}

function criarLinha(
    id: number, iniciativa: number | null, dto: Partial<EncontroCombatenteLinhaDto> = {},
): EncontroCombatenteLinhaDto {
    return {
        id, encontroId: 50, fichaId: null, nomeAvulso: `Inimigo ${id}`, iniciativa,
        cadencia: CadenciaEnum.SINGULAR, turnosPorRodada: 1, ordem: id, vidaMaximaAvulso: 30,
        vidaAtualAvulso: 20, condicoes: [], iniciativaFormulaCustom: null, fichaNome: null,
        fichaCor: null, fichaImagemUrl: null, fichaImagemFoco: null, tipoFicha: null,
        fichaDados: null, fichaOculta: null, fichaDonoNome: null, corAvulso: "#aa0000",
        imagemUrlAvulso: null, dadosAvulso: { destreza: 3, sentidos: 1, nivelAmeaca: null }, ...dto,
    };
}

function criarAgente(id: number, iniciativa: number, destreza = 3): EncontroCombatenteLinhaDto {
    return criarLinha(id, iniciativa, {
        fichaId: id * 10, fichaNome: `Agente ${id}`, tipoFicha: TipoFichaEnum.JOGADOR,
        fichaMotor: TipoMotorEnum.V5, fichaDados: montarDados(destreza), nomeAvulso: null,
        dadosAvulso: null, vidaMaximaAvulso: null, vidaAtualAvulso: null,
    });
}

const SANGRAMENTO = {
    nome: "Sangramento", condicao: CondicaoEnum.SANGRAMENTO, rodadasRestantes: 2,
    perdeTurno: false, acumulos: 2, faces: 6,
};

/** O combate da 5.0.0 com o banco em memória. Agentes 1 e 2; inimigos 3 e 4. */
describe("EncontroV5Service", () => {
    let encontro: EncontroLinhaDto;
    let linhas: EncontroCombatenteLinhaDto[];
    let eventos: EncontroEventoInternoRegistrarDto[];

    const trocar = (id: number, campos: Partial<EncontroCombatenteLinhaDto>) => {
        linhas = linhas.map((linha) => (linha.id === id ? { ...linha, ...campos } : linha));
        return Promise.resolve();
    };
    const posicionar = (campos: Partial<EncontroLinhaDto>) => {
        encontro = { ...encontro, ...campos };
        return Promise.resolve(encontro);
    };
    const repositorio = {
        recuperarPorIdParaAlterar: () => Promise.resolve(encontro),
        listarCombatentes: () =>
            Promise.resolve([...linhas].sort((a, b) => a.ordem - b.ordem || a.id - b.id)),
        recuperarCombatentePorId: ({ id }: { id: number }) =>
            Promise.resolve(linhas.find((linha) => linha.id === id) ?? null),
        alterarStatus: ({ status, rodadaAtual, turnoIndice }: EncontroLinhaDto) =>
            posicionar({ status, rodadaAtual, turnoIndice }),
        alterarTurno: ({ rodadaAtual, turnoIndice }: EncontroLinhaDto) =>
            posicionar({ rodadaAtual, turnoIndice }),
        alterarOrdem: ({ id, ordem }: { id: number; ordem: number }) => trocar(id, { ordem }),
        alterarCondicoes: ({ id, condicoes }: EncontroCombatenteLinhaDto) =>
            trocar(id, { condicoes }),
        alterarVidaAvulso: ({ id, vidaAtualAvulso }: EncontroCombatenteLinhaDto) =>
            trocar(id, { vidaAtualAvulso }),
        registrarEvento: (evento: EncontroEventoInternoRegistrarDto) => {
            eventos.push(evento);
            return Promise.resolve();
        },
    };
    const agentes = { passarTurno: vi.fn(), limparTurno: vi.fn() };
    const service = new EncontroV5Service(
        repositorio as never, agentes as never,
        { execute: (operacao: () => Promise<unknown>) => operacao() } as never,
    );
    const liberar = () => Promise.resolve();
    const avancar = () => service.avancar({ id: 50 }, liberar, mestre);
    const daVez = () => [...linhas].filter(({ iniciativa }) => iniciativa !== null)
        .sort((a, b) => a.ordem - b.ordem)[encontro.turnoIndice].id;
    const linha = (id: number) => linhas.find((atual) => atual.id === id)!;
    const passagens = () => agentes.passarTurno.mock.calls.map(
        ([{ id, momento }]: { id: number; momento: string }[]) => `${momento} ${id}`,
    );

    beforeEach(() => {
        vi.clearAllMocks();
        agentes.passarTurno.mockResolvedValue([]);
        eventos = [];
        encontro = {
            id: 50, campanhaId: 5, cenaId: 9, cenaStatus: CenaStatusEnum.ATIVA, nome: "Emboscada",
            status: EncontroStatusEnum.MONTAGEM, rodadaAtual: 0, turnoIndice: 0,
            motor: TipoMotorEnum.V5,
        };
        linhas = [criarAgente(1, 12), criarAgente(2, 9), criarLinha(3, 15), criarLinha(4, 9)];
    });

    it("começa pela maior Iniciativa e abre o turno de quem age primeiro", async () => {
        linhas = [criarAgente(1, 18), ...linhas.slice(1)];
        await service.iniciar(encontro, mestre);
        expect(encontro).toMatchObject({ status: "ATIVO", rodadaAtual: 1, turnoIndice: 0 });
        expect(linhas.map(({ id, ordem }) => [id, ordem])).toEqual([[1, 1], [2, 3], [3, 2], [4, 4]]);
        expect(agentes.limparTurno).toHaveBeenCalledTimes(2);
        expect(passagens()).toEqual(["COMECO 10"]);
        expect(eventos.map(({ texto }) => texto)).toEqual(["Rodada 1 iniciada"]);
    });

    it("passar a vez fecha o turno de um e abre o do outro, e a rodada vira no último", async () => {
        await service.iniciar(encontro, mestre);
        agentes.passarTurno.mockClear();
        const ordem = [daVez()];
        for (let passo = 0; passo < 4; passo += 1) {
            await avancar();
            ordem.push(daVez());
        }
        expect(ordem).toEqual([3, 1, 2, 4, 3]);
        expect(encontro.rodadaAtual).toBe(2);
        expect(passagens()).toEqual(["COMECO 10", "FIM 10", "COMECO 20", "FIM 20"]);
        expect(eventos.at(-1)?.texto).toBe("Rodada 2 iniciada");
    });

    it("dois avanços do mesmo turno passam a vez uma vez só", async () => {
        await service.iniciar(encontro, mestre);
        const pedido = { id: 50, turnoDe: { rodada: 1, combatenteId: 3 } };
        await service.avancar(pedido, liberar, mestre);
        const recusar = vi.fn(() => Promise.reject(new UnauthorizedAccessException()));
        await service.avancar(pedido, recusar, mestre);
        expect(daVez()).toBe(1);
        expect(recusar).not.toHaveBeenCalled();
        await expect(service.avancar({ id: 50 }, recusar, mestre))
            .rejects.toThrow(UnauthorizedAccessException);
        expect(daVez()).toBe(1);
    });

    it("a condição do inimigo perde um turno no fim do turno dele, e a que acaba avisa", async () => {
        linhas = linhas.map((atual) => (atual.id === 3
            ? { ...atual, condicoes: [SANGRAMENTO] } : atual));
        await service.iniciar(encontro, mestre);
        await avancar();
        expect(linha(3).condicoes).toMatchObject([{ rodadasRestantes: 1 }]);
        await service.voltar({ id: 50 }, mestre);
        await avancar();
        expect(linha(3).condicoes).toMatchObject([{ rodadasRestantes: 1 }]);
        for (let passo = 0; passo < 4; passo += 1) await avancar();
        expect(linha(3).condicoes).toEqual([]);
        expect(eventos.at(-1)).toMatchObject({
            combatenteId: 3, rodada: 2, turno: 1, texto: "Sangramento acabou em Inimigo 3",
        });
    });

    it("a condição que acaba na ficha do agente entra no registro com o nome dela", async () => {
        linhas = [criarAgente(1, 18), ...linhas.slice(1)];
        await service.iniciar(encontro, mestre);
        agentes.passarTurno.mockResolvedValueOnce([{ id: "a", condicao: CondicaoEnum.LENTO }]);
        await avancar();
        expect(eventos.at(-1)).toMatchObject({
            combatenteId: 1, texto: "Lento acabou em Agente 1",
        });
    });

    it("voltar devolve a vez, tira a marca de todos, e repete o código do turno", async () => {
        await service.iniciar(encontro, mestre);
        await avancar();
        await avancar();
        agentes.passarTurno.mockClear();
        agentes.limparTurno.mockClear();
        await service.voltar({ id: 50 }, mestre);
        expect(daVez()).toBe(1);
        expect(agentes.limparTurno).toHaveBeenCalledTimes(2);
        expect(agentes.passarTurno).toHaveBeenCalledWith(
            { id: 10, momento: "COMECO", codigo: "combate:50:1:1:COMECO" }, mestre,
        );
        await service.voltar({ id: 50 }, mestre);
        await expect(service.voltar({ id: 50 }, mestre)).rejects.toThrow(BusinessException);
    });

    it("mudar a Iniciativa no meio não tira a vez de quem está agindo", async () => {
        await service.iniciar(encontro, mestre);
        await avancar();
        await service.reordenarDepois(encontro, () => trocar(4, { iniciativa: 30 }), mestre);
        expect(daVez()).toBe(1);
        expect(encontro.turnoIndice).toBe(2);
    });

    it("a Destreza que cai no meio da rodada não muda a ordem gravada", async () => {
        await service.iniciar(encontro, mestre);
        await avancar();
        await trocar(1, { fichaDados: montarDados(0) });
        await avancar();
        expect(daVez()).toBe(2);
    });

    it("tirar quem está agindo abre o turno de quem vinha depois", async () => {
        await service.iniciar(encontro, mestre);
        agentes.passarTurno.mockClear();
        await service.reordenarDepois(encontro, () => {
            linhas = linhas.filter(({ id }) => id !== 3);
            return Promise.resolve();
        }, mestre);
        expect(daVez()).toBe(1);
        expect(passagens()).toEqual(["COMECO 10"]);
    });

    it("a mesa só troca a ordem de quem empatou", async () => {
        linhas = [criarAgente(1, 9), criarAgente(2, 9), criarLinha(3, 9), criarLinha(4, 9)];
        await service.ordenarEmpate({ encontroId: 50, combatenteIds: [2, 1] }, mestre);
        await service.iniciar(encontro, mestre);
        expect([1, 2, 3, 4].map((id) => linha(id).ordem)).toEqual([2, 1, 3, 4]);
        for (const combatenteIds of [[1, 3], [1], [1, 1], [1, 99]]) {
            await expect(service.ordenarEmpate({ encontroId: 50, combatenteIds }, mestre))
                .rejects.toThrow(BusinessException);
        }
    });

    it("o dano desconta do que o banco tem agora, sem passar dos limites da Vida", async () => {
        const ajustar = (delta: number, condicaoDoDano?: string) =>
            service.ajustarVida({ id: 3, delta, origemTexto: null, condicaoDoDano }, encontro);
        await trocar(3, { condicoes: [SANGRAMENTO] });
        await posicionar({ rodadaAtual: 2 });
        await ajustar(-7, CondicaoEnum.SANGRAMENTO);
        expect(linha(3)).toMatchObject({ vidaAtualAvulso: 13, condicoes: [{ rodadaDoDano: 2 }] });
        await ajustar(-50);
        expect(linha(3).vidaAtualAvulso).toBe(0);
        await ajustar(99);
        expect(linha(3).vidaAtualAvulso).toBe(30);
        await expect(service.ajustarVida({ id: 1, delta: -1, origemTexto: null }, encontro))
            .rejects.toThrow(BusinessException);
    });

    it("aplica no inimigo a condição do livro, e a repetida troca o tempo", async () => {
        const aplicar = (campos: object) => service.aplicarCondicao({
            id: 3, nome: "", perdeTurno: false, rodadasRestantes: 3,
            condicao: CondicaoEnum.SANGRAMENTO, ...campos,
        });
        expect(await aplicar({ acumulos: 1, faces: 8 })).toBe("Sangramento");
        await aplicar({ acumulos: 2, faces: 8 });
        expect(linha(3).condicoes).toEqual([
            { ...SANGRAMENTO, rodadasRestantes: 3, faces: 8 },
        ]);
        for (const campos of [
            { condicao: "INVENTADA" }, { condicao: undefined }, { rodadasRestantes: 0 },
            { acumulos: 1.5 }, { id: 1 },
        ]) {
            await expect(aplicar(campos)).rejects.toThrow(BusinessException);
        }
    });

    it("confere Destreza, Sentidos e Nível de Ameaça do inimigo", () => {
        const dados = { destreza: 4, sentidos: 2, nivelAmeaca: NivelAmeacaEnum.MEDIA };
        expect(service.conferirDados({ dados })).toEqual(dados);
        expect(service.conferirDados({ dados: null }))
            .toEqual({ destreza: 0, sentidos: 0, nivelAmeaca: null });
        for (const errado of [{ destreza: 1.5 }, { sentidos: "2" }, { nivelAmeaca: "ENORME" }]) {
            expect(() => service.conferirDados({ dados: { ...dados, ...errado } } as never))
                .toThrow(BusinessException);
        }
    });

    it("guarda as resistências e as Fraquezas do inimigo, sem as zeradas", () => {
        const dados = { destreza: 4, sentidos: 2, nivelAmeaca: null };
        const conferir = (dano: unknown, tipos: unknown) =>
            service.conferirDados({ dados: { ...dados, resistencias: { dano, tipos } } } as never);
        expect(conferir(3, { FISICO: 2, QUIMICO: -5, MENTAL: 0 }))
            .toEqual({ ...dados, resistencias: { dano: 3, tipos: { FISICO: 2, QUIMICO: -5 } } });
        for (const [dano, tipos] of [[-1, {}], [1.5, {}], [0, { GERAL: 2 }], [0, { FISICO: "2" }]]) {
            expect(() => conferir(dano, tipos)).toThrow(BusinessException);
        }
    });
});
