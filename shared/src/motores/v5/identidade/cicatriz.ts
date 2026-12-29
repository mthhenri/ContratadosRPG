import type { BonusDto as Bonus, DadoDto as Dado } from "../comum";
import { AtributoEnum, CicatrizEnum, NumeroAgenteEnum } from "../enums";

// O que a Cicatriz tira e devolve. Livro: "Origem", Cicatriz.

// Em quais testes cada tipo pesa. O Laço só pesa na história.
const ATRIBUTOS_CICATRIZ: Readonly<Record<CicatrizEnum, readonly AtributoEnum[]>> = {
    [CicatrizEnum.FOBIA]: Object.values(AtributoEnum),
    [CicatrizEnum.HABITO]: [AtributoEnum.VONTADE],
    [CicatrizEnum.LACO]: [],
};

/** A Energia que ele recupera quando ela pesa numa cena: um dado, que cresce com o Nível. */
export function calcularEnergiaCicatriz(nivel: number): Dado {
    if (nivel <= 4) return { quantidade: 1, faces: 4 };
    if (nivel <= 9) return { quantidade: 1, faces: 6 };
    if (nivel <= 14) return { quantidade: 1, faces: 8 };

    return { quantidade: 1, faces: 10 };
}

/** Ativa, ela tira 1 dado dos testes em que pesa. */
export function listarBonusCicatriz(cicatriz: CicatrizEnum): readonly Bonus[] {
    return ATRIBUTOS_CICATRIZ[cicatriz].map((atributo) => ({
        numero: NumeroAgenteEnum.DADOS_TESTE, atributo, origem: "Cicatriz", valor: -1,
    }));
}
