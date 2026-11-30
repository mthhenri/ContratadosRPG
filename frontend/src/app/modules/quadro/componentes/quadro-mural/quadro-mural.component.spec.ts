import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  QuadroAncoraTipoEnum,
  TipoCampanhaMembroPapelEnum,
  TipoDocumentoEnum,
  TipoQuadroEnum,
} from '@contratados-rpg/shared/enums';

import {
  fio,
  lugarDocumento,
  lugarNota,
  lugarPagina,
  quadro,
} from '../../quadro-teste.fixtures';
import { QuadroMural, type SelecaoDoQuadro } from './quadro-mural.component';

@Component({
  imports: [QuadroMural],
  template: `@if (aberto()) {
    <app-quadro-mural
      [quadro]="quadro()"
      [leitor]="leitor"
      [editavel]="editavel()"
      [ligando]="ligando()"
      [lembrar]="lembrar"
      [segurados]="segurados()"
      (anunciar)="anuncios.push($event)"
      (bloqueado)="bloqueios.push($event)"
      (abrir)="abertos.push($event)"
      (selecionar)="selecionados.push($event)"
      (remover)="removidos.push($event)"
      (alvoDeLigacao)="alvos.push($event)"
      (escolherTrecho)="trechos.push($event)"
      (moverLugar)="movidos.push([$event.lugar.id, $event.posicao.x, $event.posicao.y])"
    />
  }`,
})
class Hospedeiro {
  readonly aberto = signal(true);
  readonly quadro = signal(quadro({ fios: [fio(10, 1, 2, { rotulo: 'foi ele?', duvida: true })] }));
  readonly editavel = signal(true);
  readonly ligando = signal(false);
  readonly leitor = { usuarioId: 2, papel: TipoCampanhaMembroPapelEnum.JOGADOR };
  readonly lembrar = { campanhaId: 7, quadro: TipoQuadroEnum.JOGADOR, usuarioId: 2 };
  readonly abertos: SelecaoDoQuadro[] = [];
  readonly selecionados: (SelecaoDoQuadro | null)[] = [];
  readonly removidos: SelecaoDoQuadro[] = [];
  readonly alvos: number[] = [];
  readonly trechos: unknown[] = [];
  readonly movidos: number[][] = [];
  readonly segurados = signal(new Map<`lugar:${number}`, { nome: string; cor: string }>());
  readonly anuncios: { privado: boolean; segura: unknown; mao: unknown }[] = [];
  readonly bloqueios: string[] = [];
}

