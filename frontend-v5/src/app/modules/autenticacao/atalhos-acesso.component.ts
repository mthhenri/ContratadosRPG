import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ConfiguracoesTema } from '../../shared/configuracoes-tema/configuracoes-tema.component';
import { Icone } from '../../shared/icone/icone.component';
import { Botao } from '../../shared/ui/botao/botao.component';

/** O que dá para usar antes de entrar. Fica embaixo da placa, porque estas telas não têm barra. */
@Component({
  selector: 'app-atalhos-acesso',
  imports: [RouterLink, ConfiguracoesTema, Icone, Botao],
  template: `
    <app-configuracoes-tema variante="parede" />
    <a
      app-botao
      class="atalhos__novidades"
      variante="secundario"
      tamanho="pequeno"
      [fluido]="true"
      routerLink="/patchnotes"
    >
      <app-icone nome="info" /> Novidades
    </a>
  `,
  styles: `
    @use 'tema/parede' as parede;

    :host {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-8);
    }

    .atalhos__novidades {
      @include parede.botao;
    }
  `,
})
export class AtalhosAcesso {}
