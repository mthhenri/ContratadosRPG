import {
  AtributoEnum, CondicaoEnum, MaestriaEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import { criarFichaVazia } from "@contratados-rpg/shared/motores/v5/gravacao";

import { montarParte } from "../../testing/ficha-de-teste";
import { Condicoes } from "../condicoes/condicoes.component";
import { Maestria } from "./maestria.component";

const { atributos } = criarFichaVazia("Agente").escolhas;

/** Abre o menu do cartão e toca na ação. */
function acionar({ raiz, tela }: ReturnType<typeof montarParte<Maestria>>, acao: string) {
  raiz.querySelector<HTMLButtonElement>("[aria-label='Ações de Organismo Teimoso']")!.click();
  tela.detectChanges();
  [...raiz.querySelectorAll<HTMLElement>("[role=menuitem]")]
    .find(({ textContent }) => textContent!.trim() === acao)!.click();
  tela.detectChanges();
  // Excluir pede o segundo clique.
  [...raiz.querySelectorAll<HTMLElement>("[role=menuitem]")]
    .find(({ textContent }) => textContent!.trim() === "Tem certeza?")?.click();
  tela.detectChanges();
}

describe("Maestria", () => {
  it("escolhe uma, avisa o atributo que falta e tira", () => {
    const parte = montarParte(Maestria);
    const { clicar, ficha, ler } = parte;
    clicar("Escolher Maestria");
    clicar("Vigor 1");
    clicar("Escolher Organismo Teimoso");
    expect(ficha().escolhas.maestria).toBe(MaestriaEnum.ORGANISMO_TEIMOSO);
    expect(ler("app-aviso-ficha")).not.toBe("");
    acionar(parte, "Excluir");
    expect(ficha().escolhas.maestria).toBeNull();
  });

  it("não avisa quem tem o atributo", () => {
    const { ler } = montarParte(Maestria, {
      escolhas: {
        maestria: MaestriaEnum.ORGANISMO_TEIMOSO,
        atributos: { ...atributos, [AtributoEnum.VIGOR]: 6 },
      },
    });
    expect(ler("app-aviso-ficha")).toBe("");
  });

  it("o Organismo Teimoso guarda a condição, e outra Maestria a apaga", () => {
    const parte = montarParte(Maestria, {
      escolhas: { maestria: MaestriaEnum.ORGANISMO_TEIMOSO },
    });
    const { escolher, ficha, raiz } = parte;
    escolher("Imune a", CondicaoEnum.SANGRAMENTO);
    expect(ficha().escolhas.condicaoMaestria).toBe(CondicaoEnum.SANGRAMENTO);
    acionar(parte, "Editar");
    raiz.querySelector<HTMLButtonElement>("[aria-label^='Vigor ']")!.click();
    parte.tela.detectChanges();
    raiz.querySelector<HTMLButtonElement>("[aria-label='Trocar por De Pé']")!.click();
    expect(ficha().escolhas.condicaoMaestria).toBeNull();
  });

  it("as Condições avisam a que ele deixa imune", () => {
    const { ler } = montarParte(Condicoes, {
      escolhas: {
        maestria: MaestriaEnum.ORGANISMO_TEIMOSO, condicaoMaestria: CondicaoEnum.SANGRAMENTO,
      },
      estado: { condicoes: [{ id: "1", condicao: CondicaoEnum.SANGRAMENTO }] },
    });
    expect(ler("app-aviso-ficha")).toContain("imune a Sangramento");
  });
});
