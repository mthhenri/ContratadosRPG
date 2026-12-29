import { ARQUETIPOS, EXPERIMENTOS, LeitorClasse, type Formacao } from "../classes";
import {
    GrupoHabilidadeEnum, HabilidadeEnum, type ArquetipoEnum, type MelhoriaNivelEnum,
} from "../enums";
import { HABILIDADES } from "./habilidades.dados";
import { COMPOSICOES, type CamadaHabilidade } from "./melhorias.dados";

const TODAS = Object.values(HabilidadeEnum);

// Diz quais habilidades cabem na classe e no arquétipo do agente.
//
// Livro: "Classes e Arquétipos", "Subclasse: Experimentos" e "Níveis e Melhorias de Agente".
export class LeitorHabilidades {
    constructor(private readonly formacao: Formacao) {}

    /** A inicial do arquétipo ou do Experimento. O agente a tem sem escolher. */
    obterInicial(): HabilidadeEnum {
        const { classe, arquetipo } = this.formacao;
        const grupo: string = arquetipo ?? classe;

        const inicial = TODAS.find((habilidade) => {
            const { grupo: dela, inicial: ehInicial } = HABILIDADES[habilidade];

            return ehInicial && String(dela) === grupo;
        });

        if (!inicial) throw new RangeError("A formação não tem habilidade inicial.");

        return inicial;
    }

    /**
     * De onde a habilidade é para este agente. Vazio quando ele nunca pode tê-la: a de um arquétipo
     * de outra classe, a de outra subclasse ou a inicial de alguém.
     */
    obterCamada(habilidade: HabilidadeEnum): CamadaHabilidade | null {
        const { grupo, inicial } = HABILIDADES[habilidade];
        const { classe, arquetipo } = this.formacao;

        if (inicial) return null;
        if (grupo === GrupoHabilidadeEnum.GERAL) return "GERAL";

        // O Experimento também usa as da classe de que ele vem.
        const origem = new LeitorClasse(this.formacao).obterOrigem();
        const proprios: readonly (string | undefined)[] = [origem, classe, arquetipo];

        // As listas têm o nome de uma classe ou de um arquétipo.
        const nome: string = grupo;

        if (proprios.includes(nome)) return "PROPRIA";
        if (nome in EXPERIMENTOS) return null;

        // Sobram as de outra classe, sempre abertas, e as de outro arquétipo, só da mesma classe.
        const outroArquetipo = ARQUETIPOS[nome as ArquetipoEnum];

        return !outroArquetipo || outroArquetipo.classe === origem ? "OUTRA" : null;
    }

    /** As que o agente pode escolher numa melhoria, já com as trocas. */
    listarDisponiveis(melhoria: MelhoriaNivelEnum): readonly HabilidadeEnum[] {
        return TODAS.filter((habilidade) => {
            const camada = this.obterCamada(habilidade);

            return camada !== null && COMPOSICOES[melhoria].some((opcao) => opcao[camada] > 0);
        });
    }
}
