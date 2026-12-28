import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, merge } from 'rxjs';

import type { CampanhaMembroResumoDto } from '@contratados-rpg/shared/dtos/campanha';
import type { QuadroPresencaDto } from '@contratados-rpg/shared/dtos/quadro';
import { TipoCampanhaMembroPapelEnum, TipoQuadroEnum } from '@contratados-rpg/shared/enums';
import {
  QUADRO_PRESENCA_BATIMENTO_MS,
  QUADRO_PRESENCA_INTERVALO_MS,
} from '@contratados-rpg/shared/validators';

import { TempoRealService } from '../../core/services/tempo-real.service';
import type { ParticipanteCaderno } from '../pagina-caderno/caderno-esquadrao-colaborativo.service';
import { resolverCorParticipante } from '../pagina-caderno/caderno-presenca';
import type { Ponto } from './quadro-geometria';
import {
  type ChaveDeMovel,
  type Presentes,
  aplicarPresenca,
  expirarPresentes,
  fiosPuxados,
  maosNoQuadro,
  seguradosPorOutros,
} from './quadro-presenca';
import { QuadroStore } from './quadro.store';

/** O que o mural diz sobre a mão de quem está usando. */
export interface MaoLocal {
  readonly mao: Ponto | null;
  readonly segura: QuadroPresencaDto['segura'];
  readonly fio: QuadroPresencaDto['fio'];
  /** A mão está num item "Só eu vejo": só o mestre pode saber. */
  readonly privado: boolean;
}

const MAO_VAZIA: MaoLocal = { mao: null, segura: null, fio: null, privado: false };

/** Quanto o item solto fica onde a mão o deixou, esperando a gravação de quem o moveu. */
const ESPERA_GRAVACAO_MS = 1500;
const PASSO_DO_RELOGIO_MS = 1000;

interface PosicaoRetida {
  readonly posicao: Ponto;
  /** Onde o item estava gravado quando foi solto: mudou, a gravação chegou. */
  readonly gravada: string;
  readonly ate: number;
}

/**
 * Presença ao vivo no quadro dos jogadores (`quadro-06`): quem está ali, as mãos, o que cada uma
 * segura e o fio que puxa. Nada é gravado. Provida pela `QuadroTela`, vive e morre com ela.
 *
 * Quem **emite**: jogador e mestre, olhando o quadro dos jogadores. O espectador só recebe, e o
 * quadro do mestre não tem presença.
 */
@Injectable()
export class QuadroPresencaStore {
  private readonly tempoReal = inject(TempoRealService);
  private readonly quadroStore = inject(QuadroStore);
  private readonly destroyRef = inject(DestroyRef);

  private readonly membros = signal<readonly CampanhaMembroResumoDto[]>([]);
  private readonly presentes = signal<Presentes>(new Map());
  private readonly retidas = signal<ReadonlyMap<ChaveDeMovel, PosicaoRetida>>(new Map());
  private readonly agora = signal(Date.now());

  private local: MaoLocal = MAO_VAZIA;
  private anunciado = false;
  private ultimoEnvio = 0;
  private envioPendente: ReturnType<typeof setTimeout> | null = null;
  private iniciada = false;

  /** O quadro na tela é o dos jogadores. */
  private readonly nosJogadores = computed(
    () => this.quadroStore.ativo() === TipoQuadroEnum.JOGADOR,
  );
  private readonly emite = computed(
    () =>
      this.nosJogadores() &&
      !!this.quadroStore.quadro() &&
      this.quadroStore.leitor().papel !== TipoCampanhaMembroPapelEnum.ESPECTADOR,
  );

  private readonly nomeDe = (usuarioId: number): string =>
    this.membros().find((membro) => membro.usuarioId === usuarioId)?.nome ?? 'Alguém';

  private readonly visiveis = computed<Presentes>(() =>
    this.nosJogadores() ? this.presentes() : new Map(),
  );

  readonly maos = computed(() => maosNoQuadro(this.visiveis(), this.agora(), this.nomeDe));
  readonly segurados = computed(() =>
    seguradosPorOutros(this.visiveis(), this.agora(), this.nomeDe),
  );
  readonly fios = computed(() => fiosPuxados(this.visiveis(), this.agora()));

  /** Onde desenhar o que outra pessoa arrasta (ou acabou de soltar). */
  readonly posicoes = computed<ReadonlyMap<ChaveDeMovel, Ponto>>(() => {
    const posicoes = new Map<ChaveDeMovel, Ponto>();
    const agora = this.agora();
    for (const [chave, retida] of this.retidas()) {
      if (agora < retida.ate && retida.gravada === this.gravadaDe(chave)) {
        posicoes.set(chave, retida.posicao);
      }
    }
    const segurados = this.segurados();
    for (const { segura } of this.visiveis().values()) {
      if (!segura) continue;
      const chave: ChaveDeMovel = `${segura.tipo}:${segura.id}`;
      if (segurados.has(chave)) posicoes.set(chave, { x: segura.x, y: segura.y });
    }
    return posicoes;
  });

  /** Quem está no quadro, uma vez por pessoa, com "você" na frente. */
  readonly pessoas = computed<readonly ParticipanteCaderno[]>(() => {
    if (!this.nosJogadores()) return [];
    const eu = this.quadroStore.leitor().usuarioId;
    const vistos = new Map<number, ParticipanteCaderno>();
    if (this.emite()) {
      vistos.set(eu, { clienteId: eu, nome: this.nomeDe(eu), cor: this.minhaCor(), voce: true });
    }
    for (const { usuarioId, cor } of this.presentes().values()) {
      if (!vistos.has(usuarioId)) {
        vistos.set(usuarioId, { clienteId: usuarioId, nome: this.nomeDe(usuarioId), cor });
      }
    }
    return [...vistos.values()];
  });

