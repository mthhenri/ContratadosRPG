import {
    ATRIBUTOS, CUSTO_MAESTRIA, PONTOS_LIVRES_CRIACAO, TETO_ATRIBUTO, TETO_DEMAIS_ATRIBUTOS_CRIACAO,
    TETO_MAIOR_ATRIBUTO_CRIACAO,
} from "./atributos.dados";
import { CalculadorAtributos, type Atributos, type OrigemPontos } from "./calculador-atributos";
import { calcularPontosAtributo } from "./niveis";

// Os pontos que o jogador tem na criação além dos livres.
export interface PontosCriacao {
    // Quantos vieram do arquétipo ou do Experimento.
    readonly classe: number;

    // Quantos vieram de quem saiu antes dele (Treinamento e Instrutor de Esquadrão).
    readonly herdados?: number;
}

// O que mudou nos pontos depois da criação.
export interface PontosNiveis {
    // Os atributos como ficaram na criação.
    readonly criacao: Atributos;

    readonly nivel: number;
    readonly temMaestria: boolean;
}

// Confere os pontos que o jogador distribuiu: na criação, depois dela e na ficha pronta. Cada
// conferência devolve os problemas em texto, e vazio quando está tudo certo.
//
// Livro: "Atributos", "Maestrias" e "Níveis e Melhorias de Agente".
export class ConferidorAtributos {
    constructor(private readonly atributos: Atributos) {}

    /** Na criação, os pontos fecham e cabem nos limites dela. */
    conferirCriacao({ classe, herdados = 0 }: PontosCriacao): readonly string[] {
        const previstos = ATRIBUTOS.length + PONTOS_LIVRES_CRIACAO + classe + herdados;
        const falta = previstos - contarPontos(this.atributos);

        const problemas = falta === 0 ? [] : [descreverFalta(falta, "da criação")];

        if (!cabeNaCriacao(this.atributos)) {
            problemas.push("Na criação, um atributo vai até 3, e os demais, até 2.");
        }

        if (this.temNegativo()) {
            problemas.push("Na criação, nenhum atributo fica abaixo de 0.");
        }

        if (this.contarZerados() > 1) {
            problemas.push("Só um atributo pode ser zerado na criação.");
        }

        return problemas;
    }

    /** Pontos dos Níveis = o que cresceu desde a criação + 2 da Maestria. */
    conferirNiveis({ criacao, nivel, temMaestria }: PontosNiveis): readonly string[] {
        const problemas = this.conferirTeto();

        const caiu = ATRIBUTOS.some((atributo) => this.atributos[atributo] < criacao[atributo]);

        if (caiu) problemas.push("Um atributo está abaixo do valor da criação.");

        const cresceu = contarPontos(this.atributos) - contarPontos(criacao);
        const gastos = cresceu + (temMaestria ? CUSTO_MAESTRIA : 0);
        const falta = calcularPontosAtributo(nivel) - gastos;

        if (falta !== 0) problemas.push(descreverFalta(falta, "dos Níveis"));

        return problemas;
    }

    /** Numa ficha pronta, que não guarda a criação, os pontos são conferidos todos juntos. */
    conferirTotal(origem: OrigemPontos): readonly string[] {
        const problemas = this.conferirTeto();

        // Depois da criação, um atributo só sobe. O limite de um zerado continua valendo.
        if (this.temNegativo()) problemas.push("Nenhum atributo fica abaixo de 0.");
        if (this.contarZerados() > 1) problemas.push("Só um atributo pode ser zerado.");

        const { total } = this.criarCalculador().calcularPontosDisponiveis(origem);
        const falta = total - contarPontos(this.atributos);

        if (falta !== 0) problemas.push(descreverFalta(falta, "do agente"));

        return problemas;
    }

    private conferirTeto(): string[] {
        const acima = this.criarCalculador().listarAcimaTeto();

        return acima.length > 0 ? [`Nenhum atributo passa de ${TETO_ATRIBUTO}.`] : [];
    }

    private temNegativo(): boolean {
        return ATRIBUTOS.some((atributo) => this.atributos[atributo] < 0);
    }

    private contarZerados(): number {
        return ATRIBUTOS.filter((atributo) => this.atributos[atributo] === 0).length;
    }

    /** As lesões não contam aqui: elas tiram do atributo, e não dos pontos do jogador. */
    private criarCalculador(): CalculadorAtributos {
        return new CalculadorAtributos({ pontos: this.atributos, lesoes: [] });
    }
}

/** Se os atributos cabem nos limites da criação: um até 3, e os demais, até 2. */
export function cabeNaCriacao(atributos: Atributos): boolean {
    const [maior, segundo] = ATRIBUTOS
        .map((atributo) => atributos[atributo])
        .sort((primeiro, outro) => outro - primeiro);

    return maior <= TETO_MAIOR_ATRIBUTO_CRIACAO && segundo <= TETO_DEMAIS_ATRIBUTOS_CRIACAO;
}

function contarPontos(atributos: Atributos): number {
    return new CalculadorAtributos({ pontos: atributos, lesoes: [] }).contarPontosUsados();
}

/** "Falta distribuir 2 pontos da criação." ou "1 ponto a mais que os dos Níveis." */
function descreverFalta(falta: number, origem: string): string {
    const quantos = Math.abs(falta);
    const pontos = `${quantos} ${quantos === 1 ? "ponto" : "pontos"}`;

    return falta > 0
        ? `Falta distribuir ${pontos} ${origem}.` : `${pontos} a mais que os ${origem}.`;
}
