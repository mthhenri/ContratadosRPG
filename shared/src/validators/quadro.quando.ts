import type { QuadroQuandoDto } from '../dtos/quadro';

/**
 * "Quando" do quadro (`quadro-09`): data opcional `AAAA-MM-DD` e hora `HH:MM`, as duas do **mundo do
 * jogo**. Calendário gregoriano com ano livre, como a spec do calendário da campanha. Funções puras,
 * sobre inteiros: **nunca** se constrói um `Date` a partir delas, porque o fuso deslocaria o dia.
 */

// `AAAA-MM-DD`, ou `--MM-DD` quando não há ano.
const DATA = /^(\d{4}|-)-(\d{2})-(\d{2})$/;
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

function diasDoMes(ano: number, mes: number): number {
  if (mes === 2) return (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0 ? 29 : 28;
  return mes === 4 || mes === 6 || mes === 9 || mes === 11 ? 30 : 31;
}

export interface QuadroPartesDaData {
  readonly ano: number | null;
  readonly mes: number;
  readonly dia: number;
}

/** As partes de uma data válida; `null` para o que não é data. */
export function quadroPartesDaData(data: unknown): QuadroPartesDaData | null {
  const partes = typeof data === 'string' ? DATA.exec(data) : null;
  if (!partes) return null;
  const ano = partes[1] === '-' ? null : Number(partes[1]);
  const mes = Number(partes[2]);
  const dia = Number(partes[3]);
  // Sem ano, 29 de fevereiro vale.
  const valida =
    ano !== 0 && mes >= 1 && mes <= 12 && dia >= 1 && dia <= diasDoMes(ano ?? 2000, mes);
  return valida ? { ano, mes, dia } : null;
}

export function validarQuadroData(data: unknown): data is string {
  return quadroPartesDaData(data) !== null;
}

export function validarQuadroQuando(quando: unknown): quando is QuadroQuandoDto {
  if (typeof quando !== 'object' || quando === null) return false;
  const { data, hora } = quando as { data?: unknown; hora?: unknown };
  if (data === null && hora === null) return false;
  return (
    (data === null || validarQuadroData(data)) &&
    (hora === null || (typeof hora === 'string' && HORA.test(hora)))
  );
}

/** Minuto do dia (0 a 1439) de uma hora já validada. */
export function quadroHoraEmMinutos(hora: string): number {
  const [horas, minutos] = hora.split(':').map(Number);
  return horas * 60 + minutos;
}

/** Número de ordem de uma data válida **com ano** no calendário gregoriano (dias desde o ano 0). */
export function quadroDataEmDias(data: string): number {
  const [ano, mes, dia] = data.split('-').map(Number);
  const anteriores = ano - 1;
  let total =
    anteriores * 365 +
    Math.floor(anteriores / 4) -
    Math.floor(anteriores / 100) +
    Math.floor(anteriores / 400);
  for (let indice = 1; indice < mes; indice += 1) total += diasDoMes(ano, indice);
  return total + dia;
}

/** `06/02/2026`, ou `06/02` sem ano. */
export function formatarQuadroData(data: string): string {
  return data.split('-').filter(Boolean).reverse().join('/');
}

/** "06/02 · 03:17", só a data ou só a hora. */
export function formatarQuadroQuando(quando: QuadroQuandoDto): string {
  return [quando.data === null ? null : formatarQuadroData(quando.data), quando.hora]
    .filter(Boolean)
    .join(' · ');
}

/** Sem data, depois datas sem ano, depois com ano. */
function ordemDaData(data: string | null): string {
  if (data === null) return '0';
  return data.startsWith('-') ? `1${data}` : `2${data}`;
}

/** Ordem da linha; na mesma data, o que não tem hora abre o dia. */
export function compararQuadroQuando(a: QuadroQuandoDto, b: QuadroQuandoDto): number {
  const minuto = (hora: string | null): number => (hora === null ? -1 : quadroHoraEmMinutos(hora));
  return (
    ordemDaData(a.data).localeCompare(ordemDaData(b.data)) || minuto(a.hora) - minuto(b.hora)
  );
}
