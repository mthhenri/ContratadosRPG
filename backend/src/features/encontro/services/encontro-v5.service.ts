import { Injectable } from "@nestjs/common";
import type {
    CondicaoCombatenteDto,
    EncontroAvulsoDadosDto,
    EncontroAvulsoResistenciasDto,
    EncontroCombatenteCondicaoAtribuirDto,
    EncontroCombatenteLinhaDto,
    EncontroCombatenteResumoDto,
    EncontroCombatenteVidaAjustarDto,
    EncontroEmpateOrdenarDto,
    EncontroLinhaDto,
    EncontroTurnoAvancarDto,
    OrdemTurnoDto,
} from "@contratados-rpg/shared/dtos/encontro";
import {
    EncontroEventoTipoEnum, EncontroStatusEnum, NivelAmeacaEnum, TipoFichaEnum,
} from "@contratados-rpg/shared/enums";
import {
    empatamNaIniciativa, montarCondicaoEmCombate, passarTurnoCondicoes,
    type CondicaoEmCombateMontarDto,
} from "@contratados-rpg/shared/motores/v5/combate";
import { CondicaoEnum, MomentoTurnoEnum, TipoDanoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { CONDICOES } from "@contratados-rpg/shared/motores/v5/estado";
import { BusinessException, ResourceNotFoundException } from "../../../core/exceptions";
import { TransactionService } from "../../../database/transaction.service";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { FichaAgenteService } from "../../ficha-agente/services/ficha-agente.service";
import { montarCombatenteResumo } from "../mappers/encontro-combatente.mapper";
import { calcularOrdemRodada, ordenarPeloMotor } from "../encontro-ordem";
import { EncontroRepository } from "../repositories/encontro.repository";

const SEM_DADOS: EncontroAvulsoDadosDto = { destreza: 0, sentidos: 0, nivelAmeaca: null };
const MAXIMO_ATRIBUTO = 99;
const MAXIMO_CONTAGEM = 99;
const MAXIMO_RESISTENCIA = 999;

function ehInteiroAte(valor: unknown, minimo: number, maximo: number): boolean {
    return Number.isInteger(valor) && (valor as number) >= minimo && (valor as number) <= maximo;
}

/**
 * O que o combate da 5.0.0 faz diferente do da 4.1.4 (m15-05): o tempo passa no turno de cada um, e
 * não na virada da rodada, e as condições de um agente moram na ficha dele.
 *
 * Quem confere permissão e avisa a mesa continua sendo a `EncontroService`. Cada passagem segura o
 * combate no banco, para o Mestre e o jogador que passam a vez juntos não pularem ninguém.
 */
@Injectable()
export class EncontroV5Service {
    constructor(
        private readonly encontroRepositorio: EncontroRepository,
        private readonly fichaAgenteService: FichaAgenteService,
        private readonly transactionService: TransactionService,
    ) {}

    /** Começa na rodada 1, com a ordem gravada e o turno do primeiro aberto. */
    async iniciar(
        { id }: Pick<EncontroLinhaDto, "id">, usuarioAtivo: JwtPayload,
    ): Promise<EncontroLinhaDto> {
        return this.transactionService.execute(async () => {
            const parado = await this.segurar(id);
            // Quem pediu junto e chegou depois recebe o combate já começado.
            if (parado.status !== EncontroStatusEnum.MONTAGEM) return parado;
            await this.gravarOrdem(parado);
            const encontro = await this.encontroRepositorio.alterarStatus({
                id, status: EncontroStatusEnum.ATIVO, rodadaAtual: 1, turnoIndice: 0,
            });
            await this.registrarRodada(encontro);
            const combatentes = await this.listar(encontro);
            await this.limparTurnos(combatentes, usuarioAtivo);
            await this.passar(MomentoTurnoEnum.COMECO, encontro, combatentes, usuarioAtivo);
            return encontro;
        });
    }

    /**
     * Fecha o turno de quem age e abre o do próximo. `validar` confere, com o combate já segurado, se
     * a pessoa pode passar a vez. Se o combate já saiu do turno que ela via, nada muda.
     */
    async avancar(
        { id, turnoDe }: EncontroTurnoAvancarDto,
        validar: (encontro: EncontroLinhaDto, ordem: readonly OrdemTurnoDto[]) => Promise<void>,
        usuarioAtivo: JwtPayload,
    ): Promise<EncontroLinhaDto> {
        return this.transactionService.execute(async () => {
            const encontro = await this.segurarAtivo(id);
            const combatentes = await this.listar(encontro);
            const ordem = calcularOrdemRodada(encontro, combatentes);
            if (turnoDe && (turnoDe.rodada !== encontro.rodadaAtual
                || turnoDe.combatenteId !== ordem[encontro.turnoIndice]?.combatenteId)) {
                return encontro;
            }
            await validar(encontro, ordem);
            await this.passar(MomentoTurnoEnum.FIM, encontro, combatentes, usuarioAtivo);
            return this.abrirTurno(encontro, encontro.turnoIndice + 1, usuarioAtivo);
        });
    }

    /**
     * Volta a vez para quem agiu antes. Só a vez volta: o tempo que passou fica como a mesa viu, e
     * ele não passa de novo quando o combate voltar a este ponto.
     */
    async voltar(id: number, usuarioAtivo: JwtPayload): Promise<EncontroLinhaDto> {
        return this.transactionService.execute(async () => {
            const encontro = await this.segurarAtivo(id);
            const { rodadaAtual, turnoIndice } = encontro;
            if (rodadaAtual <= 1 && turnoIndice === 0) {
                throw new BusinessException(
                    "O combate já está no primeiro turno da primeira rodada",
                );
            }
            const combatentes = await this.listar(encontro);
            const ordem = calcularOrdemRodada(encontro, combatentes);
            await this.limparTurnos(combatentes, usuarioAtivo);
            const voltado = await this.encontroRepositorio.alterarTurno(turnoIndice > 0
                ? { id, rodadaAtual, turnoIndice: turnoIndice - 1 }
                : { id, rodadaAtual: rodadaAtual - 1, turnoIndice: Math.max(0, ordem.length - 1) });
            await this.passar(MomentoTurnoEnum.COMECO, voltado, combatentes, usuarioAtivo);
            return voltado;
        });
    }

    /** Ninguém continua no turno depois do combate. Dentro da transação que encerra a cena. */
    async encerrar(encontro: EncontroLinhaDto, usuarioAtivo: JwtPayload): Promise<void> {
        await this.limparTurnos(await this.listar(encontro), usuarioAtivo);
    }

    /**
     * Faz uma mudança que pode mexer na ordem, sem tirar a vez de quem está agindo. Se quem saiu do
     * combate é quem agia, começa o turno de quem vinha depois.
     */
    async reordenarDepois(
        { id }: Pick<EncontroLinhaDto, "id">, mudar: () => Promise<void>, usuarioAtivo: JwtPayload,
    ): Promise<EncontroLinhaDto> {
        return this.transactionService.execute(async () => {
            const encontro = await this.segurar(id);
            if (encontro.status !== EncontroStatusEnum.ATIVO) {
                await mudar();
                return encontro;
            }
            const listados = await this.listar(encontro);
            const antes = calcularOrdemRodada(encontro, listados);
            const daVez = antes[encontro.turnoIndice]?.combatenteId;
            await mudar();
            await this.gravarOrdem(encontro);
            const depois = calcularOrdemRodada(encontro, await this.listar(encontro));
            const indice = depois.findIndex(({ combatenteId }) => combatenteId === daVez);
            if (indice < 0) {
                await this.limparTurnos(
                    listados.filter(({ id: combatenteId }) => combatenteId === daVez),
                    usuarioAtivo,
                );
                return this.abrirTurno(encontro, encontro.turnoIndice, usuarioAtivo);
            }
            if (indice === encontro.turnoIndice) return encontro;
            return this.encontroRepositorio.alterarTurno({
                id, rodadaAtual: encontro.rodadaAtual, turnoIndice: indice,
            });
        });
    }

    /**
     * A ordem entre empatados, que a regra deixa para a mesa. Só entre eles: para o resto, o que muda
     * a ordem é o número da Iniciativa.
     */
    async ordenarEmpate(
        { encontroId, combatenteIds }: EncontroEmpateOrdenarDto, usuarioAtivo: JwtPayload,
    ): Promise<EncontroLinhaDto> {
        return this.reordenarDepois({ id: encontroId }, async () => {
            const porId = new Map(
                (await this.listar({ id: encontroId })).map((linha) => [linha.id, linha]),
            );
            const escolhidos = [...new Set(combatenteIds ?? [])].flatMap((id) => porId.get(id) ?? []);
            const [primeiro] = escolhidos;
            if (escolhidos.length < 2 || escolhidos.length !== combatenteIds.length
                || escolhidos.some((combatente) => combatente.iniciativa === null
                    || !this.empatam(primeiro, combatente))) {
                throw new BusinessException(
                    "Só dá para trocar a ordem de quem empatou na Iniciativa.",
                );
            }
            const posicoes = escolhidos.map(({ ordem }) => ordem).sort((a, b) => a - b);
            for (const [indice, { id }] of escolhidos.entries()) {
                await this.encontroRepositorio.alterarOrdem({ id, ordem: posicoes[indice] });
            }
        }, usuarioAtivo);
    }

    /** Dano ou cura num avulso. A Vida de um agente muda na ficha dele, com o que ela provoca. */
    async ajustarVida(
        dto: EncontroCombatenteVidaAjustarDto, encontro: EncontroLinhaDto,
    ): Promise<void> {
        await this.transactionService.execute(async () => {
            const { rodadaAtual } = await this.segurar(encontro.id);
            const linha = await this.recuperarAvulso(dto.id);
            const vidaMaxima = linha.vidaMaximaAvulso ?? 0;
            await this.encontroRepositorio.alterarVidaAvulso({
                id: linha.id,
                vidaAtualAvulso: Math.min(
                    vidaMaxima, Math.max(0, (linha.vidaAtualAvulso ?? 0) + dto.delta),
                ),
            });
            if (dto.condicaoDoDano) {
                await this.encontroRepositorio.alterarCondicoes({
                    id: linha.id,
                    condicoes: linha.condicoes.map((condicao) =>
                        (condicao.condicao === dto.condicaoDoDano
                            ? { ...condicao, rodadaDoDano: rodadaAtual } : condicao)),
                });
            }
        });
    }

    /** A condição do livro num avulso; repetir a mesma troca o tempo e os acúmulos. */
    async aplicarCondicao(dto: EncontroCombatenteCondicaoAtribuirDto): Promise<string> {
        const nova = this.montarCondicao(dto);
        const { condicoes, id } = await this.recuperarAvulso(dto.id);
        const antiga = condicoes.find(({ condicao }) => condicao === nova.condicao);
        await this.encontroRepositorio.alterarCondicoes({
            id,
            condicoes: [
                ...condicoes.filter((condicao) => condicao !== antiga),
                {
                    ...nova,
                    ...(antiga?.rodadaDoDano ? { rodadaDoDano: antiga.rodadaDoDano } : {}),
                },
            ],
        });
        return nova.nome;
    }

    /** Os números de um avulso e o Nível de Ameaça, conferidos; sem eles, zeros. */
    conferirDados(dados: EncontroAvulsoDadosDto | null | undefined): EncontroAvulsoDadosDto {
        const { destreza, nivelAmeaca, resistencias, sentidos } = dados ?? SEM_DADOS;
        const niveis: readonly (NivelAmeacaEnum | null)[] = [null, ...Object.values(NivelAmeacaEnum)];
        if (!ehInteiroAte(destreza, -MAXIMO_ATRIBUTO, MAXIMO_ATRIBUTO)
            || !ehInteiroAte(sentidos, -MAXIMO_ATRIBUTO, MAXIMO_ATRIBUTO)
            || !niveis.includes(nivelAmeaca ?? null)) {
            throw new BusinessException("Confira a Destreza, os Sentidos e o Nível de Ameaça");
        }
        return {
            destreza, sentidos, nivelAmeaca: nivelAmeaca ?? null,
            ...(resistencias && { resistencias: this.conferirResistencias(resistencias) }),
        };
    }

    private conferirResistencias(
        { dano, tipos }: EncontroAvulsoResistenciasDto,
    ): EncontroAvulsoResistenciasDto {
        const porTipo = Object.entries(tipos ?? {});
        if (!ehInteiroAte(dano, 0, MAXIMO_RESISTENCIA)
            || !porTipo.every(([tipo, valor]) => Object.hasOwn(TipoDanoEnum, tipo)
                && ehInteiroAte(valor, -MAXIMO_RESISTENCIA, MAXIMO_RESISTENCIA))) {
            throw new BusinessException("Confira as resistências");
        }
        return { dano, tipos: Object.fromEntries(porTipo.filter(([, valor]) => valor !== 0)) };
    }

    /** O combatente avulso, ou o aviso de que o resto muda na ficha do agente. */
    async recuperarAvulso(id: number): Promise<EncontroCombatenteLinhaDto> {
        const linha = await this.encontroRepositorio.recuperarCombatentePorId({ id });
        if (!linha) throw new ResourceNotFoundException("Combatente");
        if (linha.fichaId !== null) {
            throw new BusinessException("Este combatente tem ficha: a mudança é feita nela.");
        }
        return linha;
    }

    private montarCondicao(
        { acumulos, condicao, faces, rodadasRestantes }: EncontroCombatenteCondicaoAtribuirDto,
    ): CondicaoCombatenteDto {
        const contagens = [acumulos, faces, rodadasRestantes ?? undefined];
        if (!condicao || !Object.hasOwn(CONDICOES, condicao)
            || contagens.some((valor) =>
                valor !== undefined && !ehInteiroAte(valor, 1, MAXIMO_CONTAGEM))) {
            throw new BusinessException("Escolha uma condição do livro, com tempo e acúmulos de 1 a 99");
        }
        return montarCondicaoEmCombate({
            condicao: condicao as CondicaoEnum as CondicaoEmCombateMontarDto["condicao"],
            turnos: rodadasRestantes ?? undefined, acumulos, faces,
        });
    }

    /** Abre o turno da posição pedida; depois do último, começa a rodada seguinte. */
    private async abrirTurno(
        encontro: EncontroLinhaDto, indice: number, usuarioAtivo: JwtPayload,
    ): Promise<EncontroLinhaDto> {
        const combatentes = await this.listar(encontro);
        const { length: quantos } = calcularOrdemRodada(encontro, combatentes);
        if (quantos === 0) return encontro;
        const vira = indice >= quantos;
        const aberto = await this.encontroRepositorio.alterarTurno({
            id: encontro.id,
            rodadaAtual: encontro.rodadaAtual + (vira ? 1 : 0),
            turnoIndice: vira ? 0 : indice,
        });
        if (vira) await this.registrarRodada(aberto);
        await this.passar(MomentoTurnoEnum.COMECO, aberto, combatentes, usuarioAtivo);
        return aberto;
    }

    /** O tempo de quem está na vez: na ficha do agente, ou nas condições do avulso. */
    private async passar(
        momento: MomentoTurnoEnum,
        encontro: EncontroLinhaDto,
        combatentes: readonly EncontroCombatenteResumoDto[],
        usuarioAtivo: JwtPayload,
    ): Promise<void> {
        const daVez = calcularOrdemRodada(encontro, combatentes)[encontro.turnoIndice];
        const combatente = combatentes.find(({ id }) => id === daVez?.combatenteId);
        if (!combatente) return;
        const acabaram = combatente.fichaId === null
            ? await this.passarAvulso(momento, encontro, combatente)
            : await this.passarAgente(momento, encontro, combatente, usuarioAtivo);
        for (const nome of acabaram) {
            await this.encontroRepositorio.registrarEvento({
                encontroId: encontro.id,
                combatenteId: combatente.id,
                tipo: EncontroEventoTipoEnum.CONDICAO_EXPIRADA,
                rodada: encontro.rodadaAtual,
                turno: encontro.turnoIndice + 1,
                texto: `${nome} acabou em ${combatente.nome}`,
            });
        }
    }

    private async passarAgente(
        momento: MomentoTurnoEnum,
        { id, rodadaAtual }: EncontroLinhaDto,
        { fichaId, id: combatenteId, tipoFicha }: EncontroCombatenteResumoDto,
        usuarioAtivo: JwtPayload,
    ): Promise<readonly string[]> {
        if (fichaId === null || tipoFicha !== TipoFichaEnum.JOGADOR) return [];
        const acabaram = await this.fichaAgenteService.passarTurno({
            id: fichaId, momento, codigo: `combate:${id}:${rodadaAtual}:${combatenteId}:${momento}`,
        }, usuarioAtivo);
        return acabaram.map(({ condicao }) => CONDICOES[condicao].nome);
    }

    /**
     * As condições do avulso guardam a última rodada contada, para voltar a vez e passar de novo não
     * gastar dois turnos delas.
     */
    private async passarAvulso(
        momento: MomentoTurnoEnum,
        { rodadaAtual }: EncontroLinhaDto,
        { condicoes: antes, id }: EncontroCombatenteResumoDto,
    ): Promise<readonly string[]> {
        const aContar = antes.filter(({ rodadaContada = 0 }) => rodadaContada < rodadaAtual);
        if (momento === MomentoTurnoEnum.COMECO || aContar.length === 0) return [];
        const { condicoes, expiradas } = passarTurnoCondicoes(aContar);
        const contadas = new Map(condicoes.map((condicao) => [condicao.nome, condicao]));
        const acabaram = new Set(expiradas.map(({ nome }) => nome));
        await this.encontroRepositorio.alterarCondicoes({
            id,
            condicoes: antes.filter(({ nome }) => !acabaram.has(nome)).map((condicao) => {
                const contada = contadas.get(condicao.nome);
                return contada ? { ...contada, rodadaContada: rodadaAtual } : condicao;
            }),
        });
        return [...acabaram];
    }

    private async limparTurnos(
        combatentes: readonly EncontroCombatenteResumoDto[], usuarioAtivo: JwtPayload,
    ): Promise<void> {
        for (const { fichaId, tipoFicha } of combatentes) {
            if (fichaId === null || tipoFicha !== TipoFichaEnum.JOGADOR) continue;
            await this.fichaAgenteService.limparTurno({ id: fichaId }, usuarioAtivo);
        }
    }

    /** Grava a ordem do motor. Quem ainda não tem Iniciativa fica depois, na ordem em que entrou. */
    private async gravarOrdem(encontro: EncontroLinhaDto): Promise<void> {
        const combatentes = await this.listar(encontro);
        const naOrdem = ordenarPeloMotor(encontro, combatentes)
            .map(({ combatenteId }) => combatenteId);
        const semIniciativa = combatentes.filter(({ iniciativa }) => iniciativa === null)
            .map(({ id }) => id);
        const antes = new Map(combatentes.map(({ id, ordem }) => [id, ordem]));
        for (const [indice, id] of [...naOrdem, ...semIniciativa].entries()) {
            if (antes.get(id) === indice + 1) continue;
            await this.encontroRepositorio.alterarOrdem({ id, ordem: indice + 1 });
        }
    }

    private async registrarRodada({ id, rodadaAtual }: EncontroLinhaDto): Promise<void> {
        await this.encontroRepositorio.registrarEvento({
            encontroId: id,
            combatenteId: null,
            tipo: EncontroEventoTipoEnum.RODADA_INICIADA,
            rodada: rodadaAtual,
            turno: 1,
            texto: `Rodada ${rodadaAtual} iniciada`,
        });
    }

    private empatam(
        primeiro: EncontroCombatenteResumoDto, segundo: EncontroCombatenteResumoDto,
    ): boolean {
        const [um, outro] = [primeiro, segundo].map(({ destreza, id, iniciativa, tipoFicha }) => ({
            id: String(id), destreza, resultado: iniciativa ?? 0,
            ehJogador: tipoFicha === TipoFichaEnum.JOGADOR,
        }));
        return empatamNaIniciativa(um, outro);
    }

    private async listar(
        { id }: Pick<EncontroLinhaDto, "id">,
    ): Promise<readonly EncontroCombatenteResumoDto[]> {
        const linhas = await this.encontroRepositorio.listarCombatentes({ encontroId: id });
        return linhas.map(montarCombatenteResumo);
    }

    private async segurar(id: number): Promise<EncontroLinhaDto> {
        const encontro = await this.encontroRepositorio.recuperarPorIdParaAlterar({ id });
        if (!encontro) throw new ResourceNotFoundException("Encontro");
        return encontro;
    }

    private async segurarAtivo(id: number): Promise<EncontroLinhaDto> {
        const encontro = await this.segurar(id);
        if (encontro.status !== EncontroStatusEnum.ATIVO) {
            throw new BusinessException("O combate não está em andamento");
        }
        return encontro;
    }
}
