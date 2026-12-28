import { CenaTipoEnum, EncontroStatusEnum } from "@contratados-rpg/shared/enums";

import { montarTela } from "../../../ficha/testing/ficha-de-teste";
import {
  agenteEmCombate, combateDeTeste, inimigoEmCombate, sangramento,
} from "../../testing/combate-de-teste";
import { CombateJogador } from "./combate-jogador.component";

describe("CombateJogador", () => {
  const zeca = agenteEmCombate(1, "Zeca", 15);
  const guarda = inimigoEmCombate(2, "Guarda", 9);
  const vera = agenteEmCombate(3, "Vera", 4);

  function montar(combate: object, entradas: object = {}) {
    const tela = montarTela(CombateJogador, {
      combate, tipo: CenaTipoEnum.COMBATE, minhasFichas: new Set([10]), ...entradas,
    });
    const pedidos: unknown[] = [];
    let passadas = 0;
    tela.tela.componentInstance.pediu.subscribe((pedido) => pedidos.push(pedido));
    tela.tela.componentInstance.passou.subscribe(() => passadas++);
    const agora = () => [...tela.raiz.querySelectorAll(".combate__agora > span, "
      + ".combate__agora > strong")].map(({ textContent }) => textContent!.trim());
    return { ...tela, agora, passadas: () => passadas, pedidos };
  }

  it("na vez do agente, passa a vez e leva ao dano da condição", () => {
    const { agora, clicar, ler, passadas, pedidos } = montar(combateDeTeste([
      { ...zeca, condicoes: [sangramento({ danoPendente: true })] }, guarda,
    ]));
    expect(agora()).toEqual(["Sua vez", "Zeca"]);
    expect(ler("app-aviso-ficha")).toContain("Sangramento causa 2D6 no começo deste turno.");
    clicar("Rolar o dano de Sangramento na cena");
    expect(pedidos).toEqual([{ fichaId: 10, janela: "CONDICAO", condicao: "SANGRAMENTO" }]);
    clicar("Passar a vez");
    expect(passadas()).toBe(1);
  });

  it("fora da vez, quem leva um golpe abre a janela de dano da ficha dele", () => {
    const combate = combateDeTeste([zeca, guarda, vera], { turnoIndice: 1 });
    const { clicar, pedidos, raiz } = montar(combate);
    clicar("Receber dano");
    expect(pedidos).toEqual([{ fichaId: 10, janela: "GOLPE" }]);
    expect(raiz.textContent).not.toContain("Dano em");
    const dupla = montar(combate, { minhasFichas: new Set([10, 30]) });
    dupla.clicar("Dano em Vera");
    expect(dupla.pedidos).toEqual([{ fichaId: 30, janela: "GOLPE" }]);
    const montando = montar({ ...combate, status: EncontroStatusEnum.MONTAGEM });
    expect(montando.achar("Receber dano")).toBeUndefined();
  });

  it("diz quantos turnos faltam, contando a volta da rodada", () => {
    const { agora, raiz, tela } = montar(combateDeTeste([zeca, guarda, vera], { turnoIndice: 1 }));
    expect(agora()).toEqual(["Age agora", "Guarda", "A sua vez é daqui a 2 turnos."]);
    expect(raiz.querySelectorAll(".combate__agora button")).toHaveLength(1);
    tela.componentRef.setInput(
      "combate", combateDeTeste([zeca, guarda, vera], { turnoIndice: 2 }),
    );
    tela.detectChanges();
    expect(agora()).toEqual(["Age agora", "Vera", "A sua vez é a próxima."]);
  });

  it("sem Iniciativa, pede a rolagem à ficha", () => {
    const { agora, clicar, pedidos } = montar(combateDeTeste(
      [guarda, { ...zeca, iniciativa: null }], { status: EncontroStatusEnum.MONTAGEM },
    ));
    expect(agora().slice(0, 2)).toEqual(["Sua Iniciativa", "Zeca"]);
    clicar("Rolar Iniciativa");
    expect(pedidos).toEqual([{ fichaId: 10, janela: "INICIATIVA" }]);
  });

  it("depois de rolar, espera o Mestre começar", () => {
    const { ler } = montar(combateDeTeste([zeca], { status: EncontroStatusEnum.MONTAGEM }));
    expect(ler(".combate__agora")).toContain("Iniciativa 15. O Mestre começa quando todos rolarem.");
  });

  it("quem assiste vê a ordem; na prévia do Mestre, a vez aparece sem botões", () => {
    const { agora, raiz } = montar(combateDeTeste([zeca, guarda]), { minhasFichas: new Set() });
    expect(agora()).toEqual(["Age agora", "Zeca", "Você está assistindo a esta cena."]);
    expect(raiz.querySelectorAll(".trilha__item")).toHaveLength(2);
    const previa = montar(combateDeTeste([
      { ...zeca, condicoes: [sangramento({ danoPendente: true })] },
    ]), { soLeitura: true });
    expect(previa.agora()).toEqual(["Sua vez", "Zeca"]);
    expect(previa.raiz.querySelector("button")).toBeNull();
  });
});
