import { Component, effect, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { Icone } from '../icone/icone.component';
import { Tooltip } from '../tooltip/tooltip.directive';
import { Botao } from '../ui/botao/botao.component';
import { BotaoIcone } from '../ui/botao-icone/botao-icone.component';
import { Modal } from '../ui/modal/modal.component';
import { BaseTema, TemaService } from '../../core/services/tema.service';

/**
 * Onde o gatilho está montado — só muda a **forma** do botão, nunca o painel:
 * `topbar` = botão secundário da barra; `menu` = linha do dropdown de perfil (usada no mobile,
 * onde o tema mora dentro do menu para liberar largura da topbar); `parede` = botão neutro sobre a
 * parede do login, que não tem barra.
 */
export type VarianteGatilhoTema = 'topbar' | 'menu' | 'parede';

/**
 * Painel de configurações de tema (m1-13): o gatilho (engrenagem) na topbar abre um painel que
 * troca **base clara/escura**, **preset de accent** e um **accent custom** via color picker com
 * **trava de contraste**. Toda a lógica de tema (aplicar, travar, persistir) vive no
 * `TemaService`; este componente só orquestra a UI e consome os tokens do tema (nenhum hex/
 * fonte/raio solto — proibição #29).
 *
 * O painel é o primitivo `app-modal` (ui-21 — antes uma segunda implementação de modal,
 * `.config-modal`, mantida em paralelo ao `app-modal` já existente). `[fechavelPeloFundo]="false"`
 * preserva a mesma decisão de acessibilidade de sempre: fecha só por botão ou `Escape` (o que o
 * `<dialog>` nativo já faz sozinho), nunca por clique-fora.
 */
@Component({
  selector: 'app-configuracoes-tema',
  imports: [ReactiveFormsModule, Icone, Tooltip, Botao, BotaoIcone, Modal],
  templateUrl: './configuracoes-tema.component.html',
  styleUrl: './configuracoes-tema.component.scss',
})
export class ConfiguracoesTema {
  protected readonly tema = inject(TemaService);

  /** Forma do gatilho (o painel é o mesmo nas duas): botão da topbar ou linha do menu de perfil. */
  readonly variante = input<VarianteGatilhoTema>('topbar');

  /** Se o painel está aberto. */
  protected readonly aberto = signal(false);

  /** `true` quando a última cor escolhida no picker foi bloqueada pela trava de contraste. */
  protected readonly contrasteBloqueado = signal(false);

  /** Cor do color picker (`<input type="color">`) via Reactive Forms — sem `ngModel`. */
  protected readonly corCustom = new FormControl<string>(this.tema.accentEfetivo(), {
    nonNullable: true,
  });

  constructor() {
    // Sincroniza o picker com o accent efetivo (troca de preset/base pode alterá-lo).
    effect(() => {
      const accent = this.tema.accentEfetivo();
      if (this.corCustom.value !== accent) {
        this.corCustom.setValue(accent, { emitEvent: false });
      }
    });

    this.corCustom.valueChanges.subscribe((cor) => {
      const aplicado = this.tema.definirAccentCustom(cor);
      this.contrasteBloqueado.set(!aplicado);
    });
  }

  protected abrir(): void {
    this.contrasteBloqueado.set(false);
    this.aberto.set(true);
  }

  protected fechar(): void {
    this.aberto.set(false);
  }

  protected selecionarBase(base: BaseTema): void {
    this.contrasteBloqueado.set(false);
    this.tema.definirBase(base);
  }

  protected selecionarPreset(id: string): void {
    this.contrasteBloqueado.set(false);
    this.tema.selecionarPreset(id);
  }

  /** Salva a cor atual do picker como o slot custom re-selecionável (m1-16). */
  protected salvarCor(): void {
    this.contrasteBloqueado.set(false);
    this.tema.salvarAccentCustom(this.corCustom.value);
  }

  /** Re-seleciona o slot custom salvo (m1-16). */
  protected selecionarSalvo(): void {
    this.contrasteBloqueado.set(false);
    this.tema.selecionarAccentSalvo();
  }

  /** Remove o slot custom salvo. */
  protected removerSalvo(): void {
    this.contrasteBloqueado.set(false);
    this.tema.removerAccentCustom();
  }
}
