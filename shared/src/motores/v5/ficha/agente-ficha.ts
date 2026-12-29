import type { Atributos } from "../atributos";
import type { Formacao } from "../classes";
import type {
    AjusteDto as Ajuste, BonusDto as Bonus, ContaDto as Conta,
} from "../comum";
import type { Resistencias } from "../defesa";
import type {
    AtributoEnum, CondicaoEnum, HabilidadeEnum, ItemEnum, MaestriaEnum, PenalidadeEnergiaEnum,
    ReacaoEnum, TipoDanoEnum,
} from "../enums";
import type { ItemAgente } from "../equipamento";
import type { CondicaoVigente, Lesao, MarcaSanidade, Restricoes } from "../estado";
import type { CustoFragmentos, DomAtivo, FragmentoAgente } from "../fragmentos";
import type { EfeitoAtivo, Fraquezas, Mutacao } from "../habilidades";
import type { UnidadesDescansoDto as UnidadesDescanso } from "../recuperacao";
import type { Percepcao } from "../testes";

// Tudo o que muda um número da ficha. Só escolhas e estado: nenhum número pronto entra aqui, e é
// por isso que a ordem em que as coisas aconteceram não muda o resultado.
export interface Agente extends Formacao {
    readonly nivel: number;

    // Os pontos do agente, sem as lesões.
    readonly atributos: Atributos;

    readonly maestria?: MaestriaEnum;

    // As escolhidas. A inicial do arquétipo ou do Experimento entra sozinha.
    readonly habilidades: readonly HabilidadeEnum[];

    readonly mutacoes?: readonly Mutacao[];
    readonly vidaAtual: number;
    readonly energiaAtual: number;
    readonly itens?: readonly ItemAgente[];
    readonly fragmentos?: readonly FragmentoAgente[];
    readonly emAnomaliaBiologica?: boolean;

    // O gatilho do Sustento Mental já aconteceu nesta cena.
    readonly sustentoMentalAtivo?: boolean;

    // As sofridas. Machucado e Sobrecarregado são contas da ficha: marcados aqui, não valem.
    readonly condicoes?: readonly CondicaoEnum[];

    // Em Morrendo, depois de um crítico no teste.
    readonly acordado?: boolean;

    readonly lesoes?: readonly Lesao[];
    readonly marcasSanidade?: readonly MarcaSanidade[];

    // Diante do gatilho da Fobia da Cicatriz.
    readonly fobiaPresente?: boolean;

    // O Hábito da Cicatriz não foi atendido.
    readonly habitoPendente?: boolean;

    // Uma por faixa completa de Energia negativa. As condições que elas trazem entram sozinhas,
    // menos a da Pressão Baixa, que dura um turno e vai em `condicoes`.
    readonly penalidadesEnergia?: readonly PenalidadeEnergiaEnum[];

    // Acúmulos de Corroído, pelo tipo do golpe que os aplicou.
    readonly corroido?: Readonly<Partial<Record<TipoDanoEnum, number>>>;

    // O Técnico de Emergência tirou o Machucado, e a Vida ainda não passou da metade.
    readonly machucadoRemovido?: boolean;

    // Amaldiçoado pelo Passado: sucessor de um Experimento contido ou exterminado.
    readonly amaldicoado?: boolean;

    // Resultados do D12 de O que Sobrou da Vontade em vigor.
    readonly legados?: readonly number[];

    // Efeitos de habilidade em vigor, do próprio agente ou de um aliado.
    readonly efeitos?: readonly EfeitoAtivo[];

    // Itens tomados com o efeito em vigor.
    readonly itensAtivos?: readonly ItemEnum[];

    // A Carga Vital acabou, e o fim da cena seguinte ainda não chegou.
    readonly posCargaVital?: boolean;

    // Peso do que não está em `itens`, como um item inventado na mesa.
    readonly pesoAvulso?: number;

    // Bônus do que a mesa inventou, já com a origem.
    readonly bonusAvulsos?: readonly Bonus[];

    readonly ajustes?: readonly Ajuste[];
}

// Os dados e o valor fixo do teste de um atributo.
export interface TesteAgente {
    readonly dados: Conta;
    readonly valor: Conta;
}

// Os números da ficha, cada um com a conta aberta.
export interface AgenteCalculado {
    // Já com as lesões Mortais e o ajuste na mão.
    readonly atributos: Atributos;
    readonly contasAtributos: Readonly<Record<AtributoEnum, Conta>>;

    // Todas, com a inicial.
    readonly habilidades: readonly HabilidadeEnum[];

    // Todos os que estão em vigor, com a origem.
    readonly bonus: readonly Bonus[];

    // A atual nunca passa da máxima.
    readonly vidaMaxima: Conta;
    readonly vidaAtual: number;
    readonly machucado: boolean;

    // A atual nunca passa da máxima.
    readonly energiaMaxima: Conta;
    readonly energiaAtual: number;
    readonly energiaSemFragmentos: number;
    readonly pisoEnergia: number;
    readonly limiteGasto: Conta;
    readonly faixaEnergiaNegativa: number;

    readonly testes: Readonly<Record<AtributoEnum, TesteAgente>>;
    readonly dts: Readonly<Record<AtributoEnum, Conta>>;
    readonly dtPersonagem: Conta;

    readonly defesa: Conta;
    readonly reacoes: Readonly<Record<ReacaoEnum, Conta>>;

    // Contra corpo a corpo. `null` sem a Maestria Aparar.
    readonly aparar: Conta | null;
    readonly resistencias: Resistencias;
    readonly fraquezas: Fraquezas;

    // Vontade contra a DT da cena, com o que só vale no Teste de Medo.
    readonly testeMedo: TesteAgente;

    readonly dadosIniciativa: Conta;

    // Quantos desses dados o agente pode rerolar, uma vez cada, se quiser.
    readonly rerolagensIniciativa: number;

    // Soma no resultado, depois dos dados.
    readonly valorIniciativa: Conta;

    // Destreza 0 ou negativa: fim da rodada, com qualquer resultado.
    readonly agePorUltimo: boolean;

    readonly deslocamento: Conta;
    readonly percepcao: Percepcao;

    readonly pesoCarregado: number;
    readonly inventarioMaximo: Conta;
    readonly sobrecarregado: boolean;

    readonly condicoes: readonly CondicaoVigente[];
    readonly restricoes: Restricoes;
    readonly custoFragmentos: CustoFragmentos;
    readonly doms: readonly DomAtivo[];
    readonly limiteAmplificadores: Conta;
    readonly limiteTraumas: Conta;
    readonly unidadesDescanso: UnidadesDescanso;
}