describe('QuadroMural — teclado e desenho', () => {
  let fixture: ComponentFixture<Hospedeiro>;
  let hospedeiro: Hospedeiro;
  const raiz = () => fixture.nativeElement as HTMLElement;
  const papel = (id: number) => raiz().querySelector<HTMLElement>(`[data-lugar="${id}"]`)!;
  const teclar = (alvo: HTMLElement, key: string, extra: KeyboardEventInit = {}) => {
    alvo.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...extra }));
    fixture.detectChanges();
  };

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    fixture = TestBed.createComponent(Hospedeiro);
    hospedeiro = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => vi.useRealTimers());

  it('desenha um papel focável por lugar, o fio com etiqueta e o nome acessível', () => {
    expect(raiz().querySelectorAll('[data-lugar]').length).toBe(2);
    expect(papel(1).getAttribute('tabindex')).toBe('0');
    expect(papel(1).getAttribute('aria-label')).toBe('Nota: Nota 1001');
    expect(raiz().querySelector('.quadro-mural__fio')?.classList).toContain(
      'quadro-mural__fio--duvida',
    );
    expect(raiz().querySelector('button[data-fio]')?.getAttribute('aria-label')).toBe(
      'Fio de Nota 1001 a Nota 1002, foi ele?, em dúvida',
    );
  });

  it('setas movem 10 (40 com Shift) e gravam uma vez, quando a tecla sossega', () => {
    teclar(papel(1), 'ArrowRight');
    teclar(papel(1), 'ArrowDown', { shiftKey: true });
    expect(papel(1).style.left).toBe('110px');
    expect(papel(1).style.top).toBe('90px');
    expect(hospedeiro.movidos).toEqual([]);
    vi.advanceTimersByTime(500);
    expect(hospedeiro.movidos).toEqual([[1, 110, 90]]);
  });

  it('duas teclas antes de a tela redesenhar somam, sem perder a primeira', () => {
    const alvo = papel(1);
    for (const key of ['ArrowRight', 'ArrowRight']) {
      alvo.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    }
    vi.advanceTimersByTime(500);
    expect(hospedeiro.movidos).toEqual([[1, 120, 50]]);
  });

  it('tocar o pino sem arrastar seleciona o item, sem puxar fio', () => {
    const area = raiz().querySelector<HTMLElement>('.quadro-mural')!;
    const pino = raiz().querySelector<HTMLElement>('[data-ponta="1"] [data-pino]')!;
    const ponteiro = (alvo: HTMLElement, tipo: string, x: number) => {
      const evento = new MouseEvent(tipo, { bubbles: true, clientX: x, clientY: 10, button: 0 });
      Object.defineProperties(evento, {
        pointerId: { value: 1 },
        pointerType: { value: 'touch' },
      });
      alvo.dispatchEvent(evento);
      fixture.detectChanges();
    };
    ponteiro(pino, 'pointerdown', 10);
    ponteiro(area, 'pointermove', 15);
    expect(raiz().querySelector('.quadro-mural__fio--puxado')).toBeNull();
    ponteiro(area, 'pointerup', 15);
    expect(hospedeiro.selecionados).toEqual([{ tipo: 'lugar', id: 1 }]);
  });

  it('sair da tela antes de a tecla sossegar não perde o movimento', () => {
    teclar(papel(1), 'ArrowRight');
    hospedeiro.aberto.set(false);
    fixture.detectChanges();
    expect(hospedeiro.movidos).toEqual([[1, 110, 50]]);
  });

  it('Enter abre, Delete tira, e no modo Ligar o Enter escolhe a ponta', () => {
    teclar(papel(1), 'Enter');
    teclar(papel(1), 'Delete');
    expect(hospedeiro.abertos).toEqual([{ tipo: 'lugar', id: 1 }]);
    expect(hospedeiro.removidos).toEqual([{ tipo: 'lugar', id: 1 }]);
    hospedeiro.ligando.set(true);
    fixture.detectChanges();
    teclar(papel(2), 'Enter');
    expect(hospedeiro.alvos).toEqual([2]);
    expect(hospedeiro.abertos.length).toBe(1);
  });

  it('zona e fio também se tiram pelo teclado', () => {
    teclar(raiz().querySelector<HTMLElement>('[data-zona]')!, 'Delete');
    teclar(raiz().querySelector<HTMLElement>('button[data-fio]')!, 'Delete');
    expect(hospedeiro.removidos).toEqual([
      { tipo: 'zona', id: 30 },
      { tipo: 'fio', id: 10 },
    ]);
  });

  it('só leitura: setas e Delete não fazem nada, Enter ainda abre', () => {
    hospedeiro.editavel.set(false);
    fixture.detectChanges();
    teclar(papel(1), 'ArrowRight');
    teclar(papel(1), 'Delete');
    teclar(papel(1), 'Enter');
    vi.advanceTimersByTime(500);
    expect(papel(1).style.left).toBe('100px');
    expect(hospedeiro.movidos).toEqual([]);
    expect(hospedeiro.removidos).toEqual([]);
    expect(hospedeiro.abertos.length).toBe(1);
  });

  describe('presença (quadro-06)', () => {
    const ponteiro = (alvo: HTMLElement, tipo: string, x: number) => {
      const evento = new MouseEvent(tipo, { bubbles: true, clientX: x, clientY: 10, button: 0 });
      Object.defineProperties(evento, { pointerId: { value: 1 }, pointerType: { value: 'mouse' } });
      alvo.dispatchEvent(evento);
      fixture.detectChanges();
    };
    const area = () => raiz().querySelector<HTMLElement>('.quadro-mural')!;

    it('o item na mão de outra pessoa mostra o nome e não se arrasta nem move por seta', () => {
      hospedeiro.segurados.set(new Map([['lugar:1', { nome: 'Bruno', cor: '#22c55e' }]]));
      fixture.detectChanges();
      expect(papel(1).getAttribute('aria-label')).toContain('na mão de Bruno');
      expect(raiz().querySelector('.quadro-mural__segurando')?.textContent?.trim()).toBe('Bruno');

      ponteiro(papel(1), 'pointerdown', 10);
      expect(hospedeiro.bloqueios).toEqual([]);
      ponteiro(area(), 'pointermove', 80);
      ponteiro(area(), 'pointerup', 80);
      teclar(papel(1), 'ArrowRight');
      vi.advanceTimersByTime(500);

      expect(hospedeiro.bloqueios).toEqual(['Bruno', 'Bruno']);
      expect(hospedeiro.movidos).toEqual([]);
      expect(papel(1).style.left).toBe('100px');
    });

    it('anuncia o item arrastado e marca como privado o "Só eu vejo" desde o toque', () => {
      ponteiro(papel(1), 'pointerdown', 10);
      ponteiro(area(), 'pointermove', 80);
      expect(hospedeiro.anuncios.at(-1)).toMatchObject({
        privado: false,
        segura: { tipo: 'lugar', id: 1 },
      });
      ponteiro(area(), 'pointerup', 80);
      expect(hospedeiro.anuncios.at(-1)).toMatchObject({ segura: null });

      hospedeiro.quadro.set(
        quadro({ lugares: [lugarNota(1, {}, { privado: true }), lugarNota(2)] }),
      );
      fixture.detectChanges();
      hospedeiro.anuncios.length = 0;
      // Sem a pausa, o segundo toque no mesmo item seria um toque duplo.
      vi.advanceTimersByTime(500);
      ponteiro(papel(1), 'pointerdown', 10);
      ponteiro(area(), 'pointermove', 80);
      expect(hospedeiro.anuncios.map((anuncio) => anuncio.privado)).toEqual([true, true]);
    });
  });
});

