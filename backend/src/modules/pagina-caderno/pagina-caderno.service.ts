import { forwardRef, Inject, Injectable } from '@nestjs/common';
import type {
  BuscaCampanhaDto,
  BuscaCampanhaResultadoDto,
  PaginaCadernoAlterarDto,
  PaginaCadernoCriarDto,
  PaginaCadernoDto,
  PaginaCadernoEsquadraoAlteradaDto,
  PaginaCadernoEsquadraoAlterarDto,
  PaginaCadernoEsquadraoCriarDto,
  PaginaCadernoEsquadraoEstadoDto,
  PaginaCadernoExcluirDto,
  PaginaCadernoInternoRecuperadaDto,
  PaginaCadernoListarDto,
  PaginaCadernoMembroListarDto,
  PaginaCadernoPrivacidadeAlteradaDto,
  PaginaCadernoPrivacidadeAlterarDto,
  PaginaCadernoRecuperarDto,
  PaginaCadernoResumoDto,
} from '@contratados-rpg/shared/dtos/pagina-caderno';
import {
  BuscaCampanhaFonteEnum,
  TipoCampanhaMembroPapelEnum,
  TipoPaginaCadernoEnum,
  TipoQuadroItemEnum,
} from '@contratados-rpg/shared/enums';
import { PaginatedResult } from '@contratados-rpg/shared/interfaces';
import {
  BUSCA_CAMPANHA_LIMITE_MAXIMO,
  BUSCA_CAMPANHA_TERMO_MAXIMO,
  PAGINA_CADERNO_CONTEUDO_MAXIMO,
  PAGINA_CADERNO_TITULO_MAXIMO,
} from '@contratados-rpg/shared/validators';

import {
  BusinessException,
  ResourceConflictException,
  ResourceNotFoundException,
  UnauthorizedAccessException,
} from '../../core/exceptions';
import { CampanhaGateway } from '../../core/gateway/campanha.gateway';
import { TransacaoService } from '../../database/transacao.service';
import type { JwtPayload } from '../../core/sessao/jwt-payload.interface';
import { CalendarioService } from '../calendario/calendario.service';
import { CampanhaRepository } from '../campanha/campanha.repository';
import { CampanhaService } from '../campanha/campanha.service';
import { QuadroPropagacaoService } from '../quadro-propagacao/quadro-propagacao.service';
import { PaginaCadernoRepository } from './pagina-caderno.repository';
import * as Y from 'yjs';

/** Regras de autoria, leitura do mestre, validação e concorrência das páginas de caderno. */
@Injectable()
export class PaginaCadernoService {
  constructor(
    private readonly paginaCadernoRepositorio: PaginaCadernoRepository,
    private readonly campanhaRepositorio: CampanhaRepository,
    private readonly campanhaService: CampanhaService,
    @Inject(forwardRef(() => CampanhaGateway))
    private readonly campanhaGateway: CampanhaGateway,
    @Inject(forwardRef(() => QuadroPropagacaoService))
    private readonly quadroPropagacaoService: QuadroPropagacaoService,
    private readonly transacaoService: TransacaoService,
    private readonly calendarioService: CalendarioService,
  ) {}

  /** Cria a página privada e a prende na zona "Do Caderno" do quadro onde mora. */
  async criarPagina(dto: PaginaCadernoCriarDto, usuarioAtivo: JwtPayload): Promise<PaginaCadernoDto> {
    const pagina = await this.inserirPagina(dto, usuarioAtivo);
    await this.quadroPropagacaoService.prenderPaginaNova(pagina.id, usuarioAtivo.sub);
    return pagina;
  }

