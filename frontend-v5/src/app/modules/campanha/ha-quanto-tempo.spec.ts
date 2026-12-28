import { dizerHaQuantoTempo } from "./ha-quanto-tempo";

describe("dizerHaQuantoTempo", () => {
  const MINUTO = 60_000;
  const DIA = 24 * 60 * MINUTO;
  it.each([
    [0, "agora"], [-5000, "agora"], [59_000, "agora"], [MINUTO, "há 1 min"],
    [59 * MINUTO, "há 59 min"], [60 * MINUTO, "há 1 h"], [DIA, "há 1 dia"], [6 * DIA, "há 6 dias"],
    [7 * DIA, "há 1 semana"], [29 * DIA, "há 4 semanas"], [30 * DIA, "há 1 mês"],
    [70 * DIA, "há 2 meses"], [400 * DIA, "há 1 ano"],
  ])("%i milissegundos atrás: %s", (passados, texto) => {
    expect(dizerHaQuantoTempo(1_000_000_000_000 - passados, 1_000_000_000_000)).toBe(texto);
  });
});
