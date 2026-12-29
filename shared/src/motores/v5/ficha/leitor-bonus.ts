import type { Atributos } from "../atributos";
import { BONUS_AMALDICOADO, listarBonusLegado } from "../carreira";
import { BaseAgente, type BonusDto as Bonus } from "../comum";
import {
    CicatrizEnum, NumeroAgenteEnum, type HabilidadeEnum, type TipoDanoEnum,
} from "../enums";
import { CalculadorEquipamento } from "../equipamento";
import { CalculadorLesoes, type CalculadorSanidade } from "../estado";
import { CalculadorDoms, listarBonusAnomalia, type FragmentosAgente } from "../fragmentos";
import { CalculadorEfeito, CalculadorPassivas } from "../habilidades";
import { listarBonusCicatriz } from "../identidade";
import { listarBonusTomados, listarCansacoCarga } from "../recuperacao/itens-tomados";
import { listarBonusPenalidades } from "../saude";
import type { Agente } from "./agente-ficha";

// O agente com o que já saiu das primeiras contas da ficha.
export interface FontesBonus {
    readonly agente: Agente;

    // Já com as lesões Mortais.
    readonly atributos: Atributos;

    // Todas, com a inicial.
    readonly habilidades: readonly HabilidadeEnum[];

    readonly fragmentos: FragmentosAgente;
    readonly sanidade: CalculadorSanidade;
}

// Junta o que cada coisa que o agente tem soma na ficha, com o nome de quem dá. O que cada uma soma
// é conta do motor dela.
export class LeitorBonus {
    private readonly passivas: CalculadorPassivas;

    constructor(private readonly fontes: FontesBonus) {
        const { agente, atributos, habilidades } = fontes;

        this.passivas = new CalculadorPassivas(atributos, {
            habilidades, maestria: agente.maestria, mutacoes: agente.mutacoes,
        });
    }

    /** Os que não mudam com o agente Machucado: a Vida máxima e o inventário usam estes. */
    listarFixos(): readonly Bonus[] {
        const { agente, fragmentos, sanidade } = this.fontes;

        const equipamento = new CalculadorEquipamento({
            itens: agente.itens ?? [], resistenciaPorItem: this.passivas.listarResistenciaItens(),
        });

        return [
            ...equipamento.listarBonus(),
            ...new CalculadorDoms(fragmentos).listarBonus(agente.sustentoMentalAtivo),
            ...(agente.emAnomaliaBiologica ? listarBonusAnomalia() : []),
            ...new CalculadorLesoes(agente.lesoes ?? []).listarBonus(),
            ...sanidade.listarBonus(),
            ...(agente.habitoPendente ? listarBonusCicatriz(CicatrizEnum.HABITO) : []),
            ...this.listarItensTomados(),
            ...listarBonusPenalidades(agente.penalidadesEnergia ?? []),
            ...this.listarCorroido(),
            ...(agente.amaldicoado ? BONUS_AMALDICOADO : []),
            ...(agente.legados ?? []).flatMap((d12) => listarBonusLegado(d12)),
            ...(agente.bonusAvulsos ?? []),
        ];
    }

    /** Os das habilidades e da Maestria. Alguns só valem com o agente Machucado. */
    listarPassivas(machucado: boolean): readonly Bonus[] {
        return this.passivas.listarBonus(machucado);
    }

    /** Os das habilidades em uso agora, dele ou de um aliado. */
    listarEfeitos(machucado: boolean): readonly Bonus[] {
        const { efeitos = [] } = this.fontes.agente;

        return efeitos.flatMap((efeito) =>
            new CalculadorEfeito({ ...efeito, machucado }).listarBonus());
    }

    private listarItensTomados(): readonly Bonus[] {
        const { agente, atributos } = this.fontes;
        const { itensAtivos = [], nivel, posCargaVital } = agente;

        return [
            ...listarBonusTomados(new BaseAgente(nivel, atributos), itensAtivos),
            ...(posCargaVital ? listarCansacoCarga() : []),
        ];
    }

    /** Cada acúmulo de Corroído tira 1 da resistência ao tipo do golpe que o aplicou. */
    private listarCorroido(): readonly Bonus[] {
        const { corroido = {} } = this.fontes.agente;

        return Object.entries(corroido).map(([tipoDano, acumulos]) => ({
            numero: NumeroAgenteEnum.RESISTENCIA_TIPO,
            tipoDano: tipoDano as TipoDanoEnum,
            origem: "Corroído",
            valor: -acumulos,
        }));
    }
}
