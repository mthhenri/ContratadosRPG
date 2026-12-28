import { ATRIBUTOS, type AtributosDto } from "../atributos";
import type { BonusDto } from "../comum";
import {
    ArquetipoEnum, ClasseEnum, CondicaoEnum, PatenteEnum, type TipoDanoEnum,
} from "../enums";
import type { ItemAgenteDto } from "../equipamento";
import type { AgenteCalcularDto } from "../ficha";
import type { EscolhaNivelDto } from "../habilidades";
import type { AgenteDadosDto, AgenteFichaDto, AgenteItemDto } from "./gravacao.dtos";

/** Uma ficha sem nada escolhido. É também o que uma parte que ainda não existia recebe ao ser lida. */
export function criarFichaVazia(nome: string): AgenteFichaDto {
    return {
        nome,
        cor: null,
        escolhas: {
            formacao: { classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.GUERREIRO },
            nivel: 0,
            atributos: Object.fromEntries(
                ATRIBUTOS.map((atributo) => [atributo, 1]),
            ) as AtributosDto,
            pontosHerdados: { treinamento: 0, instrutor: 0 },
            maestria: null,
            condicaoMaestria: null,
            personalidade: null,
            origem: null,
            habilidades: [],
            mutacoes: [],
            itens: [],
            fragmentos: [],
            amplificadores: [],
            combos: [],
        },
        estado: {
            vidaAtual: 0,
            energiaAtual: 0,
            gastoTurno: 0,
            emTurno: false,
            acaoPadraoPerdida: null,
            furia: 0,
            vidaExtra: 0,
            dadosGuardados: [],
            usos: [],
            energeticosDia: 0,
            dinheiro: 0,
            divida: 0,
            prestigio: 0,
            patente: PatenteEnum.AGENTE,
            segundaChanceUsada: false,
            condicoes: [],
            acordado: false,
            dtMorrendo: null,
            lesoes: [],
            marcasSanidade: [],
            fobiaPresente: false,
            habitoPendente: false,
            penalidadesEnergia: [],
            emAnomaliaBiologica: false,
            sustentoMentalAtivo: false,
            rejeicaoBiologica: false,
            machucadoRemovido: false,
            amaldicoado: false,
            posCargaVital: false,
            cargaVitalNestaCena: false,
            efeitos: [],
            itensAtivos: [],
            legados: [],
        },
        ajustes: [],
        textos: { aparencia: "", historia: "", anotacoes: "" },
    };
}

/** Junta as colunas e o JSONB numa ficha completa, mesmo que ela tenha sido gravada antes de uma parte. */
export function lerFicha(
    nome: string, cor: string | null, dados: Partial<AgenteDadosDto>,
): AgenteFichaDto {
    const vazia = criarFichaVazia(nome);
    return {
        nome,
        cor,
        escolhas: { ...vazia.escolhas, ...dados.escolhas },
        estado: { ...vazia.estado, ...dados.estado },
        ajustes: dados.ajustes ?? vazia.ajustes,
        textos: { ...vazia.textos, ...dados.textos },
    };
}

/** O que vai no JSONB. */
export function separarDados({ escolhas, estado, ajustes, textos }: AgenteFichaDto): AgenteDadosDto {
    return { escolhas, estado, ajustes, textos };
}

/** As habilidades que vieram de um Nível, no formato de `conferirMelhorias`. */
export function listarEscolhasNivel(
    habilidades: AgenteFichaDto["escolhas"]["habilidades"],
): readonly EscolhaNivelDto[] {
    return habilidades.flatMap(({ nivel, habilidade }) => (nivel === undefined ? [] : [{
        nivel,
        habilidades: habilidade ? [habilidade] : [],
        personalizadas: habilidade ? 0 : 1,
    }]));
}

function ehDoLivro(item: AgenteItemDto): item is ItemAgenteDto {
    return item.item !== undefined;
}

/** O peso e os bônus do que a mesa inventou. Item fora de uso ou quebrado só pesa. */
function somarPersonalizados({ escolhas }: Pick<AgenteFichaDto, "escolhas">): {
    readonly peso: number; readonly bonus: readonly BonusDto[];
} {
    const itens = escolhas.itens.flatMap(({ personalizado, ...item }) =>
        (personalizado ? [{ ...item, personalizado }] : []));
    const ativos = [
        ...itens.filter(({ emUso, quebrado }) => emUso && !quebrado),
        ...escolhas.habilidades,
    ].flatMap(({ personalizado }) => personalizado ?? []);
    return {
        peso: itens.reduce((soma, { personalizado, quantidade }) =>
            soma + personalizado.peso * quantidade, 0),
        bonus: ativos.flatMap(({ nome, bonus }) =>
            bonus.map((item) => ({ ...item, origem: nome }))),
    };
}

/** Acúmulos de Corroído por tipo de dano. Corroído de tipo desconhecido não tira resistência. */
function somarCorroido(
    condicoes: AgenteFichaDto["estado"]["condicoes"],
): Readonly<Partial<Record<TipoDanoEnum, number>>> {
    const corroido: Partial<Record<TipoDanoEnum, number>> = {};
    for (const { condicao, tipoDano, acumulos } of condicoes) {
        if (condicao !== CondicaoEnum.CORROIDO || !tipoDano) continue;
        corroido[tipoDano] = (corroido[tipoDano] ?? 0) + (acumulos ?? 1);
    }
    return corroido;
}

/** A entrada de `calcularAgente`, tirada da ficha guardada. */
export function montarAgente(
    ficha: Pick<AgenteFichaDto, "escolhas" | "estado" | "ajustes">,
): AgenteCalcularDto {
    const { escolhas, estado, ajustes } = ficha;
    const personalizados = somarPersonalizados(ficha);
    return {
        classe: escolhas.formacao.classe,
        arquetipo: escolhas.formacao.arquetipo ?? undefined,
        nivel: escolhas.nivel,
        atributos: escolhas.atributos,
        maestria: escolhas.maestria ?? undefined,
        habilidades: escolhas.habilidades.flatMap(({ habilidade }) => habilidade ?? []),
        mutacoes: escolhas.mutacoes,
        vidaAtual: estado.vidaAtual,
        energiaAtual: estado.energiaAtual,
        itens: escolhas.itens.filter(ehDoLivro),
        fragmentos: escolhas.fragmentos,
        emAnomaliaBiologica: estado.emAnomaliaBiologica,
        sustentoMentalAtivo: estado.sustentoMentalAtivo,
        condicoes: estado.condicoes.map(({ condicao }) => condicao),
        acordado: estado.acordado,
        lesoes: estado.lesoes,
        marcasSanidade: estado.marcasSanidade,
        fobiaPresente: estado.fobiaPresente,
        habitoPendente: estado.habitoPendente,
        penalidadesEnergia: estado.penalidadesEnergia.map(({ penalidade }) => penalidade),
        corroido: somarCorroido(estado.condicoes),
        machucadoRemovido: estado.machucadoRemovido,
        amaldicoado: estado.amaldicoado,
        legados: estado.legados.map(({ resultado }) => resultado),
        efeitos: estado.efeitos,
        itensAtivos: estado.itensAtivos.map(({ item }) => item),
        posCargaVital: estado.posCargaVital,
        pesoAvulso: personalizados.peso,
        bonusAvulsos: personalizados.bonus,
        ajustes,
    };
}
