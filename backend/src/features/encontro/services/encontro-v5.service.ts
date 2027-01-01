import { Injectable } from "@nestjs/common";
import type {
    CondicaoCombatenteDto,
    EncontroAlteracaoRecuperarDto,
    EncontroAvancoValidarDto,
    EncontroAvulsoDadosDto,
    EncontroAvulsoResistenciasDto,
    EncontroCombatenteCondicaoAtribuirDto,
    EncontroCombatenteDadosConferirDto,
    EncontroCombatenteInternoAlterarCondicoesDto,
    EncontroCombatenteInternoAlterarVidaAvulsoDto,
    EncontroCombatenteLinhaDto,
    EncontroCombatenteOrdemInternoAlterarDto,
    EncontroCombatenteRecuperarDto,
    EncontroCombatenteResumoDto,
    EncontroCombatentesListarDto,
    EncontroCombatenteTempoPassarDto,
    EncontroCombatenteVidaAjustarDto,
    EncontroEmpateOrdenarDto,
    EncontroEventoInternoRegistrarDto,
    EncontroIniciarDto,
    EncontroInternoAlterarStatusDto,
    EncontroInternoAlterarTurnoDto,
    EncontroLinhaDto,
    EncontroOrdemRefazerDto,
    EncontroTempoPassarDto,
    EncontroTurnoAbrirDto,
    EncontroTurnoAvancarDto,
    EncontroTurnoVoltarDto,
    OrdemTurnoDto,
} from "@contratados-rpg/shared/dtos/encontro";
import type {
    FichaAgenteTurnoLimparDto,
    FichaAgenteTurnoPassarDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import {
    EncontroEventoTipoEnum,
    EncontroStatusEnum,
    NivelAmeacaEnum,
    TipoFichaEnum,
} from "@contratados-rpg/shared/enums";
import {
    empatamNaIniciativa,
    montarCondicaoEmCombate,
    passarTurnoCondicoes,
    type CondicaoEmCombateMontarDto,
} from "@contratados-rpg/shared/motores/v5/combate";
import { CondicaoEnum, MomentoTurnoEnum, TipoDanoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { CONDICOES } from "@contratados-rpg/shared/motores/v5/estado";
import { BusinessException, ResourceNotFoundException } from "../../../core/exceptions";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { TransactionService } from "../../../database/transaction.service";
import { Transactional } from "../../../database/transactional.decorator";
import { FichaAgenteService } from "../../ficha-agente/services/ficha-agente.service";
import { calcularOrdemRodada, ordenarPeloMotor } from "../encontro-ordem";
import { montarCombatentesResumo } from "../mappers/encontro-combatente.mapper";
import { EncontroRepository } from "../repositories/encontro.repository";

const NOME_ENCONTRO = "Encontro";
const NOME_COMBATENTE = "Combatente";
const MAXIMO_ATRIBUTO = 99;
const MAXIMO_CONTAGEM = 99;
const MAXIMO_RESISTENCIA = 999;
const FORA_DA_ORDEM = -1;
const SEM_DADOS: EncontroAvulsoDadosDto = {
    destreza: 0,
    sentidos: 0,
    nivelAmeaca: null,
};

/** Confere, com o combate já segurado, se a pessoa pode passar a vez. */
type ValidarPassagem = (dto: EncontroAvancoValidarDto, usuarioAtivo: JwtPayload) => Promise<void>;

/** Uma mudança no combate que pode mexer na ordem. */
type MudarOrdem = () => Promise<void>;

function ehInteiroAte(valor: unknown, minimo: number, maximo: number): boolean {
    const dentro = Number.isInteger(valor) && (valor as number) >= minimo && (valor as number) <= maximo;

    return dentro;
}

/** As resistências de um avulso, conferidas; o tipo sem valor não é guardado. */
function conferirResistencias(resistencias: EncontroAvulsoResistenciasDto): EncontroAvulsoResistenciasDto {
    // Cada valor, geral e por tipo, dentro do limite; só a por tipo aceita negativo.
    const porTipo = Object.entries(resistencias.tipos ?? {});
    let validas = ehInteiroAte(resistencias.dano, 0, MAXIMO_RESISTENCIA);

    for (const [tipo, valor] of porTipo) {
        validas =
            validas &&
            Object.hasOwn(TipoDanoEnum, tipo) &&
            ehInteiroAte(valor, -MAXIMO_RESISTENCIA, MAXIMO_RESISTENCIA);
    }

    if (!validas) {
        throw new BusinessException("Confira as resistências");
    }

    // O tipo zerado não é guardado.
    const tipos: Record<string, number> = {};

    for (const [tipo, valor] of porTipo) {
        if (valor !== 0) {
            tipos[tipo] = valor;
        }
    }

    const conferidas: EncontroAvulsoResistenciasDto = {
        dano: resistencias.dano,
        tipos: tipos,
    };

    return conferidas;
}

/** A condição do livro pedida, com o tempo e os acúmulos conferidos. */
function montarCondicao(dto: EncontroCombatenteCondicaoAtribuirDto): CondicaoCombatenteDto {
    // A condição existe no livro, e o tempo e os acúmulos estão no limite.
    const contagens = [dto.acumulos, dto.faces, dto.rodadasRestantes ?? undefined];
    let valida = Boolean(dto.condicao) && Object.hasOwn(CONDICOES, dto.condicao ?? "");

    for (const valor of contagens) {
        valida = valida && (valor === undefined || ehInteiroAte(valor, 1, MAXIMO_CONTAGEM));
    }

    if (!valida) {
        throw new BusinessException("Escolha uma condição do livro, com tempo e acúmulos de 1 a 99");
    }

    // A condição como o motor da 5.0.0 a monta.
    const condicaoEmCombateMontarDto: CondicaoEmCombateMontarDto = {
        condicao: dto.condicao as CondicaoEnum as CondicaoEmCombateMontarDto["condicao"],
        turnos: dto.rodadasRestantes ?? undefined,
        acumulos: dto.acumulos,
        faces: dto.faces,
    };
    const condicao = montarCondicaoEmCombate(condicaoEmCombateMontarDto);

    return condicao;
}

/** O combatente de um id, se ele está no combate. */
function acharCombatente(
    combatentes: readonly EncontroCombatenteResumoDto[],
    combatenteId: number | undefined,
): EncontroCombatenteResumoDto | undefined {
    for (const combatente of combatentes) {
        if (combatente.id === combatenteId) {
            return combatente;
        }
    }

    return undefined;
}

/** A posição do combatente na ordem, ou -1 se ele saiu dela. */
function posicaoNaOrdem(ordem: readonly OrdemTurnoDto[], combatenteId: number | undefined): number {
    for (let indice = 0; indice < ordem.length; indice += 1) {
        if (ordem[indice].combatenteId === combatenteId) {
            return indice;
        }
    }

    return FORA_DA_ORDEM;
}

function compararNumeros(primeiro: number, segundo: number): number {
    const diferenca = primeiro - segundo;

    return diferenca;
}

/** Se dois combatentes empataram na Iniciativa, pela regra da 5.0.0. */
function empatam(primeiro: EncontroCombatenteResumoDto, segundo: EncontroCombatenteResumoDto): boolean {
    const um = {
        id: String(primeiro.id),
        destreza: primeiro.destreza,
        resultado: primeiro.iniciativa ?? 0,
        ehJogador: primeiro.tipoFicha === TipoFichaEnum.JOGADOR,
    };
    const outro = {
        id: String(segundo.id),
        destreza: segundo.destreza,
        resultado: segundo.iniciativa ?? 0,
        ehJogador: segundo.tipoFicha === TipoFichaEnum.JOGADOR,
    };
    const empate = empatamNaIniciativa(um, outro);

    return empate;
}

/** A condição que a mesma já tinha no combatente, se tinha. */
function condicaoIgual(
    condicoes: readonly CondicaoCombatenteDto[],
    nova: CondicaoCombatenteDto,
): CondicaoCombatenteDto | undefined {
    for (const condicao of condicoes) {
        if (condicao.condicao === nova.condicao) {
            return condicao;
        }
    }

    return undefined;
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
        private readonly encontroRepository: EncontroRepository,
        private readonly fichaAgenteService: FichaAgenteService,
        private readonly transactionService: TransactionService,
    ) {}

    /** Começa na rodada 1, com a ordem gravada e o turno do primeiro aberto. */
    @Transactional()
    async iniciar(dto: EncontroIniciarDto, usuarioAtivo: JwtPayload): Promise<EncontroLinhaDto> {
        // Segura o combate até o fim da transação.
        const encontroAlteracaoRecuperarDto: EncontroAlteracaoRecuperarDto = {
            id: dto.id,
        };

        const parado = await this.segurar(encontroAlteracaoRecuperarDto);

        // Quem pediu junto e chegou depois recebe o combate já começado.
        if (parado.status !== EncontroStatusEnum.MONTAGEM) {
            return parado;
        }

        // A ordem fica gravada antes de o combate abrir.
        await this.gravarOrdem(parado);

        // Rodada 1, no primeiro slot, com o log.
        const encontroInternoAlterarStatusDto: EncontroInternoAlterarStatusDto = {
            id: dto.id,
            status: EncontroStatusEnum.ATIVO,
            rodadaAtual: 1,
            turnoIndice: 0,
        };

        const encontro = await this.encontroRepository.alterarStatus(encontroInternoAlterarStatusDto);

        await this.registrarRodada(encontro);

        // Os agentes entram sem turno pendente, e começa o do primeiro.
        const encontroCombatentesListarDto: EncontroCombatentesListarDto = {
            encontroId: encontro.id,
        };

        const combatentes = await this.listar(encontroCombatentesListarDto);

        await this.limparTurnos(combatentes, usuarioAtivo);

        const encontroTempoPassarDto: EncontroTempoPassarDto = {
            momento: MomentoTurnoEnum.COMECO,
            encontro: encontro,
            combatentes: combatentes,
        };

        await this.passar(encontroTempoPassarDto, usuarioAtivo);

        return encontro;
    }

    /**
     * Fecha o turno de quem age e abre o do próximo. `validar` confere, com o combate já segurado, se
     * a pessoa pode passar a vez. Se o combate já saiu do turno que ela via, nada muda.
     */
    @Transactional()
    async avancar(
        dto: EncontroTurnoAvancarDto,
        validar: ValidarPassagem,
        usuarioAtivo: JwtPayload,
    ): Promise<EncontroLinhaDto> {
        // O combate em andamento, segurado, e a ordem dele.
        const encontroAlteracaoRecuperarDto: EncontroAlteracaoRecuperarDto = {
            id: dto.id,
        };

        const encontro = await this.segurarAtivo(encontroAlteracaoRecuperarDto);
        const encontroCombatentesListarDto: EncontroCombatentesListarDto = {
            encontroId: encontro.id,
        };

        const combatentes = await this.listar(encontroCombatentesListarDto);
        const ordem = calcularOrdemRodada(encontro, combatentes);

        // Quem via um turno que já passou não passa o seguinte.
        if (
            dto.turnoDe &&
            (dto.turnoDe.rodada !== encontro.rodadaAtual ||
                dto.turnoDe.combatenteId !== ordem[encontro.turnoIndice]?.combatenteId)
        ) {
            return encontro;
        }

        // A permissão de passar a vez.
        const encontroAvancoValidarDto: EncontroAvancoValidarDto = {
            encontro: encontro,
            ordemRodada: ordem,
        };

        await validar(encontroAvancoValidarDto, usuarioAtivo);

        // Fecha o turno de quem age.
        const encontroTempoPassarDto: EncontroTempoPassarDto = {
            momento: MomentoTurnoEnum.FIM,
            encontro: encontro,
            combatentes: combatentes,
        };

        await this.passar(encontroTempoPassarDto, usuarioAtivo);

        // Abre o do próximo.
        const encontroTurnoAbrirDto: EncontroTurnoAbrirDto = {
            encontro: encontro,
            indice: encontro.turnoIndice + 1,
        };

        const encontroAvancado = await this.abrirTurno(encontroTurnoAbrirDto, usuarioAtivo);

        return encontroAvancado;
    }

    /**
     * Volta a vez para quem agiu antes. Só a vez volta: o tempo que passou fica como a mesa viu, e
     * ele não passa de novo quando o combate voltar a este ponto.
     */
    @Transactional()
    async voltar(dto: EncontroTurnoVoltarDto, usuarioAtivo: JwtPayload): Promise<EncontroLinhaDto> {
        // O combate em andamento, segurado.
        const encontroAlteracaoRecuperarDto: EncontroAlteracaoRecuperarDto = {
            id: dto.id,
        };

        const encontro = await this.segurarAtivo(encontroAlteracaoRecuperarDto);
        const rodadaAtual = encontro.rodadaAtual;
        const turnoIndice = encontro.turnoIndice;

        // Não há turno antes do primeiro.
        if (rodadaAtual <= 1 && turnoIndice === 0) {
            throw new BusinessException("O combate já está no primeiro turno da primeira rodada");
        }

        // Ninguém fica no turno que está sendo desfeito.
        const encontroCombatentesListarDto: EncontroCombatentesListarDto = {
            encontroId: encontro.id,
        };

        const combatentes = await this.listar(encontroCombatentesListarDto);
        const ordem = calcularOrdemRodada(encontro, combatentes);

        await this.limparTurnos(combatentes, usuarioAtivo);

        // O turno anterior, ou o último da rodada anterior.
        const noMeio = turnoIndice > 0;
        const encontroInternoAlterarTurnoDto: EncontroInternoAlterarTurnoDto = {
            id: dto.id,
            rodadaAtual: noMeio ? rodadaAtual : rodadaAtual - 1,
            turnoIndice: noMeio ? turnoIndice - 1 : Math.max(0, ordem.length - 1),
        };

        // Começa o turno de quem voltou a agir.
        const voltado = await this.encontroRepository.alterarTurno(encontroInternoAlterarTurnoDto);
        const encontroTempoPassarDto: EncontroTempoPassarDto = {
            momento: MomentoTurnoEnum.COMECO,
            encontro: voltado,
            combatentes: combatentes,
        };

        await this.passar(encontroTempoPassarDto, usuarioAtivo);

        return voltado;
    }

    /** Ninguém continua no turno depois do combate. Dentro da transação que encerra a cena. */
    async encerrar(encontro: EncontroLinhaDto, usuarioAtivo: JwtPayload): Promise<void> {
        // Os agentes do combate saem do turno.
        const encontroCombatentesListarDto: EncontroCombatentesListarDto = {
            encontroId: encontro.id,
        };

        const combatentes = await this.listar(encontroCombatentesListarDto);

        await this.limparTurnos(combatentes, usuarioAtivo);
    }

    /**
     * Faz uma mudança que pode mexer na ordem, sem tirar a vez de quem está agindo. Se quem saiu do
     * combate é quem agia, começa o turno de quem vinha depois.
     */
    @Transactional()
    async reordenarDepois(
        dto: EncontroOrdemRefazerDto,
        mudar: MudarOrdem,
        usuarioAtivo: JwtPayload,
    ): Promise<EncontroLinhaDto> {
        // Segura o combate até o fim da transação.
        const encontroAlteracaoRecuperarDto: EncontroAlteracaoRecuperarDto = {
            id: dto.id,
        };

        const encontro = await this.segurar(encontroAlteracaoRecuperarDto);

        // Em montagem a ordem ainda não está gravada: basta a mudança.
        if (encontro.status !== EncontroStatusEnum.ATIVO) {
            await mudar();

            return encontro;
        }

        // Quem estava na vez antes da mudança, e onde ele ficou depois dela.
        const encontroCombatentesListarDto: EncontroCombatentesListarDto = {
            encontroId: encontro.id,
        };

        const listados = await this.listar(encontroCombatentesListarDto);
        const antes = calcularOrdemRodada(encontro, listados);
        const daVez = antes[encontro.turnoIndice]?.combatenteId;

        // A mudança e a ordem regravada.
        await mudar();
        await this.gravarOrdem(encontro);

        // Onde quem agia foi parar.
        const relistados = await this.listar(encontroCombatentesListarDto);
        const depois = calcularOrdemRodada(encontro, relistados);
        const indice = posicaoNaOrdem(depois, daVez);

        // Quem agia saiu: limpa o turno dele e abre o da posição.
        if (indice < 0) {
            const quemSaiu: EncontroCombatenteResumoDto[] = [];

            for (const combatente of listados) {
                if (combatente.id === daVez) {
                    quemSaiu.push(combatente);
                }
            }

            await this.limparTurnos(quemSaiu, usuarioAtivo);

            const encontroTurnoAbrirDto: EncontroTurnoAbrirDto = {
                encontro: encontro,
                indice: encontro.turnoIndice,
            };

            const encontroAberto = await this.abrirTurno(encontroTurnoAbrirDto, usuarioAtivo);

            return encontroAberto;
        }

        // Na mesma posição, nada mais muda.
        if (indice === encontro.turnoIndice) {
            return encontro;
        }

        // A vez acompanha quem estava agindo.
        const encontroInternoAlterarTurnoDto: EncontroInternoAlterarTurnoDto = {
            id: dto.id,
            rodadaAtual: encontro.rodadaAtual,
            turnoIndice: indice,
        };

        const encontroReposicionado = await this.encontroRepository.alterarTurno(encontroInternoAlterarTurnoDto);

        return encontroReposicionado;
    }

    /**
     * A ordem entre empatados, que a regra deixa para a mesa. Só entre eles: para o resto, o que muda
     * a ordem é o número da Iniciativa.
     */
    async ordenarEmpate(dto: EncontroEmpateOrdenarDto, usuarioAtivo: JwtPayload): Promise<EncontroLinhaDto> {
        // A troca entre os empatados, mantendo a vez de quem age.
        const encontroOrdemRefazerDto: EncontroOrdemRefazerDto = {
            id: dto.encontroId,
        };
        const trocar = this.trocarEmpatados.bind(this, dto) as MudarOrdem;

        const encontro = await this.reordenarDepois(encontroOrdemRefazerDto, trocar, usuarioAtivo);

        return encontro;
    }

    /** Dano ou cura num avulso. A Vida de um agente muda na ficha dele, com o que ela provoca. */
    @Transactional()
    async ajustarVida(dto: EncontroCombatenteVidaAjustarDto, encontro: EncontroLinhaDto): Promise<void> {
        // Segura o combate até o fim da transação.
        const encontroAlteracaoRecuperarDto: EncontroAlteracaoRecuperarDto = {
            id: encontro.id,
        };

        const segurado = await this.segurar(encontroAlteracaoRecuperarDto);
        const encontroCombatenteRecuperarDto: EncontroCombatenteRecuperarDto = {
            id: dto.id,
        };

        // A Vida nova fica entre zero e a máxima.
        const linha = await this.recuperarAvulso(encontroCombatenteRecuperarDto);
        const vidaMaxima = linha.vidaMaximaAvulso ?? 0;
        const vidaAjustada = (linha.vidaAtualAvulso ?? 0) + dto.delta;
        const encontroCombatenteInternoAlterarVidaAvulsoDto: EncontroCombatenteInternoAlterarVidaAvulsoDto = {
            id: linha.id,
            vidaAtualAvulso: Math.min(vidaMaxima, Math.max(0, vidaAjustada)),
        };

        await this.encontroRepository.alterarVidaAvulso(encontroCombatenteInternoAlterarVidaAvulsoDto);

        // Sem condição cobrando o dano, acabou.
        if (!dto.condicaoDoDano) {
            return;
        }

        // A condição que cobrou este dano guarda a rodada, para não cobrar de novo.
        const condicoes: CondicaoCombatenteDto[] = [];

        // Marca a rodada só na condição que cobrou.
        for (const condicao of linha.condicoes) {
            const doDano = condicao.condicao === dto.condicaoDoDano;
            const marcada: CondicaoCombatenteDto = {
                nome: condicao.nome,
                rodadasRestantes: condicao.rodadasRestantes,
                perdeTurno: condicao.perdeTurno,
                condicao: condicao.condicao,
                acumulos: condicao.acumulos,
                faces: condicao.faces,
                danoPendente: condicao.danoPendente,
                rodadaDoDano: doDano ? segurado.rodadaAtual : condicao.rodadaDoDano,
                rodadaContada: condicao.rodadaContada,
            };

            condicoes.push(marcada);
        }

        // A gravação das condições.
        const encontroCombatenteInternoAlterarCondicoesDto: EncontroCombatenteInternoAlterarCondicoesDto = {
            id: linha.id,
            condicoes: condicoes,
        };

        await this.encontroRepository.alterarCondicoes(encontroCombatenteInternoAlterarCondicoesDto);
    }

    /** A condição do livro num avulso; repetir a mesma troca o tempo e os acúmulos. Devolve o nome. */
    async aplicarCondicao(dto: EncontroCombatenteCondicaoAtribuirDto): Promise<string> {
        // A condição pedida, num avulso.
        const nova = montarCondicao(dto);
        const encontroCombatenteRecuperarDto: EncontroCombatenteRecuperarDto = {
            id: dto.id,
        };

        const linha = await this.recuperarAvulso(encontroCombatenteRecuperarDto);

        // Sai a versão antiga, se havia.
        const antiga = condicaoIgual(linha.condicoes, nova);
        const condicoes: CondicaoCombatenteDto[] = [];

        for (const condicao of linha.condicoes) {
            if (condicao !== antiga) {
                condicoes.push(condicao);
            }
        }

        // A rodada em que o dano já foi cobrado passa para a condição nova.
        const aplicada: CondicaoCombatenteDto = {
            nome: nova.nome,
            rodadasRestantes: nova.rodadasRestantes,
            perdeTurno: nova.perdeTurno,
            condicao: nova.condicao,
            acumulos: nova.acumulos,
            faces: nova.faces,
            danoPendente: nova.danoPendente,
            rodadaDoDano: antiga?.rodadaDoDano ? antiga.rodadaDoDano : nova.rodadaDoDano,
            rodadaContada: nova.rodadaContada,
        };

        condicoes.push(aplicada);

        // A gravação.
        const encontroCombatenteInternoAlterarCondicoesDto: EncontroCombatenteInternoAlterarCondicoesDto = {
            id: linha.id,
            condicoes: condicoes,
        };

        await this.encontroRepository.alterarCondicoes(encontroCombatenteInternoAlterarCondicoesDto);

        const nome = nova.nome;

        return nome;
    }

    /** Os números de um avulso e o Nível de Ameaça, conferidos; sem eles, zeros. */
    conferirDados(dto: EncontroCombatenteDadosConferirDto): EncontroAvulsoDadosDto {
        // Os valores possíveis do Nível de Ameaça, incluindo nenhum.
        const dados = dto.dados ?? SEM_DADOS;
        const niveis: (NivelAmeacaEnum | null)[] = Object.values(NivelAmeacaEnum);

        niveis.push(null);

        // Destreza, Sentidos e Nível de Ameaça dentro do aceito.
        if (
            !ehInteiroAte(dados.destreza, -MAXIMO_ATRIBUTO, MAXIMO_ATRIBUTO) ||
            !ehInteiroAte(dados.sentidos, -MAXIMO_ATRIBUTO, MAXIMO_ATRIBUTO) ||
            !niveis.includes(dados.nivelAmeaca ?? null)
        ) {
            throw new BusinessException("Confira a Destreza, os Sentidos e o Nível de Ameaça");
        }

        // Só os campos conhecidos são guardados.
        const conferidos: EncontroAvulsoDadosDto = {
            destreza: dados.destreza,
            sentidos: dados.sentidos,
            nivelAmeaca: dados.nivelAmeaca ?? null,
            resistencias: dados.resistencias ? conferirResistencias(dados.resistencias) : undefined,
        };

        return conferidos;
    }

    /** O combatente avulso, ou o aviso de que o resto muda na ficha do agente. */
    async recuperarAvulso(dto: EncontroCombatenteRecuperarDto): Promise<EncontroCombatenteLinhaDto> {
        // O combatente, que tem de existir.
        const linha = await this.encontroRepository.recuperarCombatentePorId(dto);

        if (!linha) {
            throw new ResourceNotFoundException(NOME_COMBATENTE);
        }

        // Quem tem ficha muda nela.
        if (linha.fichaId !== null) {
            throw new BusinessException("Este combatente tem ficha: a mudança é feita nela.");
        }

        return linha;
    }

    /** Dá aos empatados escolhidos as posições que eles já ocupavam, na ordem pedida. */
    private async trocarEmpatados(dto: EncontroEmpateOrdenarDto): Promise<void> {
        // Os escolhidos que estão no combate, sem repetir.
        const encontroCombatentesListarDto: EncontroCombatentesListarDto = {
            encontroId: dto.encontroId,
        };

        const combatentes = await this.listar(encontroCombatentesListarDto);
        const escolhidos: EncontroCombatenteResumoDto[] = [];

        for (const id of new Set(dto.combatenteIds ?? [])) {
            const combatente = acharCombatente(combatentes, id);

            if (combatente) {
                escolhidos.push(combatente);
            }
        }

        // São ao menos dois, todos do combate e empatados com o primeiro.
        let podeTrocar = escolhidos.length >= 2 && escolhidos.length === dto.combatenteIds.length;

        for (const combatente of escolhidos) {
            podeTrocar = podeTrocar && combatente.iniciativa !== null && empatam(escolhidos[0], combatente);
        }

        if (!podeTrocar) {
            throw new BusinessException("Só dá para trocar a ordem de quem empatou na Iniciativa.");
        }

        // As posições que eles ocupam, em ordem crescente.
        const posicoes: number[] = [];

        for (const combatente of escolhidos) {
            posicoes.push(combatente.ordem);
        }

        posicoes.sort(compararNumeros);

        // Cada um recebe uma posição, na ordem pedida.
        for (const [indice, combatente] of escolhidos.entries()) {
            const encontroCombatenteOrdemInternoAlterarDto: EncontroCombatenteOrdemInternoAlterarDto = {
                id: combatente.id,
                ordem: posicoes[indice],
            };

            await this.encontroRepository.alterarOrdem(encontroCombatenteOrdemInternoAlterarDto);
        }
    }

    /** Abre o turno da posição pedida; depois do último, começa a rodada seguinte. */
    private async abrirTurno(dto: EncontroTurnoAbrirDto, usuarioAtivo: JwtPayload): Promise<EncontroLinhaDto> {
        // Sem ninguém na ordem, o combate fica como está.
        const encontroCombatentesListarDto: EncontroCombatentesListarDto = {
            encontroId: dto.encontro.id,
        };

        const combatentes = await this.listar(encontroCombatentesListarDto);
        const quantos = calcularOrdemRodada(dto.encontro, combatentes).length;

        if (quantos === 0) {
            const semNinguem = dto.encontro;

            return semNinguem;
        }

        // Passar do último vira a rodada.
        const vira = dto.indice >= quantos;
        const encontroInternoAlterarTurnoDto: EncontroInternoAlterarTurnoDto = {
            id: dto.encontro.id,
            rodadaAtual: dto.encontro.rodadaAtual + (vira ? 1 : 0),
            turnoIndice: vira ? 0 : dto.indice,
        };

        const aberto = await this.encontroRepository.alterarTurno(encontroInternoAlterarTurnoDto);

        if (vira) {
            await this.registrarRodada(aberto);
        }

        // Começa o turno de quem está na vez.
        const encontroTempoPassarDto: EncontroTempoPassarDto = {
            momento: MomentoTurnoEnum.COMECO,
            encontro: aberto,
            combatentes: combatentes,
        };

        await this.passar(encontroTempoPassarDto, usuarioAtivo);

        return aberto;
    }

    /** O tempo de quem está na vez: na ficha do agente, ou nas condições do avulso. */
    private async passar(dto: EncontroTempoPassarDto, usuarioAtivo: JwtPayload): Promise<void> {
        // Quem está na vez.
        const daVez = calcularOrdemRodada(dto.encontro, dto.combatentes)[dto.encontro.turnoIndice];
        const combatente = acharCombatente(dto.combatentes, daVez?.combatenteId);

        if (!combatente) {
            return;
        }

        // O tempo passa no avulso ou na ficha.
        const encontroCombatenteTempoPassarDto: EncontroCombatenteTempoPassarDto = {
            momento: dto.momento,
            encontro: dto.encontro,
            combatente: combatente,
        };

        const acabaram =
            combatente.fichaId === null
                ? await this.passarAvulso(encontroCombatenteTempoPassarDto)
                : await this.passarAgente(encontroCombatenteTempoPassarDto, usuarioAtivo);

        // O que acabou vai para o log.
        for (const nome of acabaram) {
            const encontroEventoInternoRegistrarDto: EncontroEventoInternoRegistrarDto = {
                encontroId: dto.encontro.id,
                combatenteId: combatente.id,
                tipo: EncontroEventoTipoEnum.CONDICAO_EXPIRADA,
                rodada: dto.encontro.rodadaAtual,
                turno: dto.encontro.turnoIndice + 1,
                texto: `${nome} acabou em ${combatente.nome}`,
            };

            await this.encontroRepository.registrarEvento(encontroEventoInternoRegistrarDto);
        }
    }

    /** O turno do agente, na ficha dele. Devolve o nome das condições que acabaram. */
    private async passarAgente(
        dto: EncontroCombatenteTempoPassarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<readonly string[]> {
        const fichaId = dto.combatente.fichaId;
        const nomes: string[] = [];

        // Só o agente tem turno na ficha.
        if (fichaId === null || dto.combatente.tipoFicha !== TipoFichaEnum.JOGADOR) {
            return nomes;
        }

        // O código identifica este momento deste turno, para a ficha não contá-lo duas vezes.
        const codigo = `combate:${dto.encontro.id}:${dto.encontro.rodadaAtual}:${dto.combatente.id}:${dto.momento}`;
        const fichaAgenteTurnoPassarDto: FichaAgenteTurnoPassarDto = {
            id: fichaId,
            momento: dto.momento,
            codigo: codigo,
        };

        const acabaram = await this.fichaAgenteService.passarTurno(fichaAgenteTurnoPassarDto, usuarioAtivo);

        // Os nomes das condições, para o log.
        for (const acabada of acabaram) {
            nomes.push(CONDICOES[acabada.condicao].nome);
        }

        return nomes;
    }

    /**
     * As condições do avulso guardam a última rodada contada, para voltar a vez e passar de novo não
     * gastar dois turnos delas.
     */
    private async passarAvulso(dto: EncontroCombatenteTempoPassarDto): Promise<readonly string[]> {
        const rodadaAtual = dto.encontro.rodadaAtual;
        const antes = dto.combatente.condicoes;
        const aContar: CondicaoCombatenteDto[] = [];
        const nomes: string[] = [];

        // Só conta a condição que ainda não gastou esta rodada.
        for (const condicao of antes) {
            if ((condicao.rodadaContada ?? 0) < rodadaAtual) {
                aContar.push(condicao);
            }
        }

        // O avulso só gasta condição no fim do turno.
        if (dto.momento === MomentoTurnoEnum.COMECO || aContar.length === 0) {
            return nomes;
        }

        // A passagem pelo motor, indexada por nome.
        const passagem = passarTurnoCondicoes(aContar);
        const contadas = new Map<string, CondicaoCombatenteDto>();
        const acabaram = new Set<string>();

        for (const condicao of passagem.condicoes) {
            contadas.set(condicao.nome, condicao);
        }

        for (const expirada of passagem.expiradas) {
            acabaram.add(expirada.nome);
        }

        // Tira as que acabaram e marca a rodada nas contadas.
        const condicoes: CondicaoCombatenteDto[] = [];

        for (const condicao of antes) {
            if (acabaram.has(condicao.nome)) {
                continue;
            }

            const contada = contadas.get(condicao.nome);

            if (!contada) {
                condicoes.push(condicao);
                continue;
            }

            const marcada: CondicaoCombatenteDto = {
                nome: contada.nome,
                rodadasRestantes: contada.rodadasRestantes,
                perdeTurno: contada.perdeTurno,
                condicao: contada.condicao,
                acumulos: contada.acumulos,
                faces: contada.faces,
                danoPendente: contada.danoPendente,
                rodadaDoDano: contada.rodadaDoDano,
                rodadaContada: rodadaAtual,
            };

            condicoes.push(marcada);
        }

        // A gravação.
        const encontroCombatenteInternoAlterarCondicoesDto: EncontroCombatenteInternoAlterarCondicoesDto = {
            id: dto.combatente.id,
            condicoes: condicoes,
        };

        await this.encontroRepository.alterarCondicoes(encontroCombatenteInternoAlterarCondicoesDto);

        for (const nome of acabaram) {
            nomes.push(nome);
        }

        return nomes;
    }

    private async limparTurnos(
        combatentes: readonly EncontroCombatenteResumoDto[],
        usuarioAtivo: JwtPayload,
    ): Promise<void> {
        // Só o agente tem turno na ficha.
        for (const combatente of combatentes) {
            if (combatente.fichaId === null || combatente.tipoFicha !== TipoFichaEnum.JOGADOR) {
                continue;
            }

            const fichaAgenteTurnoLimparDto: FichaAgenteTurnoLimparDto = {
                id: combatente.fichaId,
            };

            await this.fichaAgenteService.limparTurno(fichaAgenteTurnoLimparDto, usuarioAtivo);
        }
    }

    /** Grava a ordem do motor. Quem ainda não tem Iniciativa fica depois, na ordem em que entrou. */
    private async gravarOrdem(encontro: EncontroLinhaDto): Promise<void> {
        const encontroCombatentesListarDto: EncontroCombatentesListarDto = {
            encontroId: encontro.id,
        };

        // A ordem do motor para quem tem Iniciativa.
        const combatentes = await this.listar(encontroCombatentesListarDto);
        const ids: number[] = [];
        const antes = new Map<number, number>();

        for (const turno of ordenarPeloMotor(encontro, combatentes)) {
            ids.push(turno.combatenteId);
        }

        // Os demais vão para o fim.
        for (const combatente of combatentes) {
            antes.set(combatente.id, combatente.ordem);

            if (combatente.iniciativa === null) {
                ids.push(combatente.id);
            }
        }

        // Só grava a posição que mudou.
        for (const [indice, id] of ids.entries()) {
            if (antes.get(id) === indice + 1) {
                continue;
            }

            const encontroCombatenteOrdemInternoAlterarDto: EncontroCombatenteOrdemInternoAlterarDto = {
                id: id,
                ordem: indice + 1,
            };

            await this.encontroRepository.alterarOrdem(encontroCombatenteOrdemInternoAlterarDto);
        }
    }

    private async registrarRodada(encontro: EncontroLinhaDto): Promise<void> {
        const encontroEventoInternoRegistrarDto: EncontroEventoInternoRegistrarDto = {
            encontroId: encontro.id,
            combatenteId: null,
            tipo: EncontroEventoTipoEnum.RODADA_INICIADA,
            rodada: encontro.rodadaAtual,
            turno: 1,
            texto: `Rodada ${encontro.rodadaAtual} iniciada`,
        };

        await this.encontroRepository.registrarEvento(encontroEventoInternoRegistrarDto);
    }

    private async listar(dto: EncontroCombatentesListarDto): Promise<readonly EncontroCombatenteResumoDto[]> {
        const linhas = await this.encontroRepository.listarCombatentes(dto);
        const combatentes = montarCombatentesResumo(linhas);

        return combatentes;
    }

    private async segurar(dto: EncontroAlteracaoRecuperarDto): Promise<EncontroLinhaDto> {
        // A leitura trava a linha do combate.
        const encontro = await this.encontroRepository.recuperarPorIdParaAlterar(dto);

        if (!encontro) {
            throw new ResourceNotFoundException(NOME_ENCONTRO);
        }

        return encontro;
    }

    private async segurarAtivo(dto: EncontroAlteracaoRecuperarDto): Promise<EncontroLinhaDto> {
        // Além de segurado, o combate tem de estar em andamento.
        const encontro = await this.segurar(dto);

        if (encontro.status !== EncontroStatusEnum.ATIVO) {
            throw new BusinessException("O combate não está em andamento");
        }

        return encontro;
    }
}
