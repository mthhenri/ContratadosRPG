import type { ContaDto as Conta, DadoDto as Dado, FormulaDto as Formula } from "../comum";
import type { CondicaoAtaque, DanoAtaque, DanoTipado, ExplosivoCalculado } from "../dano";
import type { AlcanceEnum, AtributoEnum } from "../enums";
import type { TipoDanoCompleto } from "../equipamento";
import type { DanoFragmento } from "../fragmentos";
import type { UsoHabilidade } from "../habilidades";

// O que muda um ataque e não está na ficha: as habilidades usadas e a situação do alvo.
export interface SituacaoAtaque {
    readonly usadas?: readonly UsoHabilidade[];

    // Quem ataca está Flanqueando este alvo. Sem dizer, vale a condição da ficha.
    readonly flanqueando?: boolean;

    // Alvo na mira (Treinamento Avançado).
    readonly naMira?: boolean;

    // O alvo está Frágil.
    readonly alvoFragil?: boolean;

    // Alvo em até alcance curto (Ver Sem Olhos).
    readonly alvoEmCurto?: boolean;

    // Intelecto do mestre em Ponto Fraco que marcou o alvo.
    readonly intelectoPontoFraco?: number;
}

// Com que item o agente ataca.
export interface UsoArma {
    // A munição é a que aponta para este item.
    readonly armaId: string;

    // Escudo arremessado, no lugar de golpear.
    readonly arremesso?: boolean;

    // Alvo adjacente (Queima-Roupa).
    readonly adjacente?: boolean;
}

// Qual explosivo o agente arremessa ou dispara.
export interface UsoExplosivo {
    readonly explosivoId: string;

    // Bazuca que dispara o Míssil.
    readonly lancadorId?: string;
}

// O ataque de um item inventado na mesa, como ela o escreveu.
export interface AtaquePersonalizado {
    readonly nome: string;
    readonly atributo: AtributoEnum;
    readonly dano: Formula;
    readonly tipo: TipoDanoCompleto | null;
    readonly alcance: AlcanceEnum;
}

// O teste de um ataque, com tudo que soma nele.
export interface TesteAtaque {
    readonly atributo: AtributoEnum;
    readonly dados: Conta;
    readonly valor: Conta;
}

// Uma condição do ataque, com o limite de acúmulos de quem ataca.
export interface CondicaoAgente extends Omit<CondicaoAtaque, "dt"> {
    // Vazia com a Dose Certa: a condição de dano entra sem teste.
    readonly dt: number | null;

    // Vazio nas condições de controle, que não acumulam.
    readonly maximoAcumulos: number | null;
}

// Um ataque pronto para rolar.
export interface AtaqueAgente {
    readonly teste: TesteAtaque;

    // Margem de crítico; 1 é só o 20.
    readonly margemCritico: number;

    readonly alcance: AlcanceEnum;
    readonly dano: DanoAtaque;

    // Cada um com o tipo do próprio fragmento.
    readonly danoFragmentos: readonly DanoFragmento[];

    // O crítico inteiro, já repartido pelos tipos.
    readonly danoCritico: readonly DanoTipado[];

    // O que um ataque furtivo soma.
    readonly danoFurtivo: { readonly dado: Dado; readonly tipo: TipoDanoCompleto | null };

    readonly resistenciaIgnorada: Conta;
    readonly condicoes: readonly CondicaoAgente[];
}

// Um explosivo pronto para o arremesso ou o disparo.
export interface ExplosivoAgente {
    readonly explosivo: ExplosivoCalculado;
    readonly teste: TesteAtaque;

    // Margem de crítico; 1 é só o 20.
    readonly margemCritico: number;

    readonly resistenciaIgnorada: Conta;

    // DT de Sentidos para perceber o Posicionável instalado. Vazia sem ele.
    readonly dtPerceber: number | null;

    // O crítico já repartido pelos tipos. Vazio na Fumaça.
    readonly danoCritico: readonly DanoTipado[];

    readonly condicoes: readonly CondicaoAgente[];
}
