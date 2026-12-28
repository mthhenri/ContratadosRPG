import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { AtributoEnum, NumeroAgenteEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { calcularAgente } from "@contratados-rpg/shared/motores/v5/ficha";
import {
  criarFichaVazia,
  montarAgente,
  type AgenteAjusteDto,
  type AgenteFichaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";

import { FichaAgenteStore } from "../../ficha-agente.store";
import { NumeroFicha } from "../numero-ficha/numero-ficha.component";
import { ContaAberta } from "./conta-aberta.component";
import { ContasAbertasService } from "./contas-abertas.service";

const { DEFESA, ESQUIVAR, LIMITE_TRAUMAS, VIDA_MAXIMA } = NumeroAgenteEnum;

function montar({ podeEditar = true } = {}) {
  const ficha = signal<AgenteFichaDto>(criarFichaVazia("Agente"));
  const store = {
    ficha,
    agente: () => calcularAgente(montarAgente(ficha())),
    podeEditar: signal(podeEditar),
    mudar: vi.fn(),
  };
  TestBed.configureTestingModule({
    providers: [ContasAbertasService, { provide: FichaAgenteStore, useValue: store }],
  });
  const contas = TestBed.inject(ContasAbertasService);
  const tela = TestBed.createComponent(ContaAberta);
  const raiz = tela.nativeElement as HTMLElement;
  const ajustar = (...ajustes: AgenteAjusteDto[]) => {
    ficha.update((atual) => ({ ...atual, ajustes }));
    tela.detectChanges();
  };
  return {
    ficha, store, contas, tela, raiz, ajustar,
    abrir: (...alvo: Parameters<ContasAbertasService["abrir"]>) => {
      contas.abrir(...alvo);
      tela.detectChanges();
    },
    ler: (seletor: string) => raiz.querySelector(seletor)?.textContent?.replace(/\s+/g, " ").trim(),
    digitar: (seletor: string, valor: string) => {
      const campo = raiz.querySelector<HTMLInputElement>(seletor)!;
      campo.value = valor;
      campo.dispatchEvent(new Event("input"));
      tela.detectChanges();
    },
    salvar: () => {
      raiz.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }));
      tela.detectChanges();
    },
  };
}

const ajusteVida: AgenteAjusteDto = {
  id: "VIDA_MAXIMA", numero: VIDA_MAXIMA, diferenca: -10, motivo: "Maldição",
  autorNome: "Dona", data: "2026-12-28T12:00:00.000Z",
};

