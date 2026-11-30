import {
  Component,
  ElementRef,
  Injector,
  type OnDestroy,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';

import {
  type QuadroCaixaDaImagem,
  type QuadroPosicao,
  limitarFracao,
  normalizarPonto,
  posicionarPonto,
} from '@contratados-rpg/shared/validators';

import { Modal } from '../../../../shared/ui/modal/modal.component';

/** Passo das setas, em fração da imagem; com Shift, o maior. */
const PASSO = 0.01;
const PASSO_LONGO = 0.05;
const CENTRO: QuadroPosicao = { x: 0.5, y: 0.5 };

let sequenciaJanela = 0;

/**
 * Janela de marcar um ponto na foto (`quadro-05`): a imagem grande, inteira. Clique ou toque marca
 * onde caiu; pelo teclado, as setas movem a mira e Enter ou Espaço confirmam; Esc desiste. Só
 * devolve o ponto normalizado — o que fazer com ele é de quem abriu.
 */
@Component({
  selector: 'app-quadro-ponto-janela',
  imports: [Modal],
  templateUrl: './quadro-ponto-janela.component.html',
  styleUrl: './quadro-ponto-janela.component.scss',
})
export class QuadroPontoJanela implements OnDestroy {
  readonly imagemUrl = input.required<string>();
  readonly titulo = input.required<string>();
  /** Remarcando: onde o ponto está. Sem ele, a mira nasce no meio. */
  readonly atual = input<QuadroPosicao | null>(null);

  readonly marcar = output<QuadroPosicao>();
  readonly fechou = output<void>();

  private readonly area = viewChild<ElementRef<HTMLElement>>('area');
  private readonly imagem = viewChild<ElementRef<HTMLImageElement>>('imagem');

  protected readonly idBase = `quadro-ponto-${(sequenciaJanela += 1)}`;
  /** Parte do ponto atual; o eco do tempo real não puxa de volta a mira que as setas moveram. */
  protected readonly mira = linkedSignal<boolean, QuadroPosicao>({
    source: () => this.atual() !== null,
    computation: () => {
      const atual = this.atual();
      return atual ? { x: atual.x, y: atual.y } : CENTRO;
    },
  });
  /** Antes de a imagem chegar não há o que marcar. */
  protected readonly carregada = signal(false);
  /** Onde a mira é desenhada, em pixels da área. */
  protected readonly miraNaArea = signal<QuadroPosicao | null>(null);
  protected readonly anuncio = computed(() => {
    const { x, y } = this.mira();
    return `Mira a ${Math.round(x * 100)}% da largura e ${Math.round(y * 100)}% da altura.`;
  });

  private observador: ResizeObserver | null = null;

  constructor() {
    // Depois do `showModal()`, que leva o foco ao diálogo.
    afterNextRender(() => setTimeout(() => this.area()?.nativeElement.focus()), {
      injector: inject(Injector),
    });
  }

  ngOnDestroy(): void {
    this.observador?.disconnect();
  }

  protected aoCarregar(): void {
    this.carregada.set(true);
    const imagem = this.imagem()?.nativeElement;
    if (imagem && typeof ResizeObserver !== 'undefined') {
      this.observador ??= new ResizeObserver(() => this.desenharMira());
      this.observador.observe(imagem);
    }
    this.desenharMira();
  }

  /** Só o clique sobre a imagem marca; a sobra ao redor dela não. */
  protected aoClicar(evento: MouseEvent): void {
    const imagem = this.imagem()?.nativeElement;
    if (!this.carregada() || !imagem || evento.target !== imagem) return;
    const { left, top, width, height } = imagem.getBoundingClientRect();
    const caixa: QuadroCaixaDaImagem = { esquerda: left, topo: top, largura: width, altura: height };
    this.marcar.emit(normalizarPonto({ x: evento.clientX, y: evento.clientY }, caixa));
  }

  protected aoTeclar(evento: KeyboardEvent): void {
    if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault();
      // A tecla que abriu a janela, ainda segurada, não confirma.
      if (!evento.repeat && this.carregada()) this.marcar.emit(this.mira());
      return;
    }
    const passo = evento.shiftKey ? PASSO_LONGO : PASSO;
    const direcao: Partial<Record<string, QuadroPosicao>> = {
      ArrowLeft: { x: -passo, y: 0 },
      ArrowRight: { x: passo, y: 0 },
      ArrowUp: { x: 0, y: -passo },
      ArrowDown: { x: 0, y: passo },
    };
    const delta = direcao[evento.key];
    if (!delta) return;
    evento.preventDefault();
    const { x, y } = this.mira();
    this.mira.set({ x: limitarFracao(x + delta.x), y: limitarFracao(y + delta.y) });
    this.desenharMira();
  }

  private desenharMira(): void {
    const imagem = this.imagem()?.nativeElement;
    if (!imagem) return;
    this.miraNaArea.set(
      posicionarPonto(this.mira(), {
        esquerda: imagem.offsetLeft,
        topo: imagem.offsetTop,
        largura: imagem.offsetWidth,
        altura: imagem.offsetHeight,
      }),
    );
  }
}
