import type { FichaCriaturaDadosDto, FichaJogadorDadosDto, FichaNpcDadosDto } from '@contratados-rpg/shared/dtos/ficha';
import type {
  TipoCampanhaMembroPapelEnum,
  TipoDocumentoOrganizacaoEnum,
} from '@contratados-rpg/shared/enums';
import { describe, expect, it } from 'vitest';
import type { DefinicaoCampanhaDev, DefinicaoUsuarioDev } from './cenario-dev';
import type { DefinicaoDocumentoDev, DefinicaoPastaDev } from './documentos-dev';
import {
  executarSeedDevComPersistencia,
  type FichaComumDev,
  type OperacoesSeedDev,
  type PersistenciaSeedDev,
} from './seed-dev';

interface EstadoEmMemoria {
  usuarios: Map<string, { id: number; nome: string; senha: string }>;
  campanhas: Map<string, { id: number; nome: string }>;
  membros: Map<string, TipoCampanhaMembroPapelEnum>;
  fichas: Map<string, { id: number; cor: string; dados: FichaJogadorDadosDto | FichaCriaturaDadosDto | FichaNpcDadosDto }>;
  rolagens: Map<number, string>;
  pastas: Map<string, number>;
  documentos: Map<string, { id: number; imagemUrl: string | null; revelado: boolean }>;
  vinculos: Map<string, { pastaId: number; ordem: number }>;
}

function copiarEstado(estado: EstadoEmMemoria): EstadoEmMemoria {
  return {
    usuarios: new Map(estado.usuarios),
    campanhas: new Map(estado.campanhas),
    membros: new Map(estado.membros),
    fichas: new Map(estado.fichas),
    rolagens: new Map(estado.rolagens),
    pastas: new Map(estado.pastas),
    documentos: new Map(estado.documentos),
    vinculos: new Map(estado.vinculos),
  };
}

class PersistenciaEmMemoria implements PersistenciaSeedDev, OperacoesSeedDev {
  readonly estado: EstadoEmMemoria = {
    usuarios: new Map([
      ['senhor.contratados', { id: 1, nome: 'Matheus', senha: 'hash-pessoal-original' }],
    ]),
    campanhas: new Map(),
    membros: new Map(),
    fichas: new Map(),
    rolagens: new Map(),
    pastas: new Map(),
    documentos: new Map(),
    vinculos: new Map(),
  };
  falharNaFicha: number | null = null;
  private proximoId = 2;
  private fichasProcessadas = 0;

  async executarEmTransacao<T>(operacao: (transacao: OperacoesSeedDev) => Promise<T>): Promise<T> {
    const anterior = copiarEstado(this.estado);
    try {
      return await operacao(this);
    } catch (erro) {
      this.estado.usuarios = anterior.usuarios;
      this.estado.campanhas = anterior.campanhas;
      this.estado.membros = anterior.membros;
      this.estado.fichas = anterior.fichas;
      this.estado.rolagens = anterior.rolagens;
      this.estado.pastas = anterior.pastas;
      this.estado.documentos = anterior.documentos;
      this.estado.vinculos = anterior.vinculos;
      throw erro;
    }
  }

  garantirUsuario(usuario: DefinicaoUsuarioDev, senhaHash: string | null): Promise<number> {
    const existente = this.estado.usuarios.get(usuario.login);
    if (existente) {
      this.estado.usuarios.set(usuario.login, {
        ...existente,
        nome: usuario.nome,
        senha: senhaHash ?? existente.senha,
      });
      return Promise.resolve(existente.id);
    }
    const id = this.proximoId++;
    this.estado.usuarios.set(usuario.login, { id, nome: usuario.nome, senha: senhaHash ?? '' });
    return Promise.resolve(id);
  }

  garantirCampanha(campanha: DefinicaoCampanhaDev): Promise<number> {
    const existente = this.estado.campanhas.get(campanha.codigoConvite);
    if (existente) return Promise.resolve(existente.id);
    const id = this.proximoId++;
    this.estado.campanhas.set(campanha.codigoConvite, { id, nome: campanha.nome });
    return Promise.resolve(id);
  }

  garantirMembro(
    campanhaId: number,
    usuarioId: number,
    papel: TipoCampanhaMembroPapelEnum,
  ): Promise<void> {
    this.estado.membros.set(`${campanhaId}:${usuarioId}`, papel);
    return Promise.resolve();
  }

  garantirRolagem(_campanhaId: number, _usuarioId: number, fichaId: number, rotulo: string): Promise<void> {
    this.estado.rolagens.set(fichaId, rotulo);
    return Promise.resolve();
  }

