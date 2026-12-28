import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import {
  AtributoEnum, HabilidadeEnum, ItemEnum, MaestriaEnum, PatenteEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import { criarFichaVazia, type AgenteItemDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { InventarioAgente } from "./inventario-agente";
import { montarParte, type FichaDeTeste } from "./testing/ficha-de-teste";

@Component({ template: "" })
class Vazia {}

const ATRIBUTOS = { ...criarFichaVazia("").escolhas.atributos, [AtributoEnum.FORCA]: 3 };

function criar(id: string, item: ItemEnum, parcial: Partial<AgenteItemDto> = {}): AgenteItemDto {
  return { id, item, quantidade: 1, modificacoes: {}, emUso: false, ...parcial };
}

function montar(itens: readonly AgenteItemDto[] = [], dados: FichaDeTeste = {}) {
  const parte = montarParte(Vazia, {
    ...dados,
    escolhas: { atributos: ATRIBUTOS, itens, ...dados.escolhas },
    estado: { dinheiro: 2000, ...dados.estado },
  });
  const inventario = TestBed.inject(InventarioAgente);
  return {
    ...parte, inventario,
    itens: () => parte.ficha().escolhas.itens,
    dinheiro: () => parte.ficha().estado.dinheiro,
    pegar: (id: string) => inventario.doLivro().find((item) => item.id === id)!,
  };
}

describe("InventarioAgente", () => {
  it("compra e desconta numa mudança só, mesmo sem dinheiro", () => {
    const { dinheiro, inventario, itens, mudar } = montar();
    inventario.adicionar(ItemEnum.ARMADURA_PESADA, "PAGO");
    expect(mudar).toHaveBeenCalledTimes(1);
    expect(dinheiro()).toBe(-1000);
    expect(itens()).toEqual([{
      id: expect.any(String), item: ItemEnum.ARMADURA_PESADA, quantidade: 1, modificacoes: {},
      emUso: true,
    }]);
  });

  it("o inicial e o que entra sem pagar não descontam", () => {
    const { dinheiro, inventario, itens } = montar();
    inventario.adicionar(ItemEnum.PISTOLA, "INICIAL");
    inventario.adicionar(ItemEnum.LOCKPICK, "SEM_PAGAR");
    expect(dinheiro()).toBe(2000);
    expect(itens().map(({ inicial }) => inicial)).toEqual([true, undefined]);
    expect(inventario.inicial()).toEqual({ custo: 500, peso: 1 });
  });

  it("junta na mesma linha só o que é igual", () => {
    const { inventario, itens } = montar([
      criar("a", ItemEnum.BANDAGEM), criar("b", ItemEnum.MOLOTOV, { modificacoes: { ALCANCE: 1 } }),
      criar("c", ItemEnum.PISTOLA),
    ]);
    inventario.adicionar(ItemEnum.BANDAGEM, "PAGO");
    inventario.adicionar(ItemEnum.MOLOTOV, "PAGO");
    inventario.adicionar(ItemEnum.PISTOLA, "PAGO");
    inventario.adicionar(ItemEnum.BANDAGEM, "INICIAL");
    expect(itens().map(({ item, quantidade }) => [item, quantidade])).toEqual([
      [ItemEnum.BANDAGEM, 2], [ItemEnum.MOLOTOV, 1], [ItemEnum.PISTOLA, 1], [ItemEnum.MOLOTOV, 1],
      [ItemEnum.PISTOLA, 1], [ItemEnum.BANDAGEM, 1],
    ]);
  });

  it("o que se veste entra em uso só se houver lugar", () => {
    const { inventario, itens } = montar();
    inventario.adicionar(ItemEnum.FUZIL_DE_ASSALTO, "SEM_PAGAR");
    inventario.adicionar(ItemEnum.PISTOLA, "SEM_PAGAR");
    inventario.adicionar(ItemEnum.COLETE_LEVE, "SEM_PAGAR");
    inventario.adicionar(ItemEnum.COLETE_TATICO, "SEM_PAGAR");
    expect(itens().map(({ emUso }) => emUso)).toEqual([true, false, true, false]);
  });

  it("a munição entra na arma que está sem", () => {
    const { inventario, itens } = montar([
      criar("p1", ItemEnum.PISTOLA), criar("p2", ItemEnum.PISTOLA),
      criar("m1", ItemEnum.MUNICAO_9MM, { armaId: "p1", modificacoes: { INSTAVEL: 1 } }),
    ]);
    inventario.adicionar(ItemEnum.MUNICAO_9MM, "PAGO");
    expect(itens().at(-1)).toMatchObject({ item: ItemEnum.MUNICAO_9MM, armaId: "p2" });
    inventario.adicionar(ItemEnum.MUNICAO_9MM, "PAGO");
    expect(itens().at(-1)).toMatchObject({ quantidade: 2 });
  });

  it("gasta cena a cena, o dobro no par, e o último sai", () => {
    const { inventario, itens, pegar } = montar([
      criar("p", ItemEnum.PISTOLA, { modificacoes: { AKIMBO: 1 } }),
      criar("m", ItemEnum.MUNICAO_9MM, { quantidade: 2, armaId: "p", gastos: 2 }),
      criar("b", ItemEnum.BANDAGEM),
    ]);
    inventario.gastar(pegar("m"));
    expect(pegar("m")).toMatchObject({ quantidade: 1, gastos: 1 });
    inventario.gastar(pegar("m"));
    inventario.gastar(pegar("b"));
    expect(itens().map(({ id }) => id)).toEqual(["p"]);
  });

  it("uma arma usa uma munição só, e tirar a arma solta a dela", () => {
    const { inventario, pegar } = montar([
      criar("p", ItemEnum.PISTOLA), criar("m1", ItemEnum.MUNICAO_9MM, { armaId: "p" }),
      criar("m2", ItemEnum.MUNICAO_9MM, { modificacoes: { INSTAVEL: 1 } }),
    ]);
    inventario.alterar("m2", { armaId: "p" });
    expect([pegar("m1").armaId, pegar("m2").armaId]).toEqual([undefined, "p"]);
    inventario.tirar(pegar("p"), 1);
    expect(pegar("m2").armaId).toBeUndefined();
  });

  it("modificar cobra o que entrou, e o que saiu só volta quando a Fundação recolhe", () => {
    const { dinheiro, inventario, pegar } = montar([
      criar("p", ItemEnum.PISTOLA, { modificacoes: { CALIBRE: 2 } }),
      criar("m", ItemEnum.MUNICAO_9MM, { quantidade: 3 }),
    ]);
    const pagar = { pagar: true, devolucao: "NADA" } as const;
    inventario.modificar(pegar("p"), { MIRA_LASER: 1 }, pagar);
    expect(dinheiro()).toBe(1500);
    inventario.modificar(pegar("p"), {}, { pagar: true, devolucao: "MISSAO" });
    expect(dinheiro()).toBe(1875);
    inventario.modificar(pegar("p"), { CALIBRE: 1 }, { pagar: false, devolucao: "NADA" });
    inventario.modificar(pegar("p"), {}, { pagar: true, devolucao: "QUEDA" });
    expect(dinheiro()).toBe(2125);
    inventario.modificar(pegar("m"), { INSTAVEL: 1 }, pagar);
    expect(dinheiro()).toBe(1825);
  });

  it("vende pela metade, e por um quarto o que ficou acima da Patente", () => {
    const { dinheiro, ficha, inventario, itens, pegar } = montar([
      criar("g", ItemEnum.GRANADA_DE_MAO, { quantidade: 3, naPochete: 2 }),
      criar("p", ItemEnum.PISTOLA, { modificacoes: { CALIBRE: 3 } }),
    ], { estado: { dinheiro: 0, prestigio: 4, patente: PatenteEnum.OPERADOR } });
    inventario.vender(pegar("g"), 2);
    expect(dinheiro()).toBe(350);
    expect(pegar("g")).toMatchObject({ quantidade: 1, naPochete: 1 });
    inventario.ficarAcimaDaPatente(pegar("p"));
    expect(ficha().estado.prestigio).toBe(3);
    inventario.vender(pegar("p"), 1);
    expect(dinheiro()).toBe(850);
    expect(itens()).toHaveLength(1);
  });

  it("conserta no Arsenal pelo peso, ou em campo de graça", () => {
    const { dinheiro, inventario, pegar } = montar([
      criar("e", ItemEnum.ESCUDO_LEVE, { quebrado: true }),
      criar("f", ItemEnum.ESCUDO_LEVE, { quebrado: true }),
    ]);
    inventario.consertar(pegar("e"), true);
    inventario.consertar(pegar("f"), false);
    expect(dinheiro()).toBe(1950);
    expect([pegar("e").quebrado, pegar("f").quebrado]).toEqual([undefined, undefined]);
  });

  it("separa uma unidade, inteira e solta", () => {
    const { inventario, itens, pegar } = montar([
      criar("m", ItemEnum.MUNICAO_9MM, { quantidade: 3, gastos: 1, armaId: "p" }),
      criar("p", ItemEnum.PISTOLA),
    ]);
    inventario.separar(pegar("m"));
    expect(pegar("m")).toMatchObject({ quantidade: 2, gastos: 1, armaId: "p" });
    expect(itens().at(-1)).toEqual({
      id: expect.any(String), item: ItemEnum.MUNICAO_9MM, quantidade: 1, modificacoes: {},
      emUso: false,
    });
  });

  it("o Paiol e a Mão Pesada entram nas conferências", () => {
    const itens = [
      criar("a", ItemEnum.ARMA_GRANDE, { emUso: true }),
      criar("p", ItemEnum.PISTOLA, { emUso: true }),
      criar("g", ItemEnum.GRANADA_DE_MAO),
    ];
    const { inventario, pegar } = montar(itens, {
      escolhas: {
        maestria: MaestriaEnum.MAO_PESADA,
        habilidades: [{ id: "h", habilidade: HabilidadeEnum.PAIOL }],
      },
    });
    expect(inventario.avisosDeUso()).toEqual([]);
    expect(inventario.pesar(pegar("g")).total).toBe(0.5);
  });
});
