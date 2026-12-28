import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import {
  AmplificadorEnum, CondicaoEnum, DescansoEnum, GrauLesaoEnum, HabilidadeEnum,
  MomentoHabilidadeEnum, PenalidadeEnergiaEnum,
} from "@contratados-rpg/shared/motores/v5/enums";

import { JogoAgente, PERSONALIDADE } from "./jogo-agente";
import { montarParte, type FichaDeTeste } from "./testing/ficha-de-teste";

const H = HabilidadeEnum;

@Component({ selector: "app-vazia", template: "" })
class Vazia {}

function montar(dados: FichaDeTeste = {}) {
  const { ficha, mudar } = montarParte(Vazia, dados);
  const jogo = TestBed.inject(JogoAgente);
  return {
    jogo, mudar, estado: () => ficha().estado,
    achar: (codigo: string) => jogo.usaveis().find((usavel) => usavel.codigo === codigo)!,
  };
}

describe("JogoAgente", () => {
  it("lista o que se gasta na hora, com o Fora de Ritmo no custo, sem as Passivas", () => {
    const { achar } = montar({
      escolhas: {
        habilidades: [
          { id: "1", habilidade: H.FORCA_BRUTA }, { id: "2", habilidade: H.MURALHA },
          { id: "m", personalizado: {
            nome: "Grito", texto: "", custo: 3, momento: null, bonus: [],
          } },
          { id: "p", personalizado: {
            nome: "Calma", texto: "", custo: 0, momento: MomentoHabilidadeEnum.PASSIVA, bonus: [],
          } },
        ],
        personalidade: {
          palavra: "Teimosia", significado: "", estagios: [{ texto: "Insiste.", custo: 2 }],
        },
      },
      estado: { penalidadesEnergia: [
        { id: "x", penalidade: PenalidadeEnergiaEnum.FORA_DE_RITMO },
      ] },
    });
    expect(achar(H.FORCA_BRUTA)).toMatchObject({ nome: "Força Bruta", custo: 3 });
    expect(achar("m")).toMatchObject({ nome: "Grito", custo: 4 });
    expect(achar(PERSONALIDADE)).toMatchObject({ nome: "Teimosia", custo: 3, foraDoLimite: true });
    expect(achar(H.MURALHA)).toBeUndefined();
    expect(achar("p")).toBeUndefined();
  });

  it("cobra a Energia e o limite, e avisa a repetida e o que passa", () => {
    const { achar, estado, jogo } = montar({
      escolhas: { habilidades: [{ id: "1", habilidade: H.FORCA_BRUTA }] },
    });
    const uso = [{ usavel: achar(H.FORCA_BRUTA) }];
    expect(jogo.listarAvisos(uso)).toEqual([]);
    const limite = jogo.restaNoTurno();
    jogo.cobrar(uso);
    expect(estado()).toMatchObject({ energiaAtual: 8, gastoTurno: 2 });
    expect(jogo.restaNoTurno()).toBe(limite - 2);
    expect(jogo.listarAvisos(uso)[0]).toBe("Já usada neste turno: Força Bruta.");
  });

  it("Esforço Extra tira 3 de Vida por ponto, junto da cobrança", () => {
    const { achar, estado, jogo } = montar({
      escolhas: { habilidades: [{ id: "1", habilidade: H.ESFORCO_EXTRA }] },
    });
    jogo.cobrar([{ usavel: achar(H.ESFORCO_EXTRA), pontos: 2 }]);
    expect(estado().vidaAtual).toBe(24);
  });

  it("sem nada a cobrar, não grava", () => {
    const { jogo, mudar } = montar();
    jogo.cobrar([]);
    expect(mudar).not.toHaveBeenCalled();
  });

  it("o golpe e a cura mostram o que fariam antes de gravar", () => {
    const { estado, jogo, mudar } = montar();
    expect(jogo.preverGolpe(12)!.mudancas.length).toBeGreaterThan(0);
    expect(mudar).not.toHaveBeenCalled();
    jogo.curar(4);
    expect(estado().vidaAtual).toBeGreaterThan(30);
  });

  it("o descanso termina a cena e esquece a lesão do golpe", () => {
    const { estado, jogo } = montar({ estado: {
      energiaAtual: 1, gastoTurno: 2, emTurno: true,
      condicoes: [{ id: "c", condicao: CondicaoEnum.CAIDO, ateFimDaCena: true }],
    } });
    jogo.lesaoDoGolpe.set(GrauLesaoEnum.LEVE);
    jogo.descansar({ tipo: DescansoEnum.CURTO });
    expect(jogo.lesaoDoGolpe()).toBeNull();
    expect(estado().condicoes).toEqual([]);
    expect(estado().emTurno).toBe(false);
  });

  it("guarda só as últimas 20 rolagens, a mais nova primeiro", () => {
    const { jogo } = montar();
    for (let vez = 1; vez <= 22; vez++) {
      jogo.registrar({ titulo: `Rolagem ${vez}`, detalhe: "", total: "1" });
    }
    expect(jogo.rolagens()).toHaveLength(20);
    expect(jogo.rolagens()[0].titulo).toBe("Rolagem 22");
  });

  it("quem só lê não abre janela, e o Amplificador desligado não conta", () => {
    const [amplificador] = Object.values(AmplificadorEnum);
    const { jogo } = montar({ podeEditar: false, escolhas: {
      amplificadores: [{ id: "a", amplificador, desligado: true }],
    } });
    jogo.abrir({ janela: "GOLPE" });
    expect(jogo.pedido()).toBeNull();
    expect(jogo.obterAmplificador(amplificador)).toBeNull();
  });
});
