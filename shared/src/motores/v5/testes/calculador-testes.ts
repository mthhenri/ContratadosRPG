import { converterAtributoEmDados, NOME_ATRIBUTO } from "../atributos";
import { dividirParaBaixo, type BaseAgente, type ContaDto as Conta } from "../comum";
import { AlcanceEnum, AtributoEnum, NumeroAgenteEnum } from "../enums";
import { deslocarAlcance, obterMaiorAlcance } from "./alcance";

// O que muda os sentidos do agente agora.
export interface EntradaPercepcao {
    readonly breu?: boolean;

    // Escuridão, Cego ou qualquer outra coisa que anule a visão.
    readonly semVisao?: boolean;

    // Surdo.
    readonly semAudicao?: boolean;

    // Maestria Ver Sem Olhos: até alcance curto, nada disso o impede de perceber.
    readonly verSemOlhos?: boolean;
}

// Até onde o agente percebe por cada sentido. `null` é um sentido anulado.
export interface Percepcao {
    readonly visao: AlcanceEnum | null;
    readonly audicao: AlcanceEnum | null;

    // O maior dos dois. Sem os dois, só o que encosta no agente.
    readonly area: AlcanceEnum;
}

// Calcula o que o agente usa num teste, a dificuldade que ele impõe e até onde ele percebe.
//
// Livro: "Testes", "DTs de Atributos" e "Área de Percepção".
export class CalculadorTestes {
    constructor(private readonly agente: BaseAgente) {}

    /** Dados = atributo convertido em dados + dados ganhos − perdidos. Pode ficar negativo. */
    calcularDados(atributo: AtributoEnum): Conta {
        const convertido = converterAtributoEmDados(this.agente.atributos[atributo]);
        const parcelas = [{ origem: NOME_ATRIBUTO[atributo], valor: convertido }];

        return this.agente.montarConta(NumeroAgenteEnum.DADOS_TESTE, parcelas, atributo);
    }

    /** Valor fixo = Nível + bônus. Ele soma depois da rolagem. */
    calcularValorFixo(atributo: AtributoEnum): Conta {
        const parcelas = [{ origem: "Nível", valor: this.agente.nivel }];

        return this.agente.montarConta(NumeroAgenteEnum.VALOR_TESTE, parcelas, atributo);
    }

    /** DT de um atributo = 10 + Nível + atributo × 2. */
    calcularDt(atributo: AtributoEnum): Conta {
        const { nivel, atributos } = this.agente;
        const valor = atributos[atributo];

        const parcelas = [
            { origem: "Base", valor: 10 },
            { origem: "Nível", valor: nivel },
            { origem: NOME_ATRIBUTO[atributo], valor: valor * 2, detalhe: `${valor} × 2` },
        ];

        return this.agente.montarConta(NumeroAgenteEnum.DT_ATRIBUTO, parcelas, atributo);
    }

    /** DT de personagem = 10 + Nível × 1,5. */
    calcularDtPersonagem(): Conta {
        const { nivel } = this.agente;
        const valor = dividirParaBaixo(nivel * 3, 2);

        return this.agente.montarConta(NumeroAgenteEnum.DT_PERSONAGEM, [
            { origem: "Base", valor: 10 },
            { origem: "Nível", valor, detalhe: `${nivel} × 1,5` },
        ]);
    }

    /** Área de Percepção = o maior alcance entre a visão e a audição. */
    calcularPercepcao(entrada: EntradaPercepcao = {}): Percepcao {
        const visao = entrada.semVisao ? null : this.calcularVisao(entrada.breu);

        // A audição não muda com os Sentidos.
        const audicao = entrada.semAudicao ? null : AlcanceEnum.CURTO;

        const semOlhos = entrada.verSemOlhos ? AlcanceEnum.CURTO : null;

        return { visao, audicao, area: obterMaiorAlcance([visao, audicao, semOlhos]) };
    }

    /** A visão cresce com os Sentidos, e o Breu tira um nível de alcance. */
    private calcularVisao(breu?: boolean): AlcanceEnum {
        const sentidos = this.agente.atributos[AtributoEnum.SENTIDOS];

        let alcance = AlcanceEnum.LONGINQUO;

        if (sentidos <= 4) alcance = AlcanceEnum.LONGO;
        if (sentidos <= 2) alcance = AlcanceEnum.MEDIO;
        if (sentidos <= 0) alcance = AlcanceEnum.CURTO;

        return breu ? deslocarAlcance(alcance, -1) : alcance;
    }
}
