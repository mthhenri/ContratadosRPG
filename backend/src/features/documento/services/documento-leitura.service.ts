import { Injectable } from "@nestjs/common";
import type {
    DocumentoLeitorDto,
    DocumentoLeitoresDto,
    DocumentoLeitoresEmitirDto,
    DocumentoLeitoresRecuperarDto,
    DocumentoLeituraConexaoInternoRemoverDto,
    DocumentoLeituraDocumentoInternoRemoverDto,
    DocumentoLeituraInternoRegistrarDto,
    DocumentoLeituraUsuarioInternoRemoverDto,
} from "@contratados-rpg/shared/dtos/documento";
import { TipoCampanhaMembroPapelEnum } from "@contratados-rpg/shared/enums";
import { CampanhaGateway } from "../../../core/gateway/campanha.gateway";

/** O que uma conexão (socket) está lendo — uma leitura por conexão, a última informada. */
interface LeituraConexao {
    readonly campanhaId: number;
    readonly usuarioId: number;
    readonly papel: TipoCampanhaMembroPapelEnum;
    readonly documentoId: number | null;
}

function compararLeitores(primeiro: DocumentoLeitorDto, segundo: DocumentoLeitorDto): number {
    const diferenca = primeiro.documentoId - segundo.documentoId || primeiro.usuarioId - segundo.usuarioId;

    return diferenca;
}

/**
 * Presença de leitura da Biblioteca (`m9-09`) — quem está com cada documento aberto, para o mestre.
 *
 * **Efêmera e em memória**: nada vai ao banco. O mapa vale por processo, como as salas do
 * Socket.IO (sem adapter compartilhado); se o backend reinicia, cada cliente informa de novo na
 * reconexão. O estado vive aqui, nunca no gateway (proibição #25/#28): o `DocumentoGateway` só
 * encaminha o que chega do socket, e o `CampanhaGateway` só emite o que esta service manda.
 *
 * Esta service **não decide permissão** — recebe só leituras já validadas pela `DocumentoService`
 * (`informarLeitura`), dona do recorte "quem pode ler o quê".
 *
 * **Retrato**: a campanha inteira, agrupada por usuário e documento (duas abas no mesmo documento
 * contam uma vez), sem o mestre. Só é emitido — e só para `campanha:<id>:mestre` — quando muda;
 * um socket do mestre que informa recebe o retrato atual direto, para quem abre a Biblioteca
 * depois dos jogadores.
 */
@Injectable()
export class DocumentoLeituraService {
    private readonly leituraPorConexao = new Map<string, LeituraConexao>();

    constructor(private readonly campanhaGateway: CampanhaGateway) {}

    /** Grava a leitura da conexão (substituindo a anterior, de qualquer campanha). */
    registrarLeitura(dto: DocumentoLeituraInternoRegistrarDto): void {
        // A campanha informada e, se a conexão estava em outra, a que ela deixa.
        const leituraAnterior = this.leituraPorConexao.get(dto.conexaoId);
        const campanhasAfetadas = new Set<number>([dto.campanhaId]);

        if (leituraAnterior) {
            campanhasAfetadas.add(leituraAnterior.campanhaId);
        }

        // Os retratos de antes, para só emitir o que mudar.
        const retratosAnteriores: DocumentoLeitoresEmitirDto[] = [];

        for (const campanhaId of campanhasAfetadas) {
            const retrato = this.guardarRetrato(campanhaId);

            retratosAnteriores.push(retrato);
        }

        // A leitura nova substitui a anterior da conexão.
        const leitura: LeituraConexao = {
            campanhaId: dto.campanhaId,
            usuarioId: dto.usuarioId,
            papel: dto.papel,
            documentoId: dto.documentoId,
        };

        this.leituraPorConexao.set(dto.conexaoId, leitura);

        // O aviso de cada campanha cujo retrato mudou.
        for (const retratoAnterior of retratosAnteriores) {
            this.emitirSeMudou(retratoAnterior);
        }

        // O mestre que informa recebe o retrato de agora.
        if (dto.papel === TipoCampanhaMembroPapelEnum.MESTRE) {
            const documentoLeitoresRecuperarDto: DocumentoLeitoresRecuperarDto = {
                campanhaId: dto.campanhaId,
            };

            const retrato = this.montarRetrato(documentoLeitoresRecuperarDto);

            this.campanhaGateway.emitirDocumentoLeitoresParaConexao(dto.conexaoId, retrato);
        }
    }

