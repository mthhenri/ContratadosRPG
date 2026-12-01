import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { SeletorCor } from './seletor-cor.component';

@Component({
  imports: [SeletorCor, ReactiveFormsModule],
  template: `<app-seletor-cor rotulo="Cor" dica="Escolha uma cor" [formControl]="controle" />`,
})
class Hospedeiro {
  readonly controle = new FormControl<string | null>('#AABBCC');
}

describe('SeletorCor', () => {
  function montar() {
    TestBed.configureTestingModule({ imports: [Hospedeiro] });
    const fixture = TestBed.createComponent(Hospedeiro);
    fixture.detectChanges();
    const raiz = fixture.nativeElement as HTMLElement;
    return {
      fixture,
      controle: fixture.componentInstance.controle,
      entrada: raiz.querySelector('input.seletor-cor__entrada') as HTMLInputElement,
      raiz,
    };
  }

  it('mostra rótulo, dica e o valor em minúsculas, com o controle nativo filho do label', () => {
    const { raiz, entrada } = montar();
    expect(raiz.querySelector('.seletor-cor__rotulo')?.textContent).toContain('Cor');
    expect(raiz.querySelector('.seletor-cor__dica')?.textContent).toContain('Escolha uma cor');
    expect(raiz.querySelector('.seletor-cor__valor')?.textContent).toContain('#aabbcc');
    expect(entrada.type).toBe('color');
    expect(entrada.parentElement?.parentElement?.tagName).toBe('LABEL');
  });

  it('escrever no formulário atualiza o controle; valor inválido vira "sem cor"', () => {
    const { fixture, controle, entrada, raiz } = montar();
    controle.setValue('#112233');
    fixture.detectChanges();
    expect(entrada.value).toBe('#112233');
    controle.setValue('azul');
    fixture.detectChanges();
    expect(raiz.querySelector('.seletor-cor__valor')?.textContent).toContain('sem cor');
  });

  it('escolher uma cor emite #rrggbb minúsculo para o formulário', () => {
    const { fixture, controle, entrada } = montar();
    entrada.value = '#ff8800';
    entrada.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(controle.value).toBe('#ff8800');
  });

  it('desabilitar pelo formulário trava o controle', () => {
    const { fixture, controle, entrada, raiz } = montar();
    controle.disable();
    fixture.detectChanges();
    expect(entrada.disabled).toBe(true);
    expect(raiz.querySelector('.seletor-cor--desabilitado')).not.toBeNull();
  });
});
