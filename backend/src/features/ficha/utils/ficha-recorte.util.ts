import type {
    FichaCriaturaDadosDto,
    FichaJogadorDadosDto,
    FichaNpcDadosDto,
    FichaRecuperadaDto,
} from "@contratados-rpg/shared/dtos/ficha";
import { TipoFichaEnum } from "@contratados-rpg/shared/enums";
import type { MotorFicha } from "@contratados-rpg/shared/motores/motor";
import { obterMotorDoRegistro } from "../../../core/motor";

/** O que a lista de membros da campanha mostra de uma ficha. */
export function recorteListaMembros(ficha: FichaRecuperadaDto): unknown {
    const agente = obterMotorDoRegistro(ficha).resumirAgenteEmJogo?.(ficha.dados);

    if (agente) {
        const { classe, arquetipo, morrendo, machucado, inconsciente } = agente;

        const recorteDoAgente = {
            nome: ficha.nome,
            oculta: ficha.oculta,
            cor: ficha.cor,
            imagemUrl: ficha.imagemUrl,
            classe: classe,
            arquetipo: arquetipo,
            morrendo: morrendo,
            machucado: machucado,
            inconsciente: inconsciente,
        };

        return recorteDoAgente;
    }

    const estado = ficha.dados.estado;

    const recorte = {
        nome: ficha.nome,
        oculta: ficha.oculta,
        cor: ficha.cor,
        imagemUrl: ficha.imagemUrl,
        classe: ficha.dados.classe,
        arquetipo: ficha.dados.arquetipo,
        morrendo: estado?.morrendo ?? false,
        machucado: estado?.machucado ?? false,
        inconsciente: estado?.inconsciente ?? false,
    };

    return recorte;
}

/** O que a lista de fichas da campanha mostra de uma ficha, conforme o tipo e a versão das regras. */
export function recorteListaFichas(ficha: FichaRecuperadaDto, tipo: TipoFichaEnum): unknown {
    const { ficha: motor, resumirAgenteEmJogo } = obterMotorDoRegistro(ficha);

    if (resumirAgenteEmJogo) {
        const recorteDoMotor = {
            nome: ficha.nome,
            cor: ficha.cor,
            imagemUrl: ficha.imagemUrl,
            agente: tipo === TipoFichaEnum.JOGADOR ? resumirAgenteEmJogo(ficha.dados) : null,
        };

        return recorteDoMotor;
    }

    if (tipo === TipoFichaEnum.NPC) {
        const recorteDoNpc = recorteNpc(ficha, motor);

        return recorteDoNpc;
    }

    if (tipo === TipoFichaEnum.CRIATURA) {
        const recorteDaCriatura = recorteCriatura(ficha);

        return recorteDaCriatura;
    }

    const recorteDoJogador = recorteJogador(ficha, motor);

    return recorteDoJogador;
}

function recorteNpc(ficha: FichaRecuperadaDto, motor: MotorFicha): unknown {
    const dados = ficha.dados as unknown as FichaNpcDadosDto;
    const defesas = motor.calcularDefesasNpc(dados);

    const recorte = {
        nome: ficha.nome,
        cor: ficha.cor,
        imagemUrl: ficha.imagemUrl,
        nivel: dados.nivel,
        categoria: dados.categoria,
        cooperacao: dados.cooperacao,
        vidaAtual: dados.vidaAtual,
        vidaMaxima: dados.vidaMaxima,
        energia: dados.energia,
        defesa: defesas.defesa,
        esquiva: defesas.esquiva,
        bloqueio: defesas.bloqueio,
        morrendo: dados.condicoes?.morrendo ?? false,
    };

    return recorte;
}

