import { AtributoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { criarFichaVazia } from "@contratados-rpg/shared/motores/v5/gravacao";
import { vi } from "vitest";

import type { LugarNoCombate } from "../../combate-da-ficha";
import { marcarDados } from "../../testing/dados-marcados";
import { montarParte } from "../../testing/ficha-de-teste";
import { JanelaIniciativa } from "./janela-iniciativa.component";

describe("JanelaIniciativa", () => {
  const FALTA: LugarNoCombate = { semIniciativa: true, emAndamento: false, ehAVez: false };

  function montar(lugar?: LugarNoCombate) {
    const { atributos } = criarFichaVazia("").escolhas;
    const montada = montarParte(JanelaIniciativa, { lugar, escolhas: { atributos: {
      ...atributos, [AtributoEnum.DESTREZA]: 2, [AtributoEnum.SENTIDOS]: 1,
    } } });
    marcarDados([1, 6], [5, 6], [6, 6]);
    montada.clicar("Rolar 2D6");
    return montada;
  }

  afterEach(() => vi.restoreAllMocks());

  it("no combate, manda o total que ficou depois da rerolagem, ao fechar", () => {
    const { combate, ler, raiz, tela } = montar(FALTA);
    expect(ler('p[role="status"]')).toContain("Resta 1");
    raiz.querySelector<HTMLButtonElement>("app-dados-rolados button")!.click();
    tela.detectChanges();
    expect(ler('p[role="status"]')).toBe("Ao fechar, ela entra na ordem do combate.");
    expect(combate.dizerIniciativa).not.toHaveBeenCalled();
    tela.destroy();
    expect(combate.dizerIniciativa).toHaveBeenCalledExactlyOnceWith(7, 11);
  });

  it("quem já tem a Iniciativa rola só para si", () => {
    const { combate, tela } = montar({ ...FALTA, semIniciativa: false });
    tela.destroy();
    expect(combate.dizerIniciativa).not.toHaveBeenCalled();
  });

  it("fora de um combate, o total é dito ao Mestre", () => {
    const { ler, raiz, tela } = montar();
    raiz.querySelector<HTMLButtonElement>("app-dados-rolados button")!.click();
    tela.detectChanges();
    expect(ler('p[role="status"]')).toBe("Diga o total ao Mestre.");
  });
});
