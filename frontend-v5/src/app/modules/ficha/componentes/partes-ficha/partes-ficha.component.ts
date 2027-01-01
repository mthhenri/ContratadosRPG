import {
  afterNextRender, booleanAttribute, Component, computed, ElementRef, inject, Injector, input, linkedSignal, output, DestroyRef, signal, viewChild,
} from "@angular/core";

import { acentoDaCor, TemaService } from "../../../../core/services/tema.service";

import { Icone, type IconeNome } from "../../../../shared/icone/icone.component";
import { Aba } from "../../../../shared/ui/abas/aba.component";
import { AbaPainel } from "../../../../shared/ui/abas/aba-painel.directive";
import { Abas } from "../../../../shared/ui/abas/abas.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { RegistroRolagens } from "../../registro-rolagens";
import { criarTelaEstreita } from "../../tela-estreita";
import { Amplificadores } from "../amplificadores/amplificadores.component";
import { Ataques } from "../ataques/ataques.component";
import { Combinacoes } from "../combinacoes/combinacoes.component";
import { Atributos } from "../atributos/atributos.component";
import { Condicoes } from "../condicoes/condicoes.component";
import { ContaAberta } from "../conta-aberta/conta-aberta.component";
import { Descanso } from "../descanso/descanso.component";
import { Defesas } from "../defesas/defesas.component";
import { Dinheiro } from "../dinheiro/dinheiro.component";
import { EnergiaTurno } from "../energia-turno/energia-turno.component";
import type { DestinoFicha } from "../faixa-copia/faixa-copia.component";
import { Fragmentos } from "../fragmentos/fragmentos.component";
import { Habilidades } from "../habilidades/habilidades.component";
import { Anotacoes } from "../anotacoes/anotacoes.component";
import { Historia } from "../historia/historia.component";
import { Identidade } from "../identidade/identidade.component";
import { Inventario } from "../inventario/inventario.component";
import { JanelasJogo } from "../janelas-jogo/janelas-jogo.component";
import { MontadorCombinacao } from "../montador-combinacao/montador-combinacao.component";
import { MontadorFicha } from "../montador-ficha/montador-ficha.component";
import { Lesoes } from "../lesoes/lesoes.component";
import { MochilaRapida } from "../mochila-rapida/mochila-rapida.component";
import { NiveisHabilidades } from "../niveis-habilidades/niveis-habilidades.component";
import { Rolar } from "../rolar/rolar.component";
import { Origem } from "../origem/origem.component";
import { Personalidade } from "../personalidade/personalidade.component";
import { Sanidade } from "../sanidade/sanidade.component";
import { Testes } from "../testes/testes.component";
import { TopoFicha } from "../topo-ficha/topo-ficha.component";
import { Turno } from "../turno/turno.component";
import { UltimasRolagens } from "../ultimas-rolagens/ultimas-rolagens.component";

type AbaFicha =
  | "FICHA" | "HABILIDADES" | "MOCHILA" | "QUEM" | "LESOES" | "ROLAGENS" | "ANOTACOES";

interface OpcaoAba {
  readonly valor: AbaFicha;
  /** Como a aba aparece no endereço da página (`?aba=`). */
  readonly endereco: string;
  readonly rotulo: string;
  readonly icone: IconeNome;
}

const ABAS: readonly OpcaoAba[] = [
  { valor: "FICHA", endereco: "ficha", rotulo: "Ficha", icone: "visao-geral" },
  { valor: "HABILIDADES", endereco: "habilidades", rotulo: "Habilidades", icone: "habilidades" },
  { valor: "MOCHILA", endereco: "equipamento", rotulo: "Equipamento", icone: "inventario" },
  { valor: "QUEM", endereco: "quem", rotulo: "Quem é", icone: "agente" },
  { valor: "LESOES", endereco: "lesoes", rotulo: "Lesões", icone: "machucado" },
  { valor: "ROLAGENS", endereco: "rolagens", rotulo: "Rolagens", icone: "d20" },
  { valor: "ANOTACOES", endereco: "anotacoes", rotulo: "Anotações", icone: "anotacoes" },
];

