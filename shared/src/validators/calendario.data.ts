/**
 * Datas do calendário do mundo do jogo (spec `calendario-campanha-mundo`).
 *
 * A data do jogo é uma data de calendário PURA (ano, mês, dia), não um instante: trafega como texto
 * `AAAA-MM-DD` e toda a aritmética é feita sobre inteiros. Nunca se constrói `Date` do JavaScript a
 * partir dela — o fuso local deslocaria o dia. Calendário gregoriano comum, precisão de dia.
 */

export const CALENDARIO_DATA_FORMATO = /^\d{4}-\d{2}-\d{2}$/;
export const CALENDARIO_DURACAO_MAXIMA_DIAS = 1000;
export const CALENDARIO_ANO_MINIMO = 1;
export const CALENDARIO_ANO_MAXIMO = 9999;

export interface CalendarioDataPartes {
    ano: number;
    mes: number;
    dia: number;
}

/** Faixa de um acontecimento recortada em uma semana da grade (colunas 0 = domingo … 6 = sábado). */
export interface CalendarioFaixaSemana {
    /** Índice da semana na grade (0 = primeira linha). */
    semana: number;
    colunaInicio: number;
    colunaFim: number;
    /** A faixa continua da semana anterior (borda esquerda aberta). */
    continuaAntes: boolean;
    /** A faixa continua na próxima semana (borda direita aberta). */
    continuaDepois: boolean;
}

export interface CalendarioGradeDia {
    data: string;
    /** `false` nos dias de borda dos meses vizinhos. */
    doMes: boolean;
    /** Dia da semana: 0 = domingo … 6 = sábado. */
    diaSemana: number;
}

