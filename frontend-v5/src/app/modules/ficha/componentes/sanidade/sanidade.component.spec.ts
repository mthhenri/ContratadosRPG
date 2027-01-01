import { ClasseEnum, PesoCenaEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type { MarcaSanidadeDto } from "@contratados-rpg/shared/motores/v5/estado";

import { montarParte } from "../../testing/ficha-de-teste";
import { Sanidade } from "./sanidade.component";

const trauma = (id: string, campos: Partial<MarcaSanidadeDto> = {}): MarcaSanidadeDto => ({
  id, tipo: "TRAUMA", gatilho: `Gatilho ${id}`, peso: PesoCenaEnum.TRAUMATICA, ...campos,
});

describe("Sanidade", () => {
  it("guarda um Medo com o gatilho, e só com ele", () => {
    const { clicar, digitar, ficha, raiz, salvar } = montarParte(Sanidade);
    clicar("Adicionar medo");
    expect(raiz.querySelector<HTMLButtonElement>("form [type=submit]")!.disabled).toBe(true);
    digitar("textarea", "  Fogo ");
    salvar();
    expect(ficha().estado.marcasSanidade).toEqual([{
      id: expect.any(String), tipo: "MEDO", gatilho: "Fogo", peso: PesoCenaEnum.INQUIETANTE,
    }]);
  });

  it("escolhe o tipo e o peso em cartões, e mostra o que a marca vai tirar", () => {
    const { clicar, digitar, ficha, ler, raiz, salvar, tela } = montarParte(Sanidade);
    clicar("Adicionar medo");
    const tocar = (texto: string) => {
      [...raiz.querySelectorAll<HTMLButtonElement>("form [aria-pressed]")]
        .find((botao) => botao.textContent.trim().startsWith(texto))!.click();
      tela.detectChanges();
    };
    tocar("Trauma");
    tocar("Devastadora");
    expect(ler(".antes-depois"))
      .toBe("Diante do gatilho: −1 dado em todos os testes e −2 no limite de gasto.");
    expect(ler("form [type=submit]")).toBe("Adicionar trauma");
    digitar("textarea", "Fogo");
    salvar();
    expect(ficha().estado.marcasSanidade).toEqual([{
      id: expect.any(String), tipo: "TRAUMA", gatilho: "Fogo", peso: PesoCenaEnum.DEVASTADORA,
    }]);
  });

  it("diante do gatilho, corta o limite de gasto; longe dele, devolve", () => {
    const { clicar, ficha, store } = montarParte(Sanidade, {
      escolhas: { nivel: 7 }, estado: { marcasSanidade: [trauma("1")] },
    });
    const limite = store.agente().limiteGasto.total;
    clicar("Diante do gatilho");
    expect(store.agente().limiteGasto.total).toBe(limite - 1);
    clicar("Diante do gatilho");
    expect(ficha().estado.marcasSanidade).toEqual([trauma("1")]);
  });

  it("diz o que cada marca tira, com o tratamento, o remédio e o Experimento", () => {
    const { raiz } = montarParte(Sanidade, {
      escolhas: { formacao: { classe: ClasseEnum.EXPERIMENTO_BESTIAL, arquetipo: null } },
      estado: {
        marcasSanidade: [
          trauma("1"), trauma("2", { tratado: true }), trauma("3", { suprimido: "DADO" }),
          trauma("4", { suprimido: "TUDO" }),
        ],
      },
    });
    expect([...raiz.querySelectorAll(".item__descricao")].map(({ textContent }) => textContent))
      .toEqual([
        "Diante do gatilho: −2 dados em todos os testes e −1 no limite de gasto.",
        "Diante do gatilho: −2 dados em todos os testes.",
        "Diante do gatilho: −1 no limite de gasto.",
        "O remédio cobre tudo.",
      ]);
  });

  it("avisa acima do limite de Traumas, sem contar o tratado", () => {
    const { clicar, ler, salvar } = montarParte(Sanidade, {
      estado: { marcasSanidade: [trauma("1"), trauma("2"), trauma("3")] },
    });
    expect(ler("app-aviso-ficha")).toContain("São 3 Traumas sem tratamento");
    clicar("Editar Gatilho 1");
    clicar("Tratado");
    salvar();
    expect(ler("app-aviso-ficha")).toBe("");
    expect(ler(".painel__contagem")).toContain("2 de 2");
  });
});
