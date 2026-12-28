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
    parte.tela.componentInstance.pediuParte.subscribe((aba) => pedidos.push(aba));
    return { ...parte, pedidos };
  };
  const habilidade = (qual: HabilidadeEnum) => ({ id: qual, habilidade: qual, nivel: 0 });
  const personalidade = { palavra: "Calmo", significado: "", estagios: [] };
  const origem = {
    nome: "Origem", area: null, assuntos: [], cicatriz: null,
  } as unknown as AgenteFichaDto["escolhas"]["origem"];

  it("mostra o selo com a data e conta o que falta a cada escolha", () => {
    const { clicar, ficha, ler, pedidos, tela } = montar({ escolhas: {
      formacao: { classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.GUERREIRO }, nivel: 2,
    } });
    expect(ler("app-chip")).toBe("Cópia de teste · 28/12/2026");
    expect(ler("app-aviso-ficha")).toContain("Faltam 4 habilidades, a Personalidade e a Origem.");
    clicar("Ir a Habilidades");
    clicar("Ir a História");
    expect(pedidos).toEqual(["HABILIDADES", "HISTORIA"]);
    ficha.update((atual) => ({
      ...atual, escolhas: { ...atual.escolhas, origem, personalidade },
    }));
    tela.detectChanges();
    expect(ler("app-aviso-ficha")).toContain("Faltam 4 habilidades.");
  });

  it("some quando não falta nada", () => {
    const { raiz } = montar({ escolhas: {
      formacao: { classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.GUERREIRO },
      habilidades: [habilidade(HabilidadeEnum.RUPTURA), habilidade(HabilidadeEnum.COLADO)],
      personalidade, origem,
    } });
    expect(raiz.querySelector("app-aviso-ficha")).toBeNull();
    expect(raiz.querySelector("app-chip")).not.toBeNull();
  });

  it("quem só visualiza vê o selo, sem o que falta", () => {
    const { raiz } = montar({ podeEditar: false });
    expect(raiz.querySelector("app-chip")).not.toBeNull();
    expect(raiz.querySelector("app-aviso-ficha")).toBeNull();
  });
});
