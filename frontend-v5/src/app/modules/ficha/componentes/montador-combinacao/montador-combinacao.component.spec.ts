import { TestBed } from "@angular/core/testing";
import { AtributoEnum, HabilidadeEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { CombinacoesAgente, criarPasso } from "../../combinacoes-agente";
import { montarParte, type FichaDeTeste } from "../../testing/ficha-de-teste";
import { MontadorCombinacao } from "./montador-combinacao.component";

function montar(dados: FichaDeTeste = {}) {
  const parte = montarParte(MontadorCombinacao, dados);
  const combinacoes = TestBed.inject(CombinacoesAgente);
  return {
    ...parte,
    combinacoes,
    abrir: (nome = "", passos = [criarPasso("TESTE")]) => {
      combinacoes.editar({ id: null, nome, passos });
      parte.tela.detectChanges();
    },
    guardadas: () => parte.ficha().escolhas.combinacoes ?? [],
    texto: () => parte.raiz.textContent!.replace(/\s+/g, " "),
  };
}

/** Uma que entra num teste e outra que entra num ataque. */
const COM_HABILIDADES: FichaDeTeste["escolhas"] = {
  nivel: 5,
  habilidades: [
    { id: "e", habilidade: HabilidadeEnum.ENGENHOSIDADE },
    { id: "f", habilidade: HabilidadeEnum.FORCA_BRUTA },
  ],
};

describe("Montador de combinação", () => {
  afterEach(() => localStorage.clear());

  it("fica fechado até uma combinação ser aberta", () => {
    const { abrir, raiz } = montar();
    expect(raiz.querySelector(".painel-flutuante__janela")).toBeNull();
    abrir();
    expect(raiz.querySelector(".combinar")).not.toBeNull();
  });

  it("monta os passos na ordem escolhida e guarda, recusando sem nome ou sem fórmula", () => {
    const { abrir, clicar, digitar, guardadas, raiz, tela, texto } = montar();
    abrir();
    clicar("Guardar combinação");
    expect(texto()).toContain("Dê um nome para a combinação.");
    digitar(".combinar__nome", "Socorro");
    clicar("+ Passo");
    clicar("Dados livres");
    clicar("Guardar combinação");
    expect(texto()).toContain("Passo 2: monte a fórmula.");
    clicar("Escrever a fórmula");
    digitar(".combinar__expressao", "2d4");
    clicar("Subir o passo 2");
    raiz.querySelectorAll<HTMLButtonElement>(".combinar__escolher")[1].click();
    tela.detectChanges();
    clicar("Medicina");
    clicar("Guardar combinação");

    expect(guardadas()).toMatchObject([{
      nome: "Socorro",
      passos: [{ tipo: "ROLAGEM", expressao: "2d4" }, { tipo: "TESTE", atributo: "MEDICINA" }],
    }]);
    expect(raiz.querySelector(".combinar")).toBeNull();
  });

  it("trocar o tipo e voltar não perde o que o passo tinha", () => {
    const { abrir, clicar, guardadas } = montar();
    abrir("A", [{ id: "a", tipo: "TESTE", atributo: AtributoEnum.SENTIDOS, dt: 15 }]);
    clicar("Ataque");
    clicar("Teste de atributo");
    clicar("Guardar combinação");
    expect(guardadas()[0].passos).toMatchObject([{ id: "a", atributo: "SENTIDOS", dt: 15 }]);
  });

  it.each([
    ["Teste de atributo", "TESTE"],
    ["Ataque", "ATAQUE"],
    ["Dados livres", "ROLAGEM"],
  ])("deixa escolher habilidade no passo de %s", (aba, tipo) => {
    const { abrir, clicar, digitar, guardadas, raiz, tela } = montar({
      escolhas: COM_HABILIDADES,
    });
    abrir("A", [criarPasso("TESTE")]);
    if (aba !== "Teste de atributo") clicar(aba);
    if (tipo === "ROLAGEM") {
      clicar("Escrever a fórmula");
      digitar(".combinar__expressao", "1d6");
    }
    const botoes = raiz.querySelectorAll<HTMLButtonElement>("app-usos-habilidade button");
    expect(botoes.length).toBeGreaterThan(0);
    botoes[0].click();
    tela.detectChanges();
    clicar("Guardar combinação");
    const [passo] = guardadas()[0].passos;
    expect(passo.tipo).toBe(tipo);
    expect("habilidades" in passo && passo.habilidades?.length).toBe(1);
  });

  it("trocar o atributo tira a habilidade que já não cabe", () => {
    const { abrir, clicar, guardadas } = montar({ escolhas: {
      nivel: 5, habilidades: [{ id: "c", habilidade: HabilidadeEnum.CAMUFLAGEM_RAPIDA }],
    } });
    abrir("A", [{
      id: "a", tipo: "TESTE", atributo: AtributoEnum.DESTREZA,
      habilidades: [{ habilidade: HabilidadeEnum.CAMUFLAGEM_RAPIDA }],
    }]);
    clicar("Luta");
    clicar("Guardar combinação");
    expect(guardadas()[0].passos[0]).toMatchObject({ atributo: "LUTA", habilidades: [] });
  });

  it("testar o passo rola sem gastar nada", () => {
    const { abrir, clicar, ficha, raiz } = montar();
    abrir();
    clicar("Testar passo");
    expect(raiz.querySelectorAll("app-resultado-rolagem")).toHaveLength(1);
    expect(ficha().estado.energiaAtual).toBe(10);
  });
});
