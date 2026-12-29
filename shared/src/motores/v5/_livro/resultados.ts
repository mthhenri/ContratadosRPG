import { ATRIBUTOS, NOME_ATRIBUTO } from "../atributos";
import {
    calcularBonusMonetario, calcularDinheiroInicial, obterPatentePorPrestigio,
} from "../carreira";
import {
    calcularMaximo, calcularMedia, calcularMinimo, escreverFormula, normalizarPeso,
    somarFormulas, type ContaDto, type ContaFormulaDto, type DadoDto,
} from "../comum";
import {
    calcularDanoCorpo, calcularEspinhos, calcularPontuacaoCorporal, ehArma, type DanoTipadoDto,
} from "../dano";
import { calcularDanoRecebido } from "../defesa";
import {
    AlcanceEnum, AmplificadorEnum, AtributoEnum, CategoriaItemEnum, CriterioRolagemEnum,
    DescansoEnum, GrauLesaoEnum, HabilidadeEnum, LimiteCreditoEnum, MaestriaEnum, ModificacaoEnum,
    MoldeDomEnum, NumeroAgenteEnum, ReacaoEnum, TipoDanoEnum, UsoFragmentoEnum,
} from "../enums";
import {
    calcularPrecoItem, EXPLOSIVOS, ITENS, NOME_MODIFICACAO, type ItemAgenteDto,
} from "../equipamento";
import { calcularLesaoGolpe, CONDICOES } from "../estado";
import {
    calcularAgente, calcularAtaqueAgente, calcularExplosivoAgente, type AgenteCalculadoDto,
    type AtaqueAgenteCalculadoDto, type CondicaoAtaqueAgenteDto, type TesteAtaqueAgenteDto,
} from "../ficha";
import {
    CalculadorDoms, CalculadorFragmentos, DEFESA_DOM_COM_REACAO, LeitorDom, podeCarregarFragmento,
    type DanoFragmento, type DomDto,
} from "../fragmentos";
import {
    CalculadorEfeito, CalculadorEfeitosAtaque, calcularCustoHabilidade, calcularNumerosHabilidade,
    HABILIDADES,
} from "../habilidades";
import {
    calcularCura, calcularMultiplicadores, calcularRecuperacao, ITENS_CURA,
} from "../recuperacao";
import { estaMachucado } from "../saude";
import { montarRolagemTeste } from "../testes";
import {
    escreverTipo, MODULO_POR_NOME, NOME_TIPO, type FichaDeProva,
} from "./fichas-de-prova";

/** `grupo | número` e o resultado, como as fichas de prova escrevem. */
export type Resultados = Map<string, string>;

const NOME_ALCANCE: Readonly<Record<AlcanceEnum, string>> = {
    [AlcanceEnum.CORPO_A_CORPO]: "corpo a corpo", [AlcanceEnum.CURTO]: "curto",
    [AlcanceEnum.MEDIO]: "médio", [AlcanceEnum.LONGO]: "longo",
    [AlcanceEnum.LONGINQUO]: "longínquo",
};
const NOME_CREDITO: Readonly<Record<LimiteCreditoEnum, string>> = {
    [LimiteCreditoEnum.BAIXO]: "Baixo", [LimiteCreditoEnum.MEDIO]: "Médio",
    [LimiteCreditoEnum.CONFORTAVEL]: "Confortável", [LimiteCreditoEnum.ALTO]: "Alto",
    [LimiteCreditoEnum.ELEVADO]: "Elevado", [LimiteCreditoEnum.PRESTIGIADO]: "Prestigiado",
    [LimiteCreditoEnum.EXCLUSIVO]: "Exclusivo", [LimiteCreditoEnum.IRRESTRITO]: "Irrestrito",
};

/** Número no jeito do livro: vírgula e sinal de menos. */
function escrever(valor: number): string {
    return String(normalizarPeso(valor)).replace(".", ",").replace("-", "−");
}

function escreverDados(dados: readonly DadoDto[]): string {
    return dados.map(({ quantidade, faces }) => `${quantidade}D${faces}`).join(" + ");
}

function escreverRolagem(dados: number): string {
    const { quantidade, criterio } = montarRolagemTeste(dados);
    if (dados === 1) return "1D20";
    return `${quantidade}D20, ${criterio === CriterioRolagemEnum.MAIOR ? "maior" : "pior"}`;
}