export function ehAnoBissexto(ano: number): boolean {
    return (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
}

export function diasNoMes(ano: number, mes: number): number {
    if (mes === 2) {
        return ehAnoBissexto(ano) ? 29 : 28;
    }
    return [4, 6, 9, 11].includes(mes) ? 30 : 31;
}

function dois(valor: number): string {
    return String(valor).padStart(2, "0");
}

function quatro(valor: number): string {
    return String(valor).padStart(4, "0");
}

export function formatarCalendarioData(partes: CalendarioDataPartes): string {
    return `${quatro(partes.ano)}-${dois(partes.mes)}-${dois(partes.dia)}`;
}

/** `null` quando o texto não é uma data de calendário existente (inclui 30/02 e 29/02 em ano comum). */
export function lerCalendarioData(texto: string): CalendarioDataPartes | null {
    if (typeof texto !== "string" || !CALENDARIO_DATA_FORMATO.test(texto)) {
        return null;
    }
    const ano = Number(texto.slice(0, 4));
    const mes = Number(texto.slice(5, 7));
    const dia = Number(texto.slice(8, 10));
    if (ano < CALENDARIO_ANO_MINIMO || ano > CALENDARIO_ANO_MAXIMO || mes < 1 || mes > 12) {
        return null;
    }
    if (dia < 1 || dia > diasNoMes(ano, mes)) {
        return null;
    }
    return { ano, mes, dia };
}

export function validarCalendarioData(texto: string): boolean {
    return lerCalendarioData(texto) !== null;
}

function exigirData(texto: string): CalendarioDataPartes {
    const partes = lerCalendarioData(texto);
    if (!partes) {
        throw new RangeError(`Data de calendário inválida: ${texto}`);
    }
    return partes;
}

/** Dias corridos desde 1970-01-01 (algoritmo `days_from_civil`; só inteiros, sem fuso). */
export function calendarioDataParaDias(texto: string): number {
    const { ano, mes, dia } = exigirData(texto);
    const anoAjustado = mes <= 2 ? ano - 1 : ano;
    const era = Math.floor(anoAjustado / 400);
    const anoDaEra = anoAjustado - era * 400;
    const diaDoAno = Math.floor((153 * (mes + (mes > 2 ? -3 : 9)) + 2) / 5) + dia - 1;
    const diaDaEra = anoDaEra * 365 + Math.floor(anoDaEra / 4) - Math.floor(anoDaEra / 100) + diaDoAno;
    return era * 146097 + diaDaEra - 719468;
}

/** Inverso de {@link calendarioDataParaDias}. */
export function diasParaCalendarioData(dias: number): string {
    const deslocado = dias + 719468;
    const era = Math.floor(deslocado / 146097);
    const diaDaEra = deslocado - era * 146097;
    const anoDaEra = Math.floor(
        (diaDaEra - Math.floor(diaDaEra / 1460) + Math.floor(diaDaEra / 36524) - Math.floor(diaDaEra / 146096)) / 365,
    );
    const diaDoAno = diaDaEra - (365 * anoDaEra + Math.floor(anoDaEra / 4) - Math.floor(anoDaEra / 100));
    const mesDeslocado = Math.floor((5 * diaDoAno + 2) / 153);
    const dia = diaDoAno - Math.floor((153 * mesDeslocado + 2) / 5) + 1;
    const mes = mesDeslocado < 10 ? mesDeslocado + 3 : mesDeslocado - 9;
    const ano = anoDaEra + era * 400 + (mes <= 2 ? 1 : 0);
    return formatarCalendarioData({ ano, mes, dia });
}

export function somarDiasCalendario(texto: string, quantidade: number): string {
    return diasParaCalendarioData(calendarioDataParaDias(texto) + quantidade);
}

/** Comparação lexicográfica é segura no formato `AAAA-MM-DD`: negativo, zero ou positivo. */
export function compararCalendarioData(dataA: string, dataB: string): number {
    return calendarioDataParaDias(dataA) - calendarioDataParaDias(dataB);
}

/** Dia da semana: 0 = domingo … 6 = sábado. */
export function diaDaSemanaCalendario(texto: string): number {
    // 1970-01-01 foi quinta-feira (4).
    return (((calendarioDataParaDias(texto) + 4) % 7) + 7) % 7;
}

/** Fim efetivo: sem `fim` vale só o dia de início. */
export function fimEfetivoCalendario(inicio: string, fim: string | null | undefined): string {
    return fim ? fim : inicio;
}

/** Duração inclusiva em dias: de 02/03 a 05/03 são 4 dias. */
export function duracaoCalendarioDias(inicio: string, fim: string | null | undefined): number {
    return calendarioDataParaDias(fimEfetivoCalendario(inicio, fim)) - calendarioDataParaDias(inicio) + 1;
}

/** O intervalo `[inicio, fim]` (inclusivo) toca o dia? */
export function intervaloContemCalendarioData(inicio: string, fim: string | null | undefined, dia: string): boolean {
    const valor = calendarioDataParaDias(dia);
    return calendarioDataParaDias(inicio) <= valor && valor <= calendarioDataParaDias(fimEfetivoCalendario(inicio, fim));
}

/** Os dois intervalos inclusivos se tocam em algum dia? */
export function intervalosSeSobrepoem(
    inicioA: string,
    fimA: string | null | undefined,
    inicioB: string,
    fimB: string | null | undefined,
): boolean {
    return (
        calendarioDataParaDias(inicioA) <= calendarioDataParaDias(fimEfetivoCalendario(inicioB, fimB)) &&
        calendarioDataParaDias(inicioB) <= calendarioDataParaDias(fimEfetivoCalendario(inicioA, fimA))
    );
}

/** `null` quando válido; senão o motivo (regra de negócio compartilhada com o backend). */
export function validarCalendarioIntervalo(inicio: string, fim: string | null | undefined): string | null {
    if (!validarCalendarioData(inicio)) {
        return "Data de início inválida.";
    }
    if (fim === null || fim === undefined) {
        return null;
    }
    if (!validarCalendarioData(fim)) {
        return "Data de fim inválida.";
    }
    if (calendarioDataParaDias(fim) < calendarioDataParaDias(inicio)) {
        return "O fim não pode ser antes do início.";
    }
    if (duracaoCalendarioDias(inicio, fim) > CALENDARIO_DURACAO_MAXIMA_DIAS) {
        return `Um acontecimento dura no máximo ${CALENDARIO_DURACAO_MAXIMA_DIAS} dias.`;
    }
    return null;
}

/** Em relação ao "hoje" do jogo: passado, hoje ou futuro. */
export function posicaoCalendarioDia(dia: string, hoje: string): "PASSADO" | "HOJE" | "FUTURO" {
    const diferenca = calendarioDataParaDias(dia) - calendarioDataParaDias(hoje);
    if (diferenca === 0) {
        return "HOJE";
    }
    return diferenca < 0 ? "PASSADO" : "FUTURO";
}

/**
 * Grade do mês em semanas de domingo a sábado, com os dias de borda dos meses vizinhos. Sempre
 * devolve semanas completas (4 a 6 linhas).
 */
export function montarGradeCalendarioMes(ano: number, mes: number): CalendarioGradeDia[][] {
    const primeiro = formatarCalendarioData({ ano, mes, dia: 1 });
    const ultimo = formatarCalendarioData({ ano, mes, dia: diasNoMes(ano, mes) });
    const inicioGrade = somarDiasCalendario(primeiro, -diaDaSemanaCalendario(primeiro));
    const fimGrade = somarDiasCalendario(ultimo, 6 - diaDaSemanaCalendario(ultimo));
    const totalDias = calendarioDataParaDias(fimGrade) - calendarioDataParaDias(inicioGrade) + 1;
    const semanas: CalendarioGradeDia[][] = [];
    for (let indice = 0; indice < totalDias; indice += 1) {
        const data = somarDiasCalendario(inicioGrade, indice);
        const partes = exigirData(data);
        if (indice % 7 === 0) {
            semanas.push([]);
        }
        semanas[semanas.length - 1].push({
            data,
            doMes: partes.ano === ano && partes.mes === mes,
            diaSemana: indice % 7,
        });
    }
    return semanas;
}

/**
 * Recorta uma faixa `[inicio, fim]` nas semanas da grade que ela atravessa. Devolve um pedaço por
 * semana tocada; vazio quando a faixa não toca a grade.
 */
export function recortarFaixaPorSemana(
    semanas: CalendarioGradeDia[][],
    inicio: string,
    fim: string | null | undefined,
): CalendarioFaixaSemana[] {
    const inicioDias = calendarioDataParaDias(inicio);
    const fimDias = calendarioDataParaDias(fimEfetivoCalendario(inicio, fim));
    const pedacos: CalendarioFaixaSemana[] = [];
    semanas.forEach((semana, indiceSemana) => {
        const primeiroDia = calendarioDataParaDias(semana[0].data);
        const ultimoDia = calendarioDataParaDias(semana[semana.length - 1].data);
        if (fimDias < primeiroDia || inicioDias > ultimoDia) {
            return;
        }
        pedacos.push({
            semana: indiceSemana,
            colunaInicio: Math.max(inicioDias, primeiroDia) - primeiroDia,
            colunaFim: Math.min(fimDias, ultimoDia) - primeiroDia,
            continuaAntes: inicioDias < primeiroDia,
            continuaDepois: fimDias > ultimoDia,
        });
    });
    return pedacos;
}
