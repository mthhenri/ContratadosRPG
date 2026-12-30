import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  isDevMode,
  signal,
  viewChild,
} from '@angular/core';

import type { CaixaParede, MedidasParede } from './medidas-parede';
import { PintorParede } from './pintor-parede';
import { RoteiroParede, type InstanteParede } from './roteiro-parede';

const ENDERECO_EMBLEMA = '/marcas/contratados-emblema.svg';

// Uns 30 quadros por segundo bastam, e o aparelho esquenta menos.
const INTERVALO_QUADRO = 30;

// Depois de 25 quadros com média pior que 80 ms, o desenho perde nitidez. Se já perdeu o que podia,
// a parede para na luz branca.
const QUADROS_PARA_JULGAR = 25;
const QUADRO_LENTO = 80;
const MENOR_NITIDEZ = 0.4;

// Um quadro atrasado, como o de quem volta de outra aba, não faz o relógio pular.
const MAIOR_PASSO = 0.25;

/**
 * Fundo do login e de criar conta. A luz passa pelo emblema e pelo nome, a parede racha e sangra
 * num momento sorteado, tudo se apaga e recomeça. O formulário entra pelo `<ng-content>`.
 *
 * Sem placa de vídeo, fica a foto do concreto com o emblema branco. Com menos movimento pedido no
 * aparelho, a parede fica parada na luz branca.
 *
 * Só no computador de quem programa: `/login?parede=20` para a parede no segundo 20 do evento.
 */
@Component({
  selector: 'app-parede',
  templateUrl: './parede.component.html',
  styleUrl: './parede.component.scss',
})
export class Parede {
  // Emblema menor, para o formulário comprido caber na tela.
  readonly curta = input(false);

  protected readonly acesa = signal(false);
  protected readonly apagada = signal(false);

  private readonly pagina = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly tela = viewChild.required<ElementRef<HTMLCanvasElement>>('tela');
  private readonly emblema = viewChild.required<ElementRef<HTMLElement>>('emblema');
  private readonly nome = viewChild.required<ElementRef<HTMLElement>>('nome');

  private readonly roteiro = new RoteiroParede();
  // Fora do navegador, como nos testes, `matchMedia` não existe.
  private readonly menosMovimento = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  private readonly parar = new AbortController();
  private readonly segundoFixo = lerSegundoFixo();

  private pintor: PintorParede | null = null;
  private medidas: MedidasParede | null = null;
  private quadro = 0;
  private ultimoQuadro = 0;

  private nitidez = 1;
  private cansou = false;
  private quadrosJulgados = 0;
  private mediaQuadro = 0;

  // Para onde o mouse empurra a lâmpada, e onde ela já chegou.
  private readonly mouse = { x: 0, y: 0 };
  private readonly inclinacao = { x: 0, y: 0 };

  constructor() {
    afterNextRender(() => void this.comecar());
    inject(DestroyRef).onDestroy(() => this.encerrar());
  }

  private async comecar(): Promise<void> {
    try {
      const [emblema] = await Promise.all([carregarImagem(ENDERECO_EMBLEMA), this.esperarFonte()]);
      if (this.parar.signal.aborted) return;

      this.pintor = new PintorParede(this.tela().nativeElement, emblema);
    } catch (erro) {
      this.desistir(erro);
      return;
    }

    const { signal } = this.parar;
    addEventListener('resize', () => this.refazer(), { signal });
    addEventListener('pointermove', (evento) => this.seguirMouse(evento), { signal, passive: true });
    this.menosMovimento?.addEventListener('change', () => this.refazer(), { signal });
    this.tela().nativeElement.addEventListener('webglcontextlost', () => this.desistir(), { signal });

    this.refazer();
  }

  /** O nome é desenhado com a fonte dele. Se ela não chegar, segue com a que houver. */
  private async esperarFonte(): Promise<void> {
    const { fontSize, fontFamily } = getComputedStyle(this.nome().nativeElement);
    const carregou = document.fonts?.load(`${fontSize} ${fontFamily}`, 'CONTRATADOS');
    const cansou = new Promise((seguir) => setTimeout(seguir, 2500));

    await Promise.race([carregou?.catch(() => undefined), cansou]);
  }

