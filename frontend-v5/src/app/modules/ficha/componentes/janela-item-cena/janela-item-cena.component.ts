import { Component, computed, inject, input, linkedSignal, signal } from "@angular/core";
import {
  AtributoEnum, CategoriaItemEnum, HabilidadeEnum, type ModificacaoEnum, type TipoDanoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import {
  calcularReativacao,
  ITENS,
  listarModificacoesAceitas,
  listarSobrecarregaveis,
  NOME_MODIFICACAO,
  PROTECOES,
  type ItemAgenteDto,
} from "@contratados-rpg/shared/motores/v5/equipamento";
import type {
  AgenteEfeitoDto, AgenteItemDto, MudancaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { HABILIDADES } from "@contratados-rpg/shared/motores/v5/habilidades";
import { TEXTOS_HABILIDADES } from "@contratados-rpg/shared/motores/v5/textos";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { chamarItem, InventarioAgente } from "../../inventario-agente";
import { cabeNaCena, HABILIDADES_NA_CENA, type HabilidadeNaCena } from "../../itens-na-cena";
import { criarCodigo, JogoAgente, type PedidoItemCena } from "../../jogo-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { Escolha } from "../escolha/escolha.component";
import { Marcas } from "../marcas/marcas.component";
import { TextoRegra } from "../texto-regra/texto-regra.component";

const { MODIFICACAO_IMPROVISADA, REFORCO, SOBRECARREGAR } = HabilidadeEnum;

/** O que uma habilidade dá a um item até o fim da cena, e o teste que o traz de volta depois. */
@Component({
  selector: "app-janela-item-cena",
  imports: [AvisoFicha, Botao, Escolha, Marcas, TextoRegra],
  templateUrl: "./janela-item-cena.component.html",
  styleUrl: "../formulario-ficha.scss",
})
export class JanelaItemCena {
  private readonly store = inject(FichaAgenteStore);
  private readonly inventario = inject(InventarioAgente);
  private readonly jogo = inject(JogoAgente);

  readonly pedido = input.required<PedidoItemCena>();

  protected readonly HABILIDADES = HABILIDADES_NA_CENA
    .map((habilidade) => ({ valor: habilidade, rotulo: HABILIDADES[habilidade].nome }));
  /** Quem veio da habilidade já a pagou, e não troca. */
  protected readonly fixa = computed(() => this.pedido().habilidade !== undefined);
  protected readonly habilidade = linkedSignal<string>(() => this.pedido().habilidade
    ?? HABILIDADES_NA_CENA.find((habilidade) => this.jogo.conhecidas().has(habilidade))
    ?? SOBRECARREGAR);
  protected readonly itemId = linkedSignal(() => this.pedido().id ?? "");
  protected readonly modificacao = linkedSignal<string, string>({
    source: () => `${this.habilidade()} ${this.itemId()}`, computation: () => "",
  });
  private readonly semCobrar = signal(false);

  protected readonly texto = computed(() =>
    TEXTOS_HABILIDADES[this.habilidade() as HabilidadeEnum]);
  protected readonly nome = computed(() => HABILIDADES[this.habilidade() as HabilidadeEnum].nome);
  protected readonly itens = computed(() => this.inventario.doLivro()
    .filter((item) => cabeNaCena(this.habilidade() as HabilidadeNaCena, item))
    .map((item) => ({ valor: item.id, rotulo: chamarItem(item) })));
  protected readonly item = computed(() =>
    this.inventario.doLivro().find(({ id }) => id === this.itemId()) ?? null);
  protected readonly pedeModificacao = computed(() => this.habilidade() !== REFORCO);
  protected readonly modificacoes = computed(() => {
    const item = this.item();
    if (!item || !this.pedeModificacao()) return [];
    const codigos = this.habilidade() === SOBRECARREGAR ? listarSobrecarregaveis(item)
      : (Object.entries(listarModificacoesAceitas(item.item, item.modificacoes)) as [
        ModificacaoEnum, { readonly maximo: number },
      ][]).filter(([codigo, { maximo }]) => (item.modificacoes[codigo] ?? 0) < maximo)
        .map(([codigo]) => codigo);
    return codigos.map((codigo) => ({ valor: codigo, rotulo: NOME_MODIFICACAO[codigo] }));
  });

  private readonly usavel = computed(() => (this.fixa() ? null
    : this.jogo.usaveis().find(({ codigo }) => codigo === this.habilidade()) ?? null));
  protected readonly cobranca = computed(() => {
    const usavel = this.usavel();
    return usavel ? [{
      codigo: "COBRAR", rotulo: `Cobrar ${usavel.custo} E`, ligado: !this.semCobrar(),
    }] : [];
  });
  private readonly usos = computed(() => {
    const usavel = this.usavel();
    return usavel && !this.semCobrar() ? [{ usavel }] : [];
  });

  protected readonly aviso = computed(() => {
    const item = this.item();
    const habilidade = this.habilidade();
    return [
      ...this.jogo.listarAvisos(this.usos()),
      item?.sobrecarregada && habilidade === SOBRECARREGAR
        && `${NOME_MODIFICACAO[item.sobrecarregada]} já está sobrecarregada nesta cena.`,
      item?.reforcado && habilidade === REFORCO && "Este item já tem um Reforço.",
      item?.improvisada && habilidade === MODIFICACAO_IMPROVISADA
        && "Este item já tem uma improvisada: a nova fica no lugar dela no fim da cena.",
      item && habilidade === REFORCO && ITENS[item.item].categoria === CategoriaItemEnum.OPERACIONAL
        && "O dado a mais no efeito deste item é somado na mesa.",
    ].filter(Boolean).join(" ");
  });
  protected readonly pronto = computed(() => this.item() !== null
    && (!this.pedeModificacao() || this.modificacao() !== ""));

  /** O teste de Intelecto que traz de volta a modificação desativada. */
  protected readonly reativacao = computed(() => {
    const item = this.item();
    if (this.fixa() || !item?.desativada) return null;
    const { dt, tentativas } = calcularReativacao({
      item, intelecto: this.inventario.intelecto(),
    });
    return {
      dt, modificacao: NOME_MODIFICACAO[item.desativada],
      tentativas: tentativas === 1 ? "1 tentativa" : `${tentativas} tentativas`,
    };
  });

  protected alternarCobranca(): void {
    this.semCobrar.update((atual) => !atual);
  }

  protected reativar(): void {
    const [item, reativacao] = [this.item(), this.reativacao()];
    if (!item || !reativacao) return;
    this.jogo.abrir({
      janela: "TESTE", titulo: `Reativar ${reativacao.modificacao}`,
      atributo: AtributoEnum.INTELECTO, dt: reativacao.dt,
      nota: `Até ${reativacao.tentativas} neste item por descanso.`,
      desfecho: ({ passou }) => (passou ? {
        texto: `${reativacao.modificacao} volta a funcionar.`,
        acoes: [{
          rotulo: "Reativar",
          fazer: () => {
            this.inventario.alterar(item.id, { desativada: null });
            this.jogo.fechar();
          },
        }],
      } : { texto: "Continua desativada." }),
    });
  }

  protected aplicar(): void {
    const item = this.item();
    if (!item) return;
    this.jogo.cobrar(this.usos(), ...this.listarMudancas(item));
    this.jogo.registrar({
      titulo: this.nome(), detalhe: chamarItem(item), total: "Até o fim da cena",
    });
    this.jogo.fechar();
  }

  private listarMudancas(item: AgenteItemDto & ItemAgenteDto): readonly MudancaDto[] {
    const modificacao = this.modificacao() as ModificacaoEnum;
    if (this.habilidade() === SOBRECARREGAR) {
      return this.inventario.listarMudancasUma(item, { sobrecarregada: modificacao });
    }
    if (this.habilidade() === MODIFICACAO_IMPROVISADA) {
      const antes = item.modificacoes[modificacao] ?? 0;
      const inicial = listarModificacoesAceitas(item.item, item.modificacoes)[modificacao]?.inicial;
      const empilhamentos = antes > 0 ? 1 : inicial ?? 1;
      return this.inventario.listarMudancasUma(item, {
        modificacoes: { ...item.modificacoes, [modificacao]: antes + empilhamentos },
        improvisada: { modificacao, empilhamentos },
      });
    }
    const tiposDano = Object.keys(PROTECOES[item.item] ?? {}) as TipoDanoEnum[];
    const [agente, ficha] = [this.store.agente(), this.store.ficha()];
    const efeito: AgenteEfeitoDto | null = agente && ficha && tiposDano.length > 0 ? {
      id: criarCodigo(), efeito: REFORCO, tiposDano,
      autor: { atributos: agente.atributos, nivel: ficha.escolhas.nivel },
    } : null;
    return [
      ...this.inventario.listarMudancasUma(item, { reforcado: true }),
      ...(efeito ? [{ tipo: "POR", parte: "estado.efeitos", elemento: efeito } as const] : []),
    ];
  }
}
