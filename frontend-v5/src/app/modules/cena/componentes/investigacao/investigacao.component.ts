import {
  Component, computed, effect, inject, input, output, signal, untracked, viewChild,
} from "@angular/core";
import type { CampanhaMembroResumoDto } from "@contratados-rpg/shared/dtos/campanha";
import type { CenaDocumentoResumoDto } from "@contratados-rpg/shared/dtos/cena";
import type { RolagemResumoDto } from "@contratados-rpg/shared/dtos/rolagem";
import { TipoCampanhaMembroPapelEnum, TipoQuadroEnum } from "@contratados-rpg/shared/enums";

import { SessaoService } from "../../../../core/services/sessao.service";
import { NotificacaoService } from "../../../../shared/ui/notificacao/notificacao.service";
import type { AgenteDaCampanha } from "../../../campanha/agentes-da-campanha";
import {
  QuadroTela,
} from "../../../quadro/componentes/quadro-tela/quadro-tela.component";
import { QuadroStore } from "../../../quadro/quadro.store";
import { DocumentosDaCena } from "../../documentos-da-cena";
import { LayoutInvestigacao } from "../../layout-investigacao";
import {
  CascaInvestigacao,
} from "../casca-investigacao/casca-investigacao.component";
import { DocumentosCena } from "../documentos-cena/documentos-cena.component";
import { JanelaAnexar } from "../janela-anexar/janela-anexar.component";
import { MesaInvestigacao } from "../mesa-investigacao/mesa-investigacao.component";
import { Palco } from "../palco/palco.component";

/**
 * A cena de Investigação: os documentos que o Mestre trouxe, o quadro, o que está no palco e a mesa.
 * Quem só assiste e o Mestre numa prévia leem pelo caminho que nunca traz o que está oculto.
 */
@Component({
  selector: "app-investigacao",
  imports: [CascaInvestigacao, DocumentosCena, JanelaAnexar, MesaInvestigacao, Palco, QuadroTela],
  providers: [DocumentosDaCena, LayoutInvestigacao, QuadroStore],
  templateUrl: "./investigacao.component.html",
  styles: `
    :host {
      display: flex;
      flex: 1;
      min-width: 0;
      min-height: 0;
    }

    .investigacao__quadro {
      flex: 1;
      min-height: 0;
    }
  `,
})
export class Investigacao {
  protected readonly estado = inject(DocumentosDaCena);
  protected readonly layout = inject(LayoutInvestigacao);
  private readonly quadro = inject(QuadroStore);
  private readonly notificacoes = inject(NotificacaoService);

  readonly campanhaId = input.required<number>();
  readonly cenaId = input.required<number>();
  readonly papel = input.required<TipoCampanhaMembroPapelEnum>();
  /** O jogador cuja visão o Mestre confere. */
  readonly usuarioAlvoId = input<number | null>(null);
  /** Já acabou: fica só para ler. */
  readonly encerrada = input(false);
  readonly membros = input<readonly CampanhaMembroResumoDto[]>([]);
  readonly agentes = input.required<readonly AgenteDaCampanha[]>();
  readonly rolagens = input.required<readonly RolagemResumoDto[]>();
  readonly carregandoRolagens = input(false);
  readonly temMais = input(false);
  readonly carregandoMais = input(false);
  readonly fichaAberta = input<number | null>(null);
  readonly abriuFicha = output<number>();
  readonly carregarMais = output<void>();

  protected readonly ehMestre = computed(() =>
    this.papel() === TipoCampanhaMembroPapelEnum.MESTRE);
  protected readonly soAssiste = computed(() =>
    this.papel() === TipoCampanhaMembroPapelEnum.ESPECTADOR);
  protected readonly podeMudar = computed(() => this.ehMestre() && !this.encerrada());
  protected readonly titulo = computed(() =>
    (this.ehMestre() ? "Biblioteca da cena" : "Revelado pelo Mestre"));

  protected readonly anexando = signal(false);
  protected readonly prender = signal<number | null>(null);
  protected readonly mostrar = signal<number | null>(null);
  protected readonly noQuadro = computed<ReadonlySet<number>>(() => new Set(
    (this.quadro.quadroCarregado(TipoQuadroEnum.JOGADOR)?.lugares ?? [])
      .flatMap(({ documento }) => (documento ? [documento.id] : [])),
  ));
  private readonly casca = viewChild.required(CascaInvestigacao);

  constructor() {
    const usuarioId = inject(SessaoService).usuario()?.id ?? 0;
    effect(() => {
      const [campanhaId, cenaId, assistindo] = [this.campanhaId(), this.cenaId(), this.soAssiste()];
      untracked(() => this.estado.abrir({ campanhaId, cenaId, assistindo }));
    });
    effect(() => {
      const [campanhaId, papel, alvo] = [this.campanhaId(), this.papel(), this.usuarioAlvoId()];
      untracked(() => this.quadro.iniciar({
        campanhaId, leitor: { usuarioId, papel },
        rotaEspectador: this.soAssiste() && alvo === null,
        ...(alvo === null ? {} : { previaUsuarioAlvoId: alvo }),
      }));
    });
  }

  protected prenderNoQuadro(documentoId: number): void {
    this.prender.set(documentoId);
    this.casca().mostrarQuadro();
  }

  protected mostrarNoQuadro(documentoId: number): void {
    this.mostrar.set(documentoId);
    this.casca().mostrarQuadro();
  }

  protected revelarNoQuadro({ documentoId, titulo }: CenaDocumentoResumoDto): void {
    this.quadro.revelarNoQuadro(documentoId).subscribe({
      next: () => this.notificacoes.notificar({
        severidade: "sucesso", resumo: `“${titulo}” está no quadro dos jogadores.`,
      }),
      error: () => undefined,
    });
  }
}
