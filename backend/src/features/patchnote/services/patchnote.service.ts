import { Inject, Injectable } from "@nestjs/common";
import type {
    PatchnoteCacheReiniciadoDto,
    PatchnoteRecuperadoDto,
    PatchnoteRecuperarDto,
    PatchnoteNotaCarregarDto,
    PatchnoteVersaoPublicadaAvaliarDto,
    PatchnoteResumoDto,
} from "@contratados-rpg/shared/dtos/patchnote";
import { ehVersaoPatchnoteValida } from "@contratados-rpg/shared/validators";
import { MalformedFileException, ResourceNotFoundException } from "../../../core/exceptions";
import {
    ARMAZENAMENTO_PROVEDOR,
    StorageFolderEnum,
    type StorageProvider,
    type StorageTextRead,
} from "../../../core/storage";
import { interpretarIndicePatchnotes, interpretarPatchnote, ordenarPatchnotes } from "../utils/patchnote-formato.util";

/** Tempo de vida de cada entrada do cache: as notas mudam a cada versão, não a cada visita. */
export const PATCHNOTE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const NOME_ENTIDADE = "Patchnote";
const NOME_INDICE = "indice.json";
const EXTENSAO_NOTA = ".md";
const CHAVE_INDICE = "indice";
const PREFIXO_CHAVE_NOTA = "nota:";

interface EntradaCache<T> {
    readonly expiraEm: number;
    readonly valor: Promise<T>;
}

/**
 * Patchnotes públicos (pn-03) — lê do armazenamento (R2 em produção), que é a fonte de verdade
 * única: não há tabela nem repository. Cada leitura (o índice e cada nota) fica em memória por 24 h
 * (`PATCHNOTE_CACHE_TTL_MS`); o deploy sobe processo novo e esvazia o cache, então uma nota
 * publicada junto do deploy aparece na hora; uma correção sem deploy espera o TTL ou o `ADMIN`
 * esvazia o cache por `reiniciarCache()` (pn-06) — só nesta instância do processo.
 *
 * O cache guarda a **promessa** da leitura: requisições simultâneas compartilham um único acesso ao
 * R2, e uma leitura que falha (ou uma versão inexistente) sai do cache na hora — nunca se cacheia
 * o erro. A versão é sempre validada (`X.Y.Z`) e conferida no índice antes de virar nome de arquivo.
 */
@Injectable()
export class PatchnoteService {
    private readonly cache = new Map<string, EntradaCache<unknown>>();

    constructor(@Inject(ARMAZENAMENTO_PROVEDOR) private readonly storageProvider: StorageProvider) {}

    /** Índice de versões publicadas, da mais nova para a mais antiga. */
    async listarPatchnotes(): Promise<PatchnoteResumoDto[]> {
        // O índice, do cache ou do armazenamento.
        let leitura = this.recuperarLeitura<PatchnoteResumoDto[]>(CHAVE_INDICE);
        if (!leitura) {
            leitura = this.carregarIndice();
            void this.guardarLeitura(CHAVE_INDICE, leitura);
        }

        const indice = await leitura;

        return indice;
    }

    /** Nota completa de uma versão publicada. */
    async recuperarPatchnote(dto: PatchnoteRecuperarDto): Promise<PatchnoteRecuperadoDto> {
        // A versão vira nome de arquivo: só passa no formato X.Y.Z.
        if (!ehVersaoPatchnoteValida(dto.versao)) throw new ResourceNotFoundException(NOME_ENTIDADE);

        // E só se estiver no índice.
        const indice = await this.listarPatchnotes();
        const patchnoteVersaoPublicadaAvaliarDto: PatchnoteVersaoPublicadaAvaliarDto = {
            versao: dto.versao,
            indice: indice,
        };

        const publicada = this.avaliarVersaoPublicada(patchnoteVersaoPublicadaAvaliarDto);
        if (!publicada) throw new ResourceNotFoundException(NOME_ENTIDADE);

        // A nota, do cache ou do armazenamento.
        const chave = `${PREFIXO_CHAVE_NOTA}${dto.versao}`;
        let leitura = this.recuperarLeitura<PatchnoteRecuperadoDto>(chave);
        if (!leitura) {
            const patchnoteNotaCarregarDto: PatchnoteNotaCarregarDto = {
                versao: dto.versao,
            };

            leitura = this.carregarNota(patchnoteNotaCarregarDto);
            void this.guardarLeitura(chave, leitura);
        }

        const patchnote = await leitura;

        return patchnote;
    }

