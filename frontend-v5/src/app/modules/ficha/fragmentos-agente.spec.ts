import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import {
  DescansoEnum, ItemEnum, ModuloFragmentoEnum, MoldeDomEnum, TipoDanoEnum, UsoFragmentoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import type {
  AgenteFragmentoDto, AgenteItemDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";

import { FragmentosAgente, nomearDom, nomearFragmento } from "./fragmentos-agente";
import { InventarioAgente } from "./inventario-agente";
import { JogoAgente } from "./jogo-agente";
import { montarParte, type FichaDeTeste } from "./testing/ficha-de-teste";

@Component({ template: "" })
class Vazia {}

const { ACOPLADO, FORJADO, NA_CARNE, NO_ESTOJO, SOLTO } = UsoFragmentoEnum;
const { V, VI, VII, ZERO } = ModuloFragmentoEnum;
const [CURTO, LONGO] = [{ tipo: DescansoEnum.CURTO }, { tipo: DescansoEnum.LONGO }];
const DANO = { molde: MoldeDomEnum.DANO, tipo: { tipo: TipoDanoEnum.FISICO } } as const;

function criar(id: string, parcial: Partial<AgenteFragmentoDto> = {}): AgenteFragmentoDto {
  return { id, modulo: VI, doms: [DANO], uso: SOLTO, forma: NA_CARNE, ...parcial };
}
function criarItem(
  id: string, item: ItemEnum, parcial: Partial<AgenteItemDto> = {},
): AgenteItemDto {
  return { id, item, quantidade: 1, modificacoes: {}, emUso: false, ...parcial };
}

function montar(
  fragmentos: readonly AgenteFragmentoDto[] = [], itens: readonly AgenteItemDto[] = [],
  dados: FichaDeTeste = {},
) {
  const parte = montarParte(Vazia, {
    escolhas: { nivel: 8, fragmentos, itens, ...dados.escolhas },
    estado: { dinheiro: 1000, ...dados.estado },
  });
  return {
    ...parte, fragmentos: TestBed.inject(FragmentosAgente),
    jogo: TestBed.inject(JogoAgente),
    lista: () => parte.ficha().escolhas.fragmentos,
    itens: () => parte.ficha().escolhas.itens,
    estado: () => parte.ficha().estado,
  };
}

describe("FragmentosAgente", () => {
  it("o que chega entra solto, e a compra desconta no mesmo envio", () => {
    const { estado, fragmentos, lista, mudar } = montar();
    const novo = { modulo: VII, doms: [DANO], forma: ACOPLADO } as const;
    fragmentos.adicionar(novo, "COMPRADO", null);
    expect(mudar).toHaveBeenCalledTimes(1);
    expect(lista()).toEqual([{ ...novo, id: expect.any(String), uso: SOLTO }]);
    expect(estado().dinheiro).toBe(700);
    fragmentos.adicionar(novo, "SEM_PAGAR", null);
    expect(estado().dinheiro).toBe(700);
  });

  it("o Forjado e o item entram e saem juntos", () => {
    const { estado, fragmentos, itens, lista } = montar();
    fragmentos.adicionar(
      { modulo: VI, doms: [DANO], forma: FORJADO }, "SEM_PAGAR", ItemEnum.PISTOLA,
    );
    expect(itens()).toMatchObject([{ item: ItemEnum.PISTOLA, forjado: true, emUso: true }]);
    expect(lista()).toMatchObject([{ uso: FORJADO, itemId: itens()[0].id }]);
    fragmentos.tirar(lista()[0], true);
    expect([lista(), itens()]).toEqual([[], []]);
    expect(estado().dinheiro).toBe(1300);
  });

  it("vender o item acoplado deixa o fragmento solto", () => {
    const { fragmentos, itens, lista } = montar(
      [criar("a", { uso: ACOPLADO, itemId: "p" })], [criarItem("p", ItemEnum.PISTOLA)],
    );
    TestBed.inject(InventarioAgente).tirar(itens()[0], 1);
    expect(fragmentos.lista()).toBe(lista());
    expect(lista()).toEqual([criar("a")]);
  });

  it("arrancar da carne deixa a Rejeição Biológica; desacoplar, não", () => {
    const { estado, fragmentos, lista } = montar(
      [criar("a", { uso: ACOPLADO, itemId: "p" }), criar("b", { uso: NA_CARNE })],
      [criarItem("p", ItemEnum.PISTOLA)],
    );
    fragmentos.soltar(lista()[0]);
    expect(estado().rejeicaoBiologica).toBeFalsy();
    fragmentos.soltar(lista()[1]);
    expect(estado().rejeicaoBiologica).toBe(true);
    expect(lista().map(({ uso }) => uso)).toEqual([SOLTO, SOLTO]);
    fragmentos.encerrarRejeicao();
    expect(estado().rejeicaoBiologica).toBeFalsy();
  });

  it("cada Estojo inteiro guarda um, e quem entra adormece", () => {
    const { fragmentos, lista } = montar(
      [criar("a", { desperto: true }), criar("b")],
      [
        criarItem("q", ItemEnum.ESTOJO_DE_CONTENCAO, { quebrado: true }),
        criarItem("e", ItemEnum.ESTOJO_DE_CONTENCAO),
      ],
    );
    fragmentos.guardar(lista()[0]);
    expect(lista()[0]).toEqual(criar("a", { uso: NO_ESTOJO, itemId: "e" }));
    expect(fragmentos.estojoLivre()).toBeNull();
    fragmentos.guardar(lista()[1]);
    expect(lista()[1].uso).toBe(SOLTO);
  });

  it("só oferece o item que ainda tem encaixe: o par tem dois, o Forjado nenhum", () => {
    const { fragmentos } = montar(
      [
        criar("a", { uso: ACOPLADO, itemId: "cheio" }),
        criar("b", { uso: ACOPLADO, itemId: "par" }),
        criar("c", { uso: FORJADO, itemId: "forjado" }),
      ],
      [
        criarItem("cheio", ItemEnum.PISTOLA), criarItem("par", ItemEnum.PISTOLA, {
          modificacoes: { AKIMBO: 1 },
        }),
        criarItem("forjado", ItemEnum.ARMA_LEVE, { forjado: true }),
        criarItem("municao", ItemEnum.MUNICAO_9MM),
        criarItem("estojo", ItemEnum.ESTOJO_DE_CONTENCAO),
        criarItem("livre", ItemEnum.COLETE_LEVE),
      ],
    );
    expect(fragmentos.itensLivres().map(({ id }) => id)).toEqual(["par", "livre"]);
  });

  it("a Exigência quebrada adormece até o descanso longo", () => {
    const { fragmentos, jogo, lista } = montar([criar("a", { uso: NA_CARNE })]);
    fragmentos.despertar(lista()[0]);
    expect(lista()[0].desperto).toBe(true);
    fragmentos.quebrarExigencia(lista()[0]);
    expect(lista()[0]).toEqual(criar("a", { uso: NA_CARNE, exigenciaQuebrada: true }));
    jogo.descansar(CURTO);
    expect(lista()[0].exigenciaQuebrada).toBe(true);
    jogo.descansar(LONGO);
    expect(lista()[0].exigenciaQuebrada).toBeUndefined();
  });

  it("só o descanso longo separa o par Forjado", () => {
    const { fragmentos, itens, jogo } = montar(
      [criar("a", { uso: FORJADO, itemId: "p" })],
      [criarItem("p", ItemEnum.PISTOLA, { forjado: true, modificacoes: { AKIMBO: 1 } })],
    );
    expect(fragmentos.pares().map(({ id }) => id)).toEqual(["p"]);
    jogo.descansar(CURTO, ["p"]);
    expect(itens()[0].modificacoes).toEqual({ AKIMBO: 1 });
    jogo.descansar(LONGO, ["p"]);
    expect(itens()[0].modificacoes).toEqual({});
  });

  it("dá nome ao fragmento e ao Dom", () => {
    expect(nomearFragmento({ modulo: V })).toBe("Fragmento de Módulo V");
    expect(nomearFragmento({ modulo: ZERO, nome: "Olho" })).toBe("Olho");
    expect(nomearDom(DANO)).toBe("Dano (Físico)");
    expect(nomearDom({ molde: MoldeDomEnum.DANO, tipo: null })).toBe("Dano (Sem tipo)");
    expect(nomearDom({ molde: MoldeDomEnum.DOMINIO, atributo: null }))
      .toBe("Domínio (DT de personagem)");
  });
});
