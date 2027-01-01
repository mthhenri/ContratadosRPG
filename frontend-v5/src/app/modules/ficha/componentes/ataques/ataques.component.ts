import { Component, computed, inject, input, signal } from "@angular/core";
import { escreverFormula } from "@contratados-rpg/shared/motores/v5/comum";
import type { AgenteCombinacaoDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { CondicaoEnum, NumeroAgenteEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { NOME_ALCANCE, obterContaNumero } from "@contratados-rpg/shared/motores/v5/ficha";

import { Icone, type IconeNome } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import {
  escreverTeste, listarAtaques, montarAtaque, type OpcaoAtaque,
} from "../../ataques-agente";
import { CombinacoesAgente } from "../../combinacoes-agente";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { InventarioAgente } from "../../inventario-agente";
import { criarCodigo, JogoAgente } from "../../jogo-agente";
import { MarcasHabilidade } from "../../marcas-habilidade";
import { escreverTipoDano } from "../../tipos-dano";
import { entraNoAtaque, entraNoDano, type AlvoDoUso } from "../../usos-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { EditarCombinacao, type RascunhoCombinacao } from "../editar-combinacao/editar-combinacao.component";
import { GrupoLista } from "../grupo-lista/grupo-lista.component";
import { NumeroFicha } from "../numero-ficha/numero-ficha.component";
import { ItemLista } from "../item-lista/item-lista.component";
import { PassosCombinacao } from "../passos-combinacao/passos-combinacao.component";

/** Com o que o agente ataca agora e as combinações dele que atacam. */
@Component({
  selector: "app-ataques",
  imports: [
    AvisoFicha, Botao, Cartao, EditarCombinacao, GrupoLista, Icone, ItemLista, Modal, NumeroFicha,
    PassosCombinacao, Tooltip,
  ],
  templateUrl: "./ataques.component.html",
  styleUrls: ["../formulario-ficha.scss", "../rolagens.scss", "./ataques.component.scss"],
})
export class Ataques {
  private readonly store = inject(FichaAgenteStore);
  private readonly inventario = inject(InventarioAgente);
  private readonly jogo = inject(JogoAgente);
  private readonly marcas = inject(MarcasHabilidade);
  private readonly combinacoes = inject(CombinacoesAgente);

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly rascunho = signal<RascunhoCombinacao | null>(null);

  private readonly opcoes = computed(() => listarAtaques(this.inventario.itens()));
  protected readonly impedido = computed(() =>
    this.store.agente()?.restricoes.podeAtacar === false);
  protected readonly grupos = computed(() => ([
    { titulo: "Em mãos", marca: "acento" as const, grupo: "ARMA" },
    { titulo: "Explosivos", marca: "aviso" as const, grupo: "EXPLOSIVO" },
  ]).map(({ grupo, ...cabecalho }) => ({
    ...cabecalho,
    linhas: this.opcoes().filter((opcao) => opcao.grupo === grupo)
      .map((opcao) => ({ opcao, ...this.descrever(opcao) })),
  })).filter(({ linhas }) => linhas.length > 0));

  /** As combinações que atacam. */
  protected readonly combos = computed(() => this.combinacoes.lista()
    .filter(({ passos }) => passos.some(({ tipo }) => tipo === "ATAQUE"))
    .map((combinacao) => {
      const linhas = combinacao.passos.map((passo) => this.combinacoes.descrever(passo));
      return {
        combinacao,
        texto: linhas.map(({ nome }) => nome).join(", depois "),
        falta: [...new Set(linhas.map(({ falta }) => falta).filter(Boolean))].join(" "),
        pode: linhas.every(({ pode }) => pode),
        soAtaques: combinacao.passos.every(({ tipo }) => tipo === "ATAQUE"),
      };
    }));
  /** A combinação mista aberta aqui, para fazer passo a passo. */
  protected readonly aberta = signal("");

  /** Na aba Ficha, o pé com a última rolagem, a Iniciativa, o Deslocamento e a Percepção. */
  readonly comResumo = input(false);
  protected readonly DADOS_INICIATIVA = { numero: NumeroAgenteEnum.DADOS_INICIATIVA };
  protected readonly VALOR_INICIATIVA = { numero: NumeroAgenteEnum.VALOR_INICIATIVA };
  protected readonly DESLOCAMENTO = { numero: NumeroAgenteEnum.DESLOCAMENTO };
  protected readonly DT_PERSONAGEM = { numero: NumeroAgenteEnum.DT_PERSONAGEM };
  protected readonly ultima = computed(() => this.jogo.rolagens()[0] ?? null);
  protected readonly percepcao = computed(() => {
    const percepcao = this.store.agente()?.percepcao;
    if (!percepcao) return null;
    const { area, visao, audicao } = percepcao;
    const escrever = (alcance: typeof visao) =>
      (alcance ? `em alcance ${NOME_ALCANCE[alcance].toLowerCase()}` : "nenhuma");
    return { area: NOME_ALCANCE[area], visao: escrever(visao), audicao: escrever(audicao) };
  });
  protected readonly lendoPercepcao = signal(false);
  /** O bônus zero não aparece: "1D6 +0" só confunde. */
  protected readonly temBonusIniciativa = computed(() => {
    const agente = this.store.agente();
    return Boolean(agente && obterContaNumero(agente, this.VALOR_INICIATIVA)?.total);
  });

  /** Um toque rola, com o que estiver marcado. "Ajustar" abre antes, para pôr bônus. */
  /** O teste deste ataque que ainda espera o dano. */
  protected golpeDe({ arremesso, itemId }: OpcaoAtaque) {
    const golpe = this.jogo.golpe();
    return golpe && golpe.itemId === itemId && Boolean(golpe.arremesso) === Boolean(arremesso)
      ? golpe : null;
  }

  protected atacar(opcao: OpcaoAtaque, soDano = false): void {
    const { arremesso, itemId, grupo } = opcao;
    const golpe = soDano ? this.golpeDe(opcao) : null;
    this.jogo.abrir({
      janela: "ATAQUE", itemId, arremesso, habilidades: [], soDano,
      /** Rolar o Explosivo gasta o item: este confirma na janela. */
      direto: grupo !== "EXPLOSIVO",
      ...(golpe && { acerto: { critico: golpe.critico } }),
    });
  }

  protected rolarIniciativa(): void {
    this.jogo.abrir({ janela: "INICIATIVA" });
  }

  /** Só de ataques, a janela conduz um atrás do outro; com outros passos, eles abrem aqui. */
  protected usar({ id, passos }: AgenteCombinacaoDto): void {
    const ataques = passos.filter((passo) => passo.tipo === "ATAQUE");
    if (ataques.length < passos.length) {
      this.aberta.update((aberta) => (aberta === id ? "" : id));
      return;
    }
    const [primeiro, ...depois] = ataques.map(({ id, itemId, arremesso, habilidades }) =>
      ({ id, itemId, arremesso, habilidades }));
    this.jogo.abrir({ janela: "ATAQUE", ...primeiro, depois });
  }

  protected novoCombo(): void {
    this.rascunho.set({
      id: null, nome: "", passos: [{ id: criarCodigo(), tipo: "ATAQUE", habilidades: [] }],
    });
  }

  protected tirar({ id }: AgenteCombinacaoDto): void {
    this.combinacoes.tirar(id);
  }

  private descrever({ arremesso, itemId }: OpcaoAtaque) {
    const [entrada, calculado] = [this.store.entrada(), this.store.agente()];
    const ataque = entrada && calculado && montarAtaque({
      entrada, calculado, itens: this.inventario.itens(), itemId, arremesso, usadas: [],
    });
    const { dano } = ataque || { dano: null };
    const tipo = dano?.troca && !dano.tipo ? null : dano?.tipo;
    const alvo: AlvoDoUso | null = ataque && !ataque.torreta ? {
      atributo: ataque.teste.atributo, corpoACorpo: ataque.corpoACorpo,
      armaDeFogo: ataque.armaDeFogo, akimbo: ataque.akimbo, critico: false,
      furtivo: calculado!.condicoes.some(({ condicao }) => condicao === CondicaoEnum.FURTIVO),
    } : null;
    const custo = (entra: typeof entraNoAtaque) => (alvo ? this.jogo.somarCusto(
      this.marcas.usos().filter(({ usavel }) => entra(usavel, alvo)),
    ) : 0);
    return {
      custoTeste: custo(entraNoAtaque),
      custoDano: custo(entraNoDano),
      teste: ataque ? escreverTeste(ataque.teste.dados.total, ataque.teste.valor.total) : "",
      dano: dano ? escreverFormula(dano.formula) : "",
      tipo: tipo ? escreverTipoDano(tipo) : "",
      tipoIcone: tipo ? `dano-${tipo.tipo.toLowerCase()}` as IconeNome : null,
      // Na linha da arma o alcance vai só pelo nome, como no desenho da ficha.
      etiqueta: ataque?.notas.map((nota) => nota.replace(/^Alcance /, "")).join(", ") ?? "",
    };
  }
}
