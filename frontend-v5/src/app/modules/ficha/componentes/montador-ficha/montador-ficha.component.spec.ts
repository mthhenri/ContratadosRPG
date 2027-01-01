import { TestBed } from "@angular/core/testing";

import { JogoAgente } from "../../jogo-agente";
import { montarParte, type FichaDeTeste } from "../../testing/ficha-de-teste";
import { MontadorFicha } from "./montador-ficha.component";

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
    salvas: () => (parte.ficha().escolhas.combinacoes ?? []).map(({ nome, passos }) => ({
      nome, expressao: passos[0].tipo === "ROLAGEM" ? passos[0].expressao : "",
    })),
    janela: () => parte.raiz.querySelector(".painel-flutuante__janela"),
  };
}

describe("MontadorFicha", () => {
  afterEach(() => localStorage.clear());

  it("escreve a fórmula de um passo e a devolve, sem guardar nada", async () => {
    const { assentar, clicar, janela, jogo, salvas } = await montar();
    let devolvida = "";

    jogo.montarPasso("1d4", (expressao) => { devolvida = expressao; });
    await assentar();
    expect(jogo.formula()).toBe("1d4");
    jogo.alterarFormula("2d6 + 1");
    await assentar();
    clicar("Usar no passo");
    await assentar();

    expect(devolvida).toBe("2d6 + 1");
    expect(salvas()).toEqual([]);
    expect(janela()).toBeNull();
  });

  it("pelo cartão Rolar guarda e segue aberto, e recusa sem nome ou sem fórmula", async () => {
    const { assentar, clicar, janela, jogo, ler, nomear, salvas } = await montar();

    jogo.alternarMontador();
    await assentar();
    // O "Salvar" do rodapé abre a linha do nome.
    clicar("Salvar");
    await assentar();
    clicar("Guardar");
    await assentar();
    expect(ler(".extra__guardar")).toContain("Dê um nome");
    await nomear("Soco");
    clicar("Guardar");
    await assentar();
    expect(ler(".extra__guardar")).toContain("Monte a fórmula");

    jogo.alterarFormula("1d4");
    clicar("Guardar");
    await assentar();

    expect(salvas()).toMatchObject([{ nome: "Soco", expressao: "1d4" }]);
    expect(ler(".extra__nota")).toContain("está nas combinações salvas");
    expect(janela()).not.toBeNull();
  });
});
