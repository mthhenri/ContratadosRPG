import {
  Component, computed, effect, inject, input, output, signal, untracked,
} from "@angular/core";
import { obterPatente } from "@contratados-rpg/shared/motores/v5/carreira";
import {
  ItemEnum, ModuloFragmentoEnum, MoldeDomEnum, UsoFragmentoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import { ITENS } from "@contratados-rpg/shared/motores/v5/equipamento";
import {
  contarMoldes, MERCADO_FRAGMENTO, MODULOS, nomearModulo, podeComprarFragmento, podeForjar,
  type DomDto,
} from "@contratados-rpg/shared/motores/v5/fragmentos";
import type {
  AgenteFragmentoDto, FormaFragmentoDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { formatarDinheiro } from "../../formatar-numero";
import {
  FragmentosAgente, NOME_FORMA, type EntradaFragmento, type FragmentoNovo,
} from "../../fragmentos-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { DadosDom } from "../dados-dom/dados-dom.component";
import { Escolha } from "../escolha/escolha.component";
import { criarDom, EscolhaDom } from "../escolha-dom/escolha-dom.component";

const { ACOPLADO, FORJADO, NA_CARNE, SOLTO } = UsoFragmentoEnum;

/** O que o formulário abre: um fragmento da ficha ou um novo, sem código. */
export type RascunhoFragmento = FragmentoNovo & Pick<AgenteFragmentoDto, "itemId"> & {
  readonly id: string | null; readonly uso: UsoFragmentoEnum;
};

export function criarRascunhoFragmento(): RascunhoFragmento {
  return {
    id: null, modulo: ModuloFragmentoEnum.VII, forma: NA_CARNE, uso: SOLTO,
    doms: [criarDom(MoldeDomEnum.DANO)],
  };
}

const TEXTOS = [
  { campo: "efeito", rotulo: "Gatilho e jeito do Dom" },
  { campo: "fome", rotulo: "Fome" },
  { campo: "exigencia", rotulo: "Exigência" },
] as const;
type CampoTexto = "nome" | typeof TEXTOS[number]["campo"];

const EXPLICA_FORMA: Readonly<Record<FormaFragmentoDto, string>> = {
  [NA_CARNE]: "Entra no corpo, e o Dom vale sempre. Arrancar dá Rejeição Biológica até o fim do "
    + "dia.",
  [ACOPLADO]: "Vai num item, e o Dom vale quando o agente o usa. Pode trocar de item e de dono.",
  [FORJADO]: "Vira uma arma ou Proteção da loja, de graça. É para sempre: ele não volta a ser um "
    + "fragmento solto.",
};

/** Põe um fragmento na ficha ou corrige o que já está nela, com os números à vista. */
@Component({
  selector: "app-editar-fragmento",
  imports: [AvisoFicha, Botao, Campo, DadosDom, Escolha, EscolhaDom, Modal],
  templateUrl: "./editar-fragmento.component.html",
  styleUrl: "../formulario-ficha.scss",
})
export class EditarFragmento {
  private readonly fragmentos = inject(FragmentosAgente);

  readonly inicial = input.required<RascunhoFragmento | null>();
  readonly fechou = output<void>();

  protected readonly rascunho = signal<RascunhoFragmento | null>(null);
  protected readonly entrada = signal<EntradaFragmento>("SEM_PAGAR");
  protected readonly forjar = signal<ItemEnum>(ItemEnum.ARMA_LEVE);

  protected readonly FORJADO = FORJADO;
  protected readonly TEXTOS = TEXTOS;
  protected readonly ENTRADAS: readonly { valor: EntradaFragmento; rotulo: string }[] = [
    { valor: "SEM_PAGAR", rotulo: "Extraído, ou sem pagar" },
    { valor: "COMPRADO", rotulo: "Comprado no LDA" },
  ];
  protected readonly MODULOS = MODULOS.map((modulo) =>
    ({ valor: modulo, rotulo: nomearModulo(modulo) }));
  protected readonly FORMAS = Object.entries(NOME_FORMA).map(([valor, rotulo]) =>
    ({ valor, rotulo }));
  protected readonly FORJAVEIS = Object.values(ItemEnum).filter(podeForjar)
    .map((item) => ({ valor: item, rotulo: ITENS[item].nome }));

  protected readonly comprado = computed(() => this.entrada() === "COMPRADO");
  protected readonly explicaForma = computed(
    () => EXPLICA_FORMA[this.rascunho()?.forma ?? NA_CARNE],
  );

  /** Os números como vão ficar, e o que avisar antes de pôr. */
  protected readonly vista = computed(() => {
    const rascunho = this.rascunho();
    if (!rascunho) return null;
    const fragmento = { ...rascunho, id: rascunho.id ?? "novo" };
    const numeros = this.fragmentos.numerar(fragmento);
    const mercado = MERCADO_FRAGMENTO[rascunho.modulo];
    const compra = rascunho.id === null && this.comprado();
    const falta = compra && mercado ? mercado.compra - this.fragmentos.dinheiro() : 0;
    return {
      custo: numeros?.custo ?? 0,
      doms: numeros?.doms ?? [],
      botao: rascunho.id ? "Salvar"
        : compra && mercado ? `Comprar por ${formatarDinheiro(mercado.compra)}` : "Pôr na ficha",
      avisos: [
        !this.fragmentos.cabe(fragmento) && "Leva a Energia máxima abaixo do piso: só pode ser "
          + "carregado num Estojo de Contenção.",
        compra && !mercado && "O LDA não vende o Módulo Zero.",
        compra && mercado && !podeComprarFragmento(rascunho.modulo, this.fragmentos.patente())
          && `O LDA só vende este Módulo a partir de ${obterPatente(mercado.patenteMinima).nome}.`,
        falta > 0 && `Faltam ${formatarDinheiro(falta)}.`,
      ].filter(Boolean).join(" "),
    };
  });

  constructor() {
    effect(() => {
      const inicial = this.inicial();
      untracked(() => {
        this.rascunho.set(inicial);
        this.entrada.set("SEM_PAGAR");
        this.forjar.set(ItemEnum.ARMA_LEVE);
      });
    });
  }

  protected preencher(campos: Partial<RascunhoFragmento>): void {
    this.rascunho.update((atual) => atual && { ...atual, ...campos });
  }

  /** Do III em diante são dois moldes, e diferentes. */
  protected escolherModulo(modulo: string): void {
    const doms = this.rascunho()?.doms ?? [];
    const novo = modulo as ModuloFragmentoEnum;
    const outro = Object.values(MoldeDomEnum)
      .find((molde) => doms.every((dom) => dom.molde !== molde))!;
    this.preencher({
      modulo: novo, doms: [...doms, criarDom(outro)].slice(0, contarMoldes(novo)),
    });
  }

  protected mudarDom(indice: number, dom: DomDto): void {
    const { doms = [] } = this.rascunho() ?? {};
    this.preencher({ doms: doms.map((atual, posicao) => (posicao === indice ? dom : atual)) });
  }

  protected escolherForma(forma: string): void {
    this.preencher({ forma: forma as FormaFragmentoDto });
  }

  protected escolherEntrada(entrada: string): void {
    this.entrada.set(entrada as EntradaFragmento);
  }

  protected escolherItem(item: string): void {
    this.forjar.set(item as ItemEnum);
  }

  protected ler(campo: CampoTexto, evento: Event): void {
    this.preencher({
      [campo]: (evento.target as HTMLInputElement | HTMLTextAreaElement).value,
    });
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    const [antes, rascunho] = [this.inicial(), this.rascunho()];
    if (!antes || !rascunho) return;
    const textos = Object.fromEntries((["nome", "efeito", "fome", "exigencia"] as const)
      .map((campo) => [campo, rascunho[campo]?.trim() || undefined]));
    const { forma, modulo, doms, formaNatural } = rascunho;
    if (rascunho.id === null) {
      this.fragmentos.adicionar({
        forma, modulo, doms, ...(formaNatural && { formaNatural }), ...textos,
      }, this.entrada(), this.forjar());
    } else {
      // Vai só o que mudou: outra pessoa pode estar mexendo no resto.
      const novo = { modulo, doms, formaNatural: formaNatural || undefined, ...textos };
      this.fragmentos.alterar(rascunho.id, Object.fromEntries(Object.entries(novo)
        .filter(([campo, valor]) => JSON.stringify(valor ?? null)
          !== JSON.stringify(antes[campo as keyof RascunhoFragmento] || null))
        .map(([campo, valor]) => [campo, valor ?? null])));
    }
    this.fechou.emit();
  }
}
