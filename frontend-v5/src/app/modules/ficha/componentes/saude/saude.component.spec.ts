import {
  CondicaoEnum, GrauLesaoEnum, PenalidadeEnergiaEnum,
} from "@contratados-rpg/shared/motores/v5/enums";

import { montarParte } from "../../testing/ficha-de-teste";
import { Saude } from "./saude.component";

describe("Saude", () => {
  it("manda a Vida digitada como diferença", () => {
    const { clicar, mudar, raiz, tela } = montarParte(Saude);
    clicar("Editar Vida, agora 30");
    const campo = raiz.querySelector<HTMLInputElement>("input[type=number]")!;
    campo.value = "8";
    campo.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    tela.detectChanges();
    expect(mudar).toHaveBeenCalledExactlyOnceWith(
      { tipo: "SOMAR", parte: "estado.vidaAtual", diferenca: -22 },
    );
  });

  it("tira da Energia o que entra no turno, avisa o excesso e renova", () => {
    const { clicar, ficha, ler, store, tela } = montarParte(Saude);
    const limite = store.agente().limiteGasto.total;
    tela.componentInstance["gastar"](limite + 2);
    tela.detectChanges();
    expect(ficha().estado).toMatchObject({ gastoTurno: limite + 2, energiaAtual: 8 - limite });
    expect(ler("app-saude app-aviso-ficha, .saude > app-aviso-ficha"))
      .toContain("Este turno passou 2 E do limite de gasto.");
    clicar("Começar meu turno");
    expect(ficha().estado).toMatchObject({ gastoTurno: 0, energiaAtual: 8 - limite });
  });

  it("com a Vida em 0, entra em Morrendo com a DT da lesão, passa e estabiliza", () => {
    const { clicar, escolher, ficha, ler } = montarParte(Saude, { estado: { vidaAtual: 0 } });
    const condicoes = () => ficha().estado.condicoes.map(({ condicao }) => condicao);
    expect(ler("app-morrendo")).toContain("A Vida chegou a 0.");
    clicar("Morrendo, DT 5");
    expect(condicoes()).toEqual([CondicaoEnum.MORRENDO]);
    expect(ficha().estado.dtMorrendo).toBe(5);
    expect(ler(".saude__selos, [cartaoFim]")).toContain("Inconsciente");
    clicar("Passou com crítico");
    const { acordado, dtMorrendo } = ficha().estado;
    expect(acordado).toBe(true);
    expect(dtMorrendo).toBeGreaterThan(5);
    clicar("Estabilizado");
    expect(condicoes()).toEqual([]);
    expect(ficha().estado).toMatchObject({ acordado: false, dtMorrendo });
    escolher("Lesão deste golpe", GrauLesaoEnum.MORTAL);
    expect(ler("app-morrendo")).toContain("Morrendo, DT");
  });

  it("pede uma penalidade por faixa de Energia negativa e tira a que sobra", () => {
    const { clicar, escolher, ficha, ler, store, tela } = montarParte(Saude);
    const faixa = store.agente().faixaEnergiaNegativa;
    tela.componentInstance["somarEnergia"](-10 - faixa);
    tela.detectChanges();
    expect(ler("app-energia-negativa")).toContain("Falta 1: role 1D12.");
    escolher("Ou o que saiu no 1D12", PenalidadeEnergiaEnum.CAIMBRA);
    expect(ficha().estado.penalidadesEnergia).toHaveLength(1);
    expect(ler("app-energia-negativa")).not.toContain("role 1D12");
    tela.componentInstance["somarEnergia"](faixa);
    tela.detectChanges();
    clicar("Tirar Cãimbra");
    expect(ficha().estado.penalidadesEnergia).toEqual([]);
    expect(ler("app-energia-negativa")).toBe("");
  });

  it("não deixa quem visualiza mudar nada", () => {
    const { raiz } = montarParte(Saude, { podeEditar: false, estado: { vidaAtual: 0 } });
    const botoes = [...raiz.querySelectorAll("button")]
      .filter((botao) => !botao.closest("app-numero-ficha"));
    expect(botoes).toHaveLength(0);
  });
});
