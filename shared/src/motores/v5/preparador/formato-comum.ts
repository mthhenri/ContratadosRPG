import { ATRIBUTOS, type Atributos } from "../atributos";
import type { DadoDto as Dado } from "../comum";
import {
    AtributoEnum, ItemEnum, NumeroAgenteEnum, ReacaoEnum, SubtipoDanoEnum, TipoDanoEnum,
} from "../enums";
import type { TipoDanoCompleto } from "../equipamento";
import type { EscolhaPerdida } from "./atualizador-ficha";
import { formato, inteiro, lista, objeto, opcional, texto, umDe } from "./conferencia";

// O que mais de uma parte da ficha usa no formato dela.

// Limites de tamanho, só para nenhuma ficha crescer sem fim. A regra do jogo não passa por aqui.
export const MAXIMO_LISTA = 300;
export const MAXIMO_NOME = 120;
export const MAXIMO_TEXTO = 4000;
export const MAXIMO_TEXTO_LONGO = 40000;

// Um número que pode ser negativo.
export const NUMERO = inteiro(-99999, 99999);

// O código de um elemento de lista.
export const CODIGO = formato(/^[\w:.-]{1,64}$/, "um código de até 64 letras, números e -_:.");

export const NOME = texto(MAXIMO_NOME);
export const NOME_OBRIGATORIO = texto(MAXIMO_NOME, 1);
export const PARAGRAFO = texto(MAXIMO_TEXTO);

export const ATRIBUTO = umDe(Object.values(AtributoEnum));
export const TIPO_DANO = umDe(Object.values(TipoDanoEnum));
export const REACAO = umDe(Object.values(ReacaoEnum));
export const ITEM = umDe(Object.values(ItemEnum));

export const PONTOS_ATRIBUTOS = objeto<Atributos>(Object.fromEntries(
    ATRIBUTOS.map((atributo) => [atributo, inteiro(-20, 99)]),
) as never);

export const DADO = objeto<Dado>({ quantidade: inteiro(1, 99), faces: inteiro(2, 100) });

export const TIPO_COMPLETO = objeto<TipoDanoCompleto>({
    tipo: TIPO_DANO, subtipo: opcional(umDe(Object.values(SubtipoDanoEnum))),
});

// O número da ficha que um bônus da mesa ou um ajuste na mão muda.
export const CAMPOS_ALVO = {
    numero: umDe(Object.values(NumeroAgenteEnum)),
    atributo: opcional(ATRIBUTO),
    tipoDano: opcional(TIPO_DANO),
};

// O que saiu do jogo e espera a pessoa escolher outra coisa.
export const PARA_RESOLVER = lista(objeto<EscolhaPerdida>({
    id: CODIGO,
    lugar: texto(200, 1),
    nome: NOME_OBRIGATORIO,
    motivo: PARAGRAFO,
}), MAXIMO_LISTA);

// Quantos fins de turno faltam para algo acabar sozinho.
export const TURNOS = opcional(inteiro(1, 99));
