import { AtributoEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { montarParte } from "../../testing/ficha-de-teste";
import { Mutacoes } from "./mutacoes.component";

describe("Mutacoes", () => {
  it("põe, muda os dados do agente, avisa a repetida e tira", () => {
    const { clicar, escolher, ficha, ler, raiz, salvar } = montarParte(Mutacoes);
    clicar("Escolher mutação");
    escolher("+1 dado em", AtributoEnum.SENTIDOS);
    salvar();
    expect(ficha().escolhas.mutacoes).toEqual([{
      id: expect.any(String), tipo: "MENTE",
      ganho: AtributoEnum.SENTIDOS, perda: AtributoEnum.FORCA,
    }]);
    expect(ler("app-aviso-ficha")).toBe("");
    clicar("Escolher mutação");
    salvar();
    expect(ler("app-aviso-ficha")).toContain("mais de uma mutação");
    const tirar = raiz.querySelector<HTMLButtonElement>("[aria-label^=Tirar]")!;
    tirar.click();
    expect(ficha().escolhas.mutacoes).toHaveLength(2);
    tirar.click();
    expect(ficha().escolhas.mutacoes).toHaveLength(1);
  });

  it("trocar o tipo troca os alvos", () => {
    const { clicar, escolher, ficha, salvar } = montarParte(Mutacoes);
    clicar("Escolher mutação");
    escolher("Tipo", "CORPO");
    salvar();
    expect(ficha().escolhas.mutacoes[0]).toMatchObject({ tipo: "CORPO", ganho: "FISICO" });
  });
});
