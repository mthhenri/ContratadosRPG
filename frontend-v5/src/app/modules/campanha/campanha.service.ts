import { HttpClient, HttpContext } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import type {
  CampanhaAlterarDto,
  CampanhaConviteEspectadorRegeneradoDto,
  CampanhaConviteRegeneradoDto,
  CampanhaCriadaDto,
  CampanhaCriarDto,
  CampanhaEntradaDto,
  CampanhaEntrarDto,
  CampanhaMembroResumoDto,
  CampanhaRecuperadaDto,
  CampanhaResumoDto,
} from "@contratados-rpg/shared/dtos/campanha";
import type { FichaAcessoResumoDto, FichaResumoDto } from "@contratados-rpg/shared/dtos/ficha";
import type { TipoCampanhaMembroPapelEnum } from "@contratados-rpg/shared/enums";
import type { StandardResponse } from "@contratados-rpg/shared/interfaces";
import { map, type Observable } from "rxjs";

import { environment } from "../../../environments/environment";
import { ERROS_TRATADOS_NA_TELA } from "../../core/interceptors/error-handler.interceptor";
import { type AgenteListado, montarAgentesListados } from "../ficha/acervo.service";

/** Falhas que a própria página da campanha mostra no lugar do conteúdo. */
const FALHAS_DA_PAGINA = [0, 403, 404, 409, 500, 502, 503, 504];

/** Os dois papéis que o Mestre pode dar a um membro sem passar a campanha adiante. */
export type PapelDeMembro =
  TipoCampanhaMembroPapelEnum.JOGADOR | TipoCampanhaMembroPapelEnum.ESPECTADOR;

/** Pedidos de campanha. As rotas são as mesmas nas duas versões das regras. */
@Injectable({ providedIn: "root" })
export class CampanhaService {
  private readonly http = inject(HttpClient);
  private readonly rota = `${environment.apiBase}/campanha`;
  private readonly rotaFicha = `${environment.apiBase}/ficha`;
  private readonly naPagina = {
    context: new HttpContext().set(ERROS_TRATADOS_NA_TELA, FALHAS_DA_PAGINA),
  };

  /** As campanhas de quem entrou. A API só devolve as da versão deste site. */
  listar(): Observable<readonly CampanhaResumoDto[]> {
    return this.ler(this.http.get<StandardResponse<CampanhaResumoDto[]>>(
      this.rota, this.naPagina,
    ));
  }

  criar(dto: CampanhaCriarDto): Observable<CampanhaCriadaDto> {
    return this.ler(this.http.post<StandardResponse<CampanhaCriadaDto>>(this.rota, dto));
  }

  /** O código diz sozinho se a entrada é de jogador ou de espectador. */
  entrar(dto: CampanhaEntrarDto): Observable<CampanhaEntradaDto> {
    return this.ler(
      this.http.post<StandardResponse<CampanhaEntradaDto>>(`${this.rota}/entrar`, dto),
    );
  }

  recuperar(id: number): Observable<CampanhaRecuperadaDto> {
    return this.ler(this.http.get<StandardResponse<CampanhaRecuperadaDto>>(
      `${this.rota}/${id}`, this.naPagina,
    ));
  }

  listarMembros(id: number): Observable<readonly CampanhaMembroResumoDto[]> {
    return this.ler(this.http.get<StandardResponse<CampanhaMembroResumoDto[]>>(
      `${this.rota}/${id}/membros`, this.naPagina,
    ));
  }

  /** As fichas da campanha que quem pediu pode abrir, em ordem alfabética. */
  listarAgentes(id: number): Observable<readonly AgenteListado[]> {
    return this.ler(this.http.get<StandardResponse<FichaResumoDto[]>>(this.rotaFicha, {
      ...this.naPagina, params: { campanhaId: id },
    })).pipe(map(montarAgentesListados));
  }

  alterar(id: number, dto: CampanhaAlterarDto): Observable<void> {
    return this.concluir(this.http.put(`${this.rota}/${id}`, dto));
  }

  excluir(id: number): Observable<void> {
    return this.concluir(this.http.delete(`${this.rota}/${id}`));
  }

  /** Troca o código de jogador. O antigo para de valer. */
  trocarConvite(id: number): Observable<CampanhaConviteRegeneradoDto> {
    return this.ler(this.http.post<StandardResponse<CampanhaConviteRegeneradoDto>>(
      `${this.rota}/${id}/convite/regenerar`, {},
    ));
  }

  trocarConviteEspectador(id: number): Observable<CampanhaConviteEspectadorRegeneradoDto> {
    return this.ler(this.http.post<StandardResponse<CampanhaConviteEspectadorRegeneradoDto>>(
      `${this.rota}/${id}/convite-espectador/regenerar`, {},
    ));
  }

  alterarPapel(id: number, usuarioId: number, papel: PapelDeMembro): Observable<void> {
    return this.concluir(
      this.http.patch(`${this.rota}/${id}/membro/${usuarioId}/papel`, { papel }),
    );
  }

  removerMembro(id: number, usuarioId: number): Observable<void> {
    return this.concluir(this.http.delete(`${this.rota}/${id}/membro/${usuarioId}`));
  }

  /** Quem era o Mestre passa a jogador. */
  passarMestre(id: number, novoMestreUsuarioId: number): Observable<void> {
    return this.concluir(
      this.http.post(`${this.rota}/${id}/mestre/transferir`, { novoMestreUsuarioId }),
    );
  }

  /** Põe a ficha numa campanha; `null` a deixa solta. */
  ligarFicha(fichaId: number, campanhaId: number | null): Observable<void> {
    return this.concluir(this.http.put(`${this.rotaFicha}/${fichaId}/campanha`, { campanhaId }));
  }

  /** Quem, além do dono e do Mestre, foi liberado para ver a ficha. */
  listarAcessos(fichaId: number): Observable<readonly FichaAcessoResumoDto[]> {
    return this.ler(this.http.get<StandardResponse<FichaAcessoResumoDto[]>>(
      `${this.rotaFicha}/${fichaId}/acesso`,
    ));
  }

  liberarFicha(fichaId: number, usuarioId: number): Observable<void> {
    return this.concluir(this.http.post(`${this.rotaFicha}/${fichaId}/acesso`, { usuarioId }));
  }

  fecharFicha(fichaId: number, usuarioId: number): Observable<void> {
    return this.concluir(this.http.delete(`${this.rotaFicha}/${fichaId}/acesso/${usuarioId}`));
  }

  private ler<TDados>(pedido: Observable<StandardResponse<TDados>>): Observable<TDados> {
    return pedido.pipe(map((resposta) => resposta.dados as TDados));
  }

  private concluir(pedido: Observable<unknown>): Observable<void> {
    return pedido.pipe(map(() => undefined));
  }
}
