import {
    ATRIBUTOS, NIVEL_MAXIMO, type AtributosDto, type PontosHerdadosDto,
} from "../atributos";
import { INSTRUTOR_MAXIMO, TREINAMENTO_MAXIMO } from "../carreira";
import type { NumeroAlvoDto } from "../comum";
import {
    AlcanceEnum, AmplificadorEnum, ArquetipoEnum, AtributoEnum, CicatrizEnum, ClasseEnum,
    CondicaoEnum, DesvantagemProteseEnum, GrauLesaoEnum, HabilidadeEnum, ItemEnum, MaestriaEnum,
    ModificacaoEnum, ModuloFragmentoEnum, MoldeDomEnum, MomentoHabilidadeEnum, NumeroAgenteEnum,
    PatenteEnum, PenalidadeEnergiaEnum, PesoCenaEnum, ReacaoEnum, SubtipoDanoEnum, TipoDanoEnum,
    TipoProteseEnum, UsoFragmentoEnum,
} from "../enums";
import type { TipoDanoCompletoDto } from "../equipamento";
import type { ProteseDto } from "../estado";
import { NUMEROS_AJUSTAVEIS } from "../ficha";
import type { DomDto } from "../fragmentos";
import type {
    AutorHabilidadeDto, MutacaoDto, PotencialExtraidoDto, UsoHabilidadeDto,
} from "../habilidades";
import { CONDICOES_ORGANISMO_TEIMOSO } from "../maestrias";
import { montarIdAjuste, validarAlvo } from "./ajustes";
import {
    booleano, conforme, decimal, formato, inteiro, lista, objeto, opcional, ouNulo, registroParcial,
    texto, umDe, type Conferencia,
} from "./conferencia";
import type {
    AgenteAjusteDto, AgenteComboDto, AgenteCondicaoDto, AgenteEfeitoDto, AgenteEscolhasDto,
    AgenteEstadoDto, AgenteFichaDto, AgenteFormacaoDto, AgenteGolpeDto, AgenteHabilidadeDto,
    AgenteItemAtivoDto, AgenteItemDto, AgenteOrigemDto, AgentePersonalidadeDto, AgenteTextosDto,
    AgenteUsoDto, BonusPersonalizadoDto, FormaFragmentoDto, HabilidadePersonalizadaDto,
    ItemPersonalizadoDto,
} from "./gravacao.dtos";

/** Limites de tamanho, só para nenhuma ficha crescer sem fim. A regra do jogo não passa por aqui. */
const MAXIMO_LISTA = 300;
const MAXIMO_NOME = 120;
const MAXIMO_TEXTO = 4000;
const MAXIMO_TEXTO_LONGO = 40000;
const NUMERO = inteiro(-99999, 99999);
const DINHEIRO = inteiro(-99999999, 99999999);

/** Código de um elemento de lista. */
export const CODIGO = formato(/^[\w:.-]{1,64}$/, "um código de até 64 letras, números e -_:.");

const nome = texto(MAXIMO_NOME);
const paragrafo = texto(MAXIMO_TEXTO);
const atributo = umDe(Object.values(AtributoEnum));
const tipoDano = umDe(Object.values(TipoDanoEnum));
const reacao = umDe(Object.values(ReacaoEnum));
const item = umDe(Object.values(ItemEnum));

const atributos = objeto<AtributosDto>(Object.fromEntries(
    ATRIBUTOS.map((chave) => [chave, inteiro(-20, 99)]),
) as never);

const tipoCompleto = objeto<TipoDanoCompletoDto>({
    tipo: tipoDano, subtipo: opcional(umDe(Object.values(SubtipoDanoEnum))),
});

const camposAlvo = {
    numero: umDe(Object.values(NumeroAgenteEnum)),
    atributo: opcional(atributo),
    tipoDano: opcional(tipoDano),
};
const regraAlvo = (alvo: NumeroAlvoDto): string | null => validarAlvo(alvo);

const bonus = lista(objeto<BonusPersonalizadoDto>({
    ...camposAlvo, valor: inteiro(-999, 999),
}, regraAlvo), 40);

const habilidadePersonalizada = objeto<HabilidadePersonalizadaDto>({
    nome: texto(MAXIMO_NOME, 1),
    texto: paragrafo,
    custo: ouNulo(inteiro(0, 999)),
    momento: ouNulo(umDe(Object.values(MomentoHabilidadeEnum))),
    bonus,
    peculiaridade: opcional(booleano),
});