function escreverTeste({ dados, valor }: Pick<TesteAtaqueAgenteDto, "dados" | "valor">): string {
    const fixo = valor.total;
    const texto = fixo === 0 ? "" : `, ${fixo > 0 ? "+" : ""}${escrever(fixo)}`;
    return escreverRolagem(dados.total) + texto;
}

const somarOrigem = ({ parcelas }: ContaDto, inicio: string): number => parcelas
    .filter(({ origem }) => origem.startsWith(inicio))
    .reduce((total, { valor }) => total + valor, 0);

/** Monta, só com funções do motor, os mesmos resultados que a ficha de prova lista. */
export function montarResultados(ficha: FichaDeProva): Resultados {
    const { agente: entrada } = ficha;
    const agente = calcularAgente(entrada);
    const { nivel } = entrada;
    const itens = entrada.itens ?? [];
    const fragmentos = entrada.fragmentos ?? [];
    const resultados: Resultados = new Map();
    const anotar = (grupo: string, numero: string, valor: number | string): void => {
        const chave = `${grupo} | ${numero}`;
        if (resultados.has(chave)) throw new Error(`${ficha.id}: "${chave}" saiu duas vezes.`);
        resultados.set(chave, typeof valor === "number" ? escrever(valor) : valor);
    };

    anotarVidaEnergia(ficha, agente, anotar);
    for (const atributo of ATRIBUTOS) {
        const teste = agente.testes[atributo];
        const doFragmento = somarOrigem(teste.valor, "Fragmento");
        anotar("Testes", NOME_ATRIBUTO[atributo], escreverTeste(teste)
            + (somarOrigem(teste.valor, "Lesão Grave") ? " (lesão Grave −3)" : "")
            + (doFragmento ? ` (+${doFragmento} do fragmento)` : ""));
    }
    anotarDefesa(ficha, agente, anotar);
    anotarDtsECorpo(ficha, agente, anotar);

    const grupoInventario = "Inventário e carreira";
    anotar(grupoInventario, "Inventário máximo", agente.inventarioMaximo.total);
    anotar(grupoInventario, "Peso usado", escrever(agente.pesoCarregado)
        + (agente.sobrecarregado ? ", Sobrecarregado" : ""));
    anotar(grupoInventario, "Custo dos itens", `D$ ${escrever(itens.reduce((total, item) =>
        total + item.quantidade * calcularPrecoItem(item).total, 0))}`);
    const patente = obterPatentePorPrestigio(ficha.prestigio);
    anotar(grupoInventario, "Patente", `${patente.nome}: ${patente.empilhamentos} empilhamento`
        + `${patente.empilhamentos > 1 ? "s" : ""}, ${patente.vagas} vagas, salário `
        + `D$ ${patente.salario}, crédito ${NOME_CREDITO[patente.limiteCredito]}`);
    if (nivel > 0) {
        anotar(grupoInventario, "Bônus monetário se entrasse agora",
            `D$ ${calcularBonusMonetario({ nivel, prestigio: ficha.prestigio })}`);
    }
    for (const { numero } of ficha.esperado) {
        const rolado = /^Dinheiro inicial, com 4D4 = (\d+)$/.exec(numero);
        if (rolado) {
            anotar(grupoInventario, numero, `D$ ${calcularDinheiroInicial([Number(rolado[1])])}`);
        }
    }
    const principal = anotarAtaques(ficha, agente, anotar);
    anotarCura(ficha, agente, anotar);
    anotarHabilidades(ficha, agente, principal, anotar);
    anotarFragmentos(ficha, agente, anotar);
    if (agente.custoFragmentos.permiteAnomaliaBiologica && fragmentos.length > 0) {
        anotarAnomalia(ficha, agente, anotar);
    }
    return resultados;
}

type Anotar = (grupo: string, numero: string, valor: number | string) => void;

