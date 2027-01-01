import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { ConfirmarClique } from './confirmar-clique.directive';

@Component({
    imports: [ConfirmarClique],
    template: `
        <button
            type="button"
            appConfirmarClique
            #certeza="confirmarClique"
            [direto]="direto()"
            (confirmado)="confirmados = confirmados + 1"
        >
            {{ certeza.armado() ? 'Tem certeza?' : 'Tirar' }}
        </button>
    `,
})
class Hospedeiro {
    readonly direto = signal(false);
    confirmados = 0;
}

describe('ConfirmarClique', () => {
    function montar() {
        const fixture = TestBed.createComponent(Hospedeiro);
        fixture.detectChanges();
        const botao = (fixture.nativeElement as HTMLElement).querySelector('button')!;
        const clicar = (detail = 1) => {
            botao.dispatchEvent(new MouseEvent('click', { detail }));
            fixture.detectChanges();
        };
        return { fixture, botao, clicar, hospedeiro: fixture.componentInstance };
    }

    it('pede o segundo clique antes de confirmar', () => {
        const { botao, clicar, hospedeiro } = montar();
        clicar();

        expect(botao.textContent?.trim()).toBe('Tem certeza?');
        expect(hospedeiro.confirmados).toBe(0);

        clicar();

        expect(hospedeiro.confirmados).toBe(1);
        expect(botao.textContent?.trim()).toBe('Tirar');
    });

    it('não confirma no segundo clique de um duplo clique', () => {
        const { clicar, hospedeiro } = montar();
        clicar(1);
        clicar(2);

        expect(hospedeiro.confirmados).toBe(0);
    });

    it('desiste ao sair do botão e no Esc', () => {
        const { fixture, botao, clicar, hospedeiro } = montar();
        clicar();
        botao.dispatchEvent(new FocusEvent('blur'));
        clicar();
        botao.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        fixture.detectChanges();

        expect(botao.textContent?.trim()).toBe('Tirar');
        expect(hospedeiro.confirmados).toBe(0);
    });

    it('com direto, confirma de primeira', () => {
        const { fixture, clicar, hospedeiro } = montar();
        hospedeiro.direto.set(true);
        fixture.detectChanges();
        clicar();

        expect(hospedeiro.confirmados).toBe(1);
    });
});
