import { montarParte } from "../../testing/ficha-de-teste";
import { CorFicha } from "./cor-ficha.component";

describe("CorFicha", () => {
  it("troca a cor num toque e volta à do site", () => {
    const { clicar, ficha, ler } = montarParte(CorFicha);
    clicar("Cor #4c8dd0");
    expect(ficha().cor).toBe("#4c8dd0");
    expect(ler(".cor-ficha__nota")).toBe("só dentro dela");
    clicar("Usar a cor do site");
    expect(ficha().cor).toBeNull();
  });

  it("não aparece para quem só vê", () => {
    const { raiz } = montarParte(CorFicha, { podeEditar: false });
    expect(raiz.querySelector("app-seletor-cor")).toBeNull();
  });
});
