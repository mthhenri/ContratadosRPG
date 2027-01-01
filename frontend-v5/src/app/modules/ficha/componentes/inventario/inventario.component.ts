import { Component, computed, inject, signal } from "@angular/core";
import { obterPatente } from "@contratados-rpg/shared/motores/v5/carreira";
import { normalizarPeso } from "@contratados-rpg/shared/motores/v5/comum";
import {
  AtributoEnum, CategoriaItemEnum, ItemEnum, NumeroAgenteEnum, UsoFragmentoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import {
  calcularReparoCampo,
  FALHA_GRAVE_CAMPO,
  contarUsosItem,
  ITENS,
  listarModificacoes,
  listarModificacoesAceitas,
  NOME_CATEGORIA_ITEM,
  NOME_MODIFICACAO,
  validarItem,
  type ItemAgenteDto,
} from "@contratados-rpg/shared/motores/v5/equipamento";
import type { AgenteItemDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import { TEXTOS_ITENS } from "@contratados-rpg/shared/motores/v5/textos";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Empilhamento } from "../../../../shared/ui/empilhamento/empilhamento.component";
import { MenuAcoes, type MenuAcoesItem } from "../../../../shared/ui/menu-acoes/menu-acoes.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { formatarDinheiro, formatarNumero } from "../../formatar-numero";
import { nomearFragmento } from "../../fragmentos-agente";
import {
  chamarItem, ehItemDoLivro, InventarioAgente, nomearItem, podeUsarItem,
} from "../../inventario-agente";
import { cabeNaCena, HABILIDADES_NA_CENA } from "../../itens-na-cena";
import { podeTomar } from "../../itens-tomaveis";
import { normalizar } from "../../normalizar-texto";
import { JogoAgente } from "../../jogo-agente";
import { AcoesJogo, type AcaoJogo } from "../acoes-jogo/acoes-jogo.component";
import { HABILIDADES } from "@contratados-rpg/shared/motores/v5/habilidades";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { DadosItem } from "../dados-item/dados-item.component";
import { EditarItem } from "../editar-item/editar-item.component";
import { criarRascunhoItem, ItemMesa, type RascunhoItem } from "../item-mesa/item-mesa.component";
import { Loja } from "../loja/loja.component";
import { ModificarItem } from "../modificar-item/modificar-item.component";
import { NumeroFicha } from "../numero-ficha/numero-ficha.component";
import { TextoRegra } from "../texto-regra/texto-regra.component";
import { VenderItem } from "../vender-item/vender-item.component";

const ORDEM = Object.values(CategoriaItemEnum);

/** A janela aberta sobre um item da lista. */
type Janela = "EDITAR" | "MODIFICAR" | "TIRAR";

const ACOES: readonly MenuAcoesItem[] = [
  { id: "EDITAR", rotulo: "Editar" },
  { id: "TIRAR", rotulo: "Excluir", perigo: true },
];

/** O que o agente carrega: o peso, os limites e cada item com o que faz. */
@Component({
  selector: "app-inventario",
  imports: [
    AcoesJogo, AvisoFicha, Botao, Campo, Cartao, DadosItem, EditarItem, Empilhamento, Icone,
    ItemMesa, Loja, MenuAcoes, ModificarItem, NumeroFicha, TextoRegra, VenderItem,
  ],
  templateUrl: "./inventario.component.html",
  styleUrls: ["../formulario-ficha.scss", "./inventario.component.scss"],
})
export class Inventario {
  private readonly store = inject(FichaAgenteStore);
  protected readonly inventario = inject(InventarioAgente);
  private readonly jogo = inject(JogoAgente);

  protected readonly podeEditar = this.store.podeEditar;
  /** Na criação, quem abre a loja é o passo do equipamento, que diz se o item é inicial. */
  protected readonly criando = this.store.criando;
  protected readonly lojaAberta = signal(false);
  protected readonly rascunho = signal<RascunhoItem | null>(null);
  private readonly aberto = signal<{ readonly id: string; readonly janela: Janela } | null>(null);
  /** O item da janela, sempre como está na ficha. Se alguém o tirar, a janela fecha. */
  private readonly itemAberto = computed(() => {
    const aberto = this.aberto();
    return this.inventario.itens().find(({ id }) => id === aberto?.id) ?? null;
  });
  protected readonly editando = computed(() => this.obterDoLivro("EDITAR"));
  protected readonly modificando = computed(() => this.obterDoLivro("MODIFICAR"));
  protected readonly tirando = computed(
    () => (this.aberto()?.janela === "TIRAR" ? this.itemAberto() : null),
  );

  protected readonly ACOES = ACOES;
  /** O que a ficha põe sozinha não sai por aqui. */
  protected readonly SO_EDITAR = ACOES.slice(0, 1);
  protected readonly busca = signal("");
  /** O item aberto na lista; um por vez. */
  protected readonly expandido = signal<string | null>(null);
  protected readonly INVENTARIO = { numero: NumeroAgenteEnum.INVENTARIO } as const;
  protected readonly criarRascunhoItem = criarRascunhoItem;
  protected readonly avisosDeUso = this.inventario.avisosDeUso;
  protected readonly sobrecarregado = computed(
    () => this.store.agente()?.sobrecarregado ?? false,
  );
  protected readonly peso = computed(() => formatarNumero(this.inventario.peso()));
  protected readonly enchimento = computed(() => {
    const maximo = this.inventario.pesoMaximo();
    const peso = this.inventario.peso();
    return maximo > 0 ? Math.min(100, (peso / maximo) * 100) : peso > 0 ? 100 : 0;
  });
  protected readonly resumo = computed(() => {
    const { nome, empilhamentos, vagas } = obterPatente(this.inventario.patente());
    return `${nome}: até ${vagas} vagas por item `
      + `e ${empilhamentos} de cada modificação.`;
  });

  /** Primeiro o que está em uso, na ordem da loja. */
  protected readonly linhas = computed(() => {
    const linhas = [...this.inventario.itens()]
      .sort((primeiro, segundo) => this.ordenar(primeiro) - this.ordenar(segundo))
      .map((item) => this.descrever(item))
      .sort((primeira, segunda) => Number(segunda.emUso) - Number(primeira.emUso));
    const procurado = normalizar(this.busca().trim());
    if (!procurado) return linhas;
    return linhas.filter(({ titulo, etiqueta, onde, texto }) =>
      normalizar(`${titulo} ${etiqueta} ${onde} ${texto}`).includes(procurado));
  });

  protected buscar(evento: Event): void {
    this.busca.set((evento.target as HTMLInputElement).value);
  }

  protected alternarExpandido(id: string): void {
    this.expandido.update((aberto) => (aberto === id ? null : id));
  }

  protected agir(acao: string, item: AgenteItemDto): void {
    this.abrir(acao === "EDITAR" ? "EDITAR" : "TIRAR", item);
  }

  protected abrir(janela: Janela, item: AgenteItemDto): void {
    if (janela === "EDITAR" && item.personalizado) {
      const { id, personalizado, quantidade, quebrado } = item;
      this.rascunho.set({ id, personalizado, quantidade, quebrado });
      return;
    }
    this.aberto.set({ id: item.id, janela });
  }

  protected fechar(): void {
    this.aberto.set(null);
  }

  protected alternarUso(item: AgenteItemDto): void {
    this.inventario.alternarUso(item);
  }

  protected gastar(item: AgenteItemDto): void {
    if (ehItemDoLivro(item)) this.inventario.gastar(item);
  }

  /** Com o Kit, em campo. Quem falha por muito estraga uma modificação, que o Mestre escolhe. */
  protected testarConserto(item: AgenteItemDto): void {
    if (!ehItemDoLivro(item)) return;
    const { dt, tentativas } = calcularReparoCampo({
      item, intelecto: this.inventario.intelecto(),
    });
    this.jogo.abrir({
      janela: "TESTE", titulo: `Consertar ${chamarItem(item)}`, dt,
      atributo: AtributoEnum.INTELECTO,
      nota: `Precisa de um Kit de Reparo. Até ${tentativas} neste item por descanso.`,
      desfecho: ({ passou, teste }) => {
        if (passou) {
          return {
            texto: "O item volta a funcionar.",
            acoes: [{
              rotulo: "Marcar como consertado",
              fazer: () => {
                this.inventario.consertar(item, false);
                this.jogo.fechar();
              },
            }],
          };
        }
        const grave = dt - teste.total >= FALHA_GRAVE_CAMPO
          && Object.keys(item.modificacoes).length > 0;
        return {
          texto: grave ? "Continua Quebrado, e uma modificação se perde. O Mestre escolhe qual: "
            + "tire-a em Modificar." : "Continua Quebrado.",
        };
      },
    });
  }

  protected consertar(item: AgenteItemDto, pagar: boolean): void {
    this.inventario.consertar(item, pagar);
  }

  private obterDoLivro(janela: Janela): (AgenteItemDto & ItemAgenteDto) | null {
    const item = this.itemAberto();
    return this.aberto()?.janela === janela && item && ehItemDoLivro(item) ? item : null;
  }

  private ordenar({ item }: AgenteItemDto): number {
    return item ? ORDEM.indexOf(ITENS[item].categoria) : ORDEM.length;
  }

  private descrever(item: AgenteItemDto) {
    const { apelido, armaId, naPochete, quantidade } = item;
    const doLivro = ehItemDoLivro(item) ? item : null;
    const nome = chamarItem(item);
    const arma = armaId && this.inventario.doLivro().find(({ id }) => id === armaId);
    const dentro = (this.store.ficha()?.escolhas.fragmentos ?? []).filter(({ itemId, uso }) =>
      itemId === item.id && uso !== UsoFragmentoEnum.FORJADO).map(nomearFragmento);
    const emUso = item.armaId !== undefined || Boolean(podeUsarItem(item) && item.emUso);
    const usos = doLivro && this.descreverUsos(doLivro);
    const modificacoes = doLivro ? this.descreverModificacoes(doLivro) : [];
    return {
      item, nome, emUso, usos, modificacoes,
      titulo: quantidade > 1 ? `${nome} × ${formatarNumero(quantidade)}` : nome,
      peso: formatarNumero(normalizarPeso(this.inventario.pesar(item).total * quantidade)),
      troca: item.emUso ? "Guardar" : "Equipar",
      onde: [
        item.quebrado && "Quebrado",
        arma ? `na ${chamarItem(arma)}` : naPochete ? "na Pochete"
          : emUso ? "em uso" : "na mochila",
        ...modificacoes.map((mod) => (mod.quantos > 1 ? `${mod.nome} ${mod.quantos}` : mod.nome)),
        usos?.texto,
      ].filter(Boolean).join(", "),
      etiqueta: [
        doLivro ? NOME_CATEGORIA_ITEM[ITENS[doLivro.item].categoria] : "Da mesa",
        apelido && nomearItem(item),
        arma && `na ${chamarItem(arma)}`,
        naPochete && (naPochete < quantidade ? `${naPochete} na Pochete` : "na Pochete"),
        item.inicial && "equipamento inicial",
        item.heranca && "herança",
        item.montado && "montado com sucata",
        item.forjado && "Forjado",
        item.sobrecarregada && `${NOME_MODIFICACAO[item.sobrecarregada]} sobrecarregada`,
        item.desativada && `${NOME_MODIFICACAO[item.desativada]} desativada`,
        item.reforcado && "com Reforço",
        item.improvisada && `${NOME_MODIFICACAO[item.improvisada.modificacao]} improvisada`,
        dentro.length > 0 && `com ${dentro.join(" e ")}`,
      ].filter(Boolean).join(", "),
      podeUsar: podeUsarItem(item),
      acoes: doLivro && !item.quebrado ? this.listarAcoes(doLivro) : [],
      modificavel: doLivro !== null
        && Object.keys(listarModificacoesAceitas(doLivro.item)).length > 0,
      avisos: doLivro ? validarItem({
        item: { ...doLivro, montado: doLivro.montado || doLivro.irregular },
        patente: this.inventario.patente(),
      }).join(" ") : "",
      conserto: item.quebrado && !item.forjado ? this.descreverConserto(item) : null,
      texto: item.item ? TEXTOS_ITENS[item.item] ?? "" : item.personalizado!.texto,
    };
  }

  /** O que se faz com o item em jogo: tomar, montar, reforçar ou reativar. */
  private listarAcoes(item: ItemAgenteDto & AgenteItemDto): readonly AcaoJogo[] {
    if (this.criando) return [];
    const { desativada, id } = item;
    const nome = chamarItem(item);
    const naCena = HABILIDADES_NA_CENA.filter((habilidade) =>
      this.jogo.conhecidas().has(habilidade) && cabeNaCena(habilidade, item));
    return [
      ...(podeTomar(item.item) ? [{
        rotulo: "Usar", nome,
        fazer: () => this.jogo.abrir({ janela: "ITEM", id, item: item.item }),
      }] : []),
      ...(item.item === ItemEnum.SUCATA_DE_EXPLOSIVOS ? [{
        rotulo: "Montar Explosivo", nome, fazer: () => this.jogo.abrir({ janela: "MONTAR", id }),
      }] : []),
      ...(desativada || naCena.length > 0 ? [{
        rotulo: desativada ? `Reativar ${NOME_MODIFICACAO[desativada]}`
          : naCena.length === 1 ? HABILIDADES[naCena[0]].nome : "Até o fim da cena",
        nome, fazer: () => this.jogo.abrir({ janela: "ITEM_NA_CENA", id }),
      }] : []),
    ];
  }

  /** O que falta gastar da unidade aberta e o nome do gasto. */
  private descreverUsos(item: ItemAgenteDto & AgenteItemDto) {
    const usos = contarUsosItem(item);
    if (usos === null || this.criando) return null;
    const restam = usos - (item.gastos ?? 0);
    if (ITENS[item.item].categoria === CategoriaItemEnum.MUNICAO) {
      const arma = this.inventario.doLivro().find(({ id }) => id === item.armaId);
      return {
        texto: `${restam} de ${usos} ${usos === 1 ? "cena" : "cenas"}`,
        acao: arma?.modificacoes.AKIMBO ? "Gastar 2 cenas" : "Gastar 1 cena",
      };
    }
    return usos > 1
      ? { texto: `${restam} de ${usos} usos`, acao: "Gastar 1 uso" }
      : { texto: "", acao: "Gastar 1" };
  }

  private descreverModificacoes({ item, modificacoes }: ItemAgenteDto) {
    const aceitas = listarModificacoesAceitas(item, modificacoes);
    return listarModificacoes(modificacoes).map(([codigo, quantos]) => ({
      codigo, quantos,
      nome: NOME_MODIFICACAO[codigo],
      inicial: aceitas[codigo]?.inicial ?? 1,
      maximo: Math.max(quantos, aceitas[codigo]?.maximo ?? quantos),
    }));
  }

  private descreverConserto(item: AgenteItemDto) {
    const { dt, tentativas } = calcularReparoCampo({
      item: item as ItemAgenteDto, intelecto: this.inventario.intelecto(),
    });
    return {
      noTeste: tentativas > 0 && ehItemDoLivro(item),
      preco: formatarDinheiro(this.inventario.calcularConserto(item)),
      campo: tentativas === 0
        ? "Em campo, com Intelecto 0 ou menos, o agente não conserta."
        : `Em campo, com um Kit de Reparo: Intelecto, DT ${dt}, até ${tentativas} `
          + `${tentativas === 1 ? "tentativa" : "tentativas"} por descanso.`,
    };
  }
}
