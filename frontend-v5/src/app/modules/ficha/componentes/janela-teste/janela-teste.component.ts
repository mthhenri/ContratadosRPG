import {
  booleanAttribute, Component, computed, inject, input, linkedSignal, signal, type OnInit,
} from "@angular/core";
import { AMPLIFICADORES } from "@contratados-rpg/shared/motores/v5/amplificadores";
import { NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import { ehExperimento } from "@contratados-rpg/shared/motores/v5/classes";
import { montarContaLivre } from "@contratados-rpg/shared/motores/v5/comum";
import {
  AtributoEnum, CriterioRolagemEnum, HabilidadeEnum, ItemEnum, MaestriaEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import type { AgenteAmplificadorDto, MudancaDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import { calcularEfeitosTeste } from "@contratados-rpg/shared/motores/v5/habilidades";
import { listarAssuntosOrigem } from "@contratados-rpg/shared/motores/v5/identidade";
import {
  rerolarDadoTeste, rolarTeste, usarDadoGuardado, usarSegundaChance, type TesteRoladoDto,
} from "@contratados-rpg/shared/motores/v5/rolagem";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { AmplificadoresAgente } from "../../amplificadores-agente";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { JogoAgente, type PedidoTeste, type TesteFeito } from "../../jogo-agente";
import { MarcasHabilidade } from "../../marcas-habilidade";
import { guardarTeste } from "../../resultado-guardado";
import {
  entraNoTeste, listarUsadas, marcarDoPasso, type HabilidadeUsavel, type UsoMarcado,
} from "../../usos-agente";
import { descreverGasto } from "../../descrever-gasto";
import { AcoesJogo } from "../acoes-jogo/acoes-jogo.component";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { DadosRolados, listarDadosTeste } from "../dados-rolados/dados-rolados.component";
import { Escolha } from "../escolha/escolha.component";
import { NumeroAvulso } from "../numero-avulso/numero-avulso.component";
import { Passo } from "../passo/passo.component";
import { ResultadoRolado } from "../resultado-rolado/resultado-rolado.component";
import { UsosHabilidade } from "../usos-habilidade/usos-habilidade.component";

const { CONTROLE_DE_VARIAVEIS, MIMADO, SEGUNDA_CHANCE } = HabilidadeEnum;
const FALHA_SEGUNDA_CHANCE = 5;
const FALHA_CALCULO_PERFEITO = 3;

/** Um teste: o que entra antes, os dados e o que ainda pode mudar o resultado. */
@Component({
  selector: "app-janela-teste",
  imports: [
    AcoesJogo, AvisoFicha, Botao, DadosRolados, Escolha, NumeroAvulso, Passo, ResultadoRolado,
    UsosHabilidade,
  ],
  templateUrl: "./janela-teste.component.html",
  styleUrl: "../formulario-ficha.scss",
})
export class JanelaTeste implements OnInit {
  private readonly store = inject(FichaAgenteStore);
  private readonly jogo = inject(JogoAgente);
  private readonly amplificadores = inject(AmplificadoresAgente);
  private readonly marcas = inject(MarcasHabilidade);

  readonly pedido = input.required<PedidoTeste>();
  /** No cartão do canto, o resultado vai curto. */
  readonly compacta = input(false, { transform: booleanAttribute });

  protected readonly marcados = signal<readonly UsoMarcado[]>([]);
  protected readonly dt = linkedSignal(() => this.pedido().dt ?? 0);
  protected readonly maisDados = signal(0);
  protected readonly maisValor = signal(0);
  protected readonly daArea = signal(false);
  protected readonly guardado = signal("");
  protected readonly teste = signal<TesteRoladoDto | null>(null);
  /** Passou por decisão de uma Maestria, com o resultado que for. */
  private readonly perdoado = signal(false);
  protected readonly recado = signal("");
  /** O que o toque gastou, dito junto do resultado. */
  protected readonly pago = signal("");

  protected readonly opcoes = computed(() => this.jogo.usaveis()
    .filter((usavel) => entraNoTeste(usavel, this.pedido().atributo)));
  protected readonly area = computed(() => {
    const { medo, semArea } = this.pedido();
    const ficha = this.store.ficha();
    if (medo || semArea || !ficha?.escolhas.origem) return "";
    const { escolhas: { formacao, origem }, estado: { amaldicoado } } = ficha;
    return listarAssuntosOrigem({
      ...origem, amaldicoado, ehExperimento: ehExperimento(formacao.classe),
    }).join(", ");
  });
  protected readonly guardados = computed(() => {
    const dados = this.jogo.estado()?.dadosGuardados ?? [];
    return dados.length === 0 ? [] : [
      { valor: "", rotulo: "Rolar" },
      ...dados.map(({ id, valor }) => ({ valor: id, rotulo: `Dado guardado: ${valor}` })),
    ];
  });
  /** O café ou a foto que o agente já usou vale no próximo teste de Vontade. */
  private readonly conforto = computed(() =>
    (this.pedido().atributo === AtributoEnum.VONTADE
      ? this.jogo.estado()?.itensAtivos.find(({ item }) => item === ItemEnum.CONFORTO_PESSOAL)
      : undefined));

  protected readonly conta = computed(() => {
    const agente = this.store.agente();
    if (!agente) return null;
    const pedido = this.pedido();
    const efeitos = calcularEfeitosTeste({
      atributo: pedido.atributo, usadas: listarUsadas(this.marcados()),
    });
    const base = pedido.medo ? agente.testeMedo : agente.testes[efeitos.atributo];
    const aMao = (valor: number) => (valor === 0 ? [] : [{ origem: "Somado agora", valor }]);
    return {
      atributo: NOME_ATRIBUTO[efeitos.atributo],
      dados: montarContaLivre([
        ...base.dados.parcelas, ...(pedido.dados ?? []), ...efeitos.dados,
        ...(this.daArea() ? [{ origem: "Área da Origem", valor: 1 }] : []),
        ...(this.conforto() ? [{ origem: "Conforto Pessoal", valor: 1 }] : []),
        ...aMao(this.maisDados()),
      ]),
      valor: montarContaLivre([
        ...base.valor.parcelas, ...(pedido.valor ?? []), ...efeitos.valor,
        ...aMao(this.maisValor()),
      ]),
    };
  });

  protected readonly feito = computed<TesteFeito | null>(() => {
    const teste = this.teste();
    if (!teste) return null;
    const dt = this.dt() || null;
    return {
      teste, dt,
      passou: this.perdoado() || (dt === null ? null : teste.total >= dt),
    };
  });
  protected readonly dados = computed(() => listarDadosTeste(this.teste()!));
  protected readonly situacao = computed(() => {
    const feito = this.feito();
    if (!feito) return "";
    const { dt, passou, teste: { criterio, total } } = feito;
    const pior = criterio === CriterioRolagemEnum.PIOR ? " Valeu o pior dado." : "";
    if (this.perdoado()) return `Passou com o Cálculo Perfeito.${pior}`;
    if (passou === null || dt === null) return `Diga o total ao Mestre.${pior}`;
    const folga = Math.abs(total - dt);
    const por = folga === 0 ? "" : ` por ${folga}`;
    return `${passou ? "Passou" : "Falhou"}${por} contra DT ${dt}.${pior}`;
  });
  protected readonly desfecho = computed(() => {
    const feito = this.feito();
    return feito && (this.pedido().desfecho?.(feito) ?? null);
  });

  /** O que o agente tem e ainda pode mudar este resultado. */
  protected readonly remedios = computed(() => {
    const feito = this.feito();
    if (!feito || feito.passou) return [];
    const { dt, teste } = feito;
    const falta = dt === null ? 0 : dt - teste.total;
    const { atributo } = this.pedido();
    const usavel = (habilidade: HabilidadeEnum) =>
      this.jogo.usaveis().find((candidata) => candidata.habilidade === habilidade);
    const [segunda, controle] = [usavel(SEGUNDA_CHANCE), usavel(CONTROLE_DE_VARIAVEIS)];
    const noPior = teste.criterio === CriterioRolagemEnum.PIOR;
    const perfeito = this.store.ficha()?.escolhas.maestria === MaestriaEnum.CALCULO_PERFEITO;
    return [
      ...(segunda && falta <= FALHA_SEGUNDA_CHANCE && !(noPior && teste.rolados.length < 2) ? [{
        rotulo: `Segunda Chance: ${noPior ? "tirar o pior dado" : "mais 1D20"} (${
          segunda.custo} E)`,
        fazer: () => this.gastar(segunda, usarSegundaChance(teste)),
      }] : []),
      ...(controle ? [{
        rotulo: `Controle de Variáveis: refazer com −1 dado (${controle.custo} E)`,
        fazer: () => this.gastar(controle, rolarTeste({ ...teste, dados: teste.dados - 1 })),
      }] : []),
      ...(perfeito && falta <= FALHA_CALCULO_PERFEITO ? [{
        rotulo: "Cálculo Perfeito: falhou por até 3, passa",
        fazer: () => this.perdoado.set(true),
      }] : []),
      ...this.amplificadores.lista().filter(({ amplificador, desligado }) =>
        !desligado && AMPLIFICADORES[amplificador].refaz?.includes(atributo))
        .map((instalado) => ({
          rotulo: `Amplificador ${AMPLIFICADORES[instalado.amplificador].nome}: refazer`,
          fazer: () => this.refazer(instalado, teste),
        })),
    ];
  });
  protected readonly tocaveis = computed(() => {
    const teste = this.teste();
    return teste && this.jogo.conhecidas().has(MIMADO)
      ? new Set(teste.rolados.map((_, indice) => indice)) : null;
  });

  /** O que está marcado na ficha já entra; no toque direto, o dado rola junto. */
  ngOnInit(): void {
    const cabem = new Set(this.opcoes().map(({ codigo }) => codigo));
    const { daMesa, direto, habilidades } = this.pedido();
    const doPasso = marcarDoPasso(this.jogo.usaveis(), habilidades, daMesa);
    const jaNoPasso = new Set(doPasso.map(({ usavel }) => usavel.codigo));
    this.marcados.set([
      ...doPasso, ...this.marcas.usos().filter(({ usavel }) => !jaNoPasso.has(usavel.codigo)),
    ].filter(({ usavel }) => cabem.has(usavel.codigo)));
    if (direto) this.rolar();
  }

  protected rolar(): void {
    const conta = this.conta();
    if (!conta) return;
    const dto = {
      dados: conta.dados.total, valorFixo: conta.valor.total,
      margemCritico: this.pedido().margemCritico,
    };
    const guardado = this.jogo.estado()?.dadosGuardados
      .find(({ id }) => id === this.guardado());
    const conforto = this.conforto();
    const junto: readonly MudancaDto[] = [
      ...(guardado
        ? [{ tipo: "TIRAR", parte: "estado.dadosGuardados", id: guardado.id } as const] : []),
      ...(conforto
        ? [{ tipo: "TIRAR", parte: "estado.itensAtivos", id: conforto.id } as const] : []),
    ];
    const teste = guardado ? usarDadoGuardado(dto, guardado.valor) : rolarTeste(dto);
    this.jogo.cobrar(this.marcados(), ...junto);
    this.pago.set(descreverGasto(this.marcados(), this.jogo.somarCusto(this.marcados())));
    this.marcas.desmarcar(this.marcados());
    this.mostrar(teste);
  }

  /** Mimado: troca o dado tocado, por 1 E cada vez. */
  protected rerolar(indice: number): void {
    const mimado = this.jogo.usaveis().find(({ habilidade }) => habilidade === MIMADO);
    const teste = this.teste();
    if (mimado && teste) this.gastar(mimado, rerolarDadoTeste(teste, indice));
  }

  /** Volta para antes de rolar, com o que foi pago já pago. */
  protected deNovo(): void {
    this.marcados.set([]);
    this.guardado.set("");
    this.perdoado.set(false);
    this.teste.set(null);
    this.recado.set("");
    this.pago.set("");
  }

  protected rolarDeNovo(): void {
    this.deNovo();
    this.rolar();
  }

  /** A mesma rolagem, agora na janela, para pôr DT e bônus antes. */
  protected rolarComBonus(): void {
    this.jogo.abrir({ ...this.pedido(), direto: false });
  }

  protected concluir(fazer: () => void): void {
    this.jogo.fechar();
    fazer();
  }

  protected fechar(): void {
    this.jogo.fechar();
  }

  private gastar(usavel: HabilidadeUsavel, teste: TesteRoladoDto): void {
    this.jogo.cobrar([{ usavel }]);
    this.mostrar(teste);
  }

  private refazer(instalado: AgenteAmplificadorDto, teste: TesteRoladoDto): void {
    this.recado.set(this.amplificadores.usarRolando(instalado));
    this.mostrar(rolarTeste(teste));
  }

  private mostrar(teste: TesteRoladoDto): void {
    this.teste.set(teste);
    this.jogo.registrar({
      titulo: this.pedido().titulo,
      detalhe: `${teste.rolados.length}D20 (${teste.rolados.join(", ")})`,
      total: String(teste.total), critico: teste.critico, resultado: guardarTeste(teste),
    });
  }
}