  readonly conectado = this.tempoReal.conectado;

  nome(usuarioId: number): string {
    return usuarioId === this.quadroStore.leitor().usuarioId ? 'Você' : this.nomeDe(usuarioId);
  }

  definirMembros(membros: readonly CampanhaMembroResumoDto[]): void {
    this.membros.set(membros);
  }

  /** Chame uma vez, depois de o `QuadroStore` iniciar. */
  iniciar(): void {
    if (this.iniciada) return;
    this.iniciada = true;
    const campanhaId = this.quadroStore.campanhaId;
    const daCampanha = <T extends { campanhaId: number }>(evento: T): boolean =>
      evento.campanhaId === campanhaId;

    this.tempoReal.presencaQuadro$
      .pipe(filter(daCampanha), takeUntilDestroyed(this.destroyRef))
      .subscribe((evento) => {
        // Outra aba da mesma conta não aparece como outra pessoa.
        if (evento.usuarioId === this.quadroStore.leitor().usuarioId) return;
        // A prévia do mestre como espectador vê o que um espectador veria.
        const recebida =
          evento.privada &&
          this.quadroStore.leitor().papel === TipoCampanhaMembroPapelEnum.ESPECTADOR
            ? { ...evento, presenca: null }
            : evento;
        this.receber(recebida.conexaoId, () =>
          aplicarPresenca(this.presentes(), recebida, Date.now()),
        );
      });
    this.tempoReal.presencaQuadroPedida$
      .pipe(filter(daCampanha), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.enviar());
    merge(
      this.tempoReal.campanhaIngressada$.pipe(filter((id) => id === campanhaId)),
      this.tempoReal.reconexao$,
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.apresentar());

    const relogio = setInterval(() => {
      this.agora.set(Date.now());
      this.presentes.update((atuais) => expirarPresentes(atuais, Date.now()));
    }, PASSO_DO_RELOGIO_MS);
    const batimento = setInterval(() => this.enviar(), QUADRO_PRESENCA_BATIMENTO_MS);
    this.destroyRef.onDestroy(() => {
      clearInterval(relogio);
      clearInterval(batimento);
      this.sair();
    });
    this.apresentar();
  }

  constructor() {
    // Entrar e sair do quadro dos jogadores (o mestre alterna) anuncia ou retira a presença.
    effect(() => {
      const emite = this.emite();
      untracked(() => {
        if (!this.iniciada) return;
        if (emite) this.enviar();
        else this.sair();
      });
    });
    // Sem conexão, o que se sabia dos outros já não vale.
    effect(() => {
      if (!this.tempoReal.conectado()) {
        untracked(() => {
          this.presentes.set(new Map());
          this.retidas.set(new Map());
          this.anunciado = false;
        });
      }
    });
  }

  /** A mão mudou. Envia no máximo um anúncio por intervalo, sempre com o estado mais novo. */
  anunciar(local: MaoLocal): void {
    this.local = local;
    this.enviar();
  }

  private apresentar(): void {
    this.tempoReal.pedirPresencaQuadro({ campanhaId: this.quadroStore.campanhaId });
    this.enviar();
  }

  private enviar(): void {
    if (!this.emite() || this.envioPendente) return;
    const espera = this.ultimoEnvio + QUADRO_PRESENCA_INTERVALO_MS - Date.now();
    if (espera > 0) {
      this.envioPendente = setTimeout(() => {
        this.envioPendente = null;
        this.enviar();
      }, espera);
      return;
    }
    const { privado, ...mao } = this.local;
    this.ultimoEnvio = Date.now();
    this.anunciado = true;
    this.tempoReal.enviarPresencaQuadro({
      campanhaId: this.quadroStore.campanhaId,
      apenasMestre: privado,
      presenca: { quadro: TipoQuadroEnum.JOGADOR, cor: this.minhaCor(), ...mao },
    });
  }

  private sair(): void {
    if (this.envioPendente) clearTimeout(this.envioPendente);
    this.envioPendente = null;
    this.local = MAO_VAZIA;
    if (!this.anunciado) return;
    this.anunciado = false;
    this.tempoReal.enviarPresencaQuadro({
      campanhaId: this.quadroStore.campanhaId,
      presenca: null,
    });
  }

  private receber(conexaoId: string, aplicar: () => Presentes): void {
    const antes = this.presentes().get(conexaoId)?.segura;
    this.agora.set(Date.now());
    this.presentes.set(aplicar());
    const depois = this.presentes().get(conexaoId)?.segura;
    if (antes && !depois) {
      const chave: ChaveDeMovel = `${antes.tipo}:${antes.id}`;
      this.retidas.update((atuais) =>
        new Map(atuais).set(chave, {
          posicao: { x: antes.x, y: antes.y },
          gravada: this.gravadaDe(chave),
          ate: Date.now() + ESPERA_GRAVACAO_MS,
        }),
      );
    }
  }

  private gravadaDe(chave: ChaveDeMovel): string {
    const [tipo, id] = chave.split(':');
    const quadro = this.quadroStore.quadro();
    const movel = (tipo === 'lugar' ? quadro?.lugares : quadro?.zonas)?.find(
      (candidato) => candidato.id === Number(id),
    );
    return movel ? `${movel.posicaoX},${movel.posicaoY}` : '';
  }

  /** A mesma cor da presença do Caderno. */
  private minhaCor(): string {
    const eu = this.quadroStore.leitor().usuarioId;
    return resolverCorParticipante(
      eu,
      this.membros().find((membro) => membro.usuarioId === eu)?.fichas ?? [],
    );
  }
}
