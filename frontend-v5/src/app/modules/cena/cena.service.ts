import { HttpClient, HttpContext } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import type {
  CenaCriadaDto, CenaCriarDto, CenaDocumentoResumoDto, CenaRecuperadaDto, CenaResumoDto,
} from "@contratados-rpg/shared/dtos/cena";
import type { DocumentoRecuperadoDto } from "@contratados-rpg/shared/dtos/documento";
import { CenaStatusEnum, type CenaTipoEnum } from "@contratados-rpg/shared/enums";
import type { StandardResponse } from "@contratados-rpg/shared/interfaces";
import { map, of, switchMap, type Observable } from "rxjs";

import { environment } from "../../../environments/environment";
import { ERROS_TRATADOS_NA_TELA } from "../../core/interceptors/error-handler.interceptor";

type Documentos = readonly CenaDocumentoResumoDto[];

/**
 * Pedidos das cenas. O jogador só recebe a cena em andamento, e dos documentos, só os revelados:
 * quem recorta é a API.
 */
@Injectable({ providedIn: "root" })
export class CenaService {
  private readonly http = inject(HttpClient);
  private readonly rota = `${environment.apiBase}/cena`;
  private readonly rotaCampanha = `${environment.apiBase}/campanha`;
  /** Uma leitura que falha deixa na tela o que já estava; a página diz o que houve. */
  private readonly emSilencio = {
    context: new HttpContext().set(ERROS_TRATADOS_NA_TELA, [0, 403, 404, 500, 502, 503, 504]),
  };

  /** A cena em andamento, as planejadas na ordem delas e as encerradas, a mais nova primeiro. */
  listar(campanhaId: number): Observable<readonly CenaResumoDto[]> {
    return this.ler(this.http.get<StandardResponse<CenaResumoDto[]>>(
      `${this.rotaCampanha}/${campanhaId}/cena`, this.emSilencio,
    ));
  }

  recuperar(id: number): Observable<CenaRecuperadaDto> {
    return this.ler(this.http.get<StandardResponse<CenaRecuperadaDto>>(
      `${this.rota}/${id}`, this.emSilencio,
    ));
  }

  /** A cena em andamento da campanha, ou `null`. */
  recuperarAtiva(campanhaId: number): Observable<CenaRecuperadaDto | null> {
    return this.listar(campanhaId).pipe(switchMap((cenas) => {
      const ativa = cenas.find(({ status }) => status === CenaStatusEnum.ATIVA);
      return ativa ? this.recuperar(ativa.id) : of(null);
    }));
  }

  /** Criada já aberta, ela encerra a que estava em andamento. */
  criar(campanhaId: number, dto: CenaCriarDto): Observable<CenaCriadaDto> {
    return this.ler(this.http.post<StandardResponse<CenaCriadaDto>>(
      `${this.rotaCampanha}/${campanhaId}/cena`, dto,
    ));
  }

  /** `ordem` leva todas as planejadas; a primeira é a próxima. */
  ordenar(campanhaId: number, ordem: readonly number[]): Observable<readonly CenaResumoDto[]> {
    return this.ler(this.http.put<StandardResponse<CenaResumoDto[]>>(
      `${this.rotaCampanha}/${campanhaId}/cena/ordem`, { ordem },
    ));
  }

  abrir(id: number): Observable<CenaRecuperadaDto> {
    return this.mandar("POST", `${id}/abrir`);
  }

  encerrar(id: number): Observable<CenaRecuperadaDto> {
    return this.mandar("POST", `${id}/encerrar`);
  }

  trocarTipo(id: number, tipo: CenaTipoEnum): Observable<CenaRecuperadaDto> {
    return this.mandar("POST", `${id}/tipo`, { tipo });
  }

  listarDocumentos(id: number): Observable<Documentos> {
    return this.ler(this.http.get<StandardResponse<Documentos>>(
      `${this.rota}/${id}/documento`, this.emSilencio,
    ));
  }

  /** Os mesmos documentos pelo caminho de quem só assiste, que nunca traz os ocultos. */
  listarDocumentosAssistindo(campanhaId: number, id: number): Observable<Documentos> {
    return this.ler(this.http.get<StandardResponse<Documentos>>(
      `${this.rotaCampanha}/${campanhaId}/painel-espectador/cena/${id}/documento`, this.emSilencio,
    ));
  }

  recuperarDocumentoAssistindo(
    campanhaId: number, id: number, documentoId: number,
  ): Observable<DocumentoRecuperadoDto> {
    return this.ler(this.http.get<StandardResponse<DocumentoRecuperadoDto>>(
      `${this.rotaCampanha}/${campanhaId}/painel-espectador/cena/${id}/documento/${documentoId}`,
      this.emSilencio,
    ));
  }

  anexarDocumento(id: number, documentoId: number): Observable<Documentos> {
    return this.mandar("POST", `${id}/documento`, { documentoId });
  }

  ordenarDocumentos(id: number, ordem: readonly number[]): Observable<Documentos> {
    return this.mandar("PUT", `${id}/documento/ordem`, { ordem });
  }

  /** O documento sai da cena e continua na Biblioteca. */
  removerDocumento(id: number, documentoId: number): Observable<Documentos> {
    return this.mandar("DELETE", `${id}/documento/${documentoId}`);
  }

  /** Revela o documento e o põe no palco de todos. */
  apresentarDocumento(id: number, documentoId: number): Observable<Documentos> {
    return this.mandar("POST", `${id}/documento/${documentoId}/apresentar`);
  }

  /** Tira o que está no palco, sem ocultar o documento. */
  limparPalco(id: number): Observable<Documentos> {
    return this.mandar("DELETE", `${id}/documento/foco`);
  }

  private mandar<T>(
    metodo: "POST" | "PUT" | "DELETE", caminho: string, corpo: unknown = {},
  ): Observable<T> {
    return this.ler(this.http.request<StandardResponse<T>>(
      metodo, `${this.rota}/${caminho}`, { body: corpo },
    ));
  }

  private ler<T>(pedido: Observable<StandardResponse<T>>): Observable<T> {
    return pedido.pipe(map(({ dados }) => dados as T));
  }
}