describe('QuadroMural — fios que saem de trechos', () => {
  let fixture: ComponentFixture<Hospedeiro>;
  let hospedeiro: Hospedeiro;
  const raiz = () => fixture.nativeElement as HTMLElement;
  const pinos = () => Array.from(raiz().querySelectorAll<HTMLElement>('[data-ponta="1"] > *'));
  const caminho = () => raiz().querySelector('path.quadro-mural__fio')!.getAttribute('d')!;
  const comTrecho = (citacao: string) =>
    quadro({
      lugares: [
        lugarPagina(1, 500, { conteudoMarkdown: 'Primeiro.\n\nSegundo trecho.' }),
        lugarNota(2),
      ],
      fios: [
        fio(10, 1, 2, {
          ancoraOrigem: { tipo: QuadroAncoraTipoEnum.TRECHO, citacao, indiceBloco: 1 },
        }),
      ],
    });
  // O jsdom não faz layout: cada parágrafo "mede" 24px, um embaixo do outro.
  const medida = (nome: 'offsetTop' | 'offsetHeight', valor: (alvo: HTMLElement) => number) =>
    Object.defineProperty(HTMLElement.prototype, nome, {
      configurable: true,
      get() {
        return valor(this as HTMLElement);
      },
    });
  const originais = (['offsetTop', 'offsetHeight'] as const).map(
    (nome) => [nome, Object.getOwnPropertyDescriptor(HTMLElement.prototype, nome)] as const,
  );

  async function montar(citacao: string, editavel = true): Promise<void> {
    fixture = TestBed.createComponent(Hospedeiro);
    hospedeiro = fixture.componentInstance;
    hospedeiro.quadro.set(comTrecho(citacao));
    hospedeiro.editavel.set(editavel);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(() => {
    localStorage.clear();
    medida('offsetHeight', () => 24);
    medida('offsetTop', (alvo) =>
      alvo.tagName === 'P' ? 60 + 48 * Array.from(alvo.parentElement!.children).indexOf(alvo) : 0,
    );
  });

  afterEach(() => {
    for (const [nome, descritor] of originais) {
      if (descritor) Object.defineProperty(HTMLElement.prototype, nome, descritor);
      else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[nome];
    }
  });

  it('o fio sai do bloco ligado, e cada bloco tem um pino com nome', async () => {
    await montar('Segundo trecho.');
    // x = 100 + 340 - 18; y = 50 + 108 + 12.
    expect(caminho().startsWith('M422 170 ')).toBe(true);
    const botoes = raiz().querySelectorAll('button[data-trecho]');
    expect(botoes.length).toBe(2);
    expect(botoes[1].getAttribute('aria-label')).toBe(
      'Puxar um fio deste trecho: Segundo trecho.',
    );
    expect(botoes[0].classList).not.toContain('quadro-mural__trecho--ligado');
    expect(botoes[1].classList).toContain('quadro-mural__trecho--ligado');
  });

  it('Enter no pino pede o trecho; o clique do ponteiro é do gesto', async () => {
    await montar('Segundo trecho.');
    const botao = raiz().querySelector<HTMLButtonElement>('button[data-trecho="0"]')!;
    botao.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    botao.click();
    expect(hospedeiro.trechos).toEqual([
      {
        origemId: 1,
        ancora: { tipo: QuadroAncoraTipoEnum.TRECHO, citacao: 'Primeiro.', indiceBloco: 0 },
      },
    ]);
  });

  it('trecho apagado: o fio volta ao pino da página', async () => {
    await montar('Um texto que não está mais lá.');
    expect(caminho().startsWith('M270 62 ')).toBe(true);
    expect(raiz().querySelector('.quadro-mural__trecho--ligado')).toBeNull();
  });

  it('quem não edita vê só o pino ligado, inerte', async () => {
    await montar('Segundo trecho.', false);
    expect(raiz().querySelector('button[data-trecho]')).toBeNull();
    expect(pinos().filter((item) => item.matches('.quadro-mural__trecho--inerte')).length).toBe(1);
  });
});

describe('QuadroMural — fios que saem de um ponto da foto', () => {
  let fixture: ComponentFixture<Hospedeiro>;
  let hospedeiro: Hospedeiro;
  let carregada: boolean;
  const raiz = () => fixture.nativeElement as HTMLElement;
  const caminho = () => raiz().querySelector('path.quadro-mural__fio')!.getAttribute('d')!;
  const circulo = () => raiz().querySelector<HTMLButtonElement>('.quadro-mural__ponto');
  // O jsdom não faz layout: a imagem "mede" 200×100 a (10, 20) do papel, depois de carregada.
  const medidas = { offsetLeft: 10, offsetTop: 20, offsetWidth: 200, offsetHeight: 100 };
  const nomes = Object.keys(medidas) as (keyof typeof medidas)[];
  const originais = nomes.map(
    (nome) => [nome, Object.getOwnPropertyDescriptor(HTMLElement.prototype, nome)] as const,
  );

  async function montar(editavel = true, rotulo: string | null = 'porta'): Promise<void> {
    fixture = TestBed.createComponent(Hospedeiro);
    hospedeiro = fixture.componentInstance;
    hospedeiro.quadro.set(
      quadro({
        lugares: [
          { ...lugarDocumento(1, 55, TipoDocumentoEnum.IMAGEM), largura: 220, rotacao: 0 },
          lugarNota(2),
        ],
        fios: [
          fio(10, 1, 2, {
            ancoraOrigem: { tipo: QuadroAncoraTipoEnum.PONTO, x: 0.5, y: 0.5, rotulo },
          }),
        ],
      }),
    );
    hospedeiro.editavel.set(editavel);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  function carregar(): void {
    carregada = true;
    raiz().querySelector('img')!.dispatchEvent(new Event('load'));
    fixture.detectChanges();
  }

  beforeEach(() => {
    localStorage.clear();
    carregada = false;
    for (const nome of nomes) {
      Object.defineProperty(HTMLElement.prototype, nome, {
        configurable: true,
        get() {
          return (this as HTMLElement).tagName === 'IMG' && carregada ? medidas[nome] : 0;
        },
      });
    }
  });

  afterEach(() => {
    for (const [nome, descritor] of originais) {
      if (descritor) Object.defineProperty(HTMLElement.prototype, nome, descritor);
      else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[nome];
    }
  });

  it('antes de a imagem ser medida sai do alfinete; depois, do ponto', async () => {
    await montar();
    expect(circulo()).toBeNull();
    // x = 100 + 220 / 2; y = 50 + 12.
    expect(caminho().startsWith('M210 62 ')).toBe(true);
    carregar();
    // x = 100 + 10 + 100; y = 50 + 20 + 50.
    expect(caminho().startsWith('M210 120 ')).toBe(true);
    expect(circulo()!.style.left).toBe('110px');
    expect(circulo()!.style.top).toBe('70px');
    expect(circulo()!.closest('[role="button"]')).toBeNull();
    expect(circulo()!.getAttribute('aria-label')).toBe(
      'Ponto na foto: porta, fio de Documento 55 a Nota 1002',
    );
  });

  it('clicar no círculo seleciona o fio, também para quem só lê', async () => {
    await montar(false, null);
    carregar();
    expect(circulo()!.getAttribute('aria-label')).toContain('Ponto na foto, fio de');
    circulo()!.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    expect(hospedeiro.selecionados).toEqual([{ tipo: 'fio', id: 10 }]);
  });

});
