import {
    AplicadorGolpe, AplicadorTurno, cobrarHabilidades, contarTurnoCondicoes,
    type CondicaoCombate, type GolpeAplicado,
} from "../combate";
import { BaseAgente, type FormulaDto } from "../comum";
import {
    CalculadorCriatura, CalculadorDanoCriatura, type Criatura, type GolpeContraCriatura,
    type ParteContraCriatura, type ProtecaoCriatura,
} from "../criatura";
import type { DanoTipado } from "../dano";
import { CalculadorDano, type ParteGolpe } from "../defesa";
import type { AtributoEnum, CondicaoEnum, HabilidadeEnum } from "../enums";
import { CalculadorCondicoes } from "../estado";
import {
    CalculadorAtaqueAgente, CalculadorFicha, type AgenteCalculado, type AtaqueAgente,
    type SituacaoAtaque,
} from "../ficha";
import { aplicarMudancas, type AgenteFichaDto, type MudancaDto } from "../gravacao";
import { CalculadorHabilidade } from "../habilidades";
import { definirEstado, LeitorFicha } from "../preparador";
import {
    RoladorDados, type EntradaTeste, type FormulaRolada, type TesteRolado,
} from "../rolagem";
import { guardarFichaDeProva } from "./ficha-guardada";
import { FICHAS_DE_PROVA } from "./fichas-de-prova";

// Uma mesa de mentira, para os testes contarem um combate. Ela guarda as fichas e entrega os dados
// já escolhidos. Nenhuma conta do jogo mora aqui: cada número vem de um motor.

/** Entrega os dados nesta ordem. Sobrar ou faltar um é erro: o motor rolou outra quantidade. */
export function usarDados<TRolagem>(
    dados: readonly number[], rolar: (rolador: RoladorDados, sortear: () => number) => TRolagem,
): TRolagem {
    const fila = [...dados];

    const sortear = (faces = Infinity): number => {
        const dado = fila.shift();

        if (dado === undefined) throw new Error(`O motor pediu mais que ${dados.length} dados.`);
        if (dado > faces) throw new Error(`Não existe ${dado} num D${faces}.`);

        return dado;
    };

    const rolagem = rolar(new RoladorDados(sortear), sortear);

    if (fila.length > 0) throw new Error(`O motor não rolou ${fila.length} dos dados.`);

    return rolagem;
}

export function rolarTeste(teste: EntradaTeste, ...dados: readonly number[]): TesteRolado {
    return usarDados(dados, (rolador) => rolador.rolarTeste(teste));
}

export function rolarFormula(formula: FormulaDto, ...dados: readonly number[]): FormulaRolada {
    return usarDados(dados, (rolador) => rolador.rolarFormula({ formula }));
}

/** O teste de uma ficha ou de um ataque, como o rolador o pede. */
export function montarTeste(
    { dados, valor }: Pick<AtaqueAgente["teste"], "dados" | "valor">, margemCritico?: number,
): EntradaTeste {
    return { dados: dados.total, valorFixo: valor.total, margemCritico };
}

/** Os pedaços do golpe, como os motores de dano os pedem. */
export function separarPartes(
    danos: readonly DanoTipado[],
): readonly Readonly<ParteContraCriatura>[] {
    return danos.map(({ dano, tipo }) => ({ dano, ...tipo }));
}

// Uma Iniciativa pronta para rolar.
export interface Iniciativa {
    readonly formula: FormulaDto;

    // Quantos dados podem ser rolados de novo.
    readonly rerolagens: number;
}

// Um agente sentado à mesa, com a ficha que vai mudando.
export class AgenteMesa {
    ficha: AgenteFichaDto;

    // Só para os códigos do que entra nas listas não se repetirem.
    private codigos = 0;

    /** Começa com a Vida e a Energia cheias. */
    constructor(id: string) {
        this.ficha = guardarFichaDeProva(FICHAS_DE_PROVA.find((ficha) => ficha.id === id)!);

        const { energiaMaxima, vidaMaxima } = this.calculado;

        this.mudar(
            definirEstado("vidaAtual", vidaMaxima.total),
            definirEstado("energiaAtual", energiaMaxima.total),
        );
    }

    /** Os números de agora: a ficha é lida de novo a cada consulta, como no site. */
    get calculado(): AgenteCalculado {
        return new CalculadorFicha(new LeitorFicha(this.ficha).montarAgente()).calcular();
    }

    get estado(): AgenteFichaDto["estado"] {
        return this.ficha.estado;
    }

    /** O que a mesa acompanha de um agente durante a luta. */
    get barras(): { readonly vida: number; readonly extra: number; readonly energia: number } {
        const { energiaAtual, vidaAtual, vidaExtra } = this.estado;

        return { vida: vidaAtual, extra: vidaExtra, energia: energiaAtual };
    }

    get habilidades(): CalculadorHabilidade {
        return new CalculadorHabilidade(
            new BaseAgente(this.ficha.escolhas.nivel, this.calculado.atributos),
        );
    }

    mudar(...mudancas: readonly MudancaDto[]): void {
        this.ficha = aplicarMudancas(this.ficha, mudancas);
    }

    comecarTurno(): void {
        this.mudar(...new AplicadorTurno(this.ficha, () => this.criarCodigo()).comecar());
    }

    terminarTurno(): void {
        this.mudar(...new AplicadorTurno(this.ficha, () => this.criarCodigo()).terminar());
    }