function anotarVidaEnergia(
    ficha: FichaDeProva, agente: AgenteCalculadoDto, anotar: Anotar,
): void {
    const grupo = "Vida e Energia";
    const vidaMaxima = agente.vidaMaxima.total;
    anotar(grupo, "Vida máxima", vidaMaxima);
    let machucado = vidaMaxima;
    while (!estaMachucado({ vidaAtual: machucado, vidaMaxima })) machucado--;
    anotar(grupo, "Machucado", `com ${machucado} ou menos`);
    const menorGolpe = (grau: GrauLesaoEnum): number => {
        let dano = 1;
        while (calcularLesaoGolpe({ dano, vidaMaxima }) !== grau) dano++;
        return dano;
    };
    anotar(grupo, "Lesão Leve, Grave e Mortal", `${menorGolpe(GrauLesaoEnum.LEVE)}, `
        + `${menorGolpe(GrauLesaoEnum.GRAVE)} e ${menorGolpe(GrauLesaoEnum.MORTAL)}`);

    const { energiaSemFragmentos, custoFragmentos } = agente;
    const temFragmento = custoFragmentos.conta.total > 0;
    anotar(grupo, "Energia máxima", agente.energiaMaxima.total);
    if (temFragmento) {
        anotar(grupo, "Energia máxima sem fragmentos", energiaSemFragmentos);
        anotar(grupo, "Anomalia Biológica",
            custoFragmentos.permiteAnomaliaBiologica ? "pode ativar" : "não pode ativar");
    }
    anotar(grupo, "Piso da Energia máxima", agente.pisoEnergia);
    for (const { numero } of ficha.esperado) {
        const imposto = /^Impor mais um fragmento, Módulo (.+)$/.exec(numero);
        if (!imposto) continue;
        const cabe = podeCarregarFragmento({
            fragmentos: ficha.agente.fragmentos ?? [],
            anomalia: agente.habilidades.includes(HabilidadeEnum.ANOMALIA),
            nivel: ficha.agente.nivel,
            energiaSemFragmentos,
            novo: {
                id: "novo", modulo: MODULO_POR_NOME(imposto[1]), doms: [],
                uso: UsoFragmentoEnum.NA_CARNE,
            },
        });
        anotar(grupo, numero, cabe ? "aceito" : "recusado");
    }
    anotar(grupo, "Limite de gasto", agente.limiteGasto.total);
    if (ficha.pesoTrauma) {
        const diante = calcularAgente({
            ...ficha.agente,
            marcasSanidade: [{
                id: "trauma", tipo: "TRAUMA", gatilho: "teste", peso: ficha.pesoTrauma,
                presente: true,
            }],
        });
        anotar(grupo, "Limite com o gatilho do Trauma", diante.limiteGasto.total);
    }
    anotar(grupo, "Faixa de Energia negativa", agente.faixaEnergiaNegativa);
}

function anotarDefesa(ficha: FichaDeProva, agente: AgenteCalculadoDto, anotar: Anotar): void {
    const grupo = "Defesa e reações";
    const { habilidades, atributos, resistencias } = agente;
    anotar(grupo, "Defesa", agente.defesa.total);
    anotar(grupo, "Esquivar", agente.reacoes[ReacaoEnum.ESQUIVAR].total);
    anotar(grupo, "Bloquear", agente.reacoes[ReacaoEnum.BLOQUEAR].total);
    anotar(grupo, "Resistir", agente.reacoes[ReacaoEnum.RESISTIR].total);
    if (agente.aparar) anotar(grupo, "Aparar (contra corpo a corpo)", agente.aparar.total);
    if (habilidades.includes(HabilidadeEnum.AUTOPRESERVACAO)) {
        const ferido = calcularAgente({ ...ficha.agente, vidaAtual: 1 });
        anotar(grupo, "Defesa enquanto Machucado", ferido.defesa.total);
    }
    if (resistencias.dano.parcelas.length > 0) {
        anotar(grupo, "Resistência a dano", resistencias.dano.total);
    }
    for (const tipo of Object.values(TipoDanoEnum)) {
        if (resistencias.tipos[tipo].parcelas.length === 0) continue;
        anotar(grupo, tipo === TipoDanoEnum.MENTAL
            ? "Resistência Mental" : `Resistência a ${NOME_TIPO[tipo]}`,
        resistencias.tipos[tipo].total);
    }

    const golpe = {
        partes: [ficha.golpe],
        resistenciaDano: resistencias.dano.total,
        resistencias: { [ficha.golpe.tipo]: resistencias.tipos[ficha.golpe.tipo].total },
    };
    anotar(grupo, `Golpe de ${ficha.golpe.dano} ${NOME_TIPO[ficha.golpe.tipo]}`,
        calcularDanoRecebido(golpe).total);
    const corte = ficha.agente.maestria === MaestriaEnum.REFLEXO ? "Reflexo"
        : ficha.amplificadores.includes(AmplificadorEnum.RESISTENTE) ? "Resistente" : null;
    if (!corte) return;
    const fixas = [HabilidadeEnum.COURO_GROSSO, HabilidadeEnum.EVASAO]
        .filter((habilidade) => habilidades.includes(habilidade));
    const reducoes = fixas.reduce((total, habilidade) => {
        const [{ valor }] = calcularNumerosHabilidade({
            habilidade, atributos, nivel: ficha.agente.nivel,
        });
        return total + (valor as ContaDto).total;
    }, 0);
    const nomes = [corte, ...fixas.map((habilidade) => HABILIDADES[habilidade].nome)];
    anotar(grupo, `O mesmo golpe com ${nomes.join(" e ")}`,
        calcularDanoRecebido({ ...golpe, metades: 1, reducoes }).total);
}

