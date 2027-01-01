import { computed, inject, Injectable, signal } from "@angular/core";
import type {
  AmplificadorEnum, AtributoEnum, DescansoEnum, GrauLesaoEnum, ItemEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import {
  HabilidadeEnum, MomentoHabilidadeEnum, PenalidadeEnergiaEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import type { FormulaDto, ParcelaDto } from "@contratados-rpg/shared/motores/v5/comum";
import { ehCondicaoDeDano } from "@contratados-rpg/shared/motores/v5/dano";
import {
  aplicarCura,
  aplicarGolpe,
  cobrarUsos,
  comecarTurno,
  descansar,
  terminarTurno,
  type AgenteAmplificadorDto,
  type AgenteGolpeDto,
  type GolpeAplicadoDto,
  type MudancaDto, type AgenteRolagemSalvaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import {
  avaliarUso,
  calcularCustoHabilidade,
  HABILIDADES,
  podeUsarHabilidade,
} from "@contratados-rpg/shared/motores/v5/habilidades";
import type {
  DescansoMultiplicadoresCalcularDto,
} from "@contratados-rpg/shared/motores/v5/recuperacao";
import type { TesteRoladoDto } from "@contratados-rpg/shared/motores/v5/rolagem";
import { Subject } from "rxjs";

import { COMBATE_DA_FICHA } from "./combate-da-ficha";
import { FichaAgenteStore } from "./ficha-agente.store";
import { HabilidadesAgente } from "./habilidades-agente";
import type { ResultadoGuardado } from "./resultado-guardado";
import { rolarLivre, type RolagemLivre } from "./rolagem-livre";
import { type HabilidadeUsavel, type UsoMarcado } from "./usos-agente";

const { ESFORCO_EXTRA, MUSCULATURA_DE_IMPACTO, SEMPRE_PREPARADO } = HabilidadeEnum;
/** O código de uso da habilidade de Personalidade. */
export const PERSONALIDADE = "PERSONALIDADE";
const VIDA_POR_ESFORCO = 3;
const MAXIMO_DE_ROLAGENS = 20;
/** O turno sempre escreve nestas partes, mesmo sem nada a renovar. */
const SEMPRE_NO_TURNO: ReadonlySet<string> = new Set(["estado.emTurno", "estado.gastoTurno"]);

/** O que um teste rolado deu. `passou` é `null` quando só o Mestre sabe a DT. */
export interface TesteFeito {
  readonly teste: TesteRoladoDto;
  readonly dt: number | null;
  readonly passou: boolean | null;
}

/** O que fazer com o resultado de um teste. Sem `acoes`, é só o que ele quer dizer. */
export interface DesfechoTeste {
  readonly texto: string;
  readonly acoes?: readonly { readonly rotulo: string; readonly fazer: () => void }[];
}

/** Quantas combinações de rolagem uma ficha guarda. */
export const MAXIMO_SALVAS = 40;

/** Um teste pedido por qualquer parte da ficha. */
export interface PedidoTeste {
  readonly janela: "TESTE";
  readonly titulo: string;
  readonly atributo: AtributoEnum;
  /** Usa os números do Teste de Medo. */
  readonly medo?: boolean;
  /** A regra, em uma frase. */
  readonly nota?: string;
  readonly dt?: number;
  /** O que este teste soma além da ficha, como o de um item. */
  readonly dados?: readonly ParcelaDto[];
  readonly valor?: readonly ParcelaDto[];
  readonly margemCritico?: number;
  /** Resistir a algo não é assunto da Área da Origem. */
  readonly semArea?: boolean;
  readonly desfecho?: (feito: TesteFeito) => DesfechoTeste;
  /** Rola ao abrir, com o que estiver marcado nas habilidades. */
  readonly direto?: boolean;
}

/** O teste de ataque que saiu e ainda espera o dano. */
export interface GolpeDado extends Pick<AgenteGolpeDto, "itemId" | "arremesso"> {
  readonly total: number;
  readonly critico: boolean;
}

/** Um ataque: com o item, com o soco ou com uma sequência guardada. */
export interface PedidoAtaque extends Omit<AgenteGolpeDto, "id"> {
  readonly janela: "ATAQUE";
  /** O que falta do combo depois deste golpe. */
  readonly depois?: readonly AgenteGolpeDto[];
  /** Só aceita as Passivas. */
  readonly simples?: boolean;
  /** Vai direto ao dano: o teste já foi feito. */
  readonly soDano?: boolean;
  /** O teste que saiu antes e acertou. */
  readonly acerto?: { readonly critico: boolean };
  /** Rola ao abrir, com o que estiver marcado nas habilidades. */
  readonly direto?: boolean;
  /** Pago com Fúria: não gera mais. */
  readonly semFuria?: boolean;
}

/** Dados que não são de um teste nem de um ataque, como os de um Dom. */
export interface PedidoFormula {
  readonly janela: "FORMULA";
  readonly titulo: string;
  readonly formula: FormulaDto;
  readonly nota?: string;
  /** O total pode voltar como Vida do próprio agente. */
  readonly cura?: boolean;
}

/** O que se escolheu antes do teste de um item, e que ainda vale depois dele. */
export interface PreparoItem {
  readonly emAliado: boolean;
  readonly habilidades: readonly HabilidadeEnum[];
  readonly esterilizante: boolean;
}

/** Usar um item. Com `feito`, o teste já saiu e falta o efeito. */
export interface PedidoItem {
  readonly janela: "ITEM";
  readonly id: string;
  /** O item pode já ter saído da ficha quando o efeito dele rola. */
  readonly item: ItemEnum;
  readonly preparo?: PreparoItem;
  readonly feito?: TesteFeito;
}

/** Montar um Explosivo com esta Sucata. Com `feito`, faltam as modificações. */
export interface PedidoMontar {
  readonly janela: "MONTAR";
  readonly id: string;
  readonly explosivo?: ItemEnum;
  readonly feito?: TesteFeito;
}

/** O que só vale nesta cena num item: Sobrecarregar, Reforço e Modificação Improvisada. */
export interface PedidoItemCena {
  readonly janela: "ITEM_NA_CENA";
  readonly id?: string;
  readonly habilidade?: HabilidadeEnum;
}

/** Curar, gastar Energia ou ganhar: quanto, com o antes e o depois. */
export interface PedidoRecurso {
  readonly janela: "RECURSO";
  readonly acao: "CURAR" | "GASTAR" | "GANHAR";
}

export type PedidoJogo =
  | PedidoRecurso
  | PedidoTeste
  | PedidoAtaque
  | PedidoFormula
  | PedidoItem
  | PedidoItemCena
  | PedidoMontar
  | { readonly janela: "INICIATIVA" }
  | { readonly janela: "GOLPE" }
  /** O dano de uma condição, no começo do turno. */
  | { readonly janela: "CONDICAO"; readonly id: string }
  /** O teste que evita uma condição, ou a põe na ficha. */
  | { readonly janela: "RESISTIR" }
  | { readonly janela: "DESCANSO"; readonly tipo?: DescansoEnum }
  | { readonly janela: "HABILIDADE"; readonly codigo: string }
  | { readonly janela: "EFEITO" };

/** O que aconteceu na ficha e fica à vista enquanto ela está aberta. */
export interface RolagemFeita {
  readonly id: string;
  readonly titulo: string;
  readonly detalhe: string;
  readonly total: string;
  readonly critico?: boolean;
  /** Os dados que saíram. Só o que tem dados vai para o histórico da campanha. */
  readonly resultado?: ResultadoGuardado;
  /** Só o Mestre e quem rolou veem no histórico. */
  readonly privada: boolean;
}

/**
 * O agente em jogo: o turno, o que as habilidades gastam, os golpes e as rolagens. Quem rola abre
 * uma janela por aqui, e só o que muda a ficha é gravado.
 */
@Injectable()
export class JogoAgente {
  private readonly store = inject(FichaAgenteStore);
  private readonly habilidades = inject(HabilidadesAgente);
  private readonly combate = inject(COMBATE_DA_FICHA, { optional: true });

  private readonly _pedido = signal<PedidoJogo | null>(null);
  private readonly _rolagens = signal<readonly RolagemFeita[]>([]);
  private readonly rolada = new Subject<RolagemFeita>();
  readonly rolada$ = this.rolada.asObservable();
  /** As próximas rolagens vão para o histórico só para o Mestre e quem rolou. */
  readonly privadas = signal(false);
  /** A lesão do último golpe aplicado, para a DT de quem cai em Morrendo. */
  readonly lesaoDoGolpe = signal<GrauLesaoEnum | null>(null);
  /** O ataque marca "deu tanto" e passa a vez para o Dano. */
  readonly golpe = signal<GolpeDado | null>(null);
  /** A janela aberta. */
  readonly pedido = this._pedido.asReadonly();
  readonly rolagens = this._rolagens.asReadonly();

  readonly estado = computed(() => this.store.ficha()?.estado ?? null);
  readonly conhecidas = computed<ReadonlySet<HabilidadeEnum>>(
    () => new Set(this.store.agente()?.habilidades),
  );
  readonly restaNoTurno = computed(() =>
    (this.store.agente()?.limiteGasto.total ?? 0) - (this.estado()?.gastoTurno ?? 0));
  private readonly foraDeRitmo = computed(() => (this.estado()?.penalidadesEnergia ?? [])
    .filter(({ penalidade }) => penalidade === PenalidadeEnergiaEnum.FORA_DE_RITMO).length);

  /** Tudo que se gasta na hora. As Passivas já estão nas contas. */
  readonly usaveis = computed<readonly HabilidadeUsavel[]>(() => {
    const agente = this.store.agente();
    if (!agente || this.store.criando) return [];
    return [
      ...agente.habilidades.filter(podeUsarHabilidade).map((habilidade): HabilidadeUsavel => ({
        codigo: habilidade, habilidade, ...this.descrever(habilidade),
      })),
      ...this.habilidades.lista().flatMap(({ id, personalizado }): readonly HabilidadeUsavel[] =>
        (personalizado && personalizado.momento !== MomentoHabilidadeEnum.PASSIVA ? [{
          codigo: id, nome: personalizado.nome, momento: personalizado.momento,
          custo: this.somarRitmo(personalizado.custo),
        }] : [])),
      ...this.listarPersonalidade(),
    ];
  });

  /** O que saiu da última fórmula escrita ou salva. */
  private readonly _livres = signal<readonly RolagemLivre[]>([]);
  readonly livres = this._livres.asReadonly();

  /** A fórmula que o cartão Rolar e o montador editam juntos. */
  private readonly _formula = signal("");
  readonly formula = this._formula.asReadonly();
  private readonly _erroFormula = signal("");
  readonly erroFormula = this._erroFormula.asReadonly();

  /** Os botões que abrem o montador moram nos cartões e a janela, fora deles. */
  readonly montadorAberto = signal(false);
  private readonly _pedidoMontador = signal({ vez: 0, abrir: false });
  readonly pedidoMontador = this._pedidoMontador.asReadonly();

  /** A combinação que o montador está guardando: sem id, é nova. `null` quando não veio da lista. */
  readonly combinacao = signal<{ readonly id: string | null; readonly nome: string } | null>(null);

  alternarMontador(): void {
    this._pedidoMontador.update(({ vez }) => ({ vez: vez + 1, abrir: false }));
  }

  /** Abre o montador com uma combinação salva, ou vazio para fazer uma nova. */
  montarCombinacao(salva?: AgenteRolagemSalvaDto): void {
    this.combinacao.set({ id: salva?.id ?? null, nome: salva?.nome ?? "" });
    this.alterarFormula(salva?.expressao ?? "");
    this._pedidoMontador.update(({ vez }) => ({ vez: vez + 1, abrir: true }));
  }

  alterarFormula(texto: string): void {
    this._formula.set(texto);
    this._erroFormula.set("");
  }

  rolarFormulaEscrita(): void {
    if (!this._formula().trim()) {
      this._erroFormula.set("Escreva uma fórmula, como 3d20 + 10, ou toque nos dados.");
      return;
    }
    this._erroFormula.set(this.rolarFormulaLivre("Rolagem", this._formula()));
  }

  /** Rola uma fórmula com os números do agente. Devolve por que ela não se lê, ou "". */
  rolarFormulaLivre(titulo: string, texto: string): string {
    const [agente, ficha] = [this.store.agente(), this.store.ficha()];
    if (!agente || !ficha || !this.store.podeEditar()) return "";
    let livres: readonly RolagemLivre[];
    try {
      livres = rolarLivre(texto, agente.atributos, ficha.escolhas.nivel);
    } catch (erro) {
      return erro instanceof Error ? erro.message : "Não entendi a fórmula.";
    }
    // O histórico guarda a mais nova em cima: a primeira repetição entra por último.
    for (const { detalhe, total, critico, resultado } of [...livres].reverse()) {
      this.registrar({ titulo, detalhe, total: String(total), critico, resultado });
    }
    this._livres.set(livres);
    return "";
  }

  abrir(pedido: PedidoJogo): void {
    if (this.store.podeEditar()) this._pedido.set(pedido);
  }

  fechar(): void {
    this._pedido.set(null);
  }

  registrar(rolagem: Omit<RolagemFeita, "id" | "privada">): void {
    const feita = { ...rolagem, id: criarCodigo(), privada: this.privadas() };
    this._rolagens.update((antes) => [feita, ...antes].slice(0, MAXIMO_DE_ROLAGENS));
    this.rolada.next(feita);
  }

  /** Os códigos já usados neste turno, ou nesta cena nas que só valem uma vez nela. */
  listarAvisos(usos: readonly UsoMarcado[]): readonly string[] {
    const estado = this.estado();
    const agente = this.store.agente();
    if (!estado || !agente || usos.length === 0) return [];
    const avaliados = usos.map(({ usavel }) => ({
      nome: usavel.nome,
      ...avaliarUso({
        habilidade: usavel.habilidade, custo: 0,
        uso: estado.usos.find(({ id }) => id === usavel.codigo),
        gastoTurno: estado.gastoTurno, limiteGasto: agente.limiteGasto.total,
      }),
    }));
    const noTurno = avaliados.filter(({ repetidaNoTurno, repetidaNaCena }) =>
      repetidaNoTurno && !repetidaNaCena).map(({ nome }) => nome);
    const naCena = avaliados.filter(({ repetidaNaCena }) => repetidaNaCena)
      .map(({ nome }) => nome);
    const passa = this.somarCusto(usos, true) - this.restaNoTurno();
    return [
      noTurno.length > 0 && `Já usada neste turno: ${noTurno.join(", ")}.`,
      naCena.length > 0 && `Só uma vez por cena, e já foi: ${naCena.join(", ")}.`,
      this.somarCusto(usos, true) > 0 && passa > 0
        && `Passa ${passa} E do limite de gasto do turno.`,
    ].filter((aviso) => aviso !== false);
  }

  somarCusto(usos: readonly UsoMarcado[], soNoLimite = false): number {
    return usos.reduce((soma, { usavel }) =>
      soma + (soNoLimite && usavel.foraDoLimite ? 0 : usavel.custo ?? 0), 0);
  }

  /** Cobra o que foi marcado, com o que mais mudar junto, numa gravação só. */
  cobrar(usos: readonly UsoMarcado[], ...junto: readonly MudancaDto[]): void {
    const estado = this.estado();
    if (!estado) return;
    const gastar = (habilidade: HabilidadeEnum, parte: string, vezes: number) =>
      usos.filter(({ pontos = 0, usavel }) => usavel.habilidade === habilidade && pontos > 0)
        .map(({ pontos = 0 }): MudancaDto =>
          ({ tipo: "SOMAR", parte, diferenca: -pontos * vezes }));
    const mudancas = [
      ...cobrarUsos(estado, usos.map(({ usavel: { codigo, custo, foraDoLimite } }) =>
        ({ codigo, custo: custo ?? 0, foraDoLimite }))),
      ...gastar(ESFORCO_EXTRA, "estado.vidaAtual", VIDA_POR_ESFORCO),
      ...gastar(MUSCULATURA_DE_IMPACTO, "estado.furia", 1),
      ...junto,
    ];
    if (mudancas.length > 0) this.store.mudar(...mudancas);
  }

  /** No combate, quem começa e termina o turno é a ordem da mesa. */
  readonly noCombate = computed(() => {
    const ficha = this.store.aberta();
    const lugar = ficha && this.combate?.achar(ficha.id);
    return lugar?.emAndamento ? lugar : null;
  });

  /** Fora do combate, o "Novo turno" só aparece quando ele mudaria alguma coisa. */
  readonly temNovoTurno = computed(() => {
    const ficha = this.store.ficha();
    if (!ficha || this.noCombate()) return false;
    const { condicoes, gastoTurno } = ficha.estado;
    if (gastoTurno > 0 || condicoes.some(({ condicao }) => ehCondicaoDeDano(condicao))) return true;
    const turno = { ficha, criarCodigo };
    return [...terminarTurno(turno), ...comecarTurno(turno)]
      .some(({ parte }) => !SEMPRE_NO_TURNO.has(parte));
  });

  /** Termina o turno atual e começa o próximo, num toque só. */
  novoTurno(): void {
    this.terminarTurno();
    this.comecarTurno();
  }

  comecarTurno(): void {
    this.golpe.set(null);
    const ficha = this.store.ficha();
    if (ficha) this.store.mudar(...comecarTurno({ ficha, criarCodigo }));
  }

  terminarTurno(): void {
    const ficha = this.store.ficha();
    if (ficha) this.store.mudar(...terminarTurno({ ficha, criarCodigo }));
  }

  /** Conta um uso sem custo: do que só vale uma vez por turno ou por cena, e não é habilidade. */
  contar(codigo: string, ...junto: readonly MudancaDto[]): void {
    this.cobrar([{ usavel: { codigo, nome: "", momento: null, custo: 0 } }], ...junto);
  }

  /** O que este dano, já reduzido, faria na ficha. */
  preverGolpe(valor: number): GolpeAplicadoDto | null {
    const [estado, calculado] = [this.estado(), this.store.agente()];
    return estado && calculado && aplicarGolpe({ estado, calculado, valor });
  }

  preverCura(valor: number): readonly MudancaDto[] {
    const [estado, calculado] = [this.estado(), this.store.agente()];
    return estado && calculado ? aplicarCura({ estado, calculado, valor }).mudancas : [];
  }

  curar(valor: number): void {
    const mudancas = this.preverCura(valor);
    if (mudancas.length > 0) this.store.mudar(...mudancas);
  }

  /** Termina a cena, devolve Vida e Energia e muda o que vier junto, como a refeição gasta. */
  descansar(
    descanso: DescansoMultiplicadoresCalcularDto, separar: readonly string[] = [],
    ...junto: readonly MudancaDto[]
  ): void {
    const ficha = this.store.ficha();
    if (!ficha) return;
    this.lesaoDoGolpe.set(null);
    this.store.mudar(...junto, ...descansar({ ficha, descanso, separar }));
  }

  /** Um Amplificador ligado, se o agente tiver. */
  obterAmplificador(amplificador: AmplificadorEnum): AgenteAmplificadorDto | null {
    return this.store.ficha()?.escolhas.amplificadores.find((instalado) =>
      instalado.amplificador === amplificador && !instalado.desligado) ?? null;
  }

  private descrever(habilidade: HabilidadeEnum): Pick<
    HabilidadeUsavel, "nome" | "momento" | "custo"
  > {
    const { momento, nome } = HABILIDADES[habilidade];
    const { atributos } = this.store.agente()!;
    return {
      nome, momento,
      custo: habilidade === SEMPRE_PREPARADO ? null
        : calcularCustoHabilidade({ habilidade, atributos, foraDeRitmo: this.foraDeRitmo() }),
    };
  }

  private listarPersonalidade(): readonly HabilidadeUsavel[] {
    const personalidade = this.store.ficha()?.escolhas.personalidade;
    if (!personalidade) return [];
    const { estagios, palavra } = personalidade;
    const estagio = estagios[Math.min(this.habilidades.fortificacoes(), estagios.length - 1)];
    return estagio ? [{
      codigo: PERSONALIDADE, nome: palavra, momento: null, foraDoLimite: true,
      custo: this.somarRitmo(estagio.custo),
    }] : [];
  }

  private somarRitmo(custo: number | null): number | null {
    return custo ? custo + this.foraDeRitmo() : custo;
  }
}

export function criarCodigo(): string {
  return crypto.randomUUID();
}
