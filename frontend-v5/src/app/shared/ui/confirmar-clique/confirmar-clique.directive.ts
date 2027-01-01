import { DestroyRef, Directive, booleanAttribute, inject, input, output, signal } from '@angular/core';

/** Quanto o botão espera o segundo clique antes de voltar ao que era. */
const ESPERA_MS = 4000;

/**
 * Remoção em dois cliques: o primeiro arma o botão, e o consumidor troca o conteúdo por
 * "Tem certeza?"; o segundo confirma. Sair do botão, Esc ou a espera desarmam.
 */
@Directive({
    selector: 'button[appConfirmarClique]',
    exportAs: 'confirmarClique',
    host: {
        '[class.confirmar--armado]': 'armado()',
        '(click)': 'clicar($event)',
        '(blur)': 'desarmar()',
        '(keydown.escape)': 'cancelar($event)',
    },
})
export class ConfirmarClique {
    /** O clique vale de primeira: para quem já abre uma janela que pergunta. */
    readonly direto = input(false, { transform: booleanAttribute });
    readonly confirmado = output<void>();

    private readonly _armado = signal(false);
    readonly armado = this._armado.asReadonly();
    private espera: ReturnType<typeof setTimeout> | undefined;

    constructor() {
        inject(DestroyRef).onDestroy(() => clearTimeout(this.espera));
    }

    protected clicar(evento: MouseEvent): void {
        if (this.direto()) {
            this.confirmado.emit();
            return;
        }
        if (!this.armado()) {
            this._armado.set(true);
            this.espera = setTimeout(() => this.desarmar(), ESPERA_MS);
            return;
        }
        // O segundo clique de um duplo clique não confirma: ninguém leu a pergunta ainda.
        if (evento.detail > 1) return;
        this.desarmar();
        this.confirmado.emit();
    }

    protected desarmar(): void {
        clearTimeout(this.espera);
        this._armado.set(false);
    }

    /** Armado, o Esc só desiste da remoção, sem fechar a janela em volta. */
    protected cancelar(evento: Event): void {
        if (!this.armado()) return;
        // `preventDefault` é o que impede o `<dialog>` de fechar com este Esc.
        evento.preventDefault();
        evento.stopPropagation();
        this.desarmar();
    }
}
