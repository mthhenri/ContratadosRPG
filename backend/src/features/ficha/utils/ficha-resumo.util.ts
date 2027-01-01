import type { FichaJogadorDadosDto, FichaResumoDto, FichaResumoInternoDto } from "@contratados-rpg/shared/dtos/ficha";
import { TipoFichaEnum } from "@contratados-rpg/shared/enums";
import type { MotorFicha } from "@contratados-rpg/shared/motores/motor";
import { obterMotorDoRegistro } from "../../../core/motor";

/**
 * Reduz o `FichaResumoInternoDto` (repository) ao `FichaResumoDto` público, computando
 * `sobrecarregado` com exatidão (`calcularResumoCompras`, do motor da ficha — a mesma
 * conta da aba Inventário) em vez da aproximação em SQL da 1ª tentativa. Monta o objeto público
 * campo a campo (não um spread) para não vazar `itens`/`amplificadores`/`dinheiro`/`vontade`/
 * `inventarioMaximo` bruto pra fora do backend — esses só existem pra alimentar este cálculo.
 */
export function paraResumoPublico(fichaInterna: FichaResumoInternoDto): FichaResumoDto {
    if (fichaInterna.dadosMotor) {
        const resumoDoMotor = paraResumoPublicoPeloMotor(fichaInterna, fichaInterna.dadosMotor);

        return resumoDoMotor;
    }

    const motor = obterMotorDoRegistro(fichaInterna).ficha;
    const defesasNpc = calcularDefesasDoNpc(fichaInterna, motor);
    const statsEfetivos = calcularStatsDoAgente(fichaInterna, motor);

    const resumo: FichaResumoDto = {
        id: fichaInterna.id,
        campanhaId: fichaInterna.campanhaId,
        campanhaNome: fichaInterna.campanhaNome,
        usuarioId: fichaInterna.usuarioId,
        nome: fichaInterna.nome,
        cor: fichaInterna.cor,
        imagemUrl: fichaInterna.imagemUrl,
        tipo: fichaInterna.tipo,
        categoria: fichaInterna.categoria,
        na: fichaInterna.na,
        vd: fichaInterna.vd,
        registro: fichaInterna.registro,
        porte: fichaInterna.porte,
        comportamento: fichaInterna.comportamento,
        classe: fichaInterna.classe,
        arquetipo: fichaInterna.arquetipo,
        nivel: fichaInterna.nivel,
        vidaAtual: fichaInterna.vidaAtual,
        vidaMaxima: statsEfetivos?.vidaMaxima ?? fichaInterna.vidaMaxima,
        energiaAtual: fichaInterna.energiaAtual,
        energiaMaxima: statsEfetivos?.energiaMaxima ?? fichaInterna.energiaMaxima,
        morrendo: fichaInterna.morrendo,
        machucado: fichaInterna.machucado,
        inconsciente: fichaInterna.inconsciente,
        prestigio: fichaInterna.prestigio,
        defesa: statsEfetivos?.defesa ?? defesasNpc?.defesa ?? fichaInterna.defesa,
        esquiva: statsEfetivos?.esquiva ?? defesasNpc?.esquiva ?? fichaInterna.esquiva,
        bloqueio: statsEfetivos?.bloqueio ?? defesasNpc?.bloqueio ?? fichaInterna.bloqueio,
        contraAtaque: statsEfetivos?.contraAtaque ?? fichaInterna.contraAtaque,
        personalidade: fichaInterna.personalidade,
        origemNome: fichaInterna.origemNome,
        sobrecarregado: calcularSobrecarregado(fichaInterna, motor),
        motor: fichaInterna.motor,
    };

    return resumo;
}

/** As defesas de um NPC com o equipamento dele; `null` quando o resumo não traz as três bases. */
function calcularDefesasDoNpc(fichaInterna: FichaResumoInternoDto, motor: MotorFicha) {
    if (
        fichaInterna.tipo !== TipoFichaEnum.NPC ||
        fichaInterna.defesa === undefined ||
        fichaInterna.esquiva === undefined ||
        fichaInterna.bloqueio === undefined
    ) {
        return null;
    }

    const entrada: Parameters<MotorFicha["calcularDefesasNpc"]>[0] = {
        defesaBase: fichaInterna.defesa,
        esquivar: fichaInterna.esquiva,
        bloquear: fichaInterna.bloqueio,
        inventario: fichaInterna.itens,
    };

    const defesas = motor.calcularDefesasNpc(entrada);

    return defesas;
}

