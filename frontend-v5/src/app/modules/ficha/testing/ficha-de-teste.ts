import { signal, type Type } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { calcularAgente } from "@contratados-rpg/shared/motores/v5/ficha";
import {
  aplicarMudancas,
  criarFichaVazia,
  montarAgente,
  type AgenteFichaDto,
  type FichaCopiaOrigemDto,
  type MudancaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { vi } from "vitest";

import { ContasAbertasService } from "../componentes/conta-aberta/contas-abertas.service";
import { CombinacoesAgente } from "../combinacoes-agente";
import { AmplificadoresAgente } from "../amplificadores-agente";
import { COMBATE_DA_FICHA, type LugarNoCombate } from "../combate-da-ficha";
import { FichaAgenteStore } from "../ficha-agente.store";
import { FragmentosAgente } from "../fragmentos-agente";
import { HabilidadesAgente } from "../habilidades-agente";
import { InventarioAgente } from "../inventario-agente";
import { JogoAgente } from "../jogo-agente";
import { MarcasHabilidade } from "../marcas-habilidade";

export interface FichaDeTeste {
  readonly escolhas?: Partial<AgenteFichaDto["escolhas"]>;
  readonly estado?: Partial<AgenteFichaDto["estado"]>;
  readonly podeEditar?: boolean;
  readonly copiaDe?: FichaCopiaOrigemDto;
  /** Onde a ficha está no combate da campanha. */
  readonly lugar?: LugarNoCombate;
}

/** Desenha uma parte já configurada, com jeitos curtos de ler e mexer nela. */
export function montarTela<T>(parte: Type<T>, entradas: Readonly<Record<string, unknown>> = {}) {
  const tela = TestBed.createComponent(parte);
  Object.entries(entradas).forEach(([nome, valor]) => tela.componentRef.setInput(nome, valor));
  const raiz = tela.nativeElement as HTMLElement;
  tela.detectChanges();
  const limpar = (texto?: string | null) => texto?.replace(/\s+/g, " ").trim() ?? "";
  const achar = (nome: string) => [...raiz.querySelectorAll<HTMLButtonElement>("button")]
    .find((botao) => (botao.getAttribute("aria-label") ?? limpar(botao.textContent)) === nome);
  return {
    tela, raiz, achar,
    ler: (seletor: string) => limpar(raiz.querySelector(seletor)?.textContent),
    clicar: (nome: string) => {
      const botao = achar(nome);
      if (!botao) throw new Error(`Não há botão "${nome}".`);
      botao.click();
      tela.detectChanges();
    },
    escolher: (rotulo: string, valor: string) => {
      const escolha = tela.debugElement.queryAll(By.css("app-escolha"))
        .find(({ componentInstance }) => componentInstance.rotulo() === rotulo);
      if (!escolha) throw new Error(`Não há escolha "${rotulo}".`);
      escolha.triggerEventHandler("escolheu", valor);
      tela.detectChanges();
    },
    digitar: (seletor: string, valor: string) => {
      const campo = raiz.querySelector<HTMLInputElement | HTMLTextAreaElement>(seletor)!;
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

/** Monta uma parte sobre uma ficha de verdade: as mudanças valem, e as contas se refazem. */
export function montarParte<T>(
  parte: Type<T>, dados: FichaDeTeste = {}, entradas: Readonly<Record<string, unknown>> = {},
) {
  const vazia = criarFichaVazia("Agente");
  const ficha = signal<AgenteFichaDto>({
    ...vazia,
    escolhas: { ...vazia.escolhas, ...dados.escolhas },
    estado: { ...vazia.estado, vidaAtual: 30, energiaAtual: 10, ...dados.estado },
  });
  const mudar = vi.fn((...mudancas: readonly MudancaDto[]) =>
    ficha.update((atual) => aplicarMudancas(atual, mudancas)));
  const store = {
    ficha,
    mudar,
    aberta: () => ({ id: 7, copiaDe: dados.copiaDe ?? null }),
    entrada: () => montarAgente(ficha()),
    agente: () => calcularAgente(montarAgente(ficha())),
    podeEditar: signal(dados.podeEditar ?? true),
    imagemUrl: signal<string | null>(null),
    trocarImagem: vi.fn(() => Promise.resolve()),
    restaurar: vi.fn(() => Promise.resolve()),
  };
  const { lugar } = dados;
  const combate = { achar: () => lugar ?? null, dizerIniciativa: vi.fn(), passarVez: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      AmplificadoresAgente, ContasAbertasService, FragmentosAgente, HabilidadesAgente,
      CombinacoesAgente, InventarioAgente, JogoAgente, MarcasHabilidade,
      { provide: FichaAgenteStore, useValue: store },
      ...(lugar ? [{ provide: COMBATE_DA_FICHA, useValue: combate }] : []),
    ],
  });
  return { combate, ficha, store, mudar, ...montarTela(parte, entradas) };
}
