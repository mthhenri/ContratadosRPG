import { TestBed } from "@angular/core/testing";
import { HabilidadeEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { JogoAgente, PERSONALIDADE } from "../../jogo-agente";
import { montarParte } from "../../testing/ficha-de-teste";
import { Personalidade } from "./personalidade.component";

const estagio = (custo: number, texto: string) => ({ custo, texto });

describe("Personalidade", () => {
  it("guarda a palavra, o que ela significa e só os estágios escritos", () => {
    const { clicar, digitar, ficha, raiz, salvar } = montarParte(Personalidade, {
      escolhas: { nivel: 7 },
    });
    clicar("Escrever Personalidade");
    expect(raiz.querySelectorAll(".personalidade__estagio")).toHaveLength(2);
    digitar("form input[type=text]", " Valente ");
    digitar(".personalidade__estagio textarea", "Avança.");
    salvar();
    expect(ficha().escolhas.personalidade).toEqual({
      palavra: "Valente", significado: "", estagios: [estagio(0, "Avança.")],
    });
    expect(raiz.textContent).toContain("Falta escrever a 1ª Fortificação.");
  });

  it("vale o estágio das Fortificações, e a trocada por habilidade avisa", () => {
    const personalidade = {
      palavra: "Valente", significado: "Não recua.",
      estagios: [estagio(2, "Um."), estagio(3, "Dois.")],
    };
    const { ficha, ler, raiz, tela } = montarParte(Personalidade, {
      escolhas: { nivel: 7, personalidade },
    });
    expect(raiz.querySelector(".custo")!.getAttribute("aria-label")).toBe("gasta 3 E");
    expect(ler("app-aviso-ficha")).toBe("");
    ficha.update((atual) => ({
      ...atual,
      escolhas: {
        ...atual.escolhas,
        habilidades: [{ id: "1", habilidade: HabilidadeEnum.COURO_GROSSO, nivel: 7 }],
      },
    }));
    tela.detectChanges();
    expect(raiz.querySelector(".custo")!.getAttribute("aria-label")).toBe("gasta 2 E");
    expect(ler("app-aviso-ficha")).toContain("não a tem agora");
  });

  it("avisa mais de uma palavra e custo acima de 6", () => {
    const { ler } = montarParte(Personalidade, {
      escolhas: {
        personalidade: {
          palavra: "Muito Valente", significado: "", estagios: [estagio(7, "Um.")],
        },
      },
    });
    expect(ler("app-aviso-ficha")).toContain("única palavra");
    expect(ler("app-aviso-ficha")).toContain("custa até 6 E");
  });

  it("exposta, mostra tudo sem o botão de usar", () => {
    const { raiz, tela } = montarParte(Personalidade, { escolhas: { personalidade: {
      palavra: "Valente", significado: "Não recua.", estagios: [estagio(2, "Avança.")],
    } } });
    tela.componentRef.setInput("exposta", true);
    tela.detectChanges();
    expect(raiz.textContent).toContain("Avança.");
    expect(raiz.querySelector(".custo")!.getAttribute("aria-label")).toBe("gasta 2 E");
    expect(raiz.querySelector('[aria-label="Usar Valente"]')).toBeNull();
    expect(raiz.querySelector('[aria-label="Editar Personalidade"]')).not.toBeNull();
  });

  it("usar abre a janela que cobra o estágio", () => {
    montarParte(Personalidade, { escolhas: { personalidade: {
      palavra: "Valente", significado: "", estagios: [estagio(2, "Avança.")],
    } } }).clicar("Usar Valente");
    expect(TestBed.inject(JogoAgente).pedido())
      .toEqual({ janela: "HABILIDADE", codigo: PERSONALIDADE });
  });
});
