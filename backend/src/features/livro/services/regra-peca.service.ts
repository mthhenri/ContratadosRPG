import { randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import type {
    LivroBloquearDto,
    LivroCodigoRecuperarDto,
    LivroPecaDto,
    LivroResumoDto,
    RegraPecaAlteradaDto,
    RegraPecaAncoraAntigaInternoCriarDto,
    RegraPecaAncoraDerivarDto,
    RegraPecaAncoraInicialAtribuirDto,
    RegraPecaAncoraInicialGravarDto,
    RegraPecaAncoraInternoAlterarDto,
    RegraPecaAncorasAntigasListarDto,
    RegraPecaArvoreItemDto,
    RegraPecaArvoreListarDto,
    RegraPecaCopiarDto,
    RegraPecaCriadaDto,
    RegraPecaCriarDto,
    RegraPecaDadosAlterarDto,
    RegraPecaDadosInternoAlterarDto,
    RegraPecaDoLivroRecuperarDto,
    RegraPecaDuplicadaDto,
    RegraPecaDuplicarDto,
    RegraPecaEsqueletoDto,
    RegraPecaExcluidaDto,
    RegraPecaExcluirDto,
    RegraPecaFilhasCriarDto,
    RegraPecaInternoCriarDto,
    RegraPecaMovidaDto,
    RegraPecaNomeAlteradaDto,
    RegraPecaNomeAlterarDto,
    RegraPecaOrdemInternoAlterarDto,
    RegraPecaPorCodigoRecuperarDto,
    RegraPecaPosicaoAlterarDto,
    RegraPecaPosicaoInternoAlterarDto,
    RegraPecaRecuperadaDto,
    RegraPecaRecuperarDto,
    RegraPecaRemoverDto,
    RegraPecaRestauradaDto,
    RegraPecaRestaurarDto,
    RegraPecaRestaurarInternoDto,
} from "@contratados-rpg/shared/dtos/livro";
import { LivroPendenciaCodigoEnum, TipoRegraPecaEnum, TipoUsuarioEnum } from "@contratados-rpg/shared/enums";
import {
    campoNomeDaPeca,
    criarEsqueletoPeca,
    derivarAncoraUnica,
    LIVRO_FILHOS_PERMITIDOS,
    LIVRO_RAIZ_PERMITIDA,
    validarArvoreLivro,
} from "@contratados-rpg/shared/livro";
import {
    BusinessException,
    ResourceConflictException,
    ResourceNotFoundException,
    UnauthorizedAccessException,
} from "../../../core/exceptions";
import { TransactionService } from "../../../database/transaction.service";
import { Transactional } from "../../../database/transactional.decorator";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { LivroRepository } from "../repositories/livro.repository";
import { RegraPecaRepository } from "../repositories/regra-peca.repository";

/** Códigos de pendência que tornam um `dados` inaceitável já na edição (o resto é trabalho por terminar). */
const PENDENCIAS_QUE_RECUSAM_EDICAO: readonly LivroPendenciaCodigoEnum[] = [
    LivroPendenciaCodigoEnum.DADOS_INVALIDOS,
    LivroPendenciaCodigoEnum.LINK_SEM_IDENTIFICADOR,
];

/** Maior valor de uma coluna `integer`; acima disso o banco recusaria com erro 500. */
const INTEIRO_MAXIMO = 2_147_483_647;

/** Teto de peças num esqueleto enviado de uma vez (o maior esqueleto real tem 2). */
const ESQUELETO_MAXIMO_DE_PECAS = 20;

/** Tipos cuja âncora vira link na leitura: ganham uma sozinhos quando recebem o primeiro nome. */
const TIPOS_COM_ANCORA_AUTOMATICA: readonly TipoRegraPecaEnum[] = [
    TipoRegraPecaEnum.SECAO,
    TipoRegraPecaEnum.CLASSE,
    TipoRegraPecaEnum.SUBCLASSE,
];

const CONFLITO_DE_REVISAO =
    "A peça foi alterada por outra pessoa ou em outra aba. Recarregue a peça antes de continuar.";
const PAI_MUDOU_NA_CRIACAO = "Não foi possível criar a peça: o pai mudou.";
const PAI_MUDOU_NA_COPIA = "Não foi possível criar a cópia: o pai mudou.";
const POSICAO_INVALIDA = "A posição precisa ser um número inteiro a partir de 0.";
const RAIZ_DO_LIVRO = "a raiz do livro";
const LIVRO = "Livro";
const PECA = "Peça";
const PECA_DE_DESTINO = "Peça de destino";
const ACAO_DUPLICAR = "duplicada";
const ACAO_EXCLUIR = "excluída";
const CODIGO_DE_UNICIDADE_VIOLADA = "23505";

/** A peça da árvore com este id, quando existe. */
function acharPeca(
    arvore: readonly RegraPecaArvoreItemDto[],
    id: number | null,
): RegraPecaArvoreItemDto | undefined {
    for (const peca of arvore) {
        if (peca.id === id) {
            return peca;
        }
    }

    return undefined;
}

/** As peças da árvore com um destes ids, na ordem da árvore. */
function recortarPorIds(
    arvore: readonly RegraPecaArvoreItemDto[],
    ids: ReadonlySet<number>,
): RegraPecaArvoreItemDto[] {
    const pecas: RegraPecaArvoreItemDto[] = [];

    for (const peca of arvore) {
        if (ids.has(peca.id)) {
            pecas.push(peca);
        }
    }

    return pecas;
}

function compararOrdem(primeira: RegraPecaArvoreItemDto, segunda: RegraPecaArvoreItemDto): number {
    const ordem = primeira.ordem - segunda.ordem || primeira.id - segunda.id;

    return ordem;
}

/** As irmãs de um pai (`null` = raiz), na ordem em que a árvore as mostra. */
function irmasOrdenadas(
    arvore: readonly RegraPecaArvoreItemDto[],
    pecaPaiId: number | null,
): RegraPecaArvoreItemDto[] {
    const irmas: RegraPecaArvoreItemDto[] = [];

    for (const peca of arvore) {
        if (peca.pecaPaiId === pecaPaiId) {
            irmas.push(peca);
        }
    }

    irmas.sort(compararOrdem);

    return irmas;
}

/** `true` quando `candidata` é a própria `pecaId` ou está abaixo dela. */
function ehDescendenteOuIgual(
    arvore: readonly RegraPecaArvoreItemDto[],
    candidata: number | null,
    pecaId: number,
): boolean {
    // O pai de cada peça.
    const paiPorId = new Map<number, number | null>();

    for (const peca of arvore) {
        paiPorId.set(peca.id, peca.pecaPaiId);
    }

    // Sobe de pai em pai a partir da candidata.
    for (let atual = candidata; atual !== null; atual = paiPorId.get(atual) ?? null) {
        if (atual === pecaId) {
            return true;
        }
    }

    return false;
}

/** A peça e tudo o que está abaixo dela. Parte da raiz: não depende de o id do pai ser menor. */
function subarvoreDe(arvore: readonly RegraPecaArvoreItemDto[], pecaId: number): RegraPecaArvoreItemDto[] {
    // As filhas de cada pai.
    const filhasPorPai = new Map<number, number[]>();

    for (const peca of arvore) {
        if (peca.pecaPaiId !== null) {
            const filhas = filhasPorPai.get(peca.pecaPaiId) ?? [];

            filhas.push(peca.id);
            filhasPorPai.set(peca.pecaPaiId, filhas);
        }
    }

    // Desce a partir da peça, juntando os ids.
    const ids = new Set<number>();
    const pendentes = [pecaId];

    for (let atual = pendentes.pop(); atual !== undefined; atual = pendentes.pop()) {
        ids.add(atual);

        for (const filha of filhasPorPai.get(atual) ?? []) {
            pendentes.push(filha);
        }
    }

    // As peças desses ids.
    const subarvore = recortarPorIds(arvore, ids);

    return subarvore;
}

/**
 * Os filhos de um ROTEIRO são fatiados por contagem fixa (introdução/conclusão): criar, mover, duplicar ou
 * excluir um deles descolocaria as fatias, e a Oficina só estrutura roteiros quando ajustar essas contagens.
 */
function exigirPaiSemQuantidades(pai: RegraPecaArvoreItemDto | null | undefined, acao: string): void {
    if (pai?.tipo === TipoRegraPecaEnum.ROTEIRO) {
        throw new BusinessException(
            `Ainda não dá para ${acao} um roteiro: a introdução e a conclusão dele dependem da posição.`,
        );
    }
}

function ehHabilidadeInicial(tipo: TipoRegraPecaEnum, dados: LivroPecaDto["dados"]): boolean {
    const inicial = tipo === TipoRegraPecaEnum.HABILIDADE && (dados as { inicial?: boolean }).inicial === true;

    return inicial;
}

/** Peça que o livro exige existir uma vez (habilidade inicial) e filha de roteiro não se mexe sozinha. */
function exigirPecaAvulsa(
    arvore: readonly RegraPecaArvoreItemDto[],
    peca: RegraPecaArvoreItemDto,
    acao: string,
): void {
    // Não se mexe em filha de roteiro.
    const pai = acharPeca(arvore, peca.pecaPaiId);

    const verbo = acao === ACAO_EXCLUIR ? "excluir" : "duplicar";

    exigirPaiSemQuantidades(pai, `${verbo} peças de`);

    // Nem na habilidade inicial.
    if (ehHabilidadeInicial(peca.tipo, peca.dados)) {
        throw new BusinessException(
            `A habilidade inicial não pode ser ${acao}: o arquétipo ou a subclasse depende dela.`,
        );
    }
}

/**
 * Recusa (400) um `dados` sem a forma do tipo; campo vazio é pendência, não erro.
 *
 * A peça é validada sozinha, mas o validador também confere o conjunto de filhos (arquétipo e
 * subclasse exigem uma habilidade inicial). Os filhos de referência do esqueleto do tipo
 * mantêm essa regra fora desta checagem: o conjunto real é conferido onde os filhos existem
 * (`exigirHabilidadeInicial` na criação; filhos já gravados na edição dos dados).
 */
function exigirDadosValidos(tipo: TipoRegraPecaEnum, dados: LivroPecaDto["dados"]): void {
    // Os filhos de referência do tipo.
    const filhosDeReferencia: LivroPecaDto[] = [];

    for (const [ordem, filho] of criarEsqueletoPeca(tipo).filhos.entries()) {
        const sufixo = String(ordem + 1).padStart(12, "0");

        const referencia: LivroPecaDto = {
            identificador: `00000000-0000-4000-8000-${sufixo}`,
            ancora: null,
            tipo: filho.tipo,
            ordem: ordem,
            dados: filho.dados,
            filhos: [],
        };

        filhosDeReferencia.push(referencia);
    }

    // A peça montada como o validador a espera.
    const candidata: LivroPecaDto = {
        identificador: "00000000-0000-4000-8000-000000000000",
        ancora: null,
        tipo: tipo,
        ordem: 0,
        dados: dados,
        filhos: filhosDeReferencia,
    };

    const arvore: Parameters<typeof validarArvoreLivro>[0] = {
        pecas: [candidata],
        modo: "trabalho",
    };

    // Só as pendências que tornam o dado inaceitável recusam.
    const recusadas: string[] = [];

    for (const pendencia of validarArvoreLivro(arvore)) {
        if (PENDENCIAS_QUE_RECUSAM_EDICAO.includes(pendencia.codigo)) {
            recusadas.push(pendencia.mensagem);
        }
    }

    if (recusadas.length > 0) {
        throw new BusinessException("Os dados enviados não têm a forma de uma peça deste tipo.", recusadas);
    }
}

/** Arquétipo e subclasse não existem sem a habilidade inicial: sem ela a projeção do livro quebra. */
function exigirHabilidadeInicial(tipo: TipoRegraPecaEnum, filhos: readonly RegraPecaEsqueletoDto[]): void {
    if (tipo !== TipoRegraPecaEnum.ARQUETIPO && tipo !== TipoRegraPecaEnum.SUBCLASSE) {
        return;
    }

    // O que não é lista é recusado por `conferirEsqueleto`.
    const recebidos: unknown = filhos;

    if (!Array.isArray(recebidos)) {
        return;
    }

    let iniciais = 0;

    for (const filho of filhos) {
        if (ehHabilidadeInicial(filho.tipo, filho.dados)) {
            iniciais += 1;
        }
    }

    if (iniciais !== 1) {
        throw new BusinessException(`${tipo} precisa nascer com exatamente uma habilidade inicial.`);
    }
}

/** Confere um nível do esqueleto e os de baixo; devolve quantas peças já passaram. */
function conferirEsqueleto(tipoPai: TipoRegraPecaEnum, filhos: unknown, totalAntes: number): number {
    if (!Array.isArray(filhos)) {
        throw new BusinessException("Os filhos do esqueleto precisam ser uma lista.");
    }

    let total = totalAntes;

    for (const filho of filhos as readonly RegraPecaEsqueletoDto[]) {
        total += 1;

        if (total > ESQUELETO_MAXIMO_DE_PECAS) {
            throw new BusinessException("O esqueleto tem peças demais.");
        }

        if (!LIVRO_FILHOS_PERMITIDOS[tipoPai]?.includes(filho.tipo)) {
            throw new BusinessException(`${filho.tipo} não pode ficar dentro de ${tipoPai}.`);
        }

        exigirDadosValidos(filho.tipo, filho.dados);
        exigirHabilidadeInicial(filho.tipo, filho.filhos ?? []);

        total = conferirEsqueleto(filho.tipo, filho.filhos ?? [], total);
    }

    return total;
}

/** Esqueleto enviado pelo cliente: cada filho cabe no pai, tem a forma do tipo e o total é limitado. */
function exigirEsqueletoValido(tipoPai: TipoRegraPecaEnum, filhos: readonly RegraPecaEsqueletoDto[]): void {
    exigirHabilidadeInicial(tipoPai, filhos);
    conferirEsqueleto(tipoPai, filhos, 0);
}

function exigirRevisao(revisao: unknown): void {
    if (!Number.isInteger(revisao) || (revisao as number) < 1 || (revisao as number) > INTEIRO_MAXIMO) {
        throw new BusinessException("Informe a revisão da peça que você leu.");
    }
}

function exigirIndice(indice: number): void {
    if (!Number.isInteger(indice) || indice < 0 || indice > INTEIRO_MAXIMO) {
        throw new BusinessException(POSICAO_INVALIDA);
    }
}

/**
 * Edição da cópia de trabalho dos livros (m11-06): alterar `dados`, mover, duplicar, excluir e
 * restaurar peças, só `ADMIN`. Toda alteração de peça existente carrega a `revisao` que o cliente
 * leu (trava otimista): revisão defasada é conflito (409), nunca sobrescrita. O SQL é dos
 * repositórios; aqui ficam permissão, aninhamento, validação do `dados` e orquestração.
 */
@Injectable()
export class RegraPecaService {
    constructor(
        private readonly livroRepository: LivroRepository,
        private readonly regraPecaRepository: RegraPecaRepository,
        private readonly transactionService: TransactionService,
    ) {}

    /** Cópia de trabalho do livro, em lista plana (a Oficina monta o aninhamento). */
    async listarArvore(dto: LivroCodigoRecuperarDto, usuarioAtivo: JwtPayload): Promise<RegraPecaArvoreItemDto[]> {
        // Só o administrador lê a cópia de trabalho.
        this.exigirAdmin(usuarioAtivo);

        // O livro, que tem de existir.
        const livro = await this.recuperarLivroExistente(dto);

        // A árvore dele.
        const regraPecaArvoreListarDto: RegraPecaArvoreListarDto = {
            livroId: livro.id,
        };

        const arvore = await this.regraPecaRepository.listarArvore(regraPecaArvoreListarDto);

        return arvore;
    }

    async recuperarPeca(
        dto: RegraPecaPorCodigoRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<RegraPecaRecuperadaDto> {
        // Só o administrador lê a peça.
        this.exigirAdmin(usuarioAtivo);

        // O livro, que tem de existir.
        const livroCodigoRecuperarDto: LivroCodigoRecuperarDto = {
            codigo: dto.codigo,
        };

        const livro = await this.recuperarLivroExistente(livroCodigoRecuperarDto);

        // A peça, que tem de ser deste livro.
        const regraPecaDoLivroRecuperarDto: RegraPecaDoLivroRecuperarDto = {
            id: dto.id,
            livroId: livro.id,
        };

        const peca = await this.recuperarPecaDoLivro(regraPecaDoLivroRecuperarDto);

        return peca;
    }

    async alterarDados(dto: RegraPecaDadosAlterarDto, usuarioAtivo: JwtPayload): Promise<RegraPecaAlteradaDto> {
        // Só o administrador edita, dizendo a revisão que leu.
        this.exigirAdmin(usuarioAtivo);
        exigirRevisao(dto.revisao);

        // O livro e a peça, que têm de existir.
        const livroCodigoRecuperarDto: LivroCodigoRecuperarDto = {
            codigo: dto.codigo,
        };

        const livro = await this.recuperarLivroExistente(livroCodigoRecuperarDto);

        const regraPecaDoLivroRecuperarDto: RegraPecaDoLivroRecuperarDto = {
            id: dto.id,
            livroId: livro.id,
        };

        const peca = await this.recuperarPecaDoLivro(regraPecaDoLivroRecuperarDto);

        // O dado novo tem a forma do tipo.
        exigirDadosValidos(peca.tipo, dto.dados);

        // A gravação, recusada se a revisão estiver defasada.
        const regraPecaDadosAlterarDto: RegraPecaDadosInternoAlterarDto = {
            id: dto.id,
            dados: dto.dados,
            revisao: dto.revisao,
        };

        const alterada = await this.regraPecaRepository.alterarDados(regraPecaDadosAlterarDto);

        if (!alterada) {
            throw new ResourceConflictException(CONFLITO_DE_REVISAO);
        }

        // No primeiro nome, a peça ganha a âncora.
        const regraPecaAncoraInicialAtribuirDto: RegraPecaAncoraInicialAtribuirDto = {
            livroId: livro.id,
            peca: alterada,
        };

        const comAncora = await this.atribuirAncoraInicial(regraPecaAncoraInicialAtribuirDto);

        // A peça como ficou.
        const regraPecaAlteradaDto: RegraPecaAlteradaDto = {
            peca: comAncora ?? alterada,
        };

        return regraPecaAlteradaDto;
    }

    /**
     * Cria uma peça (sem âncora) na posição pedida, deslocando as irmãs seguintes. O `dados` precisa ter
     * a forma do tipo, e o tipo precisa caber no pai (mesma tabela da Oficina: `LIVRO_FILHOS_PERMITIDOS`).
     * Os `filhos` do esqueleto (ex.: a habilidade inicial do arquétipo) nascem na mesma transação: ou a
     * peça e todas as filhas existem, ou nenhuma.
     */
    @Transactional()
    async criar(dto: RegraPecaCriarDto, usuarioAtivo: JwtPayload): Promise<RegraPecaCriadaDto> {
        // Só o administrador cria, numa posição válida.
        this.exigirAdmin(usuarioAtivo);
        exigirIndice(dto.indice);

        // O livro, que tem de existir.
        const livroCodigoRecuperarDto: LivroCodigoRecuperarDto = {
            codigo: dto.codigo,
        };

        const livro = await this.recuperarLivroExistente(livroCodigoRecuperarDto);

        // Segura o livro contra edições ao mesmo tempo.
        const livroBloquearDto: LivroBloquearDto = {
            livroId: livro.id,
        };

        await this.livroRepository.bloquearLivro(livroBloquearDto);

        // A árvore como está.
        const regraPecaArvoreListarDto: RegraPecaArvoreListarDto = {
            livroId: livro.id,
        };

        const arvore = await this.regraPecaRepository.listarArvore(regraPecaArvoreListarDto);

        // O pai existe e aceita o tipo.
        const pai = dto.pecaPaiId === null ? null : acharPeca(arvore, dto.pecaPaiId);

        if (pai === undefined) {
            throw new ResourceNotFoundException(PECA_DE_DESTINO);
        }

        const permitidos = pai === null ? LIVRO_RAIZ_PERMITIDA : LIVRO_FILHOS_PERMITIDOS[pai.tipo];

        if (!permitidos.includes(dto.tipo)) {
            throw new BusinessException(`${dto.tipo} não pode ficar dentro de ${pai?.tipo ?? RAIZ_DO_LIVRO}.`);
        }

        // O pai aceita filha nova, e o dado e o esqueleto têm a forma certa.
        exigirPaiSemQuantidades(pai, "criar peças em");
        exigirDadosValidos(dto.tipo, dto.dados);
        exigirEsqueletoValido(dto.tipo, dto.filhos ?? []);

        // As irmãs dali em diante descem uma posição.
        const irmas = irmasOrdenadas(arvore, dto.pecaPaiId);
        const indice = Math.min(dto.indice, irmas.length);
        const alteradas = new Set<number>();

        for (const [posicao, irma] of irmas.entries()) {
            const ordemNova = posicao >= indice ? posicao + 1 : posicao;

            if (irma.ordem !== ordemNova) {
                const regraPecaOrdemAlterarDto: RegraPecaOrdemInternoAlterarDto = {
                    id: irma.id,
                    ordem: ordemNova,
                };

                await this.regraPecaRepository.alterarOrdem(regraPecaOrdemAlterarDto);
                alteradas.add(irma.id);
            }
        }

        // A peça nova.
        const regraPecaCriarDto: RegraPecaInternoCriarDto = {
            livroId: livro.id,
            pecaPaiId: dto.pecaPaiId,
            tipo: dto.tipo,
            identificador: randomUUID(),
            ancora: null,
            ordem: indice,
            dados: dto.dados,
        };

        const criada = await this.regraPecaRepository.criarPeca(regraPecaCriarDto);

        if (!criada) {
            throw new ResourceConflictException(PAI_MUDOU_NA_CRIACAO);
        }

        // As filhas do esqueleto.
        const regraPecaFilhasCriarDto: RegraPecaFilhasCriarDto = {
            livroId: livro.id,
            pecaPaiId: criada.id,
            filhos: dto.filhos ?? [],
        };

        const filhasCriadas = new Set(await this.criarFilhas(regraPecaFilhasCriarDto));

        // O que mudou, relido do banco.
        const atual = await this.regraPecaRepository.listarArvore(regraPecaArvoreListarDto);

        const pecas = recortarPorIds(atual, alteradas);
        const filhas = recortarPorIds(atual, filhasCriadas);

        const regraPecaCriadaDto: RegraPecaCriadaDto = {
            peca: criada,
            pecas: pecas,
            filhas: filhas,
        };

        return regraPecaCriadaDto;
    }

    /**
     * Renomeia a peça: grava o nome (ou título) novo e deriva dele a âncora nova, que não pode colidir com
     * nenhuma âncora atual nem antiga de outra peça do livro. A âncora que ela deixa fica registrada, e os
     * links e URLs antigos continuam resolvendo (a leitura herdada da `m11-04` usa `ancorasAntigas`).
     */
    @Transactional()
    async alterarNome(dto: RegraPecaNomeAlterarDto, usuarioAtivo: JwtPayload): Promise<RegraPecaNomeAlteradaDto> {
        // Só o administrador renomeia, dizendo a revisão que leu.
        this.exigirAdmin(usuarioAtivo);
        exigirRevisao(dto.revisao);

        // O nome informado.
        const nome = typeof dto.nome === "string" ? dto.nome.trim() : "";

        if (!nome || nome.length > 200) {
            throw new BusinessException("Informe um nome de até 200 caracteres.");
        }

        // O livro, que tem de existir, segurado contra edições ao mesmo tempo.
        const livroCodigoRecuperarDto: LivroCodigoRecuperarDto = {
            codigo: dto.codigo,
        };

        const livro = await this.recuperarLivroExistente(livroCodigoRecuperarDto);

        const livroBloquearDto: LivroBloquearDto = {
            livroId: livro.id,
        };

        await this.livroRepository.bloquearLivro(livroBloquearDto);

        // A peça, que tem de ter nome e estar na revisão lida.
        const regraPecaDoLivroRecuperarDto: RegraPecaDoLivroRecuperarDto = {
            id: dto.id,
            livroId: livro.id,
        };

        const peca = await this.recuperarPecaDoLivro(regraPecaDoLivroRecuperarDto);

        const campo = campoNomeDaPeca(peca.tipo);

        if (campo === null) {
            throw new BusinessException("Este tipo de peça não tem nome para renomear.");
        }

        if (peca.revisao !== dto.revisao) {
            throw new ResourceConflictException(CONFLITO_DE_REVISAO);
        }

        // A âncora que o nome novo dá.
        const regraPecaAncoraDerivarDto: RegraPecaAncoraDerivarDto = {
            livroId: livro.id,
            pecaId: peca.id,
            nome: nome,
        };

        const ancoraNova = await this.derivarAncoraDisponivel(regraPecaAncoraDerivarDto);

        // O nome gravado nos dados.
        const dadosNovos: Record<string, unknown> = {};

        Object.assign(dadosNovos, peca.dados);
        dadosNovos[campo] = nome;

        const regraPecaDadosAlterarDto: RegraPecaDadosInternoAlterarDto = {
            id: peca.id,
            dados: dadosNovos as unknown as LivroPecaDto["dados"],
            revisao: peca.revisao,
        };

        const comNome = await this.regraPecaRepository.alterarDados(regraPecaDadosAlterarDto);

        if (!comNome) {
            throw new ResourceConflictException(CONFLITO_DE_REVISAO);
        }

        // Âncora igual: nada mais a trocar.
        if (comNome.ancora === ancoraNova) {
            const semTrocaDeAncora: RegraPecaNomeAlteradaDto = {
                peca: comNome,
                ancoraAntiga: null,
            };

            return semTrocaDeAncora;
        }

        // A âncora nova.
        const regraPecaAncoraAlterarDto: RegraPecaAncoraInternoAlterarDto = {
            id: peca.id,
            ancora: ancoraNova,
            revisao: comNome.revisao,
        };

        const comAncora = await this.regraPecaRepository.alterarAncora(regraPecaAncoraAlterarDto);

        if (!comAncora) {
            throw new ResourceConflictException(CONFLITO_DE_REVISAO);
        }

        // A que saiu fica registrada, para os links antigos.
        if (peca.ancora) {
            const regraPecaAncoraAntigaCriarDto: RegraPecaAncoraAntigaInternoCriarDto = {
                regraPecaId: peca.id,
                ancora: peca.ancora,
            };

            await this.regraPecaRepository.criarAncoraAntiga(regraPecaAncoraAntigaCriarDto);
        }

        // A peça como ficou e a âncora deixada.
        const regraPecaNomeAlteradaDto: RegraPecaNomeAlteradaDto = {
            peca: comAncora,
            ancoraAntiga: peca.ancora,
        };

        return regraPecaNomeAlteradaDto;
    }

    /** Move a peça e reajusta a `ordem` das irmãs do pai de destino, tudo numa transação. */
    @Transactional()
    async alterarPosicao(dto: RegraPecaPosicaoAlterarDto, usuarioAtivo: JwtPayload): Promise<RegraPecaMovidaDto> {
        // Só o administrador move, com revisão e posição válidas.
        this.exigirAdmin(usuarioAtivo);
        exigirRevisao(dto.revisao);
        exigirIndice(dto.indice);

        // O livro, que tem de existir, segurado contra edições ao mesmo tempo.
        const livroCodigoRecuperarDto: LivroCodigoRecuperarDto = {
            codigo: dto.codigo,
        };

        const livro = await this.recuperarLivroExistente(livroCodigoRecuperarDto);

        const livroBloquearDto: LivroBloquearDto = {
            livroId: livro.id,
        };

        await this.livroRepository.bloquearLivro(livroBloquearDto);

        // A árvore como está.
        const regraPecaArvoreListarDto: RegraPecaArvoreListarDto = {
            livroId: livro.id,
        };

        const arvore = await this.regraPecaRepository.listarArvore(regraPecaArvoreListarDto);

        // A peça e o destino existem.
        const peca = acharPeca(arvore, dto.id);

        if (!peca) {
            throw new ResourceNotFoundException(PECA);
        }

        const novoPai = dto.pecaPaiId === null ? null : acharPeca(arvore, dto.pecaPaiId);

        if (novoPai === undefined) {
            throw new ResourceNotFoundException(PECA_DE_DESTINO);
        }

        // O destino aceita o tipo, e nenhum dos lados é roteiro.
        const permitidos = novoPai === null ? LIVRO_RAIZ_PERMITIDA : LIVRO_FILHOS_PERMITIDOS[novoPai.tipo];

        if (!permitidos.includes(peca.tipo)) {
            throw new BusinessException(`${peca.tipo} não pode ficar dentro de ${novoPai?.tipo ?? RAIZ_DO_LIVRO}.`);
        }

        const paiAtual = acharPeca(arvore, peca.pecaPaiId);

        exigirPaiSemQuantidades(paiAtual, "mover peças de");
        exigirPaiSemQuantidades(novoPai, "mover peças para");

        // A peça não entra em si mesma.
        if (ehDescendenteOuIgual(arvore, dto.pecaPaiId, peca.id)) {
            throw new BusinessException("Uma peça não pode ser movida para dentro dela mesma.");
        }

        // As irmãs do destino, sem a movida.
        const irmas: RegraPecaArvoreItemDto[] = [];

        for (const irma of irmasOrdenadas(arvore, dto.pecaPaiId)) {
            if (irma.id !== peca.id) {
                irmas.push(irma);
            }
        }

        const indice = Math.min(dto.indice, irmas.length);

        // A peça vai para o lugar novo, se a revisão ainda for a lida.
        const regraPecaPosicaoAlterarDto: RegraPecaPosicaoInternoAlterarDto = {
            id: peca.id,
            pecaPaiId: dto.pecaPaiId,
            ordem: indice,
            revisao: dto.revisao,
        };

        const movida = await this.regraPecaRepository.alterarPosicao(regraPecaPosicaoAlterarDto);

        if (!movida) {
            throw new ResourceConflictException(CONFLITO_DE_REVISAO);
        }

        // As irmãs são renumeradas em volta dela.
        const alteradas = new Set<number>([peca.id]);
        const seguintes = irmas.slice();

        seguintes.splice(indice, 0, peca);

        for (const [posicao, irma] of seguintes.entries()) {
            if (irma.id === peca.id || irma.ordem === posicao) {
                continue;
            }

            const regraPecaOrdemAlterarDto: RegraPecaOrdemInternoAlterarDto = {
                id: irma.id,
                ordem: posicao,
            };

            await this.regraPecaRepository.alterarOrdem(regraPecaOrdemAlterarDto);
            alteradas.add(irma.id);
        }

        // O que mudou, relido do banco.
        const atual = await this.regraPecaRepository.listarArvore(regraPecaArvoreListarDto);

        const pecas = recortarPorIds(atual, alteradas);

        const regraPecaMovidaDto: RegraPecaMovidaDto = {
            pecas: pecas,
        };

        return regraPecaMovidaDto;
    }

    /** Copia a peça com as descendentes logo depois dela: identificadores novos e sem âncora. */
    @Transactional()
    async duplicar(dto: RegraPecaDuplicarDto, usuarioAtivo: JwtPayload): Promise<RegraPecaDuplicadaDto> {
        // Só o administrador duplica.
        this.exigirAdmin(usuarioAtivo);

        // O livro, que tem de existir, segurado contra edições ao mesmo tempo.
        const livroCodigoRecuperarDto: LivroCodigoRecuperarDto = {
            codigo: dto.codigo,
        };

        const livro = await this.recuperarLivroExistente(livroCodigoRecuperarDto);

        const livroBloquearDto: LivroBloquearDto = {
            livroId: livro.id,
        };

        await this.livroRepository.bloquearLivro(livroBloquearDto);

        // A peça original, que tem de poder ser copiada.
        const regraPecaArvoreListarDto: RegraPecaArvoreListarDto = {
            livroId: livro.id,
        };

        const arvore = await this.regraPecaRepository.listarArvore(regraPecaArvoreListarDto);

        const original = acharPeca(arvore, dto.id);

        if (!original) {
            throw new ResourceNotFoundException(PECA);
        }

        exigirPecaAvulsa(arvore, original, ACAO_DUPLICAR);

        // Abre espaço logo depois da original.
        const irmas = irmasOrdenadas(arvore, original.pecaPaiId);
        const alteradas = new Set<number>();
        let posicaoOriginal = 0;

        for (const [indice, irma] of irmas.entries()) {
            if (irma.id === original.id) {
                posicaoOriginal = indice;
            }
        }

        for (const [indice, irma] of irmas.entries()) {
            const ordemNova = indice > posicaoOriginal ? indice + 1 : indice;

            if (irma.ordem !== ordemNova) {
                const regraPecaOrdemAlterarDto: RegraPecaOrdemInternoAlterarDto = {
                    id: irma.id,
                    ordem: ordemNova,
                };

                await this.regraPecaRepository.alterarOrdem(regraPecaOrdemAlterarDto);
                alteradas.add(irma.id);
            }
        }

        // A cópia, com as descendentes.
        const regraPecaCopiarDto: RegraPecaCopiarDto = {
            livroId: livro.id,
            arvore: arvore,
            modelo: original,
            pecaPaiId: original.pecaPaiId,
            ordem: posicaoOriginal + 1,
        };

        const criadas = await this.copiarPeca(regraPecaCopiarDto);

        const copiaId = criadas[0];

        for (const criada of criadas) {
            alteradas.add(criada);
        }

        // O que mudou, relido do banco.
        const atual = await this.regraPecaRepository.listarArvore(regraPecaArvoreListarDto);

        const pecas = recortarPorIds(atual, alteradas);

        const regraPecaDuplicadaDto: RegraPecaDuplicadaDto = {
            copiaId: copiaId,
            pecas: pecas,
        };

        return regraPecaDuplicadaDto;
    }

    async excluir(dto: RegraPecaExcluirDto, usuarioAtivo: JwtPayload): Promise<RegraPecaExcluidaDto> {
        // Só o administrador exclui, dizendo a revisão que leu.
        this.exigirAdmin(usuarioAtivo);
        exigirRevisao(dto.revisao);

        // O livro e a peça, que têm de existir.
        const livroCodigoRecuperarDto: LivroCodigoRecuperarDto = {
            codigo: dto.codigo,
        };

        const livro = await this.recuperarLivroExistente(livroCodigoRecuperarDto);

        const regraPecaDoLivroRecuperarDto: RegraPecaDoLivroRecuperarDto = {
            id: dto.id,
            livroId: livro.id,
        };

        await this.recuperarPecaDoLivro(regraPecaDoLivroRecuperarDto);

        // A peça que o livro exige, ou filha de roteiro, não sai.
        const regraPecaArvoreListarDto: RegraPecaArvoreListarDto = {
            livroId: livro.id,
        };

        const arvore = await this.regraPecaRepository.listarArvore(regraPecaArvoreListarDto);

        const alvo = acharPeca(arvore, dto.id);

        if (alvo) {
            exigirPecaAvulsa(arvore, alvo, ACAO_EXCLUIR);
        }

        // A exclusão, recusada se a revisão estiver defasada.
        const regraPecaRemoverDto: RegraPecaRemoverDto = {
            id: dto.id,
            revisao: dto.revisao,
        };

        const removidas = await this.regraPecaRepository.removerPeca(regraPecaRemoverDto);

        if (removidas === 0) {
            throw new ResourceConflictException(CONFLITO_DE_REVISAO);
        }

        // Quantas peças saíram.
        const regraPecaExcluidaDto: RegraPecaExcluidaDto = {
            removidas: removidas,
        };

        return regraPecaExcluidaDto;
    }

    /** Desfaz a exclusão (o "Desfazer" da Oficina): a peça e o que saiu junto voltam ao mesmo lugar. */
    @Transactional()
    async restaurar(dto: RegraPecaRestaurarDto, usuarioAtivo: JwtPayload): Promise<RegraPecaRestauradaDto> {
        // Só o administrador restaura.
        this.exigirAdmin(usuarioAtivo);

        // O livro, que tem de existir, segurado contra edições ao mesmo tempo.
        const livroCodigoRecuperarDto: LivroCodigoRecuperarDto = {
            codigo: dto.codigo,
        };

        const livro = await this.recuperarLivroExistente(livroCodigoRecuperarDto);

        const livroBloquearDto: LivroBloquearDto = {
            livroId: livro.id,
        };

        await this.livroRepository.bloquearLivro(livroBloquearDto);

        // A restauração; a âncora pode ter sido tomada nesse meio tempo.
        const regraPecaRestaurarDto: RegraPecaRestaurarInternoDto = {
            id: dto.id,
            livroId: livro.id,
        };

        let restauradas: number;

        try {
            restauradas = await this.regraPecaRepository.restaurarPeca(regraPecaRestaurarDto);
        } catch (erro) {
            if ((erro as { code?: string }).code === CODIGO_DE_UNICIDADE_VIOLADA) {
                throw new ResourceConflictException(
                    "Outra peça passou a usar a âncora desta; não dá para desfazer a exclusão.",
                );
            }

            throw erro;
        }

        // Nada voltou.
        if (restauradas === 0) {
            throw new ResourceConflictException("Nada para restaurar: a peça não está excluída ou o pai dela está.");
        }

        // A peça e o que voltou com ela.
        const regraPecaArvoreListarDto: RegraPecaArvoreListarDto = {
            livroId: livro.id,
        };

        const arvore = await this.regraPecaRepository.listarArvore(regraPecaArvoreListarDto);

        const pecas = subarvoreDe(arvore, dto.id);

        const regraPecaRestauradaDto: RegraPecaRestauradaDto = {
            pecas: pecas,
        };

        return regraPecaRestauradaDto;
    }

    /**
     * Seção, classe e subclasse criadas na Oficina nascem sem âncora (sem nome ainda); no primeiro nome
     * ganham a âncora derivada dele, senão ficariam sem link no sumário público. Quem já tem âncora não muda:
     * trocar a âncora é o "Renomear", que guarda a antiga.
     */
    private async atribuirAncoraInicial(
        dto: RegraPecaAncoraInicialAtribuirDto,
    ): Promise<RegraPecaRecuperadaDto | null> {
        // Só ganha âncora o tipo que vira link e ainda não tem uma.
        const peca = dto.peca;
        const campo = campoNomeDaPeca(peca.tipo);

        if (peca.ancora !== null || campo === null || !TIPOS_COM_ANCORA_AUTOMATICA.includes(peca.tipo)) {
            return null;
        }

        // E quando já tem nome.
        const valor = (peca.dados as unknown as Record<string, unknown>)[campo];

        const nome = typeof valor === "string" ? valor.trim() : "";

        if (!nome) {
            return null;
        }

        // A gravação, com o livro segurado.
        const regraPecaAncoraInicialGravarDto: RegraPecaAncoraInicialGravarDto = {
            livroId: dto.livroId,
            pecaId: peca.id,
            nome: nome,
        };

        const comAncora = await this.gravarAncoraInicial(regraPecaAncoraInicialGravarDto);

        return comAncora;
    }

    /** Segura o livro e confere de novo antes de gravar: outra pessoa pode ter dado a âncora. */
    @Transactional()
    private async gravarAncoraInicial(dto: RegraPecaAncoraInicialGravarDto): Promise<RegraPecaRecuperadaDto | null> {
        // Segura o livro.
        const livroBloquearDto: LivroBloquearDto = {
            livroId: dto.livroId,
        };

        await this.livroRepository.bloquearLivro(livroBloquearDto);

        // Confere de novo se a peça continua sem âncora.
        const regraPecaRecuperarDto: RegraPecaRecuperarDto = {
            id: dto.pecaId,
        };

        const atual = await this.regraPecaRepository.recuperarPeca(regraPecaRecuperarDto);

        if (!atual || atual.ancora !== null) {
            return null;
        }

        // A âncora livre para o nome.
        const regraPecaAncoraDerivarDto: RegraPecaAncoraDerivarDto = {
            livroId: dto.livroId,
            pecaId: atual.id,
            nome: dto.nome,
        };

        const ancora = await this.derivarAncoraDisponivel(regraPecaAncoraDerivarDto);

        // A gravação.
        const regraPecaAncoraAlterarDto: RegraPecaAncoraInternoAlterarDto = {
            id: atual.id,
            ancora: ancora,
            revisao: atual.revisao,
        };

        const comAncora = await this.regraPecaRepository.alterarAncora(regraPecaAncoraAlterarDto);

        return comAncora;
    }

    /** Âncora do nome que não colide com a atual nem com as antigas de outra peça do livro. */
    private async derivarAncoraDisponivel(dto: RegraPecaAncoraDerivarDto): Promise<string> {
        // As âncoras atuais e as antigas do livro.
        const regraPecaArvoreListarDto: RegraPecaArvoreListarDto = {
            livroId: dto.livroId,
        };

        const arvore = await this.regraPecaRepository.listarArvore(regraPecaArvoreListarDto);

        const regraPecaAncorasAntigasListarDto: RegraPecaAncorasAntigasListarDto = {
            livroId: dto.livroId,
        };

        const antigas = await this.regraPecaRepository.listarAncorasAntigas(regraPecaAncorasAntigasListarDto);

        // Estão ocupadas as que são de outra peça.
        const indisponiveis = new Set<string>();

        for (const outra of arvore) {
            if (outra.id !== dto.pecaId && outra.ancora) {
                indisponiveis.add(outra.ancora);
            }
        }

        for (const antiga of antigas) {
            if (antiga.regraPecaId !== dto.pecaId) {
                indisponiveis.add(antiga.ancora);
            }
        }

        // A âncora do nome, desviando das ocupadas.
        const ancora = derivarAncoraUnica(dto.nome, indisponiveis);

        return ancora;
    }

    /** Cria o esqueleto de uma peça, em profundidade; devolve os ids criados. */
    private async criarFilhas(dto: RegraPecaFilhasCriarDto): Promise<number[]> {
        const criadas: number[] = [];

        for (const [ordem, filho] of dto.filhos.entries()) {
            // A filha.
            const regraPecaCriarDto: RegraPecaInternoCriarDto = {
                livroId: dto.livroId,
                pecaPaiId: dto.pecaPaiId,
                tipo: filho.tipo,
                identificador: randomUUID(),
                ancora: null,
                ordem: ordem,
                dados: filho.dados,
            };

            const filha = await this.regraPecaRepository.criarPeca(regraPecaCriarDto);

            if (!filha) {
                throw new ResourceConflictException(PAI_MUDOU_NA_CRIACAO);
            }

            criadas.push(filha.id);

            // E, abaixo dela, as dela.
            const regraPecaFilhasCriarDto: RegraPecaFilhasCriarDto = {
                livroId: dto.livroId,
                pecaPaiId: filha.id,
                filhos: filho.filhos ?? [],
            };

            for (const descendente of await this.criarFilhas(regraPecaFilhasCriarDto)) {
                criadas.push(descendente);
            }
        }

        return criadas;
    }

    /** Copia a peça e as descendentes; o primeiro id devolvido é o da cópia dela. */
    private async copiarPeca(dto: RegraPecaCopiarDto): Promise<number[]> {
        // A cópia da própria peça.
        const regraPecaCriarDto: RegraPecaInternoCriarDto = {
            livroId: dto.livroId,
            pecaPaiId: dto.pecaPaiId,
            tipo: dto.modelo.tipo,
            identificador: randomUUID(),
            ancora: null,
            ordem: dto.ordem,
            dados: dto.modelo.dados,
        };

        const copia = await this.regraPecaRepository.criarPeca(regraPecaCriarDto);

        if (!copia) {
            throw new ResourceConflictException(PAI_MUDOU_NA_COPIA);
        }

        const criadas = [copia.id];

        // As descendentes, copiadas para baixo dela.
        for (const [indice, filha] of irmasOrdenadas(dto.arvore, dto.modelo.id).entries()) {
            const regraPecaCopiarDto: RegraPecaCopiarDto = {
                livroId: dto.livroId,
                arvore: dto.arvore,
                modelo: filha,
                pecaPaiId: copia.id,
                ordem: indice,
            };

            for (const descendente of await this.copiarPeca(regraPecaCopiarDto)) {
                criadas.push(descendente);
            }
        }

        return criadas;
    }

    private async recuperarPecaDoLivro(dto: RegraPecaDoLivroRecuperarDto): Promise<RegraPecaRecuperadaDto> {
        // A peça pedida.
        const regraPecaRecuperarDto: RegraPecaRecuperarDto = {
            id: dto.id,
        };

        const peca = await this.regraPecaRepository.recuperarPeca(regraPecaRecuperarDto);

        // Tem de ser deste livro.
        if (!peca || peca.livroId !== dto.livroId) {
            throw new ResourceNotFoundException(PECA);
        }

        return peca;
    }

    private async recuperarLivroExistente(dto: LivroCodigoRecuperarDto): Promise<LivroResumoDto> {
        const livro = await this.livroRepository.recuperarLivro(dto);

        if (!livro) {
            throw new ResourceNotFoundException(LIVRO);
        }

        return livro;
    }

    private exigirAdmin(usuarioAtivo: JwtPayload): void {
        if (usuarioAtivo.tipo !== TipoUsuarioEnum.ADMIN) {
            throw new UnauthorizedAccessException();
        }
    }
}
