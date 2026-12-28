import { AtributoEnum, ComecoAgenteEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { montarPasso } from "../../testing/rascunho-de-teste";
import { PassoAtributos } from "./passo-atributos.component";

const { DESTREZA, LUTA, VIGOR } = AtributoEnum;

describe("PassoAtributos", () => {
  it("no Nível 0, só tem os pontos da criação, por cima do que a classe dá", () => {
    const { digitar, ler, raiz, store } = montarPasso(PassoAtributos);
    expect(raiz.querySelectorAll("app-cartao")).toHaveLength(1);
    expect(ler(".pontos__contagem")).toBe("0 de 4 pontos");
    expect(raiz.textContent).toContain("+1 da classe");
    digitar('[aria-label="Luta na criação"]', "3");
    digitar('[aria-label="Vigor na criação"]', "0");
    expect(store.criacao().pontosLivres).toMatchObject({ [LUTA]: 1, [VIGOR]: -1 });
    expect(store.ficha()?.escolhas.atributos).toMatchObject({ [LUTA]: 3, [VIGOR]: 0 });
    expect(raiz.textContent).toContain("2D20, o pior");
    expect(ler(".pontos__contagem")).toBe("0 de 4 pontos");
  });

  it("avisa do que não cabe, sem proibir", () => {
    const { digitar, ler, store } = montarPasso(PassoAtributos);
    digitar('[aria-label="Destreza na criação"]', "6");
    expect(store.ficha()?.escolhas.atributos[DESTREZA]).toBe(6);
    expect(ler("app-aviso-ficha")).not.toBe("");
  });

  it("acima do Nível 0, separa os pontos dos Níveis", () => {
    const { digitar, raiz, store } = montarPasso(PassoAtributos, {
      comeco: ComecoAgenteEnum.ESCOLHIDO, escolhido: { nivel: 3, prestigio: 0 },
    });
    expect(raiz.textContent).toContain("Do Nível 1 ao 3");
    digitar('[aria-label="Luta"]', "4");
    expect(store.criacao().pontosNiveis[LUTA]).toBe(2);
    expect(store.criacao().pontosLivres[LUTA]).toBe(0);
    // Mudar a criação leva junto o que veio depois.
    digitar('[aria-label="Luta na criação"]', "3");
    expect(store.ficha()?.escolhas.atributos[LUTA]).toBe(5);
  });
});