function anotarDtsECorpo(ficha: FichaDeProva, agente: AgenteCalculadoDto, anotar: Anotar): void {
    const grupo = "DTs e corpo";
    const { atributos, doms, unidadesDescanso } = agente;
    anotar(grupo, "DT de personagem", agente.dtPersonagem.total);
    for (const atributo of [
        AtributoEnum.INTELECTO, AtributoEnum.FORCA, AtributoEnum.DESTREZA, AtributoEnum.SOCIAL,
    ]) anotar(grupo, `DT de ${NOME_ATRIBUTO[atributo]}`, agente.dts[atributo].total);
    const controle = doms.find(({ dom }) => dom.molde === MoldeDomEnum.CONTROLE);
    if (controle) {
        anotar(grupo, "DT do Dom de Controle",
            agente.dtPersonagem.total + new LeitorDom(controle).obterNumeros().bonusDt!);
    }
    const pontuacao = calcularPontuacaoCorporal(atributos);
    anotar(grupo, "Pontuação Corporal e soco", escreverFormula(calcularDanoCorpo(pontuacao))
        + (pontuacao >= 0 ? " Físico[Impacto]" : ""));
    anotar(grupo, "Iniciativa", agente.agePorUltimo
        ? "sempre por último" : `${agente.dadosIniciativa.total}D6`);
    anotar(grupo, "Iniciativa, dados que pode rerolar", agente.rerolagensIniciativa);
    anotar(grupo, "Deslocamento", `${agente.deslocamento.total} m`);
    anotar(grupo, "Área de Percepção", `alcance ${NOME_ALCANCE[agente.percepcao.area]}`);
    const descansar = (barra: "energia" | "vida", tipo: DescansoEnum): number =>
        calcularRecuperacao({
            atual: 0,
            maxima: barra === "vida" ? agente.vidaMaxima.total : agente.energiaMaxima.total,
            unidade: unidadesDescanso[barra].total,
            multiplicador: calcularMultiplicadores({ tipo })[barra],
        });
    const { CURTO, MEDIO, LONGO } = DescansoEnum;
    anotar(grupo, "Descanso: Energia curto, médio, longo", [CURTO, MEDIO, LONGO]
        .map((tipo) => descansar("energia", tipo)).join(", "));
    anotar(grupo, "Descanso: Vida médio, longo", [MEDIO, LONGO]
        .map((tipo) => descansar("vida", tipo)).join(", "));
    anotar(grupo, "Limite de amplificadores", agente.limiteAmplificadores.total);
    anotar(grupo, "Limite de Traumas", agente.limiteTraumas.total);
}

/** Linhas de dano de um ataque, com o fragmento no fim, no tipo dele. */
function anotarDano(
    rotulo: string, formula: ContaFormulaDto, critico: readonly DanoTipadoDto[],
    { tipo, troca }: Pick<AtaqueAgenteCalculadoDto["dano"], "tipo" | "troca">,
    item: ItemAgenteDto | null, dosFragmentos: readonly DanoFragmento[], anotar: Anotar,
): void {
    const grupo = "Ataques";
    anotar(grupo, `${rotulo}: dano`, [
        `${escreverFormula(formula)} ${escreverTipo(tipo)}`,
        ...dosFragmentos.map((parte) => `${escreverDados(parte.dados)} ${escreverTipo(parte.tipo)}`),
    ].join(" + "));
    const inteiro = somarFormulas([
        { origem: "Item", ...formula },
        ...dosFragmentos.map(({ origem, dados }) => ({ origem, dados, fixo: 0 })),
    ]);
    const total = critico.reduce((soma, { dano }) => soma + dano, 0);
    if (total !== calcularMaximo(inteiro)) throw new Error(`${rotulo}: crítico não fecha.`);
    anotar(grupo, `${rotulo}: mínimo, média e crítico`, `${calcularMinimo(inteiro)}, `
        + `${escrever(calcularMedia(inteiro))} e ${total}`);
    if (!troca || troca.inteira) return;
    const modificacao = Object.keys(item?.modificacoes ?? {}).find((nome) => [
        "PLASMA", "EXPLOSIVA", "ACIDA", "CRIOGENICA", "GALVANICA", "ESTILHACOS",
    ].includes(nome)) as ModificacaoEnum;
    anotar(grupo, `${rotulo}: crítico dividido pela ${NOME_MODIFICACAO[modificacao]}`,
        critico.slice(0, 2).map((parte) => `${parte.dano} ${escreverTipo(parte.tipo)}`).join(" e "));
}

