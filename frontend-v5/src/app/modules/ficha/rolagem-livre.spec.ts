import { rolarLivre, somarDado, somarFixo } from "./rolagem-livre";

const ATRIBUTOS = {
  DESTREZA: 2, FORCA: 3, LUTA: 2, PONTARIA: 1, VIGOR: 1,
  INTELECTO: 1, MEDICINA: 1, SENTIDOS: 1, SOCIAL: 1, VONTADE: 1,
} as const;

/** Os dados saem na ordem escrita aqui. */
function sortear(...valores: number[]) {
  return () => valores.shift()!;
}

describe("rolarLivre", () => {
  it("soma os dados e o que vem além deles", () => {
    const [rolagem] = rolarLivre("2d6 + 4", ATRIBUTOS, 1, sortear(5, 2));

    expect(rolagem.total).toBe(11);
    expect(rolagem.fixo).toBe(4);
    expect(rolagem.detalhe).toBe("2d6 + 4 (5, 2)");
    expect(rolagem.resultado).toEqual({
      dados: [{ sinal: 1, faces: 6, valores: [5, 2], subtotal: 7 }],
      atributos: [], constante: 4, total: 11,
    });
  });

  it("marca o dado que não vale e o que é tirado da conta", () => {
    const [rolagem] = rolarLivre("2d20kh1 - 1d4", ATRIBUTOS, 1, sortear(3, 17, 2));

    expect(rolagem.total).toBe(15);
    expect(rolagem.fixo).toBe(0);
    expect(rolagem.dados.map(({ descartado }) => descartado)).toEqual([true, false, false]);
    expect(rolagem.resultado.dados.map(({ sinal, subtotal }) => [sinal, subtotal]))
      .toEqual([[1, 17], [-1, 2]]);
  });

  it("guarda de que dano é cada dado e quanto saiu de cada tipo", () => {
    const [rolagem] = rolarLivre(
      "2d6 + 3 [Físico] + 1d4 [Balístico] + 1d8", ATRIBUTOS, 1, sortear(5, 2, 3, 7),
    );

    expect(rolagem.dados.map(({ dano }) => dano))
      .toEqual(["FISICO", "FISICO", "BALISTICO", undefined]);
    expect(rolagem.danos.map(({ codigo, total }) => [codigo, total]))
      .toEqual([["FISICO", 10], ["BALISTICO", 3], [undefined, 7]]);
    expect(rolagem.resultado.dados.map(({ codigoDano }) => codigoDano))
      .toEqual(["FISICO", "BALISTICO", undefined]);
    expect(rolagem.resultado.danos).toEqual(rolagem.danos);
  });

  it("repete a fórmula inteira e recusa o que não entende", () => {
    expect(rolarLivre("(1d6)#3", ATRIBUTOS, 1, sortear(1, 2, 3))).toHaveLength(3);
    expect(() => rolarLivre("2d6 + abc", ATRIBUTOS, 1)).toThrow("Não entendi");
  });
});

describe("montar tocando nos dados", () => {
  it("soma ao termo do dado ou acrescenta", () => {
    expect(somarDado("", 6)).toBe("1D6");
    expect(somarDado("1D6", 6)).toBe("2D6");
    expect(somarDado("1D6", 20)).toBe("1D6 + 1D20");
    expect(somarDado("1d100", 10)).toBe("1d100 + 1D10");
  });

  it("mexe no número do fim", () => {
    expect(somarFixo("1D6", 1)).toBe("1D6 + 1");
    expect(somarFixo("1D6 + 1", -1)).toBe("1D6");
    expect(somarFixo("1D6 + 1", -1 - 1)).toBe("1D6 - 1");
    expect(somarFixo("", -1)).toBe("-1");
  });
});