    /**
     * Esvazia o cache inteiro (índice e notas) — a próxima leitura volta ao armazenamento. Uma leitura
     * em voo não é afetada: quem já a aguarda recebe o resultado, mas ela não volta ao cache.
     */
    reiniciarCache(): PatchnoteCacheReiniciadoDto {
        // Quantas entradas havia.
        const patchnoteCacheReiniciadoDto: PatchnoteCacheReiniciadoDto = {
            entradasRemovidas: this.cache.size,
        };

        // Nenhuma fica.
        this.cache.clear();

        return patchnoteCacheReiniciadoDto;
    }

    // ── Leitura do armazenamento ────────────────────────────────────────

    private async carregarIndice(): Promise<PatchnoteResumoDto[]> {
        // O arquivo do índice.
        const storageTextRead: StorageTextRead = {
            pasta: StorageFolderEnum.PATCHNOTES,
            nomeArquivo: NOME_INDICE,
        };

        const texto = await this.storageProvider.readText(storageTextRead);

        // Interpretado e ordenado.
        const itens = interpretarIndicePatchnotes(texto);
        const indice = ordenarPatchnotes(itens);

        return indice;
    }

    private async carregarNota(dto: PatchnoteNotaCarregarDto): Promise<PatchnoteRecuperadoDto> {
        // O arquivo da nota.
        const storageTextRead: StorageTextRead = {
            pasta: StorageFolderEnum.PATCHNOTES,
            nomeArquivo: `${dto.versao}${EXTENSAO_NOTA}`,
        };

        const texto = await this.storageProvider.readText(storageTextRead);
        if (texto === null) throw new ResourceNotFoundException(NOME_ENTIDADE);

        // A nota tem de estar bem formada e dizer a mesma versão do nome.
        const leitura = interpretarPatchnote(texto);
        if ("erros" in leitura || leitura.patchnote.versao !== dto.versao) {
            throw new MalformedFileException(`Patchnote ${dto.versao} malformado no armazenamento.`);
        }

        const patchnote = leitura.patchnote;

        return patchnote;
    }

    // ── Cache ───────────────────────────────────────────────────────────

    /** A leitura guardada, enquanto estiver no prazo. */
    private recuperarLeitura<T>(chave: string): Promise<T> | null {
        const entrada = this.cache.get(chave) as EntradaCache<T> | undefined;
        if (!entrada || entrada.expiraEm <= Date.now()) return null;

        const leitura = entrada.valor;

        return leitura;
    }

    /** Guarda a leitura antes de ela terminar: pedidos simultâneos dividem o mesmo acesso. */
    private async guardarLeitura<T>(chave: string, leitura: Promise<T>): Promise<void> {
        const entrada: EntradaCache<T> = {
            expiraEm: Date.now() + PATCHNOTE_CACHE_TTL_MS,
            valor: leitura,
        };

        this.cache.set(chave, entrada);

        // Uma leitura que falha sai do cache: o erro nunca fica guardado. Quem a pediu recebe a falha.
        try {
            await leitura;
        } catch {
            if (this.cache.get(chave) === entrada) this.cache.delete(chave);
        }
    }

    // ── Validações ──────────────────────────────────────────────────────

    private avaliarVersaoPublicada(dto: PatchnoteVersaoPublicadaAvaliarDto): boolean {
        for (const item of dto.indice) {
            if (item.versao === dto.versao) return true;
        }

        return false;
    }
}