    /** Limpa a leitura de uma conexão: desconexão (`campanhaId` `null`) ou `campanha:sair`. */
    removerLeituraConexao(dto: DocumentoLeituraConexaoInternoRemoverDto): void {
        // Nada a limpar se a conexão não lê, ou lê em outra campanha.
        const leitura = this.leituraPorConexao.get(dto.conexaoId);

        if (!leitura || (dto.campanhaId !== null && leitura.campanhaId !== dto.campanhaId)) {
            return;
        }

        // Tira a leitura e avisa se o retrato mudou.
        const retratoAnterior = this.guardarRetrato(leitura.campanhaId);

        this.leituraPorConexao.delete(dto.conexaoId);
        this.emitirSeMudou(retratoAnterior);
    }

    /** Limpa toda leitura de um usuário na campanha — papel alterado ou acesso revogado. */
    removerLeituraUsuario(dto: DocumentoLeituraUsuarioInternoRemoverDto): void {
        // O retrato de antes, para comparar.
        const retratoAnterior = this.guardarRetrato(dto.campanhaId);

        // Tira todas as leituras do usuário na campanha.
        for (const [conexaoId, leitura] of this.leituraPorConexao) {
            if (leitura.campanhaId === dto.campanhaId && leitura.usuarioId === dto.usuarioId) {
                this.leituraPorConexao.delete(conexaoId);
            }
        }

        // O aviso, se mudou.
        this.emitirSeMudou(retratoAnterior);
    }

    /**
     * Tira do documento ocultado ou removido todo leitor que não é mestre, sem esperar o cliente
     * informar — chamada pela `DocumentoService` depois da mutação.
     */
    removerLeitoresDocumento(dto: DocumentoLeituraDocumentoInternoRemoverDto): void {
        // O retrato de antes, para comparar.
        const retratoAnterior = this.guardarRetrato(dto.campanhaId);

        // Tira quem está no documento, menos o mestre.
        for (const [conexaoId, leitura] of this.leituraPorConexao) {
            const doDocumento = leitura.campanhaId === dto.campanhaId && leitura.documentoId === dto.documentoId;

            if (doDocumento && leitura.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
                this.leituraPorConexao.delete(conexaoId);
            }
        }

        // O aviso, se mudou.
        this.emitirSeMudou(retratoAnterior);
    }

    /** Retrato atual da campanha: um item por usuário e documento, sem o mestre, em ordem estável. */
    montarRetrato(dto: DocumentoLeitoresRecuperarDto): DocumentoLeitoresDto {
        // Um leitor por usuário e documento: a chave junta as repetições.
        const leitoresPorChave = new Map<string, DocumentoLeitorDto>();

        for (const leitura of this.leituraPorConexao.values()) {
            if (
                leitura.campanhaId !== dto.campanhaId ||
                leitura.documentoId === null ||
                leitura.papel === TipoCampanhaMembroPapelEnum.MESTRE
            ) {
                continue;
            }

            const documentoLeitorDto: DocumentoLeitorDto = {
                documentoId: leitura.documentoId,
                usuarioId: leitura.usuarioId,
                papel: leitura.papel,
            };

            leitoresPorChave.set(`${leitura.documentoId}:${leitura.usuarioId}`, documentoLeitorDto);
        }

        // Em ordem estável, para a comparação entre retratos valer.
        const leitores = Array.from(leitoresPorChave.values()).sort(compararLeitores);
        const retrato: DocumentoLeitoresDto = {
            campanhaId: dto.campanhaId,
            leitores: leitores,
        };

        return retrato;
    }

    /** O retrato antes de uma mudança, para `emitirSeMudou` comparar depois. */
    private guardarRetrato(campanhaId: number): DocumentoLeitoresEmitirDto {
        const documentoLeitoresRecuperarDto: DocumentoLeitoresRecuperarDto = {
            campanhaId: campanhaId,
        };

        const documentoLeitoresEmitirDto: DocumentoLeitoresEmitirDto = {
            campanhaId: campanhaId,
            retratoAnterior: JSON.stringify(this.montarRetrato(documentoLeitoresRecuperarDto)),
        };

        return documentoLeitoresEmitirDto;
    }

    /** Emite o retrato da campanha só se ele de fato mudou. */
    private emitirSeMudou(dto: DocumentoLeitoresEmitirDto): void {
        const documentoLeitoresRecuperarDto: DocumentoLeitoresRecuperarDto = {
            campanhaId: dto.campanhaId,
        };

        const retrato = this.montarRetrato(documentoLeitoresRecuperarDto);

        if (JSON.stringify(retrato) !== dto.retratoAnterior) {
            this.campanhaGateway.emitirDocumentoLeitores(retrato);
        }
    }
}
