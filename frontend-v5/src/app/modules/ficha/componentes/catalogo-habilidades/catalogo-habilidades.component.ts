import { Component, computed, effect, inject, input, output, signal, untracked } from "@angular/core";
import {
  GrupoHabilidadeEnum, HabilidadeEnum, MomentoHabilidadeEnum, PenalidadeEnergiaEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import {
  HABILIDADES,
  listarHabilidadesDisponiveis,
  nomearGrupo,
  obterCamadaHabilidade,
} from "@contratados-rpg/shared/motores/v5/habilidades";
import { TEXTOS_HABILIDADES } from "@contratados-rpg/shared/motores/v5/textos";

import { Icone, type IconeNome } from "../../../../shared/icone/icone.component";
import { Aba } from "../../../../shared/ui/abas/aba.component";
import { Abas } from "../../../../shared/ui/abas/abas.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { escreverCusto } from "../../escrever-custo";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { HabilidadesAgente } from "../../habilidades-agente";
import { escreverEscolha } from "../../melhorias-nivel";
import { normalizar } from "../../normalizar-texto";
import { TextoRegra } from "../texto-regra/texto-regra.component";
import { TipoHabilidade } from "../tipo-habilidade/tipo-habilidade.component";
import { ConfirmarClique } from "../../../../shared/ui/confirmar-clique/confirmar-clique.directive";

const TODAS = "TODAS";
/** As listas de outras classes e arquétipos ficam juntas numa aba. */
const DE_FORA = "DE_FORA";

const ICONES: Readonly<Record<GrupoHabilidadeEnum, IconeNome>> = {
  GERAL: "habilidade-geral",
  COMBATENTE: "combatente",
  ESPECIALISTA: "especialista",
  SUPORTE: "suporte",
  GUERREIRO: "guerreiro",
  ARTILHEIRO: "artilheiro",
  VANGUARDA: "vanguarda",
  ENGENHEIRO: "engenheiro",
  ASSASSINO: "assassino",
  ANALISTA: "analista",
  PARAMEDICO: "paramedico",
  DIPLOMATA: "diplomata",
  COMANDANTE: "comandante",
  EXPERIMENTO_BESTIAL: "bestial",
  EXPERIMENTO_ARTIFICIAL: "artificial",
  EXPERIMENTO_HIBRIDO: "hibrido",
};

/** A ordem das listas na tela: a do livro, com as Gerais no fim. */
const ORDEM = [
  ...Object.values(GrupoHabilidadeEnum).filter((grupo) => grupo !== GrupoHabilidadeEnum.GERAL),
  GrupoHabilidadeEnum.GERAL,
];

/**
 * As habilidades do livro que o agente pode ter, separadas por lista, para pôr e tirar da ficha.
 * Aberto por um Nível, mostra só o que ainda cabe nele.
 */
@Component({
  selector: "app-catalogo-habilidades",
  imports: [
    Aba, Abas, Botao, BotaoIcone, Campo, EstadoVazio, Icone, Modal, TextoRegra,
    TipoHabilidade,
   ConfirmarClique],
  templateUrl: "./catalogo-habilidades.component.html",
  styleUrls: ["../_custo.scss", "./catalogo-habilidades.component.scss"],
})
export class CatalogoHabilidades {
  private readonly habilidades = inject(HabilidadesAgente);
  private readonly store = inject(FichaAgenteStore);

  readonly aberto = input.required<boolean>();
  /** O Nível que pediu a lista; `null` para ver tudo. */
  readonly nivel = input<number | null>(null);
  readonly fechou = output<void>();

  protected readonly aba = signal<string>(TODAS);
  /** Cada aba guarda a sua busca. */
  private readonly buscas = signal<Readonly<Record<string, string>>>({});
  protected readonly busca = computed(() => this.buscas()[this.aba()] ?? "");
  /** No celular, a lista "Na ficha" troca de lugar com as habilidades. */
  protected readonly vendoFicha = signal(false);

  /** A cor da ficha pinta a faixa da janela. */
  protected readonly cor = computed(() => this.store.ficha()?.cor ?? null);

  private readonly melhoria = computed(() => {
    const nivel = this.nivel();
    return nivel === null ? null : this.habilidades.melhorias()[nivel] ?? null;
  });
  protected readonly titulo = computed(() => {
    const nivel = this.nivel();
    return nivel === null ? "Habilidades" : `Escolher no Nível ${nivel}`;
  });
  /** A regra do Nível que abriu a janela. Não muda conforme se escolhe. */
  protected readonly escolha = computed(() => {
    const melhoria = this.melhoria();
    return melhoria
      ? escreverEscolha(melhoria.melhoria, this.habilidades.ehExperimento()) : "";
  });

  /** O que o agente pode ter: sem as iniciais e sem o que é de outra formação. */
  private readonly possiveis = computed(() => {
    const formacao = this.habilidades.formacao();
    if (!formacao) return [];
    const melhoria = this.melhoria();
    // O que o Nível aceita, inclusive o que ele já não comporta: nada some enquanto se escolhe.
    const doNivel = melhoria
      && new Set<HabilidadeEnum>(listarHabilidadesDisponiveis(melhoria.melhoria, formacao));
    return Object.values(HabilidadeEnum)
      .filter((habilidade) =>
        (doNivel ? doNivel.has(habilidade) : obterCamadaHabilidade(habilidade, formacao) !== null))
      .sort((a, b) => HABILIDADES[a].nome.localeCompare(HABILIDADES[b].nome, "pt-BR"));
  });
  /** As listas que têm o que mostrar: as do agente primeiro, depois as de fora. */
  private readonly listas = computed(() => {
    const formacao = this.habilidades.formacao();
    return ORDEM.flatMap((grupo) => {
      const primeira = this.possiveis().find((item) => HABILIDADES[item].grupo === grupo);
      if (!formacao || !primeira) return [];
      return [{
        valor: grupo, rotulo: nomearGrupo(grupo), icone: ICONES[grupo],
        deFora: obterCamadaHabilidade(primeira, formacao) === "OUTRA",
      }];
    }).sort((a, b) => Number(a.deFora) - Number(b.deFora));
  });
  protected readonly abas = computed(() => [
    { valor: TODAS as string, rotulo: "Todas", icone: "lista" as IconeNome },
    ...this.listas().filter(({ deFora }) => !deFora),
    ...(this.listas().some(({ deFora }) => deFora)
      ? [{ valor: DE_FORA, rotulo: "De fora", icone: "habilidade-outra-classe" as IconeNome }]
      : []),
  ]);
  protected readonly dicaBusca = computed(() => {
    const aba = this.abas().find(({ valor }) => valor === this.aba());
    return aba && aba.valor !== TODAS
      ? `Buscar em ${aba.rotulo}` : "Buscar em todas as habilidades";
  });
  /** O nome da lista só aparece onde há mais de uma. */
  protected readonly comTitulos = computed(() => this.aba() === TODAS || this.aba() === DE_FORA);

  protected readonly grupos = computed(() => {
    if (!this.aberto()) return [];
    const aba = this.aba();
    const busca = normalizar(this.busca());
    return this.listas()
      .filter(({ valor, deFora }) =>
        aba === TODAS || (aba === DE_FORA ? deFora : valor === aba))
      .map((lista) => ({
        ...lista,
        linhas: this.possiveis()
          .filter((habilidade) => HABILIDADES[habilidade].grupo === lista.valor
            && normalizar(`${HABILIDADES[habilidade].nome} ${TEXTOS_HABILIDADES[habilidade]}`)
              .includes(busca))
          .map((habilidade) => this.montar(habilidade)),
      }))
      .filter(({ linhas }) => linhas.length > 0);
  });

  /** O que já está na ficha, por lista. A inicial e as da mesa não saem por aqui. */
  protected readonly naFicha = computed(() => {
    const inicial = this.habilidades.inicial();
    const itens = [
      ...(inicial ? [{ ...this.resumir(inicial), id: null, nota: "Inicial" }] : []),
      ...this.habilidades.lista().map((entrada) => (entrada.habilidade
        ? { ...this.resumir(entrada.habilidade), id: entrada.id, nota: "" }
        : {
          nome: entrada.personalizado!.nome, grupo: null, custo: "", id: null, nota: "Da mesa",
        })),
    ];
    const grupos = [
      ...ORDEM.map((grupo) => ({ grupo: grupo as GrupoHabilidadeEnum | null, rotulo: nomearGrupo(grupo) })),
      { grupo: null, rotulo: "Da mesa" },
    ];
    return {
      total: itens.length,
      grupos: grupos
        .map(({ grupo, rotulo }) => ({
          rotulo,
          itens: itens.filter((item) => item.grupo === grupo)
            .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
        }))
        .filter((grupo) => grupo.itens.length > 0),
    };
  });

  constructor() {
    effect(() => {
      if (!this.aberto()) return;
      untracked(() => {
        this.aba.set(TODAS);
        this.buscas.set({});
        this.vendoFicha.set(false);
      });
    });
  }

  protected lerBusca(evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    this.buscas.update((buscas) => ({ ...buscas, [this.aba()]: valor }));
  }

  /** Põe ou tira. A janela só fecha quando quem escolhe manda. */
  protected alternar(habilidade: HabilidadeEnum): void {
    const posta = this.habilidades.lista().find((item) => item.habilidade === habilidade);
    if (posta) {
      this.habilidades.tirar(posta.id);
      return;
    }
    this.habilidades.adicionar(
      habilidade, this.nivel() ?? this.habilidades.escolherNivel(habilidade),
    );
  }

  protected tirar(id: string): void {
    this.habilidades.tirar(id);
  }

  private resumir(habilidade: HabilidadeEnum) {
    const { grupo, momento, nome } = HABILIDADES[habilidade];
    return {
      nome,
      grupo: grupo as GrupoHabilidadeEnum | null,
      custo: momento === MomentoHabilidadeEnum.PASSIVA ? "" : escreverCusto(habilidade, {
        atributos: this.store.agente()!.atributos,
        foraDeRitmo: (this.store.ficha()?.estado.penalidadesEnergia ?? [])
          .filter(({ penalidade }) => penalidade === PenalidadeEnergiaEnum.FORA_DE_RITMO).length,
      }),
    };
  }

  private montar(habilidade: HabilidadeEnum) {
    const { momento, nome } = HABILIDADES[habilidade];
    const naFicha = this.habilidades.doLivro().has(habilidade);
    const nivel = this.nivel() ?? this.habilidades.escolherNivel(habilidade);
    const melhoria = this.melhoria();
    const formacao = this.habilidades.formacao();
    // O Nível aberto já não comporta esta.
    const semVaga = !naFicha && !!melhoria && !!formacao
      && !melhoria.cabem.includes(obterCamadaHabilidade(habilidade, formacao)!);
    return {
      habilidade, nome, momento, naFicha, semVaga,
      custo: this.resumir(habilidade).custo,
      texto: TEXTOS_HABILIDADES[habilidade],
      fora: !naFicha && (semVaga || nivel === null),
      destino: naFicha ? "Na ficha" : semVaga ? "Não cabe mais neste Nível." : nivel === null
        ? "Passa do que os Níveis dão." : `Entra no Nível ${nivel}.`,
    };
  }
}
