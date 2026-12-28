import { EncontroStatusEnum, NivelAmeacaEnum } from "@contratados-rpg/shared/enums";

import {
  acharDaVez, listarAcabadas, listarDanosDoTurno, listarEmpates, listarPosicoes,
  rolarIniciativas,
} from "./ler-combate";
import {
  acabou, agenteEmCombate, combateDeTeste, inimigoEmCombate, sangramento,
} from "./testing/combate-de-teste";

describe("ler o combate", () => {
  const zeca = agenteEmCombate(1, "Zeca", 15);
  const guarda = inimigoEmCombate(2, "Guarda", 9, { nivelAmeaca: Object.values(NivelAmeacaEnum)[0] });
  const semVez = agenteEmCombate(3, "Vera", null);
  const nomes = (lista: readonly { combatente: { nome: string } }[]) =>
    lista.map(({ combatente }) => combatente.nome);

  it("põe todos na ordem do turno, e quem não rolou no fim", () => {
    const combate = combateDeTeste([semVez, guarda, zeca], {
      ordemRodada: [{ combatenteId: 1, ocorrencia: 1 }, { combatenteId: 2, ocorrencia: 1 }],
      turnoIndice: 1,
    });
    const posicoes = listarPosicoes(combate, new Set([10]));
    expect(nomes(posicoes)).toEqual(["Zeca", "Guarda", "Vera"]);
    expect(posicoes.map(({ ehAVez, jaAgiu, ehMeu }) => [ehAVez, jaAgiu, ehMeu]))
      .toEqual([[false, true, true], [true, false, false], [false, false, false]]);
    expect(posicoes[0].legenda).toBe("Jogador 1");
    expect(acharDaVez(combate)?.nome).toBe("Guarda");
  });

  it("antes de começar, não é a vez de ninguém", () => {
    const combate = combateDeTeste([zeca], { status: EncontroStatusEnum.MONTAGEM });
    expect(acharDaVez(combate)).toBeNull();
    expect(listarPosicoes(combate)[0]).toMatchObject({ ehAVez: false, jaAgiu: false });
    expect(listarDanosDoTurno(combate)).toEqual([]);
  });

  it("junta só quem a Destreza não separa", () => {
    const empatado = agenteEmCombate(4, "Lia", 15);
    const maisLento = agenteEmCombate(5, "Rui", 15, { destreza: 1 });
    const grupos = listarEmpates(combateDeTeste([zeca, empatado, maisLento, guarda]));
    expect(grupos.map((grupo) => grupo.map(({ nome }) => nome))).toEqual([["Zeca", "Lia"]]);
  });

  it("no agente, o dano do turno vale enquanto a ficha diz; no inimigo, uma vez por rodada", () => {
    const danos = (combatente: typeof zeca, rodadaAtual = 2) =>
      listarDanosDoTurno(combateDeTeste([combatente], { rodadaAtual }))
        .map(({ formula }) => formula.dados[0]);
    const com = (base: typeof zeca, mudanca: object) =>
      ({ ...base, condicoes: [sangramento(mudanca)] });
    expect(danos(com(zeca, { danoPendente: true }))).toEqual([{ quantidade: 2, faces: 6 }]);
    expect(danos(com(zeca, {}))).toEqual([]);
    expect(danos(com(guarda, { rodadaDoDano: 1 }))).toHaveLength(1);
    expect(danos(com(guarda, { rodadaDoDano: 2 }))).toEqual([]);
    expect(danos(com(guarda, { faces: undefined }))).toEqual([]);
  });

  it("conta só as condições que acabaram depois da última vista", () => {
    const combate = combateDeTeste([zeca], { eventos: [acabou(9, "nova"), acabou(8, "velha")] });
    expect(listarAcabadas(combate, 8).map(({ texto }) => texto)).toEqual(["nova"]);
  });

  it("rola só por quem falta, com os dados da Destreza e a rerolagem dos Sentidos", () => {
    const sorteio = vi.spyOn(Math, "random")
      .mockReturnValueOnce(0).mockReturnValueOnce(0.99).mockReturnValueOnce(0.99);
    const rolado = rolarIniciativas(combateDeTeste([
      zeca, inimigoEmCombate(6, "Vulto", null),
    ]));
    // 1 e 6; os Sentidos 1 rolam o 1 de novo, e sai 6.
    expect(rolado).toEqual({ 6: 12 });
    sorteio.mockRestore();
  });
});