/** As partes da ficha aberta, na página dela ou dentro de uma campanha. */
@Component({
  selector: "app-partes-ficha",
  imports: [
    Combinacoes,
    Aba, AbaPainel, Abas, Amplificadores, Ataques, Atributos, Condicoes, ContaAberta, Defesas, Dinheiro,
    Anotacoes, Fragmentos, Habilidades, Historia, Icone, Identidade, Inventario, JanelasJogo, Lesoes,
    MontadorCombinacao,
    MontadorFicha,
    NiveisHabilidades, Origem, Rolar, Sanidade, Testes, TopoFicha, Turno,
    UltimasRolagens, EnergiaTurno, MochilaRapida, Personalidade, Descanso,
  ],
  templateUrl: "./partes-ficha.component.html",
  styleUrl: "./partes-ficha.component.scss",
  // Dentro da ficha, o acento é a cor dela; sem cor, segue o do site.
  host: {
    "[style.--accent]": "acento()?.acento ?? null",
    "[style.--accent-text]": "acento()?.texto ?? null",
    "[style.--accent-hover]": "acento()?.sobre ?? null",
    "[style.--accent-press]": "acento()?.pressionado ?? null",
    "[class.partes-cheia]": "preencher() && aba() === 'FICHA'",
  },
})
export class PartesFicha {
  /** Quem hospeda pede a aba Ficha em uma coluna só, mesmo com largura para mais. */
  readonly umaColuna = input.required<boolean>();
  /** Quem hospeda tem altura fixa: numa tela grande, a aba Ficha vai até o pé. */
  readonly preencher = input(false, { transform: booleanAttribute });
  /** A aba que o endereço pede; quem hospeda sem endereço próprio não passa nada. */
  readonly abaPedida = input<string>();
  /** A aba que o jogador abriu, como vai no endereço; `null` na primeira. */
  readonly abriuAba = output<string | null>();

  private readonly store = inject(FichaAgenteStore);
  private readonly tema = inject(TemaService);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injetor = inject(Injector);
  protected readonly podeEditar = this.store.podeEditar;
  protected readonly acento = computed(() => {
    const cor = this.store.ficha()?.cor;
    return cor ? acentoDaCor(cor, this.tema.base()) : null;
  });
  /** No celular, os atributos descem para a aba Ficha e as abas ficam logo abaixo do topo. */
  protected readonly celular = criarTelaEstreita("(max-width: 640px)");
  /** As Anotações são só de quem pode mudar a ficha. */
  protected readonly abas = computed(
    () => ABAS.filter(({ valor }) => valor !== "ANOTACOES" || this.podeEditar()),
  );
  private readonly escolhida = linkedSignal<AbaFicha | null>(
    () => ABAS.find(({ endereco }) => endereco === this.abaPedida())?.valor ?? null,
  );
  protected readonly aba = computed(() => {
    const escolhida = this.escolhida();
    return this.abas().find(({ valor }) => valor === escolhida)?.valor ?? this.abas()[0].valor;
  });
  /** Uma aba já aberta continua montada: trocar de aba não perde o que estava sendo escrito. */
  protected readonly visitadas = linkedSignal<AbaFicha, ReadonlySet<AbaFicha>>({
    source: this.aba,
    computation: (aba, antes) => new Set([...(antes?.value ?? []), aba]),
  });

  private readonly sentinela = viewChild<ElementRef<HTMLElement>>("sentinela");
  /** A barra das abas está presa no alto, por cima do que rola. */
  protected readonly presa = signal(false);

  constructor() {
    inject(RegistroRolagens);
    const destruir = inject(DestroyRef);
    afterNextRender(() => {
      const marca = this.sentinela()?.nativeElement;
      if (!marca || typeof IntersectionObserver === "undefined") return;
      // Com a tela ocupada os avisos chegam em lote, e vale o último. Sem altura, a ficha está
      // escondida, e a barra não está presa em nada.
      const observador = new IntersectionObserver((entradas) => {
        const { isIntersecting, boundingClientRect } = entradas.at(-1)!;
        const { height, top } = boundingClientRect;
        this.presa.set(!isIntersecting && height > 0 && top < window.innerHeight);
      });
      observador.observe(marca);
      destruir.onDestroy(() => observador.disconnect());
    });
  }

  abrirAba(valor: string): void {
    this.escolhida.set(valor as AbaFicha);
    const aba = ABAS.find((opcao) => opcao.valor === valor);
    this.abriuAba.emit(aba && aba !== ABAS[0] ? aba.endereco : null);
  }

  /** Abre a aba e leva até o quadro, que pode só existir depois de ela aparecer. */
  irPara({ aba, alvo }: DestinoFicha): void {
    this.abrirAba(aba);
    afterNextRender(() => this.elemento.nativeElement
      .querySelector(`#painel-${aba} ${alvo}`)
      ?.scrollIntoView?.({ behavior: "smooth", block: "start" }), { injector: this.injetor });
  }

  /** A aba à vista continua sendo ela quando mudar quantas colunas cabem. */
  fixarAba(): void {
    this.escolhida.set(this.aba());
  }
}
