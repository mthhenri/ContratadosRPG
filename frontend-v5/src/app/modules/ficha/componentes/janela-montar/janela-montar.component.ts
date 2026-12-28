import { Component, computed, inject, input, linkedSignal, signal } from "@angular/core";
import {
  AtributoEnum, HabilidadeEnum, ItemEnum, type ModificacaoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import {
  calcularMontagemExplosivo,
  EXPLOSIVOS,
  ITENS,
  listarModificacoesAceitas,
  NOME_MODIFICACAO,
  validarItem,
  type ItemAgenteDto,
  type ModificacoesItemDto,
} from "@contratados-rpg/shared/motores/v5/equipamento";
import type { AgenteItemDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { InventarioAgente } from "../../inventario-agente";
import { criarCodigo, JogoAgente, type PedidoMontar } from "../../jogo-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { Escolha } from "../escolha/escolha.component";
import { Passo } from "../passo/passo.component";

const DE_SUCATA = (Object.keys(EXPLOSIVOS) as ItemEnum[])
  .filter((item) => EXPLOSIVOS[item]?.dtMontagem !== undefined);

/** Montar um Explosivo com Sucata: qual, o teste e o que os pontos a mais dão a ele. */
@Component({
  selector: "app-janela-montar",
  imports: [AvisoFicha, Botao, Escolha, Passo],
  templateUrl: "./janela-montar.component.html",
  styleUrl: "../formulario-ficha.scss",
})
export class JanelaMontar {
  private readonly store = inject(FichaAgenteStore);
  private readonly inventario = inject(InventarioAgente);
  private readonly jogo = inject(JogoAgente);

  readonly pedido = input.required<PedidoMontar>();

  protected readonly explosivo = linkedSignal<string>(() =>
    this.pedido().explosivo ?? ItemEnum.GRANADA_DE_MAO);
  protected readonly modificacoes = signal<ModificacoesItemDto>({});

  protected readonly opcoes = DE_SUCATA
    .map((item) => ({ valor: item, rotulo: ITENS[item].nome }));
  protected readonly nome = computed(() => ITENS[this.explosivo() as ItemEnum].nome);
  protected readonly montagem = computed(() => {
    const agente = this.store.agente();
    return agente && calcularMontagemExplosivo({
      explosivo: this.explosivo() as ItemEnum, atributos: agente.atributos,
      resultado: this.pedido().feito?.teste.total ?? 0,
      explosivoCaseiro: this.jogo.conhecidas().has(HabilidadeEnum.EXPLOSIVO_CASEIRO),
    });
  });
  protected readonly testado = computed(() => this.pedido().feito !== undefined);
  protected readonly resultado = computed(() => {
    const montagem = this.montagem();
    if (!montagem) return "";
    const { defeitos, empilhamentos, modificacoesDiferentes, sucesso } = montagem;
    if (!sucesso) {
      return `O Explosivo fica pronto. O Mestre rola ${defeitos}D8 de defeito em segredo, e você `
        + "só descobre ao usar.";
    }
    if (empilhamentos === 0) return "O Explosivo fica pronto, sem modificações.";
    const contar = (quantos: number, um: string, varios: string) =>
      `${quantos} ${quantos === 1 ? um : varios}`;
    return `O Explosivo fica pronto, com ${contar(empilhamentos, "empilhamento", "empilhamentos")}`
      + ` para dividir em até ${contar(modificacoesDiferentes, "modificação", "modificações")}.`;
  });
  protected readonly usados = computed(() =>
    Object.values(this.modificacoes()).reduce((soma, quantos = 0) => soma + quantos, 0));
  protected readonly linhas = computed(() => {
    const montagem = this.montagem();
    if (!montagem || montagem.empilhamentos === 0 || montagem.modificacoesDiferentes === 0) {
      return [];
    }
    const escolhidas = this.modificacoes();
    const resta = montagem.empilhamentos - this.usados();
    const cabeOutra = Object.values(escolhidas).filter(Boolean).length
      < montagem.modificacoesDiferentes;
    return (Object.entries(listarModificacoesAceitas(this.explosivo() as ItemEnum)) as [
      ModificacaoEnum, { readonly maximo: number },
    ][]).map(([codigo, { maximo }]) => {
      const quantos = escolhidas[codigo] ?? 0;
      return {
        codigo, quantos, nome: NOME_MODIFICACAO[codigo],
        maximo: Math.min(maximo, quantos + (quantos > 0 || cabeOutra ? resta : 0)),
      };
    });
  });
  private readonly pronto = computed<ItemAgenteDto>(() => ({
    id: this.pedido().id, item: this.explosivo() as ItemEnum, quantidade: 1, emUso: false,
    montado: true,
    modificacoes: Object.fromEntries(Object.entries(this.modificacoes()).filter(([, quantos]) =>
      quantos)),
  }));
  protected readonly aviso = computed(() =>
    validarItem({ item: this.pronto(), patente: this.inventario.patente() }).join(" "));

  protected mudar(codigo: ModificacaoEnum, quantos: number): void {
    this.modificacoes.update((antes) => ({ ...antes, [codigo]: quantos || undefined }));
  }

  /** A Sucata sai antes do teste: ela se gasta mesmo se ele falhar. */
  protected testar(): void {
    const { id } = this.pedido();
    const sucata = this.inventario.doLivro().find((item) => item.id === id);
    const montagem = this.montagem();
    if (!sucata || !montagem) return;
    const explosivo = this.explosivo() as ItemEnum;
    this.inventario.tirar(sucata, 1);
    this.jogo.abrir({
      janela: "TESTE", titulo: `Montar ${this.nome()}`, atributo: AtributoEnum.INTELECTO,
      dt: montagem.dt,
      nota: "A Sucata já foi gasta. O Explosivo fica pronto mesmo se o teste falhar.",
      desfecho: (feito) => ({
        texto: "",
        acoes: [{
          rotulo: "Montar",
          fazer: () => this.jogo.abrir({ janela: "MONTAR", id, explosivo, feito }),
        }],
      }),
    });
  }

  protected guardar(): void {
    const elemento: AgenteItemDto = { ...this.pronto(), id: criarCodigo() };
    this.store.mudar({ tipo: "POR", parte: "escolhas.itens", elemento });
    this.jogo.fechar();
  }
}
