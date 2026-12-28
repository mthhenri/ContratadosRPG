import type { TesteRoladoDto } from "@contratados-rpg/shared/motores/v5/rolagem";

import { guardarDado, guardarFormula, guardarTeste } from "./resultado-guardado";

describe("resultado guardado", () => {
  it("num teste, guarda todos os dados e qual valeu", () => {
    const teste: Partial<TesteRoladoDto> = { rolados: [4, 17], dado: 17, valorFixo: 5, total: 22, critico: false };
    expect(guardarTeste(teste as TesteRoladoDto)).toEqual({
      dados: [{ sinal: 1, faces: 20, valores: [4, 17], mantidos: [17], subtotal: 17 }],
      atributos: [], constante: 5, total: 22,
    });
  });

  it("junta as partes de um dano pelos lados do dado e marca o crítico", () => {
    const partes = [
      { dados: [{ faces: 6, valor: 6 }, { faces: 8, valor: 8 }], fixo: 3, total: 17, maximizada: true },
      { dados: [{ faces: 6, valor: 2 }], fixo: 0, total: 2 },
    ];
    expect(guardarFormula(...partes)).toEqual({
      dados: [
        { sinal: 1, faces: 6, valores: [6, 2], subtotal: 8 },
        { sinal: 1, faces: 8, valores: [8], subtotal: 8 },
      ],
      atributos: [], constante: 3, total: 19, critico: true,
    });
  });

  it("guarda um dado sozinho", () => {
    expect(guardarDado(4, 3)).toEqual({
      dados: [{ sinal: 1, faces: 4, valores: [3], subtotal: 3 }], atributos: [], constante: 0, total: 3,
    });
  });
});