const itemPersonalizado = objeto<ItemPersonalizadoDto>({
    nome: texto(MAXIMO_NOME, 1),
    texto: paragrafo,
    peso: decimal(0, 999),
    custo: inteiro(0, 9999999),
    bonus,
    ataque: opcional(objeto<NonNullable<ItemPersonalizadoDto["ataque"]>>({
        atributo,
        dano: objeto<NonNullable<ItemPersonalizadoDto["ataque"]>["dano"]>({
            dados: lista(objeto<{ readonly quantidade: number; readonly faces: number }>({
                quantidade: inteiro(1, 99), faces: inteiro(2, 100),
            }), 10),
            fixo: NUMERO,
        }),
        tipo: ouNulo(tipoCompleto),
        alcance: umDe(Object.values(AlcanceEnum)),
    })),
});

/** Conteúdo do livro ou inventado: um dos dois, e só um. */
function regraOrigem(campo: "item" | "habilidade") {
    return (valor: object): string | null => {
        const doLivro = (valor as Readonly<Record<string, unknown>>)[campo] !== undefined;
        const inventado = (valor as { readonly personalizado?: unknown }).personalizado !== undefined;
        return doLivro !== inventado ? null : `use "${campo}" ou "personalizado", e só um deles`;
    };
}

const mutacao = conforme<MutacaoDto & { readonly id: string }>("tipo", {
    MENTE: objeto<{ id: string; tipo: "MENTE"; ganho: AtributoEnum; perda: AtributoEnum }>({
        id: CODIGO, tipo: umDe(["MENTE"]), ganho: atributo, perda: atributo,
    }),
    CORPO: objeto<{ id: string; tipo: "CORPO"; ganho: TipoDanoEnum; perda: TipoDanoEnum }>({
        id: CODIGO, tipo: umDe(["CORPO"]), ganho: tipoDano, perda: tipoDano,
    }),
});

const modificacao = umDe(Object.values(ModificacaoEnum));
const turnos = opcional(inteiro(1, 99));

const doItem = objeto<AgenteItemDto>({
    id: CODIGO,
    item: opcional(item),
    personalizado: opcional(itemPersonalizado),
    quantidade: inteiro(0, 99999),
    modificacoes: registroParcial(Object.values(ModificacaoEnum), inteiro(0, 20)),
    emUso: booleano,
    quebrado: opcional(booleano),
    armaId: opcional(CODIGO),
    alvos: opcional(lista(item, 20)),
    naPochete: opcional(inteiro(0, 99999)),
    duasMaos: opcional(booleano),
    subtipo: opcional(umDe(Object.values(SubtipoDanoEnum))),
    forjado: opcional(booleano),
    montado: opcional(booleano),
    heranca: opcional(booleano),
    apelido: opcional(nome),
    gastos: opcional(inteiro(0, 99)),
    inicial: opcional(booleano),
    irregular: opcional(booleano),
    sobrecarregada: opcional(modificacao),
    desativada: opcional(modificacao),
    reforcado: opcional(booleano),
    improvisada: opcional(objeto<NonNullable<AgenteItemDto["improvisada"]>>({
        modificacao, empilhamentos: inteiro(1, 20),
    })),
}, regraOrigem("item"));

const golpe = objeto<AgenteGolpeDto>({
    id: CODIGO,
    itemId: opcional(CODIGO),
    arremesso: opcional(booleano),
    habilidades: lista(objeto<UsoHabilidadeDto>({
        habilidade: umDe(Object.values(HabilidadeEnum)),
        escolha: opcional(umDe(["DADO", "VALOR"])),
        pontos: opcional(inteiro(0, 99)),
    }), 30),
});

const molde = <TMolde extends MoldeDomEnum>(valor: TMolde): Conferencia<TMolde> => umDe([valor]);
const domSemOpcao = (valor: MoldeDomEnum): Conferencia<never> =>
    objeto<{ readonly molde: MoldeDomEnum }>({ molde: molde(valor) });
type DomDe<TMolde> = Extract<DomDto, { readonly molde: TMolde }>;

