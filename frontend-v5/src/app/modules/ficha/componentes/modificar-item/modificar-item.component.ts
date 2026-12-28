import {
  Component, computed, inject, input, linkedSignal, output, signal, untracked,
} from "@angular/core";
import { obterPatente } from "@contratados-rpg/shared/motores/v5/carreira";
import type { ModificacaoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import {
  calcularAplicacaoCampo,
  calcularTrocaModificacoes,
  contarVagas,
  ITENS,
  listarModificacoes,
  listarModificacoesAceitas,
  NOME_MODIFICACAO,
  validarItem,
  type ItemAgenteDto,
  type ModificacoesItemDto,
} from "@contratados-rpg/shared/motores/v5/equipamento";
import type { AgenteItemDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import { TEXTOS_MODIFICACOES } from "@contratados-rpg/shared/motores/v5/textos";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { StepInput } from "../../../../shared/ui/stepper/step-input.component";
import { formatarDinheiro } from "../../formatar-numero";
import {
  calcularDevolucao, chamarItem, InventarioAgente, type DevolucaoItem,
} from "../../inventario-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { DadosItem } from "../dados-item/dados-item.component";
import { Escolha } from "../escolha/escolha.component";
import { ItemLista } from "../item-lista/item-lista.component";
import { NumeroAvulso } from "../numero-avulso/numero-avulso.component";
import { TextoRegra } from "../texto-regra/texto-regra.component";

const NA_BASE = "NA_BASE";
const EM_CAMPO = "EM_CAMPO";

/**
 * Põe, sobe e tira as modificações de um item, com a conta do que muda. O que bloqueia e o que
 * passa da Patente avisa e deixa aplicar.
 */
@Component({
  selector: "app-modificar-item",
  imports: [AvisoFicha, Botao, DadosItem, Escolha, ItemLista, Modal, NumeroAvulso, StepInput,
    TextoRegra],
  templateUrl: "./modificar-item.component.html",
  styleUrls: ["../formulario-ficha.scss", "./modificar-item.component.scss"],
})
export class ModificarItem {
  private readonly inventario = inject(InventarioAgente);

  /** O item como está na ficha; `null` com a janela fechada. */
  readonly item = input.required<(AgenteItemDto & ItemAgenteDto) | null>();
  readonly fechou = output<void>();

  /** Como o item vai ficar. Outra pessoa mexendo nele não apaga o que está sendo escolhido. */
  protected readonly rascunho = linkedSignal<string | null, ModificacoesItemDto>({
    source: () => this.item()?.id ?? null,
    computation: () => untracked(this.item)?.modificacoes ?? {},
  });
  protected readonly lugar = signal(NA_BASE);
  private readonly devolucaoPadrao = this.inventario.criando ? "TUDO" : "NADA";
  protected readonly devolucao = signal<DevolucaoItem>(this.devolucaoPadrao);

  protected readonly LUGARES = [
    { valor: NA_BASE, rotulo: "Na base, pagando" }, { valor: EM_CAMPO, rotulo: "Sem pagar" },
  ];
  protected readonly DEVOLUCOES: readonly { valor: DevolucaoItem; rotulo: string }[] = [
    ...(this.inventario.criando ? [{ valor: "TUDO", rotulo: "Tudo" } as const] : []),
    { valor: "NADA", rotulo: "Nada" },
    { valor: "MISSAO", rotulo: "Fim da missão: 75%" },
    { valor: "QUEDA", rotulo: "Queda de Patente: metade" },
  ];
  protected readonly nome = computed(() => {
    const item = this.item();
    return item ? chamarItem(item) : "";
  });
  /** O item com o que está escolhido na janela. */
  protected readonly novo = computed(() => {
    const item = this.item();
    return item && { ...item, modificacoes: this.rascunho() };
  });
  protected readonly vagas = computed(() => {
    const { nome, vagas, empilhamentos } = obterPatente(this.inventario.patente());
    return `${contarVagas(this.rascunho())} de ${vagas} vagas. ${nome} usa até ${empilhamentos} `
      + "de cada modificação.";
  });
  protected readonly avisos = computed(() => {
    const novo = this.novo();
    return novo ? this.conferir(novo, novo.irregular) : [];
  });
  /** Só quem passa da Patente entra na conferência do fim da missão. */
  protected readonly podeFicar = computed(() => {
    const item = this.item();
    return item !== null && !item.irregular
      && this.conferir(item).length > this.conferir(item, true).length;
  });

  protected readonly linhas = computed(() => {
    const item = this.item();
    if (!item) return [];
    const modificacoes = this.rascunho();
    const { categoria } = ITENS[item.item];
    const aceitas = listarModificacoesAceitas(item.item, modificacoes);
    /** As que o item já tem vêm primeiro, e não mudam de lugar enquanto se escolhe. */
    const codigos = new Set([
      ...Object.keys(item.modificacoes), ...Object.keys(aceitas), ...Object.keys(modificacoes),
    ] as ModificacaoEnum[]);
    return [...codigos].map((codigo) => {
      const definicao = aceitas[codigo];
      const quantos = modificacoes[codigo] ?? 0;
      const bloqueia = (definicao?.bloqueia ?? []).map((outra) => NOME_MODIFICACAO[outra]);
      return {
        codigo, quantos,
        nome: NOME_MODIFICACAO[codigo],
        inicial: definicao?.inicial ?? 1,
        maximo: definicao?.maximo ?? quantos,
        texto: TEXTOS_MODIFICACOES[categoria]?.[codigo]
          ?? Object.values(TEXTOS_MODIFICACOES).find((lista) => lista[codigo])?.[codigo] ?? "",
        bloqueia: bloqueia.length > 0 ? `Bloqueia ${bloqueia.join(", ")}.` : "",
      };
    });
  });

  protected readonly troca = computed(() => {
    const item = this.item();
    if (!item) return null;
    const { custo, retirado } = calcularTrocaModificacoes({ item, modificacoes: this.rascunho() });
    const mudou = this.linhas().some(({ codigo, quantos }) =>
      quantos !== (item.modificacoes[codigo] ?? 0))
      || listarModificacoes(item.modificacoes).some(([codigo]) => !this.rascunho()[codigo]);
    const pagar = this.lugar() === NA_BASE;
    const volta = calcularDevolucao(retirado, this.devolucao()) * item.quantidade;
    const total = (pagar ? custo.total : 0) * item.quantidade;
    return {
      mudou, custo, retirado, volta, total,
      quantidade: item.quantidade,
      falta: Math.max(0, total - volta - this.inventario.dinheiro()),
    };
  });
  /** O teste de Intelecto de cada uma que entra, sobe, desce ou sai fora da base. */
  protected readonly testes = computed(() => {
    const item = this.item();
    if (!item || this.lugar() !== EM_CAMPO) return "";
    const novas = this.rascunho();
    const intelecto = this.inventario.intelecto();
    const codigos = new Set([
      ...Object.keys(item.modificacoes), ...Object.keys(novas),
    ] as ModificacaoEnum[]);
    const testes = [...codigos].flatMap((codigo) => {
      const antes = item.modificacoes[codigo] ?? 0;
      const depois = novas[codigo] ?? 0;
      if (antes === depois) return [];
      const { dt } = calcularAplicacaoCampo({
        empilhamento: Math.max(antes, depois), intelecto,
      });
      return `${NOME_MODIFICACAO[codigo]}, DT ${dt}`;
    });
    const { tentativas } = calcularAplicacaoCampo({ empilhamento: 1, intelecto });
    if (tentativas === 0) {
      return "Fora da base, com Intelecto 0 ou menos, o agente não põe nem tira modificações.";
    }
    return `Fora da base é um teste de Intelecto${testes.length ? `: ${testes.join("; ")}` : ""}. `
      + `Até ${tentativas} ${tentativas === 1 ? "tentativa" : "tentativas"} em cada uma por `
      + "descanso. Falhar por 10 ou mais perde a modificação.";
  });

  protected readonly formatarDinheiro = formatarDinheiro;

  /** A que já começa com 2 pula do 0 para o 2, e volta do 2 para o 0. */
  protected mudar(
    { codigo, inicial, quantos }: { codigo: ModificacaoEnum; inicial: number; quantos: number },
    valor: number,
  ): void {
    const novo = valor >= inicial ? valor : valor > quantos ? inicial : 0;
    this.rascunho.update((atual) => Object.fromEntries(
      Object.entries({ ...atual, [codigo]: novo }).filter(([, empilhamentos]) => empilhamentos > 0),
    ));
  }

  protected escolherDevolucao(devolucao: string): void {
    this.devolucao.set(devolucao as DevolucaoItem);
  }

  protected aplicar(): void {
    const item = this.item();
    if (!item) return;
    this.inventario.modificar(item, this.rascunho(), {
      pagar: this.lugar() === NA_BASE, devolucao: this.devolucao(),
    });
    this.fechar();
  }

  protected ficar(): void {
    const item = this.item();
    if (item) this.inventario.ficarAcimaDaPatente(item);
  }

  protected fechar(): void {
    this.lugar.set(NA_BASE);
    this.devolucao.set(this.devolucaoPadrao);
    this.fechou.emit();
  }

  /** Quem ficou com o item acima da Patente já pagou por isso: o limite não volta a avisar. */
  private conferir(item: ItemAgenteDto, semLimite = false): readonly string[] {
    return validarItem({
      item: { ...item, montado: item.montado || semLimite }, patente: this.inventario.patente(),
    });
  }
}
