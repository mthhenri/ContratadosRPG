import { ATRIBUTOS, type Atributos } from "../atributos";
import { ArquetipoEnum, ClasseEnum, PatenteEnum } from "../enums";
import type {
    AgenteEscolhasDto as Escolhas, AgenteEstadoDto as Estado, AgenteFichaDto as Ficha,
} from "../gravacao/gravacao.dtos";
import { ATUALIZADOR_AGENTE } from "./atualizacoes-agente";
import { PRIMEIRO_FORMATO } from "./atualizador-ficha";
import { ehObjeto } from "./conferencia";

// A ficha sem nada escolhido, e o que ela empresta à que veio sem uma parte.

// Uma ficha que chegou: os campos são os de sempre, mas nada garante o que há em cada um.
export type FichaRecebida = { readonly [TCampo in keyof Ficha]?: unknown };

export function criarFichaVazia(nome: string): Ficha {
    return {
        formato: ATUALIZADOR_AGENTE.formato,
        nome,
        cor: null,
        escolhas: criarEscolhasVazias(),
        estado: criarEstadoVazio(),
        ajustes: [],
        textos: { aparencia: "", historia: "", anotacoes: "" },
        paraResolver: [],
    };
}

/**
 * Põe o valor vazio no que faltou, para uma ficha de antes de uma parte existir continuar abrindo.
 * O que veio com o tipo errado fica como veio, e quem acusa é a conferência do formato.
 */
export function completarFicha(ficha: FichaRecebida): FichaRecebida {
    const { escolhas, estado, textos, ...vazia } = criarFichaVazia("");

    return {
        ...vazia,
        ...ficha,

        // Nunca o de hoje: a ficha que não diz o formato ainda precisa das atualizações.
        formato: ficha.formato ?? PRIMEIRO_FORMATO,

        cor: ficha.cor ?? null,
        ajustes: ficha.ajustes ?? [],
        paraResolver: ficha.paraResolver ?? [],
        escolhas: completarParte(escolhas, ficha.escolhas),
        estado: completarParte(estado, ficha.estado),
        textos: completarParte(textos, ficha.textos),
    };
}

/** Só os campos da própria parte. Dentro de uma lista ou de um campo, nada é inventado. */
export function completarParte(vazia: object, veio: unknown): unknown {
    const parte = veio ?? {};

    return ehObjeto(parte) ? { ...vazia, ...parte } : parte;
}

function criarEscolhasVazias(): Escolhas {
    const atributos = Object.fromEntries(ATRIBUTOS.map((atributo) => [atributo, 1]));

    return {
        formacao: { classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.GUERREIRO },
        nivel: 0,
        atributos: atributos as Atributos,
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
        rolagensSalvas: [],
        combinacoes: [],
    };
}

function criarEstadoVazio(): Estado {
    return {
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
    };
}
