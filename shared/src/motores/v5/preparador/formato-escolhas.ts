import { NIVEL_MAXIMO, type PontosHerdadosDto as PontosHerdados } from "../atributos";
import { INSTRUTOR_MAXIMO, TREINAMENTO_MAXIMO } from "../carreira";
import { LeitorClasse, NOME_CLASSE } from "../classes";
import type { FormulaDto as Formula } from "../comum";
import {
    AlcanceEnum, AmplificadorEnum, ArquetipoEnum, CicatrizEnum, ClasseEnum, HabilidadeEnum,
    MaestriaEnum, ModificacaoEnum, ModuloFragmentoEnum, MoldeDomEnum, MomentoHabilidadeEnum,
    SubtipoDanoEnum, UsoFragmentoEnum,
} from "../enums";
import type { Dom } from "../fragmentos";
import type {
    AgenteAmplificadorDto as Amplificador, AgenteCombinacaoDto as Combinacao,
    AgenteComboDto as Combo, AgenteEscolhasDto as Escolhas, AgentePassoDto as Passo,
    AgentePassoAtaqueDto as PassoAtaque, AgentePassoHabilidadeDto as PassoHabilidade,
    AgentePassoRolagemDto as PassoRolagem, AgentePassoTesteDto as PassoTeste,
    AgenteRolagemSalvaDto as RolagemSalva,
    AgenteFormacaoDto as FormacaoGuardada, AgenteFragmentoDto as Fragmento,
    AgenteGolpeDto as Golpe, AgenteHabilidadeDto as Habilidade, AgenteItemDto as Item,
    AgenteOrigemDto as Origem, AgentePersonalidadeDto as Personalidade,
    BonusPersonalizadoDto as BonusPersonalizado, FormaFragmentoDto as FormaFragmento,
    HabilidadePersonalizadaDto as HabilidadePersonalizada,
    ItemPersonalizadoDto as ItemPersonalizado,
} from "../gravacao/gravacao.dtos";
import type { Mutacao, UsoHabilidade } from "../habilidades";
import { CONDICOES_ORGANISMO_TEIMOSO } from "../maestrias";
import { TAMANHO_MAXIMO_EXPRESSAO } from "../rolagem";
import { conferirAlvo } from "./ajustes";
import {
    booleano, conforme, decimal, inteiro, lista, objeto, opcional, ouNulo, registroParcial, texto,
    umDe, type Conferencia,
} from "./conferencia";
import {
    ATRIBUTO, CAMPOS_ALVO, CODIGO, DADO, ITEM, MAXIMO_LISTA, NOME, NOME_OBRIGATORIO, NUMERO,
    PARAGRAFO, PONTOS_ATRIBUTOS, REACAO, TIPO_COMPLETO, TIPO_DANO,
} from "./formato-comum";

// O que cada campo das escolhas do jogador aceita.

const FORMACAO = objeto<FormacaoGuardada>({
    classe: umDe(Object.values(ClasseEnum)),
    arquetipo: ouNulo(umDe(Object.values(ArquetipoEnum))),
}, ({ classe, arquetipo }) => {
    // Sem o arquétipo a ficha não tem conta. Só o Experimento fica sem.
    if (arquetipo || new LeitorClasse({ classe }).ehExperimento()) return null;

    return `a classe ${NOME_CLASSE[classe]} precisa de um arquétipo`;
});

const PONTOS_HERDADOS = objeto<PontosHerdados>({
    treinamento: inteiro(0, TREINAMENTO_MAXIMO),
    instrutor: inteiro(0, INSTRUTOR_MAXIMO),
});

const PERSONALIDADE = objeto<Personalidade>({
    palavra: NOME,
    significado: texto(400),
    estagios: lista(objeto<Personalidade["estagios"][number]>({
        custo: inteiro(0, 99),
        texto: PARAGRAFO,
    }), 5),
});

