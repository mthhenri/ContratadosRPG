import { CondicaoEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { montarParte } from "../../testing/ficha-de-teste";
import { Defesas } from "./defesas.component";

describe("Defesas", () => {
  it("mostra a Defesa, as três reações e as seis resistências", () => {
    const { ler, raiz } = montarParte(Defesas);
    expect(raiz.querySelectorAll(".defesas__quadro")).toHaveLength(4);
    expect(raiz.querySelectorAll(".defesas__resistencia")).toHaveLength(6);
    expect(ler(".defesas")).not.toContain("Não pode agora");
  });

  it("marca a reação que uma condição impede, e o número continua lá", () => {
    const { raiz } = montarParte(Defesas, {
      estado: { condicoes: [{ id: "c", condicao: CondicaoEnum.ELETRIFICADO }] },
    });
    const impedidas = raiz.querySelectorAll(".defesas__quadro--impedida");
    expect(impedidas).toHaveLength(1);
    expect(impedidas[0].textContent).toContain("Esquivar");
    expect(impedidas[0].querySelector("app-numero-ficha")?.textContent?.trim()).toMatch(/\d/);
  });
});
