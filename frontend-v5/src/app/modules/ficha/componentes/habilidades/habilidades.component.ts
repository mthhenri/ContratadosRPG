import { Component, computed, inject, input, signal } from "@angular/core";
import {
  GrupoHabilidadeEnum,
  HabilidadeEnum,
  MomentoHabilidadeEnum,
  PenalidadeEnergiaEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import type { AgenteHabilidadeDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import {
  calcularNumerosHabilidade,
  HABILIDADES,
  nomearGrupo,
  NOME_MOMENTO,
  obterCamadaHabilidade,
  type CamadaHabilidade,
  type NumeroHabilidadeDto,
} from "@contratados-rpg/shared/motores/v5/habilidades";
import { TEXTOS_HABILIDADES } from "@contratados-rpg/shared/motores/v5/textos";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { escreverCusto } from "../../escrever-custo";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { HabilidadesAgente } from "../../habilidades-agente";
import { JogoAgente } from "../../jogo-agente";
import { MarcasHabilidade } from "../../marcas-habilidade";
import { resumirHabilidade } from "../../resumir-habilidade";
import { escreverNivel, lerNivel, listarOpcoesNivel } from "../../melhorias-nivel";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { EnergiaTurno } from "../energia-turno/energia-turno.component";
import { CatalogoHabilidades } from "../catalogo-habilidades/catalogo-habilidades.component";
import { Escolha } from "../escolha/escolha.component";
import { GrupoLista } from "../grupo-lista/grupo-lista.component";
import {
  criarRascunho,
  HabilidadePersonalizada,
  type RascunhoHabilidade,
} from "../habilidade-personalizada/habilidade-personalizada.component";
import { ItemLista } from "../item-lista/item-lista.component";
import { Maestria } from "../maestria/maestria.component";
import { Mutacoes } from "../mutacoes/mutacoes.component";
import { NumeroAvulso } from "../numero-avulso/numero-avulso.component";
import { Personalidade } from "../personalidade/personalidade.component";
import { TextoRegra } from "../texto-regra/texto-regra.component";
import { TipoHabilidade } from "../tipo-habilidade/tipo-habilidade.component";

const TEMPO_DE_SEGURAR = 430;

/** Estas pedem quanto gastar dentro da rolagem: usadas soltas, não fazem nada. */
const SO_AO_ROLAR: ReadonlySet<string> = new Set([
  HabilidadeEnum.ESFORCO_EXTRA, HabilidadeEnum.MUSCULATURA_DE_IMPACTO,
]);

interface LinhaHabilidade {
  /** Como está na ficha; `null` na inicial, que a formação dá. */
  readonly entrada: AgenteHabilidadeDto | null;
  readonly codigo: string;
  readonly nome: string;
  readonly etiqueta: string;
  readonly momento: MomentoHabilidadeEnum | null;
  readonly custo: string;
  readonly texto: string;
  /** O efeito em poucas palavras, para a lista curta. */
  readonly resumo: string;
  readonly numeros: readonly NumeroHabilidadeDto[];
  readonly mutavel: boolean;
  /** O código para usar; vazio nas Passivas. */
  readonly uso: string;
}

interface Grupo {
  readonly titulo: string;
  readonly marca: "neutra" | "aviso" | "positiva" | "energia" | "acento";
  readonly aviso?: string;
  readonly linhas: readonly LinhaHabilidade[];
}

const CAMADAS: Readonly<Record<CamadaHabilidade, Pick<Grupo, "titulo" | "marca">>> = {
  PROPRIA: { titulo: "De classe", marca: "acento" },
  GERAL: { titulo: "Gerais", marca: "neutra" },
  OUTRA: { titulo: "De fora", marca: "energia" },
};

/** As habilidades do agente, separadas por origem, com o texto do livro e os números dele. */
@Component({
  selector: "app-habilidades",
  imports: [
    AvisoFicha, Botao, Cartao, CatalogoHabilidades, Escolha, GrupoLista, HabilidadePersonalizada,
    ItemLista, Maestria, Modal, Mutacoes, NumeroAvulso, Personalidade, TextoRegra, TipoHabilidade,
    EnergiaTurno, BotaoIcone, Icone,
  ],
  templateUrl: "./habilidades.component.html",
  styleUrls: ["../formulario-ficha.scss", "../_custo.scss", "./habilidades.component.scss"],
})
export class Habilidades {
  private readonly store = inject(FichaAgenteStore);
  private readonly habilidades = inject(HabilidadesAgente);
  private readonly jogo = inject(JogoAgente);
  protected readonly marcas = inject(MarcasHabilidade);

  /** Na aba Ficha: uma linha por habilidade, sem os textos e sem os botões de mudar a lista. */
  readonly compacta = input(false);
  /** A que está com o texto aberto. */
  protected readonly lendo = signal<LinhaHabilidade | null>(null);
  /** Todas, na ordem da ficha, para a lista curta. */
  protected readonly todas = computed(() => this.linhas());

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly catalogoAberto = signal(false);
  protected readonly rascunho = signal<RascunhoHabilidade | null>(null);
  protected readonly criarRascunho = criarRascunho;

  private readonly linhas = computed<readonly LinhaHabilidade[]>(() => {
    const inicial = this.habilidades.inicial();
    return [
      ...(inicial ? [this.montarDoLivro(inicial, null)] : []),
      ...this.habilidades.lista().map((entrada) => (entrada.habilidade
        ? this.montarDoLivro(entrada.habilidade, entrada) : this.montarDaMesa(entrada))),
    ];
  });

  /** Os momentos que existem na ficha, na ordem do turno. */
  protected readonly momentos = computed(() => {
    const existem = new Set(this.linhas().map(({ momento }) => momento));
    return Object.values(MomentoHabilidadeEnum).filter((momento) => existem.has(momento))
      .map((momento) => ({ momento, nome: NOME_MOMENTO[momento] }));
  });
  private readonly escolhido = signal<MomentoHabilidadeEnum | null>(null);
  /** O filtro some junto com a última habilidade daquele momento. */
  protected readonly filtro = computed(() => {
    const escolhido = this.escolhido();
    return this.momentos().some(({ momento }) => momento === escolhido) ? escolhido : null;
  });

  protected readonly grupos = computed<readonly Grupo[]>(() => {
    const formacao = this.habilidades.formacao();
    const filtro = this.filtro();
    if (!formacao) return [];
    const linhas = this.linhas().filter(({ momento }) => filtro === null || momento === filtro);
    const doLivro = linhas.filter(({ entrada }) => entrada?.habilidade);
    const daCamada = (camada: CamadaHabilidade | null) => doLivro.filter(({ entrada }) =>
      obterCamadaHabilidade(entrada!.habilidade!, formacao) === camada);
    const daMesa = linhas.filter(({ entrada }) => entrada?.personalizado);
    const grupos: readonly Grupo[] = [
      { titulo: "Inicial", marca: "acento", linhas: linhas.filter(({ entrada }) => !entrada) },
      ...(["PROPRIA", "GERAL", "OUTRA"] as const)
        .map((camada): Grupo => ({
          ...CAMADAS[camada],
          ...(camada === "PROPRIA" && { titulo: this.nomearPropria() }),
          linhas: daCamada(camada),
        })),
      { titulo: "Da mesa", marca: "positiva", linhas: daMesa },
      {
        titulo: "Fora da formação",
        marca: "aviso",
        aviso: "A classe e o arquétipo de agora não dão acesso a estas. Elas continuam valendo "
          + "na ficha até alguém tirar.",
        linhas: daCamada(null),
      },
    ];
    return grupos.filter(({ linhas: doGrupo }) => doGrupo.length > 0);
  });

  /** O Experimento tem uma Peculiaridade, feita na mesa. */
  protected readonly faltaPeculiaridade = computed(() =>
    this.habilidades.ehExperimento()
    && !this.habilidades.lista().some(({ personalizado }) => personalizado?.peculiaridade));

  /** A do livro de que se muda o Nível; `null` com a janela fechada. */
  protected readonly mudandoNivel = signal<LinhaHabilidade | null>(null);
  protected readonly niveis = computed(() => listarOpcoesNivel(this.habilidades.nivel()));
  protected readonly nivelAtual = computed(() => {
    const id = this.mudandoNivel()?.entrada?.id;
    return escreverNivel(this.habilidades.lista().find((item) => item.id === id)?.nivel);
  });

  protected filtrar(momento: MomentoHabilidadeEnum): void {
    this.escolhido.set(this.filtro() === momento ? null : momento);
  }

  private segurando: ReturnType<typeof setTimeout> | undefined;
  private ponteiro = "";
  private segurou = false;

  /** No toque, segurar abre o texto, e o toque curto marca. */
  protected apertar(evento: PointerEvent, linha: LinhaHabilidade): void {
    this.ponteiro = evento.pointerType;
    this.segurou = false;
    this.soltar();
    if (evento.pointerType === "mouse") return;
    this.segurando = setTimeout(() => {
      this.segurou = true;
      this.lendo.set(linha);
    }, TEMPO_DE_SEGURAR);
  }

  protected soltar(): void {
    clearTimeout(this.segurando);
  }

  /** Tocar no nome: com o mouse ou o teclado abre o texto; com o dedo, marca. */
  protected tocar(linha: LinhaHabilidade): void {
    const dedo = this.ponteiro === "touch" || this.ponteiro === "pen";
    this.ponteiro = "";
    if (this.segurou) {
      this.segurou = false;
      return;
    }
    if (dedo && linha.uso && this.podeEditar()) this.marcas.alternar(linha.uso);
    else this.lendo.set(linha);
  }

  protected editar(linha: LinhaHabilidade): void {
    const { entrada } = linha;
    if (!entrada?.personalizado) {
      this.mudandoNivel.set(linha);
      return;
    }
    const { id, nivel, personalizado } = entrada;
    this.rascunho.set({ id, personalizado, nivel: nivel ?? null });
  }

  protected mudarNivel(nivel: string): void {
    this.habilidades.mudarNivel(this.mudandoNivel()!.entrada!.id, lerNivel(nivel));
    this.mudandoNivel.set(null);
  }

  protected tirar({ entrada }: LinhaHabilidade): void {
    if (entrada) this.habilidades.tirar(entrada.id);
  }

  private nomearPropria(): string {
    return this.habilidades.ehExperimento()
      ? "De classe e subclasse" : "De classe e arquétipo";
  }

  private montarDoLivro(
    habilidade: HabilidadeEnum, entrada: AgenteHabilidadeDto | null,
  ): LinhaHabilidade {
    const { grupo, momento, nome } = HABILIDADES[habilidade];
    const agente = this.store.agente()!;
    const { ajustes } = this.store.ficha()!;
    const numeros = calcularNumerosHabilidade({
      habilidade, atributos: agente.atributos, nivel: this.habilidades.nivel(),
      bonus: agente.bonus, ajustes,
    });
    return {
      entrada,
      codigo: entrada?.id ?? habilidade,
      nome,
      momento,
      etiqueta: escreverEtiqueta(
        grupo === GrupoHabilidadeEnum.GERAL ? null : nomearGrupo(grupo), entrada,
      ),
      custo: momento === MomentoHabilidadeEnum.PASSIVA ? "" : escreverCusto(habilidade, {
        atributos: agente.atributos, foraDeRitmo: this.foraDeRitmo(),
      }),
      texto: TEXTOS_HABILIDADES[habilidade],
      resumo: resumirHabilidade(habilidade, TEXTOS_HABILIDADES[habilidade], numeros),
      numeros,
      mutavel: habilidade === HabilidadeEnum.MUTAVEL,
      uso: this.usaveis().has(habilidade) ? habilidade : "",
    };
  }

  private montarDaMesa(entrada: AgenteHabilidadeDto): LinhaHabilidade {
    const { custo, momento, nome, peculiaridade, texto } = entrada.personalizado!;
    const total = custo === null || custo === 0 ? custo : custo + this.foraDeRitmo();
    return {
      entrada, codigo: entrada.id, nome, momento, texto,
      resumo: resumirHabilidade(null, texto),
      etiqueta: peculiaridade
        ? "Peculiaridade"
        : escreverEtiqueta(null, entrada),
      custo: total === null ? "No texto" : total > 0 ? `${total} E` : "",
      numeros: [],
      mutavel: false,
      uso: this.usaveis().has(entrada.id) ? entrada.id : "",
    };
  }

  private readonly usaveis = computed(() =>
    new Set(this.jogo.usaveis().map(({ codigo }) => codigo)
      .filter((codigo) => !SO_AO_ROLAR.has(codigo))));
  private readonly foraDeRitmo = computed(() =>
    (this.store.ficha()?.estado.penalidadesEnergia ?? [])
      .filter(({ penalidade }) => penalidade === PenalidadeEnergiaEnum.FORA_DE_RITMO).length);
}

// O momento não entra: o botão do tipo já o diz, ao lado.
function escreverEtiqueta(origem: string | null, entrada: AgenteHabilidadeDto | null): string {
  const nivel = entrada
    && (entrada.nivel === undefined ? "Fora dos Níveis" : `Nível ${entrada.nivel}`);
  return [origem, nivel].filter(Boolean).join(", ");
}
