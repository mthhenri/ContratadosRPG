import { HttpClient, HttpContext } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import type { FichaLeituraDto, FichaResumoDto } from "@contratados-rpg/shared/dtos/ficha";
import type { StandardResponse } from "@contratados-rpg/shared/interfaces";
import type {
  FichaAgenteOriginalResumoDto,
  FichaAgenteRecuperadaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { forkJoin, map, type Observable } from "rxjs";

import { environment } from "../../../environments/environment";
import { ERROS_TRATADOS_NA_TELA } from "../../core/interceptors/error-handler.interceptor";
import { montarAgentesListados, type AgenteListado } from "./acervo.service";

/** O que a lista mostra sobre as cópias de fichas da 4.1.4. */
export interface CopiasListadas {
  /** As fichas da 4.1.4 de quem entrou, cada uma com a cópia dela. */
  readonly originais: readonly FichaAgenteOriginalResumoDto[];
  /** As cópias dos jogadores das campanhas em que quem entrou é o Mestre. */
  readonly dosJogadores: readonly AgenteListado[];
}

/** Trazer uma ficha da 4.1.4 para o Contratados 5 (m14-02). */
@Injectable({ providedIn: "root" })
export class CopiaFichaService {
  private readonly http = inject(HttpClient);
  private readonly rota = `${environment.apiBase}/ficha/agente`;

  listar(): Observable<CopiasListadas> {
    return forkJoin({
      originais: this.http
        .get<StandardResponse<FichaAgenteOriginalResumoDto[]>>(`${this.rota}/originais`)
        .pipe(map((resposta) => [...resposta.dados as FichaAgenteOriginalResumoDto[]]
          .sort((uma, outra) => uma.nome.localeCompare(outra.nome, "pt-BR") || uma.id - outra.id))),
      dosJogadores: this.http
        .get<StandardResponse<FichaResumoDto[]>>(`${this.rota}/copias`)
        .pipe(map((resposta) => montarAgentesListados(resposta.dados as FichaResumoDto[]))),
    });
  }

  /** Cria a cópia. A ficha da 4.1.4 só é lida. */
  trazer(fichaId: number): Observable<FichaAgenteRecuperadaDto> {
    return this.http
      .post<StandardResponse<FichaAgenteRecuperadaDto>>(`${this.rota}/copias`, { fichaId })
      .pipe(map((resposta) => resposta.dados as FichaAgenteRecuperadaDto));
  }

  /** A ficha da 4.1.4 de onde a cópia veio, em texto. O 404 é a original apagada. */
  lerOriginal(copiaId: number): Observable<FichaLeituraDto> {
    const context = new HttpContext().set(ERROS_TRATADOS_NA_TELA, [404]);
    return this.http
      .get<StandardResponse<FichaLeituraDto>>(`${this.rota}/${copiaId}/original`, { context })
      .pipe(map((resposta) => resposta.dados as FichaLeituraDto));
  }
}
