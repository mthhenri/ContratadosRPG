import { TestBed } from "@angular/core/testing";

import { JogoAgente } from "../../jogo-agente";
import { montarParte, type FichaDeTeste } from "../../testing/ficha-de-teste";
import { MontadorFicha } from "./montador-ficha.component";

const SALVA = { id: "s", nome: "Facada", expressao: "1d6 + FOR" };

async function montar(dados: FichaDeTeste = {}) {
  const parte = montarParte(MontadorFicha, dados);
  const jogo = TestBed.inject(JogoAgente);
  const assentar = async () => {
    parte.tela.detectChanges();
    await parte.tela.whenStable();
    parte.tela.detectChanges();
  };
  const nomear = async (nome: string) => {
    parte.digitar("input[placeholder='Nome para guardar']", nome);
    await assentar();
  };
  return {
    ...parte, jogo, assentar, nomear,
    salvas: () => parte.ficha().escolhas.rolagensSalvas ?? [],
    janela: () => parte.raiz.querySelector(".painel-flutuante__janela"),
  };
}

describe("MontadorFicha", () => {
  afterEach(() => localStorage.clear());

  it("faz uma combinação nova a partir do zero e fecha ao guardar", async () => {
    const { assentar, clicar, janela, jogo, nomear, salvas } = await montar();
    jogo.alterarFormula("3d20");

    jogo.montarCombinacao();
    await assentar();
    expect(jogo.formula()).toBe("");
    jogo.alterarFormula("2d6 + 1");
    await nomear("Soco");
    clicar("Salvar");
    await assentar();

    expect(salvas()).toMatchObject([{ nome: "Soco", expressao: "2d6 + 1" }]);
    expect(janela()).toBeNull();
  });

  it("muda uma salva no lugar, com o nome dela já escrito", async () => {
    const { assentar, clicar, jogo, raiz, salvas } = await montar({
      escolhas: { rolagensSalvas: [SALVA] },
    });

    jogo.montarCombinacao(SALVA);
    await assentar();
    expect(raiz.querySelector<HTMLInputElement>("input[placeholder='Nome para guardar']")!.value)
      .toBe("Facada");
    jogo.alterarFormula("2d6 + FOR");
    clicar("Salvar");

    expect(salvas()).toEqual([{ id: "s", nome: "Facada", expressao: "2d6 + FOR" }]);
  });

  it("pelo cartão Rolar guarda e segue aberto, e recusa sem nome ou sem fórmula", async () => {
    const { assentar, clicar, janela, jogo, ler, nomear, salvas } = await montar();

    jogo.alternarMontador();
    await assentar();
    clicar("Salvar");
    await assentar();
    expect(ler(".extra__guardar")).toContain("Dê um nome");
    await nomear("Soco");
    clicar("Salvar");
    await assentar();
    expect(ler(".extra__guardar")).toContain("Monte a fórmula");

    jogo.alterarFormula("1d4");
    clicar("Salvar");
    await assentar();

    expect(salvas()).toMatchObject([{ nome: "Soco", expressao: "1d4" }]);
    expect(ler(".extra__nota")).toContain("está nas combinações salvas");
    expect(janela()).not.toBeNull();
  });
});