const dom = conforme<DomDto>("molde", {
    [MoldeDomEnum.DANO]: objeto<DomDe<MoldeDomEnum.DANO>>({
        molde: molde(MoldeDomEnum.DANO), tipo: ouNulo(tipoCompleto),
    }),
    [MoldeDomEnum.TESTE]: objeto<DomDe<MoldeDomEnum.TESTE>>({
        molde: molde(MoldeDomEnum.TESTE), atributo,
    }),
    [MoldeDomEnum.PROTECAO]: objeto<DomDe<MoldeDomEnum.PROTECAO>>({
        molde: molde(MoldeDomEnum.PROTECAO), opcao: umDe(["RD", "DEFESA", "MENTAL"]),
        reacao: opcional(reacao),
    }),
    [MoldeDomEnum.SUSTENTO]: objeto<DomDe<MoldeDomEnum.SUSTENTO>>({
        molde: molde(MoldeDomEnum.SUSTENTO), opcao: umDe(["VIDA", "ENERGIA", "MENTAL"]),
    }),
    [MoldeDomEnum.DOMINIO]: objeto<DomDe<MoldeDomEnum.DOMINIO>>({
        molde: molde(MoldeDomEnum.DOMINIO), atributo: ouNulo(atributo),
    }),
    [MoldeDomEnum.CONTROLE]: domSemOpcao(MoldeDomEnum.CONTROLE),
    [MoldeDomEnum.PERCEPCAO]: domSemOpcao(MoldeDomEnum.PERCEPCAO),
    [MoldeDomEnum.MOVIMENTO]: domSemOpcao(MoldeDomEnum.MOVIMENTO),
    [MoldeDomEnum.VITALIDADE]: domSemOpcao(MoldeDomEnum.VITALIDADE),
    [MoldeDomEnum.FENOMENO]: domSemOpcao(MoldeDomEnum.FENOMENO),
});

const potencial = conforme<PotencialExtraidoDto>("tipo", {
    TESTE: objeto<Extract<PotencialExtraidoDto, { readonly tipo: "TESTE" }>>({
        tipo: umDe(["TESTE"]), atributo,
    }),
    ...Object.fromEntries(["DADO_DE_DANO", "DESLOCAMENTO", "RESISTENCIA", "DEFESA", "GASTO"].map(
        (tipo) => [tipo, objeto<{ readonly tipo: string }>({ tipo: umDe([tipo]) })],
    )),
});

const furia = objeto<{ readonly uso: "RESISTENCIA" | "DEFESA"; readonly pontos: number }>({
    uso: umDe(["RESISTENCIA", "DEFESA"]), pontos: inteiro(0, 99),
});

/** O uso escolhido na extração. Solto e no Estojo são onde ele está, e não a forma dele. */
const FORMAS_FRAGMENTO: readonly FormaFragmentoDto[] = [
    UsoFragmentoEnum.NA_CARNE, UsoFragmentoEnum.ACOPLADO, UsoFragmentoEnum.FORJADO,
];
const CONDICOES_SOFRIDAS = Object.values(CondicaoEnum)
    .filter((condicao): condicao is AgenteCondicaoDto["condicao"] =>
        condicao !== CondicaoEnum.MACHUCADO && condicao !== CondicaoEnum.SOBRECARREGADO);

