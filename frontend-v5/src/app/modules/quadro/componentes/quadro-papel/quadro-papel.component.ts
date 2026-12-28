import { Component, computed, inject, input, output, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

import type { QuadroCategoriaDto, QuadroLugarDto } from '@contratados-rpg/shared/dtos/quadro';

import { formatarQuadroQuando } from '@contratados-rpg/shared/validators';

import { Icone } from '../../../../shared/icone/icone.component';
import { renderizarMarkdownSeguro } from '../../../../shared/markdown/markdown-seguro';
import { assinaturaDoLugar, formaDoLugar, tituloDoLugar } from '../../quadro-apresentacao';

/** Altura, em unidades do quadro, além da qual a foto estreita em vez de crescer. */
const ALTURA_MAXIMA_DA_FOTO = 480;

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
  /** O mestre acabou de revelar este documento no quadro (`quadro-08`). */
  readonly chegou = input(false);
  /** "Só você vê" / "Privado"; `null` no item compartilhado. */
  readonly seloPrivado = input<string | null>(null);
  /** No quadro do mestre, item que nasceu entre os jogadores. */
  readonly dosJogadores = input(false);
  /** A foto chegou (ou falhou): quem mede a imagem mede de novo. */
  readonly imagemCarregada = output<void>();

  /** Largura em que a foto atinge a altura máxima; `null` até ela chegar. */
  protected readonly larguraMaximaDaImagem = signal<number | null>(null);

  protected aoCarregarImagem(evento: Event): void {
    const { naturalWidth, naturalHeight } = evento.target as HTMLImageElement;
    this.larguraMaximaDaImagem.set(
      naturalHeight > 0 ? Math.round((ALTURA_MAXIMA_DA_FOTO * naturalWidth) / naturalHeight) : null,
    );
    this.imagemCarregada.emit();
  }

  protected readonly forma = computed(() => formaDoLugar(this.lugar()));
  protected readonly titulo = computed(() => tituloDoLugar(this.lugar()));
  protected readonly quando = computed(() => {
    const quando = this.lugar().quando;
    return quando ? formatarQuadroQuando(quando) : null;
  });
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
