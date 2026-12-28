import {
  Component,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';

import type {
  DocumentoRecuperadoDto,
  DocumentoResumoDto,
} from '@contratados-rpg/shared/dtos/documento';

import { Icone } from '../../../../shared/icone/icone.component';
import { Tooltip } from '../../../../shared/tooltip/tooltip.directive';
import { NotificacaoService } from '../../../../shared/ui/notificacao/notificacao.service';
import { Botao } from '../../../../shared/ui/botao/botao.component';
import { BotaoIcone } from '../../../../shared/ui/botao-icone/botao-icone.component';
import { MenuAcoes, type MenuAcoesItem } from '../../../../shared/ui/menu-acoes/menu-acoes.component';
import { QuadroService } from '../../../quadro/quadro.service';
import { BibliotecaOrganizacaoStore } from '../../biblioteca-organizacao.store';
import {
  destinosDeMovimento,
  montarArvore,
  movimentoDoDocumento,
  posicaoDoDocumento,
} from '../../documento-arvore';
import type { DocumentoMovimento } from '../lista-documentos/lista-documentos.component';
import { PastaDestinoDialog } from '../pasta-destino-dialog/pasta-destino-dialog.component';

/**
 * As ações do documento aberto (ui-47) — **as mesmas na página e no painel flutuante**, num lugar
 * só: o `BibliotecaCorpo` as desenha no cabeçalho do documento, e quem monta só recebe os eventos.
 *
 * - **Mestre** (`gerir`): Revelar/Ocultar e Editar como botões; no ⋯, Prender no quadro, Mover para
 *   pasta…, Subir, Descer e, por último e em perigo, Remover.
 * - **Jogador** (organização editável, sem `gerir`): o ⋯ com Prender no quadro e Mover para pasta…,
 *   e Subir/Descer quando o documento mora numa pasta (a raiz da mesa segue a ordem de criação).
 *
 * "Prender no quadro" (`quadro-02`) leva ao quadro do papel com o pedido na URL: o quadro prende o
 * documento no meio da vista ou, se ele já está lá, vai até ele.
 * - **Espectador:** nada.
 *
 * Mover entre pastas e a ordem dentro de uma pasta são escritas da organização
 * (`BibliotecaOrganizacaoStore`, provida pelo corpo); a ordem da raiz é de quem monta (`mover`),
 * como nas setas antigas. Com edição aberta, nada aparece: o rodapé da edição traz Cancelar/Salvar.
 */
@Component({
  selector: 'app-documento-acoes',
  imports: [Icone, Tooltip, Botao, BotaoIcone, MenuAcoes, PastaDestinoDialog],
  templateUrl: './documento-acoes.component.html',
  styleUrl: './documento-acoes.component.scss',
  host: { class: 'documento-acoes' },
})
export class DocumentoAcoes {
  private readonly store = inject(BibliotecaOrganizacaoStore, { optional: true });
  private readonly injector = inject(Injector);
  private readonly roteador = inject(Router);

  readonly documento = input.required<DocumentoRecuperadoDto>();
  /** A lista inteira — onde o aberto mora na árvore decide Subir/Descer. */
  readonly documentos = input.required<readonly DocumentoResumoDto[]>();
  /** Os poderes do mestre: revelar, editar, remover. */
  readonly gerir = input(false);
  /** Um `IMAGEM` sem arquivo não pode ser revelado. */
  readonly podeRevelar = input(true);
  /** Ordem manual da raiz — só o mestre. */
  readonly ordenavel = input(false);
  /** Escrita em voo do lado de quem monta. */
  readonly bloqueado = input(false);
  readonly editando = input(false);

  readonly alternarRevelacao = output<void>();
  readonly editar = output<void>();
  readonly remover = output<void>();
  readonly mover = output<DocumentoMovimento>();

  protected readonly menu = viewChild<MenuAcoes>('menu');
  protected readonly movendo = signal(false);
  private readonly quadroService = inject(QuadroService);
  private readonly notificacao = inject(NotificacaoService);
  /** O documento que se sabe estar no quadro dos jogadores. */
  private readonly reveladoNoQuadro = signal<number | null>(null);
  private readonly noQuadroJogadores = computed(
    () => this.documento().revelado && this.reveladoNoQuadro() === this.documento().id,
  );

  private readonly arvore = computed(() =>
    montarArvore(this.store?.organizacao() ?? null, this.documentos()),
  );
  private readonly posicao = computed(() =>
    posicaoDoDocumento(this.arvore(), this.documento().id),
  );
  private readonly editavel = computed(() => this.store?.editavel() ?? false);
  private readonly travado = computed(
    () => this.bloqueado() || (this.store?.emOperacao() ?? false),
  );

  protected readonly itensMenu = computed<readonly MenuAcoesItem[]>(() => {
    const itens: MenuAcoesItem[] = [];
    const posicao = this.posicao();
    const travado = this.travado();
    if (this.gerir() || this.editavel()) {
      itens.push({ id: 'prender', rotulo: 'Prender no quadro' });
    }
    if (this.gerir()) {
      itens.push(
        this.noQuadroJogadores()
          ? { id: 'mostrar-no-quadro', rotulo: 'Mostrar no quadro dos jogadores' }
          : {
              id: 'revelar-no-quadro',
              rotulo: 'Revelar no quadro',
              desabilitado: travado || (!this.documento().revelado && !this.podeRevelar()),
            },
      );
    }
    if (this.editavel() && posicao) {
      itens.push({ id: 'mover', rotulo: 'Mover para pasta…', desabilitado: travado });
    }
    if (posicao && (posicao.pastaMaeId !== null ? this.editavel() : this.ordenavel())) {
      itens.push(
        { id: 'subir', rotulo: 'Subir na lista', desabilitado: travado || posicao.indice === 0 },
        {
          id: 'descer',
          rotulo: 'Descer na lista',
          desabilitado: travado || posicao.indice === posicao.irmaos.length - 1,
        },
      );
    }
    if (this.gerir()) {
      itens.push({
        id: 'remover',
        rotulo: 'Remover',
        perigo: true,
        desabilitado: this.bloqueado(),
      });
    }
    return itens;
  });

  protected readonly destinos = computed(() => destinosDeMovimento(this.arvore(), null));
  protected readonly pastaAtual = computed(() => this.posicao()?.pastaMaeId ?? null);
  protected readonly enviando = computed(() => this.store?.emOperacao() ?? false);

  protected abrirMenu(evento: Event): void {
    const gatilho = (evento.currentTarget as HTMLElement).getBoundingClientRect();
    if (this.gerir()) this.conferirQuadroDosJogadores();
    afterNextRender(() => this.menu()?.abrirContextual(gatilho.right, gatilho.bottom), {
      injector: this.injector,
    });
  }

  protected aoEscolher(acao: string): void {
    switch (acao) {
      case 'prender':
        this.prenderNoQuadro();
        break;
      case 'revelar-no-quadro':
        this.revelarNoQuadro();
        break;
      case 'mostrar-no-quadro':
        this.irAoQuadro({ mostrar: this.documento().id });
        break;
      case 'mover':
        this.movendo.set(true);
        break;
      case 'subir':
        this.moverNaOrdem(-1);
        break;
      case 'descer':
        this.moverNaOrdem(1);
        break;
      case 'remover':
        this.remover.emit();
        break;
    }
  }

  private prenderNoQuadro(): void {
    this.irAoQuadro({ prender: this.documento().id });
  }

  private irAoQuadro(queryParams: { prender: number } | { mostrar: number }): void {
    void this.roteador.navigate(['/campanhas', this.documento().campanhaId, 'quadro'], {
      queryParams,
    });
  }

  private revelarNoQuadro(): void {
    const { id, titulo } = this.documento();
    this.quadroService.revelarDocumento({ documentoId: id }).subscribe(() => {
      this.reveladoNoQuadro.set(id);
      this.notificacao.notificar({
        severidade: 'sucesso',
        resumo: `"${titulo}" está no quadro dos jogadores.`,
      });
    });
  }

  /** Confere, ao abrir o menu, se o documento já está no quadro dos jogadores. */
  private conferirQuadroDosJogadores(): void {
    const { campanhaId, id, revelado } = this.documento();
    // Documento oculto não aparece no quadro dos jogadores para ninguém: não há o que perguntar.
    if (!revelado) return;
    this.quadroService.recuperarQuadroJogadores(campanhaId).subscribe({
      next: (quadro) =>
        this.reveladoNoQuadro.set(
          quadro.lugares.some((lugar) => lugar.documento?.id === id) ? id : null,
        ),
      // O interceptor avisa; a ação continua "Revelar no quadro", que é idempotente.
      error: () => undefined,
    });
  }

  protected confirmarDestino(destinoId: number | null): void {
    this.store?.moverDocumento(this.documento().id, destinoId).subscribe({
      next: () => this.movendo.set(false),
    });
  }

  private moverNaOrdem(deslocamento: -1 | 1): void {
    const movimento = movimentoDoDocumento(this.arvore(), this.documento().id, deslocamento);
    if (!movimento) {
      return;
    }
    if (movimento.tipo === 'raiz') {
      this.mover.emit({
        documento: movimento.documento,
        vizinho: movimento.vizinho,
        deslocamento: movimento.deslocamento,
      });
      return;
    }
    this.store
      ?.moverDocumento(movimento.documentoId, movimento.pastaId, movimento.posicao)
      .subscribe();
  }
}
