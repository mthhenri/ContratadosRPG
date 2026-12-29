import type { DadoDto as Dado } from "../comum";
import { AtributoEnum, HabilidadeEnum, ItemEnum } from "../enums";

// O que um item de cura faz.
export interface ItemCura {
    readonly dados: Dado;

    // Vezes que a Medicina soma na cura.
    readonly multiplicadorMedicina: number;

    // A dificuldade do teste de Medicina. `null` quando o livro não dá uma.
    readonly dt: number | null;

    // O que o item dá no teste para tirar alguém de Morrendo.
    readonly testeMorrendo?: { readonly dados: number; readonly valor: number };
}

// Livro: "Itens de Cura".
export const ITENS_CURA: Readonly<Partial<Record<ItemEnum, ItemCura>>> = {
    [ItemEnum.BANDAGEM]: {
        dados: { quantidade: 2, faces: 6 }, multiplicadorMedicina: 0, dt: null,
    },
    [ItemEnum.SPRAY_MEDICINAL]: {
        dados: { quantidade: 1, faces: 12 }, multiplicadorMedicina: 0, dt: null,
    },
    [ItemEnum.GEL_CICATRIZANTE]: {
        dados: { quantidade: 3, faces: 6 }, multiplicadorMedicina: 0, dt: null,
    },
    [ItemEnum.POMADA_MEDICA]: {
        dados: { quantidade: 3, faces: 8 }, multiplicadorMedicina: 1, dt: 10,
    },
    [ItemEnum.KIT_MEDICO]: {
        dados: { quantidade: 4, faces: 10 }, multiplicadorMedicina: 2, dt: 15,
        testeMorrendo: { dados: 1, valor: 3 },
    },
    [ItemEnum.REANIMADOR]: {
        dados: { quantidade: 6, faces: 10 }, multiplicadorMedicina: 2, dt: 20,
        testeMorrendo: { dados: 1, valor: 5 },
    },
    [ItemEnum.MALHA_REGENERATIVA]: {
        dados: { quantidade: 8, faces: 10 }, multiplicadorMedicina: 2, dt: 25,
        testeMorrendo: { dados: 2, valor: 10 },
    },
    [ItemEnum.UNIDADE_MEDICA_PORTATIL]: {
        dados: { quantidade: 8, faces: 12 }, multiplicadorMedicina: 3, dt: 30,
        testeMorrendo: { dados: 2, valor: 15 },
    },
};

// As habilidades que sobem um degrau dos dados, e o atributo que soma quando eles já são D12.
export const SOBE_DEGRAU = [
    {
        habilidade: HabilidadeEnum.CURANDEIRO, nome: "Curandeiro",
        atributo: AtributoEnum.MEDICINA,
    },
    {
        habilidade: HabilidadeEnum.FLUIDO_MEDICINAL, nome: "Fluido Medicinal",
        atributo: AtributoEnum.VIGOR,
    },
] as const;

// As habilidades que somam a Medicina na cura, e quantas vezes.
export const SOMA_MEDICINA = [
    { habilidade: HabilidadeEnum.COMPETENTE, nome: "Competente", vezes: 2 },
    { habilidade: HabilidadeEnum.PRIMEIROS_SOCORROS, nome: "Primeiros Socorros", vezes: 1 },
] as const;
