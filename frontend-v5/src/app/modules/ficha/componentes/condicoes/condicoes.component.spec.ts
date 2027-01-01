import { CondicaoEnum, TipoDanoEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { montarParte } from "../../testing/ficha-de-teste";
import { Condicoes } from "./condicoes.component";

const { CAIDO, CORROIDO } = CondicaoEnum;

describe("Condicoes", () => {
  it("põe uma condição e mostra a que veio dela, com a causa e sem como tirar", () => {
    const { achar, clicar, ficha, ler, salvar, store } = montarParte(Condicoes);
    expect(ler(".painel__contagem")).toBe("nenhuma");
    const defesa = store.agente().defesa.total;
    clicar("Adicionar condição");
    clicar("Caído");
    salvar();
    expect(ficha().estado.condicoes).toEqual([{ id: expect.any(String), condicao: CAIDO }]);
    expect(store.agente().defesa.total).toBe(defesa - 2);
    expect(ler("app-painel-lista")).toContain("Vem de CaídoExposto");
    expect(achar("Tirar Caído")).toBeDefined();
    expect(achar("Tirar Exposto")).toBeUndefined();
  });

  it("guarda o dado, a DT e o tipo do golpe do Corroído, e muda o acúmulo por diferença", () => {
    const { clicar, digitar, escolher, ficha, mudar, raiz, salvar, tela } = montarParte(Condicoes);
    clicar("Adicionar condição");
    clicar("Corroído");
    clicar("1D8");
    escolher("Tipo do golpe", TipoDanoEnum.BALISTICO);
    digitar("input[type=number]:not(.stepper__valor)", "18");
    salvar();
    const [condicao] = ficha().estado.condicoes;
    expect(condicao).toMatchObject({
      condicao: CORROIDO, acumulos: 1, faces: 8, dt: 18, tipoDano: TipoDanoEnum.BALISTICO,
    });
    raiz.querySelector<HTMLButtonElement>("li app-step-input button:last-of-type")!.click();
    tela.detectChanges();
    expect(mudar).toHaveBeenLastCalledWith({
      tipo: "SOMAR", parte: "estado.condicoes", id: condicao.id, campo: "acumulos", diferenca: 1,
    });
  });

  it("não oferece de novo a que já tem nem as que a ficha põe sozinha", () => {
    const { clicar, tela } = montarParte(Condicoes, {
      estado: { condicoes: [{ id: "c", condicao: CAIDO }, { id: "d", condicao: CORROIDO }] },
    });
    clicar("Adicionar condição");
    const opcoes = tela.componentInstance["grupos"]().flatMap((grupo) => grupo.opcoes);
    const abertas = opcoes.filter(({ naFicha }) => !naFicha).map(({ valor }) => valor);
    expect(abertas).toContain(CORROIDO);
    expect(abertas).not.toContain(CAIDO);
    expect(opcoes.map(({ valor }) => valor)).not.toContain(CondicaoEnum.MACHUCADO);
    expect(opcoes.map(({ valor }) => valor)).not.toContain(CondicaoEnum.MORRENDO);
  });

  it("só mostra, para quem visualiza", () => {
    const { raiz } = montarParte(Condicoes, {
      podeEditar: false, estado: { condicoes: [{ id: "c", condicao: CORROIDO, acumulos: 3 }] },
    });
    expect(raiz.querySelectorAll("app-painel-lista button")).toHaveLength(0);
    expect(raiz.textContent).toContain("3");
  });
});
