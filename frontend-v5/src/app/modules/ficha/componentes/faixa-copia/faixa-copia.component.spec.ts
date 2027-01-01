import {
  ArquetipoEnum, ClasseEnum, HabilidadeEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import type { AgenteFichaDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { montarParte, type FichaDeTeste } from "../../testing/ficha-de-teste";
import { FaixaCopia } from "./faixa-copia.component";

describe("FaixaCopia", () => {
  const montar = (dados: FichaDeTeste = {}) => {
    const parte = montarParte(FaixaCopia, {
      ...dados, copiaDe: { fichaId: 3, data: "2026-12-28T15:00:00.000Z" },
    });
    const pedidos: string[] = [];
    parte.tela.componentInstance.pediuParte
      .subscribe(({ aba, alvo }) => pedidos.push(`${aba} ${alvo}`));
    return { ...parte, pedidos };
  };
  const habilidade = (qual: HabilidadeEnum) => ({ id: qual, habilidade: qual, nivel: 0 });
  const personalidade = { palavra: "Calmo", significado: "", estagios: [] };
  const origem = {
    nome: "Origem", area: null, assuntos: [], cicatriz: null,
  } as unknown as AgenteFichaDto["escolhas"]["origem"];

  /** Toca no aviso e no item do menu. */
  const ir = ({ raiz, tela }: ReturnType<typeof montar>, qual: string) => {
    raiz.querySelector<HTMLButtonElement>("button")!.click();
    tela.detectChanges();
    [...raiz.querySelectorAll<HTMLElement>("[role=menuitem]")]
      .find(({ textContent }) => textContent!.includes(qual))!.click();
    tela.detectChanges();
  };
  const aviso = (raiz: HTMLElement) => raiz.querySelector("button")!.getAttribute("aria-label");

  it("diz que é teste e leva a cada coisa que falta", () => {
    const parte = montar({ escolhas: {
      formacao: { classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.GUERREIRO }, nivel: 2,
    } });
    const { ficha, pedidos, raiz, tela } = parte;
    expect(aviso(raiz)).toBe("Cópia de teste. Faltam 4 habilidades, a Personalidade e a Origem.");
    ir(parte, "Habilidades");
    ir(parte, "Personalidade");
    ir(parte, "Origem");
    expect(pedidos).toEqual([
      "QUEM app-niveis-habilidades", "HABILIDADES app-personalidade", "QUEM app-origem",
    ]);
    ficha.update((atual) => ({
      ...atual, escolhas: { ...atual.escolhas, origem, personalidade },
    }));
    tela.detectChanges();
    expect(aviso(raiz)).toBe("Cópia de teste. Faltam 4 habilidades.");
  });

  /** Os itens do menu aberto. */
  const itens = ({ raiz, tela }: ReturnType<typeof montar>) => {
    raiz.querySelector<HTMLButtonElement>("button")!.click();
    tela.detectChanges();
    return [...raiz.querySelectorAll("[role=menuitem]")]
      .map(({ textContent }) => textContent!.replace(/\s+/g, " ").trim());
  };

  it("sem nada faltando, o menu só diz que é teste e desde quando", () => {
    const parte = montar({ escolhas: {
      formacao: { classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.GUERREIRO },
      habilidades: [habilidade(HabilidadeEnum.RUPTURA), habilidade(HabilidadeEnum.COLADO)],
      personalidade, origem,
    } });
    expect(aviso(parte.raiz)).toBe("Cópia de teste.");
    expect(itens(parte))
      .toEqual(["Ver a ficha da 4.1.4Cópia de teste, feita em 28/12/2026"]);
  });

  it("quem só visualiza não vê o que falta", () => {
    const parte = montar({ podeEditar: false });
    expect(aviso(parte.raiz)).toBe("Cópia de teste.");
    expect(itens(parte)).toEqual(["Cópia de testeDa ficha da 4.1.4, feita em 28/12/2026"]);
  });
});
