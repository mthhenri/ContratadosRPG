import { Component, input, model, output, signal } from "@angular/core";
import { By } from "@angular/platform-browser";
import { TestBed } from "@angular/core/testing";
import { of } from "rxjs";

import { SessaoService } from "../../../../core/services/sessao.service";
import { TempoRealService } from "../../../../core/services/tempo-real.service";
import { chaveNavegador } from "../../../../core/navegador/chave-navegador";
import { criarTempoReal } from "../../../campanha/testing/campanha-de-teste";
import { DocumentoService } from "../../../documento/documento.service";
import { montarTela } from "../../../ficha/testing/ficha-de-teste";
import { QuadroTela } from "../../../quadro/componentes/quadro-tela/quadro-tela.component";
import { QuadroStore } from "../../../quadro/quadro.store";
import { CenaService } from "../../cena.service";
import { documento } from "../../testing/cena-de-teste";
import { MesaInvestigacao } from "../mesa-investigacao/mesa-investigacao.component";
import { Investigacao } from "./investigacao.component";

@Component({ selector: "app-quadro-tela", template: "prende {{ prenderDocumentoId() }}" })
class QuadroFalso {
  readonly prenderDocumentoId = input<number | null>(null);
  readonly mostrarDocumentoId = input<number | null>(null);
  readonly membros = input<unknown>();
}

@Component({ selector: "app-mesa-investigacao", template: "mesa" })
class MesaFalsa {
  readonly campanhaId = input<number>();
  readonly agentes = input<unknown>();
  readonly rolagens = input<unknown>();
  readonly carregandoRolagens = input<boolean>();
  readonly soLeitura = input<boolean>();
  readonly temMais = input<boolean>();
  readonly carregandoMais = input<boolean>();
  readonly fichaAberta = model<number | null>();
  readonly carregarMais = output<void>();
}

