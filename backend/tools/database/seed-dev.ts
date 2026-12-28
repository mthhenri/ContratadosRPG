import { copyFile, mkdir, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { FichaCriaturaDadosDto, FichaJogadorDadosDto, FichaNpcDadosDto } from '@contratados-rpg/shared/dtos/ficha';
import {
  TipoDocumentoOrganizacaoEnum,
  TipoUsuarioEnum,
  type TipoCampanhaMembroPapelEnum,
  type TipoFichaEnum,
} from '@contratados-rpg/shared/enums';
import * as bcrypt from 'bcrypt';
import { config as carregarVariaveisDeAmbiente } from 'dotenv';
import knex, { type Knex } from 'knex';
import {
  CENARIO_DEV,
  type ChaveCampanhaDev,
  type ChaveUsuarioDev,
  type DefinicaoCampanhaDev,
  type DefinicaoUsuarioDev,
  montarDadosFichaDev,
  SENHA_CONTAS_DEV,
} from './cenario-dev';
import {
  type DefinicaoDocumentoDev,
  type DefinicaoPastaDev,
  DOCUMENTOS_DEV,
  PASTAS_DEV,
} from './documentos-dev';
import { validarConfiguracaoResetDev } from './reset-dev.guard';

/** Onde as imagens dos documentos dev ficam servidas (`/uploads` é estático no backend). */
const URL_IMAGENS_DOCUMENTO_DEV = '/uploads/documentos/dev/';

export interface ResumoSeedDev {
  readonly usuarios: number;
  readonly campanhas: number;
  readonly membros: number;
  readonly fichas: number;
  readonly criaturas: number;
  readonly npcs: number;
  readonly documentos: number;
  readonly pastas: number;
}

/** Recorte comum entre `DefinicaoFichaDev` e `DefinicaoCriaturaDev` — o único usado por
 * `garantirFicha`, agnóstico do formato do JSONB `dados` (mesma agnosticidade de
 * `FichaRepository.criarFicha`). */
export interface FichaComumDev {
  readonly tipo: TipoFichaEnum;
  readonly nome: string;
  readonly cor: string;
  readonly imagemUrl?: string;
}

export interface OperacoesSeedDev {
  garantirUsuario(usuario: DefinicaoUsuarioDev, senhaHash: string | null): Promise<number>;
  garantirCampanha(campanha: DefinicaoCampanhaDev): Promise<number>;
  garantirMembro(
    campanhaId: number,
    usuarioId: number,
    papel: TipoCampanhaMembroPapelEnum,
  ): Promise<void>;
  garantirRolagem(campanhaId: number, usuarioId: number, fichaId: number, rotulo: string): Promise<void>;
  garantirFicha(
    campanhaId: number,
    usuarioId: number,
    ficha: FichaComumDev,
    dados: FichaJogadorDadosDto | FichaCriaturaDadosDto | FichaNpcDadosDto,
  ): Promise<number>;
  /** Pasta da Biblioteca, pelo nome dentro da campanha, organização e pasta mãe. */
  garantirPastaDocumento(
    campanhaId: number,
    pasta: DefinicaoPastaDev,
    pastaMaeId: number | null,
  ): Promise<number>;
  /** Documento da Biblioteca, pelo título dentro da campanha. `imagemUrl` só para `IMAGEM`. */
  garantirDocumento(
    campanhaId: number,
    documento: DefinicaoDocumentoDev,
    imagemUrl: string | null,
  ): Promise<number>;
  /** O documento numa pasta de uma organização (um vínculo por documento e organização). */
  garantirVinculoDocumento(
    documentoId: number,
    pastaId: number,
    organizacao: TipoDocumentoOrganizacaoEnum,
    ordem: number,
  ): Promise<void>;
}

export interface PersistenciaSeedDev {
  executarEmTransacao<T>(operacao: (transacao: OperacoesSeedDev) => Promise<T>): Promise<T>;
}

export async function executarSeedDevComPersistencia(
  persistencia: PersistenciaSeedDev,
  senhaHash: string,
): Promise<ResumoSeedDev> {
  return persistencia.executarEmTransacao(async (transacao) => {
    const usuarios = new Map<ChaveUsuarioDev, number>();
    for (const usuario of CENARIO_DEV.usuarios) {
      const id = await transacao.garantirUsuario(
        usuario,
        usuario.alterarSenha ? senhaHash : null,
      );
      usuarios.set(usuario.chave, id);
    }

    const campanhas = new Map<ChaveCampanhaDev, number>();
    for (const campanha of CENARIO_DEV.campanhas) {
      const id = await transacao.garantirCampanha(campanha);
      campanhas.set(campanha.chave, id);
    }

    for (const membro of CENARIO_DEV.membros) {
      await transacao.garantirMembro(
        obterId(campanhas, membro.campanha),
        obterId(usuarios, membro.usuario),
        membro.papel,
      );
    }

    for (const ficha of CENARIO_DEV.fichas) {
      const fichaId = await transacao.garantirFicha(
        obterId(campanhas, ficha.campanha),
        obterId(usuarios, ficha.usuario),
        ficha,
        montarDadosFichaDev(ficha),
      );
      await transacao.garantirRolagem(obterId(campanhas, ficha.campanha), obterId(usuarios, ficha.usuario), fichaId, 'Teste de campo');
    }

    for (const criatura of CENARIO_DEV.criaturas) {
      const fichaId = await transacao.garantirFicha(
        obterId(campanhas, criatura.campanha),
        obterId(usuarios, criatura.usuario),
        criatura,
        criatura.dados,
      );
      await transacao.garantirRolagem(obterId(campanhas, criatura.campanha), obterId(usuarios, criatura.usuario), fichaId, 'Ação de ameaça');
    }

    for (const npc of CENARIO_DEV.npcs) {
      await transacao.garantirFicha(
        obterId(campanhas, npc.campanha), obterId(usuarios, npc.usuario), npc, npc.dados,
      );
    }

    // Biblioteca: as pastas antes (as mães primeiro, na ordem da fixture), depois os documentos e
    // os vínculos, na ordem em que cada documento aparece na sua pasta.
    const pastas = new Map<string, number>();
    for (const pasta of PASTAS_DEV) {
      const maeId = pasta.mae
        ? obterId(pastas, chavePastaDev(pasta.campanha, pasta.organizacao, pasta.mae))
        : null;
      const id = await transacao.garantirPastaDocumento(
        obterId(campanhas, pasta.campanha),
        pasta,
        maeId,
      );
      pastas.set(chavePastaDev(pasta.campanha, pasta.organizacao, pasta.nome), id);
    }

    const ordemNaPasta = new Map<number, number>();
    const vincular = async (
      documentoId: number,
      campanha: ChaveCampanhaDev,
      organizacao: TipoDocumentoOrganizacaoEnum,
      nome: string | undefined,
    ): Promise<void> => {
      if (!nome) return;
      const pastaId = obterId(pastas, chavePastaDev(campanha, organizacao, nome));
      const ordem = (ordemNaPasta.get(pastaId) ?? 0) + 1;
      ordemNaPasta.set(pastaId, ordem);
      await transacao.garantirVinculoDocumento(documentoId, pastaId, organizacao, ordem);
    };
    for (const documento of DOCUMENTOS_DEV) {
      const documentoId = await transacao.garantirDocumento(
        obterId(campanhas, documento.campanha),
        documento,
        documento.imagem ? URL_IMAGENS_DOCUMENTO_DEV + documento.imagem : null,
      );
      await vincular(
        documentoId,
        documento.campanha,
        TipoDocumentoOrganizacaoEnum.MESTRE,
        documento.pastaMestre,
      );
      await vincular(
        documentoId,
        documento.campanha,
        TipoDocumentoOrganizacaoEnum.JOGADOR,
        documento.pastaJogadores,
      );
    }

    return {
      usuarios: CENARIO_DEV.usuarios.length,
      campanhas: CENARIO_DEV.campanhas.length,
      membros: CENARIO_DEV.membros.length,
      fichas: CENARIO_DEV.fichas.length,
      criaturas: CENARIO_DEV.criaturas.length,
      npcs: CENARIO_DEV.npcs.length,
      documentos: DOCUMENTOS_DEV.length,
      pastas: PASTAS_DEV.length,
    };
  });
}

function chavePastaDev(
  campanha: ChaveCampanhaDev,
  organizacao: TipoDocumentoOrganizacaoEnum,
  nome: string,
): string {
  return `${campanha}:${organizacao}:${nome}`;
}

function obterId<Chave extends string>(mapa: Map<Chave, number>, chave: Chave): number {
  const id = mapa.get(chave);
  if (id === undefined) throw new Error(`Fixture inválida: chave não resolvida (${chave}).`);
  return id;
}

interface LinhaId {
  readonly id: number;
}

class OperacoesKnexSeedDev implements OperacoesSeedDev {
  constructor(private readonly transacao: Knex.Transaction) {}

  async garantirUsuario(usuario: DefinicaoUsuarioDev, senhaHash: string | null): Promise<number> {
    const existente = await this.selecionarId(
      `SELECT id FROM usuario WHERE login = :login AND is_deleted = false`,
      { login: usuario.login },
    );
    if (!existente && !usuario.alterarSenha) {
      throw new Error(`Seed recusado: conta obrigatória ${usuario.login} não foi criada pela migration.`);
    }

    if (!existente) {
      await this.transacao.raw(
        `INSERT INTO usuario
           (login, senha, nome, tipo_usuario_id, token_versao, created_date, updated_date, is_deleted)
         SELECT :login, :senha, :nome, tipo_usuario.id, 1, NOW(), NOW(), false
         FROM tipo_usuario
         WHERE tipo_usuario.codigo = :tipo AND tipo_usuario.is_deleted = false
           AND NOT EXISTS (
             SELECT 1 FROM usuario WHERE login = :login AND is_deleted = false
           )`,
        { login: usuario.login, senha: senhaHash, nome: usuario.nome, tipo: TipoUsuarioEnum.NORMAL },
      );
    }

    if (senhaHash === null) {
      await this.transacao.raw(
        `UPDATE usuario SET nome = :nome, updated_date = NOW()
         WHERE login = :login AND is_deleted = false`,
        { login: usuario.login, nome: usuario.nome },
      );
    } else {
      await this.transacao.raw(
        `UPDATE usuario SET nome = :nome, senha = :senha, updated_date = NOW()
         WHERE login = :login AND is_deleted = false`,
        { login: usuario.login, nome: usuario.nome, senha: senhaHash },
      );
    }

    return this.exigirId(
      await this.selecionarId(
        `SELECT id FROM usuario WHERE login = :login AND is_deleted = false`,
        { login: usuario.login },
      ),
      `usuário ${usuario.login}`,
    );
  }

  async garantirCampanha(campanha: DefinicaoCampanhaDev): Promise<number> {
    await this.transacao.raw(
      `INSERT INTO campanha
         (nome, descricao, codigo_convite, codigo_convite_espectador, tipo_motor_id,
          created_date, updated_date, is_deleted)
       SELECT :nome, :descricao, :codigoConvite, :codigoConviteEspectador,
              (SELECT id FROM tipo_motor WHERE codigo = 'V4' AND is_deleted = false),
              NOW(), NOW(), false
       WHERE NOT EXISTS (
         SELECT 1 FROM campanha WHERE codigo_convite = :codigoConvite AND is_deleted = false
       )`,
      {
        nome: campanha.nome,
        descricao: campanha.descricao,
        codigoConvite: campanha.codigoConvite,
        codigoConviteEspectador: campanha.codigoConviteEspectador,
      },
    );
    await this.transacao.raw(
      `UPDATE campanha
       SET nome = :nome, descricao = :descricao,
           codigo_convite_espectador = :codigoConviteEspectador, updated_date = NOW()
       WHERE codigo_convite = :codigoConvite AND is_deleted = false`,
      {
        nome: campanha.nome,
        descricao: campanha.descricao,
        codigoConvite: campanha.codigoConvite,
        codigoConviteEspectador: campanha.codigoConviteEspectador,
      },
    );
    return this.exigirId(
      await this.selecionarId(
        `SELECT id FROM campanha WHERE codigo_convite = :codigoConvite AND is_deleted = false`,
        { codigoConvite: campanha.codigoConvite },
      ),
      `campanha ${campanha.codigoConvite}`,
    );
  }

  async garantirMembro(
    campanhaId: number,
    usuarioId: number,
    papel: TipoCampanhaMembroPapelEnum,
  ): Promise<void> {
    const papelId = this.exigirId(
      await this.selecionarId(
        `SELECT id FROM tipo_campanha_membro_papel
         WHERE codigo = :papel AND is_deleted = false`,
        { papel },
      ),
      `papel ${papel}`,
    );
    await this.transacao.raw(
      `INSERT INTO campanha_membro
         (campanha_id, usuario_id, tipo_campanha_membro_papel_id,
          created_date, updated_date, is_deleted)
       SELECT :campanhaId, :usuarioId, :papelId, NOW(), NOW(), false
       WHERE NOT EXISTS (
         SELECT 1 FROM campanha_membro
         WHERE campanha_id = :campanhaId AND usuario_id = :usuarioId AND is_deleted = false
       )`,
      { campanhaId, usuarioId, papelId },
    );
    await this.transacao.raw(
      `UPDATE campanha_membro
       SET tipo_campanha_membro_papel_id = :papelId, updated_date = NOW()
       WHERE campanha_id = :campanhaId AND usuario_id = :usuarioId AND is_deleted = false`,
      { campanhaId, usuarioId, papelId },
    );
  }

  async garantirRolagem(campanhaId: number, usuarioId: number, fichaId: number, rotulo: string): Promise<void> {
    await this.transacao.raw(
      `INSERT INTO rolagem
         (ficha_id, campanha_id, usuario_id, rotulo, formula, tipo_rolagem_visibilidade_id, resultado,
          created_date, updated_date, is_deleted)
       SELECT :fichaId, :campanhaId, :usuarioId, :rotulo, '1d20+2', tipo_rolagem_visibilidade.id,
              CAST(:resultado AS jsonb), NOW(), NOW(), false
       FROM tipo_rolagem_visibilidade
       WHERE tipo_rolagem_visibilidade.codigo = 'PUBLICA' AND tipo_rolagem_visibilidade.is_deleted = false
         AND NOT EXISTS (
           SELECT 1 FROM rolagem WHERE ficha_id = :fichaId AND rotulo = :rotulo AND is_deleted = false
         )`,
      { fichaId, campanhaId, usuarioId, rotulo, resultado: JSON.stringify({ dados: [{ sinal: 1, faces: 20, valores: [14], subtotal: 14 }], atributos: [], constante: 2, total: 16 }) },
    );
  }

  async garantirFicha(
    campanhaId: number,
    usuarioId: number,
    ficha: FichaComumDev,
    dados: FichaJogadorDadosDto | FichaCriaturaDadosDto | FichaNpcDadosDto,
  ): Promise<number> {
    const tipoFichaId = this.exigirId(
      await this.selecionarId(
        `SELECT id FROM tipo_ficha WHERE codigo = :tipo AND is_deleted = false`,
        { tipo: ficha.tipo },
      ),
      `tipo de ficha ${ficha.tipo}`,
    );
    const bindings = {
      campanhaId,
      usuarioId,
      tipoFichaId,
      nome: ficha.nome,
      cor: ficha.cor,
      imagemUrl: ficha.imagemUrl ?? null,
      dados: JSON.stringify(dados),
    };
    await this.transacao.raw(
      `INSERT INTO ficha
         (campanha_id, usuario_id, tipo_ficha_id, tipo_motor_id, nome, cor, imagem_url, oculta, dados,
          created_date, updated_date, is_deleted)
       SELECT :campanhaId, :usuarioId, :tipoFichaId,
              (SELECT id FROM tipo_motor WHERE codigo = 'V4' AND is_deleted = false), :nome, :cor, :imagemUrl, false,
              CAST(:dados AS jsonb), NOW(), NOW(), false
       WHERE NOT EXISTS (
         SELECT 1 FROM ficha
         WHERE campanha_id = :campanhaId AND usuario_id = :usuarioId
           AND nome = :nome AND is_deleted = false
       )`,
      bindings,
    );
    await this.transacao.raw(
      `UPDATE ficha
       SET tipo_ficha_id = :tipoFichaId, cor = :cor, imagem_url = :imagemUrl, oculta = false,
           dados = CAST(:dados AS jsonb), updated_date = NOW()
       WHERE campanha_id = :campanhaId AND usuario_id = :usuarioId
         AND nome = :nome AND is_deleted = false`,
      bindings,
    );
    return this.exigirId(
      await this.selecionarId(
        `SELECT id FROM ficha WHERE campanha_id = :campanhaId AND usuario_id = :usuarioId
         AND nome = :nome AND is_deleted = false`,
        { campanhaId, usuarioId, nome: ficha.nome },
      ),
      `ficha ${ficha.nome}`,
    );
  }

  async garantirPastaDocumento(
    campanhaId: number,
    pasta: DefinicaoPastaDev,
    pastaMaeId: number | null,
  ): Promise<number> {
    const bindings = {
      campanhaId,
      organizacao: pasta.organizacao,
      nome: pasta.nome,
      pastaMaeId,
      ordem: pasta.ordem,
    };
    // `IS NOT DISTINCT FROM`: a pasta da raiz tem mãe `NULL`, que `=` nunca casaria.
    const filtro = `pasta_existente.campanha_id = :campanhaId
      AND pasta_existente.nome = :nome
      AND pasta_existente.is_deleted = false
      AND pasta_existente.documento_pasta_mae_id IS NOT DISTINCT FROM CAST(:pastaMaeId AS INTEGER)
      AND pasta_existente.tipo_documento_organizacao_id = (
        SELECT tipo_organizacao.id FROM tipo_documento_organizacao AS tipo_organizacao
        WHERE tipo_organizacao.codigo = :organizacao AND tipo_organizacao.is_deleted = false
      )`;
    await this.transacao.raw(
      `INSERT INTO documento_pasta
         (campanha_id, tipo_documento_organizacao_id, documento_pasta_mae_id, nome, ordem,
          created_date, updated_date, is_deleted)
       SELECT :campanhaId, tipo_organizacao.id, CAST(:pastaMaeId AS INTEGER), :nome, :ordem,
              NOW(), NOW(), false
       FROM tipo_documento_organizacao AS tipo_organizacao
       WHERE tipo_organizacao.codigo = :organizacao AND tipo_organizacao.is_deleted = false
         AND NOT EXISTS (SELECT 1 FROM documento_pasta AS pasta_existente WHERE ${filtro})`,
      bindings,
    );
    return this.exigirId(
      await this.selecionarId(
        `SELECT pasta_existente.id FROM documento_pasta AS pasta_existente WHERE ${filtro}`,
        bindings,
      ),
      `pasta ${pasta.nome}`,
    );
  }

  async garantirDocumento(
    campanhaId: number,
    documento: DefinicaoDocumentoDev,
    imagemUrl: string | null,
  ): Promise<number> {
    const bindings = {
      campanhaId,
      tipo: documento.tipo,
      titulo: documento.titulo,
      conteudo: documento.conteudoMarkdown ?? null,
      imagemUrl,
      revelado: documento.revelado,
    };
    // Novo documento entra no fim da ordem do mestre; a ordem de um que já existe não é mexida
    // (o autor pode ter reordenado à mão).
    await this.transacao.raw(
      `INSERT INTO documento
         (campanha_id, tipo_documento_id, titulo, conteudo_markdown, imagem_url, revelado, ordem,
          created_date, updated_date, is_deleted)
       SELECT :campanhaId, tipo_documento.id, :titulo, :conteudo, :imagemUrl, :revelado,
              COALESCE((
                SELECT MAX(documento_existente.ordem) FROM documento AS documento_existente
                WHERE documento_existente.campanha_id = :campanhaId
                  AND documento_existente.is_deleted = false
              ), 0) + 1,
              NOW(), NOW(), false
       FROM tipo_documento
       WHERE tipo_documento.codigo = :tipo AND tipo_documento.is_deleted = false
         AND NOT EXISTS (
           SELECT 1 FROM documento AS documento_existente
           WHERE documento_existente.campanha_id = :campanhaId
             AND documento_existente.titulo = :titulo
             AND documento_existente.is_deleted = false
         )`,
      bindings,
    );
    await this.transacao.raw(
      `UPDATE documento
       SET tipo_documento_id = (
             SELECT tipo_documento.id FROM tipo_documento
             WHERE tipo_documento.codigo = :tipo AND tipo_documento.is_deleted = false
           ),
           conteudo_markdown = :conteudo, imagem_url = :imagemUrl, revelado = :revelado,
           updated_date = NOW()
       WHERE campanha_id = :campanhaId AND titulo = :titulo AND is_deleted = false`,
      bindings,
    );
    return this.exigirId(
      await this.selecionarId(
        `SELECT documento_existente.id FROM documento AS documento_existente
         WHERE documento_existente.campanha_id = :campanhaId
           AND documento_existente.titulo = :titulo
           AND documento_existente.is_deleted = false`,
        { campanhaId, titulo: documento.titulo },
      ),
      `documento ${documento.titulo}`,
    );
  }

  async garantirVinculoDocumento(
    documentoId: number,
    pastaId: number,
    organizacao: TipoDocumentoOrganizacaoEnum,
    ordem: number,
  ): Promise<void> {
    const bindings = { documentoId, pastaId, organizacao, ordem };
    const organizacaoId = `(
      SELECT tipo_organizacao.id FROM tipo_documento_organizacao AS tipo_organizacao
      WHERE tipo_organizacao.codigo = :organizacao AND tipo_organizacao.is_deleted = false
    )`;
    await this.transacao.raw(
      `INSERT INTO documento_pasta_vinculo
         (documento_id, documento_pasta_id, tipo_documento_organizacao_id, ordem,
          created_date, updated_date, is_deleted)
       SELECT :documentoId, :pastaId, ${organizacaoId}, :ordem, NOW(), NOW(), false
       WHERE NOT EXISTS (
         SELECT 1 FROM documento_pasta_vinculo AS vinculo_existente
         WHERE vinculo_existente.documento_id = :documentoId
           AND vinculo_existente.is_deleted = false
           AND vinculo_existente.tipo_documento_organizacao_id = ${organizacaoId}
       )`,
      bindings,
    );
    await this.transacao.raw(
      `UPDATE documento_pasta_vinculo
       SET documento_pasta_id = :pastaId, ordem = :ordem, updated_date = NOW()
       WHERE documento_id = :documentoId AND is_deleted = false
         AND tipo_documento_organizacao_id = ${organizacaoId}`,
      bindings,
    );
  }

  private async selecionarId(sql: string, bindings: Knex.ValueDict): Promise<number | null> {
    const resultado = await this.transacao.raw<{ rows: LinhaId[] }>(sql, bindings);
    return resultado.rows[0]?.id ?? null;
  }

  private exigirId(id: number | null, descricao: string): number {
    if (id === null) throw new Error(`Seed inválido: não foi possível resolver ${descricao}.`);
    return id;
  }
}

class PersistenciaKnexSeedDev implements PersistenciaSeedDev {
  constructor(private readonly conexao: Knex) {}

  executarEmTransacao<T>(operacao: (transacao: OperacoesSeedDev) => Promise<T>): Promise<T> {
    return this.conexao.transaction((transacao) => operacao(new OperacoesKnexSeedDev(transacao)));
  }
}

export async function executarSeedDev(conexao: Knex): Promise<ResumoSeedDev> {
  await garantirAvataresDev();
  await garantirImagensDocumentoDev();
  const senhaHash = await bcrypt.hash(SENHA_CONTAS_DEV, 10);
  return executarSeedDevComPersistencia(new PersistenciaKnexSeedDev(conexao), senhaHash);
}

async function garantirAvataresDev(): Promise<void> {
  const origem = resolve(__dirname, 'assets', 'agentes');
  const destino = resolve(__dirname, '..', '..', 'uploads', 'agentes', 'dev');
  await mkdir(destino, { recursive: true });
  for (const arquivo of await readdir(origem)) {
    if (arquivo.endsWith('.png')) await copyFile(resolve(origem, arquivo), resolve(destino, arquivo));
  }
}

async function garantirImagensDocumentoDev(): Promise<void> {
  const origem = resolve(__dirname, 'assets', 'documentos');
  const destino = resolve(__dirname, '..', '..', 'uploads', 'documentos', 'dev');
  await mkdir(destino, { recursive: true });
  for (const arquivo of await readdir(origem)) {
    if (/\.(png|jpe?g|webp)$/.test(arquivo)) {
      await copyFile(resolve(origem, arquivo), resolve(destino, arquivo));
    }
  }
}

export async function main(): Promise<void> {
  carregarVariaveisDeAmbiente({ path: resolve(__dirname, '..', '..', '..', '.env') });
  const configuracao = validarConfiguracaoResetDev(process.env);
  const conexao = knex({
    client: 'pg',
    connection: {
      host: configuracao.host,
      port: configuracao.porta,
      database: configuracao.nome,
      user: configuracao.usuario,
      password: configuracao.senha,
    },
  });

  try {
    const resumo = await executarSeedDev(conexao);
    console.log(
      `[db:seed:dev] ${resumo.usuarios} usuários, ${resumo.campanhas} campanhas, ` +
        `${resumo.membros} membros, ${resumo.fichas} fichas, ${resumo.criaturas} criaturas, ` +
        `${resumo.npcs} NPCs, ${resumo.documentos} documentos em ${resumo.pastas} pastas.`,
    );
  } finally {
    await conexao.destroy();
  }
}

if (typeof require !== 'undefined' && require.main === module) {
  void main().catch((erro: unknown) => {
    console.error('[db:seed:dev] Falha ao aplicar fixtures.', erro);
    process.exitCode = 1;
  });
}
