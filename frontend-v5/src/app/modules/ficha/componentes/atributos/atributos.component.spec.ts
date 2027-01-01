import { TestBed } from "@angular/core/testing";
import { AtributoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { criarFichaVazia } from "@contratados-rpg/shared/motores/v5/gravacao";

import { JogoAgente, type PedidoTeste, type TesteFeito } from "../../jogo-agente";
import { montarParte } from "../../testing/ficha-de-teste";
import { Atributos } from "./atributos.component";

const { atributos } = criarFichaVazia("").escolhas;

describe("Atributos", () => {
  it("mostra os dez, e os números só abrem a conta no modo do lápis", () => {
    const { clicar, raiz } = montarParte(Atributos);
    expect(raiz.querySelectorAll(".atributos__ladrilho")).toHaveLength(10);
    expect(raiz.querySelectorAll("app-numero-ficha button")).toHaveLength(0);
    clicar("Mudar os pontos");
    expect(raiz.querySelectorAll("app-numero-ficha button")).toHaveLength(40);
  });

  it("quem só lê abre a conta direto", () => {
    const { raiz } = montarParte(Atributos, { podeEditar: false });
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
    expect(raiz.querySelectorAll("app-step-input")).toHaveLength(22);
    tela.componentInstance["definir"](AtributoEnum.LUTA, 20);
    tela.detectChanges();
    expect(ficha().escolhas.atributos).toEqual({ ...atributos, LUTA: 20 });
    expect(ler("app-aviso-ficha")).toMatch(/a mais do que o agente tem\. Acima de 6: Luta\./);
  });

  it("soma um bônus extra ao teste e o tira quando volta a zero", () => {
    const { clicar, digitar, ficha } = montarParte(Atributos);
    clicar("Mudar os pontos");
    digitar('[aria-label="Bônus extra de Luta"]', "3");
    expect(ficha().ajustes).toMatchObject([
      { numero: "VALOR_TESTE", atributo: AtributoEnum.LUTA, diferenca: 3 },
    ]);
    digitar('[aria-label="Bônus extra de Luta"]', "0");
    expect(ficha().ajustes).toEqual([]);
  });

  it("conta os pontos do Treinamento e do Instrutor, e diz de onde vieram", () => {
    const { clicar, digitar, ficha, ler, tela } = montarParte(Atributos);
    expect(ler(".atributos__contagem")).toBe("10 de 16 pontos");
    clicar("Mudar os pontos");
    digitar('[aria-label="Pontos do Treinamento"]', "4");
    digitar('[aria-label="Pontos do Instrutor de Esquadrão"]', "3");
    expect(ficha().escolhas.pontosHerdados).toEqual({ treinamento: 4, instrutor: 3 });
    expect(ler(".atributos__contagem")).toBe("10 de 23 pontos");
    expect(tela.componentInstance["contagem"]()?.previstos.parcelas)
      .toContainEqual({ origem: "Treinamento", valor: 4 });
  });

  it("não oferece a troca a quem só visualiza", () => {
    expect(montarParte(Atributos, { podeEditar: false }).achar("Mudar os pontos")).toBeUndefined();
  });

  it("tocar num atributo rola o teste dele", () => {
    montarParte(Atributos).clicar("Rolar Vigor");
    expect(TestBed.inject(JogoAgente).pedido())
      .toMatchObject({
        janela: "TESTE", titulo: "Teste de Vigor", atributo: AtributoEnum.VIGOR, direto: true,
      });
  });

  it("o teste do atributo diz quanto ajudaria um aliado", () => {
    montarParte(Atributos).clicar("Rolar Vigor");
    const pedido = TestBed.inject(JogoAgente).pedido() as PedidoTeste;
    const feito = { dt: null, passou: null, teste: { dado: 14 } as TesteFeito["teste"] };
    expect(pedido.desfecho!(feito).texto).toContain("ele soma +2 no teste dele");
  });

});
