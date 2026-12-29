import { NIVEL_MAXIMO } from "../atributos";
import {
    CondicaoEnum, DesvantagemProteseEnum, GrauLesaoEnum, HabilidadeEnum, MaestriaEnum, PatenteEnum,
    PenalidadeEnergiaEnum, PesoCenaEnum, TipoProteseEnum,
} from "../enums";
import type { Lesao, MarcaSanidade, Protese } from "../estado";
import type {
    AgenteCondicaoDto as Condicao, AgenteEfeitoDto as Efeito, AgenteEstadoDto as Estado,
    AgenteItemAtivoDto as ItemAtivo, AgenteUsoDto as Uso,
} from "../gravacao/gravacao.dtos";
import type { AutorHabilidade, EfeitoAtivo, PotencialExtraido } from "../habilidades";
import {
    booleano, conforme, inteiro, lista, objeto, opcional, ouNulo, texto, umDe, type Conferencia,
} from "./conferencia";
import {
    ATRIBUTO, CODIGO, ITEM, NUMERO, PONTOS_ATRIBUTOS, REACAO, TIPO_DANO, TURNOS,
} from "./formato-comum";

// O que cada campo do que muda no jogo aceita.

// Machucado e Sobrecarregado são contas da ficha, e por isso não se guardam.
const CONDICOES_SOFRIDAS = Object.values(CondicaoEnum)
    .filter((condicao): condicao is Condicao["condicao"] =>
        condicao !== CondicaoEnum.MACHUCADO && condicao !== CondicaoEnum.SOBRECARREGADO);

const CONDICAO = objeto<Condicao>({
    id: CODIGO,
    condicao: umDe(CONDICOES_SOFRIDAS),
    acumulos: opcional(inteiro(0, 99)),
    tipoDano: opcional(TIPO_DANO),
    faces: opcional(inteiro(2, 20)),
    dt: opcional(inteiro(0, 999)),
    turnos: TURNOS,
    ateFimDaCena: opcional(booleano),
});

const PROTESE = objeto<Protese>({
    tipo: umDe(Object.values(TipoProteseEnum)),
    desvantagem: opcional(umDe(Object.values(DesvantagemProteseEnum))),
    quebrada: opcional(booleano),
});

const LESAO = objeto<Lesao>({
    id: CODIGO,
    atributo: ATRIBUTO,
    grau: umDe(Object.values(GrauLesaoEnum)),
    protese: opcional(PROTESE),
    suprimida: opcional(booleano),
});

const MARCA_SANIDADE = objeto<MarcaSanidade>({
    id: CODIGO,
    tipo: umDe(["MEDO", "TRAUMA"]),
    gatilho: texto(400),
    peso: umDe(Object.values(PesoCenaEnum)),
    presente: opcional(booleano),
    tratado: opcional(booleano),
    suprimido: opcional(umDe(["DADO", "TUDO"])),
});

// Só o Potencial que vai para um teste pede uma escolha.
const POTENCIAL = conforme<PotencialExtraido>("tipo", {
    TESTE: objeto<Extract<PotencialExtraido, { readonly tipo: "TESTE" }>>({
        tipo: umDe(["TESTE"]),
        atributo: ATRIBUTO,
    }),
    DADO_DE_DANO: criarPotencial("DADO_DE_DANO"),
    DESLOCAMENTO: criarPotencial("DESLOCAMENTO"),
    RESISTENCIA: criarPotencial("RESISTENCIA"),
    DEFESA: criarPotencial("DEFESA"),
    GASTO: criarPotencial("GASTO"),
});

const EFEITO = objeto<Efeito>({
    id: CODIGO,
    efeito: umDe([...Object.values(HabilidadeEnum), ...Object.values(MaestriaEnum)]),
    autor: objeto<AutorHabilidade>({
        atributos: PONTOS_ATRIBUTOS,
        nivel: inteiro(0, NIVEL_MAXIMO),
    }),
    machucado: opcional(booleano),
    furia: opcional(objeto<NonNullable<EfeitoAtivo["furia"]>>({
        uso: umDe(["RESISTENCIA", "DEFESA"]),
        pontos: inteiro(0, 99),
    })),
    tiposDano: opcional(lista(TIPO_DANO, 5)),
    reacao: opcional(REACAO),
    rolado: opcional(NUMERO),
    potencial: opcional(POTENCIAL),
    turnos: TURNOS,
});

const ITEM_ATIVO = objeto<ItemAtivo>({
    id: CODIGO,
    item: ITEM,
    turnos: TURNOS,
    dano: opcional(inteiro(0, 99999)),
    lesaoId: opcional(CODIGO),
});

const USO = objeto<Uso>({
    id: CODIGO,
    turno: inteiro(0, 99),
    cena: inteiro(0, 999),
});

const DADO_GUARDADO = objeto<Estado["dadosGuardados"][number]>({
    id: CODIGO,
    valor: inteiro(1, 20),
});

const PENALIDADE_ENERGIA = objeto<Estado["penalidadesEnergia"][number]>({
    id: CODIGO,
    penalidade: umDe(Object.values(PenalidadeEnergiaEnum)),
});

const LEGADO = objeto<Estado["legados"][number]>({
    id: CODIGO,
    resultado: inteiro(1, 12),
});

export const ESTADO = objeto<Estado>({
    vidaAtual: inteiro(0, 99999),
    energiaAtual: NUMERO,
    gastoTurno: inteiro(0, 9999),
    emTurno: booleano,
    acaoPadraoPerdida: ouNulo(umDe(["PROXIMO", "AGORA"])),
    furia: inteiro(0, 99),
    vidaExtra: inteiro(0, 9999),
    dadosGuardados: lista(DADO_GUARDADO, 20),
    usos: lista(USO, 200),
    energeticosDia: inteiro(0, 99),
    dinheiro: inteiro(-99999999, 99999999),
    divida: inteiro(0, 99999999),
    prestigio: NUMERO,
    patente: umDe(Object.values(PatenteEnum)),
    segundaChanceUsada: booleano,
    condicoes: lista(CONDICAO, 60),
    acordado: booleano,
    dtMorrendo: ouNulo(inteiro(0, 999)),
    lesoes: lista(LESAO, 60),
    marcasSanidade: lista(MARCA_SANIDADE, 60),
    fobiaPresente: booleano,
    habitoPendente: booleano,
    penalidadesEnergia: lista(PENALIDADE_ENERGIA, 60),
    emAnomaliaBiologica: booleano,
    sustentoMentalAtivo: booleano,
    rejeicaoBiologica: booleano,
    machucadoRemovido: booleano,
    amaldicoado: booleano,
    posCargaVital: booleano,
    cargaVitalNestaCena: booleano,
    efeitos: lista(EFEITO, 60),
    itensAtivos: lista(ITEM_ATIVO, 60),
    legados: lista(LEGADO, 20),
});

function criarPotencial(tipo: PotencialExtraido["tipo"]): Conferencia<never> {
    return objeto<{ readonly tipo: string }>({ tipo: umDe<string>([tipo]) });
}
