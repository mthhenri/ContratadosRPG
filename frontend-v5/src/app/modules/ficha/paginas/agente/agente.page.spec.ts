import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { calcularAgente } from "@contratados-rpg/shared/motores/v5/ficha";
import {
  criarFichaVazia, montarAgente, type AgenteFichaDto, type FichaCopiaOrigemDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { of } from "rxjs";

import { TopbarContextoService } from "../../../../core/services/topbar-contexto.service";
import { AcervoService } from "../../acervo.service";
import { CopiaFichaService } from "../../copia-ficha.service";
import {
  ContasAbertasService,
} from "../../componentes/conta-aberta/contas-abertas.service";
import { FichaAgenteService } from "../../ficha-agente.service";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { HabilidadesAgente } from "../../habilidades-agente";
import { InventarioAgente } from "../../inventario-agente";
import { JogoAgente } from "../../jogo-agente";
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
          ContasAbertasService, HabilidadesAgente, InventarioAgente, JogoAgente,
          OriginalAgente, { provide: RegistroRolagens, useValue: {} },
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
    for (const parte of [
      "identidade", "saude", "defesas", "atributos", "numeros-jogo", "condicoes", "lesoes",
      "sanidade", "conta-aberta", "historico-ficha",
    ]) expect(raiz.querySelector(`app-${parte}`), parte).not.toBeNull();
    raiz.querySelector<HTMLButtonElement>("#aba-ROLAGENS")!.click();
    tela.detectChanges();
    for (const parte of ["turno", "ataques", "testes", "ultimas-rolagens"]) {
      expect(raiz.querySelector(`app-${parte}`), parte).not.toBeNull();
    }
    expect(TestBed.inject(TopbarContextoService).contexto()).toBe("Agente");
    tela.destroy();
    expect(TestBed.inject(TopbarContextoService).contexto()).toBeNull();
  });

  it("abre as abas por toque e por teclado, e a que já abriu continua montada", () => {
    const { raiz, store, tela } = montar();
    store.ficha.set(criarFichaVazia("Agente"));
    tela.detectChanges();
    const abas = [...raiz.querySelectorAll<HTMLButtonElement>("[role=tab]")];
    expect(abas.map(({ textContent }) => textContent!.trim()))
      .toEqual(["Em jogo", "Rolagens", "Inventário", "Habilidades", "História"]);
    expect(raiz.querySelector("app-habilidades")).toBeNull();
    abas[3].click();
    tela.detectChanges();
    expect(raiz.querySelector("app-habilidades")).not.toBeNull();
    expect(raiz.querySelector("#painel-EM_JOGO")!.hasAttribute("hidden")).toBe(true);
    abas[3].focus();
    abas[3].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    tela.detectChanges();
    expect(raiz.querySelectorAll("app-historia")).toHaveLength(3);
    expect(raiz.querySelector("app-habilidades")).not.toBeNull();
  });

  it("na tela estreita, o agente é a primeira aba", () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    }));
    const { raiz, store, tela } = montar();
    store.ficha.set(criarFichaVazia("Agente"));
    tela.detectChanges();
    vi.unstubAllGlobals();
    expect(raiz.querySelector("[role=tab]")!.textContent).toContain("Agente");
    expect(raiz.querySelectorAll("app-saude")).toHaveLength(1);
    expect(raiz.querySelector("#painel-AGENTE app-saude")).not.toBeNull();
    expect(raiz.querySelector("app-atributos")).toBeNull();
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
      const botao = () => [...parte.raiz.querySelectorAll<HTMLElement>("[app-coluna-acoes-item]")]
        .find(({ textContent }) => textContent!.includes("Ficha da 4.1.4"));
      const tocar = (elemento?: HTMLElement | null) => {
        elemento!.click();
        parte.tela.detectChanges();
      };
      return { ...parte, botao, tocar };
    };

    it("abre a original ao lado, fecha e reabre sem trocar de aba", () => {
      const { botao, raiz, tocar } = abrirCopia(1366);
      const aba = () => raiz.querySelector("app-abas [aria-selected=true]")!.textContent!.trim();
      expect(raiz.querySelector("app-faixa-copia")).not.toBeNull();
      expect(raiz.querySelector("aside app-ficha-original")).not.toBeNull();
      expect(aba()).toBe("Agente");
      tocar(raiz.querySelector<HTMLElement>("#aba-HABILIDADES"));
      tocar(raiz.querySelector<HTMLElement>("[aria-label='Fechar a ficha da 4.1.4']"));
      expect(raiz.querySelector("aside")).toBeNull();
      expect(raiz.querySelector("#aba-AGENTE")).toBeNull();
      expect(aba()).toBe("Habilidades");
      expect(botao()!.getAttribute("aria-pressed")).toBe("false");
      tocar(botao());
      expect(raiz.querySelector("aside")).not.toBeNull();
      expect(aba()).toBe("Habilidades");
    });

    it("na tela larga, a ficha segue em duas colunas", () => {
      const { raiz } = abrirCopia(1920);
      expect(raiz.querySelector("aside")).not.toBeNull();
      expect(raiz.querySelectorAll(".agente__coluna")).toHaveLength(2);
    });

    it("no celular, abre numa folha pelo botão", () => {
      const { botao, raiz, tocar } = abrirCopia(360);
      expect(raiz.querySelector("aside")).toBeNull();
      expect(raiz.querySelector("app-ficha-original")).toBeNull();
      tocar(botao());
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
      expect(outra.botao()).toBeUndefined();
      expect(outra.raiz.querySelector("aside, app-faixa-copia")).toBeNull();
    });
  });

  it("quem só visualiza não vê história nem anotações", () => {
    const { raiz, store, tela } = montar();
    store.ficha.set(criarFichaVazia("Agente"));
    store.podeEditar.set(false);
    tela.detectChanges();
    raiz.querySelector<HTMLButtonElement>("#aba-HISTORIA")!.click();
    tela.detectChanges();
    expect(raiz.querySelectorAll("app-historia")).toHaveLength(1);
  });

  it("mostra a gravação o tempo todo", () => {
    const { raiz, store, tela } = montar();
    store.ficha.set(criarFichaVazia("Agente"));
    for (const [situacao, texto] of [
      ["SALVA", "Salvo"], ["SALVANDO", "Salvando…"], ["SEM_CONEXAO", "Sem conexão. Guardado aqui"],
    ]) {
      store.situacao.set(situacao);
      tela.detectChanges();
      expect(raiz.querySelector(".agente__gravacao")!.textContent!.trim()).toBe(texto);
    }
  });

  it("não dá as ações a quem só visualiza", () => {
    const { raiz, store, tela } = montar();
    store.ficha.set(criarFichaVazia("Agente"));
    store.podeEditar.set(false);
    tela.detectChanges();
    expect(raiz.querySelector("app-coluna-acoes")).toBeNull();
    expect(raiz.querySelector("app-historico-ficha")).toBeNull();
    expect(raiz.querySelector(".agente__gravacao")!.textContent).toBe("Só leitura");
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
