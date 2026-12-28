const MINUTO = 60;
const HORA = 60 * MINUTO;
const DIA = 24 * HORA;

const FAIXAS = [
  { segundos: 365 * DIA, um: "ano", varios: "anos" },
  { segundos: 30 * DIA, um: "mês", varios: "meses" },
  { segundos: 7 * DIA, um: "semana", varios: "semanas" },
  { segundos: DIA, um: "dia", varios: "dias" },
  { segundos: HORA, um: "h", varios: "h" },
  { segundos: MINUTO, um: "min", varios: "min" },
] as const;

/** "agora", "há 3 min", "há 2 dias". Mês e ano são aproximados (30 e 365 dias). */
export function dizerHaQuantoTempo(instante: number, agora: number): string {
  const passados = Math.floor((agora - instante) / 1000);
  const faixa = FAIXAS.find(({ segundos }) => passados >= segundos);
  if (!faixa) return "agora";
  const quantos = Math.floor(passados / faixa.segundos);
  return `há ${quantos} ${quantos === 1 ? faixa.um : faixa.varios}`;
}
