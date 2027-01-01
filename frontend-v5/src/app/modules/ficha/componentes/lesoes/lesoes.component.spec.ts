import {
  AtributoEnum, DesvantagemProteseEnum, GrauLesaoEnum, TipoProteseEnum,
} from "@contratados-rpg/shared/motores/v5/enums";

import { montarParte } from "../../testing/ficha-de-teste";
import { Lesoes } from "./lesoes.component";

const { FORCA, LUTA, VIGOR } = AtributoEnum;
const { GRAVE, LEVE, MORTAL } = GrauLesaoEnum;
const { CONVERSAO, REPARO } = TipoProteseEnum;

/** Toca num cartão do formulário, pelo começo do texto dele. */
function marcar(
  { raiz, tela }: ReturnType<typeof montarParte<Lesoes>>, grupo: string, texto: string,
) {
  [...raiz.querySelectorAll<HTMLButtonElement>(`[aria-label^="${grupo}"] button`)]
    .find((botao) => botao.textContent.trim().startsWith(texto))!.click();
  tela.detectChanges();
}

describe("Lesoes", () => {
  it("avisa a evolução e troca as duas iguais pela do grau seguinte", () => {
    const parte = montarParte(Lesoes, {
      estado: { lesoes: [{ id: "a", atributo: FORCA, grau: LEVE }] },
    });
    const { clicar, ficha, ler, salvar } = parte;
    clicar("Adicionar lesão");
    expect(ler("form app-aviso-ficha")).toBe("");
    marcar(parte, "Atributo físico", "Força");
    expect(ler("form app-aviso-ficha"))
      .toBe("Força já tem uma Lesão Leve: as duas viram uma Lesão Grave.");
    salvar();
    expect(ficha().estado.lesoes).toEqual([
      { id: expect.any(String), atributo: FORCA, grau: GRAVE },
    ]);
  });

  it("avisa quando a evolução leva a prótese junto", () => {
    const parte = montarParte(Lesoes, {
      estado: { lesoes: [{ id: "a", atributo: FORCA, grau: GRAVE, protese: { tipo: REPARO } }] },
    });
    const { clicar, ler } = parte;
    clicar("Adicionar lesão");
    marcar(parte, "Atributo físico", "Força");
    marcar(parte, "Grau", "Grave");
    expect(ler("form app-aviso-ficha")).toContain("e a prótese da antiga se perde");
  });

  it("põe a prótese com a desvantagem, quebra, conserta e tira", () => {
    const { clicar, escolher, ficha, ler, salvar } = montarParte(Lesoes, {
      estado: { lesoes: [{ id: "a", atributo: LUTA, grau: GRAVE }] },
    });
    const protese = () => ficha().estado.lesoes[0].protese;
    clicar("Editar Lesão Grave em Luta");
    escolher("Prótese", CONVERSAO);
    escolher("Desvantagem", DesvantagemProteseEnum.QUEBRADICA);
    salvar();
    expect(protese()).toEqual({
      tipo: CONVERSAO, desvantagem: DesvantagemProteseEnum.QUEBRADICA,
    });
    expect(ler("li")).toContain("A prótese apaga a lesão.");
    clicar("Prótese Quebrada");
    expect(ler("li")).toContain("−3 nos testes do atributo.");
    clicar("Prótese Quebrada");
    expect(protese()).not.toHaveProperty("quebrada");
    clicar("Editar Lesão Grave em Luta");
    escolher("Prótese", "SEM_PROTESE");
    salvar();
    expect(protese()).toBeUndefined();
  });

  it("não oferece Reparo na Leve", () => {
    const { clicar, tela } = montarParte(Lesoes, {
      estado: { lesoes: [{ id: "a", atributo: LUTA, grau: LEVE }] },
    });
    clicar("Editar Lesão Leve em Luta");
    expect(tela.componentInstance["opcoesProtese"]().map(({ valor }) => valor))
      .toEqual(["SEM_PROTESE", CONVERSAO]);
  });

  it("avisa com 3 Mortais e aceita outra mesmo assim", () => {
    const parte = montarParte(Lesoes, {
      estado: {
        lesoes: [FORCA, LUTA, VIGOR].map((atributo) => ({ id: atributo, atributo, grau: MORTAL })),
      },
    });
    const { clicar, ficha, ler, salvar } = parte;
    expect(ler("app-aviso-ficha")).toContain("Incapacitado");
    clicar("Adicionar lesão");
    marcar(parte, "Grau", "Mortal");
    salvar();
    expect(ficha().estado.lesoes).toHaveLength(4);
  });

  it("diz que golpe causa cada grau, pela Vida máxima", () => {
    const { ler, store } = montarParte(Lesoes);
    const vida = store.agente().vidaMaxima.total;
    expect(ler(".lesoes__golpes")).toBe(
      `Um golpe de ${vida} causa uma Leve, de ${Math.ceil(vida * 1.5)} uma Grave, de `
        + `${vida * 2} uma Mortal.`,
    );
  });
});
