import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import type {
  EncontroAvulsoDadosDto,
  EncontroCombatenteAdicionarDto,
  EncontroCombatenteCondicaoAtribuirDto,
  EncontroCombatenteVidaAjustarDto,
  EncontroRecuperadoDto,
  EncontroTurnoDto,
} from "@contratados-rpg/shared/dtos/encontro";
import type { StandardResponse } from "@contratados-rpg/shared/interfaces";
import { map, type Observable } from "rxjs";

import { environment } from "../../../environments/environment";

type Combate = EncontroRecuperadoDto;

/** Pedidos do combate de uma cena. Toda mudança o devolve já mudado, no recorte de quem pediu. */
@Injectable({ providedIn: "root" })
export class CombateService {
  private readonly http = inject(HttpClient);
  private readonly rota = `${environment.apiBase}/encontro`;

  adicionar(id: number, dto: EncontroCombatenteAdicionarDto): Observable<Combate> {
    return this.mandar("POST", `${id}/combatente`, dto);
  }

  pedirIniciativa(id: number): Observable<Combate> {
    return this.mandar("POST", `${id}/iniciativa/pedido`);
  }

  /** A de todos que ainda não têm. Quem já rolou fica com a sua. */
  preencherIniciativas(
    id: number, iniciativaPorCombatente: Readonly<Record<number, number>>,
  ): Observable<Combate> {
    return this.mandar("PUT", `${id}/iniciativa`, { iniciativaPorCombatente });
  }

  iniciar(id: number): Observable<Combate> {
    return this.mandar("POST", `${id}/iniciar`);
  }

  /** `turnoDe` é o turno que está na tela: se a mesa já saiu dele, nada muda. */
  avancar(id: number, turnoDe: EncontroTurnoDto): Observable<Combate> {
    return this.mandar("POST", `${id}/turno/avancar`, { turnoDe });
  }

  voltar(id: number): Observable<Combate> {
    return this.mandar("POST", `${id}/turno/voltar`);
  }

  ordenarEmpate(id: number, combatenteIds: readonly number[]): Observable<Combate> {
    return this.mandar("PUT", `${id}/empate`, { combatenteIds });
  }

  remover(combatenteId: number): Observable<Combate> {
    return this.mandar("DELETE", `combatente/${combatenteId}`);
  }

  dizerIniciativa(combatenteId: number, iniciativa: number): Observable<Combate> {
    return this.mandar("PUT", `combatente/${combatenteId}/iniciativa`, { iniciativa });
  }

  alterarDados(combatenteId: number, dados: EncontroAvulsoDadosDto): Observable<Combate> {
    return this.mandar("PUT", `combatente/${combatenteId}/dados`, { dados });
  }

  alterarCor(combatenteId: number, cor: string): Observable<Combate> {
    return this.mandar("PUT", `combatente/${combatenteId}/identidade`, { cor });
  }

  /** Sem arquivo, tira a imagem. */
  trocarImagem(combatenteId: number, arquivo: File | null): Observable<Combate> {
    if (!arquivo) return this.mandar("DELETE", `combatente/${combatenteId}/imagem`);
    const corpo = new FormData();
    corpo.append("arquivo", arquivo);
    return this.mandar("POST", `combatente/${combatenteId}/imagem`, corpo);
  }

  ajustarVida(
    combatenteId: number, dto: Omit<EncontroCombatenteVidaAjustarDto, "id">,
  ): Observable<Combate> {
    return this.mandar("PUT", `combatente/${combatenteId}/vida`, dto);
  }

  porCondicao(
    combatenteId: number, dto: Omit<EncontroCombatenteCondicaoAtribuirDto, "id">,
  ): Observable<Combate> {
    return this.mandar("POST", `combatente/${combatenteId}/condicao`, dto);
  }

  tirarCondicao(combatenteId: number, nome: string): Observable<Combate> {
    return this.mandar("DELETE", `combatente/${combatenteId}/condicao`, { nome });
  }

  private mandar(
    metodo: "POST" | "PUT" | "DELETE", caminho: string, corpo: unknown = {},
  ): Observable<Combate> {
    return this.ler(this.http.request<StandardResponse<Combate>>(
      metodo, `${this.rota}/${caminho}`, { body: corpo },
    ));
  }

  private ler(pedido: Observable<StandardResponse<Combate>>): Observable<Combate> {
    return pedido.pipe(map(({ dados }) => dados as Combate));
  }
}
