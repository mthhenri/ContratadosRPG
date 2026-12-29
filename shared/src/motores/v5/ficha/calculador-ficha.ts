import { calcularLimiteInstalados } from "../amplificadores";
import { ATRIBUTOS, CalculadorAtributos, type Atributos } from "../atributos";
import { DADOS_MEDO_AMALDICOADO } from "../carreira";
import { LeitorClasse } from "../classes";
import {
    BaseAgente, montarContaLivre, montarRegistro, normalizarPeso, type BonusDto as Bonus,
    type ContaDto as Conta,
} from "../comum";
import { CalculadorDefesa, listarParcelasDefesa } from "../defesa";
import { CalculadorDeslocamento } from "../deslocamento";
import {
    CondicaoEnum, HabilidadeEnum, ItemEnum, MaestriaEnum, PenalidadeEnergiaEnum, ReacaoEnum,
    UsoFragmentoEnum, type AtributoEnum,
} from "../enums";
import { CalculadorInventario, estaFuncionando, estaSobrecarregado } from "../equipamento";
import { CalculadorCondicoes, CalculadorLesoes, CalculadorSanidade } from "../estado";
import {
    CalculadorDoms, CalculadorFragmentos, listarFragmentosVigentes, type FragmentosAgente,
} from "../fragmentos";
import { calcularFraquezas, LeitorHabilidades } from "../habilidades";
import { calcularUnidadesDescanso } from "../recuperacao";
import {
    CalculadorEnergia, CalculadorVida, contarPenalidade, estaMachucado, listarCondicoesPenalidades,
} from "../saude";
import {
    CalculadorTestes, calcularDadosIniciativa, calcularRerolagensIniciativa,
    calcularValorIniciativa, type Percepcao,
} from "../testes";
import type { Agente, AgenteCalculado, TesteAgente } from "./agente-ficha";
import { LeitorBonus } from "./leitor-bonus";

// Uma parte dos números da ficha.
type Parte<TCampo extends keyof AgenteCalculado> = Pick<AgenteCalculado, TCampo>;

// As condições que são conta da ficha. Marcadas à mão, elas não valem.
const CONDICOES_CALCULADAS: readonly CondicaoEnum[] = [
    CondicaoEnum.MACHUCADO, CondicaoEnum.SOBRECARREGADO,
];

// Calcula a ficha inteira de um agente, sempre a conta toda, a partir das escolhas e do estado.
// Aqui só está a ordem: cada número é conta do motor dele. O ajuste na mão entra por cima de cada um
// e não se perde quando o resto muda.
//
// Livro: "Atributos", "Vida", "Energia e Limites de Energia", "Defesa", "Resistências",
// "Inventário" e o que cada motor cita.
export class CalculadorFicha {
    private readonly contasAtributos: AgenteCalculado["contasAtributos"];

    // Já com as lesões Mortais. Todas as contas usam estes.
    private readonly atributos: Atributos;

    // Todas, com a inicial.
    private readonly habilidades: readonly HabilidadeEnum[];

    private readonly fragmentos: FragmentosAgente;
    private readonly sanidade: CalculadorSanidade;

    constructor(private readonly agente: Agente) {
        const { itens = [], marcasSanidade = [] } = agente;

        this.contasAtributos = this.calcularAtributos();
        this.atributos = montarRegistro(
            ATRIBUTOS, (atributo) => this.contasAtributos[atributo].total,
        );

        this.habilidades = [new LeitorHabilidades(agente).obterInicial(), ...agente.habilidades];

        this.fragmentos = {
            fragmentos: listarFragmentosVigentes(agente.fragmentos ?? [], itens),
            itens,
            anomalia: this.temHabilidade(HabilidadeEnum.ANOMALIA),
            emAnomaliaBiologica: agente.emAnomaliaBiologica,
        };

        this.sanidade = new CalculadorSanidade({
            marcas: marcasSanidade,
            fobiaPresente: agente.fobiaPresente,
            ehExperimento: new LeitorClasse(agente).ehExperimento(),
        });
    }

