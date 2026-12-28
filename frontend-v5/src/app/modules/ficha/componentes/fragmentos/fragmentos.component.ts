import { Component, computed, inject, signal } from "@angular/core";
import { MoldeDomEnum, UsoFragmentoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type { NumerosDomDto } from "@contratados-rpg/shared/motores/v5/ficha";
import {
  NOME_MOLDE_DOM, nomearModulo, validarFragmentos,
} from "@contratados-rpg/shared/motores/v5/fragmentos";
import type { AgenteFragmentoDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import { TEXTOS_MOLDES } from "@contratados-rpg/shared/motores/v5/textos";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import {
  FragmentosAgente, NOME_FORMA, nomearDom, nomearFragmento,
} from "../../fragmentos-agente";
import { chamarItem, InventarioAgente } from "../../inventario-agente";
import { JogoAgente } from "../../jogo-agente";
import { escreverTipoDano } from "../../tipos-dano";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { DadosDom } from "../dados-dom/dados-dom.component";
import {
  criarRascunhoFragmento, EditarFragmento, type RascunhoFragmento,
} from "../editar-fragmento/editar-fragmento.component";
import { Escolha } from "../escolha/escolha.component";
import { FimDaCena } from "../fim-da-cena/fim-da-cena.component";
import { GrupoLista } from "../grupo-lista/grupo-lista.component";
import { ItemLista } from "../item-lista/item-lista.component";
import { NumeroAvulso } from "../numero-avulso/numero-avulso.component";
import { TextoRegra } from "../texto-regra/texto-regra.component";
import { TirarFragmento } from "../tirar-fragmento/tirar-fragmento.component";

const { ACOPLADO, FORJADO, NA_CARNE, NO_ESTOJO, SOLTO } = UsoFragmentoEnum;

type Janela = "ACOPLAR" | "TIRAR";
/** O que um botão da linha faz. */
interface Acao {
  readonly nome: string;
  readonly fazer: () => void;
}

/** Os Fragmentos do agente: onde cada um está, quanto custa e o que o Dom faz agora. */
@Component({
  selector: "app-fragmentos",
  imports: [
    AvisoFicha, Botao, Cartao, DadosDom, EditarFragmento, Escolha, EstadoVazio,
    FimDaCena, GrupoLista, ItemLista, Modal, NumeroAvulso, TextoRegra, TirarFragmento,
  ],
  templateUrl: "./fragmentos.component.html",
  styleUrls: ["../formulario-ficha.scss", "./fragmentos.component.scss"],
})
export class Fragmentos {
  private readonly store = inject(FichaAgenteStore);
  private readonly fragmentos = inject(FragmentosAgente);
  private readonly inventario = inject(InventarioAgente);
  private readonly jogo = inject(JogoAgente);
  private readonly confirmacao = inject(ConfirmacaoService);

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly criarRascunhoFragmento = criarRascunhoFragmento;
  protected readonly rascunho = signal<RascunhoFragmento | null>(null);
  private readonly aberto = signal<{ readonly id: string; readonly janela: Janela } | null>(null);
  protected readonly acoplando = computed(() => this.obterAberto("ACOPLAR"));
  protected readonly tirando = computed(() => this.obterAberto("TIRAR"));
  protected readonly itemEscolhido = signal("");
  protected readonly itensLivres = computed(() => this.fragmentos.itensLivres().map((item) =>
    ({ valor: item.id, rotulo: chamarItem(item) + (item.emUso ? "" : " (guardado)") })));

  protected readonly temFragmentos = computed(() => this.fragmentos.lista().length > 0);
  /** Com Amplificadores, o botão do fim da cena fica no cartão deles. */
  protected readonly mostraFimDaCena = computed(() => this.temFragmentos() && !this.emAnomalia()
    && (this.store.ficha()?.escolhas.amplificadores ?? []).length === 0);
  protected readonly custo = computed(() => this.store.agente()?.custoFragmentos.conta);
  protected readonly emAnomalia = computed(
    () => this.store.ficha()?.estado.emAnomaliaBiologica ?? false,
  );
  protected readonly podeAnomalia = computed(() => !this.emAnomalia()
    && (this.store.agente()?.custoFragmentos.permiteAnomaliaBiologica ?? false));
  protected readonly rejeicao = computed(
    () => this.store.ficha()?.estado.rejeicaoBiologica ?? false,
  );
  protected readonly avisos = computed(() => {
    const agente = this.store.agente();
    if (!agente) return "";
    const { custoFragmentos, energiaSemFragmentos, pisoEnergia } = agente;
    const { total } = custoFragmentos.conta;
    return [
      total > 0 && energiaSemFragmentos - total < pisoEnergia
        && `Os fragmentos levam a Energia máxima abaixo do piso, que é ${pisoEnergia}: um deles `
        + "precisa de um Estojo de Contenção.",
      ...new Set(validarFragmentos(this.fragmentos.lista(), this.inventario.doLivro())),
    ].filter(Boolean).join(" ");
  });

  protected readonly grupos = computed(() => {
    const linhas = this.fragmentos.lista().map((fragmento) => this.descrever(fragmento));
    return [
      {
        titulo: "Impostos", marca: "energia" as const,
        linhas: linhas.filter(({ imposto }) => imposto),
      },
      {
        titulo: "Soltos e contidos", marca: "neutra" as const,
        linhas: linhas.filter(({ imposto }) => !imposto),
      },
    ].filter((grupo) => grupo.linhas.length > 0);
  });

  protected editar(fragmento: AgenteFragmentoDto): void {
    this.rascunho.set({
      ...fragmento, forma: fragmento.forma ?? this.lerForma(fragmento.uso),
    });
  }

  protected abrir(janela: Janela, { id }: AgenteFragmentoDto): void {
    this.itemEscolhido.set(this.itensLivres()[0]?.valor ?? "");
    this.aberto.set({ id, janela });
  }

  protected fechar(): void {
    this.aberto.set(null);
  }

  protected acoplar(fragmento: AgenteFragmentoDto): void {
    this.fragmentos.acoplar(fragmento, this.itemEscolhido());
    this.fechar();
  }

  protected encerrarRejeicao(): void {
    this.fragmentos.encerrarRejeicao();
  }

  protected async ativarAnomalia(): Promise<void> {
    const ativou = await this.confirmacao.confirmar({
      titulo: "Anomalia Biológica",
      mensagem: "Dura até o fim da cena e não pode ser desfeita. Todos os fragmentos despertam, "
        + "sem Exigência. O agente sofre −1 dado em todos os testes e fica Exposto. Morrer assim "
        + "não tem volta: ele se levanta como criatura.",
      rotuloConfirmar: "Deixar as criaturas assumirem",
    });
    if (ativou) this.fragmentos.ativarAnomaliaBiologica();
  }

  private obterAberto(janela: Janela): AgenteFragmentoDto | null {
    const aberto = this.aberto();
    return aberto?.janela === janela
      ? this.fragmentos.lista().find(({ id }) => id === aberto.id) ?? null : null;
  }

  private lerForma(uso: UsoFragmentoEnum) {
    return uso === ACOPLADO || uso === FORJADO ? uso : NA_CARNE;
  }

  private descrever(fragmento: AgenteFragmentoDto) {
    const { custo, doms, uso } = this.fragmentos.numerar(fragmento)
      ?? { custo: 0, doms: [], uso: fragmento.uso };
    const item = this.inventario.itens().find(({ id }) => id === fragmento.itemId);
    const forma = fragmento.forma ?? this.lerForma(fragmento.uso);
    const nomeItem = item ? chamarItem(item) : "um item que saiu da ficha";
    const lugar = {
      [NA_CARNE]: NOME_FORMA[NA_CARNE], [ACOPLADO]: `Acoplado em ${nomeItem}`,
      [FORJADO]: `Forjado em ${nomeItem}`, [SOLTO]: `Solto, para ${this.escreverForma(forma)}`,
      [NO_ESTOJO]: `Contido, para ${this.escreverForma(forma)}`,
    }[uso];
    const desperto = uso !== NO_ESTOJO && doms.some((dom) => dom.desperto);
    return {
      fragmento, doms,
      nome: nomearFragmento(fragmento),
      imposto: uso === NA_CARNE || uso === ACOPLADO || uso === FORJADO,
      etiqueta: [
        fragmento.nome && nomearModulo(fragmento.modulo), lugar,
        fragmento.formaNatural && "forma natural", desperto ? "Desperto" : "Adormecido",
      ].filter(Boolean).join(", "),
      custo: custo > 0 ? `−${custo} E` : "",
      desligados: this.explicarDesligados(doms, item?.quebrado, uso),
      textos: [
        { rotulo: "Dom", texto: fragmento.efeito }, { rotulo: "Fome", texto: fragmento.fome },
        { rotulo: "Exigência", texto: fragmento.exigencia },
      ].filter(({ texto }) => texto),
      livro: doms.map(({ dom: { molde } }) => `${NOME_MOLDE_DOM[molde]}: ${TEXTOS_MOLDES[molde]}`)
        .join("\n"),
      acoes: this.podeEditar() ? this.listarAcoes(fragmento, uso, forma, doms) : [],
      espera: Boolean(fragmento.exigenciaQuebrada),
    };
  }

  private escreverForma(forma: ReturnType<Fragmentos["lerForma"]>): string {
    return forma === NA_CARNE ? "a carne" : forma === ACOPLADO ? "um item" : "virar um item";
  }

  /** Por que um Dom não muda a ficha agora. */
  private explicarDesligados(
    doms: readonly NumerosDomDto[], quebrado: boolean | undefined, uso: UsoFragmentoEnum,
  ): string {
    const repetidos = doms.filter(({ situacao }) => situacao === "REPETIDO")
      .map(({ dom }) => nomearDom(dom));
    if (repetidos.length > 0) {
      return `${repetidos.join(" e ")}: não vale, porque outro fragmento tem um Dom igual e maior.`;
    }
    if (doms.every(({ situacao }) => situacao !== "DESLIGADO")) return "";
    if (uso === SOLTO) return "Solto, o Dom não vale, mas ele custa Energia e pesa 1.";
    if (uso === NO_ESTOJO) return "Contido, é inerte: não custa Energia e não desperta.";
    return quebrado ? "O item está Quebrado, e o Dom parou até o reparo."
      : "O item está guardado, e o Dom só vale com ele em uso.";
  }

  private listarAcoes(
    fragmento: AgenteFragmentoDto, uso: UsoFragmentoEnum,
    forma: ReturnType<Fragmentos["lerForma"]>, doms: readonly NumerosDomDto[],
  ): readonly Acao[] {
    const { fragmentos } = this;
    const acoes: (Acao | false)[] = [
      uso === SOLTO && forma === NA_CARNE
        && { nome: "Impor na carne", fazer: () => fragmentos.imporNaCarne(fragmento) },
      uso === SOLTO && forma === ACOPLADO
        && { nome: "Acoplar", fazer: () => this.abrir("ACOPLAR", fragmento) },
      uso === SOLTO && fragmentos.estojoLivre() !== null
        && { nome: "Guardar no Estojo", fazer: () => fragmentos.guardar(fragmento) },
      uso === NA_CARNE && { nome: "Arrancar", fazer: () => fragmentos.soltar(fragmento) },
      uso === ACOPLADO && { nome: "Desacoplar", fazer: () => fragmentos.soltar(fragmento) },
      uso === NO_ESTOJO && { nome: "Tirar do Estojo", fazer: () => fragmentos.soltar(fragmento) },
      ...(this.emAnomalia() || uso === NO_ESTOJO ? [] : [
        !fragmento.desperto && !fragmento.exigenciaQuebrada
          && { nome: "Cumpriu a Fome", fazer: () => fragmentos.despertar(fragmento) },
        Boolean(fragmento.desperto)
          && { nome: "Quebrou a Exigência", fazer: () => fragmentos.quebrarExigencia(fragmento) },
      ]),
      ...doms.filter(({ situacao }) => situacao === "VALE")
        .flatMap((dados) => [
          ...this.rolarDom(dados), this.criarAcaoDom(fragmento, dados),
        ]),
    ];
    return acoes.filter((acao): acao is Acao => acao !== false);
  }

  /** O dano e a cura do Dom que têm dados. */
  private rolarDom({ dom, numeros }: NumerosDomDto): readonly Acao[] {
    return numeros.flatMap(({ rotulo, tipos, valor }) => {
      if (!("dados" in valor)) return [];
      const cura = rotulo === "Cura";
      const formula = { dados: valor.dados, fixo: valor.fixo };
      return [{
        nome: cura ? "Rolar a cura" : "Rolar o dano",
        fazer: () => this.jogo.abrir({
          janela: "FORMULA", titulo: nomearDom(dom), formula, cura,
          nota: cura ? "" : `Dano ${tipos.map(escreverTipoDano).join(" e ")}.`,
        }),
      }];
    });
  }

  /** O que o jogador dispara no próprio Dom: o Fenômeno e o gatilho do Sustento Mental. */
  private criarAcaoDom(
    fragmento: AgenteFragmentoDto, { dom, outros }: NumerosDomDto,
  ): Acao | false {
    const { fragmentos } = this;
    if (dom.molde === MoldeDomEnum.FENOMENO) {
      const restam = (outros.usosPorCena ?? 0) - (fragmento.usosCena ?? 0);
      return restam > 0 && {
        nome: `Usar o Fenômeno (${restam === 1 ? "resta 1" : `restam ${restam}`})`,
        fazer: () => fragmentos.usarFenomeno(fragmento),
      };
    }
    if (dom.molde !== MoldeDomEnum.SUSTENTO || dom.opcao !== "MENTAL") return false;
    const ativo = this.store.ficha()?.estado.sustentoMentalAtivo ?? false;
    return !ativo
      && { nome: "Gatilho do Sustento", fazer: () => fragmentos.definirSustentoMental(true) };
  }
}
