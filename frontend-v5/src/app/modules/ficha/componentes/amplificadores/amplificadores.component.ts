import { Component, computed, inject, signal } from "@angular/core";
import {
  AMPLIFICADORES, PRECO_AMPLIFICADOR, validarAmplificadores, VENDA_AMPLIFICADOR,
} from "@contratados-rpg/shared/motores/v5/amplificadores";
import {
  AmplificadorEnum, NumeroAgenteEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import type { AgenteAmplificadorDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import { TEXTOS_AMPLIFICADORES } from "@contratados-rpg/shared/motores/v5/textos";

import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { AmplificadoresAgente } from "../../amplificadores-agente";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { formatarDinheiro } from "../../formatar-numero";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { Escolha } from "../escolha/escolha.component";
import { FimDaCena } from "../fim-da-cena/fim-da-cena.component";
import { GrupoLista } from "../grupo-lista/grupo-lista.component";
import { ItemLista } from "../item-lista/item-lista.component";
import { NumeroFicha } from "../numero-ficha/numero-ficha.component";
import { RepetirAmplificador } from "../repetir-amplificador/repetir-amplificador.component";
import { ConfirmarClique } from "../../../../shared/ui/confirmar-clique/confirmar-clique.directive";

const PAGO = "PAGO";

/** Os Amplificadores do agente: instalar, usar, desligar e remover. Avisa e deixa fazer. */
@Component({
  selector: "app-amplificadores",
  imports: [
    AvisoFicha, Botao, BotaoIcone, Cartao, Escolha, EstadoVazio, FimDaCena, GrupoLista, Icone,
    ItemLista, Modal, NumeroFicha, RepetirAmplificador, Tooltip,
   ConfirmarClique],
  templateUrl: "./amplificadores.component.html",
  styleUrls: ["../formulario-ficha.scss", "./amplificadores.component.scss"],
})
export class Amplificadores {
  private readonly store = inject(FichaAgenteStore);
  private readonly amplificadores = inject(AmplificadoresAgente);

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly instalando = signal(false);
  protected readonly entrada = signal(PAGO);
  protected readonly repetindo = signal<string | null>(null);
  private readonly aberto = signal<string | null>(null);
  /** O que se vai remover. Se alguém o tirar antes, a janela fecha. */
  protected readonly removendo = computed(() =>
    this.linhas().find(({ codigo }) => codigo === this.aberto()) ?? null);

  protected readonly LIMITE = { numero: NumeroAgenteEnum.LIMITE_AMPLIFICADORES } as const;
  protected readonly ENTRADAS = [
    { valor: PAGO, rotulo: "Pagar com o dinheiro" }, { valor: "SEM_PAGAR", rotulo: "Sem pagar" },
  ];
  protected readonly PRECO = formatarDinheiro(PRECO_AMPLIFICADOR);
  protected readonly VENDA = formatarDinheiro(VENDA_AMPLIFICADOR);
  protected readonly ligados = this.amplificadores.ligados;
  protected readonly avisos = computed(() => {
    const problemas = validarAmplificadores(
      this.amplificadores.lista(), this.amplificadores.limite(),
    );
    const passa = this.ligados() > this.amplificadores.limite();
    return [...problemas, passa && "Escolha quais ficam desligados."].filter(Boolean).join(" ");
  });

  protected readonly linhas = computed(() => this.amplificadores.lista().map((instalado) => {
    const { amplificador, desligado, id, usosCena = 0 } = instalado;
    return {
      instalado, desligado: Boolean(desligado), codigo: id,
      nome: AMPLIFICADORES[amplificador].nome,
      texto: TEXTOS_AMPLIFICADORES[amplificador],
      etiqueta: desligado ? "Desligado"
        : usosCena === 0 ? "Livre nesta cena"
          : `Usado ${usosCena === 1 ? "1 vez" : `${usosCena} vezes`} na cena`,
      acao: usosCena > 0 ? "Usar de novo (1D6)" : "Usar",
      repete: usosCena > 0,
    };
  }));

  protected readonly catalogo = computed(() => {
    if (!this.instalando()) return [];
    const instalados = new Set(this.amplificadores.lista().map(({ amplificador }) => amplificador));
    return Object.values(AmplificadorEnum).map((codigo) => ({
      codigo, nome: AMPLIFICADORES[codigo].nome, texto: TEXTOS_AMPLIFICADORES[codigo],
      instalado: instalados.has(codigo),
    }));
  });
  protected readonly situacao = computed(() => {
    const [ligados, limite] = [this.ligados(), this.amplificadores.limite()];
    const falta = PRECO_AMPLIFICADOR - this.amplificadores.dinheiro();
    return [
      `Instalados e ligados: ${ligados} de ${limite}.`,
      this.pagar() && `Você tem ${formatarDinheiro(this.amplificadores.dinheiro())}.`,
      this.pagar() && falta > 0 && `Faltam ${formatarDinheiro(falta)} para mais um.`,
      ligados >= limite && "Mais um passa do limite.",
    ].filter(Boolean).join(" ");
  });

  protected abrirCatalogo(): void {
    this.entrada.set(PAGO);
    this.instalando.set(true);
  }

  protected instalar(amplificador: AmplificadorEnum): void {
    this.amplificadores.instalar(amplificador, this.pagar());
  }

  protected usar(
    { instalado, nome, repete }: {
      readonly instalado: AgenteAmplificadorDto; readonly nome: string; readonly repete: boolean;
    },
  ): void {
    this.amplificadores.usar(instalado);
    if (repete) this.repetindo.set(nome);
  }

  protected alternar(instalado: AgenteAmplificadorDto): void {
    this.amplificadores.alternar(instalado);
  }

  protected abrirRemocao(codigo: string | null): void {
    this.aberto.set(codigo);
  }

  protected remover(instalado: AgenteAmplificadorDto, vender: boolean): void {
    this.amplificadores.remover(instalado, vender);
    this.aberto.set(null);
  }

  private pagar(): boolean {
    return this.entrada() === PAGO;
  }
}
