import { LeitorClasse, type Formacao } from "../classes";
import type { BonusDto as Bonus } from "../comum";
import { CondicaoEnum, type TipoDanoEnum } from "../enums";
import type { ItemAgente } from "../equipamento";
import type { Agente } from "../ficha";
import type {
    AgenteFichaDto as Ficha, AgenteFormacaoDto as FormacaoGuardada,
    AgenteHabilidadeDto as Habilidade, AgenteItemDto as Item,
    ItemPersonalizadoDto as ItemPersonalizado,
} from "../gravacao/gravacao.dtos";
import type { EscolhaNivel } from "../habilidades";

// O que as contas usam de uma ficha guardada. O nome, a cor e os textos não mudam número nenhum.
export type FichaLida = Pick<Ficha, "escolhas" | "estado" | "ajustes">;

// Um item inventado na mesa.
type ItemMesa = Item & { readonly personalizado: ItemPersonalizado };

// Lê a ficha como ela é guardada e a entrega no formato que as contas pedem.
export class LeitorFicha {
    constructor(private readonly ficha: FichaLida) {}

    /** O agente que `CalculadorFicha` calcula. */
    montarAgente(): Agente {
        const { ajustes, escolhas, estado } = this.ficha;

        return {
            // As escolhas do jogador.
            ...this.obterFormacao(),
            nivel: escolhas.nivel,
            atributos: escolhas.atributos,
            maestria: escolhas.maestria ?? undefined,
            habilidades: escolhas.habilidades.flatMap(({ habilidade }) => habilidade ?? []),
            mutacoes: escolhas.mutacoes,
            itens: this.listarItensLivro(),
            fragmentos: escolhas.fragmentos,

            // Como ele está agora.
            vidaAtual: estado.vidaAtual,
            energiaAtual: estado.energiaAtual,
            penalidadesEnergia: estado.penalidadesEnergia.map(({ penalidade }) => penalidade),
            condicoes: estado.condicoes.map(({ condicao }) => condicao),
            corroido: this.somarCorroido(),
            acordado: estado.acordado,
            machucadoRemovido: estado.machucadoRemovido,
            lesoes: estado.lesoes,
            marcasSanidade: estado.marcasSanidade,
            fobiaPresente: estado.fobiaPresente,
            habitoPendente: estado.habitoPendente,
            amaldicoado: estado.amaldicoado,
            legados: estado.legados.map(({ resultado }) => resultado),

            // O que está em vigor.
            efeitos: estado.efeitos,
            itensAtivos: estado.itensAtivos.map(({ item }) => item),
            posCargaVital: estado.posCargaVital,
            emAnomaliaBiologica: estado.emAnomaliaBiologica,
            sustentoMentalAtivo: estado.sustentoMentalAtivo,

            // O que a mesa inventou ou mudou na mão.
            pesoAvulso: this.somarPesoMesa(),
            bonusAvulsos: this.listarBonusMesa(),
            ajustes,
        };
    }

    obterFormacao(): Formacao {
        return lerFormacao(this.ficha.escolhas.formacao);
    }

    /** As habilidades que vieram de um Nível. */
    listarEscolhasNivel(): readonly EscolhaNivel[] {
        return listarEscolhasNivel(this.ficha.escolhas.habilidades);
    }

    /** Todo Experimento tem uma Peculiaridade, escrita na mesa. */
    faltaPeculiaridade(): boolean {
        const { habilidades } = this.ficha.escolhas;

        const temPeculiaridade = habilidades
            .some(({ personalizado }) => personalizado?.peculiaridade);

        return new LeitorClasse(this.obterFormacao()).ehExperimento() && !temPeculiaridade;
    }

    listarItensLivro(): readonly (Item & ItemAgente)[] {
        return this.ficha.escolhas.itens.filter(ehDoLivro);
    }

    /** Peso = o de cada item inventado × a quantidade dele. */
    private somarPesoMesa(): number {
        return this.listarItensMesa().reduce((soma, { personalizado, quantidade }) =>
            soma + personalizado.peso * quantidade, 0);
    }

    /** Os bônus das habilidades inventadas e dos itens inventados em uso e inteiros. */
    private listarBonusMesa(): readonly Bonus[] {
        const daMesa = [
            ...this.listarItensMesa().filter(({ emUso, quebrado }) => emUso && !quebrado),
            ...this.ficha.escolhas.habilidades,
        ].flatMap(({ personalizado }) => personalizado ?? []);

        return daMesa.flatMap(({ bonus, nome }) =>
            bonus.map((item) => ({ ...item, origem: nome })));
    }

    private listarItensMesa(): readonly ItemMesa[] {
        return this.ficha.escolhas.itens.filter(ehDaMesa);
    }

    /** Os acúmulos de Corroído por tipo de dano. O de tipo desconhecido não tira resistência. */
    private somarCorroido(): Readonly<Partial<Record<TipoDanoEnum, number>>> {
        const soma: Partial<Record<TipoDanoEnum, number>> = {};

        for (const { acumulos = 1, condicao, tipoDano } of this.ficha.estado.condicoes) {
            if (condicao !== CondicaoEnum.CORROIDO || !tipoDano) continue;

            soma[tipoDano] = (soma[tipoDano] ?? 0) + acumulos;
        }

        return soma;
    }
}

/** A ficha guarda `null` em quem não tem arquétipo, e as contas pedem o campo ausente. */
export function lerFormacao({ classe, arquetipo }: FormacaoGuardada): Formacao {
    return arquetipo ? { classe, arquetipo } : { classe };
}

/** As habilidades que vieram de um Nível, uma escolha para cada uma. */
export function listarEscolhasNivel(habilidades: readonly Habilidade[]): readonly EscolhaNivel[] {
    return habilidades.flatMap(({ habilidade, nivel }) => (nivel === undefined ? [] : [{
        nivel,
        habilidades: habilidade ? [habilidade] : [],
        personalizadas: habilidade ? 0 : 1,
    }]));
}

function ehDoLivro(item: Item): item is Item & ItemAgente {
    return item.item !== undefined;
}

function ehDaMesa(item: Item): item is ItemMesa {
    return item.personalizado !== undefined;
}
