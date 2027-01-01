import { AtributoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { ATRIBUTOS } from "@contratados-rpg/shared/motores/v5/atributos";
import type { Atributos } from "@contratados-rpg/shared/motores/v5/atributos";

import { analisarFormula, escreverFormula } from "./montador-modelo";
import {
  criarTesteInicial, escreverTesteMontador, lerTesteMontador, trocarAtributo,
  type AmbienteMontador,
} from "./montador-teste";

const ZERADOS = Object.fromEntries(ATRIBUTOS.map((atributo) => [atributo, 0])) as Atributos;

const AMBIENTE: AmbienteMontador = {
  atributos: { ...ZERADOS, [AtributoEnum.LUTA]: 4, [AtributoEnum.FORCA]: 2 },
  nivel: 3,
  ajustes: { [AtributoEnum.LUTA]: { dados: 1, modificador: 2 } },
};

function ler(texto: string) {
  const analise = analisarFormula(texto);
  return analise.estado === "PECAS" ? lerTesteMontador(analise.formula) : null;
}

describe("montador: o teste de atributo", () => {
  it("leva para o teste novo o que a ficha soma ao atributo", () => {
    const teste = criarTesteInicial(AtributoEnum.LUTA, AMBIENTE);
    expect(escreverFormula(escreverTesteMontador(teste))).toBe("{LUT+1}d20 + 2");
  });

  it("troca o ajuste da ficha junto com o atributo e mantém o que foi posto à mão", () => {
    const inicial = criarTesteInicial(AtributoEnum.LUTA, AMBIENTE);
    const trocar = (teste: typeof inicial) => escreverFormula(
      escreverTesteMontador(trocarAtributo(teste, AtributoEnum.FORCA, AMBIENTE)));

    expect(trocar(inicial)).toBe("{FOR}d20");
    expect(trocar({ ...inicial, bonus: 5, margem: 2 })).toBe("{FOR}d20cm2 + 5");
  });

  it("volta do texto para os mesmos controles", () => {
    const texto = "({LUT-1}d20cm3 + NIV + 4)#2";
    const teste = ler(texto)!;
    expect(teste).toMatchObject({ extra: -1, margem: 3, nivel: true, bonus: 4, repeticoes: 2 });
    expect(escreverFormula(escreverTesteMontador(teste))).toBe(texto);
  });

  it.each(["2D6 + FOR", "{LUT+FOR}d20", "{LUT}d20 + 1D4", "{LUT}d20 [Físico]"])(
    "deixa %s para o editor de termos",
    (texto) => expect(ler(texto)).toBeNull(),
  );
});
