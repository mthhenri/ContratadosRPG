import { ATRIBUTOS } from "../atributos";
import {
    calcularMedia, dividirParaBaixo, type BonusDto, type DadoDto, type NumeroAlvoDto,
} from "../comum";
import {
    AtributoEnum, ModuloFragmentoEnum, MoldeDomEnum, NumeroAgenteEnum, ReacaoEnum, TipoDanoEnum,
    UsoFragmentoEnum,
} from "../enums";
import {
    ALCANCE_DOM, CONTROLE_DOM, DANO_DOM, DEFESA_DOM, DEFESA_DOM_COM_REACAO, MODULOS,
    SUSTENTO_VIDA, VITALIDADE_DOM,
} from "./fragmentos.dados";
import type {
    BonusFragmentosListarDto, DanoFragmentoDto, DanoFragmentosListarDto, DomAtivoDto, DomDto,
    DomNumerosDto, FragmentoAgenteDto, FragmentosContextoDto, SituacaoDomDto,
} from "./fragmentos.dtos";
import { nomearModulo } from "./modulos";

const INDICE_I = MODULOS.indexOf(ModuloFragmentoEnum.I);
const { ACOPLADO, FORJADO, NA_CARNE, NO_ESTOJO } = UsoFragmentoEnum;
const NUMERO_DA_REACAO: Readonly<Record<ReacaoEnum, NumeroAgenteEnum>> = {
    [ReacaoEnum.ESQUIVAR]: NumeroAgenteEnum.ESQUIVAR,
    [ReacaoEnum.BLOQUEAR]: NumeroAgenteEnum.BLOQUEAR,
    [ReacaoEnum.RESISTIR]: NumeroAgenteEnum.RESISTIR,
};

/** Molde e opção: dois Doms com a mesma chave não se somam. */
function obterChaveDom({ dom }: DomAtivoDto): string {
    switch (dom.molde) {
        case MoldeDomEnum.DANO: return `${dom.molde}:${dom.tipo?.tipo}:${dom.tipo?.subtipo}`;
        case MoldeDomEnum.PROTECAO:
        case MoldeDomEnum.SUSTENTO:
            return `${dom.molde}:${dom.opcao}`;
        case MoldeDomEnum.TESTE:
        case MoldeDomEnum.DOMINIO:
            return `${dom.molde}:${dom.atributo}`;
        default: return dom.molde;
    }
}

/** O Dom com a linha da tabela que ele usa, esteja ou não valendo agora. */
export function ativarDom(
    fragmento: FragmentoAgenteDto, dom: DomDto,
    { anomalia, emAnomaliaBiologica }: Omit<FragmentosContextoDto, "fragmentos">,
): DomAtivoDto {
    const linha = MODULOS.indexOf(fragmento.modulo) + (anomalia ? 1 : 0);
    return {
        fragmento, dom, indice: Math.min(INDICE_I, linha),
        // Contido, não desperta nem na Anomalia Biológica.
        desperto: fragmento.uso !== NO_ESTOJO
            && Boolean(emAnomaliaBiologica || fragmento.desperto),
    };
}

/** Todos os Doms que valem agora, ainda com os repetidos. */
function listarDomsLigados(dto: FragmentosContextoDto): readonly DomAtivoDto[] {
    return dto.fragmentos.filter(({ uso, itemId }) => {
        if (uso === NA_CARNE) return true;
        if (uso !== ACOPLADO && uso !== FORJADO) return false;
        const item = dto.itens?.find(({ id }) => id === itemId);
        return Boolean(item?.emUso && !item.quebrado);
    }).flatMap((fragmento) => fragmento.doms.map((dom) => ativarDom(fragmento, dom, dto)));
}

/** Nestes, o dado a mais do Desperto vale mais que um Módulo acima (autor, 28/12/2026). */
const DESPERTO_VENCE_MODULO: readonly MoldeDomEnum[] = [
    MoldeDomEnum.TESTE, MoldeDomEnum.VITALIDADE,
];

/** O que decide entre dois Doms iguais: na cura, a média; nos outros, o Módulo e o Desperto. */
function medirDom(ativo: DomAtivoDto): number {
    const { dom, indice, desperto } = ativo;
    if (dom.molde === MoldeDomEnum.SUSTENTO && dom.opcao === "VIDA") {
        return calcularMedia({ dados: obterCuraSustento(ativo), fixo: 0 });
    }
    const pesoDesperto = DESPERTO_VENCE_MODULO.includes(dom.molde) ? 3 : 1;
    return indice * 2 + (desperto ? pesoDesperto : 0);
}

function obterCuraSustento({ indice, desperto }: DomAtivoDto): readonly DadoDto[] {
    return SUSTENTO_VIDA[indice][desperto ? "desperto" : "adormecido"];
}

/**
 * Doms ligados, sem os repetidos: com o mesmo molde e a mesma opção, vale só o maior. O dano fica
 * fora, em `listarDanoFragmentos`, porque depende do ataque.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Dom" e "Usos".
 */