function recorteCriatura(ficha: FichaRecuperadaDto): unknown {
    const dados = ficha.dados as unknown as FichaCriaturaDadosDto;

    const recorte = {
        nome: ficha.nome,
        cor: ficha.cor,
        imagemUrl: ficha.imagemUrl,
        na: dados.na,
        vd: dados.vd,
        registro: dados.registro ?? null,
        porte: dados.porte,
        comportamento: dados.identidade.comportamento,
        vidaAtual: dados.vidaAtual,
        vidaMaxima: dados.vidaMaxima,
    };

    return recorte;
}

function recorteJogador(ficha: FichaRecuperadaDto, motor: MotorFicha): unknown {
    const dados = ficha.dados;
    const statsEfetivos = calcularStatsGravados(dados, motor);

    const estado = {
        vidaAtual: dados.estado?.vidaAtual,
        vidaMaxima: statsEfetivos?.vidaMaxima ?? dados.estado?.vidaMaxima,
        energiaAtual: dados.estado?.energiaAtual,
        energiaMaxima: statsEfetivos?.energiaMaxima ?? dados.estado?.energiaMaxima,
        morrendo: dados.estado?.morrendo ?? false,
        machucado: dados.estado?.machucado ?? false,
        inconsciente: dados.estado?.inconsciente ?? false,
    };

    const recorte = {
        nome: ficha.nome,
        cor: ficha.cor,
        imagemUrl: ficha.imagemUrl,
        classe: dados.classe,
        arquetipo: dados.arquetipo,
        nivel: dados.nivel,
        prestigio: dados.prestigio,
        estado: estado,
        defesa: statsEfetivos?.defesa ?? dados.derivados?.defesa,
        esquiva: statsEfetivos?.esquiva ?? dados.derivados?.esquiva,
        bloqueio: statsEfetivos?.bloqueio ?? dados.derivados?.bloqueio,
        contraAtaque: statsEfetivos?.contraAtaque ?? dados.derivados?.contraAtaque,
        personalidade: dados.identidade?.personalidade ?? null,
        origemNome: dados.identidade?.origem?.nome ?? null,
        sobrecarregado: calcularSobrecarregadoDados(dados, motor),
    };

    return recorte;
}

/** Os números efetivos do documento; incompleto, ele fica com o que está gravado. */
function calcularStatsGravados(dados: FichaJogadorDadosDto, motor: MotorFicha) {
    if (!dados.atributos || !dados.habilidades || !dados.inventario) {
        return null;
    }

    const estado = {
        vidaMaxima: dados.estado?.vidaMaxima,
        energiaMaxima: dados.estado?.energiaMaxima,
    };

    const entrada: Parameters<MotorFicha["calcularStatsEfetivos"]>[0] = {
        classe: dados.classe,
        nivel: dados.nivel,
        atributos: dados.atributos,
        habilidades: dados.habilidades,
        derivados: dados.derivados ?? {},
        estado: estado,
        itens: dados.inventario.itens,
        amplificadores: dados.inventario.amplificadores,
    };

    const stats = motor.calcularStatsEfetivos(entrada);

    return stats;
}

function calcularSobrecarregadoDados(dados: FichaJogadorDadosDto, motor: MotorFicha): boolean | undefined {
    const inventarioMaximo = dados.derivados?.inventarioMaximo;

    if (inventarioMaximo === undefined || !dados.inventario || !dados.atributos) {
        return undefined;
    }

    const inventarioEfetivo = inventarioMaximo + motor.ajusteInventarioAmplificadores(dados.inventario.amplificadores);

    const compras: Parameters<MotorFicha["calcularResumoCompras"]>[0] = {
        itens: dados.inventario.itens,
        amplificadores: dados.inventario.amplificadores,
        dinheiro: dados.dinheiro ?? 0,
        prestigio: dados.prestigio ?? 0,
        inventario: inventarioEfetivo,
        vontade: dados.atributos.vontade,
    };

    const resumo = motor.calcularResumoCompras(compras);
    const sobrecarregado = resumo.pesoUsado > resumo.inventarioEfetivo;

    return sobrecarregado;
}
