import { diaDaSemanaCalendario, lerCalendarioData } from '@contratados-rpg/shared/validators';

/** Nomes e formatos de data do calendário do mundo. Nunca constrói `Date`: tudo sai do texto `AAAA-MM-DD`. */
export const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const;

export const DIAS_DA_SEMANA = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
] as const;

export const CABECALHOS_DIA_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'] as const;

/** "março de 2026". */
export function rotuloMes(ano: number, mes: number): string {
  return `${MESES[mes - 1]} de ${ano}`;
}

/** "5 de março de 2026"; devolve o próprio texto se não for uma data válida. */
export function rotuloData(data: string): string {
  const partes = lerCalendarioData(data);
  return partes ? `${partes.dia} de ${MESES[partes.mes - 1]} de ${partes.ano}` : data;
}

/** "5 mar" — o formato curto das listas. */
export function rotuloDataCurta(data: string): string {
  const partes = lerCalendarioData(data);
  return partes ? `${partes.dia} ${MESES[partes.mes - 1].slice(0, 3)}` : data;
}

/** "domingo". */
export function rotuloDiaDaSemana(data: string): string {
  return lerCalendarioData(data) ? DIAS_DA_SEMANA[diaDaSemanaCalendario(data)] : '';
}

/** "domingo, 8 de março de 2026". */
export function rotuloDataCompleta(data: string): string {
  const diaSemana = rotuloDiaDaSemana(data);
  return diaSemana ? `${diaSemana}, ${rotuloData(data)}` : data;
}

/** "02 mar – 05 mar" ou "02 mar" quando o acontecimento vale um dia só. */
export function rotuloPeriodo(inicio: string, fim: string | null): string {
  return fim && fim !== inicio
    ? `${rotuloDataCurta(inicio)} – ${rotuloDataCurta(fim)}`
    : rotuloDataCurta(inicio);
}
