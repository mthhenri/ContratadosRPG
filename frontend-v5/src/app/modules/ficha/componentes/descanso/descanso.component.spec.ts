import { DescansoEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { JogoAgente } from "../../jogo-agente";
import { montarParte } from "../../testing/ficha-de-teste";
import { Descanso } from "./descanso.component";

describe("Descanso", () => {
  it("mostra o que cada tipo devolve e abre a janela no tipo tocado", () => {
    const { raiz, tela } = montarParte(Descanso);
    const tipos = [...raiz.querySelectorAll<HTMLButtonElement>(".descanso__tipo")];
    expect(tipos.map((tipo) => tipo.querySelector(".descanso__nome")!.textContent))
      .toEqual(["Curto", "Médio", "Longo"]);
    expect(tipos[0].getAttribute("aria-label")).toContain("e 0 de Vida");

    const jogo = tela.debugElement.injector.get(JogoAgente);
    const abrir = vi.spyOn(jogo, "abrir");
    tipos[1].click();
    expect(abrir).toHaveBeenCalledWith({ janela: "DESCANSO", tipo: DescansoEnum.MEDIO });
  });

  it("quem só vê não descansa", () => {
    const { raiz } = montarParte(Descanso, { podeEditar: false });
    expect(raiz.querySelector(".descanso__tipo")).toBeNull();
  });
});
