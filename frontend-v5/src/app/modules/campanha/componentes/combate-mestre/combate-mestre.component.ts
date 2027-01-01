import {
  Component, computed, inject, input, output, signal, viewChild,
} from "@angular/core";
import type { EncontroRecuperadoDto } from "@contratados-rpg/shared/dtos/encontro";
import { CenaTipoEnum, RolagemVisibilidadeEnum } from "@contratados-rpg/shared/enums";
import { escreverFormula } from "@contratados-rpg/shared/motores/v5/comum";
import { obterTipoCondicaoDano } from "@contratados-rpg/shared/motores/v5/dano";
import type { CondicaoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { rolarFormula } from "@contratados-rpg/shared/motores/v5/rolagem";
import { catchError, EMPTY } from "rxjs";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { MenuAcoes } from "../../../../shared/ui/menu-acoes/menu-acoes.component";
import { NotificacaoService } from "../../../../shared/ui/notificacao/notificacao.service";
import { nomearEncontro } from "../../../cena/rotulos-cena";
import type { PedidoAFicha } from "../../../ficha/combate-da-ficha";
import { AvisoFicha } from "../../../ficha/componentes/aviso-ficha/aviso-ficha.component";
import { guardarFormula } from "../../../ficha/resultado-guardado";
import { RolagemService } from "../../../ficha/rolagem.service";
import { criarPainelEstreito, criarTelaEstreita } from "../../../ficha/tela-estreita";
import type { AgenteDaCampanha } from "../../agentes-da-campanha";
import { CombateDaCampanha } from "../../combate-da-campanha";
import { CombateService } from "../../combate.service";
import {
  estaEmAndamento, listarDanosDoTurno, listarEmpates, listarPosicoes, rolarIniciativas,
  type Combatente, type DanoDoTurno,
} from "../../ler-combate";
import { calcularDanoNoInimigo, SEM_RESISTENCIAS } from "../../resistencias-inimigo";
import { CartaoCombatente } from "../cartao-combatente/cartao-combatente.component";
import { ConducaoTurno } from "../conducao-turno/conducao-turno.component";
import { Desempate } from "../desempate/desempate.component";
import { JanelaAgentes } from "../janela-agentes/janela-agentes.component";
import { JanelaAvulso } from "../janela-avulso/janela-avulso.component";
import {
  JanelaCondicoesAvulso,
} from "../janela-condicoes-avulso/janela-condicoes-avulso.component";
import {
  JanelaDanoInimigo,
} from "../janela-dano-inimigo/janela-dano-inimigo.component";
import {
  JanelaIniciativaCombatente,
} from "../janela-iniciativa-combatente/janela-iniciativa-combatente.component";
import { JanelaRolar } from "../janela-rolar/janela-rolar.component";
import { TrilhaTurnos } from "../trilha-turnos/trilha-turnos.component";

/** O lugar que o menu pede no celular, onde cada ação é mais alta. */
const ALTURA_DO_MENU = 250;
/** A coluna da ordem (220px), o vão, um cartão de 300px e o respiro do painel. */
const LARGURA_EM_PE = 576;

type Janela = "AGENTES" | "AVULSO" | "CONDICOES" | "DANO" | "INICIATIVA" | "MUDAR" | "ROLAR";

/** A cena com Iniciativa na mesa do Mestre: a ordem, a vez e quem está nela. */
@Component({
  selector: "app-combate-mestre",
  imports: [
    AvisoFicha, Botao, CartaoCombatente, Cartao, ConducaoTurno, Desempate, EstadoVazio, Icone,
    JanelaAgentes, JanelaAvulso, JanelaCondicoesAvulso, JanelaDanoInimigo,
    JanelaIniciativaCombatente, JanelaRolar, MenuAcoes, TrilhaTurnos,
  ],
  templateUrl: "./combate-mestre.component.html",
  styleUrl: "./combate-mestre.component.scss",
})
export class CombateMestre {
  private readonly servico = inject(CombateService);
  private readonly estado = inject(CombateDaCampanha);
  private readonly rolagens = inject(RolagemService);
  private readonly confirmacao = inject(ConfirmacaoService);
  private readonly notificacoes = inject(NotificacaoService);

  readonly combate = input.required<EncontroRecuperadoDto>();
  readonly tipo = input(CenaTipoEnum.COMBATE);
  readonly planejada = input(false);
  readonly agentes = input.required<readonly AgenteDaCampanha[]>();
  readonly abriuFicha = output<number>();
  /** Uma janela que só a ficha de um agente abre. */
  readonly pediu = output<PedidoAFicha>();

  private readonly telaEstreita = criarTelaEstreita();
  private readonly painelEstreito = criarPainelEstreito(LARGURA_EM_PE);
  /** A ordem dos turnos deitada, em cima dos cartões, em vez de numa coluna ao lado deles. */
  protected readonly emFaixa = computed(() => this.telaEstreita() || this.painelEstreito());
  protected readonly esperando = this.estado.emOperacao;
  protected readonly janela = signal<Janela | null>(null);
  protected readonly escreverFormula = escreverFormula;

  protected readonly titulo = computed(() => nomearEncontro(this.tipo()));
  protected readonly encontro = computed(() => this.titulo().toLowerCase());
  protected readonly andando = computed(() => estaEmAndamento(this.combate()));
  protected readonly nomeDaVez = computed(() => this.estado.daVez()?.nome ?? "");
  protected readonly noComeco = computed(() => {
    const { rodadaAtual, turnoIndice } = this.combate();
    return rodadaAtual <= 1 && turnoIndice === 0;
  });
  protected readonly posicoes = computed(() => listarPosicoes(this.combate()));
  protected readonly semIniciativa = computed(() => this.combate().combatentes
    .filter(({ iniciativa }) => iniciativa === null).map(({ nome }) => nome).join(", "));
  protected readonly empates = computed(() => listarEmpates(this.combate()));
  /** Depois de começar, o desempate só aparece quando o Mestre pede. */
  protected readonly comEmpates = signal(false);
  protected readonly danos = computed(() => listarDanosDoTurno(this.combate()));

  private readonly menu = viewChild.required(MenuAcoes);
  private readonly alvoId = signal<number | null>(null);
  protected readonly alvo = computed(() =>
    this.combate().combatentes.find(({ id }) => id === this.alvoId()) ?? null);
  protected readonly acoes = computed(() => [
    ...(this.alvo()?.fichaId === null ? [
      { id: "ROLAR", rotulo: "Rolar dados" },
      { id: "CONDICOES", rotulo: "Condições" },
      { id: "MUDAR", rotulo: "Mudar inimigo" },
    ] : [{ id: "FICHA", rotulo: "Abrir a ficha" }]),
    { id: "INICIATIVA", rotulo: "Mudar a Iniciativa" },
    { id: "TIRAR", rotulo: "Tirar da cena", perigo: true },
  ]);

  protected abrirMenu(combatente: Combatente, lugar: DOMRect): void {
    this.alvoId.set(combatente.id);
    const maisBaixo = window.innerHeight - ALTURA_DO_MENU;
    this.menu().abrirContextual(lugar.right, Math.min(lugar.bottom, maisBaixo));
  }

  protected agir(acao: string): void {
    const alvo = this.alvo();
    if (!alvo) return;
    if (acao === "FICHA") this.abriuFicha.emit(alvo.fichaId!);
    else if (acao === "TIRAR") void this.tirar(alvo);
    else this.janela.set(acao as Janela);
  }

  protected mudarVida({ id }: Combatente, delta: number): void {
    this.estado.mudar(() => this.servico.ajustarVida(id, { delta, origemTexto: null }));
  }

  /** O dano do agente é resolvido na ficha dele, onde estão a reação e as resistências. */
  protected receberDano({ fichaId, id }: Combatente): void {
    if (fichaId !== null) {
      this.pediu.emit({ fichaId, janela: "GOLPE" });
      return;
    }
    this.alvoId.set(id);
    this.janela.set("DANO");
  }

  protected pedirIniciativa(): void {
    this.estado.mudar(({ id }) => this.servico.pedirIniciativa(id), () =>
      this.notificacoes.notificar({
        severidade: "sucesso", resumo: "Iniciativa pedida",
        detalhe: "Cada jogador recebeu o aviso para rolar a sua.",
      }));
  }

  protected rolarIniciativas(): void {
    this.estado.mudar((combate) =>
      this.servico.preencherIniciativas(combate.id, rolarIniciativas(combate)));
  }

  protected iniciar(): void {
    this.estado.mudar(({ id }) => this.servico.iniciar(id));
  }

  protected voltar(): void {
    this.estado.mudar(({ id }) => this.servico.voltar(id));
  }

  protected passar(): void {
    this.estado.passarVez();
  }

  protected ordenar(ids: readonly number[]): void {
    this.estado.mudar(({ id }) => this.servico.ordenarEmpate(id, ids));
  }

  /** O dano de uma condição. No agente, a ficha dele tira a resistência e mostra a conta. */
  protected cobrar({ combatente, condicao, formula }: DanoDoTurno): void {
    if (combatente.fichaId !== null) {
      this.pediu.emit({
        fichaId: combatente.fichaId, janela: "CONDICAO",
        condicao: condicao.condicao as CondicaoEnum,
      });
      return;
    }
    const rolada = rolarFormula({ formula });
    const { total } = calcularDanoNoInimigo(
      combatente.dadosAvulso?.resistencias ?? SEM_RESISTENCIAS, { partes: [{
        dano: rolada.total, tipo: obterTipoCondicaoDano(condicao.condicao as CondicaoEnum),
      }] },
    );
    const { id: combateId } = this.combate();
    this.rolagens.registrarAvulso(combateId, combatente.id, {
      rotulo: condicao.nome, formula: escreverFormula(formula), resultado: guardarFormula(rolada),
      visibilidade: RolagemVisibilidadeEnum.PRIVADA,
    }).pipe(catchError(() => EMPTY)).subscribe();
    this.estado.mudar(() => this.servico.ajustarVida(combatente.id, {
      delta: -total, origemTexto: condicao.nome, condicaoDoDano: condicao.condicao,
    }), () => this.notificacoes.notificar({
      severidade: "informacao", resumo: total > 0
        ? `${combatente.nome} perdeu ${total} de Vida` : `${combatente.nome} segurou o dano`,
      detalhe: `${condicao.nome}: ${rolada.dados.map(({ valor }) => valor).join(" + ")}.`
        + (total === rolada.total ? "" : ` Com as resistências, passam ${total}.`),
    }));
  }

  private async tirar({ id, nome }: Combatente): Promise<void> {
    const tira = await this.confirmacao.confirmar({
      titulo: "Tirar da cena", mensagem: `Tirar ${nome} da cena?`, entidade: nome,
      rotuloConfirmar: "Tirar",
    });
    if (tira) this.estado.mudar(() => this.servico.remover(id));
  }
}