/** As partes de cada grupo, com o que cada uma aceita. */
const ESCOLHAS: { readonly [T in keyof AgenteEscolhasDto]: Conferencia<AgenteEscolhasDto[T]> } = {
    formacao: objeto<AgenteFormacaoDto>({
        classe: umDe(Object.values(ClasseEnum)),
        arquetipo: ouNulo(umDe(Object.values(ArquetipoEnum))),
    }),
    nivel: inteiro(0, NIVEL_MAXIMO),
    atributos,
    pontosHerdados: objeto<PontosHerdadosDto>({
        treinamento: inteiro(0, TREINAMENTO_MAXIMO), instrutor: inteiro(0, INSTRUTOR_MAXIMO),
    }),
    maestria: ouNulo(umDe(Object.values(MaestriaEnum))),
    condicaoMaestria: ouNulo(umDe(CONDICOES_ORGANISMO_TEIMOSO)),
    personalidade: ouNulo(objeto<AgentePersonalidadeDto>({
        palavra: nome,
        significado: texto(400),
        estagios: lista(objeto<AgentePersonalidadeDto["estagios"][number]>({
            custo: inteiro(0, 99), texto: paragrafo,
        }), 5),
    })),
    origem: ouNulo(objeto<AgenteOrigemDto>({
        nome,
        area: lista(nome, 10),
        areaExtra: opcional(lista(nome, 10)),
        cicatriz: ouNulo(objeto<NonNullable<AgenteOrigemDto["cicatriz"]>>({
            tipo: umDe(Object.values(CicatrizEnum)), texto: paragrafo,
        })),
    })),
    habilidades: lista(objeto<AgenteHabilidadeDto>({
        id: CODIGO,
        habilidade: opcional(umDe(Object.values(HabilidadeEnum))),
        personalizado: opcional(habilidadePersonalizada),
        nivel: opcional(inteiro(0, NIVEL_MAXIMO)),
    }, regraOrigem("habilidade")), MAXIMO_LISTA),
    mutacoes: lista(mutacao, 20),
    itens: lista(doItem, MAXIMO_LISTA),
    fragmentos: lista(objeto<AgenteEscolhasDto["fragmentos"][number]>({
        id: CODIGO,
        modulo: umDe(Object.values(ModuloFragmentoEnum)),
        doms: lista(dom, 10),
        uso: umDe(Object.values(UsoFragmentoEnum)),
        formaNatural: opcional(booleano),
        desperto: opcional(booleano),
        itemId: opcional(CODIGO),
        nome: opcional(nome),
        forma: opcional(umDe(FORMAS_FRAGMENTO)),
        efeito: opcional(paragrafo),
        fome: opcional(paragrafo),
        exigencia: opcional(paragrafo),
        exigenciaQuebrada: opcional(booleano),
        usosCena: opcional(inteiro(0, 99)),
    }), 100),
    amplificadores: lista(objeto<AgenteEscolhasDto["amplificadores"][number]>({
        id: CODIGO,
        amplificador: umDe(Object.values(AmplificadorEnum)),
        desligado: opcional(booleano),
        usosCena: opcional(inteiro(0, 99)),
    }), 40),
    combos: lista(objeto<AgenteComboDto>({
        id: CODIGO, nome: texto(MAXIMO_NOME, 1), golpes: lista(golpe, 10, 1),
    }), 30),
};

const ESTADO: { readonly [T in keyof AgenteEstadoDto]: Conferencia<AgenteEstadoDto[T]> } = {
    vidaAtual: inteiro(0, 99999),
    energiaAtual: NUMERO,
    gastoTurno: inteiro(0, 9999),
    emTurno: booleano,
    acaoPadraoPerdida: ouNulo(umDe(["PROXIMO", "AGORA"])),
    furia: inteiro(0, 99),
    vidaExtra: inteiro(0, 9999),
    dadosGuardados: lista(objeto<AgenteEstadoDto["dadosGuardados"][number]>({
        id: CODIGO, valor: inteiro(1, 20),
    }), 20),
    usos: lista(objeto<AgenteUsoDto>({
        id: CODIGO, turno: inteiro(0, 99), cena: inteiro(0, 999),
    }), 200),
    energeticosDia: inteiro(0, 99),
    dinheiro: DINHEIRO,
    divida: inteiro(0, 99999999),
    prestigio: NUMERO,
    patente: umDe(Object.values(PatenteEnum)),
    segundaChanceUsada: booleano,
    condicoes: lista(objeto<AgenteCondicaoDto>({
        id: CODIGO,
        condicao: umDe(CONDICOES_SOFRIDAS),
        acumulos: opcional(inteiro(0, 99)),
        tipoDano: opcional(tipoDano),
        faces: opcional(inteiro(2, 20)),
        dt: opcional(inteiro(0, 999)),
        turnos,
        ateFimDaCena: opcional(booleano),
    }), 60),
    acordado: booleano,
    dtMorrendo: ouNulo(inteiro(0, 999)),
    lesoes: lista(objeto<AgenteEstadoDto["lesoes"][number]>({
        id: CODIGO,
        atributo,
        grau: umDe(Object.values(GrauLesaoEnum)),
        protese: opcional(objeto<ProteseDto>({
            tipo: umDe(Object.values(TipoProteseEnum)),
            desvantagem: opcional(umDe(Object.values(DesvantagemProteseEnum))),
            quebrada: opcional(booleano),
        })),
        suprimida: opcional(booleano),
    }), 60),
    marcasSanidade: lista(objeto<AgenteEstadoDto["marcasSanidade"][number]>({
        id: CODIGO,
        tipo: umDe(["MEDO", "TRAUMA"]),
        gatilho: texto(400),
        peso: umDe(Object.values(PesoCenaEnum)),
        presente: opcional(booleano),
        tratado: opcional(booleano),
        suprimido: opcional(umDe(["DADO", "TUDO"])),
    }), 60),
    fobiaPresente: booleano,
    habitoPendente: booleano,
    penalidadesEnergia: lista(objeto<AgenteEstadoDto["penalidadesEnergia"][number]>({
        id: CODIGO, penalidade: umDe(Object.values(PenalidadeEnergiaEnum)),
    }), 60),
    emAnomaliaBiologica: booleano,
    sustentoMentalAtivo: booleano,
    rejeicaoBiologica: booleano,
    machucadoRemovido: booleano,
    amaldicoado: booleano,
    posCargaVital: booleano,
    cargaVitalNestaCena: booleano,
    efeitos: lista(objeto<AgenteEfeitoDto>({
        id: CODIGO,
        efeito: umDe([...Object.values(HabilidadeEnum), ...Object.values(MaestriaEnum)]),
        autor: objeto<AutorHabilidadeDto>({ atributos, nivel: inteiro(0, NIVEL_MAXIMO) }),
        machucado: opcional(booleano),
        furia: opcional(furia),
        tiposDano: opcional(lista(tipoDano, 5)),
        reacao: opcional(reacao),
        rolado: opcional(NUMERO),
        potencial: opcional(potencial),
        turnos,
    }), 60),
    itensAtivos: lista(objeto<AgenteItemAtivoDto>({
        id: CODIGO, item, turnos, dano: opcional(inteiro(0, 99999)), lesaoId: opcional(CODIGO),
    }), 60),
    legados: lista(objeto<AgenteEstadoDto["legados"][number]>({
        id: CODIGO, resultado: inteiro(1, 12),
    }), 20),
};