const CICATRIZ = objeto<NonNullable<Origem["cicatriz"]>>({
    tipo: umDe(Object.values(CicatrizEnum)),
    texto: PARAGRAFO,
});

const ORIGEM = objeto<Origem>({
    nome: NOME,
    area: lista(NOME, 10),
    areaExtra: opcional(lista(NOME, 10)),
    cicatriz: ouNulo(CICATRIZ),
});

const BONUS_MESA = lista(objeto<BonusPersonalizado>({
    ...CAMPOS_ALVO,
    valor: inteiro(-999, 999),
}, conferirAlvo), 40);

const HABILIDADE_MESA = objeto<HabilidadePersonalizada>({
    nome: NOME_OBRIGATORIO,
    texto: PARAGRAFO,
    custo: ouNulo(inteiro(0, 999)),
    momento: ouNulo(umDe(Object.values(MomentoHabilidadeEnum))),
    bonus: BONUS_MESA,
    peculiaridade: opcional(booleano),
});

const HABILIDADE = objeto<Habilidade>({
    id: CODIGO,
    habilidade: opcional(umDe(Object.values(HabilidadeEnum))),
    personalizado: opcional(HABILIDADE_MESA),
    nivel: opcional(inteiro(0, NIVEL_MAXIMO)),
}, ({ habilidade, personalizado }) => conferirFonte("habilidade", habilidade, personalizado));

type MutacaoGuardada<TTipo extends Mutacao["tipo"]> =
    Extract<Mutacao, { readonly tipo: TTipo }> & { readonly id: string };

const MUTACAO = conforme<Mutacao & { readonly id: string }>("tipo", {
    MENTE: objeto<MutacaoGuardada<"MENTE">>({
        id: CODIGO, tipo: umDe(["MENTE"]), ganho: ATRIBUTO, perda: ATRIBUTO,
    }),
    CORPO: objeto<MutacaoGuardada<"CORPO">>({
        id: CODIGO, tipo: umDe(["CORPO"]), ganho: TIPO_DANO, perda: TIPO_DANO,
    }),
});

const DANO_MESA = objeto<Formula>({
    dados: lista(DADO, 10),
    fixo: NUMERO,
});

const ITEM_MESA = objeto<ItemPersonalizado>({
    nome: NOME_OBRIGATORIO,
    texto: PARAGRAFO,
    peso: decimal(0, 999),
    custo: inteiro(0, 9999999),
    bonus: BONUS_MESA,
    ataque: opcional(objeto<NonNullable<ItemPersonalizado["ataque"]>>({
        atributo: ATRIBUTO,
        dano: DANO_MESA,
        tipo: ouNulo(TIPO_COMPLETO),
        alcance: umDe(Object.values(AlcanceEnum)),
    })),
});

const MODIFICACAO = umDe(Object.values(ModificacaoEnum));

const ITEM_AGENTE = objeto<Item>({
    id: CODIGO,
    item: opcional(ITEM),
    personalizado: opcional(ITEM_MESA),
    quantidade: inteiro(0, 99999),
    modificacoes: registroParcial(Object.values(ModificacaoEnum), inteiro(0, 20)),
    emUso: booleano,
    quebrado: opcional(booleano),
    armaId: opcional(CODIGO),
    alvos: opcional(lista(ITEM, 20)),
    naPochete: opcional(inteiro(0, 99999)),
    duasMaos: opcional(booleano),
    subtipo: opcional(umDe(Object.values(SubtipoDanoEnum))),
    forjado: opcional(booleano),
    montado: opcional(booleano),
    heranca: opcional(booleano),
    apelido: opcional(NOME),
    gastos: opcional(inteiro(0, 99)),
    inicial: opcional(booleano),
    irregular: opcional(booleano),
    sobrecarregada: opcional(MODIFICACAO),
    desativada: opcional(MODIFICACAO),
    reforcado: opcional(booleano),
    improvisada: opcional(objeto<NonNullable<Item["improvisada"]>>({
        modificacao: MODIFICACAO,
        empilhamentos: inteiro(1, 20),
    })),
}, ({ item, personalizado }) => conferirFonte("item", item, personalizado));