    /** Paga as habilidades com o custo do livro. */
    gastar(...usadas: readonly HabilidadeEnum[]): void {
        const cobradas = usadas.map((codigo) =>
            ({ codigo, custo: this.habilidades.calcularCusto(codigo) }));

        this.mudar(...cobrarHabilidades(this.estado.usos, cobradas));
    }

    /** O número que a ficha mostra ao lado da habilidade, como a redução do Couro Grosso. */
    lerNumero(habilidade: HabilidadeEnum): number {
        const { valor } = this.habilidades.listarNumeros(habilidade)[0];

        if (!("total" in valor)) throw new Error(`${habilidade} rola dados.`);

        return valor.total;
    }

    /** Os dados que a ficha mostra ao lado da habilidade, como a cura da Regeneração. */
    lerFormula(habilidade: HabilidadeEnum): FormulaDto {
        const { valor } = this.habilidades.listarNumeros(habilidade)[0];

        if ("total" in valor) throw new Error(`${habilidade} não rola dados.`);

        return valor;
    }

    /** O que ele rola na Iniciativa e quantos dados pode trocar. */
    prepararIniciativa(): Iniciativa {
        const { dadosIniciativa, rerolagensIniciativa, valorIniciativa } = this.calculado;

        return {
            formula: {
                dados: [{ quantidade: dadosIniciativa.total, faces: 6 }],
                fixo: valorIniciativa.total,
            },
            rerolagens: rerolagensIniciativa,
        };
    }

    prepararAtaque(situacao: SituacaoAtaque = {}): CalculadorAtaqueAgente {
        const agente = new LeitorFicha(this.ficha).montarAgente();

        return new CalculadorAtaqueAgente(agente, this.calculado, situacao);
    }

    testar(atributo: AtributoEnum, ...dados: readonly number[]): TesteRolado {
        return rolarTeste(montarTeste(this.calculado.testes[atributo]), ...dados);
    }

    /** Passa o golpe pelas proteções da ficha e tira a Vida. */
    sofrer(
        partes: readonly ParteGolpe[],
        opcoes: { readonly metades?: number; readonly reducoes?: number } = {},
    ): GolpeAplicado & { readonly passou: number } {
        const { calculado } = this;
        const { dano, tipos } = calculado.resistencias;

        const { total } = new CalculadorDano({ partes, ...opcoes }, {
            resistenciaDano: dano.total,
            resistencias: Object.fromEntries(
                Object.entries(tipos).map(([tipo, conta]) => [tipo, conta.total]),
            ),
            fraquezas: calculado.fraquezas,
        });

        const golpe = new AplicadorGolpe(this.estado, calculado).aplicarDano(total);

        this.mudar(...golpe.mudancas);

        return { ...golpe, passou: total };
    }

    curar(cura: number): void {
        this.mudar(...new AplicadorGolpe(this.estado, this.calculado).aplicarCura(cura).mudancas);
    }

    /** Põe algo numa lista do estado. O `aplicarMudancas` confere o formato. */
    por(lista: keyof AgenteFichaDto["estado"], campos: Readonly<Record<string, unknown>>): void {
        const elemento = { id: this.criarCodigo(), ...campos };

        this.mudar({ tipo: "POR", parte: `estado.${lista}`, elemento });
    }

    private criarCodigo(): string {
        this.codigos += 1;

        return `codigo-${this.codigos}`;
    }
}

// Uma criatura na mesa. Ela não tem ficha guardada: só a Vida e as condições mudam.
export class CriaturaMesa {
    readonly numeros: CalculadorCriatura;
    vida: number;
    condicoes: readonly CondicaoCombate[] = [];

    constructor(private readonly criatura: Criatura, private readonly protecao: ProtecaoCriatura) {
        this.numeros = new CalculadorCriatura(criatura);
        this.vida = this.numeros.calcularVida();
    }

    /** O teste dela, com os dados que as condições tiram. */
    montarTeste(atributo: AtributoEnum): EntradaTeste {
        const teste = this.numeros.montarTeste(atributo);
        const condicoes = this.condicoes.map(({ condicao }) => condicao);

        const perdidos = new CalculadorCondicoes({ condicoes }).listarBonus()
            .filter((bonus) => bonus.atributo === atributo)
            .reduce((soma, { valor }) => soma + valor, 0);

        return { ...teste, dados: teste.dados + perdidos };
    }

    /** Passa o golpe pelas proteções dela, tira a Vida e devolve quanto passou. */
    sofrer(golpe: GolpeContraCriatura): number {
        const { total } = new CalculadorDanoCriatura(golpe, this.protecao, this.criatura.nivel);

        this.vida = Math.max(0, this.vida - total);

        return total;
    }

    curar(cura: number): void {
        this.vida = Math.min(this.numeros.calcularVida(), this.vida + cura);
    }

    /** Põe a condição no lugar da igual que ela já tinha. */
    porCondicao(nova: CondicaoCombate): void {
        const outras = this.condicoes.filter(({ condicao }) => condicao !== nova.condicao);

        this.condicoes = [...outras, nova];
    }

    lerCondicao(procurada: CondicaoEnum): CondicaoCombate | undefined {
        return this.condicoes.find(({ condicao }) => condicao === procurada);
    }

    terminarTurno(): void {
        this.condicoes = contarTurnoCondicoes(this.condicoes).condicoes;
    }
}
