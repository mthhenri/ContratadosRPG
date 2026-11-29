import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { TipoDocumentoEnum, TipoDocumentoOrganizacaoEnum } from '@contratados-rpg/shared/enums';
import {
  DOCUMENTO_CONTEUDO_MAXIMO,
  DOCUMENTO_PASTA_NOME_MAXIMO,
  DOCUMENTO_PASTA_PROFUNDIDADE_MAXIMA,
  DOCUMENTO_TITULO_MAXIMO,
} from '@contratados-rpg/shared/validators';
import { describe, expect, it } from 'vitest';
import { DOCUMENTOS_DEV, PASTAS_DEV } from './documentos-dev';

/** A Biblioteca de teste respeita as mesmas regras que o backend cobra de quem cria pelo site. */
describe('DOCUMENTOS_DEV e PASTAS_DEV', () => {
  const pastaDe = (campanha: string, organizacao: TipoDocumentoOrganizacaoEnum, nome: string) =>
    PASTAS_DEV.find(
      (pasta) => pasta.campanha === campanha && pasta.organizacao === organizacao && pasta.nome === nome,
    );

  it('títulos dentro do limite e únicos por campanha', () => {
    const chaves = DOCUMENTOS_DEV.map((documento) => `${documento.campanha}:${documento.titulo}`);
    expect(new Set(chaves).size).toBe(chaves.length);
    for (const documento of DOCUMENTOS_DEV) {
      expect(documento.titulo.trim().length).toBeGreaterThan(0);
      expect(documento.titulo.length).toBeLessThanOrEqual(DOCUMENTO_TITULO_MAXIMO);
    }
  });

  it('texto tem conteúdo e nenhuma imagem; imagem tem arquivo e nenhum texto', () => {
    for (const documento of DOCUMENTOS_DEV) {
      if (documento.tipo === TipoDocumentoEnum.TEXTO) {
        expect(documento.conteudoMarkdown?.length ?? 0).toBeGreaterThan(0);
        expect(documento.conteudoMarkdown!.length).toBeLessThanOrEqual(DOCUMENTO_CONTEUDO_MAXIMO);
        expect(documento.imagem).toBeUndefined();
      } else {
        expect(documento.conteudoMarkdown).toBeUndefined();
        expect(existsSync(resolve(__dirname, 'assets', 'documentos', documento.imagem!))).toBe(true);
      }
    }
  });

  it('cada campanha tem revelados, ocultos e pelo menos uma imagem', () => {
    for (const campanha of ['campanha-codex', 'campanha-matheus']) {
      const daCampanha = DOCUMENTOS_DEV.filter((documento) => documento.campanha === campanha);
      expect(daCampanha.some((documento) => documento.revelado)).toBe(true);
      expect(daCampanha.some((documento) => !documento.revelado)).toBe(true);
      expect(daCampanha.some((documento) => documento.tipo === TipoDocumentoEnum.IMAGEM)).toBe(true);
    }
  });

  it('as pastas citadas existem na organização certa; a mesa só guarda revelados', () => {
    for (const documento of DOCUMENTOS_DEV) {
      if (documento.pastaMestre) {
        expect(pastaDe(documento.campanha, TipoDocumentoOrganizacaoEnum.MESTRE, documento.pastaMestre)).toBeDefined();
      }
      if (documento.pastaJogadores) {
        expect(documento.revelado).toBe(true);
        expect(
          pastaDe(documento.campanha, TipoDocumentoOrganizacaoEnum.JOGADOR, documento.pastaJogadores),
        ).toBeDefined();
      }
    }
  });

  it('pastas: nome no limite, mãe declarada antes e profundidade dentro do teto', () => {
    PASTAS_DEV.forEach((pasta, indice) => {
      expect(pasta.nome.length).toBeLessThanOrEqual(DOCUMENTO_PASTA_NOME_MAXIMO);
      let nivel = 1;
      let mae = pasta.mae;
      while (mae) {
        const anterior = PASTAS_DEV.slice(0, indice).find(
          (candidata) =>
            candidata.campanha === pasta.campanha &&
            candidata.organizacao === pasta.organizacao &&
            candidata.nome === mae,
        );
        expect(anterior).toBeDefined();
        nivel += 1;
        mae = anterior?.mae;
      }
      expect(nivel).toBeLessThanOrEqual(DOCUMENTO_PASTA_PROFUNDIDADE_MAXIMA);
    });
  });
});
