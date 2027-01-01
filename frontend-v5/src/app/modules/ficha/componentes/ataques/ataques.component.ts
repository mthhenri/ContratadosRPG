import { Component, computed, inject, input, signal } from "@angular/core";
import { escreverFormula } from "@contratados-rpg/shared/motores/v5/comum";
import { HABILIDADES } from "@contratados-rpg/shared/motores/v5/habilidades";
import type { AgenteComboDto, AgenteGolpeDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import {
  CondicaoEnum, CriterioRolagemEnum, NumeroAgenteEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import { NOME_ALCANCE, obterContaNumero } from "@contratados-rpg/shared/motores/v5/ficha";
import { montarRolagemTeste } from "@contratados-rpg/shared/motores/v5/testes";

import { Icone, type IconeNome } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { listarAtaques, montarAtaque, type OpcaoAtaque } from "../../ataques-agente";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { InventarioAgente } from "../../inventario-agente";
import { JogoAgente } from "../../jogo-agente";
import { MarcasHabilidade } from "../../marcas-habilidade";
import { escreverTipoDano } from "../../tipos-dano";
import { entraNoAtaque, entraNoDano, type AlvoDoUso } from "../../usos-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { EditarCombo } from "../editar-combo/editar-combo.component";
import { GrupoLista } from "../grupo-lista/grupo-lista.component";
import { NumeroFicha } from "../numero-ficha/numero-ficha.component";
import { ItemLista } from "../item-lista/item-lista.component";

/** Um combo novo ainda não tem código. */
export type RascunhoCombo = Omit<AgenteComboDto, "id"> & { readonly id: string | null };

/** Com o que o agente ataca agora e as sequências de golpes que ele guardou. */
@Component({
  selector: "app-ataques",
  imports: [
    AvisoFicha, Botao, Cartao, EditarCombo, GrupoLista, Icone, ItemLista, Modal, NumeroFicha,
    Tooltip,
  ],
  templateUrl: "./ataques.component.html",
  styleUrls: ["../formulario-ficha.scss", "../rolagens.scss", "./ataques.component.scss"],
})
export class Ataques {
  private readonly store = inject(FichaAgenteStore);
  private readonly inventario = inject(InventarioAgente);
  private readonly jogo = inject(JogoAgente);
  private readonly marcas = inject(MarcasHabilidade);

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly rascunho = signal<RascunhoCombo | null>(null);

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

  protected readonly combos = computed(() => {
    const conhecidas = this.jogo.conhecidas();
    return (this.store.ficha()?.escolhas.combos ?? []).map((combo) => {
      const golpes = combo.golpes.map((golpe) => ({ golpe, opcao: this.achar(golpe) }));
      const esquecidas = [...new Set(combo.golpes.flatMap(({ habilidades }) => habilidades)
        .map(({ habilidade }) => habilidade))].filter((codigo) => !conhecidas.has(codigo))
        .map((codigo) => HABILIDADES[codigo].nome);
      return {
        combo,
        texto: golpes.map(({ golpe, opcao }) => [
          opcao?.nome ?? "Item que não está em mãos",
          ...golpe.habilidades.map(({ habilidade }) => HABILIDADES[habilidade].nome),
        ].join(" + ")).join(", depois "),
        falta: [
          golpes.some(({ opcao }) => !opcao) && "Uma arma deste combo não está em mãos.",
          esquecidas.length > 0 && `O agente não tem mais: ${esquecidas.join(", ")}.`,
        ].filter(Boolean).join(" "),
        pode: golpes.every(({ opcao }) => opcao),
      };
    });
  });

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

  protected usar({ golpes: [primeiro, ...depois] }: AgenteComboDto): void {
    this.jogo.abrir({ janela: "ATAQUE", ...primeiro, depois });
  }

  protected tirar({ id }: AgenteComboDto): void {
    this.store.mudar({ tipo: "TIRAR", parte: "escolhas.combos", id });
  }

  private achar({ arremesso, itemId }: AgenteGolpeDto): OpcaoAtaque | null {
    return this.opcoes().find((opcao) => opcao.itemId === itemId
      && Boolean(opcao.arremesso) === Boolean(arremesso)) ?? null;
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

/** `4D20 +11`; sem nenhum dado, os que se rolam para ficar com o pior. */
function escreverTeste(dados: number, valor: number): string {
  const { quantidade, criterio } = montarRolagemTeste(dados);
  const pior = criterio === CriterioRolagemEnum.PIOR ? " (pior)" : "";
  return `${quantidade}D20${pior} ${valor < 0 ? "-" : "+"}${Math.abs(valor)}`;
}
