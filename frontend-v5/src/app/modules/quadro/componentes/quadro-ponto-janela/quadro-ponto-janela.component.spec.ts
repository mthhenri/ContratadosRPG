import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { QuadroPosicao } from '@contratados-rpg/shared/validators';

import { QuadroPontoJanela } from './quadro-ponto-janela.component';

describe('QuadroPontoJanela', () => {
  let fixture: ComponentFixture<QuadroPontoJanela>;
  let marcados: QuadroPosicao[];
  let fechamentos: number;

  const raiz = () => fixture.nativeElement as HTMLElement;
  const area = () => raiz().querySelector<HTMLElement>('.ponto-janela__area')!;
  const imagem = () => raiz().querySelector<HTMLImageElement>('img')!;
  const teclar = (key: string, extra: KeyboardEventInit = {}) => {
    area().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...extra }));
    fixture.detectChanges();
  };
  const clicar = (alvo: HTMLElement, clientX: number, clientY: number) =>
    alvo.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX, clientY }));
  const carregar = () => {
    imagem().dispatchEvent(new Event('load'));
    fixture.detectChanges();
  };

  function montar(atual: QuadroPosicao | null = null): void {
    fixture = TestBed.createComponent(QuadroPontoJanela);
    fixture.componentRef.setInput('imagemUrl', '/uploads/x.png');
    fixture.componentRef.setInput('titulo', 'Planta');
    fixture.componentRef.setInput('atual', atual);
    marcados = [];
    fechamentos = 0;
    fixture.componentInstance.marcar.subscribe((ponto) => marcados.push(ponto));
    fixture.componentInstance.fechou.subscribe(() => (fechamentos += 1));
    fixture.detectChanges();
  }

  it('o clique na imagem devolve o ponto normalizado; fora dela, nada', () => {
    montar();
    carregar();
    imagem().getBoundingClientRect = () =>
      ({ left: 100, top: 50, width: 400, height: 200 }) as DOMRect;
    clicar(area(), 200, 100);
    expect(marcados).toEqual([]);
    clicar(imagem(), 200, 200);
    expect(marcados).toEqual([{ x: 0.25, y: 0.75 }]);
  });

  it('setas movem a mira 1% (5% com Shift), anunciam a posição e Enter ou Espaço confirmam', () => {
    montar();
    carregar();
    teclar('ArrowRight');
    teclar('ArrowUp', { shiftKey: true });
    expect(raiz().textContent).toContain('Mira a 51% da largura e 45% da altura.');
    teclar('Enter', { repeat: true });
    expect(marcados).toEqual([]);
    teclar('Enter');
    teclar(' ');
    expect(marcados).toEqual([
      { x: 0.51, y: 0.45 },
      { x: 0.51, y: 0.45 },
    ]);
  });

  it('remarcando, a mira parte do ponto atual e não passa da borda', () => {
    montar({ x: 0.99, y: 0 });
    carregar();
    teclar('ArrowRight', { shiftKey: true });
    teclar('ArrowUp');
    teclar('Enter');
    expect(marcados).toEqual([{ x: 1, y: 0 }]);
  });

  it('antes de a imagem chegar não marca; fechar o diálogo (Esc) avisa', () => {
    montar();
    teclar('Enter');
    expect(marcados).toEqual([]);
    raiz().querySelector('dialog')!.dispatchEvent(new Event('close'));
    expect(fechamentos).toBe(1);
  });
});