/** Os números efetivos de um agente; criatura e NPC não têm. */
function calcularStatsDoAgente(fichaInterna: FichaResumoInternoDto, motor: MotorFicha) {
    if (fichaInterna.tipo !== TipoFichaEnum.JOGADOR) {
        return null;
    }

    const derivados = {
        defesa: fichaInterna.defesa,
        esquiva: fichaInterna.esquiva,
        bloqueio: fichaInterna.bloqueio,
        contraAtaque: fichaInterna.contraAtaque,
    };

    const estado = {
        vidaMaxima: fichaInterna.vidaMaxima,
        energiaMaxima: fichaInterna.energiaMaxima,
    };

    const entrada: Parameters<MotorFicha["calcularStatsEfetivos"]>[0] = {
        classe: fichaInterna.classe,
        nivel: fichaInterna.nivel,
        atributos: fichaInterna.atributos,
        habilidades: fichaInterna.habilidades,
        derivados: derivados,
        estado: estado,
        itens: fichaInterna.itens,
        amplificadores: fichaInterna.amplificadores,
    };

    const stats = motor.calcularStatsEfetivos(entrada);

    return stats;
}

/**
 * Resumo de uma ficha cujo motor calcula o agente inteiro de uma vez (5.0.0, m13-03). Criatura e NPC
 * ainda não têm conta nessa versão (M17): aparecem com nome e imagem, sem derrubar a lista.
 */
function paraResumoPublicoPeloMotor(fichaInterna: FichaResumoInternoDto, dados: FichaJogadorDadosDto): FichaResumoDto {
    const { id, campanhaId, campanhaNome, usuarioId, nome, cor, imagemUrl, tipo, motor } = fichaInterna;

    const agente =
        tipo === TipoFichaEnum.JOGADOR ? obterMotorDoRegistro(fichaInterna).resumirAgenteEmJogo?.(dados) : undefined;

    const resumo: FichaResumoDto = {
        id: id,
        campanhaId: campanhaId,
        campanhaNome: campanhaNome,
        usuarioId: usuarioId,
        nome: nome,
        cor: cor,
        imagemUrl: imagemUrl,
        tipo: tipo,
        motor: motor,
        classe: (agente ?? dados).classe,
        arquetipo: agente?.arquetipo ?? null,
        nivel: agente?.nivel ?? 0,
        vidaAtual: agente?.vidaAtual ?? 0,
        vidaMaxima: agente?.vidaMaxima,
        energiaAtual: agente?.energiaAtual ?? 0,
        energiaMaxima: agente?.energiaMaxima,
        defesa: agente?.defesa,
        esquiva: agente?.esquiva,
        bloqueio: agente?.bloqueio,
        morrendo: agente?.morrendo ?? false,
        machucado: agente?.machucado ?? false,
        inconsciente: agente?.inconsciente ?? false,
        sobrecarregado: agente?.sobrecarregado,
        prestigio: agente?.prestigio,
        personalidade: agente?.personalidade,
        origemNome: agente?.origemNome,
    };

    return resumo;
}

/**
 * `true` quando o peso do inventário principal excede o Inventário Máximo efetivo (aviso, não
 * trava — `sistema-v4.1.3.md`). Soma o ajuste de amplificador (`ajusteInventarioAmplificadores`)
 * ao snapshot bruto de `inventarioMaximo` antes de chamar `calcularResumoCompras` — mesmo passo
 * que a aba Inventário já faz no cliente (`inventarioMaximoEfetivo`) antes de montar o resumo de
 * compras. `undefined` numa ficha sem `derivados.inventarioMaximo` salvo (retrocompat) — sem o
 * máximo não há o que comparar.
 */
function calcularSobrecarregado(fichaInterna: FichaResumoInternoDto, motor: MotorFicha): boolean | undefined {
    // NPC recebe equipamento diretamente; não participa do teto de inventário de agente.
    if (fichaInterna.tipo === TipoFichaEnum.NPC) {
        return undefined;
    }

    if (fichaInterna.inventarioMaximo === undefined) {
        return undefined;
    }

    const inventarioMaximoEfetivo =
        fichaInterna.inventarioMaximo + motor.ajusteInventarioAmplificadores(fichaInterna.amplificadores);

    const compras: Parameters<MotorFicha["calcularResumoCompras"]>[0] = {
        itens: fichaInterna.itens,
        amplificadores: fichaInterna.amplificadores,
        dinheiro: fichaInterna.dinheiro ?? 0,
        prestigio: fichaInterna.prestigio ?? 0,
        inventario: inventarioMaximoEfetivo,
        vontade: fichaInterna.vontade,
    };

    const resumoCompras = motor.calcularResumoCompras(compras);
    const sobrecarregado = resumoCompras.pesoUsado > resumoCompras.inventarioEfetivo;

    return sobrecarregado;
}
