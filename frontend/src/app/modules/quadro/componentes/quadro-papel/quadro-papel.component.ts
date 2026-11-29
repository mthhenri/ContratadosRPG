import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

import type { QuadroCategoriaDto, QuadroLugarDto } from '@contratados-rpg/shared/dtos/quadro';

import { Icone } from '../../../../shared/icone/icone.component';
import { renderizarMarkdownSeguro } from '../../../../shared/markdown/markdown-seguro';
import { assinaturaDoLugar, formaDoLugar, tituloDoLugar } from '../../quadro-apresentacao';

/**
 * O que está escrito num papel preso (`quadro-02`): nota na cor da categoria, documento claro,
 * foto em polaroide ou folha de página, com os selos no topo. A posição, a seleção e o foco são do
 * mural, no elemento que hospeda este componente.
 */
@Component({
  selector: 'app-quadro-papel',
  imports: [Icone],
  templateUrl: './quadro-papel.component.html',
  styleUrl: './quadro-papel.component.scss',
})
export class QuadroPapel {
  private readonly sanitizer = inject(DomSanitizer);

  readonly lugar = input.required<QuadroLugarDto>();
  readonly categoria = input<QuadroCategoriaDto | null>(null);
  /** Mestre no quadro dos jogadores: item preso depois da última leitura. */
  readonly nova = input(false);
  /** "Só você vê" / "Privado"; `null` no item compartilhado. */
  readonly seloPrivado = input<string | null>(null);
  /** No quadro do mestre, item que nasceu entre os jogadores. */
  readonly dosJogadores = input(false);

  protected readonly forma = computed(() => formaDoLugar(this.lugar()));
  protected readonly titulo = computed(() => tituloDoLugar(this.lugar()));
  protected readonly assinatura = computed(() => assinaturaDoLugar(this.lugar()));

  /** Texto em Markdown simples; links viram texto — o papel inteiro é um alvo só. */
  protected readonly corpo = computed(() => {
    const lugar = this.lugar();
    const markdown =
      lugar.nota?.conteudoMarkdown ??
      lugar.pagina?.conteudoMarkdown ??
      lugar.documento?.trecho ??
      '';
    if (!markdown.trim()) return '';
    return renderizarMarkdownSeguro(markdown, this.sanitizer).replace(/<\/?a\b[^>]*>/g, '');
  });
}