function anotarCondicoes(
    rotulo: string, condicoes: readonly CondicaoAtaqueAgenteDto[], anotar: Anotar,
): void {
    for (const { condicao, dt, dadoPorAcumulo, turnos } of condicoes) {
        anotar("Ataques", `${rotulo}: ${CONDICOES[condicao].nome}`, `DT ${dt}, `
            + (dadoPorAcumulo ? `${escreverDados([dadoPorAcumulo])} por acúmulo`
                : `${turnos} turno`));
    }
}

/** Devolve o primeiro ataque com arma: é com ele que a ficha mede as habilidades de ataque. */
function anotarAtaques(
    ficha: FichaDeProva, calculado: AgenteCalculadoDto, anotar: Anotar,
): { readonly rotulo: string; readonly atributo: AtributoEnum } | null {
    const grupo = "Ataques";
    const { agente } = ficha;
    const itens = agente.itens ?? [];
    let principal: { readonly rotulo: string; readonly atributo: AtributoEnum } | null = null;
    for (const item of itens) {
        const { nome, categoria } = ITENS[item.item];
        if (EXPLOSIVOS[item.item]) {
            const { explosivo, teste, danoCritico, condicoes } = calcularExplosivoAgente({
                agente, calculado, explosivoId: item.id,
                lancadorId: itens.find(({ id }) => item.armaId === id)?.id,
            });
            const dano = explosivo.dano!;
            anotar(grupo, `${nome}: teste`, escreverTeste(teste));
            anotarDano(nome, dano.formula, danoCritico, dano, item, [], anotar);
            anotarCondicoes(nome, condicoes, anotar);
            continue;
        }
        if (!ehArma(item.item)) continue;
        const ataque = calcularAtaqueAgente({ agente, calculado, armaId: item.id });
        const { dano } = ataque;
        if (categoria === CategoriaItemEnum.ESCUDO && !item.modificacoes.COMBATIVO) {
            anotar(grupo, `${nome}: golpe sem Combativo`,
                `${escreverFormula(dano.formula)} ${escreverTipo(dano.tipo)}`);
            continue;
        }
        const rotulo = nome + (item.modificacoes.AKIMBO ? " (par)" : "");
        anotar(grupo, `${rotulo}: teste`, escreverTeste(ataque.teste));
        anotarDano(
            rotulo, dano.formula, ataque.danoCritico, dano, item, ataque.danoFragmentos, anotar,
        );
        if (!principal) {
            principal = { rotulo, atributo: ataque.teste.atributo };
            const { dado, tipo } = ataque.danoFurtivo;
            anotar(grupo, `${rotulo}: dano furtivo a mais`,
                `${escreverDados([dado])} ${escreverTipo(tipo)}`);
        }
        if (ataque.resistenciaIgnorada.total > 0) {
            anotar(grupo, `${rotulo}: resistência ignorada`, ataque.resistenciaIgnorada.total);
        }
        anotarCondicoes(rotulo, ataque.condicoes, anotar);
    }
    const espinhos = calcularEspinhos(itens);
    if (espinhos) anotar(grupo, "Espinhos", `${escreverDados([espinhos])} Físico[Perfuração]`);
    if (agente.maestria === MaestriaEnum.PESO_DO_CORPO) {
        const soco = calcularAtaqueAgente({ agente, calculado });
        const { dano, danoCritico, danoFragmentos } = soco;
        anotarDano("Soco", dano.formula, danoCritico, dano, null, danoFragmentos, anotar);
    }
    return principal;
}

