import {
  AtributoEnum, CondicaoEnum, MaestriaEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import { criarFichaVazia } from "@contratados-rpg/shared/motores/v5/gravacao";

import { montarParte } from "../../testing/ficha-de-teste";
import { Condicoes } from "../condicoes/condicoes.component";
import { Maestria } from "./maestria.component";

const { atributos } = criarFichaVazia("Agente").escolhas;

describe("Maestria", () => {
  it("escolhe uma, avisa o atributo que falta e tira", () => {
    const { clicar, ficha, ler } = montarParte(Maestria);
    clicar("Escolher Maestria");
    clicar("Escolher Organismo Teimoso");
    expect(ficha().escolhas.maestria).toBe(MaestriaEnum.ORGANISMO_TEIMOSO);
    expect(ler("app-aviso-ficha")).not.toBe("");
    clicar("Tirar Organismo Teimoso");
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
    const { clicar, escolher, ficha, raiz } = montarParte(Maestria, {
      escolhas: { maestria: MaestriaEnum.ORGANISMO_TEIMOSO },
    });
    escolher("Imune a", CondicaoEnum.SANGRAMENTO);
    expect(ficha().escolhas.condicaoMaestria).toBe(CondicaoEnum.SANGRAMENTO);
    clicar("Editar Organismo Teimoso");
    const outra = [...raiz.querySelectorAll<HTMLButtonElement>("[aria-label^='Escolher ']")][0];
    outra.click();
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