    /** Calcula todos os números, na ordem em que um depende do outro. */
    calcular(): AgenteCalculado {
        const leitor = new LeitorBonus({
            agente: this.agente,
            atributos: this.atributos,
            habilidades: this.habilidades,
            fragmentos: this.fragmentos,
            sanidade: this.sanidade,
        });

        const fixos = leitor.listarFixos();

        // A Vida diz se ele está Machucado. Nenhum bônus de quem está Machucado mexe na Vida, e por
        // isso a conta dela não precisa voltar.
        const vida = this.calcularVida([...fixos, ...leitor.listarPassivas(false)]);

        // O inventário diz se ele está Sobrecarregado.
        const inventario = this.calcularInventario(fixos);

        const condicoes = this.reunirCondicoes(vida.machucado, inventario.sobrecarregado);

        // Daqui em diante, todos os bônus já são conhecidos.
        const bonus = [
            ...fixos,
            ...leitor.listarPassivas(vida.machucado),
            ...leitor.listarEfeitos(vida.machucado),
            ...condicoes.listarBonus(),
        ];

        const base = this.criarBase(bonus);

        return {
            atributos: this.atributos,
            contasAtributos: this.contasAtributos,
            habilidades: this.habilidades,
            bonus,
            condicoes: condicoes.vigentes,
            restricoes: condicoes.obterRestricoes(),
            doms: new CalculadorDoms(this.fragmentos).listarAtivos(),
            ...vida,
            ...inventario,
            ...this.calcularEnergia(base),
            ...this.calcularTestes(base),
            ...this.calcularDefesas(base),
            ...this.calcularIniciativa(base),
            deslocamento: this.calcularDeslocamento(base, condicoes),
            percepcao: this.calcularPercepcao(base, condicoes),
            limiteAmplificadores: calcularLimiteInstalados(base),
            limiteTraumas: this.sanidade.calcularLimiteTraumas(base),
            unidadesDescanso: calcularUnidadesDescanso({
                nivel: base.nivel, vigor: this.atributos.VIGOR, ...base.modificadores,
            }),
        };
    }

    /** Os atributos só recebem as lesões, o que a mesa inventou e o ajuste na mão. */
    private calcularAtributos(): AgenteCalculado["contasAtributos"] {
        const { ajustes, atributos, bonusAvulsos, lesoes = [] } = this.agente;

        const calculador = new CalculadorAtributos({
            pontos: atributos, lesoes, modificadores: { bonus: bonusAvulsos, ajustes },
        });

        return montarRegistro(ATRIBUTOS, (atributo) => calculador.calcularValor(atributo));
    }

    private calcularVida(
        bonus: readonly Bonus[],
    ): Parte<"vidaMaxima" | "vidaAtual" | "machucado"> {
        const { classe, machucadoRemovido, vidaAtual: guardada } = this.agente;

        const vidaMaxima = new CalculadorVida(this.criarBase(bonus), classe).calcularMaxima();
        const vidaAtual = Math.min(guardada, vidaMaxima.total);

        const machucado = !machucadoRemovido
            && estaMachucado({ vidaAtual, vidaMaxima: vidaMaxima.total });

        return { vidaMaxima, vidaAtual, machucado };
    }

    /** Peso carregado = itens + Fragmentos soltos + próteses Pesadas + o que a mesa inventou. */
    private calcularInventario(
        bonus: readonly Bonus[],
    ): Parte<"inventarioMaximo" | "pesoCarregado" | "sobrecarregado"> {
        const { itens = [], lesoes = [], pesoAvulso = 0 } = this.agente;

        const soltos = this.fragmentos.fragmentos
            .filter(({ uso }) => uso === UsoFragmentoEnum.SOLTO);

        const calculador = new CalculadorInventario({
            itens,
            paiol: this.temHabilidade(HabilidadeEnum.PAIOL),
            fragmentosSoltos: soltos.length,
        });

        const pesoProteses = new CalculadorLesoes(lesoes).calcularPesoProteses();
        const pesoCarregado = normalizarPeso(
            calculador.calcularPesoCarregado() + pesoProteses + pesoAvulso,
        );

        const inventarioMaximo = calculador.calcularMaximo(this.criarBase(bonus));

        return {
            inventarioMaximo,
            pesoCarregado,
            sobrecarregado: estaSobrecarregado(pesoCarregado, inventarioMaximo.total),
        };
    }

