import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { calcularAgente } from "@contratados-rpg/shared/motores/v5/ficha";
import {
  criarFichaVazia, montarAgente, type AgenteFichaDto, type FichaCopiaOrigemDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { of } from "rxjs";

import { TopbarContextoService } from "../../../../core/services/topbar-contexto.service";
import { AcervoService } from "../../acervo.service";
import { AmplificadoresAgente } from "../../amplificadores-agente";
import { CopiaFichaService } from "../../copia-ficha.service";
import {
  ContasAbertasService,
} from "../../componentes/conta-aberta/contas-abertas.service";
import { FichaAgenteService } from "../../ficha-agente.service";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { FragmentosAgente } from "../../fragmentos-agente";
import { HabilidadesAgente } from "../../habilidades-agente";
import { InventarioAgente } from "../../inventario-agente";
import { CombinacoesAgente } from "../../combinacoes-agente";
import { JogoAgente } from "../../jogo-agente";
import { MarcasHabilidade } from "../../marcas-habilidade";
import { OriginalAgente } from "../../original-agente";
import { RegistroRolagens } from "../../registro-rolagens";
import { AgentePage } from "./agente.page";

describe("AgentePage", () => {
  function montar() {
    const ficha = signal<AgenteFichaDto | null>(null);
    const store = {
      ficha,
      abrir: vi.fn(() => Promise.resolve()),
      agente: () => {
        const atual = ficha();
        return atual && calcularAgente(montarAgente(atual));
      },
      entrada: () => {
        const atual = ficha();
        return atual && montarAgente(atual);
      },
      aberta: signal<{ id: number; copiaDe: FichaCopiaOrigemDto | null } | null>(null),
      imagemUrl: () => null,
      podeEditar: signal(true),
      falha: signal<string | null>(null),
      situacao: signal("SALVA"),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AcervoService, useValue: {} },
        {
          provide: CopiaFichaService,
          useValue: { lerOriginal: () => of({ id: 3, nome: "Agente", partes: [] }) },
        },
        { provide: FichaAgenteService, useValue: {} },
      ],
    });
    TestBed.overrideComponent(AgentePage, {
      set: {
        providers: [
          CombinacoesAgente, ContasAbertasService, HabilidadesAgente, InventarioAgente, JogoAgente,
          MarcasHabilidade, OriginalAgente, AmplificadoresAgente, FragmentosAgente, { provide: RegistroRolagens, useValue: {} },
          { provide: FichaAgenteStore, useValue: store },
        ],
      },
    });
    const tela = TestBed.createComponent(AgentePage);
    tela.componentRef.setInput("id", "7");
    tela.detectChanges();
    return { store, tela, raiz: tela.nativeElement as HTMLElement };
  }

  it("abre a ficha do endereço e mostra as partes, com o nome no topo", () => {
    const { raiz, store, tela } = montar();
    expect(store.abrir).toHaveBeenCalledExactlyOnceWith(7);
    expect(raiz.querySelector("app-saude")).toBeNull();
    store.ficha.set(criarFichaVazia("Agente"));
    tela.detectChanges();
    const tem = (partes: readonly string[]) => {
      for (const parte of partes) {
        expect(raiz.querySelector(`app-${parte}`), parte).not.toBeNull();
      }
    };
    const abrir = (aba: string) => {
      raiz.querySelector<HTMLButtonElement>(`#aba-${aba}`)!.click();
      tela.detectChanges();
    };
    tem([
      "topo-ficha", "saude", "atributos", "ataques", "habilidades", "defesas", "mochila-rapida",
      "conta-aberta", "historico-ficha",
    ]);
    abrir("QUEM");
    tem(["identidade", "origem", "historia"]);
    abrir("LESOES");
    tem(["condicoes", "lesoes", "sanidade"]);
    abrir("MOCHILA");
    tem(["inventario", "fragmentos", "amplificadores"]);
    abrir("ROLAGENS");
    tem(["turno", "testes", "rolar", "combinacoes", "ultimas-rolagens"]);
    expect(TestBed.inject(TopbarContextoService).ficha()).toBe("Agente");
    tela.destroy();
    expect(TestBed.inject(TopbarContextoService).ficha()).toBeNull();
  });

  it("abre as abas por toque e por teclado, e a que já abriu continua montada", () => {
    const { raiz, store, tela } = montar();
    store.ficha.set(criarFichaVazia("Agente"));
    tela.detectChanges();
    const abas = [...raiz.querySelectorAll<HTMLButtonElement>("[role=tab]")];
    expect(abas.map(({ textContent }) => textContent!.trim())).toEqual(
      ["Ficha", "Habilidades", "Equipamento", "Quem é", "Lesões", "Rolagens", "Anotações"],
    );
    expect(raiz.querySelector("app-inventario")).toBeNull();
    abas[2].click();
    tela.detectChanges();
    expect(raiz.querySelector("app-inventario")).not.toBeNull();
    expect(raiz.querySelector("#painel-FICHA")!.hasAttribute("hidden")).toBe(true);
    abas[2].focus();
    abas[2].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    tela.detectChanges();
    expect(raiz.querySelector("app-identidade")).not.toBeNull();
    expect(raiz.querySelector("app-inventario")).not.toBeNull();
  });

  it("abre a aba do endereço e guarda nele a que for escolhida", () => {
    const { raiz, store, tela } = montar();
    const navegar = vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true);
    tela.componentRef.setInput("aba", "lesoes");
    store.ficha.set(criarFichaVazia("Agente"));
    tela.detectChanges();
    expect(raiz.querySelector("#painel-LESOES")!.hasAttribute("hidden")).toBe(false);

    raiz.querySelector<HTMLButtonElement>("#aba-MOCHILA")!.click();
    raiz.querySelector<HTMLButtonElement>("#aba-FICHA")!.click();
    expect(navegar.mock.calls.map(([, extras]) => extras!.queryParams))
      .toEqual([{ aba: "equipamento" }, { aba: null }]);
  });

  describe("cópia de uma ficha da 4.1.4", () => {
    /** `largura` decide quais dos cortes a janela passa. */
    const abrirCopia = (largura: number, copiaDe: FichaCopiaOrigemDto | null = {
      fichaId: 3, data: "2026-12-28T15:00:00.000Z",
    }) => {
      vi.stubGlobal("matchMedia", (corte: string) => ({
        matches: largura <= Number(/\d+/.exec(corte)![0]),
        addEventListener: vi.fn(), removeEventListener: vi.fn(),
      }));
      const parte = montar();
      vi.unstubAllGlobals();
      parte.store.aberta.set({ id: 7, copiaDe });
      parte.store.ficha.set(criarFichaVazia("Agente"));
      parte.tela.detectChanges();
      const acao = () => TestBed.inject(TopbarContextoService).acoesFicha()
        .find(({ rotulo }) => rotulo === "Ficha da 4.1.4");
      const tocar = (elemento?: HTMLElement | null) => {
        elemento!.click();
        parte.tela.detectChanges();
      };
      const pedir = () => {
        acao()!.fazer();
        parte.tela.detectChanges();
      };
      return { ...parte, acao, pedir, tocar };
    };

    it("abre a original ao lado, fecha e reabre sem trocar de aba", () => {
      const { pedir, raiz, tocar } = abrirCopia(1366);
      const aba = () => raiz.querySelector("app-abas [aria-selected=true]")!.textContent!.trim();
      expect(raiz.querySelector("app-faixa-copia")).not.toBeNull();
      expect(raiz.querySelector("aside app-ficha-original")).not.toBeNull();
      expect(aba()).toBe("Ficha");
      tocar(raiz.querySelector<HTMLElement>("#aba-HABILIDADES"));
      tocar(raiz.querySelector<HTMLElement>("[aria-label='Fechar a ficha da 4.1.4']"));
      expect(raiz.querySelector("aside")).toBeNull();
      expect(aba()).toBe("Habilidades");
      pedir();
      expect(raiz.querySelector("aside")).not.toBeNull();
      expect(aba()).toBe("Habilidades");
    });

    it("o botão de uma pendência abre a aba onde ela se resolve", () => {
      const { raiz, tocar } = abrirCopia(1920);
      tocar(raiz.querySelector<HTMLElement>("app-faixa-copia button"));
      tocar([...raiz.querySelectorAll<HTMLElement>("[role=menuitem]")]
        .find(({ textContent }) => textContent!.includes("Origem")));
      expect(raiz.querySelector("app-abas [aria-selected=true]")!.textContent!.trim())
        .toBe("Quem é");
      expect(raiz.querySelector("#painel-QUEM app-origem")).not.toBeNull();
    });

    it("na tela larga, a ficha segue em duas colunas", () => {
      const { raiz } = abrirCopia(1920);
      expect(raiz.querySelector("aside")).not.toBeNull();
      expect(raiz.querySelector(".partes--uma")).toBeNull();
    });

    it("no celular, abre numa folha pelo botão", () => {
      const { pedir, raiz } = abrirCopia(360);
      expect(raiz.querySelector("aside")).toBeNull();
      expect(raiz.querySelector("app-ficha-original")).toBeNull();
      pedir();
      expect(raiz.querySelector("app-modal app-ficha-original")).not.toBeNull();
    });

    it("só existe para quem edita, e só nas cópias", () => {
      const { raiz, store, tela } = abrirCopia(1920);
      store.podeEditar.set(false);
      tela.detectChanges();
      expect(raiz.querySelector("aside")).toBeNull();
      expect(raiz.querySelector("app-faixa-copia")).not.toBeNull();
      TestBed.resetTestingModule();
      const outra = abrirCopia(1920, null);
      expect(outra.acao()).toBeUndefined();
      expect(outra.raiz.querySelector("aside, app-faixa-copia")).toBeNull();
    });
  });

  it("quem só visualiza não vê história nem anotações", () => {
    const { raiz, store, tela } = montar();
    store.ficha.set(criarFichaVazia("Agente"));
    store.podeEditar.set(false);
    tela.detectChanges();
    raiz.querySelector<HTMLButtonElement>("#aba-QUEM")!.click();
    tela.detectChanges();
    expect(raiz.querySelectorAll("app-historia")).toHaveLength(1);
    expect(raiz.querySelector("#aba-ANOTACOES")).toBeNull();
  });

  it("mostra a gravação o tempo todo", () => {
    const { raiz, store, tela } = montar();
    store.ficha.set(criarFichaVazia("Agente"));
    for (const [situacao, texto] of [
      ["SALVA", "Salvo"], ["SALVANDO", "Salvando…"], ["SEM_CONEXAO", "Sem conexão. Guardado aqui"],
    ]) {
      store.situacao.set(situacao);
      tela.detectChanges();
      expect(raiz.querySelector(".situacao")!.textContent!.trim()).toBe(texto);
    }
  });

  it("não dá as ações a quem só visualiza", () => {
    const { raiz, store, tela } = montar();
    store.ficha.set(criarFichaVazia("Agente"));
    store.podeEditar.set(false);
    tela.detectChanges();
    expect(TestBed.inject(TopbarContextoService).acoesFicha()).toEqual([]);
    expect(raiz.querySelector("app-historico-ficha")).toBeNull();
    expect(raiz.querySelector(".situacao")!.textContent).toBe("Só leitura");
  });

  it("diz por que não abriu e tenta de novo", () => {
    const { raiz, store, tela } = montar();
    store.falha.set("Ficha não encontrada.");
    tela.detectChanges();
    expect(raiz.textContent).toContain("Ficha não encontrada.");
    raiz.querySelector<HTMLButtonElement>("[estadoVazioAcao]")!.click();
    expect(store.abrir).toHaveBeenCalledTimes(2);
  });
});