export function listarDomsAtivos(dto: FragmentosContextoDto): readonly DomAtivoDto[] {
    const maiores = new Map<string, DomAtivoDto>();
    for (const ativo of listarDomsLigados(dto)) {
        if (ativo.dom.molde === MoldeDomEnum.DANO) continue;
        const chave = obterChaveDom(ativo);
        const atual = maiores.get(chave);
        if (!atual || medirDom(ativo) > medirDom(atual)) maiores.set(chave, ativo);
    }
    return [...maiores.values()];
}

type BonusSemOrigem = NumeroAlvoDto & { readonly valor: number };

function listarDoDom(
    { dom, indice, desperto }: DomAtivoDto, sustentoMentalAtivo: boolean,
): readonly BonusSemOrigem[] {
    const valor = indice + 1;
    const {
        DADOS_TESTE, DEFESA, DESLOCAMENTO, DT_ATRIBUTO, DT_PERSONAGEM, LIMITE_GASTO,
        RESISTENCIA_DANO, RESISTENCIA_TIPO, RESISTIR, UNIDADE_ENERGIA, VALOR_TESTE, VIDA_MAXIMA,
    } = NumeroAgenteEnum;
    const seDesperto = (bonus: BonusSemOrigem): readonly BonusSemOrigem[] =>
        (desperto ? [bonus] : []);
    switch (dom.molde) {
        case MoldeDomEnum.TESTE: {
            const { atributo } = dom;
            return [
                { numero: VALOR_TESTE, atributo, valor },
                ...seDesperto({ numero: DADOS_TESTE, atributo, valor: 1 }),
            ];
        }
        case MoldeDomEnum.PROTECAO:
            if (dom.opcao === "RD") {
                return [
                    { numero: RESISTENCIA_DANO, valor },
                    ...seDesperto({ numero: DEFESA, valor: 1 }),
                ];
            }
            if (dom.opcao === "MENTAL") {
                return [
                    { numero: RESISTENCIA_TIPO, tipoDano: TipoDanoEnum.MENTAL, valor },
                    ...seDesperto({ numero: RESISTIR, valor: 1 }),
                ];
            }
            return [
                { numero: DEFESA, valor: DEFESA_DOM[indice] },
                ...(dom.reacao && DEFESA_DOM_COM_REACAO.includes(indice)
                    ? [{ numero: NUMERO_DA_REACAO[dom.reacao], valor: 1 }] : []),
                ...seDesperto({ numero: RESISTENCIA_DANO, valor: 1 }),
            ];
        case MoldeDomEnum.MOVIMENTO: return [{ numero: DESLOCAMENTO, valor }];
        case MoldeDomEnum.SUSTENTO:
            if (dom.opcao === "ENERGIA") {
                return [
                    { numero: LIMITE_GASTO, valor },
                    ...seDesperto({ numero: UNIDADE_ENERGIA, valor }),
                ];
            }
            return dom.opcao === "MENTAL" && sustentoMentalAtivo
                ? [{ numero: RESISTIR, valor }] : [];
        case MoldeDomEnum.DOMINIO:
            return [dom.atributo
                ? { numero: DT_ATRIBUTO, atributo: dom.atributo, valor }
                : { numero: DT_PERSONAGEM, valor }];
        case MoldeDomEnum.VITALIDADE:
            return [
                { numero: VIDA_MAXIMA, valor: VITALIDADE_DOM[indice] },
                ...seDesperto({ numero: DADOS_TESTE, atributo: AtributoEnum.VIGOR, valor: 1 }),
            ];
        default: return [];
    }
}

function nomearOrigem({ fragmento }: DomAtivoDto): string {
    return `Fragmento, ${nomearModulo(fragmento.modulo)}`;
}

/** O que um Dom soma na ficha. Fonte: docs/core/sistema-v5.0.0.md — "Dom". */
export function listarBonusDom(
    ativo: DomAtivoDto, sustentoMentalAtivo: boolean,
): readonly BonusDto[] {
    return listarDoDom(ativo, sustentoMentalAtivo)
        .map((bonus) => ({ origem: nomearOrigem(ativo), ...bonus }));
}

/** Bônus que os fragmentos dão à ficha. Fonte: docs/core/sistema-v5.0.0.md — "Dom". */
export function listarBonusFragmentos(dto: BonusFragmentosListarDto): readonly BonusDto[] {
    return listarDomsAtivos(dto)
        .flatMap((ativo) => listarBonusDom(ativo, Boolean(dto.sustentoMentalAtivo)));
}

/**
 * Em Anomalia Biológica, −1 dado em todos os testes. A condição Exposto entra com as outras
 * condições, porque não acumula com outro Exposto.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Anomalia Biológica e Metamorfose".
 */
