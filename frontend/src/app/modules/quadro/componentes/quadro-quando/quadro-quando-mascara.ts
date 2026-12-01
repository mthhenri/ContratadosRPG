/**
 * Autoformatação dos campos do "Quando": enquanto se digita só se acrescentam os separadores
 * (`1200` vira `12:00`, `06022026` vira `06/02/2026`); ao sair do campo o que falta é completado
 * (`9` vira `09:00`, `6/2/2026` vira `06/02/2026`). Funções puras.
 */

const digitos = (texto: string): string => texto.replace(/\D/g, '');

export function mascararHora(texto: string): string {
  const separador = /[:h.]/i.exec(texto);
  if (separador) {
    const horas = digitos(texto.slice(0, separador.index)).slice(0, 2);
    return `${horas}:${digitos(texto.slice(separador.index + 1)).slice(0, 2)}`;
  }
  const todos = digitos(texto).slice(0, 4);
  if (todos.length < 3) return todos;
  // "930" é 9:30: não existe hora 93.
  const corte = Number(todos.slice(0, 2)) > 23 ? 1 : 2;
  return `${todos.slice(0, corte)}:${todos.slice(corte, corte + 2)}`;
}

export function completarHora(texto: string): string {
  const mascarada = mascararHora(texto);
  if (!mascarada) return '';
  const [horas, minutos = ''] = mascarada.split(':');
  return `${horas.padStart(2, '0')}:${minutos.padEnd(2, '0')}`;
}

/** Dia, mês e ano; o que passa de um segmento escorre para o seguinte. */
export function mascararData(texto: string): string {
  const partes = texto.split(/[/.-]/);
  const saida: string[] = [];
  let sobra = '';
  for (const [indice, maximo] of [2, 2, 4].entries()) {
    if (indice >= partes.length && !sobra) break;
    const atual = sobra + digitos(partes[indice] ?? '');
    saida.push(atual.slice(0, maximo));
    sobra = atual.slice(maximo);
  }
  return saida.join('/');
}

export function completarData(texto: string): string {
  const [dia, mes, ano] = mascararData(texto).split('/');
  if (!dia) return '';
  // O ano é o do mundo do jogo: não se adivinha o século de um ano com menos de quatro dígitos.
  return [dia.padStart(2, '0'), mes ? mes.padStart(2, '0') : mes, ano]
    .filter((parte) => parte !== undefined && parte !== '')
    .join('/');
}

/** `dd/mm/aaaa` vira `AAAA-MM-DD` e `dd/mm`, `--MM-DD`; o resto, `null`. */
export function dataParaIso(texto: string): string | null {
  const partes = /^(\d{2})\/(\d{2})(?:\/(\d{4}))?$/.exec(texto);
  return partes ? `${partes[3] ?? '-'}-${partes[2]}-${partes[1]}` : null;
}
