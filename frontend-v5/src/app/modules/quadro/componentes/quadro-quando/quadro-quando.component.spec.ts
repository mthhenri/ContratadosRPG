import { TestBed } from '@angular/core/testing';

import { QuadroQuando } from './quadro-quando.component';

describe('QuadroQuando', () => {
  function montar() {
    const fixture = TestBed.createComponent(QuadroQuando);
    fixture.detectChanges();
    const elemento = fixture.nativeElement as HTMLElement;
    const confirmar = vi.fn();
    fixture.componentInstance.confirmar.subscribe(confirmar);
    const digitar = (classe: string, valor: string) => {
      const campo = elemento.querySelector<HTMLInputElement>(classe)!;
      campo.value = valor;
      campo.dispatchEvent(new Event('input'));
    };
    const gravar = () => {
      elemento.querySelector<HTMLButtonElement>('.quadro-quando__gravar')!.click();
      fixture.detectChanges();
    };
    return { elemento, confirmar, digitar, gravar };
  }

  it('aceita só a data (com ou sem ano), só a hora ou as duas, e recusa o resto', () => {
    const { elemento, confirmar, digitar, gravar } = montar();
    gravar();
    expect(confirmar).not.toHaveBeenCalled();
    digitar('.quadro-quando__hora', '25');
    gravar();
    expect(confirmar).not.toHaveBeenCalled();
    expect(elemento.querySelector('[role="alert"]')).not.toBeNull();

    digitar('.quadro-quando__hora', '12');
    gravar();
    expect(confirmar).toHaveBeenLastCalledWith({ data: null, hora: '12:00' });

    digitar('.quadro-quando__data', '30022026');
    gravar();
    expect(confirmar).toHaveBeenCalledTimes(1);

    digitar('.quadro-quando__data', '06022026');
    digitar('.quadro-quando__hora', '0317');
    gravar();
    expect(confirmar).toHaveBeenLastCalledWith({ data: '2026-02-06', hora: '03:17' });

    digitar('.quadro-quando__data', '0602');
    digitar('.quadro-quando__hora', '');
    gravar();
    expect(confirmar).toHaveBeenLastCalledWith({ data: '--02-06', hora: null });
  });
});
