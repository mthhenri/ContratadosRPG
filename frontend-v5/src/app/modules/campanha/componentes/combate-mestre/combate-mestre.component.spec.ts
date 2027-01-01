import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { CenaTipoEnum, EncontroStatusEnum } from "@contratados-rpg/shared/enums";
import { EMPTY, of, type Observable } from "rxjs";

import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { NotificacaoService } from "../../../../shared/ui/notificacao/notificacao.service";
import { RolagemService } from "../../../ficha/rolagem.service";
import { marcarDados } from "../../../ficha/testing/dados-marcados";
import { montarTela } from "../../../ficha/testing/ficha-de-teste";
import { CombateDaCampanha } from "../../combate-da-campanha";
import { CombateService } from "../../combate.service";
import { acharDaVez, type Combatente } from "../../ler-combate";
import {
  agenteEmCombate, combateDeTeste, inimigoEmCombate, sangramento,
} from "../../testing/combate-de-teste";
import { CombateMestre } from "./combate-mestre.component";

describe("CombateMestre", () => {
  const zeca = agenteEmCombate(1, "Zeca", 15);
  const guarda = inimigoEmCombate(2, "Guarda", 9);
  const MONTANDO = { status: EncontroStatusEnum.MONTAGEM };

  function montar(combatentes: readonly Combatente[], mudanca: object = {}, entradas: object = {}) {
    vi.stubGlobal("matchMedia", () => ({
      matches: false, addEventListener: () => undefined, removeEventListener: () => undefined,
    }));
    const combate = combateDeTeste(combatentes, mudanca);
    const pedido = () => vi.fn<(...dados: unknown[]) => Observable<typeof combate>>(() =>
      of(combate));
    const servico = {
      ajustarVida: pedido(), iniciar: pedido(), ordenarEmpate: pedido(),
      pedirIniciativa: pedido(), preencherIniciativas: pedido(), remover: pedido(),
      voltar: pedido(), alterarDados: pedido(), adicionar: pedido(), porCondicao: pedido(),
      tirarCondicao: pedido(), dizerIniciativa: pedido(),
    };
    const estado = {
      combate: signal(combate), emOperacao: signal(false), passarVez: vi.fn(),
      daVez: () => acharDaVez(combate),
      mudar: (fazer: (atual: typeof combate) => Observable<unknown>, depois?: () => void) =>
        void fazer(combate).subscribe({ complete: () => depois?.() }),
    };
    const registrarAvulso = vi.fn(() => EMPTY);
    const confirmar = vi.fn(async () => true);
    const notificar = vi.fn();
    TestBed.configureTestingModule({ providers: [
      { provide: CombateService, useValue: servico },
      { provide: CombateDaCampanha, useValue: estado },
      { provide: RolagemService, useValue: { registrarAvulso } },
      { provide: ConfirmacaoService, useValue: { confirmar } },
      { provide: NotificacaoService, useValue: { notificar } },
    ] });
    const tela = montarTela(CombateMestre, { combate, tipo: CenaTipoEnum.COMBATE, agentes: [
      { membro: { nome: "Eu" }, resumo: { id: 10, nome: "Zeca", imagemUrl: null, cor: null } },
      { membro: { nome: "Colega" }, resumo: { id: 30, nome: "Vera", imagemUrl: null, cor: null } },
    ], ...entradas });
    const menu = (nome: string, acao: string) => {
      tela.clicar(`Ações de ${nome} na cena`);
      [...tela.raiz.querySelectorAll<HTMLElement>('[role="menuitem"]')]
        .find(({ textContent }) => textContent!.trim() === acao)!.click();
      tela.tela.detectChanges();
    };
    return { ...tela, confirmar, estado, menu, notificar, registrarAvulso, servico };
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("com o painel apertado, a ordem dos turnos vira faixa", () => {
    let medir: (largura: number) => void = () => undefined;
    vi.stubGlobal("ResizeObserver", class {
      constructor(aviso: (medidas: { contentRect: { width: number } }[]) => void) {
        medir = (width) => aviso([{ contentRect: { width } }]);
      }
      observe(): void {}
      disconnect(): void {}
    });
    const { raiz, tela } = montar([zeca, guarda]);
    const emFaixa = () => raiz.querySelector("app-trilha-turnos")!.classList
      .contains("trilha--faixa");

    medir(612);
    tela.detectChanges();
    expect(emFaixa()).toBe(false);
    medir(452);
    tela.detectChanges();
    expect(emFaixa()).toBe(true);
  });

  it("na montagem, só começa com a Iniciativa de todos", () => {
    const falta = montar([zeca, { ...guarda, iniciativa: null }], MONTANDO);
    expect(falta.achar("Iniciar combate")!.disabled).toBe(true);
    falta.clicar("Pedir Iniciativa");
    expect(falta.servico.pedirIniciativa).toHaveBeenCalledWith(5);
    expect(falta.notificar).toHaveBeenCalledOnce();
    falta.clicar("Rolar as que faltam");
    expect(falta.servico.preencherIniciativas)
      .toHaveBeenCalledWith(5, { 2: expect.any(Number) as number });
  });

  it("com todos na ordem, começa, passa e volta", () => {
    const montando = montar([zeca, guarda], MONTANDO);
    expect(montando.achar("Pedir Iniciativa")!.disabled).toBe(true);
    montando.clicar("Iniciar combate");
    expect(montando.servico.iniciar).toHaveBeenCalledWith(5);
    TestBed.resetTestingModule();

    const { achar, clicar, estado, ler } = montar([zeca, guarda]);
    expect(ler(".conducao__nome")).toBe("Zeca");
    expect(achar("Voltar ao turno anterior")!.disabled).toBe(true);
    clicar("Passar ao próximo turno");
    expect(estado.passarVez).toHaveBeenCalledOnce();
  });

  it("chama a ordem pelo tipo da cena, e a planejada só se monta", () => {
    const furtiva = montar([zeca, guarda], MONTANDO, { tipo: CenaTipoEnum.FURTIVA });
    expect(furtiva.raiz.textContent).toContain("Infiltração");
    expect(furtiva.achar("Iniciar infiltração")).toBeDefined();
    TestBed.resetTestingModule();
    const planejada = montar([zeca], MONTANDO, { planejada: true });
    expect(planejada.raiz.textContent).toContain("A Iniciativa começa quando a cena abrir.");
    for (const rotulo of ["Iniciar combate", "Pedir Iniciativa", "Rolar as que faltam"]) {
      expect(planejada.achar(rotulo)).toBeUndefined();
    }
    expect(planejada.achar("Agentes")).toBeDefined();
  });

  it("o dano de uma condição no inimigo sai rolado; no agente, abre a ficha dele", () => {
    const ferido = { ...guarda, condicoes: [sangramento()] };
    const { clicar, notificar, registrarAvulso, servico } = montar([zeca, ferido], {
      turnoIndice: 1,
    });
    marcarDados([4, 6], [5, 6]);
    clicar("Rolar o dano de Sangramento");
    expect(servico.ajustarVida).toHaveBeenCalledWith(2, {
      delta: -9, origemTexto: "Sangramento", condicaoDoDano: "SANGRAMENTO",
    });
    expect(registrarAvulso).toHaveBeenCalledWith(5, 2, expect.objectContaining({
      rotulo: "Sangramento", visibilidade: "PRIVADA",
    }));
    expect(notificar).toHaveBeenCalledWith(expect.objectContaining({
      resumo: "Guarda perdeu 9 de Vida", detalhe: "Sangramento: 4 + 5.",
    }));
    TestBed.resetTestingModule();

    const agente = montar([{ ...zeca, condicoes: [sangramento({ danoPendente: true })] }]);
    const pedidos: unknown[] = [];
    agente.tela.componentInstance.pediu.subscribe((pedido) => pedidos.push(pedido));
    agente.clicar("Rolar o dano de Sangramento");
    expect(pedidos).toEqual([{ fichaId: 10, janela: "CONDICAO", condicao: "SANGRAMENTO" }]);
    expect(agente.servico.ajustarVida).not.toHaveBeenCalled();
  });

  const RESISTENTE = {
    ...guarda, dadosAvulso: {
      ...guarda.dadosAvulso!, resistencias: { dano: 3, tipos: { FISICO: 2, QUIMICO: -4 } },
    },
  };

  it("o golpe no inimigo tira as resistências dele, mostra a conta e desconta a Vida", () => {
    const { achar, clicar, ler, raiz, servico, tela } = montar([zeca, RESISTENTE]);
    expect(ler(".combatente__resistencias")).toBe("Resiste: dano 3, Físico 2. Fraqueza: Químico 4.");
    clicar("Receber dano: Guarda");
    const digitar = (rotulo: string, valor: number, indice = 0) => {
      const campo = raiz.querySelectorAll<HTMLInputElement>(`input[aria-label="${rotulo}"]`)[indice];
      campo.value = String(valor);
      for (const nome of ["input", "change", "blur"]) campo.dispatchEvent(new Event(nome));
      tela.detectChanges();
    };
    expect(achar("Tirar 0 de Vida")!.disabled).toBe(true);
    digitar("Dano que foi dito", 10);
    expect(ler(".conta-dano__linha--total")).toContain("5");
    expect(raiz.textContent).toContain("Passam 5 de 10. A Vida fica em 15.");
    digitar("Resistência a Físico", 20);
    expect(achar("Não passou nada")).toBeDefined();
    digitar("Resistência a Físico", 2);
    clicar("Tirar 5 de Vida");
    expect(servico.ajustarVida)
      .toHaveBeenCalledExactlyOnceWith(2, { delta: -5, origemTexto: null });
    expect(raiz.querySelector("app-janela-dano-inimigo")).toBeNull();
  });

  it("o golpe no agente é resolvido na ficha dele", () => {
    const { clicar, raiz, tela } = montar([zeca, guarda]);
    const pedidos: unknown[] = [];
    tela.componentInstance.pediu.subscribe((pedido) => pedidos.push(pedido));
    clicar("Receber dano: Zeca");
    expect(pedidos).toEqual([{ fichaId: 10, janela: "GOLPE" }]);
    expect(raiz.querySelector("app-janela-dano-inimigo")).toBeNull();
  });

  it("a resistência do inimigo desconta uma vez do dano da condição, e pode segurar tudo", () => {
    const { clicar, notificar, servico } = montar(
      [zeca, { ...RESISTENTE, condicoes: [sangramento()] }], { turnoIndice: 1 },
    );
    marcarDados([1, 6], [3, 6]);
    clicar("Rolar o dano de Sangramento");
    expect(servico.ajustarVida.mock.lastCall![1]).toMatchObject({ origemTexto: "Sangramento" });
    expect(notificar).toHaveBeenCalledWith(expect.objectContaining({
      resumo: "Guarda segurou o dano",
      detalhe: "Sangramento: 1 + 3. Com as resistências, passam 0.",
    }));
  });

  it("guarda no inimigo as resistências que o Mestre põe", () => {
    const { clicar, menu, raiz, servico } = montar([zeca, guarda]);
    menu("Guarda", "Mudar inimigo");
    expect(raiz.querySelector("app-janela-avulso")!.textContent).toContain("Nenhuma.");
    clicar("Resistências");
    clicar("Aumentar Resistência a dano");
    clicar("Diminuir Resistência Mental");
    clicar("Salvar");
    expect(servico.alterarDados).toHaveBeenCalledWith(2, {
      ...guarda.dadosAvulso, resistencias: { dano: 1, tipos: { MENTAL: -1 } },
    });
  });

  it("quem empatou em tudo muda de lugar pelas setas", () => {
    const { achar, clicar, servico } = montar(
      [zeca, agenteEmCombate(3, "Vera", 15), guarda], MONTANDO,
    );
    expect(achar("Zeca age antes")!.disabled).toBe(true);
    clicar("Vera age antes");
    expect(servico.ordenarEmpate).toHaveBeenCalledWith(5, [3, 1]);
  });

  it("no combate, o desempate espera o Mestre pedir", () => {
    const { achar, clicar } = montar([zeca, agenteEmCombate(3, "Vera", 15)]);
    expect(achar("Vera age antes")).toBeUndefined();
    clicar("Mudar a ordem dos empates");
    expect(achar("Vera age antes")).toBeDefined();
  });

  it("cada um tem as ações dele: o agente abre a ficha, o inimigo muda ali", async () => {
    const { clicar, menu, raiz, servico, tela } = montar([zeca, guarda]);
    const abertas: number[] = [];
    tela.componentInstance.abriuFicha.subscribe((id) => abertas.push(id));
    menu("Zeca", "Abrir a ficha");
    expect(abertas).toEqual([10]);
    menu("Guarda", "Mudar inimigo");
    expect(raiz.querySelector("app-janela-avulso")!.textContent).toContain("Guarda");
    clicar("Salvar");
    expect(servico.alterarDados).toHaveBeenCalledWith(2, guarda.dadosAvulso);
    menu("Guarda", "Tirar da cena");
    await tela.whenStable();
    expect(servico.remover).toHaveBeenCalledWith(2);
  });

  it("os agentes da campanha entram um a um ou todos de uma vez", () => {
    const { clicar, servico } = montar([zeca], MONTANDO);
    clicar("Agentes");
    clicar("Tirar Zeca da cena");
    expect(servico.remover).toHaveBeenCalledWith(1);
    clicar("Pôr todos");
    expect(servico.adicionar).toHaveBeenCalledExactlyOnceWith(5, {
      fichaId: 30, nomeAvulso: null, vidaMaximaAvulso: null, cadencia: null,
    });
  });

  it("põe no inimigo uma condição do livro, com os dados dela", () => {
    const { clicar, escolher, menu, servico } = montar([zeca, guarda]);
    menu("Guarda", "Condições");
    escolher("Pôr uma condição", "SANGRAMENTO");
    clicar("Pôr condição");
    expect(servico.porCondicao).toHaveBeenCalledWith(2, {
      nome: "Sangramento", condicao: "SANGRAMENTO", perdeTurno: false, rodadasRestantes: 3,
      acumulos: 1, faces: 6,
    });
  });
});
