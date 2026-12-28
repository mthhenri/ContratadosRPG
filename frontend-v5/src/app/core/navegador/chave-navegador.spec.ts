import { chaveNavegador } from "./chave-navegador";

describe("chaveNavegador", () => {
  it("põe v5 no começo, para não encontrar o que o site da 4.1.4 guardou", () => {
    expect(chaveNavegador("sessao")).toBe("v5:contratados-rpg:sessao");
  });
});
