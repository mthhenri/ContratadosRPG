/**
 * A saída do `app-modal`. Quem fecha pelo "×", pelo fundo ou pelo Escape espera a animação; quem
 * fecha por código costuma esvaziar ou destruir a janela na mesma hora, e então o que sai de cena é
 * uma cópia parada do que estava na tela.
 */

const SAINDO = 'modal--saindo';
/** Teto para o caso de a animação não avisar que acabou (aba em segundo plano). */
const ESPERA_MAXIMA_MS = 400;
/** O que a janela herda de quem a abriu, e a cópia perderia fora do lugar. */
const HERDADAS = [
  '--accent', '--accent-text', '--accent-hover', '--accent-press', '--faixa-cor', '--cor-ficha',
];

export type CoresHerdadas = readonly (readonly [nome: string, valor: string])[];

export function colherCores(dialogo: HTMLElement): CoresHerdadas {
  const estilo = getComputedStyle(dialogo);
  return HERDADAS.map((nome) => [nome, estilo.getPropertyValue(nome)] as const);
}

/** Sem animação (ambiente de teste ou movimento reduzido), a janela fecha na hora. */
function anima(dialogo: HTMLDialogElement): boolean {
  return typeof dialogo.showPopover === 'function'
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function aoTerminar(elemento: HTMLElement, feito: () => void): void {
  let pronto = false;
  const terminar = (evento?: Event): void => {
    if (pronto || (evento && evento.target !== elemento)) return;
    pronto = true;
    clearTimeout(teto);
    elemento.removeEventListener('animationend', terminar);
    feito();
  };
  const teto = setTimeout(terminar, ESPERA_MAXIMA_MS);
  elemento.addEventListener('animationend', terminar);
}

/** Anima a própria janela e só então a fecha. */
export function sairAntesDeFechar(dialogo: HTMLDialogElement): void {
  if (!anima(dialogo)) {
    dialogo.close();
    return;
  }
  if (dialogo.classList.contains(SAINDO)) return;
  dialogo.classList.add(SAINDO);
  aoTerminar(dialogo, () => {
    dialogo.classList.remove(SAINDO);
    dialogo.close();
  });
}

/** `cloneNode` não leva o que foi digitado ou marcado. */
function copiarPreenchido(origem: HTMLElement, copia: HTMLElement): void {
  const copiados = copia.querySelectorAll<HTMLInputElement>('input, textarea, select');
  origem.querySelectorAll<HTMLInputElement>('input, textarea, select').forEach((campo, indice) => {
    const par = copiados[indice];
    // Sem `name`, um rádio da cópia não desmarca o da janela verdadeira.
    par.removeAttribute('name');
    if (campo.type === 'file') return;
    par.value = campo.value;
    par.checked = campo.checked;
  });
}

/** Deixa no lugar uma cópia parada da janela, que sai sozinha e não segura o clique. */
export function deixarSombra(dialogo: HTMLDialogElement, cores: CoresHerdadas): void {
  if (!dialogo.open || dialogo.classList.contains(SAINDO) || !anima(dialogo)) return;

  const sombra = dialogo.cloneNode(true) as HTMLDialogElement;
  copiarPreenchido(dialogo, sombra);
  sombra.removeAttribute('open');
  sombra.setAttribute('popover', 'manual');
  sombra.setAttribute('aria-hidden', 'true');
  sombra.inert = true;
  sombra.classList.add(SAINDO);
  for (const [nome, valor] of cores) sombra.style.setProperty(nome, valor);

  const casa = dialogo.parentElement;
  (casa?.isConnected ? casa : document.body).append(sombra);
  sombra.showPopover();
  sombra.scrollTop = dialogo.scrollTop;
  aoTerminar(sombra, () => sombra.remove());
}