function anotarCura(ficha: FichaDeProva, agente: AgenteCalculadoDto, anotar: Anotar): void {
    const escreverCura = (formula: ContaFormulaDto): string =>
        `${escreverFormula(formula)}; crítico ${calcularMaximo(formula)}`;
    const { atributos } = agente;
    const { CURANDEIRO, FLUIDO_MEDICINAL, COMPETENTE, PRIMEIROS_SOCORROS } = HabilidadeEnum;
    const habilidades = [CURANDEIRO, FLUIDO_MEDICINAL, COMPETENTE, PRIMEIROS_SOCORROS]
        .filter((habilidade) => agente.habilidades.includes(habilidade));
    for (const { item } of ficha.agente.itens ?? []) {
        if (!ITENS_CURA[item]) continue;
        const { nome } = ITENS[item];
        anotar("Cura", nome, escreverCura(calcularCura({ item, atributos })));
        if (habilidades.length === 0) continue;
        const nomes = habilidades.map((habilidade) => HABILIDADES[habilidade].nome);
        anotar("Cura", `${nome} com ${nomes.join(" e ")}`,
            escreverCura(calcularCura({ item, atributos, habilidades })));
    }
}

/** Como a ficha de prova chama os números de cada habilidade e como ela os escreve. */
const ESCRITA_HABILIDADE: Readonly<Partial<Record<
    HabilidadeEnum, readonly [rotulo: string, escrever: (...numeros: readonly string[]) => string]
>>> = {
    [HabilidadeEnum.COURO_GROSSO]: ["reduz", (valor) => valor],
    [HabilidadeEnum.EVASAO]: ["reduz", (valor) => valor],
    [HabilidadeEnum.GOLPE_ESMAGADOR]: ["ignora de resistência, com ", (valor) => valor],
    [HabilidadeEnum.RUPTURA]: [
        "derruba a resistência em, e no crítico", (normal, critico) => `${normal} e ${critico}`,
    ],
    [HabilidadeEnum.GOLPE_CERTEIRO]: ["rerola dados com resultado até", (valor) => valor],
    [HabilidadeEnum.FORCA_BRUTA]: ["soma ao dano corpo a corpo", (valor) => valor],
    [HabilidadeEnum.PISTOLEIRO]: ["soma ao dano à distância", (valor) => valor],
    [HabilidadeEnum.INTERFERENCIA_CALCULADA]: ["soma à Defesa do aliado", (valor) => valor],
    [HabilidadeEnum.REFORCO]: ["resistência a mais numa proteção", (valor) => valor],
    [HabilidadeEnum.ESFORCO_EXTRA]: [
        "bônus máximo e Vida gasta", (bonus, vida) => `+${bonus}, ${vida} de Vida`,
    ],
    [HabilidadeEnum.REPOSICIONAR]: ["move até", (metros) => `${metros} m`],
    [HabilidadeEnum.RESISTIR_A_DOR]: [
        "resistência a dano; Machucado", (normal, machucado) => `${normal}; ${machucado}`,
    ],
    [HabilidadeEnum.SANGUE_FRIO]: ["perde de Vida", (valor) => valor],
    [HabilidadeEnum.INCENTIVO]: ["repassa até", (valor) => `${valor} E`],
    [HabilidadeEnum.ANALISE_TATICA]: ["duração", (valor) => `${valor} turnos`],
    [HabilidadeEnum.EXTRAIR_POTENCIAL]: ["duração", (valor) => `${valor} turnos`],
    [HabilidadeEnum.REGENERACAO]: ["recupera", (valor) => valor],
    [HabilidadeEnum.MUSCULATURA_DE_IMPACTO]: ["Fúria máxima", (valor) => valor],
    [HabilidadeEnum.CARAPACA_EXCESSIVA]: ["Vida extra máxima", (valor) => valor],
    [HabilidadeEnum.ARREMESSO_BRUTAL]: [
        "distância e DT", (metros, dt) => `${metros} m, DT ${dt}`,
    ],
    [HabilidadeEnum.SALTO_BESTIAL]: ["altura e dano", (metros, dano) => `${metros} m, ${dano}`],
    [HabilidadeEnum.COLAPSO]: ["Fraqueza e DT", (fraqueza, dt) => `${fraqueza}, DT ${dt}`],
    [HabilidadeEnum.DESCARGA_ELETRICA]: [
        "dano e DT", (dano, dt) => `${dano} Químico[Elétrico], DT ${dt}`,
    ],
    [HabilidadeEnum.PANE]: ["DT", (dt) => dt],
    [HabilidadeEnum.ESTATICA]: ["DT", (dt) => dt],
    [HabilidadeEnum.TRANSFUSAO]: [
        "perde até, e o aliado recupera", (perde, recupera) => `${perde} e ${recupera}`,
    ],
    [HabilidadeEnum.EXOESQUELETO]: ["resistência a Físico e Balístico", (valor) => valor],
    [HabilidadeEnum.MUTAVEL]: ["resistência e Fraqueza da mutação de Corpo", (valor) => valor],
    [HabilidadeEnum.VEM_PRA_CIMA]: ["DT de Vontade", (dt) => dt],
    [HabilidadeEnum.VIGILIA]: ["raio", (metros) => `${metros} m`],
};

