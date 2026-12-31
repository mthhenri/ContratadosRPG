import {
  CicatrizEnum, CondicaoEnum, HabilidadeEnum, ItemEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import { criarFichaVazia } from "@contratados-rpg/shared/motores/v5/gravacao";
import { TestBed } from "@angular/core/testing";
import { vi } from "vitest";

import { JogoAgente } from "../../jogo-agente";
import { marcarDados } from "../../testing/dados-marcados";
import { montarParte } from "../../testing/ficha-de-teste";
import { Turno } from "./turno.component";

describe("Turno", () => {
  afterEach(() => vi.restoreAllMocks());

  it("começar o turno renova o limite, e terminar gasta um turno da condição", () => {
    const { clicar, ficha, ler } = montarParte(Turno, { estado: {
      gastoTurno: 3, condicoes: [{ id: "c", condicao: CondicaoEnum.LENTO, turnos: 2 }],
    } });
    expect(ler(".resumo")).toContain("Fora do turno do agente");
    expect(ler(".resumo")).toMatch(/Deslocamento de \d+ m\.$/);
    clicar("Começar meu turno");
    expect(ler(".resumo")).toContain("No turno do agente");
    expect(ficha().estado.gastoTurno).toBe(0);
    clicar("Terminar meu turno");
    expect(ficha().estado.emTurno).toBe(false);
    expect(ficha().estado.condicoes[0].turnos).toBe(1);
  });

  it("o que entra no gasto do turno sai da Energia", () => {
    const { ficha, store, tela } = montarParte(Turno);
    const limite = store.agente().limiteGasto.total;
    tela.componentInstance["gastar"](limite + 2);
    tela.detectChanges();
    expect(ficha().estado).toMatchObject({ gastoTurno: limite + 2, energiaAtual: 8 - limite });
  });

  it("no turno, cobra o dano de cada condição uma vez só", () => {
    const { achar, clicar, tela } = montarParte(Turno, { estado: {
      emTurno: true,
      condicoes: [{ id: "c", condicao: CondicaoEnum.SANGRAMENTO, acumulos: 2, faces: 6 }],
    } });
    clicar("Rolar o dano de Sangramento");
    const jogo = TestBed.inject(JogoAgente);
    expect(jogo.pedido()).toEqual({ janela: "CONDICAO", id: "c" });
    jogo.contar("c");
    tela.detectChanges();
    expect(achar("Rolar o dano de Sangramento")).toBeUndefined();
  });

  it("a Cicatriz devolve Energia uma vez por cena", () => {
    const { achar, clicar, ficha } = montarParte(Turno, { escolhas: { nivel: 1, origem: {
      nome: "", area: [], cicatriz: { tipo: Object.values(CicatrizEnum)[0], texto: "O elevador." },
    } } });
    marcarDados([4, 4]);
    clicar("A Cicatriz pesou: +1D4 E");
    expect(ficha().estado.energiaAtual).toBe(14);
    expect(achar("A Cicatriz pesou: +1D4 E")).toBeUndefined();
  });

  it("mostra o que está em vigor com o prazo, e o que a Anestesia segurou entra ao tirar", () => {
    const { clicar, ficha, raiz } = montarParte(Turno, { estado: {
      itensAtivos: [{ id: "i", item: ItemEnum.ANESTESIA, turnos: 1, dano: 7 }],
      efeitos: [{
        id: "e", efeito: HabilidadeEnum.RECUAR, turnos: 2,
        autor: { atributos: criarFichaVazia("").escolhas.atributos, nivel: 1 },
      }],
    } });
    const texto = raiz.textContent!.replace(/\s+/g, " ");
    expect(texto).toContain("mais 2 turnos");
    expect(texto).toContain("mais 1 turno");
    clicar("Tirar Anestesia");
    expect(ficha().estado.itensAtivos).toEqual([]);
    expect(ficha().estado.vidaAtual).toBe(23);
  });

  it("no combate da campanha, a ordem da mesa conduz: só quem está na vez passa", () => {
    const lugar = { semIniciativa: false, emAndamento: true, ehAVez: true };
    const { clicar, combate, mudar } = montarParte(Turno, { lugar, estado: { emTurno: true } });
    clicar("Passar a vez");
    expect(combate.passarVez).toHaveBeenCalledOnce();
    expect(mudar).not.toHaveBeenCalled();
    TestBed.resetTestingModule();
    const { achar } = montarParte(Turno, { lugar: { ...lugar, ehAVez: false } });
    expect(achar("Passar a vez")).toBeUndefined();
    expect(achar("Começar meu turno")).toBeUndefined();
    TestBed.resetTestingModule();
    const montando = montarParte(Turno, { lugar: { ...lugar, emAndamento: false } });
    expect(montando.achar("Começar meu turno")).toBeDefined();
  });

  it("quem só lê vê o turno, sem botões", () => {
    const { achar, ler } = montarParte(Turno, { podeEditar: false });
    expect(ler(".resumo")).toContain("limite de gasto");
    expect(achar("Começar meu turno")).toBeUndefined();
    expect(achar("Recebi um golpe")).toBeUndefined();
  });
});
