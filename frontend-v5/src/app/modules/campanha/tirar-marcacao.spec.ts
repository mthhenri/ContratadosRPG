import { tirarMarcacao } from "./tirar-marcacao";

describe("tirarMarcacao", () => {
  it("deixa só o texto, numa linha", () => {
    expect(tirarMarcacao("# Título\n\n- **um** item\n- [outro](https://exemplo.com)<br />fim"))
      .toBe("Título um item outro fim");
  });
});