describe("ContaAberta", () => {
  beforeAll(() => {
    // O jsdom não abre <dialog>.
    HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
    HTMLDialogElement.prototype.close ??= function () { this.open = false; };
  });

  it("mostra cada parte, e elas somam o total", () => {
    const { abrir, ler, raiz, store } = montar();
    abrir({ numero: VIDA_MAXIMA });
    const { total, parcelas } = store.agente().vidaMaxima;
    expect(ler(".modal__titulo")).toBe("Vida máxima");
    expect(ler(".conta__numero")).toBe(String(total));
    expect(raiz.querySelectorAll(".conta__amostra").length).toBe(parcelas.length);
  });

  it("guarda a diferença para a regra, com o motivo", () => {
    const { abrir, digitar, salvar, store } = montar();
    abrir({ numero: VIDA_MAXIMA });
    digitar(".stepper__valor", String(store.agente().vidaMaxima.total - 10));
    digitar(".conta__motivo", " Maldição ");
    salvar();
    expect(store.mudar).toHaveBeenCalledExactlyOnceWith({
      tipo: "POR", parte: "ajustes",
      elemento: { id: "VIDA_MAXIMA", numero: VIDA_MAXIMA, diferenca: -10, motivo: "Maldição" },
    });
  });

  it("se a regra muda com o número já digitado, o total pedido continua valendo", () => {
    const { abrir, digitar, ficha, salvar, store, tela } = montar();
    abrir({ numero: DEFESA });
    digitar(".stepper__valor", "20");
    ficha.update((atual) => ({ ...atual, escolhas: { ...atual.escolhas, nivel: 4 } }));
    tela.detectChanges();
    salvar();
    const [{ elemento }] = store.mudar.mock.calls[0] as [{ elemento: AgenteAjusteDto }];
    expect(elemento.diferenca).toBe(20 - store.agente().defesa.total);
  });

  it("mostra a regra, o ajuste e quem ajustou, e trocar parte do número da regra", () => {
    const { abrir, ajustar, digitar, ler, salvar, store } = montar();
    const regra = store.agente().vidaMaxima.total;
    ajustar(ajusteVida);
    abrir({ numero: VIDA_MAXIMA });
    expect(ler(".conta__linha--regra .conta__valor")).toBe(String(regra));
    expect(ler(".conta__linha--ajuste")).toContain("Ajuste na mão Maldição Dona,");
    digitar(".stepper__valor", String(regra + 3));
    salvar();
    expect(store.mudar.mock.lastCall![0]).toMatchObject({ elemento: { diferenca: 3 } });
  });

  it("zera pelo botão ou voltando ao número da regra", () => {
    const { abrir, ajustar, digitar, raiz, salvar, store } = montar();
    const regra = store.agente().vidaMaxima.total;
    const tirar = { tipo: "TIRAR", parte: "ajustes", id: "VIDA_MAXIMA" };
    ajustar(ajusteVida);
    abrir({ numero: VIDA_MAXIMA });
    raiz.querySelector<HTMLButtonElement>(".conta__acoes button[type=button]")!.click();
    expect(store.mudar).toHaveBeenLastCalledWith(tirar);
    digitar(".stepper__valor", String(regra));
    salvar();
    expect(store.mudar).toHaveBeenCalledTimes(2);
    expect(store.mudar).toHaveBeenLastCalledWith(tirar);
  });

  it("não tem formulário para quem só vê, nem em número sem ajuste, nem em conta avulsa", () => {
    const leitor = montar({ podeEditar: false });
    leitor.ajustar(ajusteVida);
    leitor.abrir({ numero: VIDA_MAXIMA });
    expect(leitor.raiz.querySelector("form")).toBeNull();
    expect(leitor.raiz.querySelector(".conta__linha--ajuste")).not.toBeNull();

    TestBed.resetTestingModule();
    const dono = montar();
    dono.abrir({ numero: LIMITE_TRAUMAS });
    expect(dono.raiz.querySelector("form")).toBeNull();
    dono.abrir({
      titulo: "Dano do Fuzil", conta: { total: 9, parcelas: [{ origem: "Pontaria", valor: 9 }] },
    });
    expect(dono.raiz.querySelector("form")).toBeNull();
    expect(dono.ler(".modal__titulo")).toBe("Dano do Fuzil");
  });

  it("esquece o que foi digitado ao abrir outro número", () => {
    const { abrir, digitar, raiz, store } = montar();
    abrir({ numero: DEFESA });
    digitar(".stepper__valor", "99");
    abrir({ numero: ESQUIVAR });
    expect(raiz.querySelector<HTMLInputElement>(".stepper__valor")!.value)
      .toBe(String(store.agente().reacoes.ESQUIVAR.total));
  });

  it("o ajuste na Defesa aparece na reação como parte dela", () => {
    const { abrir, ajustar, ler } = montar();
    ajustar({ id: "DEFESA", numero: DEFESA, diferenca: 2 });
    abrir({ numero: ESQUIVAR });
    expect(ler(".conta__linhas")).toContain("Ajuste na Defesa +2");
    expect(ler(".conta__linha--ajuste")).toBeUndefined();
  });
});

describe("NumeroFicha", () => {
  it("mostra o total com a regra e a diferença, e abre a conta", () => {
    const { ajustar, contas } = montar();
    const alvo = { numero: NumeroAgenteEnum.ATRIBUTO, atributo: AtributoEnum.FORCA };
    ajustar({ id: "ATRIBUTO:FORCA", ...alvo, diferenca: 2 });
    const numero = TestBed.createComponent(NumeroFicha);
    numero.componentRef.setInput("alvo", alvo);
    numero.detectChanges();
    const botao = (numero.nativeElement as HTMLElement).querySelector("button")!;
    expect(botao.textContent!.replace(/\s+/g, " ").trim()).toBe("3 (1 + 2)");
    expect(botao.getAttribute("aria-label"))
      .toBe("Força: 3, ajustado na mão, 1 + 2. Abrir a conta");
    botao.click();
    expect(contas.aberta()).toEqual(alvo);
  });
});
