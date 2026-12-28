import { computed, inject, Injectable } from "@angular/core";
import { ehExperimento, type FormacaoDto } from "@contratados-rpg/shared/motores/v5/classes";
import type { HabilidadeEnum } from "@contratados-rpg/shared/motores/v5/enums";
import {
  listarEscolhasNivel,
  type AgenteHabilidadeDto,
  type HabilidadePersonalizadaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import {
  conferirMelhorias,
  contarFortificacoes,
  escolherNivelHabilidade,
  obterHabilidadeInicial,
} from "@contratados-rpg/shared/motores/v5/habilidades";

import { FichaAgenteStore } from "./ficha-agente.store";

const PARTE = "escolhas.habilidades";

/**
 * As habilidades da ficha aberta: o que cada Nível tem e o que falta, e como pôr, mudar e tirar.
 * A lista, os Níveis e o catálogo leem daqui.
 */
@Injectable()
export class HabilidadesAgente {
  private readonly store = inject(FichaAgenteStore);

  readonly lista = computed<readonly AgenteHabilidadeDto[]>(
    () => this.store.ficha()?.escolhas.habilidades ?? [],
  );
  readonly formacao = computed<FormacaoDto | null>(() => {
    const formacao = this.store.ficha()?.escolhas.formacao;
    return formacao
      ? { classe: formacao.classe, arquetipo: formacao.arquetipo ?? undefined } : null;
  });
  readonly nivel = computed(() => this.store.ficha()?.escolhas.nivel ?? 0);
  readonly ehExperimento = computed(() => {
    const formacao = this.formacao();
    return formacao !== null && ehExperimento(formacao.classe);
  });
  readonly inicial = computed(() => {
    const formacao = this.formacao();
    return formacao && obterHabilidadeInicial(formacao);
  });
  private readonly escolhas = computed(() => listarEscolhasNivel(this.lista()));
  readonly melhorias = computed(() => {
    const formacao = this.formacao();
    return formacao
      ? conferirMelhorias({ ...formacao, nivel: this.nivel(), escolhas: this.escolhas() }) : [];
  });
  /** Quantas Fortificações de Personalidade o agente tem hoje. */
  readonly fortificacoes = computed(
    () => contarFortificacoes({ nivel: this.nivel(), escolhas: this.escolhas() }),
  );
  /** As do livro que já estão na ficha, com a inicial. */
  readonly doLivro = computed<ReadonlySet<HabilidadeEnum>>(() => new Set([
    ...this.lista().flatMap(({ habilidade }) => habilidade ?? []),
    ...(this.inicial() ? [this.inicial()!] : []),
  ]));

  /** O Nível em que uma habilidade do livro entraria agora; `null` se passa do que eles dão. */
  escolherNivel(habilidade: HabilidadeEnum): number | null {
    const formacao = this.formacao();
    return formacao && escolherNivelHabilidade({
      ...formacao, habilidade, nivel: this.nivel(), escolhas: this.escolhas(),
    });
  }

  adicionar(habilidade: HabilidadeEnum, nivel: number | null): void {
    this.por({ id: crypto.randomUUID(), habilidade, ...(nivel !== null && { nivel }) });
  }

  /** Põe uma feita na mesa ou troca a que já existe. */
  salvarPersonalizada(
    id: string | null, personalizado: HabilidadePersonalizadaDto, nivel: number | null,
  ): void {
    this.por({ id: id ?? crypto.randomUUID(), personalizado, ...(nivel !== null && { nivel }) });
  }

  mudarNivel(id: string, nivel: number | null): void {
    this.store.mudar({ tipo: "ALTERAR", parte: PARTE, id, campos: { nivel } });
  }

  tirar(id: string): void {
    this.store.mudar({ tipo: "TIRAR", parte: PARTE, id });
  }

  private por(elemento: AgenteHabilidadeDto): void {
    this.store.mudar({ tipo: "POR", parte: PARTE, elemento });
  }
}
