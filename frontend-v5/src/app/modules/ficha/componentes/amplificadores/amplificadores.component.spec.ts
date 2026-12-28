import {
  AmplificadorEnum, CondicaoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import type { AgenteAmplificadorDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { montarParte, type FichaDeTeste } from "../../testing/ficha-de-teste";
import { Amplificadores } from "./amplificadores.component";

const { CONSERVADOR, DEFESA, LETALIDADE } = AmplificadorEnum;
const criar = (amplificador: AmplificadorEnum, parcial: Partial<AgenteAmplificadorDto> = {}) =>
  ({ id: amplificador, amplificador, ...parcial });

function montar(
  amplificadores: readonly AgenteAmplificadorDto[] = [], dados: FichaDeTeste = {},
) {
  const parte = montarParte(Amplificadores, {
    ...dados, escolhas: { amplificadores, ...dados.escolhas },
    estado: { dinheiro: 4000, ...dados.estado },
  });
  return {
    ...parte,
    texto: () => parte.raiz.textContent!.replace(/\s+/g, " "),
    lista: () => parte.ficha().escolhas.amplificadores,
    estado: () => parte.ficha().estado,
  };
}

describe("Amplificadores", () => {
  it("instala pagando, avisa o que falta e deixa passar do limite", () => {
    const { achar, clicar, escolher, estado, lista, raiz, texto } = montar();
    clicar("+ Instalar");
    expect(raiz.querySelectorAll("dialog li")).toHaveLength(13);
    clicar("Instalar Conservador");
    expect(estado().dinheiro).toBe(1000);
    expect(achar("Instalar Conservador")!.disabled).toBe(true);
    expect(texto()).toContain("Faltam D$ 2.000 para mais um.");
    escolher("Como entra na ficha", "SEM_PAGAR");
    clicar("Instalar Defesa");
    clicar("Instalar Letalidade");
    expect(estado().dinheiro).toBe(1000);
    expect(lista().map(({ amplificador }) => amplificador))
      .toEqual([CONSERVADOR, DEFESA, LETALIDADE]);
    expect(texto()).toContain("Escolha quais ficam desligados.");
    clicar("Ligar Defesa");
    clicar("Ligar Letalidade");
    expect(texto()).not.toContain("Escolha quais ficam desligados.");
  });

  it("repetir na cena cobra o 1D6, e a condição sai com o fim dela", () => {
    const { achar, clicar, escolher, estado, lista, raiz, texto } = montar([criar(DEFESA)]);
    clicar("Usar: Defesa");
    expect(raiz.querySelector("dialog[open]")).toBeNull();
    clicar("Usar de novo (1D6): Defesa");
    expect(achar("Aplicar")!.disabled).toBe(true);
    escolher("Resultado do 1D6", "2");
    clicar("Aplicar");
    expect(estado().condicoes).toMatchObject([{ ateFimDaCena: true }]);
    clicar("Usar de novo (1D6): Defesa");
    escolher("Resultado do 1D6", "2");
    expect(texto()).toContain("Role de novo.");
    expect(achar("Aplicar")!.disabled).toBe(true);
    escolher("Resultado do 1D6", "6");
    clicar("Aplicar");
    expect(estado().condicoes).toHaveLength(1);
    clicar("Fim da cena");
    expect([estado().condicoes, lista()]).toEqual([[], [criar(DEFESA)]]);
  });

  it("rola o 1D6 e mostra o resultado", () => {
    const { clicar, texto } = montar([criar(DEFESA, { usosCena: 1 })]);
    clicar("Usar de novo (1D6): Defesa");
    clicar("Rolar 1D6");
    expect(texto()).toMatch(/[1-6]: \S/);
  });

  it("a condição de antes não se perde no fim da cena", () => {
    const antes = { id: "c", condicao: CondicaoEnum.CAIDO } as const;
    const { clicar, estado } = montar(
      [criar(DEFESA, { usosCena: 1 })], { estado: { condicoes: [antes] } },
    );
    clicar("Fim da cena");
    expect(estado().condicoes).toEqual([antes]);
  });

  it("remove vendendo por D$ 2.000", () => {
    const { clicar, estado, lista } = montar([criar(DEFESA)]);
    clicar("Tirar Defesa");
    clicar("Vender por D$ 2.000");
    expect([estado().dinheiro, lista()]).toEqual([6000, []]);
  });

  it("quem só lê não tem botão de mudar", () => {
    const { achar } = montar([criar(DEFESA)], { podeEditar: false });
    for (const nome of ["+ Instalar", "Usar: Defesa", "Tirar Defesa", "Ligar Defesa"]) {
      expect(achar(nome)).toBeUndefined();
    }
  });
});
