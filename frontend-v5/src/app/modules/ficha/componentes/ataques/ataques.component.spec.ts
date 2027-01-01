import { TestBed } from "@angular/core/testing";
import { HabilidadeEnum, ItemEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type { AgenteItemDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { CombinacoesAgente } from "../../combinacoes-agente";
import { JogoAgente } from "../../jogo-agente";
import { montarParte, type FichaDeTeste } from "../../testing/ficha-de-teste";
import { Ataques } from "./ataques.component";

const H = HabilidadeEnum;

function criarItem(
  id: string, item: ItemEnum, parcial: Partial<AgenteItemDto> = {},
): AgenteItemDto {
  return { id, item, quantidade: 1, modificacoes: {}, emUso: false, ...parcial };
}

function montar(escolhas: FichaDeTeste["escolhas"] = {}, dados: FichaDeTeste = {}) {
  const parte = montarParte(Ataques, { ...dados, escolhas });
  return {
    ...parte, jogo: TestBed.inject(JogoAgente),
    combos: () => parte.ficha().escolhas.combinacoes,
    texto: () => parte.raiz.textContent!.replace(/\s+/g, " "),
  };
}

describe("Ataques", () => {
  it("lista o que está em mãos, o soco e os Explosivos, e a Sucata não é um", () => {
    const { achar, clicar, jogo, texto } = montar({ itens: [
      criarItem("a", ItemEnum.ARMA_LEVE, { emUso: true }), criarItem("b", ItemEnum.PISTOLA),
      criarItem("g", ItemEnum.GRANADA_DE_MAO), criarItem("s", ItemEnum.SUCATA_DE_EXPLOSIVOS),
    ] });
    expect(texto()).toContain("Raio de 3 m");
    for (const nome of ["Leve", "Soco", "Granada de Mão"]) {
      expect(achar(`Atacar: ${nome}`), nome).toBeDefined();
    }
    expect(achar("Atacar: Pistola")).toBeUndefined();
    expect(texto()).not.toContain("Sucata");
    clicar("Atacar: Leve");
    expect(jogo.pedido()).toMatchObject({ janela: "ATAQUE", itemId: "a", habilidades: [] });
  });

  it("usa um combo na ordem, com as habilidades de cada golpe", () => {
    const { clicar, combos, jogo, texto } = montar({
      nivel: 5, itens: [criarItem("a", ItemEnum.ARMA_LEVE, { emUso: true })],
      habilidades: [{ id: "h", habilidade: H.FORCA_BRUTA }],
      combinacoes: [{ id: "c", nome: "Abre e fecha", passos: [
        {
          id: "p", tipo: "ATAQUE", itemId: "a", dados: 1,
          habilidades: [{ habilidade: H.FORCA_BRUTA }],
        },
        { id: "q", tipo: "ATAQUE", habilidades: [] },
      ] }],
    });
    expect(texto()).toContain("Leve + Força Bruta, depois Soco");
    clicar("Começar o combo Abre e fecha");
    expect(jogo.pedido()).toMatchObject({ itemId: "a", dados: 1, depois: [{ habilidades: [] }] });
    clicar("Tirar Abre e fecha");
    clicar("Tem certeza? Tirar Abre e fecha");
    expect(combos()).toEqual([]);
  });

  it("\"+ Combo\" abre o montador já num passo de ataque", () => {
    const { clicar } = montar();
    clicar("+ Combo");
    expect(TestBed.inject(CombinacoesAgente).editando())
      .toMatchObject({ id: null, passos: [{ tipo: "ATAQUE" }] });
  });

  it("diz o que falta num combo e não o começa sem a arma", () => {
    const { achar, texto } = montar({ combos: [{ id: "k", nome: "Velho", golpes: [
      { id: "g", itemId: "sumiu", habilidades: [{ habilidade: H.EMENDAR }] },
    ] }] });
    expect(texto()).toContain("Esta arma não está em mãos.");
    expect(texto()).toContain("O agente não tem mais: Emendar.");
    expect(achar("Começar o combo Velho")!.disabled).toBe(true);
  });

  it("quem só lê vê os ataques sem poder rolar", () => {
    const { achar, texto } = montar({}, { podeEditar: false });
    expect(texto()).toContain("Soco");
    expect(achar("Atacar: Soco")).toBeUndefined();
    expect(achar("+ Combo")).toBeUndefined();
  });
});
