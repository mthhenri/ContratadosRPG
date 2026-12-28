import {
  HabilidadeEnum, ItemEnum, ModificacaoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import { calcularAgente } from "@contratados-rpg/shared/motores/v5/ficha";
import {
  criarFichaVazia, montarAgente, type AgenteItemDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";

import { listarAtaques, montarAtaque } from "./ataques-agente";
import { cabeNaCena } from "./itens-na-cena";

function criar(id: string, item: ItemEnum, parcial: Partial<AgenteItemDto> = {}): AgenteItemDto {
  return { id, item, quantidade: 1, modificacoes: {}, emUso: true, ...parcial };
}

function montar(itens: readonly AgenteItemDto[]) {
  const vazia = criarFichaVazia("");
  const entrada = montarAgente({ ...vazia, escolhas: { ...vazia.escolhas, itens } });
  const base = { entrada, calculado: calcularAgente(entrada), itens };
  return (itemId?: string, arremesso?: boolean) => montarAtaque({ ...base, itemId, arremesso });
}

describe("ataques do agente", () => {
  it("só ataca com o que está em mãos e inteiro, e o Escudo também se arremessa", () => {
    const nomes = listarAtaques([
      criar("e", ItemEnum.ESCUDO_LEVE), criar("q", ItemEnum.PISTOLA, { quebrado: true }),
      criar("g", ItemEnum.PISTOLA, { emUso: false }), criar("c", ItemEnum.COLETE_LEVE),
    ]).map(({ nome }) => nome);
    expect(nomes).toHaveLength(3);
    expect(nomes[1]).toBe(`${nomes[0]} (arremesso)`);
    expect(nomes[2]).toBe("Soco");
  });

  it("o Míssil pede a Bazuca em uso, e a Sucata nunca ataca", () => {
    const missil = criar("m", ItemEnum.MISSIL, { emUso: false });
    const sucata = criar("s", ItemEnum.SUCATA_DE_EXPLOSIVOS, { emUso: false });
    expect(listarAtaques([missil, sucata])).toHaveLength(1);
    const itens = [missil, criar("b", ItemEnum.BAZUCA)];
    expect(listarAtaques(itens).map(({ itemId }) => itemId)).toContain("m");
    expect(montar(itens)("m")).toMatchObject({ explosivo: true, corpoACorpo: false });
  });

  it("sabe se é corpo a corpo, arma de fogo ou par, e o que saiu da ficha não ataca", () => {
    const atacar = montar([
      criar("l", ItemEnum.ARMA_LEVE, { modificacoes: { [ModificacaoEnum.AKIMBO]: 1 } }),
      criar("p", ItemEnum.PISTOLA),
    ]);
    expect(atacar()).toMatchObject({ nome: "Soco", corpoACorpo: true });
    expect(atacar("l")).toMatchObject({ corpoACorpo: true, armaDeFogo: false, akimbo: true });
    expect(atacar("p")).toMatchObject({ corpoACorpo: false, armaDeFogo: true, akimbo: false });
    expect(atacar("sumiu")).toBeNull();
  });

  it("Sobrecarregar pede uma modificação, e Reforço não serve em Itens Medicinais", () => {
    const pistola = { ...criar("p", ItemEnum.PISTOLA), item: ItemEnum.PISTOLA };
    const anestesia = { ...criar("a", ItemEnum.ANESTESIA), item: ItemEnum.ANESTESIA };
    expect(cabeNaCena(HabilidadeEnum.SOBRECARREGAR, pistola)).toBe(false);
    expect(cabeNaCena(HabilidadeEnum.REFORCO, pistola)).toBe(true);
    expect(cabeNaCena(HabilidadeEnum.MODIFICACAO_IMPROVISADA, pistola)).toBe(true);
    expect(cabeNaCena(HabilidadeEnum.REFORCO, anestesia)).toBe(false);
  });
});
