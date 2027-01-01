import { TestBed } from "@angular/core/testing";
import { AtributoEnum, HabilidadeEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { CombinacoesAgente } from "../../combinacoes-agente";
import { JogoAgente } from "../../jogo-agente";
import { montarParte, type FichaDeTeste } from "../../testing/ficha-de-teste";
import { Combinacoes } from "./combinacoes.component";

function montar(dados: FichaDeTeste = {}, opcoes: { readonly podeEditar?: boolean } = {}) {
  const parte = montarParte(Combinacoes, { ...dados, ...opcoes });
  return {
    ...parte,
    jogo: TestBed.inject(JogoAgente),
    guardadas: () => parte.ficha().escolhas.combinacoes ?? [],
    texto: () => parte.raiz.textContent!.replace(/\s+/g, " "),
    feitos: () => parte.raiz.querySelectorAll(".passo--feito").length,
  };
}

describe("Combinações salvas", () => {
  it("abre o montador numa combinação nova ou na que se quer editar", () => {
    const { clicar, raiz, tela } = montar({ escolhas: { combinacoes: [{
      id: "c", nome: "Frasco", passos: [{ id: "a", tipo: "ROLAGEM", expressao: "2d6" }],
    }] } });
    const combinacoes = TestBed.inject(CombinacoesAgente);
    clicar("Nova combinação");
    expect(combinacoes.editando()).toMatchObject({ id: null, passos: [{ tipo: "TESTE" }] });
    clicar("Ações de Frasco");
    [...raiz.querySelectorAll<HTMLElement>("[role=menuitem]")]
      .find((item) => item.textContent!.trim() === "Editar")!.click();
    tela.detectChanges();
    expect(combinacoes.editando()).toMatchObject({ id: "c", nome: "Frasco" });
  });

  it("o passo leva as habilidades guardadas: a rolagem livre cobra por elas", () => {
    const { clicar, ficha, texto } = montar({ escolhas: {
      nivel: 5, habilidades: [{ id: "h", habilidade: HabilidadeEnum.FORCA_BRUTA }],
      combinacoes: [{ id: "c", nome: "Frasco", passos: [{
        id: "a", tipo: "ROLAGEM", expressao: "2d6",
        habilidades: [{ habilidade: HabilidadeEnum.FORCA_BRUTA }],
      }] }],
    } });
    expect(texto()).toContain("Rolagem + Força Bruta");
    clicar("Rolar passo 1 de Frasco");
    expect(ficha().estado.energiaAtual).toBe(8);
  });

  it("o teste leva para a janela as habilidades e o que o passo soma", () => {
    const { clicar, jogo } = montar({ escolhas: { combinacoes: [{ id: "c", nome: "Olhar", passos: [{
      id: "a", tipo: "TESTE", atributo: AtributoEnum.SENTIDOS, dados: 1, bonus: 2,
      habilidades: [{ habilidade: HabilidadeEnum.ENGENHOSIDADE }],
    }] }] } });
    clicar("Rolar passo 1 de Olhar");
    expect(jogo.pedido()).toMatchObject({
      dados: [{ valor: 1 }], valor: [{ valor: 2 }],
      habilidades: [{ habilidade: HabilidadeEnum.ENGENHOSIDADE }],
    });
  });

  it("rola um passo de cada vez, mostra o resultado ali e recomeça", () => {
    const { clicar, feitos, raiz, texto } = montar({ escolhas: { combinacoes: [{
      id: "c", nome: "Frasco", passos: [
        { id: "a", tipo: "ROLAGEM", expressao: "2d6" },
        { id: "b", tipo: "ROLAGEM", expressao: "1d4" },
      ],
    }] } });
    clicar("Rolar passo 1 de Frasco");
    expect(feitos()).toBe(1);
    expect(raiz.querySelectorAll("app-resultado-rolagem")).toHaveLength(1);
    expect(texto()).not.toContain("Recomeçar");
    clicar("Rolar passo 2 de Frasco");
    expect(feitos()).toBe(2);
    clicar("Recomeçar");
    expect(feitos()).toBe(0);
  });

  it("o teste abre a janela e o que ela rolar fica no passo", () => {
    const { clicar, feitos, jogo, tela } = montar({ escolhas: { combinacoes: [{
      id: "c", nome: "Olhar", passos: [{ id: "a", tipo: "TESTE", atributo: AtributoEnum.SENTIDOS, dt: 15 }],
    }] } });
    clicar("Rolar passo 1 de Olhar");
    expect(jogo.pedido()).toMatchObject({ janela: "TESTE", atributo: "SENTIDOS", dt: 15 });
    jogo.registrar({ titulo: "Teste de Sentidos", detalhe: "1d20", total: "18" });
    // Com a janela aberta, uma fórmula rolada por fora não é deste passo.
    jogo.rolarFormulaLivre("Por fora", "1d4");
    jogo.fechar();
    tela.detectChanges();
    // Depois de fechada a janela, o que rolar já não é deste passo.
    jogo.registrar({ titulo: "Outra", detalhe: "1d4", total: "2" });
    tela.detectChanges();
    expect(feitos()).toBe(1);
    expect(TestBed.inject(CombinacoesAgente).resultados("c", "a")).toHaveLength(1);
  });

  it("lê o que já estava salvo e passa para o formato novo na primeira mudança", () => {
    const { clicar, ficha, guardadas, raiz, tela, texto } = montar({ escolhas: {
      combos: [{ id: "k", nome: "Abre", golpes: [
        { id: "g", habilidades: [{ habilidade: HabilidadeEnum.EMENDAR }] },
      ] }],
      rolagensSalvas: [{ id: "s", nome: "Janela", expressao: "1d20" }],
    } });
    expect(texto()).toContain("Soco + Emendar");
    expect(texto()).toContain("Janela");
    clicar("Ações de Abre");
    [...raiz.querySelectorAll<HTMLElement>("[role=menuitem]")]
      .find((item) => item.textContent!.trim() === "Duplicar")!.click();
    tela.detectChanges();

    expect(ficha().escolhas.combos).toEqual([]);
    expect(ficha().escolhas.rolagensSalvas).toEqual([]);
    expect(guardadas().map(({ nome }) => nome)).toEqual(["Abre", "Janela", "Abre, cópia"]);
  });

  it("quem só lê vê os passos sem botões", () => {
    const { achar, texto } = montar({ escolhas: { combinacoes: [{
      id: "c", nome: "Frasco", passos: [{ id: "a", tipo: "ROLAGEM", expressao: "2d6" }],
    }] } }, { podeEditar: false });
    expect(texto()).toContain("2d6");
    expect(achar("Rolar passo 1 de Frasco")).toBeUndefined();
    expect(achar("Nova combinação")).toBeUndefined();
  });
});
