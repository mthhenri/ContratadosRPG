import {
  formatarAjuste, formatarComSinal, formatarDinheiro, formatarNumero,
} from "./formatar-numero";

describe("números da ficha", () => {
  it.each([[12, "12"], [0, "0"], [-3, "−3"], [2.5, "2,5"], [0.1 + 0.2, "0,3"], [4200, "4.200"],
    [-1234567.5, "−1.234.567,5"], [100, "100"]])(
    "%d vira %s", (valor, texto) => expect(formatarNumero(valor)).toBe(texto));

  it("põe o sinal no que soma e no que tira", () => {
    expect([4, 0, -4].map(formatarComSinal)).toEqual(["+4", "+0", "−4"]);
  });

  it("escreve dinheiro", () => expect(formatarDinheiro(2500)).toBe("D$ 2.500"));

  it("mostra a regra e a diferença", () => {
    expect(formatarAjuste(100, -10)).toBe("100 − 10");
    expect(formatarAjuste(18, 2)).toBe("18 + 2");
  });
});
