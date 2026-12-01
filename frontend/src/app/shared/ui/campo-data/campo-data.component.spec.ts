import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { describe, expect, it } from 'vitest';

import { CampoData, exibicaoParaIso, isoParaExibicao, mascararData } from './campo-data.component';

@Component({
  imports: [ReactiveFormsModule, CampoData],
  template: `<app-campo-data rotulo="Início" [obrigatorio]="true" [formControl]="controle" />`,
})
class Hospedeiro {
  readonly controle = new FormControl('', { nonNullable: true });
}

describe('funções do campo de data', () => {
  it('máscara: só dígitos, até 8, barras nos lugares', () => {
    expect(mascararData('1')).toBe('1');
    expect(mascararData('123')).toBe('12/3');
    expect(mascararData('1203')).toBe('12/03');
    expect(mascararData('12032026999')).toBe('12/03/2026');
    expect(mascararData('ab12/03x')).toBe('12/03');
  });

  it('converte nos dois sentidos e rejeita data inexistente', () => {
    expect(isoParaExibicao('2026-03-08')).toBe('08/03/2026');
    expect(isoParaExibicao('')).toBe('');
    expect(isoParaExibicao('lixo')).toBe('');
    expect(exibicaoParaIso('08/03/2026')).toBe('2026-03-08');
    expect(exibicaoParaIso('29/02/2027')).toBeNull();
    expect(exibicaoParaIso('31/04/2026')).toBeNull();
    expect(exibicaoParaIso('8/3/2026')).toBeNull();
  });
});

describe('CampoData', () => {
  function montar() {
    const fixture = TestBed.createComponent(Hospedeiro);
    fixture.detectChanges();
    const raiz = fixture.nativeElement as HTMLElement;
    const entrada = raiz.querySelector('input') as HTMLInputElement;
    const digitar = (texto: string): void => {
      entrada.value = texto;
      entrada.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    return { fixture, raiz, entrada, digitar, controle: fixture.componentInstance.controle };
  }

  it('mostra o valor do formulário como dd/mm/aaaa', () => {
    const { fixture, entrada, controle } = montar();
    controle.setValue('2026-03-08');
    fixture.detectChanges();
    expect(entrada.value).toBe('08/03/2026');
  });

  it('digitar só números aplica a máscara e devolve a data pura ao formulário', () => {
    const { entrada, digitar, controle } = montar();
    digitar('12032026');
    expect(entrada.value).toBe('12/03/2026');
    expect(controle.value).toBe('2026-03-12');
  });

  it('incompleto devolve vazio e completo inexistente mostra o erro', () => {
    const { raiz, digitar, controle } = montar();
    digitar('1203');
    expect(controle.value).toBe('');
    expect(raiz.textContent).not.toContain('Data inválida.');
    digitar('30022026');
    expect(controle.value).toBe('');
    expect(raiz.textContent).toContain('Data inválida.');
  });

  it('marca o campo como obrigatório e usa teclado numérico', () => {
    const { entrada } = montar();
    expect(entrada.required).toBe(true);
    expect(entrada.inputMode).toBe('numeric');
    expect(entrada.placeholder).toBe('dd/mm/aaaa');
  });
});