type DomDe<TMolde extends MoldeDomEnum> = Extract<Dom, { readonly molde: TMolde }>;

// Cada molde tem as opções dele. Os que não estão nesta parte não pedem escolha.
const DOM = conforme<Dom>("molde", {
    [MoldeDomEnum.DANO]: objeto<DomDe<MoldeDomEnum.DANO>>({
        molde: umDe([MoldeDomEnum.DANO]),
        tipo: ouNulo(TIPO_COMPLETO),
    }),
    [MoldeDomEnum.TESTE]: objeto<DomDe<MoldeDomEnum.TESTE>>({
        molde: umDe([MoldeDomEnum.TESTE]),
        atributo: ATRIBUTO,
    }),
    [MoldeDomEnum.PROTECAO]: objeto<DomDe<MoldeDomEnum.PROTECAO>>({
        molde: umDe([MoldeDomEnum.PROTECAO]),
        opcao: umDe(["RD", "DEFESA", "MENTAL"]),
        reacao: opcional(REACAO),
    }),
    [MoldeDomEnum.SUSTENTO]: objeto<DomDe<MoldeDomEnum.SUSTENTO>>({
        molde: umDe([MoldeDomEnum.SUSTENTO]),
        opcao: umDe(["VIDA", "ENERGIA", "MENTAL"]),
    }),
    [MoldeDomEnum.DOMINIO]: objeto<DomDe<MoldeDomEnum.DOMINIO>>({
        molde: umDe([MoldeDomEnum.DOMINIO]),
        atributo: ouNulo(ATRIBUTO),
    }),
    [MoldeDomEnum.CONTROLE]: criarDomSimples(MoldeDomEnum.CONTROLE),
    [MoldeDomEnum.PERCEPCAO]: criarDomSimples(MoldeDomEnum.PERCEPCAO),
    [MoldeDomEnum.MOVIMENTO]: criarDomSimples(MoldeDomEnum.MOVIMENTO),
    [MoldeDomEnum.VITALIDADE]: criarDomSimples(MoldeDomEnum.VITALIDADE),
    [MoldeDomEnum.FENOMENO]: criarDomSimples(MoldeDomEnum.FENOMENO),
});

// O uso escolhido na extração. Solto e no Estojo são onde ele está, e não a forma dele.
const FORMAS_FRAGMENTO: readonly FormaFragmento[] = [
    UsoFragmentoEnum.NA_CARNE, UsoFragmentoEnum.ACOPLADO, UsoFragmentoEnum.FORJADO,
];

const FRAGMENTO = objeto<Fragmento>({
    id: CODIGO,
    modulo: umDe(Object.values(ModuloFragmentoEnum)),
    doms: lista(DOM, 10),
    uso: umDe(Object.values(UsoFragmentoEnum)),
    formaNatural: opcional(booleano),
    desperto: opcional(booleano),
    itemId: opcional(CODIGO),
    nome: opcional(NOME),
    forma: opcional(umDe(FORMAS_FRAGMENTO)),
    efeito: opcional(PARAGRAFO),
    fome: opcional(PARAGRAFO),
    exigencia: opcional(PARAGRAFO),
    exigenciaQuebrada: opcional(booleano),
    usosCena: opcional(inteiro(0, 99)),
});

const AMPLIFICADOR = objeto<Amplificador>({
    id: CODIGO,
    amplificador: umDe(Object.values(AmplificadorEnum)),
    desligado: opcional(booleano),
    usosCena: opcional(inteiro(0, 99)),
});

const USO_HABILIDADE = objeto<UsoHabilidade>({
    habilidade: umDe(Object.values(HabilidadeEnum)),
    escolha: opcional(umDe(["DADO", "VALOR"])),
    pontos: opcional(inteiro(0, 99)),
});