  private pintarQuadro(agora: number): void {
    const parada = !!this.menosMovimento?.matches || this.cansou || this.segundoFixo !== null;
    if (!parada) this.quadro = requestAnimationFrame((quando) => this.pintarQuadro(quando));

    const passou = agora - this.ultimoQuadro;
    if (!parada && passou < INTERVALO_QUADRO) return;

    try {
      if (!parada && this.ultimoQuadro) this.julgarRitmo(passou);

      const segundos = this.ultimoQuadro ? Math.min(passou / 1000, MAIOR_PASSO) : 0;
      this.ultimoQuadro = agora;

      this.medirPagina();
      this.moverLampada();
      this.mostrar(this.escolherInstante(parada, segundos));
    } catch (erro) {
      this.desistir(erro);
    }
  }

  private escolherInstante(parada: boolean, segundos: number): InstanteParede {
    if (this.segundoFixo !== null) return this.roteiro.mostrarEvento(this.segundoFixo);

    return parada ? this.roteiro.parar() : this.roteiro.avancar(segundos);
  }

  private mostrar(instante: InstanteParede): void {
    this.pintor!.pintar(instante, this.inclinacao);
    this.acesa.set(true);
    this.apagada.set(instante.escuro > 0.3);
  }

  /** Mede de novo só quando o tamanho da página ou a nitidez mudou. */
  private medirPagina(): void {
    const { width, height, left, top } = this.pagina.getBoundingClientRect();
    if (this.medidas?.largura === width && this.medidas.altura === height) return;

    const letras = document.createRange();
    letras.selectNodeContents(this.nome().nativeElement);

    const medir = (de: Element | Range): CaixaParede => {
      const caixa = de.getBoundingClientRect();
      return { x: caixa.left - left, y: caixa.top - top, largura: caixa.width, altura: caixa.height };
    };

    this.medidas = {
      largura: width,
      altura: height,
      emblema: medir(this.emblema().nativeElement),
      nome: medir(letras),
    };
    this.pintor!.medir(this.medidas, this.nome().nativeElement, this.nitidez);
  }

  private julgarRitmo(passou: number): void {
    // Mais de um segundo é aba escondida, não aparelho lento.
    if (passou > 1000) return;

    this.mediaQuadro += (passou - this.mediaQuadro) * 0.1;
    this.quadrosJulgados += 1;
    if (this.quadrosJulgados < QUADROS_PARA_JULGAR || this.mediaQuadro < QUADRO_LENTO) return;

    this.quadrosJulgados = 0;
    this.mediaQuadro = 0;
    this.medidas = null;

    if (this.nitidez > MENOR_NITIDEZ) this.nitidez *= 0.62;
    else this.cansou = true;
  }

  private seguirMouse(evento: PointerEvent): void {
    if (evento.pointerType !== 'mouse') return;

    this.mouse.x = (0.5 - evento.clientX / innerWidth) * 0.34;
    this.mouse.y = (0.4 - evento.clientY / innerHeight) * 0.24;
  }

  private moverLampada(): void {
    this.inclinacao.x += (this.mouse.x - this.inclinacao.x) * 0.06;
    this.inclinacao.y += (this.mouse.y - this.inclinacao.y) * 0.06;
  }

  private refazer(): void {
    this.medidas = null;
    this.ultimoQuadro = 0;
    cancelAnimationFrame(this.quadro);
    this.quadro = requestAnimationFrame((quando) => this.pintarQuadro(quando));
  }

  /** Volta para a foto do concreto com o emblema branco. O login continua funcionando. */
  private desistir(erro?: unknown): void {
    if (erro) console.warn('A parede do login ficou parada.', erro);

    this.encerrar();
    this.acesa.set(false);
    this.apagada.set(false);
  }

  private encerrar(): void {
    this.parar.abort();
    cancelAnimationFrame(this.quadro);
    this.pintor?.soltar();
    this.pintor = null;
  }
}

function carregarImagem(endereco: string): Promise<HTMLImageElement> {
  return new Promise((chegou, falhou) => {
    const imagem = new Image();
    imagem.onload = () => chegou(imagem);
    imagem.onerror = () => falhou(new Error(`A imagem ${endereco} não carregou.`));
    imagem.src = endereco;
  });
}

function lerSegundoFixo(): number | null {
  if (!isDevMode()) return null;

  const segundo = new URLSearchParams(location.search).get('parede');

  return segundo === null ? null : Number(segundo);
}
