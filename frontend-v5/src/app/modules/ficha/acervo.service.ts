import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import type { FichaImagemAlteradaDto, FichaResumoDto } from "@contratados-rpg/shared/dtos/ficha";
import type { StandardResponse } from "@contratados-rpg/shared/interfaces";
import type {
  AgenteFormacaoDto,
  FichaAgenteRecuperadaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { from, map, switchMap, type Observable } from "rxjs";

import { environment } from "../../../environments/environment";
import { FichaAgenteService } from "./ficha-agente.service";

/** Um agente 5.0.0 na lista de fichas. */
export type AgenteListado =
  Pick<
    FichaResumoDto,
    | "id" | "campanhaId" | "nome" | "imagemUrl" | "nivel" | "vidaAtual" | "vidaMaxima" | "energiaAtual"
    | "energiaMaxima" | "defesa" | "esquiva" | "bloqueio" | "morrendo" | "machucado" | "inconsciente"
  >
  & { readonly cor: string | null; readonly formacao: AgenteFormacaoDto };

/** Os resumos da API como a lista os mostra, em ordem alfabética. */
export function montarAgentesListados(
  resumos: readonly FichaResumoDto[],
): readonly AgenteListado[] {
  return resumos
    .map(({ classe, arquetipo, cor, ...resumo }): AgenteListado => ({
      ...resumo,
      cor: cor ?? null,
      // O resumo é um DTO só para as duas versões, e o tipo dele é o da 4.1.4.
      formacao: { classe, arquetipo } as unknown as AgenteFormacaoDto,
    }))
    .sort((um, outro) => um.nome.localeCompare(outro.nome, "pt-BR") || um.id - outro.id);
}

/** O que a API faz igual com a ficha de qualquer versão das regras: lista, exclusão e imagem. */
@Injectable({ providedIn: "root" })
export class AcervoService {
  private readonly http = inject(HttpClient);
  private readonly agentes = inject(FichaAgenteService);
  private readonly rota = `${environment.apiBase}/ficha`;

  /** As fichas de quem entrou, em ordem alfabética. A API só devolve as da versão deste site. */
  listar(): Observable<readonly AgenteListado[]> {
    return this.http.get<StandardResponse<FichaResumoDto[]>>(`${this.rota}/minhas`).pipe(
      map((resposta) => montarAgentesListados(resposta.dados as FichaResumoDto[])),
    );
  }

  /** Outra ficha com o mesmo conteúdo, sem o histórico, a imagem e a campanha da primeira. */
  duplicar(id: number): Observable<FichaAgenteRecuperadaDto> {
    return from(this.agentes.abrir(id)).pipe(
      switchMap(({ ficha }) => this.agentes.criar({
        ...ficha, nome: `${ficha.nome.slice(0, 112)} (cópia)`,
      })),
    );
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<StandardResponse<null>>(`${this.rota}/${id}`)
      .pipe(map(() => undefined));
  }

  /** Troca a imagem; `null` tira a que existe. */
  trocarImagem(id: number, arquivo: File | null): Observable<string | null> {
    const rota = `${this.rota}/${id}/imagem`;
    const corpo = new FormData();
    if (arquivo) corpo.append("arquivo", arquivo);
    const pedido = arquivo
      ? this.http.post<StandardResponse<FichaImagemAlteradaDto>>(rota, corpo)
      : this.http.delete<StandardResponse<FichaImagemAlteradaDto>>(rota);
    return pedido.pipe(map((resposta) => resposta.dados?.imagemUrl ?? null));
  }
}