function anotarHabilidades(
    ficha: FichaDeProva, agente: AgenteCalculadoDto,
    principal: { readonly rotulo: string; readonly atributo: AtributoEnum } | null, anotar: Anotar,
): void {
    const grupo = "Habilidades";
    const { atributos, bonus } = agente;
    for (const habilidade of agente.habilidades) {
        const { nome } = HABILIDADES[habilidade];
        const numeros = calcularNumerosHabilidade({
            habilidade, atributos, nivel: ficha.agente.nivel, bonus,
            atributoAtaque: principal?.atributo,
        }).map(({ valor }) => ("dados" in valor ? escreverFormula(valor) : escrever(valor.total)));
        if (habilidade === HabilidadeEnum.MEMORIA_PERFEITA) {
            const custo = calcularCustoHabilidade({ habilidade, atributos });
            anotar(grupo, `${nome}: custo e dados guardados`, `${custo} E, ${numeros[0]}D20`);
            continue;
        }
        const escrita = ESCRITA_HABILIDADE[habilidade];
        if (!escrita) {
            /**
             * A Autopreservação já é conferida na Defesa de quem está Machucado, e as fichas não
             * trazem a DT da Carta na Mesa.
             */
            const { AUTOPRESERVACAO, CARTA_NA_MESA } = HabilidadeEnum;
            const conferida = habilidade === AUTOPRESERVACAO || habilidade === CARTA_NA_MESA;
            if (numeros.length > 0 && !conferida) throw new Error(`${nome} tem número, e a ficha não o confere.`);
            continue;
        }
        const [rotulo, escreverNumeros] = escrita;
        const doAtaque = habilidade === HabilidadeEnum.GOLPE_ESMAGADOR ? principal?.rotulo : "";
        const semNivel = habilidade === HabilidadeEnum.REGENERACAO && ficha.agente.nivel === 0;
        anotar(grupo, `${nome}: ${rotulo}${doAtaque}`,
            escreverNumeros(...numeros) + (semNivel ? " + 0" : ""));
    }
    if (ficha.agente.maestria === MaestriaEnum.PONTO_FRACO) {
        const [parcela] = new CalculadorEfeitosAtaque({
            atributos, conhecidas: [], usadas: [], intelectoPontoFraco: atributos.INTELECTO,
        }).calcular().parcelasDano;
        anotar(grupo, "Ponto Fraco: dano a mais no alvo", parcela.fixo);
    }
    if (ficha.agente.maestria === MaestriaEnum.CURATIVO_REFORCADO) {
        const [{ valor }] = new CalculadorEfeito({
            efeito: MaestriaEnum.CURATIVO_REFORCADO,
            autor: { atributos, nivel: ficha.agente.nivel },
        }).listarBonus();
        anotar(grupo, "Curativo Reforçado: resistência a dano do aliado", valor);
    }
}

const DURACAO_FENOMENO = {
    "1_TURNO": "1 turno", "1_MINUTO": "1 minuto", CENA: "até o fim da cena",
} as const;

