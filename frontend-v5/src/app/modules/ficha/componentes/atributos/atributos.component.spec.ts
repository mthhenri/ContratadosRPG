import { TestBed } from "@angular/core/testing";
import { AtributoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { criarFichaVazia } from "@contratados-rpg/shared/motores/v5/gravacao";

import { JogoAgente } from "../../jogo-agente";
import { montarParte } from "../../testing/ficha-de-teste";
import { Atributos } from "./atributos.component";

const { atributos } = criarFichaVazia("").escolhas;

describe("Atributos", () => {
  it("mostra os dez, com o teste e a DT que abrem a conta", () => {
    const { raiz } = montarParte(Atributos);
    expect(raiz.querySelectorAll(".atributos__ladrilho")).toHaveLength(10);
    expect(raiz.querySelectorAll("app-numero-ficha button")).toHaveLength(40);
  });

  it("diz como rola quem ficou sem dado", () => {
    const { raiz } = montarParte(Atributos, {
      escolhas: { atributos: { ...atributos, DESTREZA: 0, FORCA: 4 } },
    });
    expect([...raiz.querySelectorAll(".atributos__pior")]
      .map(({ textContent }) => textContent!.trim()))
      .toEqual(["Rola 2D20, o pior"]);
  });

  it("muda um atributo de cada vez e avisa, sem impedir, os pontos fora da conta", () => {
    const { clicar, ficha, ler, raiz, tela } = montarParte(Atributos);
    expect(ler("app-aviso-ficha")).toMatch(/^Faltam \d+ pontos para distribuir\.$/);
    clicar("Mudar os pontos");
    expect(raiz.querySelectorAll("app-step-input")).toHaveLength(10);
    tela.componentInstance["definir"](AtributoEnum.LUTA, 20);
    tela.detectChanges();
    expect(ficha().escolhas.atributos).toEqual({ ...atributos, LUTA: 20 });
    expect(ler("app-aviso-ficha")).toMatch(/a mais do que o Nível dá\. Acima de 6: Luta\./);
  });

  it("não oferece a troca a quem só visualiza", () => {
    expect(montarParte(Atributos, { podeEditar: false }).achar("Mudar os pontos")).toBeUndefined();
  });

  it("tocar num atributo rola o teste dele", () => {
    montarParte(Atributos).clicar("Rolar Vigor");
    expect(TestBed.inject(JogoAgente).pedido())
      .toMatchObject({ janela: "TESTE", titulo: "Teste de Vigor", atributo: AtributoEnum.VIGOR });
  });
});
