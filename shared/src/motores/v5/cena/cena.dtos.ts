import type { Perseguidor } from "./calculador-perseguicao";
import type { ManobraFurtiva } from "./furtiva.dados";
import type { AgenteEscondido } from "./furtividade";
import type { AcaoCalculada, AcaoInvestigacao } from "./investigacao";
import type { DefinicaoAcao } from "./investigacao.dados";
import type { Ritmo } from "./perseguicao.dados";
import type { TesteCena } from "./teste-cena";

// Os nomes antigos dos formatos. Saem quando ninguém mais os usar.
export type TesteCenaDto = TesteCena;
export type AcaoInvestigacaoDefinicaoDto = DefinicaoAcao;
export type AcaoInvestigacaoCalcularDto = AcaoInvestigacao;
export type AcaoInvestigacaoCalculadaDto = AcaoCalculada;
export type AgenteEsconderDto = AgenteEscondido;
export type ManobraFurtivaDto = ManobraFurtiva;
export type PerseguidorAvancarDto = Perseguidor;
export type RitmoDto = Ritmo;