    /** Junta as condições sofridas e as que a própria ficha causa. */
    private reunirCondicoes(machucado: boolean, sobrecarregado: boolean): CalculadorCondicoes {
        const {
            acordado, condicoes = [], emAnomaliaBiologica, itens = [], maestria,
            penalidadesEnergia = [],
        } = this.agente;

        const reunidas = condicoes.filter((sofrida) => !CONDICOES_CALCULADAS.includes(sofrida));

        if (sobrecarregado) reunidas.push(CondicaoEnum.SOBRECARREGADO);
        if (machucado) reunidas.push(CondicaoEnum.MACHUCADO);
        if (emAnomaliaBiologica) reunidas.push(CondicaoEnum.EXPOSTO);

        // Os Fones de Ruído Branco também tiram a audição.
        const comFones = itens.some((item) =>
            item.item === ItemEnum.FONES_DE_RUIDO_BRANCO && estaFuncionando(item));

        if (comFones) reunidas.push(CondicaoEnum.SURDO);

        return new CalculadorCondicoes({
            condicoes: [...reunidas, ...listarCondicoesPenalidades(penalidadesEnergia)],
            acordado,
            dePe: maestria === MaestriaEnum.DE_PE,
        });
    }

    private calcularEnergia(base: BaseAgente): Parte<
        "energiaMaxima" | "energiaAtual" | "energiaSemFragmentos" | "pisoEnergia" | "limiteGasto"
        | "faixaEnergiaNegativa" | "custoFragmentos"
    > {
        const { classe, energiaAtual, penalidadesEnergia = [] } = this.agente;

        const energia = new CalculadorEnergia(base, classe);
        const energiaSemFragmentos = energia.calcularSemFragmentos();

        const fragmentos = new CalculadorFragmentos(this.fragmentos);
        const custo = fragmentos.calcularTotal();

        const energiaMaxima = energia.calcularMaxima(custo.total);

        return {
            energiaMaxima,
            energiaAtual: Math.min(energiaAtual, energiaMaxima.total),
            energiaSemFragmentos,
            pisoEnergia: energia.calcularPiso(),
            limiteGasto: energia.calcularLimiteGasto({
                corteSanidade: this.sanidade.calcularEfeito().corte,
                ofegantes: contarPenalidade(penalidadesEnergia, PenalidadeEnergiaEnum.OFEGANTE),
            }),
            faixaEnergiaNegativa: energia.calcularFaixaNegativa(),
            custoFragmentos: {
                conta: custo,
                permiteAnomaliaBiologica: fragmentos.permiteAnomalia(energiaSemFragmentos),
            },
        };
    }

    private calcularTestes(
        base: BaseAgente,
    ): Parte<"testes" | "testeMedo" | "dts" | "dtPersonagem"> {
        const calculador = new CalculadorTestes(base);

        const testes = montarRegistro(ATRIBUTOS, (atributo): TesteAgente => ({
            dados: calculador.calcularDados(atributo),
            valor: calculador.calcularValorFixo(atributo),
        }));

        return {
            testes,
            testeMedo: this.montarTesteMedo(testes),
            dts: montarRegistro(ATRIBUTOS, (atributo) => calculador.calcularDt(atributo)),
            dtPersonagem: calculador.calcularDtPersonagem(),
        };
    }

