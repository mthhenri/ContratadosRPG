import { Component, afterNextRender, computed, inject, input, output, signal, viewChild, Injector } from '@angular/core';

import type { CenaDocumentoResumoDto } from '@contratados-rpg/shared/dtos/cena';
import { TipoDocumentoEnum } from '@contratados-rpg/shared/enums';

import { BotaoIcone } from '../../../../shared/ui/botao-icone/botao-icone.component';
import { Icone } from '../../../../shared/icone/icone.component';
import { Botao } from '../../../../shared/ui/botao/botao.component';
import { Chip } from '../../../../shared/ui/chip/chip.component';
import { Esqueleto } from '../../../../shared/ui/esqueleto/esqueleto.component';
import { EstadoVazio } from '../../../../shared/ui/estado-vazio/estado-vazio.component';
import { MenuAcoes, type MenuAcoesItem } from '../../../../shared/ui/menu-acoes/menu-acoes.component';

/**
 * A coluna "Documentos da cena" da cena de Investigação (`quadro-07`). O mestre vê todos, com o
 * estado de cada um (Oculto, Revelado, No palco) e as ações Apresentar, Tirar do palco e Quadro; o
 * jogador vê só o revelado, com "Quadro". Só apresenta: as chamadas são do host.
 */
@Component({
  selector: 'app-cena-documentos-coluna',
  imports: [Botao, BotaoIcone, Chip, Esqueleto, EstadoVazio, Icone, MenuAcoes],
  templateUrl: './cena-documentos-coluna.component.html',
  styleUrl: './cena-documentos-coluna.component.scss',
})
export class CenaDocumentosColuna {
  readonly documentos = input.required<readonly CenaDocumentoResumoDto[]>();
  readonly carregando = input(false);
  /** A lista não carregou: mostra o aviso com "Tentar novamente". */
  readonly falha = input(false);
  /** O mestre apresenta, tira do palco, anexa, remove e reordena; quem só lê, não. */
  readonly ehMestre = input(false);
  /** Cena encerrada (ou prévia): nada muda. */
  readonly somenteLeitura = input(false);
  /** Uma operação em andamento — desabilita as ações. */
  readonly ocupado = input(false);
  /** O jogador e o mestre prendem no quadro; a prévia e o espectador não. */
  readonly podePrender = input(true);
  /** Mostra o botão de recolher a coluna (modo largo, onde a tela permite). */
  readonly recolhivel = input(false);
  readonly recolher = output<void>();

  readonly apresentar = output<CenaDocumentoResumoDto>();
  readonly tirar = output<void>();
  readonly prender = output<CenaDocumentoResumoDto>();
  /** Documentos que já estão no quadro dos jogadores: a ação do ⋯ vira "Mostrar". */
  readonly noQuadroJogadores = input<ReadonlySet<number>>(new Set());
  readonly revelarNoQuadro = output<CenaDocumentoResumoDto>();
  readonly mostrarNoQuadro = output<CenaDocumentoResumoDto>();
  readonly anexar = output<void>();
  readonly tentarNovamente = output<void>();
  readonly remover = output<CenaDocumentoResumoDto>();
  readonly mover = output<{ readonly documento: CenaDocumentoResumoDto; readonly deslocamento: -1 | 1 }>();

  protected readonly TipoDocumento = TipoDocumentoEnum;
  protected readonly titulo = computed(() =>
    this.ehMestre() ? 'Biblioteca da cena' : 'Revelado pelo mestre',
  );
  protected readonly podeEditar = computed(() => this.ehMestre() && !this.somenteLeitura());

  private readonly injetor = inject(Injector);
  private readonly menu = viewChild<MenuAcoes>('menu');
  /** O documento cujo menu (⋯) está aberto — um menu só serve a lista inteira. */
  protected readonly documentoDoMenu = signal<CenaDocumentoResumoDto | null>(null);

  protected readonly itensMenuAtual = computed<readonly MenuAcoesItem[]>(() => {
    const atual = this.documentoDoMenu();
    const lista = this.documentos();
    const indice = atual ? lista.findIndex((item) => item.documentoId === atual.documentoId) : -1;
    return this.itensMenu(indice);
  });

  protected abrirMenu(documento: CenaDocumentoResumoDto, evento: Event): void {
    const gatilho = (evento.currentTarget as HTMLElement).getBoundingClientRect();
    this.documentoDoMenu.set(documento);
    afterNextRender(() => this.menu()?.abrirContextual(gatilho.right, gatilho.bottom), {
      injector: this.injetor,
    });
  }

  protected escolherDoMenu(id: string): void {
    const documento = this.documentoDoMenu();
    if (documento) this.aoEscolherAcao(documento, id);
  }

  protected itensMenu(indice: number): readonly MenuAcoesItem[] {
    const total = this.documentos().length;
    const atual = this.documentos()[indice];
    const jaNoQuadro = !!atual && this.noQuadroJogadores().has(atual.documentoId);
    return [
      { id: 'subir', rotulo: 'Subir na ordem', desabilitado: indice === 0 || this.ocupado() },
      { id: 'descer', rotulo: 'Descer na ordem', desabilitado: indice === total - 1 || this.ocupado() },
      jaNoQuadro
        ? { id: 'mostrar-no-quadro', rotulo: 'Mostrar no quadro dos jogadores' }
        : { id: 'revelar-no-quadro', rotulo: 'Revelar no quadro', desabilitado: this.ocupado() },
      { id: 'remover', rotulo: 'Remover da cena', perigo: true, desabilitado: this.ocupado() },
    ];
  }

  protected aoEscolherAcao(documento: CenaDocumentoResumoDto, id: string): void {
    if (id === 'revelar-no-quadro') this.revelarNoQuadro.emit(documento);
    else if (id === 'mostrar-no-quadro') this.mostrarNoQuadro.emit(documento);
    else if (id === 'subir') this.mover.emit({ documento, deslocamento: -1 });
    else if (id === 'descer') this.mover.emit({ documento, deslocamento: 1 });
    else if (id === 'remover') this.remover.emit(documento);
  }
}