  garantirFicha(
    campanhaId: number,
    usuarioId: number,
    ficha: FichaComumDev,
    dados: FichaJogadorDadosDto | FichaCriaturaDadosDto | FichaNpcDadosDto,
  ): Promise<number> {
    this.fichasProcessadas += 1;
    if (this.falharNaFicha === this.fichasProcessadas) throw new Error('falha simulada na ficha');
    const chave = `${campanhaId}:${usuarioId}:${ficha.nome}`;
    const existente = this.estado.fichas.get(chave);
    const id = existente?.id ?? this.proximoId++;
    this.estado.fichas.set(chave, { id, cor: ficha.cor, dados });
    return Promise.resolve(id);
  }

  garantirPastaDocumento(
    campanhaId: number,
    pasta: DefinicaoPastaDev,
    pastaMaeId: number | null,
  ): Promise<number> {
    const chave = `${campanhaId}:${pasta.organizacao}:${pastaMaeId}:${pasta.nome}`;
    const id = this.estado.pastas.get(chave) ?? this.proximoId++;
    this.estado.pastas.set(chave, id);
    return Promise.resolve(id);
  }

  garantirDocumento(
    campanhaId: number,
    documento: DefinicaoDocumentoDev,
    imagemUrl: string | null,
  ): Promise<number> {
    const chave = `${campanhaId}:${documento.titulo}`;
    const id = this.estado.documentos.get(chave)?.id ?? this.proximoId++;
    this.estado.documentos.set(chave, { id, imagemUrl, revelado: documento.revelado });
    return Promise.resolve(id);
  }

  garantirVinculoDocumento(
    documentoId: number,
    pastaId: number,
    organizacao: TipoDocumentoOrganizacaoEnum,
    ordem: number,
  ): Promise<void> {
    this.estado.vinculos.set(`${documentoId}:${organizacao}`, { pastaId, ordem });
    return Promise.resolve();
  }
}

describe('executarSeedDevComPersistencia', () => {
  it('preserva a senha do autor e aplica o hash às quatro contas dev', async () => {
    const persistencia = new PersistenciaEmMemoria();

    await executarSeedDevComPersistencia(persistencia, 'hash-dev');

    expect(persistencia.estado.usuarios.get('senhor.contratados')?.senha).toBe(
      'hash-pessoal-original',
    );
    expect(
      ['codex.dev', 'jogador.stub.1', 'jogador.stub.2', 'espectador.stub'].map(
        (login) => persistencia.estado.usuarios.get(login)?.senha,
      ),
    ).toEqual(['hash-dev', 'hash-dev', 'hash-dev', 'hash-dev']);
  });

  it('reconcilia o cenário duas vezes sem duplicar relações', async () => {
    const persistencia = new PersistenciaEmMemoria();

    await executarSeedDevComPersistencia(persistencia, 'hash-dev');
    const resumo = await executarSeedDevComPersistencia(persistencia, 'hash-dev');

    expect(resumo).toEqual({
      usuarios: 5,
      campanhas: 2,
      membros: 10,
      fichas: 8,
      criaturas: 3,
      npcs: 6,
      documentos: 13,
      pastas: 8,
    });
    expect(persistencia.estado.usuarios.size).toBe(5);
    expect(persistencia.estado.campanhas.size).toBe(2);
    expect(persistencia.estado.membros.size).toBe(10);
    expect(persistencia.estado.fichas.size).toBe(17);
    expect(persistencia.estado.rolagens.size).toBe(11);
    expect(persistencia.estado.pastas.size).toBe(8);
    expect(persistencia.estado.documentos.size).toBe(13);
    expect(persistencia.estado.vinculos.size).toBe(13);
  });

  it('documentos de imagem apontam para a cópia em uploads/documentos/dev', async () => {
    const persistencia = new PersistenciaEmMemoria();
    await executarSeedDevComPersistencia(persistencia, 'hash-dev');
    const imagens = [...persistencia.estado.documentos.values()].filter((item) => item.imagemUrl);
    expect(imagens.map((item) => item.imagemUrl)).toEqual([
      '/uploads/documentos/dev/planta-patio-manobras.jpg',
      '/uploads/documentos/dev/croqui-pedreira.jpg',
    ]);
  });

  it('não cria rolagens públicas para NPCs ocultos', async () => {
    const persistencia = new PersistenciaEmMemoria();
    await executarSeedDevComPersistencia(persistencia, 'hash-dev');
    const npcs = [...persistencia.estado.fichas.values()].filter(({ dados }) => 'categoria' in dados);
    expect(npcs).toHaveLength(6);
    for (const npc of npcs) expect(persistencia.estado.rolagens.has(npc.id)).toBe(false);
  });

  it('reverte toda a transação quando uma ficha falha', async () => {
    const persistencia = new PersistenciaEmMemoria();
    persistencia.falharNaFicha = 3;

    await expect(executarSeedDevComPersistencia(persistencia, 'hash-dev')).rejects.toThrow(
      'falha simulada na ficha',
    );
    expect(persistencia.estado.usuarios.size).toBe(1);
    expect(persistencia.estado.campanhas.size).toBe(0);
    expect(persistencia.estado.membros.size).toBe(0);
    expect(persistencia.estado.fichas.size).toBe(0);
  });
});