const GOLPE = objeto<Golpe>({
    id: CODIGO,
    itemId: opcional(CODIGO),
    arremesso: opcional(booleano),
    habilidades: lista(USO_HABILIDADE, 30),
});

const COMBO = objeto<Combo>({
    id: CODIGO,
    nome: NOME_OBRIGATORIO,
    golpes: lista(GOLPE, 10, 1),
});

const ROLAGEM_SALVA = objeto<RolagemSalva>({
    id: CODIGO,
    nome: NOME_OBRIGATORIO,
    expressao: texto(TAMANHO_MAXIMO_EXPRESSAO, 1),
});

const PASSO = conforme<Passo>("tipo", {
    ATAQUE: objeto<PassoAtaque>({
        id: CODIGO,
        tipo: umDe(["ATAQUE"]),
        itemId: opcional(CODIGO),
        arremesso: opcional(booleano),
        habilidades: lista(USO_HABILIDADE, 30),
        daMesa: opcional(lista(CODIGO, 30)),
        dados: opcional(inteiro(-10, 10)),
    }),
    TESTE: objeto<PassoTeste>({
        id: CODIGO,
        tipo: umDe(["TESTE"]),
        atributo: ATRIBUTO,
        nome: opcional(NOME),
        dt: opcional(inteiro(0, 999)),
        dados: opcional(inteiro(-10, 10)),
        bonus: opcional(inteiro(-999, 999)),
        habilidades: opcional(lista(USO_HABILIDADE, 30)),
        daMesa: opcional(lista(CODIGO, 30)),
    }),
    ROLAGEM: objeto<PassoRolagem>({
        id: CODIGO,
        tipo: umDe(["ROLAGEM"]),
        expressao: texto(TAMANHO_MAXIMO_EXPRESSAO, 1),
        nome: opcional(NOME),
        habilidades: opcional(lista(USO_HABILIDADE, 30)),
        daMesa: opcional(lista(CODIGO, 30)),
    }),
    HABILIDADE: objeto<PassoHabilidade>({
        id: CODIGO,
        tipo: umDe(["HABILIDADE"]),
        codigo: CODIGO,
    }),
});

const COMBINACAO = objeto<Combinacao>({
    id: CODIGO,
    nome: NOME_OBRIGATORIO,
    passos: lista(PASSO, 10, 1),
});

export const ESCOLHAS = objeto<Escolhas>({
    formacao: FORMACAO,
    nivel: inteiro(0, NIVEL_MAXIMO),
    atributos: PONTOS_ATRIBUTOS,
    pontosHerdados: PONTOS_HERDADOS,
    maestria: ouNulo(umDe(Object.values(MaestriaEnum))),
    condicaoMaestria: ouNulo(umDe(CONDICOES_ORGANISMO_TEIMOSO)),
    personalidade: ouNulo(PERSONALIDADE),
    origem: ouNulo(ORIGEM),
    habilidades: lista(HABILIDADE, MAXIMO_LISTA),
    mutacoes: lista(MUTACAO, 20),
    itens: lista(ITEM_AGENTE, MAXIMO_LISTA),
    fragmentos: lista(FRAGMENTO, 100),
    amplificadores: lista(AMPLIFICADOR, 40),
    combos: lista(COMBO, 30),
    rolagensSalvas: opcional(lista(ROLAGEM_SALVA, 40)),
    // Cabem os 30 combos e as 40 rolagens de antes.
    combinacoes: opcional(lista(COMBINACAO, 70)),
});

/** O conteúdo é do livro ou inventado na mesa: um dos dois, e só um. */
function conferirFonte(campo: string, doLivro: unknown, daMesa: unknown): string | null {
    const temUm = (doLivro === undefined) !== (daMesa === undefined);

    return temUm ? null : `use "${campo}" ou "personalizado", e só um deles`;
}

/** Um molde que não pede escolha. */
function criarDomSimples(molde: MoldeDomEnum): Conferencia<never> {
    return objeto<{ readonly molde: MoldeDomEnum }>({ molde: umDe([molde]) });
}
