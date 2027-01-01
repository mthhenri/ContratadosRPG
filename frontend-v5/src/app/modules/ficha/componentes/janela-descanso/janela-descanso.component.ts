import { Component, computed, inject, input, linkedSignal, signal } from "@angular/core";
import {
  DescansoEnum, ItemEnum, LocalDescansoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import { ITENS } from "@contratados-rpg/shared/motores/v5/equipamento";
import { calcularGanhoDescanso } from "@contratados-rpg/shared/motores/v5/gravacao";
import {
  REFEICOES, type DescansoMultiplicadoresCalcularDto,
} from "@contratados-rpg/shared/motores/v5/recuperacao";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { SegmentadoItem } from "../../../../shared/ui/segmentado/segmentado-item.component";
import { Segmentado } from "../../../../shared/ui/segmentado/segmentado.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { formatarDinheiro, formatarNumero } from "../../formatar-numero";
import { FragmentosAgente } from "../../fragmentos-agente";
import { chamarItem, InventarioAgente } from "../../inventario-agente";
import { JogoAgente } from "../../jogo-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { TIPOS_DESCANSO } from "../descanso/tipos-descanso";
import { Escolha } from "../escolha/escolha.component";
import { alternarCodigo, Marcas } from "../marcas/marcas.component";

const EM_CAMPO = "";
const NENHUMA = "";
const NO_REFEITORIO = "BASE:";
type Situacao = "confortavel" | "insalubre" | "interrompido" | "equipamentoDescanso";

/** Um descanso inteiro: onde, com o quê, o que ele devolve e o que ele muda na ficha. */
@Component({
  selector: "app-janela-descanso",
  imports: [AvisoFicha, Botao, Escolha, Marcas, Segmentado, SegmentadoItem],
  templateUrl: "./janela-descanso.component.html",
  styleUrl: "../formulario-ficha.scss",
})
export class JanelaDescanso {
  private readonly store = inject(FichaAgenteStore);
  private readonly fragmentos = inject(FragmentosAgente);
  private readonly inventario = inject(InventarioAgente);
  private readonly jogo = inject(JogoAgente);

  protected readonly TIPOS = TIPOS_DESCANSO;
  protected readonly LUGARES = [
    { valor: EM_CAMPO, rotulo: "Em campo" },
    { valor: LocalDescansoEnum.ALOJAMENTO, rotulo: "Alojamento" },
    { valor: LocalDescansoEnum.ENFERMARIA, rotulo: "Enfermaria" },
  ];
  /** O tipo tocado no quadro do Descanso. */
  readonly inicial = input<DescansoEnum>();

  protected readonly tipo = linkedSignal<string>(() => this.inicial() ?? DescansoEnum.LONGO);
  protected readonly lugar = signal<string>(EM_CAMPO);
  protected readonly refeicao = signal<string>(NENHUMA);
  private readonly ligadas = signal<ReadonlySet<Situacao>>(
    new Set(this.inventario.temEquipamentoDescanso() ? ["equipamentoDescanso"] : []),
  );
  private readonly separar = signal<ReadonlySet<string>>(new Set());

  protected readonly longo = computed(() => this.tipo() === DescansoEnum.LONGO);
  protected readonly naBase = computed(() => this.lugar() !== EM_CAMPO);
  protected readonly explicacao = computed(() =>
    TIPOS_DESCANSO.find(({ tipo }) => tipo === this.tipo())?.explicacao ?? "");
  protected readonly situacoes = computed(() => {
    const opcoes: readonly (readonly [Situacao, string, string, boolean])[] = [
      ["confortavel", "Confortável", "+1×", !this.naBase()],
      ["insalubre", "Insalubre", "−1×", !this.naBase()],
      ["interrompido", "Interrompido", "−1×", true],
      ["equipamentoDescanso", "Equipamento de Descanso", "+1×", true],
    ];
    return opcoes.filter(([, , , cabe]) => cabe).map(([codigo, rotulo, efeito]) =>
      ({ codigo, rotulo, efeito, ligado: this.ligadas().has(codigo) }));
  });
  /** As da mochila e, na Base, as do Refeitório, pela metade do preço. */
  protected readonly refeicoes = computed(() => [
    { valor: NENHUMA, rotulo: "Nenhuma que dê bônus" },
    ...this.inventario.doLivro().filter(({ item }) => item in REFEICOES)
      .map((item) => ({ valor: item.id, rotulo: `${chamarItem(item)}, da mochila` })),
    ...(this.lugar() === EM_CAMPO ? [] : Object.keys(REFEICOES).map((item) => ({
      valor: NO_REFEITORIO + item,
      rotulo: `${ITENS[item as ItemEnum].nome}, no Refeitório, por `
        + formatarDinheiro(ITENS[item as ItemEnum].custo / 2),
    }))),
  ]);
  private readonly comida = computed(() => {
    const valor = this.refeicao();
    if (!this.refeicoes().some((opcao) => opcao.valor === valor)) return null;
    if (valor.startsWith(NO_REFEITORIO)) {
      const item = valor.slice(NO_REFEITORIO.length) as ItemEnum;
      return { item, daMochila: null, preco: ITENS[item].custo / 2 };
    }
    const daMochila = this.inventario.doLivro().find(({ id }) => id === valor);
    return daMochila ? { item: daMochila.item, daMochila, preco: 0 } : null;
  });
  private readonly descanso = computed<DescansoMultiplicadoresCalcularDto>(() => {
    const vale = (codigo: Situacao) =>
      this.situacoes().some((opcao) => opcao.codigo === codigo && opcao.ligado);
    const local = this.lugar();
    return {
      tipo: this.tipo() as DescansoEnum,
      ...(local !== EM_CAMPO && { local: local as LocalDescansoEnum }),
      confortavel: vale("confortavel"), insalubre: vale("insalubre"),
      interrompido: vale("interrompido"), equipamentoDescanso: vale("equipamentoDescanso"),
      ...(this.comida() && { refeicao: this.comida()!.item }),
    };
  });
  protected readonly ganho = computed(() => {
    const ficha = this.store.ficha();
    if (!ficha) return null;
    const { energia, vida } = calcularGanhoDescanso({ ficha, descanso: this.descanso() });
    return { energia: formatarNumero(energia), vida: formatarNumero(vida) };
  });
  protected readonly morrendo = computed(() =>
    (this.store.ficha()?.estado.dtMorrendo ?? null) !== null);
  protected readonly pares = computed(() => this.fragmentos.pares().map((item) =>
    ({ codigo: item.id, rotulo: chamarItem(item), ligado: this.separar().has(item.id) })));

  protected alternarSituacao(codigo: string): void {
    this.ligadas.update((atual) => {
      const novas = new Set(alternarCodigo(atual, codigo as Situacao));
      if (codigo === "confortavel") novas.delete("insalubre");
      if (codigo === "insalubre") novas.delete("confortavel");
      return novas;
    });
  }

  protected alternarPar(id: string): void {
    this.separar.update((atual) => alternarCodigo(atual, id));
  }

  protected descansar(): void {
    const comida = this.comida();
    this.jogo.descansar(
      this.descanso(), this.longo() ? [...this.separar()] : [],
      ...(comida?.daMochila ? this.inventario.listarMudancasGastar(comida.daMochila) : []),
      ...(comida?.preco
        ? [{ tipo: "SOMAR", parte: "estado.dinheiro", diferenca: -comida.preco } as const] : []),
    );
    this.jogo.fechar();
  }
}