export function listarBonusAnomaliaBiologica(): readonly BonusDto[] {
    return ATRIBUTOS.map((atributo) => ({
        origem: "Anomalia Biológica", valor: -1, numero: NumeroAgenteEnum.DADOS_TESTE, atributo,
    }));
}

/**
 * O que o Dom faz fora dos números da ficha: alcance, duração, cura, DT de Controle e o modo de
 * mover da criatura, que usa um terço do deslocamento.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Dom".
 */
export function obterNumerosDom(ativo: DomAtivoDto, deslocamento = 0): DomNumerosDto {
    const { dom, indice, desperto } = ativo;
    const metros = ALCANCE_DOM[indice];
    switch (dom.molde) {
        case MoldeDomEnum.PERCEPCAO: return { metros, dadosSentidos: desperto ? 1 : 0 };
        case MoldeDomEnum.MOVIMENTO:
            return desperto ? { metrosNoModo: dividirParaBaixo(deslocamento, 3) } : {};
        case MoldeDomEnum.FENOMENO:
            return {
                metros,
                duracao: indice < 2 ? "1_TURNO" : indice < 5 ? "1_MINUTO" : "CENA",
                usosPorCena: desperto ? 2 : 1,
            };
        case MoldeDomEnum.SUSTENTO:
            if (dom.opcao !== "VIDA") return {};
            return { cura: obterCuraSustento(ativo) };
        case MoldeDomEnum.CONTROLE:
            return { bonusDt: CONTROLE_DOM[indice], dadosAlvo: desperto ? -1 : 0 };
        case MoldeDomEnum.DOMINIO: return { dadosAlvo: desperto ? -1 : 0 };
        default: return {};
    }
}

/** Dados do Dom de Dano pela linha da tabela. */
export function obterDadosDano({ indice, desperto }: DomAtivoDto): readonly DadoDto[] {
    return DANO_DOM[indice][desperto ? "desperto" : "adormecido"];
}

/** Os Doms de Dano que entram num ataque: do mesmo tipo, só o maior; os dois de um par somam. */
function escolherDomsDano(dto: DanoFragmentosListarDto): readonly DomAtivoDto[] {
    const maiores = new Map<string, readonly DomAtivoDto[]>();
    const doItem = new Map<string, readonly DomAtivoDto[]>();
    const media = (doms: readonly DomAtivoDto[]): number =>
        calcularMedia({ dados: doms.flatMap(obterDadosDano), fixo: 0 });
    const disputar = (chave: string, doms: readonly DomAtivoDto[]): void => {
        if (media(doms) > media(maiores.get(chave) ?? [])) maiores.set(chave, doms);
    };
    for (const ativo of listarDomsLigados(dto)) {
        if (ativo.dom.molde !== MoldeDomEnum.DANO) continue;
        const chave = obterChaveDom(ativo);
        if (ativo.fragmento.uso === NA_CARNE) {
            if (!dto.semNaCarne) disputar(chave, [ativo]);
        } else if (dto.itemId !== undefined && ativo.fragmento.itemId === dto.itemId) {
            doItem.set(chave, [...(doItem.get(chave) ?? []), ativo]);
        }
    }
    for (const [chave, doms] of doItem) disputar(chave, doms);
    return [...maiores.values()].flat();
}

/** O dano de um Dom num ataque. */
export function montarDanoDom(ativo: DomAtivoDto): DanoFragmentoDto {
    return {
        origem: nomearOrigem(ativo),
        dados: obterDadosDano(ativo),
        tipo: ativo.dom.molde === MoldeDomEnum.DANO ? ativo.dom.tipo : null,
    };
}

/**
 * Dano que os fragmentos somam num ataque. O da carne vale em todo ataque; o de um item, só no
 * ataque com ele. Do mesmo tipo, vale só o maior; os dois de um par Akimbo se somam.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Usos" e "Dom".
 */
export function listarDanoFragmentos(
    dto: DanoFragmentosListarDto,
): readonly DanoFragmentoDto[] {
    return escolherDomsDano(dto).map(montarDanoDom);
}

/**
 * Se um Dom vale agora. O de Dano é medido no ataque dele: com o item em que está ou, na carne, com
 * qualquer um.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Usos" e "Dom" ("Dons iguais não se somam").
 */
export function avaliarDom(
    dto: FragmentosContextoDto, fragmento: FragmentoAgenteDto, dom: DomDto,
): SituacaoDomDto {
    const ehEste = (ativo: DomAtivoDto): boolean =>
        ativo.fragmento.id === fragmento.id && ativo.dom === dom;
    if (!listarDomsLigados(dto).some(ehEste)) return "DESLIGADO";
    const valem = dom.molde === MoldeDomEnum.DANO
        ? escolherDomsDano({
            ...dto, itemId: fragmento.uso === NA_CARNE ? undefined : fragmento.itemId,
        })
        : listarDomsAtivos(dto);
    return valem.some(ehEste) ? "VALE" : "REPETIDO";
}