  /**
   * Para o "+ Página" do quadro, que escolhe o ponto: cria sem lugar. `compartilhada` decide entre
   * página do esquadrão e privada.
   */
  async criarPaginaSemLugar(
    dto: { readonly campanhaId: number; readonly titulo: string; readonly compartilhada: boolean },
    usuarioAtivo: JwtPayload,
  ): Promise<PaginaCadernoDto> {
    const entrada = { campanhaId: dto.campanhaId, titulo: dto.titulo };
    return dto.compartilhada
      ? (await this.inserirPaginaEsquadrao(entrada, usuarioAtivo)).pagina
      : this.inserirPagina({ ...entrada, conteudoMarkdown: '' }, usuarioAtivo);
  }

  /**
   * "Só eu vejo". Qualquer jogador privatiza uma página do esquadrão e passa a ser o autor; só o
   * autor compartilha a privada, e a do mestre não se compartilha. Pedir o que já é não grava nada.
   */
  async alterarPrivacidade(
    dto: PaginaCadernoPrivacidadeAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<PaginaCadernoPrivacidadeAlteradaDto> {
    const pagina =
      (await this.paginaCadernoRepositorio.recuperarPaginaEsquadrao(dto.id)) ??
      (await this.recuperarPaginaPersistida({ id: dto.id }));
    const papel = await this.recuperarPapelMembro({
      campanhaId: pagina.campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    const ehDoEsquadrao = pagina.tipo === TipoPaginaCadernoEnum.ESQUADRAO;
    if (!ehDoEsquadrao && pagina.usuarioAutorId !== usuarioAtivo.sub) {
      // O mestre lê a privada de um jogador, mas não decide quem a vê.
      if (papel === TipoCampanhaMembroPapelEnum.MESTRE) {
        throw new UnauthorizedAccessException();
      }
      throw new ResourceNotFoundException('Página do caderno');
    }
    if (typeof dto.privado !== 'boolean') {
      throw new BusinessException('Informe se a página é "Só eu vejo"');
    }
    if (dto.privado !== ehDoEsquadrao) {
      return { pagina: this.mapearPagina(pagina, false) };
    }
    if (papel !== TipoCampanhaMembroPapelEnum.JOGADOR) {
      if (ehDoEsquadrao) {
        throw new UnauthorizedAccessException();
      }
      throw new BusinessException('A página do mestre já é só dele');
    }

    if (dto.privado) {
      const privou = await this.paginaCadernoRepositorio.privarPagina({
        id: pagina.id,
        usuarioAutorId: usuarioAtivo.sub,
      });
      this.exigirGravacao(privou);
    } else {
      await this.compartilharComEsquadrao(pagina, dto);
    }

    const alterada = dto.privado
      ? await this.recuperarPaginaPersistida({ id: pagina.id })
      : await this.recuperarPaginaEsquadraoPersistida({ id: pagina.id });
    if (dto.privado) {
      this.campanhaGateway.emitirPaginaEsquadraoExcluida({
        campanhaId: pagina.campanhaId,
        paginaId: pagina.id,
      });
      await this.quadroPropagacaoService.privarPagina(pagina.id, usuarioAtivo.sub);
    } else {
      this.campanhaGateway.emitirPaginaEsquadraoCriada(this.mapearResumo(alterada));
      await this.quadroPropagacaoService.compartilharPagina(pagina.id);
    }
    // Um anexo do calendário para esta página passa a mostrar (ou a bloquear) o título.
    await this.calendarioService.anunciarMudancaDePagina({
      campanhaId: pagina.campanhaId,
      paginaCadernoId: pagina.id,
    });
    return { pagina: this.mapearPagina(alterada, false) };
  }

  /**
   * Valida antes de tocar em qualquer coisa e grava numa transação só: a citação que o fio perde não
   * volta, então um pedido recusado não pode apagá-la.
   */
  private async compartilharComEsquadrao(
    pagina: PaginaCadernoInternoRecuperadaDto,
    dto: PaginaCadernoPrivacidadeAlterarDto,
  ): Promise<void> {
    const updatedDate = this.validarVersao(dto.updatedDate);
    const estadoColaborativo = this.montarEstadoColaborativo(pagina, dto.estado);
    await this.transacaoService.executar(async () => {
      await this.quadroPropagacaoService.limparCitacoesAusentes(pagina.id, pagina.conteudoMarkdown);
      const gravou = await this.paginaCadernoRepositorio.compartilharPagina({
        id: pagina.id,
        updatedDate,
        estadoColaborativo,
      });
      this.exigirGravacao(gravou);
    });
  }

  private exigirGravacao(gravou: boolean): void {
    if (!gravou) {
      throw new ResourceConflictException('A página foi alterada em outra sessão');
    }
  }

  private async inserirPagina(
    dto: PaginaCadernoCriarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<PaginaCadernoDto> {
    const conteudoValidado = this.validarConteudo(dto.titulo, dto.conteudoMarkdown);
    await this.recuperarPapelMembro({ campanhaId: dto.campanhaId, usuarioId: usuarioAtivo.sub });
    const paginaCriada = await this.paginaCadernoRepositorio.criarPagina({
      campanhaId: dto.campanhaId,
      usuarioAutorId: usuarioAtivo.sub,
      ...conteudoValidado,
    });
    return this.mapearPagina(paginaCriada, false);
  }

  async listarPaginas(
    dto: PaginaCadernoListarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<PaginaCadernoResumoDto[]> {
    await this.recuperarPapelMembro({ campanhaId: dto.campanhaId, usuarioId: usuarioAtivo.sub });
    return this.paginaCadernoRepositorio.listarPaginas({
      campanhaId: dto.campanhaId,
      usuarioAutorId: usuarioAtivo.sub,
    });
  }

  async listarPaginasMembro(
    dto: PaginaCadernoMembroListarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<PaginaCadernoResumoDto[]> {
    const papelAtivo = await this.recuperarPapelMembro({
      campanhaId: dto.campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    if (papelAtivo !== TipoCampanhaMembroPapelEnum.MESTRE) {
      throw new UnauthorizedAccessException();
    }

    const papelAlvo = await this.recuperarPapelMembro({
      campanhaId: dto.campanhaId,
      usuarioId: dto.usuarioId,
    });
    if (papelAlvo !== TipoCampanhaMembroPapelEnum.JOGADOR) {
      throw new UnauthorizedAccessException();
    }

    return this.paginaCadernoRepositorio.listarPaginas({
      campanhaId: dto.campanhaId,
      usuarioAutorId: dto.usuarioId,
    });
  }

  async recuperarPagina(
    dto: PaginaCadernoRecuperarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<PaginaCadernoDto> {
    const pagina = await this.recuperarPaginaPersistida(dto);
    const papelAtivo = await this.recuperarPapelMembro({
      campanhaId: pagina.campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    const ehAutor = pagina.usuarioAutorId === usuarioAtivo.sub;
    if (!ehAutor && papelAtivo !== TipoCampanhaMembroPapelEnum.MESTRE) {
      throw new UnauthorizedAccessException();
    }
    return this.mapearPagina(pagina, !ehAutor);
  }

  /**
   * Página que o quadro de investigação pode prender: do esquadrão, para qualquer membro que acessa o
   * caderno; privada, só para o autor e o mestre. O que o usuário não pode ler responde 404.
   */
  async recuperarPaginaDoQuadro(
    dto: PaginaCadernoRecuperarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<PaginaCadernoDto> {
    const pagina =
      (await this.paginaCadernoRepositorio.recuperarPaginaEsquadrao(dto.id)) ??
      (await this.recuperarPaginaPersistida(dto));
    const papelAtivo = await this.recuperarPapelMembro({
      campanhaId: pagina.campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    const ehAutor = pagina.usuarioAutorId === usuarioAtivo.sub;
    if (
      pagina.tipo !== TipoPaginaCadernoEnum.ESQUADRAO &&
      !ehAutor &&
      papelAtivo !== TipoCampanhaMembroPapelEnum.MESTRE
    ) {
      throw new ResourceNotFoundException('Página do caderno');
    }
    return this.mapearPagina(pagina, !ehAutor);
  }

  async alterarPagina(
    dto: PaginaCadernoAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<PaginaCadernoDto> {
    const pagina = await this.recuperarPaginaPersistida({ id: dto.id });
    await this.recuperarPapelMembro({
      campanhaId: pagina.campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    this.validarAutoria(pagina, usuarioAtivo.sub);
    const conteudoValidado = this.validarConteudo(dto.titulo, dto.conteudoMarkdown);
    const updatedDate = this.validarVersao(dto.updatedDate);

    const paginaAlterada = await this.paginaCadernoRepositorio.alterarPagina({
      id: dto.id,
      ...conteudoValidado,
      updatedDate,
    });
    if (!paginaAlterada) {
      throw new ResourceConflictException('A página foi alterada em outra sessão');
    }
    await this.quadroPropagacaoService.anunciarPagina(paginaAlterada.id);
    return this.mapearPagina(paginaAlterada, false);
  }

  async excluirPagina(dto: PaginaCadernoExcluirDto, usuarioAtivo: JwtPayload): Promise<void> {
    const pagina = await this.recuperarPaginaPersistida(dto);
    await this.recuperarPapelMembro({
      campanhaId: pagina.campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    this.validarAutoria(pagina, usuarioAtivo.sub);
    const removerDosQuadros = await this.prepararRemocaoDosQuadros(pagina.id);
    await this.paginaCadernoRepositorio.excluirPagina(dto);
    await removerDosQuadros();
    // O anexo do calendário para uma página apagada some da resposta.
    await this.calendarioService.anunciarMudancaDePagina({
      campanhaId: pagina.campanhaId,
      paginaCadernoId: pagina.id,
    });
  }

  /** Cria a página do esquadrão e a prende na zona "Do Caderno" do quadro dos jogadores. */
  async criarPaginaEsquadrao(
    dto: PaginaCadernoEsquadraoCriarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<PaginaCadernoEsquadraoEstadoDto> {
    const criada = await this.inserirPaginaEsquadrao(dto, usuarioAtivo);
    await this.quadroPropagacaoService.prenderPaginaNova(criada.pagina.id, usuarioAtivo.sub);
    return criada;
  }

  private async inserirPaginaEsquadrao(
    dto: PaginaCadernoEsquadraoCriarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<PaginaCadernoEsquadraoEstadoDto> {
    const conteudoValidado = this.validarConteudo(dto.titulo, '');
    await this.recuperarPapelMembro({ campanhaId: dto.campanhaId, usuarioId: usuarioAtivo.sub });
    const documento = new Y.Doc();
    documento.getText('titulo').insert(0, conteudoValidado.titulo);
    const paginaCriada = await this.paginaCadernoRepositorio.criarPaginaEsquadrao({
      campanhaId: dto.campanhaId,
      ...conteudoValidado,
      estadoColaborativo: Y.encodeStateAsUpdate(documento),
    });
    if (!paginaCriada) {
      throw new ResourceNotFoundException('Campanha');
    }
    const pagina = this.mapearPagina(paginaCriada, false);
    this.campanhaGateway.emitirPaginaEsquadraoCriada(this.mapearResumo(paginaCriada));
    return { pagina, estado: Buffer.from(paginaCriada.estadoColaborativo ?? []).toString('base64') };
  }

  async listarPaginasEsquadrao(
    dto: PaginaCadernoListarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<PaginaCadernoResumoDto[]> {
    await this.recuperarPapelMembro({ campanhaId: dto.campanhaId, usuarioId: usuarioAtivo.sub });
    return this.paginaCadernoRepositorio.listarPaginasEsquadrao(dto.campanhaId);
  }

  async recuperarEstadoPaginaEsquadrao(
    dto: PaginaCadernoRecuperarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<PaginaCadernoEsquadraoEstadoDto> {
    const pagina = await this.recuperarPaginaEsquadraoPersistida(dto);
    await this.recuperarPapelMembro({ campanhaId: pagina.campanhaId, usuarioId: usuarioAtivo.sub });
    return {
      pagina: this.mapearPagina(pagina, false),
      estado: Buffer.from(pagina.estadoColaborativo ?? []).toString('base64'),
    };
  }

  async alterarPaginaEsquadrao(
    dto: PaginaCadernoEsquadraoAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<PaginaCadernoEsquadraoAlteradaDto> {
    const pagina = await this.recuperarPaginaEsquadraoPersistida({ id: dto.id });
    await this.recuperarPapelMembro({ campanhaId: pagina.campanhaId, usuarioId: usuarioAtivo.sub });
    const conteudoValidado = this.validarConteudo(dto.titulo, dto.conteudoMarkdown);
    const atualizacao = this.decodificarAtualizacao(dto.atualizacao);
    const documento = new Y.Doc();
    try {
      Y.applyUpdate(documento, pagina.estadoColaborativo ?? new Uint8Array());
      Y.applyUpdate(documento, atualizacao);
    } catch {
      throw new BusinessException('Atualização colaborativa inválida');
    }
    const estadoColaborativo = Y.encodeStateAsUpdate(documento);
    if (estadoColaborativo.byteLength > 1_000_000) {
      throw new BusinessException('Estado colaborativo excede o limite permitido');
    }
    const paginaAlterada = await this.paginaCadernoRepositorio.alterarPaginaEsquadrao({
      id: dto.id,
      ...conteudoValidado,
      estadoColaborativo,
    });
    if (!paginaAlterada) {
      throw new ResourceNotFoundException('Página do caderno do Esquadrão');
    }
    const evento: PaginaCadernoEsquadraoAlteradaDto = {
      campanhaId: paginaAlterada.campanhaId,
      paginaId: paginaAlterada.id,
      atualizacao: dto.atualizacao,
      pagina: this.mapearResumo(paginaAlterada),
    };
    this.campanhaGateway.emitirPaginaEsquadraoAlterada(evento);
    await this.quadroPropagacaoService.anunciarPagina(paginaAlterada.id);
    return evento;
  }

  async excluirPaginaEsquadrao(dto: PaginaCadernoExcluirDto, usuarioAtivo: JwtPayload): Promise<void> {
    const pagina = await this.recuperarPaginaEsquadraoPersistida(dto);
    const papel = await this.recuperarPapelMembro({
      campanhaId: pagina.campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    if (papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
      throw new UnauthorizedAccessException();
    }
    const removerDosQuadros = await this.prepararRemocaoDosQuadros(pagina.id);
    await this.paginaCadernoRepositorio.excluirPaginaEsquadrao(dto);
    await removerDosQuadros();
    this.campanhaGateway.emitirPaginaEsquadraoExcluida({
      campanhaId: pagina.campanhaId,
      paginaId: pagina.id,
    });
  }

  async buscarCampanha(
    dto: BuscaCampanhaDto,
    usuarioAtivo: JwtPayload,
  ): Promise<PaginatedResult<BuscaCampanhaResultadoDto>> {
    const papelAtivo = await this.recuperarPapelMembro({
      campanhaId: dto.campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    const termo = typeof dto.termo === 'string' ? dto.termo.trim() : '';
    if (termo.length > BUSCA_CAMPANHA_TERMO_MAXIMO) {
      throw new BusinessException(
        `Termo de busca deve ter no máximo ${BUSCA_CAMPANHA_TERMO_MAXIMO} caracteres`,
      );
    }
    const pagina = dto.pagina ?? 1;
    const limite = dto.limite ?? 20;
    if (!Number.isInteger(pagina) || pagina < 1) {
      throw new BusinessException('Página da busca deve ser um inteiro maior que zero');
    }
    if (!Number.isInteger(limite) || limite < 1 || limite > BUSCA_CAMPANHA_LIMITE_MAXIMO) {
      throw new BusinessException(
        `Limite da busca deve estar entre 1 e ${BUSCA_CAMPANHA_LIMITE_MAXIMO}`,
      );
    }

    const fontesPermitidas = this.fontesPermitidas(papelAtivo);
    const fontes = dto.fontes === undefined ? fontesPermitidas : [...dto.fontes];
    const valoresConhecidos = Object.values(BuscaCampanhaFonteEnum) as string[];
    if (fontes.some((fonte) => !valoresConhecidos.includes(fonte))) {
      throw new BusinessException('Fonte de busca inválida');
    }
    if (fontes.some((fonte) => !fontesPermitidas.includes(fonte))) {
      throw new UnauthorizedAccessException('Fonte de busca não permitida');
    }
    if (!termo || fontes.length === 0) {
      return new PaginatedResult({
        itens: [],
        totalItens: 0,
        paginaAtual: pagina,
        totalPaginas: 0,
      });
    }

    return this.paginaCadernoRepositorio.buscarCampanha({
      campanhaId: dto.campanhaId,
      usuarioAtivoId: usuarioAtivo.sub,
      termo,
      fontes,
      pagina,
      limite,
    });
  }

  /** Lê os lugares da página antes de excluí-la; o retorno apaga e avisa os quadros depois. */
  private prepararRemocaoDosQuadros(paginaId: number): Promise<() => Promise<void>> {
    return this.quadroPropagacaoService.prepararRemocaoItem({
      tipoItem: TipoQuadroItemEnum.PAGINA,
      itemId: paginaId,
    });
  }

  private validarConteudo(
    titulo: string,
    conteudoMarkdown: string,
  ): { titulo: string; conteudoMarkdown: string } {
    const tituloNormalizado = titulo.trim();
    if (!tituloNormalizado) {
      throw new BusinessException('Título da página é obrigatório');
    }
    if (tituloNormalizado.length > PAGINA_CADERNO_TITULO_MAXIMO) {
      throw new BusinessException(
        `Título da página deve ter no máximo ${PAGINA_CADERNO_TITULO_MAXIMO} caracteres`,
      );
    }
    if (conteudoMarkdown.length > PAGINA_CADERNO_CONTEUDO_MAXIMO) {
      throw new BusinessException(
        `Conteúdo da página deve ter no máximo ${PAGINA_CADERNO_CONTEUDO_MAXIMO} caracteres`,
      );
    }
    return { titulo: tituloNormalizado, conteudoMarkdown };
  }

  private validarVersao(updatedDate: string | null | undefined): string {
    if (!updatedDate || Number.isNaN(Date.parse(updatedDate))) {
      throw new BusinessException('Versão da página inválida');
    }
    return updatedDate;
  }

  private fontesPermitidas(
    papel: TipoCampanhaMembroPapelEnum,
  ): readonly BuscaCampanhaFonteEnum[] {
    return papel === TipoCampanhaMembroPapelEnum.MESTRE
      ? [
          BuscaCampanhaFonteEnum.MEU_CADERNO,
          BuscaCampanhaFonteEnum.CADERNOS_JOGADORES,
          BuscaCampanhaFonteEnum.CADERNO_ESQUADRAO,
          BuscaCampanhaFonteEnum.FICHAS_CAMPANHA,
        ]
      : [
          BuscaCampanhaFonteEnum.MEU_CADERNO,
          BuscaCampanhaFonteEnum.CADERNO_ESQUADRAO,
          BuscaCampanhaFonteEnum.MINHAS_FICHAS,
        ];
  }

  /**
   * Resolve o papel do requisitante na campanha — gate único reusado por todo método deste
   * service (criação, listagem, leitura, alteração e exclusão de página, caderno do Esquadrão e
   * busca). **m8-02**: `ESPECTADOR` é sempre rejeitado, mesmo sendo membro — o caderno é conteúdo
   * de jogo, fora do escopo do papel (decisão de produto #4 de `m8-espectadores-campanha`), e
   * centralizar aqui evita repetir a checagem em cada um dos métodos públicos.
   */
  private async recuperarPapelMembro(dto: {
    readonly campanhaId: number;
    readonly usuarioId: number;
  }): Promise<TipoCampanhaMembroPapelEnum> {
    const membro = await this.campanhaRepositorio.recuperarMembro(dto);
    if (!membro || this.campanhaService.ehEspectador(membro.papel)) {
      throw new UnauthorizedAccessException();
    }
    return membro.papel;
  }

  private async recuperarPaginaPersistida(
    dto: PaginaCadernoRecuperarDto,
  ): Promise<PaginaCadernoInternoRecuperadaDto> {
    const pagina = await this.paginaCadernoRepositorio.recuperarPagina(dto);
    if (!pagina) {
      throw new ResourceNotFoundException('Página do caderno');
    }
    return pagina;
  }

  private async recuperarPaginaEsquadraoPersistida(
    dto: PaginaCadernoRecuperarDto,
  ): Promise<PaginaCadernoInternoRecuperadaDto> {
    const pagina = await this.paginaCadernoRepositorio.recuperarPaginaEsquadrao(dto.id);
    if (!pagina) {
      throw new ResourceNotFoundException('Página do caderno do Esquadrão');
    }
    return pagina;
  }

  /**
   * Documento Yjs de uma privada que vai ao esquadrão. O texto vive no fragmento que só o editor
   * sabe montar, então o cliente o envia; sem ele, uma página com texto chegaria vazia.
   */
  private montarEstadoColaborativo(
    pagina: PaginaCadernoInternoRecuperadaDto,
    estado: string | null | undefined,
  ): Uint8Array {
    const documento = new Y.Doc();
    if (estado) {
      const atualizacao = this.decodificarAtualizacao(estado);
      try {
        Y.applyUpdate(documento, atualizacao);
      } catch {
        throw new BusinessException('Atualização colaborativa inválida');
      }
    }
    if (pagina.conteudoMarkdown.trim() && documento.getXmlFragment('prosemirror').length === 0) {
      throw new BusinessException('Falta o texto da página para compartilhá-la');
    }
    const titulo = documento.getText('titulo');
    titulo.delete(0, titulo.length);
    titulo.insert(0, pagina.titulo);
    return Y.encodeStateAsUpdate(documento);
  }

  private decodificarAtualizacao(valor: string): Uint8Array {
    if (!valor || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(valor)) {
      throw new BusinessException('Atualização colaborativa inválida');
    }
    const atualizacao = Buffer.from(valor, 'base64');
    if (atualizacao.byteLength === 0 || atualizacao.byteLength > 1_000_000) {
      throw new BusinessException('Atualização colaborativa inválida');
    }
    return atualizacao;
  }

  private validarAutoria(pagina: PaginaCadernoInternoRecuperadaDto, usuarioAtivoId: number): void {
    if (pagina.usuarioAutorId !== usuarioAtivoId) {
      throw new UnauthorizedAccessException();
    }
  }

  private mapearPagina(
    pagina: PaginaCadernoInternoRecuperadaDto,
    somenteLeitura: boolean,
  ): PaginaCadernoDto {
    return {
      id: pagina.id,
      campanhaId: pagina.campanhaId,
      usuarioAutorId: pagina.usuarioAutorId,
      autorNome: pagina.autorNome,
      tipo: pagina.tipo,
      titulo: pagina.titulo,
      conteudoMarkdown: pagina.conteudoMarkdown,
      somenteLeitura,
      createdDate: pagina.createdDate,
      updatedDate: pagina.updatedDate,
    };
  }

  private mapearResumo(pagina: PaginaCadernoInternoRecuperadaDto): PaginaCadernoResumoDto {
    return {
      id: pagina.id,
      campanhaId: pagina.campanhaId,
      usuarioAutorId: pagina.usuarioAutorId,
      autorNome: pagina.autorNome,
      tipo: pagina.tipo,
      titulo: pagina.titulo,
      updatedDate: pagina.updatedDate,
    };
  }
}
