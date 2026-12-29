import { PesoCenaEnum, type MagnitudeMorteEnum, type ModificadorMorteEnum } from "../enums";
import {
    DT_MAGNITUDE_MORTE, DT_MAXIMA_MORTE, DT_MODIFICADOR_MORTE, PESOS_CENA,
} from "./sanidade.dados";

// O que as marcas de um agente fazem com ele está no `CalculadorSanidade`. Aqui fica o teste que as
// cria.
//
// Livro: "Teste de Medo", "Medo", "Trauma" e "Lidando com a Morte".

// Uma morte no campo.
export interface MorteCampo {
    readonly magnitude: MagnitudeMorteEnum;
    readonly modificadores?: readonly ModificadorMorteEnum[];
}

// O que saiu no Teste de Medo.
export interface TesteMedo {
    readonly resultado: number;
    readonly dt: number;

    // O agente já carrega um Medo deste gatilho.
    readonly jaTemMedo?: boolean;

    // Perda da Vontade: toda falha vira Trauma.
    readonly falhaViraTrauma?: boolean;
}

// Falhar por isto ou mais já cria o Trauma.
const FALHA_GRAVE = 10;

/** DT da morte = magnitude + modificadores, até 40. O teste é um só, no fim da cena. */
export function calcularDtMorte({ magnitude, modificadores = [] }: MorteCampo): number {
    const soma = modificadores.reduce(
        (total, modificador) => total + DT_MODIFICADOR_MORTE[modificador],
        DT_MAGNITUDE_MORTE[magnitude],
    );

    return Math.min(DT_MAXIMA_MORTE, soma);
}

/** O peso de uma DT: o maior que ela alcança. Abaixo de 15, o menor. */
export function obterPesoPorDt(dt: number): PesoCenaEnum {
    const alcancados = Object.values(PesoCenaEnum).filter((peso) => PESOS_CENA[peso].dt <= dt);

    return alcancados.at(-1) ?? PesoCenaEnum.INQUIETANTE;
}

/** O que o agente ganha: nada, se alcançou a DT; senão, um Medo ou um Trauma. */
export function avaliarTesteMedo(teste: TesteMedo): "MEDO" | "TRAUMA" | null {
    const falta = teste.dt - teste.resultado;

    if (falta <= 0) return null;

    if (falta >= FALHA_GRAVE || teste.jaTemMedo || teste.falhaViraTrauma) return "TRAUMA";

    return "MEDO";
}
