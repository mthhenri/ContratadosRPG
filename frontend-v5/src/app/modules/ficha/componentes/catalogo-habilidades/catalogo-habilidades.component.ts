import { Component, computed, effect, inject, input, output, signal, untracked } from "@angular/core";
import {
  GrupoHabilidadeEnum, HabilidadeEnum, MomentoHabilidadeEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import {
  HABILIDADES,
  listarHabilidadesDisponiveis,
  nomearGrupo,
  NOME_MOMENTO,
  obterCamadaHabilidade,
} from "@contratados-rpg/shared/motores/v5/habilidades";
import { TEXTOS_HABILIDADES } from "@contratados-rpg/shared/motores/v5/textos";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { escreverCusto } from "../../escrever-custo";
import { HabilidadesAgente } from "../../habilidades-agente";
import { descreverMelhoria } from "../../melhorias-nivel";
import { normalizar } from "../../normalizar-texto";
import { Escolha } from "../escolha/escolha.component";
import { ItemLista } from "../item-lista/item-lista.component";
import { TextoRegra } from "../texto-regra/texto-regra.component";

const TODAS = "TODAS";

/**
 * As habilidades do livro que o agente pode ter, com o Nível em que cada uma entra. Aberto por um
 * Nível, mostra só o que ainda cabe nele.
 */
@Component({
  selector: "app-catalogo-habilidades",
  imports: [Botao, Campo, Escolha, EstadoVazio, ItemLista, Modal, TextoRegra],
  templateUrl: "./catalogo-habilidades.component.html",
  styleUrl: "./catalogo-habilidades.component.scss",
})
export class CatalogoHabilidades {
  private readonly habilidades = inject(HabilidadesAgente);

  readonly aberto = input.required<boolean>();
  /** O Nível que pediu a lista; `null` para ver tudo. */
  readonly nivel = input<number | null>(null);
  readonly fechou = output<void>();

  protected readonly busca = signal("");
  protected readonly grupo = signal(TODAS);

  private readonly melhoria = computed(() => {
    const nivel = this.nivel();
    return nivel === null ? null : this.habilidades.melhorias()[nivel] ?? null;
  });
  protected readonly titulo = computed(() => {
    const nivel = this.nivel();
    return nivel === null ? "Habilidades do livro" : `Escolher no Nível ${nivel}`;
  });
  protected readonly cabe = computed(() => {
    const melhoria = this.melhoria();
    if (!melhoria) return "";
    const { nome, cabe } = descreverMelhoria(melhoria.melhoria, this.habilidades.ehExperimento());
    return `${nome}. ${cabe}`;
  });

  /** O que o agente pode ter: sem as iniciais e sem o que é de outra formação. */
  private readonly possiveis = computed(() => {
    const formacao = this.habilidades.formacao();
    if (!formacao) return [];
    const melhoria = this.melhoria();
    const cabem = melhoria
      && new Set(listarHabilidadesDisponiveis(melhoria.melhoria, formacao).filter((habilidade) =>
        melhoria.cabem.includes(obterCamadaHabilidade(habilidade, formacao)!)));
    return Object.values(HabilidadeEnum).filter((habilidade) =>
      (cabem ? cabem.has(habilidade) : obterCamadaHabilidade(habilidade, formacao) !== null));
  });
  protected readonly grupos = computed(() => [
    { valor: TODAS, rotulo: "Todas as listas" },
    ...Object.values(GrupoHabilidadeEnum)
      .filter((grupo) => this.possiveis().some((item) => HABILIDADES[item].grupo === grupo))
      .map((grupo) => ({ valor: grupo, rotulo: nomearGrupo(grupo) })),
  ]);
  protected readonly linhas = computed(() => {
    if (!this.aberto()) return [];
    const busca = normalizar(this.busca());
    const grupo = this.grupo();
    return this.possiveis().filter((habilidade) => {
      const { grupo: doItem, nome } = HABILIDADES[habilidade];
      if (grupo !== TODAS && doItem !== grupo) return false;
      return normalizar(`${nome} ${TEXTOS_HABILIDADES[habilidade]}`).includes(busca);
    }).map((habilidade) => {
      const { grupo: doItem, momento, nome } = HABILIDADES[habilidade];
      const naFicha = this.habilidades.doLivro().has(habilidade);
      const nivel = this.nivel() ?? this.habilidades.escolherNivel(habilidade);
      return {
        habilidade, nome, naFicha, nivel,
        etiqueta: [nomearGrupo(doItem), momento && NOME_MOMENTO[momento]]
          .filter(Boolean).join(", "),
        custo: momento === MomentoHabilidadeEnum.PASSIVA ? "" : escreverCusto(habilidade),
        texto: TEXTOS_HABILIDADES[habilidade],
        destino: naFicha ? "" : nivel === null
          ? "Passa do que os Níveis dão." : `Entra no Nível ${nivel}.`,
      };
    });
  });

  constructor() {
    effect(() => {
      if (!this.aberto()) return;
      untracked(() => {
        this.busca.set("");
        this.grupo.set(TODAS);
      });
    });
  }

  protected lerBusca(evento: Event): void {
    this.busca.set((evento.target as HTMLInputElement).value);
  }

  /** Aberto por um Nível, fecha quando ele não aceita mais nada. */
  protected adicionar(habilidade: HabilidadeEnum, nivel: number | null): void {
    this.habilidades.adicionar(habilidade, nivel);
    if (this.melhoria()?.cabem.length === 0) this.fechou.emit();
  }
}