const TEXTOS: { readonly [T in keyof AgenteTextosDto]: Conferencia<AgenteTextosDto[T]> } = {
    aparencia: texto(MAXIMO_TEXTO),
    historia: texto(MAXIMO_TEXTO_LONGO),
    anotacoes: texto(MAXIMO_TEXTO_LONGO),
};

const ajustes = lista(objeto<AgenteAjusteDto>({
    ...camposAlvo,
    numero: umDe(NUMEROS_AJUSTAVEIS),
    id: CODIGO,
    diferenca: inteiro(-9999, 9999),
    motivo: opcional(texto(200)),
    autorId: opcional(inteiro(1, Number.MAX_SAFE_INTEGER)),
    autorNome: opcional(texto(200)),
    data: opcional(texto(40)),
}, (ajuste) => regraAlvo(ajuste)
    ?? (ajuste.id === montarIdAjuste(ajuste) ? null : "o código não é o do número ajustado")), 80);

export const FICHA = objeto<AgenteFichaDto>({
    nome: texto(MAXIMO_NOME, 1),
    cor: ouNulo(formato(/^#[0-9a-fA-F]{6}$/, "uma cor como #aabbcc")),
    escolhas: objeto<AgenteEscolhasDto>(ESCOLHAS),
    estado: objeto<AgenteEstadoDto>(ESTADO),
    ajustes,
    textos: objeto<AgenteTextosDto>(TEXTOS),
});

/** Prefixo dos atributos, que têm um endereço cada: duas pessoas mexem em dois deles sem se cruzar. */
const PARTE_ATRIBUTOS = "escolhas.atributos";

/** O que cada parte da ficha aceita, pelo endereço dela. */
const PARTES: ReadonlyMap<string, Conferencia<never>> = new Map([
    ...Object.entries(FICHA.campos!).filter(([, { campos }]) => !campos),
    ...(["escolhas", "estado", "textos"] as const).flatMap((grupo) =>
        Object.entries(FICHA.campos![grupo].campos!)
            .map(([campo, conferencia]) => [`${grupo}.${campo}`, conferencia] as const)),
    ...Object.entries(atributos.campos!)
        .map(([campo, conferencia]) => [`${PARTE_ATRIBUTOS}.${campo}`, conferencia] as const),
].filter(([parte]) => parte !== PARTE_ATRIBUTOS));

/** Endereço de todas as partes, na ordem da ficha. */
export const ENDERECOS: readonly string[] = [...PARTES.keys()];

export function obterConferencia(parte: string): Conferencia<never> | undefined {
    return PARTES.get(parte);
}

/** O problema de uma ficha que chega inteira, ou `null`. */
export function conferirFicha(ficha: unknown): string | null {
    return FICHA.conferir(ficha, "ficha");
}
