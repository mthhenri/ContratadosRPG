import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TipoCampanhaMembroPapelEnum, TipoQuadroEnum } from '@contratados-rpg/shared/enums';

import { fio, quadro } from '../../quadro-teste.fixtures';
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
      (abrir)="abertos.push($event)"
      (selecionar)="selecionados.push($event)"
      (remover)="removidos.push($event)"
      (alvoDeLigacao)="alvos.push($event)"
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
  readonly movidos: number[][] = [];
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
    const pino = papel(1).querySelector<HTMLElement>('[data-pino]')!;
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
});
