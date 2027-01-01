import type { CenaStatusEnum, CenaTipoEnum, TipoDocumentoEnum, TipoMotorEnum } from '../../enums';

/**
 * DTOs **internos** do módulo `cena` — trafegam só entre `CenaService` e `CenaRepository`, nunca
 * chegam ao frontend. `Interno` vem antes do verbo (CONVENTIONS).
 */

/** Linha crua de `cena`, com o `codigo` de tipo/status resolvido e o encontro dela, se houver. */
export interface CenaLinhaDto {
  readonly id: number;
  readonly campanhaId: number;
  readonly nome: string;
  readonly tipo: CenaTipoEnum;
  readonly status: CenaStatusEnum;
  readonly ordem: number;
  readonly encontroId: number | null;
  /** Motor de regras da campanha (m12-07). O repositório sempre preenche. */
  readonly motor?: TipoMotorEnum;
}

/** Entrada interna da criação da cena — `status` e `ordem` já decididos pela service. */
export interface CenaInternoCriarDto {
  readonly campanhaId: number;
  readonly nome: string;
  readonly tipo: CenaTipoEnum;
  readonly status: CenaStatusEnum;
  readonly ordem: number;
}

/** Entrada interna da troca de situação da cena (`PLANEJADA` → `ATIVA` → `ENCERRADA`). */
export interface CenaStatusInternoAlterarDto {
  readonly id: number;
  readonly status: CenaStatusEnum;
}

/** Entrada interna da troca de tipo da cena (`cena-trocar-tipo`). */
export interface CenaTipoInternoAlterarDto {
  readonly id: number;
  readonly tipo: CenaTipoEnum;
}

/** Entrada interna da reordenação de uma cena planejada. */
export interface CenaOrdemInternoAlterarDto {
  readonly id: number;
  readonly ordem: number;
}

/** Linha crua de `cena_documento`, já com os campos do documento resolvidos pelo `JOIN` (m7-25). */
export interface CenaDocumentoLinhaDto {
  readonly id: number;
  readonly cenaId: number;
  readonly documentoId: number;
  readonly ordem: number;
  readonly emFoco: boolean;
  /** Já combinado com `documento.revelado` pelo repositório. */
  readonly noPalco: boolean;
  readonly imagemUrl: string | null;
  readonly titulo: string;
  readonly tipo: TipoDocumentoEnum;
  readonly revelado: boolean;
}

/** Entrada interna de "anexar" — `ordem` já decidida pela service (fim da fila). */
export interface CenaDocumentoInternoCriarDto {
  readonly cenaId: number;
  readonly documentoId: number;
  readonly ordem: number;
}

/** Entrada interna da reordenação de um item de `cena_documento`. */
export interface CenaDocumentoOrdemInternoAlterarDto {
  readonly id: number;
  readonly ordem: number;
}

/** Troca o vínculo no palco compartilhado; `id: null` só limpa o palco da cena. */
export interface CenaDocumentoPalcoInternoDefinirDto {
    readonly cenaId: number;
    readonly id: number | null;
}

/** Troca o vínculo em foco; `null` limpa explicitamente a seleção da cena. */
export interface CenaDocumentoFocoInternoDefinirDto {
    readonly cenaId: number;
    readonly id: number | null;
}

/** Entrada da criação com a campanha da rota. */
export interface CenaCampanhaCriarDto {
  readonly campanhaId: number;
  readonly nome: string;
  readonly tipo: CenaTipoEnum;
  readonly ativarImediatamente: boolean;
}

/** A criação já conferida, pronta para gravar; `motor` diz se o tipo tem iniciativa. */
export interface CenaGravarDto {
  readonly campanhaId: number;
  readonly nome: string;
  readonly tipo: CenaTipoEnum;
  readonly ativarImediatamente: boolean;
  readonly motor?: TipoMotorEnum;
}

/** A cena criada e a que deixou de ser a ativa, se houve troca. */
export interface CenaGravadaDto {
  readonly cenaCriada: CenaLinhaDto;
  readonly cenaEncerrada: CenaLinhaDto | null;
}

/** A abertura já conferida. */
export interface CenaAberturaGravarDto {
  readonly id: number;
  readonly campanhaId: number;
}

/** A cena aberta e a que deixou de ser a ativa. */
export interface CenaAberturaGravadaDto {
  readonly cenaAberta: CenaLinhaDto;
  readonly cenaEncerrada: CenaLinhaDto | null;
}

