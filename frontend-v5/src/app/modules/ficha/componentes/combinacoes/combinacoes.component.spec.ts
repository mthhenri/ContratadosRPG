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
  it("guarda uma combinação com os passos na ordem escolhida", () => {
    const { clicar, digitar, escolher, guardadas, salvar, texto } = montar();
    clicar("Nova combinação");
    salvar();
    expect(texto()).toContain("Dê um nome para a combinação.");
    digitar(".editor__nome", "Socorro");
    clicar("+ Rolagem");
    salvar();
    expect(texto()).toContain("Passo 1: escreva ou monte a fórmula.");
    digitar(".editor__formula", "2d4");
    clicar("+ Teste");
    escolher("Atributo do passo 2", "MEDICINA");
    clicar("Subir o passo 2");
    salvar();

    expect(guardadas()).toMatchObject([{
      nome: "Socorro",
      passos: [{ tipo: "TESTE", atributo: "MEDICINA" }, { tipo: "ROLAGEM", expressao: "2d4" }],
    }]);
    expect(texto()).toContain("Teste de Medicina");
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
