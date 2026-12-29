import type { Atributos } from "../atributos";
import {
    dividirParaBaixo, type BonusDto as Bonus, type ParcelaDto as Parcela,
} from "../comum";
import { HabilidadeEnum, MaestriaEnum, NumeroAgenteEnum } from "../enums";
import { listarBonusMutacoes, type Mutacao } from "./mutacoes";

// O que o agente tem de sempre ligado.
export interface PassivasAgente {
    readonly habilidades: readonly HabilidadeEnum[];
    readonly maestria?: MaestriaEnum;

    // As mutações escolhidas no começo da missão, de quem tem o Mutável.
    readonly mutacoes?: readonly Mutacao[];
}

// Calcula o que as habilidades passivas e a Maestria somam na ficha, sem o jogador usar nada. As
// passivas de ataque, como a Queima-Roupa, estão em `CalculadorEfeitosAtaque`.
//
// Livro: "Classes e Arquétipos", "Subclasse: Experimentos" e "Maestrias".
export class CalculadorPassivas {
    constructor(
        private readonly atributos: Atributos, private readonly passivas: PassivasAgente,
    ) {}

    /** Tudo o que elas somam nos números da ficha. */
    listarBonus(machucado = false): readonly Bonus[] {
        return [
            ...this.listarBonusHabilidades(machucado),
            ...this.listarBonusMaestria(),
        ];
    }

    /** O que soma em cada Proteção e Escudo em uso: só o Tanque, com +1. */
    listarResistenciaItens(): readonly Parcela[] {
        return this.tem(HabilidadeEnum.TANQUE) ? [{ origem: "Tanque", valor: 1 }] : [];
    }

    private listarBonusHabilidades(machucado: boolean): readonly Bonus[] {
        const { VIGOR, VONTADE } = this.atributos;
        const bonus: Bonus[] = [];

        // +1 de Vida por Nível.
        if (this.tem(HabilidadeEnum.TANQUE)) {
            bonus.push({ origem: "Tanque", valor: 1, numero: NumeroAgenteEnum.VIDA_POR_NIVEL });
        }

        // Machucado, soma a Vontade à Defesa.
        if (machucado && this.tem(HabilidadeEnum.AUTOPRESERVACAO)) {
            bonus.push({
                origem: "Autopreservação", valor: Math.max(0, VONTADE),
                numero: NumeroAgenteEnum.DEFESA,
            });
        }

        if (this.tem(HabilidadeEnum.MUTAVEL)) {
            bonus.push(...listarBonusMutacoes(this.passivas.mutacoes ?? [], VIGOR));
        }

        return bonus;
    }

    /** Só duas Maestrias mexem num número fixo da ficha. */
    private listarBonusMaestria(): readonly Bonus[] {
        const { VIGOR, VONTADE } = this.atributos;

        switch (this.passivas.maestria) {
            // Resistência a dano igual ao Vigor.
            case MaestriaEnum.CASCA_GROSSA:
                return [{
                    origem: "Casca Grossa", valor: Math.max(0, VIGOR),
                    numero: NumeroAgenteEnum.RESISTENCIA_DANO,
                }];

            // Limite de gasto maior em metade da Vontade.
            case MaestriaEnum.FORCA_INTERIOR:
                return [{
                    origem: "Força Interior", valor: Math.max(0, dividirParaBaixo(VONTADE, 2)),
                    numero: NumeroAgenteEnum.LIMITE_GASTO,
                }];

            default: return [];
        }
    }

    private tem(habilidade: HabilidadeEnum): boolean {
        return this.passivas.habilidades.includes(habilidade);
    }
}
