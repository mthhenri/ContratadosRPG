import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { AtalhosAcesso } from './atalhos-acesso.component';

describe('AtalhosAcesso', () => {
  let raiz: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [AtalhosAcesso], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(AtalhosAcesso);
    fixture.detectChanges();
    raiz = fixture.nativeElement as HTMLElement;
  });

  it('leva às Novidades', () => {
    expect(raiz.querySelector('a')?.getAttribute('href')).toBe('/patchnotes');
  });

  it('abre o painel de Tema', () => {
    const botao = raiz.querySelector<HTMLButtonElement>('app-configuracoes-tema button')!;
    expect(botao.classList).toContain('config-gatilho-parede');

    botao.click();
    TestBed.tick();

    expect(raiz.querySelector('app-modal')).not.toBeNull();
  });
});