/** O encerramento já conferido. */
export interface CenaEncerramentoGravarDto {
  readonly id: number;
}

/** A troca de tipo já conferida. */
export interface CenaTipoGravarDto {
  readonly id: number;
  readonly tipo: CenaTipoEnum;
}

/** A cena com o tipo novo e o encontro que a troca encerrou, se a mesa o via. */
export interface CenaTipoGravadoDto {
  readonly cenaAlterada: CenaLinhaDto;
  readonly encontroEncerradoId: number | null;
}

/** A nova fila de planejadas, já conferida. */
export interface CenaOrdemGravarDto {
  readonly ordem: readonly number[];
}

/** As cenas alteradas por uma gravação, para avisar a mesa. */
export interface CenaAlteracoesEmitirDto {
  readonly cenas: readonly (CenaLinhaDto | null)[];
}

/** O tipo e o motor de regras, para saber se há iniciativa. */
export interface CenaIniciativaValidarDto {
  readonly tipo: CenaTipoEnum;
  readonly motor?: TipoMotorEnum;
}

/** As cenas de uma campanha. */
export interface CenaListarDto {
  readonly campanhaId: number;
}

/** As cenas de uma campanha no recorte de um papel. */
export interface CenaCampanhaListarDto {
  readonly campanhaId: number;
  readonly incluirPlanejadas: boolean;
  readonly incluirEncerradas: boolean;
}

/** A cena em andamento da campanha. */
export interface CenaAtivaRecuperarDto {
  readonly campanhaId: number;
}

/** A última posição usada na fila da campanha. */
export interface CenaOrdemMaiorRecuperarDto {
  readonly campanhaId: number;
}

/** A linha a travar até o fim da transação. */
export interface CenaTravarDto {
  readonly id: number;
}

/** A cena cujo palco e foco são zerados. */
export interface CenaDocumentoMarcasLimparDto {
  readonly cenaId: number;
}

/** A coluna Documentos de uma cena, como quem pede a vê. */
export interface CenaDocumentoListarDto {
  readonly cenaId: number;
}

/** A coluna completa, só depois de ação do mestre. */
export interface CenaDocumentoColunaListarDto {
  readonly cenaId: number;
}

/** Anexar um documento à cena da rota. */
export interface CenaDocumentoVinculoAnexarDto {
  readonly cenaId: number;
  readonly documentoId: number;
}

/** O vínculo de um documento com uma cena. */
export interface CenaDocumentoVinculoRecuperarDto {
  readonly cenaId: number;
  readonly documentoId: number;
}

/** Tirar um documento da cena. */
export interface CenaDocumentoVinculoRemoverDto {
  readonly cenaId: number;
  readonly documentoId: number;
}

/** Abrir um documento no palco do mestre. */
export interface CenaDocumentoVinculoFocarDto {
  readonly cenaId: number;
  readonly documentoId: number;
}

/** Revelar e apresentar um documento. */
export interface CenaDocumentoVinculoApresentarDto {
  readonly cenaId: number;
  readonly documentoId: number;
}

/** A nova ordem da coluna de uma cena. */
export interface CenaDocumentoVinculoReordenarDto {
  readonly cenaId: number;
  readonly ordem: readonly number[];
}

/** A nova ordem, já em ids de vínculo. */
export interface CenaDocumentoOrdemGravarDto {
  readonly ids: readonly number[];
}

/** O foco e o palco de um vínculo. */
export interface CenaDocumentoApresentacaoGravarDto {
  readonly cenaId: number;
  readonly id: number | null;
}

/** Um vínculo pelo id. */
export interface CenaDocumentoRecuperarDto {
  readonly id: number;
}

/** A coluna de uma cena, com ou sem os ocultos. */
export interface CenaDocumentoCenaListarDto {
  readonly cenaId: number;
  readonly apenasRevelados: boolean;
}

/** A última posição usada na coluna. */
export interface CenaDocumentoOrdemMaiorRecuperarDto {
  readonly cenaId: number;
}

/** O vínculo marcado no palco da cena. */
export interface CenaDocumentoPalcoRecuperarDto {
  readonly cenaId: number;
}

/** O vínculo que está no palco. */
export interface CenaDocumentoPalcoRecuperadoDto {
  readonly id: number;
}

/** Exclusão lógica de um vínculo. */
export interface CenaDocumentoVinculoExcluirDto {
  readonly id: number;
}
