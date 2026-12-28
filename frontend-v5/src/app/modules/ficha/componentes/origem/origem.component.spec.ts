import { CicatrizEnum, ClasseEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { montarParte } from "../../testing/ficha-de-teste";
import { Sanidade } from "../sanidade/sanidade.component";
import { Origem } from "./origem.component";

const comCicatriz = (tipo: CicatrizEnum) => ({
  nome: "Bombeiro", area: ["resgate", "incêndio", "gases"], cicatriz: { tipo, texto: "Fogo" },
});

describe("Origem", () => {
  it("separa os assuntos da Área e avisa quando são poucos", () => {
    const { clicar, digitar, escolher, ficha, ler, salvar } = montarParte(Origem);
    clicar("Escrever Origem");
    digitar("form input[type=text]", "Bombeiro");
    digitar("form textarea", "resgate, , incêndio ");
    escolher("Cicatriz", CicatrizEnum.LACO);
    salvar();
    expect(ficha().escolhas.origem).toEqual({
      nome: "Bombeiro", area: ["resgate", "incêndio"],
      cicatriz: { tipo: CicatrizEnum.LACO, texto: "" },
    });
    expect(ler("app-aviso-ficha")).toBe("A Área tem de 3 a 4 assuntos.");
    expect(ler(".origem__energia")).toBe("1D4 E");
  });

  it("no Experimento não pede Área", () => {
    const { clicar, ler, raiz } = montarParte(Origem, {
      escolhas: {
        formacao: { classe: ClasseEnum.EXPERIMENTO_HIBRIDO, arquetipo: null },
        origem: { ...comCicatriz(CicatrizEnum.LACO), area: [] },
      },
    });
    expect(ler("app-aviso-ficha")).toBe("");
    clicar("Editar Origem");
    expect(raiz.querySelectorAll("form textarea")).toHaveLength(1);
  });

  it("quem sucede um Experimento contido tem mais uma Área", () => {
    const { clicar, digitar, escolher, ficha, ler, salvar } = montarParte(Origem, {
      escolhas: {
        formacao: { classe: ClasseEnum.EXPERIMENTO_HIBRIDO, arquetipo: null },
        origem: { ...comCicatriz(CicatrizEnum.LACO), area: [] },
      },
    });
    clicar("Editar Origem");
    escolher("Entrou depois de", "CONTIDO");
    digitar("form textarea", "radiação, contenção");
    salvar();
    expect(ficha().estado.amaldicoado).toBe(true);
    expect(ficha().escolhas.origem?.areaExtra).toEqual(["radiação", "contenção"]);
    expect(ler("app-aviso-ficha"))
      .toBe("A Área de Amaldiçoado pelo Passado tem de 3 a 4 assuntos.");
  });

  it("trocar a Cicatriz apaga o que a antiga marcava", () => {
    const { clicar, escolher, ficha, salvar } = montarParte(Origem, {
      escolhas: { origem: comCicatriz(CicatrizEnum.FOBIA) }, estado: { fobiaPresente: true },
    });
    clicar("Editar Origem");
    escolher("Cicatriz", CicatrizEnum.HABITO);
    salvar();
    expect(ficha().estado.fobiaPresente).toBe(false);
  });
});

describe("Cicatriz em Medos e Traumas", () => {
  it("a Fobia diante do gatilho tira um dado de todo teste", () => {
    const { clicar, store } = montarParte(Sanidade, {
      escolhas: { origem: comCicatriz(CicatrizEnum.FOBIA) },
    });
    const { total } = store.agente().testes.LUTA.dados;
    clicar("Diante do gatilho");
    expect(store.agente().testes.LUTA.dados.total).toBe(total - 1);
  });

  it("o Hábito não atendido fica marcado", () => {
    const habito = montarParte(Sanidade, {
      escolhas: { origem: comCicatriz(CicatrizEnum.HABITO) },
    });
    habito.clicar("Não atendido");
    expect(habito.ficha().estado.habitoPendente).toBe(true);
  });

  it("o Laço só aparece", () => {
    const { ler, raiz } = montarParte(Sanidade, {
      escolhas: { origem: comCicatriz(CicatrizEnum.LACO) },
    });
    expect(ler(".item__etiqueta")).toBe("Cicatriz, Laço");
    expect(raiz.querySelector("[aria-pressed]")).toBeNull();
  });
});
