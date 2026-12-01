import { Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, filter, merge } from 'rxjs';

import type { CampanhaMembroResumoDto } from '@contratados-rpg/shared/dtos/campanha';
import type { CenaDocumentoResumoDto } from '@contratados-rpg/shared/dtos/cena';
import type { DocumentoRecuperadoDto } from '@contratados-rpg/shared/dtos/documento';
import { TipoCampanhaMembroPapelEnum } from '@contratados-rpg/shared/enums';

import { SessaoService } from '../../../../core/services/sessao.service';
import { TempoRealService } from '../../../../core/services/tempo-real.service';
import { CampanhaProjecaoService } from '../../../campanha/campanha-projecao.service';
import { QuadroTela } from '../../../quadro/componentes/quadro-tela/quadro-tela.component';
import { QuadroStore } from '../../../quadro/quadro.store';
import { CenaDocumentosColuna } from '../cena-documentos-coluna/cena-documentos-coluna.component';
import { CenaInvestigacaoLayout } from '../cena-investigacao/cena-investigacao-layout.service';
import { CenaInvestigacao } from '../cena-investigacao/cena-investigacao.component';
import { CenaPalco } from '../cena-palco/cena-palco.component';

/**
 * A Investigação em **só leitura** (`quadro-07`): a mesma casca do mestre e do jogador, para quem
 * não age — o espectador e a prévia do mestre. Os documentos e a leitura vêm da projeção do
 * espectador (só o que foi revelado, nunca o foco do mestre); o quadro é o dos jogadores. Na prévia
 * (`usuarioAlvoId`) o quadro é o recorte daquele jogador, com os privados dele.
 *
 * A coluna da direita é do host (agentes e rolagens diferem entre o espectador e a prévia) e entra
 * pelo encaixe `[cenaDireita]`.
 */
@Component({
  selector: 'app-cena-investigacao-leitura',
  imports: [CenaDocumentosColuna, CenaInvestigacao, CenaPalco, QuadroTela],
  templateUrl: './cena-investigacao-leitura.component.html',
  styleUrl: './cena-investigacao-leitura.component.scss',
  providers: [QuadroStore],
})
export class CenaInvestigacaoLeitura {
  readonly campanhaId = input.required<number>();
  readonly cenaId = input.required<number>();
  readonly membros = input<readonly CampanhaMembroResumoDto[]>([]);
  /** Prévia do mestre: o jogador cujo recorte o quadro mostra. */
  readonly usuarioAlvoId = input<number | null>(null);
  readonly rotuloDireita = input('Agentes e rolagens');

  /** Só a tela do espectador provê; na prévia nada recolhe. */
  protected readonly layout = inject(CenaInvestigacaoLayout, { optional: true });
  private readonly projecao = inject(CampanhaProjecaoService);
  private readonly tempoReal = inject(TempoRealService);
  private readonly sessao = inject(SessaoService);
  private readonly quadroStore = inject(QuadroStore);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly documentos = signal<readonly CenaDocumentoResumoDto[]>([]);
  protected readonly carregando = signal(true);
  protected readonly falhaLista = signal(false);
  protected readonly documentoPalco = signal<DocumentoRecuperadoDto | null>(null);
  protected readonly carregandoPalco = signal(false);
  protected readonly erroPalco = signal(false);
  protected readonly noPalco = computed(() => this.documentos().find((item) => item.noPalco) ?? null);

  private cargaLista?: Subscription;
  private cargaPalco?: Subscription;
  private geracaoLista = 0;
  private geracaoPalco = 0;

  constructor() {
    effect(() => {
      const campanhaId = this.campanhaId();
      const alvo = this.usuarioAlvoId();
      untracked(() => {
        this.quadroStore.iniciar({
          campanhaId,
          leitor: {
            usuarioId: this.sessao.usuario()?.id ?? 0,
            papel: TipoCampanhaMembroPapelEnum.ESPECTADOR,
          },
          rotaEspectador: alvo === null,
          ...(alvo === null ? {} : { previaUsuarioAlvoId: alvo }),
        });
      });
    });
    effect(() => {
      this.campanhaId();
      this.cenaId();
      untracked(() => this.recarregar());
    });
    effect(() => {
      const idNoPalco = this.noPalco()?.documentoId ?? null;
      untracked(() => this.carregarPalco(idNoPalco));
    });
    merge(
      this.tempoReal.cenaDocumentoAlterado$.pipe(
        filter((evento) => evento.campanhaId === this.campanhaId() && evento.cenaId === this.cenaId()),
      ),
      this.tempoReal.documentoAlterado$.pipe(filter((evento) => evento.campanhaId === this.campanhaId())),
      this.tempoReal.reconexao$,
    )
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.recarregar();
        // O conteúdo do documento no palco pode ter mudado (EDITADO) ou a conexão pode ter caído.
        this.carregarPalco(this.noPalco()?.documentoId ?? null, true);
      });
  }

  protected recarregar(): void {
    const geracao = ++this.geracaoLista;
    this.cargaLista?.unsubscribe();
    this.falhaLista.set(false);
    this.cargaLista = this.projecao
      .listarDocumentosCenaEspectador(this.campanhaId(), this.cenaId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (documentos) => {
          if (geracao !== this.geracaoLista) return;
          this.documentos.set(documentos);
          this.carregando.set(false);
          // Depois de um 403/404 no palco, o mesmo id pode voltar: relê por aqui.
          this.carregarPalco(this.noPalco()?.documentoId ?? null);
        },
        error: () => {
          if (geracao !== this.geracaoLista) return;
          this.documentos.set([]);
          this.carregando.set(false);
          this.falhaLista.set(true);
        },
      });
  }

  protected tentarPalcoDeNovo(): void {
    this.carregarPalco(this.noPalco()?.documentoId ?? null, true);
  }

  private carregarPalco(documentoId: number | null, forcar = false): void {
    if (!forcar && documentoId === (this.documentoPalcoId ?? null)) return;
    this.documentoPalcoId = documentoId;
    const geracao = ++this.geracaoPalco;
    this.cargaPalco?.unsubscribe();
    this.documentoPalco.set(null);
    this.erroPalco.set(false);
    if (documentoId === null) {
      this.carregandoPalco.set(false);
      return;
    }
    this.carregandoPalco.set(true);
    this.cargaPalco = this.projecao
      .recuperarDocumentoCenaEspectador(this.campanhaId(), this.cenaId(), documentoId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (documento) => {
          if (geracao !== this.geracaoPalco) return;
          this.documentoPalco.set(documento);
          this.carregandoPalco.set(false);
        },
        error: (erro: { status?: number }) => {
          if (geracao !== this.geracaoPalco) return;
          this.carregandoPalco.set(false);
          // 403/404: o documento deixou de estar revelado; a lista refeita tira o palco.
          if (erro.status === 403 || erro.status === 404) {
            this.documentoPalcoId = undefined;
            this.recarregar();
          } else {
            this.erroPalco.set(true);
          }
        },
      });
  }

  private documentoPalcoId: number | null | undefined;
}
