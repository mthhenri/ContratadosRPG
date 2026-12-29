import type { Participante } from "../combate/ordem-rodada";
import type { EntradaLeitura, RolagemTeste, TesteLido } from "./leitura-teste";

// Os nomes antigos dos formatos do motor. Saem quando ninguém mais os usar.
export type RolagemTesteDto = RolagemTeste;
export type TesteLerDto = EntradaLeitura;
export type TesteLidoDto = TesteLido;

/** Quem entra na ordem da rodada, com os dados já rolados e somados. */
export type IniciativaParticipanteDto = Participante;