function anotarFragmentos(
    ficha: FichaDeProva, agente: AgenteCalculadoDto, anotar: Anotar,
): void {
    const grupo = "Fragmentos";
    const { fragmentos = [], itens } = ficha.agente;
    const anomalia = agente.habilidades.includes(HabilidadeEnum.ANOMALIA);
    const nomear = (dom: DomDto, modulo: string): string => {
        const [molde, opcao] = ficha.rotulos.get(dom)!;
        const nome = modulo === "ZERO" ? "Zero" : modulo;
        return `${molde}${opcao ? ` (${opcao})` : ""}, Módulo ${nome}`;
    };
    for (const ativo of agente.doms) {
        const { fragmento, dom, indice } = ativo;
        const somar = (numero: NumeroAgenteEnum): number => new CalculadorDoms({
            fragmentos: [{ ...fragmento, doms: [dom] }], itens, anomalia,
        }).listarBonus(true).find((bonus) => bonus.numero === numero)!.valor;
        const { metros, duracao, cura } = new LeitorDom(ativo).obterNumeros();
        const escreverDom = (): string | null => {
            switch (dom.molde) {
                case MoldeDomEnum.PERCEPCAO: return `${metros} m`;
                case MoldeDomEnum.FENOMENO: return `${metros} m, ${DURACAO_FENOMENO[duracao!]}`;
                case MoldeDomEnum.TESTE:
                    return `+${somar(NumeroAgenteEnum.VALOR_TESTE)} nos testes`;
                case MoldeDomEnum.MOVIMENTO: return `+${somar(NumeroAgenteEnum.DESLOCAMENTO)} m`;
                case MoldeDomEnum.VITALIDADE:
                    return `+${somar(NumeroAgenteEnum.VIDA_MAXIMA)} de Vida`;
                case MoldeDomEnum.DOMINIO:
                    return `+${somar(NumeroAgenteEnum.DT_ATRIBUTO)} na DT`;
                case MoldeDomEnum.PROTECAO:
                    return dom.opcao === "RD"
                        ? `resistência a dano ${somar(NumeroAgenteEnum.RESISTENCIA_DANO)}`
                        : `+${somar(NumeroAgenteEnum.DEFESA)} de Defesa`
                            + (DEFESA_DOM_COM_REACAO.includes(indice) ? " e +1 em uma reação" : "");
                case MoldeDomEnum.SUSTENTO:
                    if (cura) return escreverDados(cura);
                    return dom.opcao === "MENTAL"
                        ? `+${somar(NumeroAgenteEnum.RESISTIR)} em Resistir`
                        : `+${somar(NumeroAgenteEnum.LIMITE_GASTO)} no limite de gasto`;
                default: return null;
            }
        };
        const texto = escreverDom();
        if (texto) anotar(grupo, nomear(dom, fragmento.modulo), texto);
    }
    for (const fragmento of fragmentos) {
        if (fragmento.uso === UsoFragmentoEnum.NO_ESTOJO) {
            const guardado = new CalculadorFragmentos({ fragmentos: [fragmento], itens, anomalia });
            if (guardado.calcularCusto(fragmento) !== 0) throw new Error("O Estojo não custa.");
            anotar(grupo, `Módulo ${fragmento.modulo} no Estojo de Contenção`,
                "custo 0, sem Dom; o conjunto pesa 1");
            continue;
        }
        const dano = fragmento.doms.find(({ molde }) => molde === MoldeDomEnum.DANO);
        if (!dano) continue;
        const [{ dados }] = new CalculadorDoms({
            fragmentos: [fragmento], itens, anomalia,
        }).listarDano({ itemId: fragmento.itemId });
        anotar(grupo, nomear(dano, fragmento.modulo), escreverDados(dados));
    }
}

function anotarAnomalia(ficha: FichaDeProva, normal: AgenteCalculadoDto, anotar: Anotar): void {
    const grupo = "Em Anomalia Biológica";
    const entrada = { ...ficha.agente, emAnomaliaBiologica: true };
    const agente = calcularAgente(entrada);
    anotar(grupo, "Defesa", agente.defesa.total);
    if (agente.resistencias.dano.parcelas.length > 0) {
        anotar(grupo, "Resistência a dano", agente.resistencias.dano.total);
    }
    const { danoFragmentos } = calcularAtaqueAgente({
        agente: entrada, calculado: agente,
        armaId: entrada.itens?.find(({ item }) => ehArma(item))?.id,
    });
    if (danoFragmentos.length > 0) {
        anotar(grupo, "Dano do fragmento", escreverDados(danoFragmentos[0].dados));
    }
    if (normal.doms.some(({ dom }) => dom.molde === MoldeDomEnum.VITALIDADE)) {
        anotar(grupo, "Teste de Vigor", escreverTeste(agente.testes.VIGOR));
    }
    anotar(grupo, "Teste de Vontade", escreverTeste(agente.testes.VONTADE));
    anotar(grupo, "Energia máxima", agente.energiaMaxima.total);
}