describe("Investigacao", () => {
  const LAUDO = documento(1, "Laudo");
  const PLANTA = documento(2, "Planta", { revelado: true });

  function montar(papel: string, { larguras = [] as readonly string[], entradas = {} } = {}) {
    vi.stubGlobal("matchMedia", (consulta: string) => ({
      matches: larguras.some((largura) => consulta.includes(largura)),
      addEventListener: () => undefined, removeEventListener: () => undefined,
    }));
    const tempoReal = criarTempoReal();
    const lista = signal([LAUDO, PLANTA]);
    const mudar = (feito: typeof lista extends () => infer L ? L : never) => {
      lista.set(feito);
      return of(feito);
    };
    const servico = {
      listarDocumentos: vi.fn(() => of(lista())),
      listarDocumentosAssistindo: vi.fn(() => of([PLANTA])),
      recuperarDocumentoAssistindo: vi.fn(() => of({ id: 2, titulo: "Planta" })),
      anexarDocumento: vi.fn((_: number, id: number) =>
        mudar([...lista(), documento(id, "Bilhete")])),
      apresentarDocumento: vi.fn((_: number, id: number) => mudar(lista().map((um) =>
        ({ ...um, noPalco: um.documentoId === id, revelado: true })))),
      limparPalco: vi.fn(() => mudar(lista().map((um) => ({ ...um, noPalco: false })))),
      removerDocumento: vi.fn(() => mudar([PLANTA])),
    };
    const quadro = {
      iniciar: vi.fn(), revelarNoQuadro: vi.fn(() => of({})),
      quadroCarregado: () => ({ lugares: [{ documento: { id: 2 } }] }),
    };
    TestBed.configureTestingModule({ providers: [
      { provide: CenaService, useValue: servico },
      { provide: DocumentoService, useValue: {
        listar: () => of([
          { id: 1, titulo: "Laudo", tipo: "TEXTO" }, { id: 9, titulo: "Bilhete", tipo: "TEXTO" },
        ]),
        recuperar: (id: number) => of(
          { id, titulo: "Laudo", tipo: "TEXTO", conteudoMarkdown: "Ninguém entrou." },
        ),
      } },
      { provide: SessaoService, useValue: { usuario: () => ({ id: 1 }) } },
      { provide: TempoRealService, useValue: tempoReal },
    ] });
    TestBed.overrideComponent(Investigacao, {
      remove: { imports: [QuadroTela, MesaInvestigacao], providers: [QuadroStore] },
      add: {
        imports: [QuadroFalso, MesaFalsa], providers: [{ provide: QuadroStore, useValue: quadro }],
      },
    });
    const tela = montarTela(Investigacao, {
      campanhaId: 7, cenaId: 3, papel, agentes: [], rolagens: [], ...entradas,
    });
    const menu = (nome: string, acao: string) => {
      tela.clicar(`Mais ações de ${nome}`);
      [...tela.raiz.querySelectorAll<HTMLElement>('[role="menuitem"]')]
        .find(({ textContent }) => textContent!.trim() === acao)!.click();
      tela.tela.detectChanges();
    };
    return { ...tela, menu, quadro, servico, tempoReal };
  }

  afterEach(() => {
    localStorage.removeItem(chaveNavegador("investigacao"));
    vi.unstubAllGlobals();
  });

  it("repassa às rolagens o que falta carregar, e devolve o pedido", () => {
    const { tela } = montar("MESTRE", { entradas: { temMais: true, carregandoMais: true } });
    const pedidos = vi.fn();
    tela.componentInstance.carregarMais.subscribe(pedidos);
    const mesa = tela.debugElement.query(By.css("app-mesa-investigacao")).componentInstance as MesaFalsa;
    expect([mesa.temMais(), mesa.carregandoMais()]).toEqual([true, true]);
    mesa.carregarMais.emit();
    expect(pedidos).toHaveBeenCalledOnce();
  });

  it("o Mestre revela no palco, tira de lá e o documento continua revelado", () => {
    const { achar, clicar, ler, servico } = montar("MESTRE");
    expect(ler(".documentos__lista")).toContain("Laudo Oculto");
    expect(ler("app-palco")).toContain("Palco livre");
    clicar("Revelar e apresentar Laudo");
    expect(servico.apresentarDocumento).toHaveBeenCalledWith(3, 1);
    expect(ler(".palco__titulo")).toBe("Laudo");
    clicar("Tirar Laudo do palco");
    expect(ler(".documentos__lista")).toContain("Laudo Revelado");
    expect(achar("Tirar")).toBeUndefined();
  });

  it("anexa só o que ainda não está na cena, e a janela fica aberta para outro", () => {
    const { clicar, ler, raiz, servico } = montar("MESTRE");
    clicar("+ Anexar");
    const janela = () => raiz.querySelector("app-janela-anexar")!;
    expect(janela().textContent).not.toContain("Laudo");
    janela().querySelector<HTMLButtonElement>("button[app-documento-cartao]")!.click();
    expect(servico.anexarDocumento).toHaveBeenCalledWith(3, 9);
    TestBed.tick();
    expect(ler(".documentos__lista")).toContain("Bilhete");
    expect(janela().textContent).toContain("Nenhum documento para anexar.");
  });

  it("o menu revela no quadro, ou mostra lá o que já está preso", () => {
    const { menu, quadro, servico, raiz } = montar("MESTRE");
    menu("Laudo", "Revelar no quadro");
    expect(quadro.revelarNoQuadro).toHaveBeenCalledWith(1);
    menu("Planta", "Mostrar no quadro dos jogadores");
    expect(quadro.revelarNoQuadro).toHaveBeenCalledOnce();
    menu("Laudo", "Tirar da cena");
    expect(servico.removerDocumento).toHaveBeenCalledWith(3, 1);
    expect(raiz.querySelectorAll(".documentos__item")).toHaveLength(1);
  });

  it("quem joga prende no quadro e não muda a cena; encerrada, nem o Mestre muda", () => {
    const { achar, clicar, ler } = montar("JOGADOR");
    for (const rotulo of ["+ Anexar", "Mais ações de Laudo", "Revelar e apresentar Laudo"]) {
      expect(achar(rotulo)).toBeUndefined();
    }
    clicar("Prender Planta no quadro");
    expect(ler("app-quadro-tela")).toBe("prende 2");
    TestBed.resetTestingModule();
    const encerrada = montar("MESTRE", { entradas: { encerrada: true } });
    expect(encerrada.achar("+ Anexar")).toBeUndefined();
    expect(encerrada.raiz.querySelectorAll(".documentos__item")).toHaveLength(2);
  });

  it("quem só assiste lê o recorte dele e não prende nada", () => {
    const { achar, quadro, raiz, servico } = montar("ESPECTADOR", {
      entradas: { usuarioAlvoId: 5 },
    });
    expect(servico.listarDocumentos).not.toHaveBeenCalled();
    expect(raiz.querySelectorAll(".documentos__item")).toHaveLength(1);
    expect(achar("Prender Planta no quadro")).toBeUndefined();
    expect(quadro.iniciar).toHaveBeenCalledWith({
      campanhaId: 7, leitor: { usuarioId: 1, papel: "ESPECTADOR" }, rotaEspectador: false,
      previaUsuarioAlvoId: 5,
    });
  });

  it("lembra o que está recolhido, e um documento novo reabre o palco", () => {
    const recolhidas = (raiz: HTMLElement) =>
      raiz.querySelectorAll(".investigacao__lateral--recolhida").length;
    const antes = montar("MESTRE");
    antes.clicar("Recolher Biblioteca da cena");
    antes.clicar("Minimizar palco");
    expect(recolhidas(antes.raiz)).toBe(1);
    TestBed.resetTestingModule();
    const depois = montar("MESTRE");
    expect(recolhidas(depois.raiz)).toBe(1);
    expect(depois.achar("○ Palco")).toBeDefined();
    depois.clicar("Abrir Biblioteca da cena");
    depois.clicar("Revelar e apresentar Laudo");
    TestBed.tick();
    expect(depois.achar("● No palco")).toBeUndefined();
    expect(recolhidas(depois.raiz)).toBe(0);
  });

  it("no celular são abas, e o que o Mestre apresenta vem para a frente", () => {
    const { ler, raiz, servico, tempoReal, tela } = montar("JOGADOR", {
      larguras: ["max-width: 560px", "1499px"],
    });
    const aba = () => ler('[role="tab"][aria-selected="true"]');
    expect(aba()).toBe("Quadro");
    servico.listarDocumentos.mockReturnValue(of([{ ...PLANTA, noPalco: true }]));
    tempoReal.cenaDocumentoAlterado$.next({ cenaId: 3 });
    tela.detectChanges();
    expect(aba()).toBe("Palco");
    [...raiz.querySelectorAll<HTMLElement>('[role="tab"]')].at(-1)!.click();
    tela.detectChanges();
    expect(ler(".investigacao__barra-aviso")).toContain("Ver");
  });
});