    /** O Teste de Medo é o de Vontade. O Amaldiçoado pelo Passado muda os dados só dele. */
    private montarTesteMedo(testes: Readonly<Record<AtributoEnum, TesteAgente>>): TesteAgente {
        const { VONTADE: teste } = testes;

        if (!this.agente.amaldicoado) return teste;

        const maldicao = { origem: "Amaldiçoado pelo Passado", valor: DADOS_MEDO_AMALDICOADO };

        return { ...teste, dados: montarContaLivre([...teste.dados.parcelas, maldicao]) };
    }

    private calcularDefesas(
        base: BaseAgente,
    ): Parte<"defesa" | "reacoes" | "aparar" | "resistencias" | "fraquezas"> {
        const { maestria, mutacoes = [] } = this.agente;

        const calculador = new CalculadorDefesa(base);
        const defesa = calculador.calcularDefesa();

        const temMutacoes = this.temHabilidade(HabilidadeEnum.MUTAVEL);

        return {
            defesa,
            reacoes: {
                [ReacaoEnum.ESQUIVAR]: calculador.calcularEsquivar(),
                [ReacaoEnum.BLOQUEAR]: calculador.calcularBloquear(),
                [ReacaoEnum.RESISTIR]: calculador.calcularResistir(),
            },
            aparar: maestria === MaestriaEnum.APARAR ? this.calcularAparar(defesa) : null,
            resistencias: calculador.calcularResistencias(),
            fraquezas: temMutacoes ? calcularFraquezas(mutacoes, this.atributos.VIGOR) : {},
        };
    }

    /** Aparar = Defesa + Luta. */
    private calcularAparar(defesa: Conta): Conta {
        const luta = { origem: "Luta", valor: this.atributos.LUTA };

        return montarContaLivre([...listarParcelasDefesa(defesa), luta]);
    }

    private calcularIniciativa(base: BaseAgente): Parte<
        "dadosIniciativa" | "rerolagensIniciativa" | "valorIniciativa" | "agePorUltimo"
    > {
        const { DESTREZA: destreza, SENTIDOS: sentidos } = this.atributos;
        const dados = calcularDadosIniciativa({ destreza, ...base.modificadores });

        return {
            dadosIniciativa: dados,
            rerolagensIniciativa: calcularRerolagensIniciativa(dados.total, sentidos),
            valorIniciativa: calcularValorIniciativa(base.modificadores),
            agePorUltimo: destreza <= 0,
        };
    }

    private calcularDeslocamento(base: BaseAgente, condicoes: CalculadorCondicoes): Conta {
        // Quem tem Passos Furtivos não anda menos por estar Furtivo.
        const furtivo = condicoes.temCondicao(CondicaoEnum.FURTIVO)
            && !this.temHabilidade(HabilidadeEnum.PASSOS_FURTIVOS);

        return new CalculadorDeslocamento(base).calcularMetros({
            lento: condicoes.temCondicao(CondicaoEnum.LENTO), furtivo,
        });
    }

    private calcularPercepcao(base: BaseAgente, condicoes: CalculadorCondicoes): Percepcao {
        const { BREU, CEGO, ESCURIDAO, SURDO } = CondicaoEnum;

        return new CalculadorTestes(base).calcularPercepcao({
            breu: condicoes.temCondicao(BREU),
            semVisao: condicoes.temCondicao(CEGO, ESCURIDAO),
            semAudicao: condicoes.temCondicao(SURDO),
            verSemOlhos: this.agente.maestria === MaestriaEnum.VER_SEM_OLHOS,
        });
    }

    /** O agente com os bônus conhecidos até aqui, para entregar aos outros motores. */
    private criarBase(bonus: readonly Bonus[]): BaseAgente {
        const { ajustes, nivel } = this.agente;

        return new BaseAgente(nivel, this.atributos, { bonus, ajustes });
    }

    private temHabilidade(habilidade: HabilidadeEnum): boolean {
        return this.habilidades.includes(habilidade);
    }
}
