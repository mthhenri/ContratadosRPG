import { ATRIBUTOS, NOME_ATRIBUTO } from "../atributos";
import type { ContaDto as Conta, NumeroAlvoDto as NumeroAlvo } from "../comum";
import { NOME_TIPO_DANO, nomearContraTipo } from "../defesa";
import { NumeroAgenteEnum, TipoDanoEnum } from "../enums";
import type { TipoDanoCompleto } from "../equipamento";
import type { AgenteCalculado } from "./agente-ficha";
import { NOME_NUMERO, NOME_SUBTIPO_DANO, NUMEROS_POR_ATRIBUTO } from "./numeros.dados";

// O nome de cada número da ficha e onde está a conta dele.

export { NOME_TIPO_DANO };

/** O tipo de um dano como no livro: "Químico[Fogo]". */
export function nomearTipoDano({ tipo, subtipo }: TipoDanoCompleto): string {
    const nome = NOME_TIPO_DANO[tipo];

    return subtipo ? `${nome}[${NOME_SUBTIPO_DANO[subtipo]}]` : nome;
}

/** O nome de um número da ficha, com o atributo ou o tipo de dano: "DT de Força". */
export function nomearNumero({ numero, atributo, tipoDano }: NumeroAlvo): string {
    const nome = NOME_NUMERO[numero];

    if (atributo) {
        const doAtributo = NOME_ATRIBUTO[atributo];

        return numero === NumeroAgenteEnum.ATRIBUTO ? doAtributo : `${nome} de ${doAtributo}`;
    }

    return tipoDano ? nomearContraTipo(nome, tipoDano) : nome;
}

/** A conta aberta de um número da ficha. Vazia no que só existe dentro de outra conta. */
export function obterContaNumero(
    ficha: AgenteCalculado, { numero, atributo, tipoDano }: NumeroAlvo,
): Conta | null {
    switch (numero) {
        case NumeroAgenteEnum.ATRIBUTO: return atributo ? ficha.contasAtributos[atributo] : null;
        case NumeroAgenteEnum.DADOS_TESTE: return atributo ? ficha.testes[atributo].dados : null;
        case NumeroAgenteEnum.VALOR_TESTE: return atributo ? ficha.testes[atributo].valor : null;
        case NumeroAgenteEnum.DT_ATRIBUTO: return atributo ? ficha.dts[atributo] : null;

        case NumeroAgenteEnum.RESISTENCIA_TIPO:
            return tipoDano ? ficha.resistencias.tipos[tipoDano] : null;

        case NumeroAgenteEnum.VIDA_MAXIMA: return ficha.vidaMaxima;
        case NumeroAgenteEnum.ENERGIA_MAXIMA: return ficha.energiaMaxima;
        case NumeroAgenteEnum.LIMITE_GASTO: return ficha.limiteGasto;
        case NumeroAgenteEnum.DEFESA: return ficha.defesa;
        case NumeroAgenteEnum.ESQUIVAR: return ficha.reacoes.ESQUIVAR;
        case NumeroAgenteEnum.BLOQUEAR: return ficha.reacoes.BLOQUEAR;
        case NumeroAgenteEnum.RESISTIR: return ficha.reacoes.RESISTIR;
        case NumeroAgenteEnum.RESISTENCIA_DANO: return ficha.resistencias.dano;
        case NumeroAgenteEnum.DT_PERSONAGEM: return ficha.dtPersonagem;
        case NumeroAgenteEnum.DESLOCAMENTO: return ficha.deslocamento;
        case NumeroAgenteEnum.INVENTARIO: return ficha.inventarioMaximo;
        case NumeroAgenteEnum.DADOS_INICIATIVA: return ficha.dadosIniciativa;
        case NumeroAgenteEnum.VALOR_INICIATIVA: return ficha.valorIniciativa;
        case NumeroAgenteEnum.LIMITE_AMPLIFICADORES: return ficha.limiteAmplificadores;
        case NumeroAgenteEnum.LIMITE_TRAUMAS: return ficha.limiteTraumas;
        case NumeroAgenteEnum.UNIDADE_ENERGIA: return ficha.unidadesDescanso.energia;

        // A Vida por Nível é uma parcela da Vida máxima.
        case NumeroAgenteEnum.VIDA_POR_NIVEL: return null;

        default: throw new RangeError(`Número desconhecido: ${String(numero)}`);
    }
}

/** Todos os números que têm conta própria, um por atributo e por tipo de dano. */
export function listarNumeros(): readonly NumeroAlvo[] {
    const comConta = Object.values(NumeroAgenteEnum)
        .filter((numero) => numero !== NumeroAgenteEnum.VIDA_POR_NIVEL);

    return comConta.flatMap((numero): readonly NumeroAlvo[] => {
        if (NUMEROS_POR_ATRIBUTO.includes(numero)) {
            return ATRIBUTOS.map((atributo) => ({ numero, atributo }));
        }

        if (numero === NumeroAgenteEnum.RESISTENCIA_TIPO) {
            return Object.values(TipoDanoEnum).map((tipoDano) => ({ numero, tipoDano }));
        }

        return [{ numero }];
    });
}
