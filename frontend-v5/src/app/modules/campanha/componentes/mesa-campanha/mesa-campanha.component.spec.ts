import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";

import {
  HistoricoRolagensJanelaService,
} from "../../../../shared/historico-rolagens-sidebar/historico-rolagens-janela.service";
import { montarAgentesListados } from "../../../ficha/acervo.service";
import { juntarAgentes } from "../../agentes-da-campanha";
import { EU, ficha, membro, resumo, rolagem } from "../../testing/campanha-de-teste";
import { usarFichaFalsa } from "../../../ficha/testing/ficha-na-mesa-falsa";
import { MesaCampanha } from "./mesa-campanha.component";

describe("MesaCampanha", () => {
  function montar({ ehMestre = false, largura = 1920, emJanela = false } = {}) {
    vi.stubGlobal("matchMedia", (corte: string) => ({
      matches: largura <= Number(/\d+/.exec(corte)![0]),
      addEventListener: () => undefined, removeEventListener: () => undefined,
    }));
    const abrirCampanha = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: HistoricoRolagensJanelaService,
          useValue: { estaAbertaCampanha: () => emJanela, abrirCampanha },
        },
      ],
    });
    usarFichaFalsa(MesaCampanha);
    const tela = TestBed.createComponent(MesaCampanha);
    const agentes = (...abertos: number[]) => juntarAgentes([
      membro(EU, "Eu", "JOGADOR", [ficha(10, "Zeca")]),
      membro(3, "Colega", "JOGADOR", [ficha(30, "Ágata")]),
    ] as never, montarAgentesListados(
      abertos.map((id) => resumo(id, `Agente ${id}`, id === 10 ? EU : 3)) as never,
    ), EU);
    const por = (entradas: object) => {
      for (const [nome, valor] of Object.entries(entradas)) tela.componentRef.setInput(nome, valor);
      tela.detectChanges();
    };
    por({
      campanhaId: 7, ehMestre, usuarioId: EU, agentes: agentes(10, 30), rolagens: [rolagem(1, 10)],
    });
    const raiz = tela.nativeElement as HTMLElement;
    const tocar = (rotulo: string) => {
      [...raiz.querySelectorAll<HTMLButtonElement>("button")].find((botao) =>
        (botao.getAttribute("aria-label") ?? botao.textContent!.trim()) === rotulo)!.click();
      tela.detectChanges();
    };
    const secoes = () => [...raiz.querySelectorAll("[app-segmentado-item]")]
      .map(({ textContent }) => textContent!.trim());
    const naTela = () => ({
      ficha: raiz.querySelector(".mesa__principal:not([hidden]) app-ficha-na-mesa")?.textContent
        ?? null,
      cartoes: raiz.querySelectorAll(".mesa__principal:not([hidden]) app-cartao-mesa, "
        + ".mesa__lateral app-cartao-mesa").length,
      rolagens: raiz.querySelector("app-historico-rolagens-sidebar") !== null,
    });
    return { abrirCampanha, agentes, naTela, por, raiz, secoes, tela, tocar };
  }

  afterEach(() => vi.unstubAllGlobals());

  it("na tela larga, a ficha fica com as rolagens ou o Esquadrão ao lado", () => {
    const { naTela, secoes, tocar } = montar();
    expect(secoes()).toEqual(["Rolagens", "Esquadrão"]);
    expect(naTela()).toEqual({ ficha: "ficha 10", cartoes: 0, rolagens: true });
    tocar("Esquadrão");
    expect(naTela()).toEqual({ ficha: "ficha 10", cartoes: 2, rolagens: false });
  });

  it("a ficha tocada no Esquadrão entra no lugar, e sai quando deixa de ser vista", () => {
    const { agentes, naTela, por, tocar } = montar();
    tocar("Esquadrão");
    tocar("Abrir a ficha de Agente 30");
    expect(naTela().ficha).toBe("ficha 30");
    por({ agentes: agentes(10) });
    expect(naTela().ficha).toBe("ficha 10");
  });

  it("no celular, cada parte é uma seção, e abrir uma ficha leva a ela", () => {
    const { naTela, secoes, tela, tocar } = montar({ largura: 360 });
    expect(secoes()).toEqual(["Ficha", "Esquadrão", "Rolagens"]);
    expect(naTela()).toEqual({ ficha: "ficha 10 estreita", cartoes: 0, rolagens: false });
    tocar("Esquadrão");
    expect(naTela()).toEqual({ ficha: null, cartoes: 2, rolagens: false });
    tocar("Abrir a ficha de Agente 30");
    expect(naTela().ficha).toBe("ficha 30 estreita");
    tela.componentInstance.alternarRolagens();
    tela.detectChanges();
    expect(naTela()).toEqual({ ficha: null, cartoes: 0, rolagens: true });
    tela.componentInstance.alternarRolagens();
    tela.detectChanges();
    expect(naTela().ficha).not.toBeNull();
  });

  it("o Mestre tem o Esquadrão no centro e pede a ficha para a página", () => {
    const { naTela, secoes, tela, tocar } = montar({ ehMestre: true });
    const abertas: number[] = [];
    tela.componentInstance.abriuFicha.subscribe((id) => abertas.push(id));
    expect(secoes()).toEqual([]);
    expect(naTela()).toEqual({ ficha: null, cartoes: 2, rolagens: true });
    tocar("Abrir a ficha de Agente 30");
    expect(abertas).toEqual([30]);
  });

  it("com as rolagens em outra janela, o lugar delas leva até lá", () => {
    const { abrirCampanha, naTela, tocar } = montar({ emJanela: true });
    expect(naTela().rolagens).toBe(false);
    tocar("Ir para a janela");
    expect(abrirCampanha).toHaveBeenCalledWith(7);
  });

  it("sem ficha, oferece ligar uma ou criar; na prévia, só diz", () => {
    const { agentes, por, raiz } = montar();
    por({ agentes: agentes() });
    expect(raiz.querySelector('.mesa__acoes a[href="/fichas/nova?campanha=7"]')).not.toBeNull();
    por({ soLeitura: true });
    expect(raiz.querySelector(".mesa__acoes")).toBeNull();
    expect(raiz.textContent).toContain("Esta pessoa ainda não ligou uma ficha.");
  });
});
