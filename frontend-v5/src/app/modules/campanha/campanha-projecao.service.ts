import { HttpClient, HttpContext } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import type {
  CampanhaPainelEspectadorDto, CampanhaPreviaJogadorDto,
} from "@contratados-rpg/shared/dtos/campanha";
import type { StandardResponse } from "@contratados-rpg/shared/interfaces";
import { map, type Observable } from "rxjs";

import { environment } from "../../../environments/environment";
import { ERROS_TRATADOS_NA_TELA } from "../../core/interceptors/error-handler.interceptor";

/** Quantas rolagens cabem na primeira leitura do painel do espectador. */
export const ROLAGENS_POR_VEZ = 20;
const FALHAS_DA_PAGINA = [0, 403, 404, 409, 500, 502, 503, 504];

/** A campanha como outra pessoa a vê. Quem decide o que entra é a API, nunca esta tela. */
@Injectable({ providedIn: "root" })
export class CampanhaProjecaoService {
  private readonly http = inject(HttpClient);
  private readonly rota = `${environment.apiBase}/campanha`;
  private readonly context = new HttpContext().set(ERROS_TRATADOS_NA_TELA, FALHAS_DA_PAGINA);

  /** O que um espectador vê. Também responde ao Mestre, com o mesmo conteúdo. */
  recuperarPainelEspectador(
    id: number, itensPorPagina = ROLAGENS_POR_VEZ,
  ): Observable<CampanhaPainelEspectadorDto> {
    return this.http.get<StandardResponse<CampanhaPainelEspectadorDto>>(
      `${this.rota}/${id}/painel-espectador`,
      { context: this.context, params: { pagina: 1, itensPorPagina } },
    ).pipe(map(({ dados }) => dados as CampanhaPainelEspectadorDto));
  }

  /** O que um jogador vê, para o Mestre conferir. */
  recuperarPreviaJogador(id: number, usuarioId: number): Observable<CampanhaPreviaJogadorDto> {
    return this.http.get<StandardResponse<CampanhaPreviaJogadorDto>>(
      `${this.rota}/${id}/previa-jogador/${usuarioId}`, { context: this.context },
    ).pipe(map(({ dados }) => dados as CampanhaPreviaJogadorDto));
  }
}
