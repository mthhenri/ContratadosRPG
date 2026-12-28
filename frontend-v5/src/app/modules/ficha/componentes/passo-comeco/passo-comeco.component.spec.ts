import { ComecoAgenteEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { montarPasso } from "../../testing/rascunho-de-teste";
import { PassoComeco } from "./passo-comeco.component";

describe("PassoComeco", () => {
  it("tira o Nível e o Prestígio dos colegas, e quem passa a escolher parte deles", () => {
    const { clicar, digitar, ler, raiz, store } = montarPasso(PassoComeco);
    expect(ler(".comeco__resultado")).toContain("Nível 0");
    expect(raiz.textContent).not.toContain("De quem ele vem depois");

    clicar("Num esquadrão");
    clicar("+ Colega");
    digitar('[aria-label="Nível do colega 1"]', "7");
    digitar('[aria-label="Prestígio do colega 1"]', "42");
    clicar("+ Colega");
    expect(store.criacao().esquadrao).toEqual([
      { nivel: 7, prestigio: 42 }, { nivel: 7, prestigio: 42 },
    ]);
    expect(store.calculada().nivel).toBe(6);
    const { prestigio } = store.calculada();
    expect(prestigio).toBeLessThan(42);

    clicar("Escolher");
    expect(store.criacao().escolhido).toEqual({ nivel: 6, prestigio });
    digitar('[aria-label="Nível"]', "4");
    clicar("Escolher");
    expect(store.criacao().escolhido.nivel).toBe(4);

    digitar('[aria-label="Pontos do Treinamento"]', "2");
    digitar('[aria-label="Pontos do Instrutor de Esquadrão"]', "1");
    expect(store.calculada().pontosLivres.total).toBe(7);
    expect(store.ficha()?.escolhas.pontosHerdados).toEqual({ treinamento: 2, instrutor: 1 });

    clicar("Num esquadrão");
    clicar("Tirar o colega 1");
    expect(store.criacao().esquadrao).toHaveLength(1);
  });

  it("dá Amaldiçoado pelo Passado a quem sucede um Experimento contido", () => {
    const { escolher, raiz, store } = montarPasso(PassoComeco, {
      comeco: ComecoAgenteEnum.ESCOLHIDO, escolhido: { nivel: 2, prestigio: 5 },
    });
    escolher("Por que ele entra", "CONTENCAO");
    expect(raiz.textContent).toContain("recebe Amaldiçoado pelo Passado");
    expect(store.ficha()?.estado.amaldicoado).toBe(true);
  });
});
