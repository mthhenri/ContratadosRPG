import { Component, computed, inject, input, signal } from "@angular/core";
import {
  AtributoEnum,
  HabilidadeEnum,
  MomentoHabilidadeEnum,
  PenalidadeEnergiaEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import type { AgenteHabilidadeDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import {
  cabeNoTeste,
  calcularNumerosHabilidade,
  HABILIDADES,
  nomearGrupo,
  NOME_MOMENTO,
  obterCamadaHabilidade,
  type NumeroHabilidadeDto,
} from "@contratados-rpg/shared/motores/v5/habilidades";
import { MAESTRIAS } from "@contratados-rpg/shared/motores/v5/maestrias";
import { TEXTOS_HABILIDADES } from "@contratados-rpg/shared/motores/v5/textos";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { escreverCusto } from "../../escrever-custo";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { HabilidadesAgente } from "../../habilidades-agente";
import { JogoAgente } from "../../jogo-agente";
import { MarcasHabilidade } from "../../marcas-habilidade";
import { normalizar } from "../../normalizar-texto";
import { resumirHabilidade } from "../../resumir-habilidade";
import { escreverNivel, lerNivel, listarOpcoesNivel } from "../../melhorias-nivel";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { CartaHabilidade } from "../carta-habilidade/carta-habilidade.component";
import { EnergiaTurno } from "../energia-turno/energia-turno.component";
import { CatalogoHabilidades } from "../catalogo-habilidades/catalogo-habilidades.component";
import { Escolha } from "../escolha/escolha.component";
import {
  criarRascunho,
  HabilidadePersonalizada,
  type RascunhoHabilidade,
} from "../habilidade-personalizada/habilidade-personalizada.component";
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
  /** A classe e o arquétipo de agora não dão acesso a ela. */
  readonly fora: boolean;
  /** O código para usar; vazio nas Passivas. */
  readonly uso: string;
}

/** Quando a habilidade entra: as colunas da aba, na ordem de um turno de combate. */
type Uso = "ATAQUE" | "REACAO" | "TESTE" | "TURNO" | "PASSIVA" | "IDENTIDADE";

const COLUNAS: readonly { readonly uso: Uso; readonly titulo: string }[] = [
  { uso: "ATAQUE", titulo: "No seu ataque" },
  { uso: "REACAO", titulo: "Quando te atacam" },
  { uso: "TESTE", titulo: "Nos seus testes" },
  { uso: "TURNO", titulo: "No seu turno" },
  { uso: "PASSIVA", titulo: "Sempre valem" },
  { uso: "IDENTIDADE", titulo: "" },
];

/** Uma coluna da aba: um momento de uso, ou os quadros da identidade, um embaixo do outro. */
interface Coluna {
  readonly uso: Uso;
  readonly titulo: string;
  readonly linhas: readonly LinhaHabilidade[];
  readonly personalidade: boolean;
  readonly maestria: boolean;
}

/** As habilidades do agente, separadas por quando entram, com o texto do livro e os números dele. */
@Component({
  selector: "app-habilidades",
  imports: [
    AvisoFicha, Botao, Campo, CartaHabilidade, Cartao, CatalogoHabilidades, Escolha, HabilidadePersonalizada,
    Maestria, Modal, Mutacoes, NumeroAvulso, Personalidade, TextoRegra, TipoHabilidade,
    EnergiaTurno, BotaoIcone, Icone,
  ],
  templateUrl: "./habilidades.component.html",
  styleUrls: [
    "../formulario-ficha.scss", "../_custo.scss", "../_marca-habilidade.scss",
    "./habilidades.component.scss",
  ],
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
  /** De quem é a ficha, para a janela dos tipos. */
  protected readonly dono = computed(() => this.store.ficha()?.nome ?? "");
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

  protected readonly busca = signal("");
  protected readonly colunas = computed<readonly Coluna[]>(() => {
    if (!this.habilidades.formacao()) return [];
    const linhas = this.linhas().filter((linha) => this.bate(
      linha.nome, linha.texto, linha.etiqueta, linha.momento ? NOME_MOMENTO[linha.momento] : "Livre",
    ));
    const identidade = this.listarIdentidade();
    return COLUNAS.map(({ uso, titulo }): Coluna => ({
      uso,
      titulo,
      linhas: linhas.filter((linha) => classificar(linha) === uso),
      personalidade: uso === "IDENTIDADE" && identidade.personalidade,
      maestria: uso === "IDENTIDADE" && identidade.maestria,
    })).filter(({ linhas: daColuna, personalidade, maestria }) =>
      daColuna.length > 0 || personalidade || maestria);
  });

  /** As que a ficha guarda e a formação de agora não dá. */
  protected readonly foraDaFormacao = computed(() =>
    this.linhas().filter(({ fora }) => fora).map(({ nome }) => nome).join(", "));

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

  protected buscar(evento: Event): void {
    this.busca.set((evento.target as HTMLInputElement).value);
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

  private bate(...textos: readonly string[]): boolean {
    return normalizar(textos.join(" ")).includes(normalizar(this.busca()));
  }

  /** Na busca, a Personalidade e a Maestria só ficam se baterem. */
  private listarIdentidade(): { readonly personalidade: boolean; readonly maestria: boolean } {
    const { maestria, personalidade } = this.store.ficha()!.escolhas;
    const semBusca = !this.busca().trim();
    return {
      personalidade: semBusca || Boolean(personalidade && this.bate(
        "Personalidade", personalidade.palavra, personalidade.significado,
        ...personalidade.estagios.map(({ texto }) => texto),
      )),
      maestria: semBusca || Boolean(maestria && this.bate("Maestria", MAESTRIAS[maestria].nome)),
    };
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
      etiqueta: escreverEtiqueta(entrada ? nomearGrupo(grupo) : `Inicial, ${nomearGrupo(grupo)}`,
        entrada),
      fora: !!entrada && obterCamadaHabilidade(habilidade, this.habilidades.formacao()!) === null,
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
        : escreverEtiqueta("Da mesa", entrada),
      fora: false,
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
function escreverEtiqueta(origem: string, entrada: AgenteHabilidadeDto | null): string {
  const nivel = entrada
    && (entrada.nivel === undefined ? "Fora dos Níveis" : `Nível ${entrada.nivel}`);
  return [origem, nivel].filter(Boolean).join(", ");
}

function classificar({ entrada, momento }: LinhaHabilidade): Uso {
  if (momento === MomentoHabilidadeEnum.PASSIVA) return "PASSIVA";
  if (momento === MomentoHabilidadeEnum.REACAO) return "REACAO";
  if (momento === MomentoHabilidadeEnum.INTENSIFICACAO
    || momento === MomentoHabilidadeEnum.REFINAMENTO) return "ATAQUE";
  if (momento !== MomentoHabilidadeEnum.PREPARACAO) return "TURNO";
  // A Preparação que não entra em teste nenhum é de ataque.
  const habilidade = entrada?.habilidade;
  return habilidade && !Object.values(AtributoEnum)
    .some((atributo) => cabeNoTeste(habilidade, atributo)) ? "ATAQUE" : "TESTE";
}
