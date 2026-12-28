import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { Injectable } from '@nestjs/common';
import { config as carregarVariaveisDeAmbiente } from 'dotenv';

export function resolverCaminhoVariaveisDeAmbiente(
  diretorioAtual: string,
  arquivoExiste: (caminho: string) => boolean = existsSync,
): string {
  const candidatos = [resolve(diretorioAtual, '.env'), resolve(diretorioAtual, '..', '.env')];
  return candidatos.find(arquivoExiste) ?? candidatos[0];
}

/** Conexão com o PostgreSQL local/produção (SYSTEM.SPEC §10.6). */
export interface ConfiguracaoBanco {
  host: string;
  porta: number;
  nome: string;
  usuario: string;
  senha: string;
}

/** Emissão e expiração do JWT (SYSTEM.SPEC §10.6, consumido a partir do M2). */
export interface ConfiguracaoJwt {
  secreto: string;
  expiracao: string;
}

/** Porta, ambiente e origens dos sites (CORS + Socket.IO) da aplicação. */
export interface ConfiguracaoAplicacao {
  porta: number;
  ambiente: string;
  /** Um endereço por site: o da 4.1.4 e o da 5.0.0 usam a mesma API (m13-02). */
  frontendOrigens: string[];
}

/**
 * Armazenamento de blob (avatar da ficha, m3-62) — toggle explícito entre disco local (dev) e
 * Cloudflare R2 (produção). Union discriminada por `provedor`: as credenciais R2 só existem —
 * e só são lidas via `obterVariavelObrigatoria` — quando `provedor === 'r2'`.
 */
export type ConfiguracaoArmazenamento =
  | { provedor: 'local' }
  | {
      provedor: 'r2';
      r2AccountId: string;
      r2AccessKeyId: string;
      r2SecretAccessKey: string;
      r2Bucket: string;
      r2UrlPublica: string;
    };

/**
 * Único ponto de leitura de variáveis de ambiente da aplicação (Proibição #10 —
 * `process.env` nunca direto fora daqui). Carrega o `.env` da raiz do repositório (mesmo
 * arquivo lido pelo Docker Compose e pelo `knexfile.ts`) e expõe getters tipados por
 * grupo, conforme SYSTEM.SPEC §10.6.
 */
@Injectable()
export class ConfigService {
  constructor() {
    carregarVariaveisDeAmbiente({ path: resolverCaminhoVariaveisDeAmbiente(process.cwd()) });
  }

  /** Retorna a configuração de conexão com o banco (`DB_*`). */
  obterConfiguracaoBanco(): ConfiguracaoBanco {
    return {
      host: this.obterVariavelObrigatoria('DB_HOST'),
      porta: Number(this.obterVariavelObrigatoria('DB_PORT')),
      nome: this.obterVariavelObrigatoria('DB_NOME'),
      usuario: this.obterVariavelObrigatoria('DB_USUARIO'),
      senha: this.obterVariavelObrigatoria('DB_SENHA'),
    };
  }

  /** Retorna a configuração de emissão do JWT (`JWT_*`). */
  obterConfiguracaoJwt(): ConfiguracaoJwt {
    return {
      secreto: this.obterVariavelObrigatoria('JWT_SECRETO'),
      expiracao: this.obterVariavelObrigatoria('JWT_EXPIRACAO'),
    };
  }

  /**
   * Retorna a configuração geral da aplicação (`APP_*`). `APP_FRONTEND_ORIGEM` aceita vários endereços
   * separados por espaço (vírgula separa variáveis no `--set-env-vars` do Cloud Run).
   */
  obterConfiguracaoAplicacao(): ConfiguracaoAplicacao {
    return {
      porta: Number(this.obterVariavelObrigatoria('APP_PORTA')),
      ambiente: this.obterVariavelObrigatoria('APP_AMBIENTE'),
      frontendOrigens: this.obterVariavelObrigatoria('APP_FRONTEND_ORIGEM').split(/\s+/).filter(Boolean),
    };
  }

  /**
   * Retorna a configuração de armazenamento de blob (`ARMAZENAMENTO_*`, m3-62). `provedor` é
   * sempre obrigatória; as cinco variáveis `ARMAZENAMENTO_R2_*` só são lidas (e exigidas) quando
   * `provedor === 'r2'` — em `local` nenhuma delas é necessária para rodar.
   */
  obterConfiguracaoArmazenamento(): ConfiguracaoArmazenamento {
    const provedor = this.obterVariavelObrigatoria('ARMAZENAMENTO_PROVEDOR');
    if (provedor !== 'local' && provedor !== 'r2') {
      throw new Error(
        `Variável de ambiente ARMAZENAMENTO_PROVEDOR inválida: "${provedor}" (esperado "local" ou "r2")`,
      );
    }
    if (provedor === 'local') {
      return { provedor };
    }
    return {
      provedor,
      r2AccountId: this.obterVariavelObrigatoria('ARMAZENAMENTO_R2_ACCOUNT_ID'),
      r2AccessKeyId: this.obterVariavelObrigatoria('ARMAZENAMENTO_R2_ACCESS_KEY_ID'),
      r2SecretAccessKey: this.obterVariavelObrigatoria('ARMAZENAMENTO_R2_SECRET_ACCESS_KEY'),
      r2Bucket: this.obterVariavelObrigatoria('ARMAZENAMENTO_R2_BUCKET'),
      r2UrlPublica: this.obterVariavelObrigatoria('ARMAZENAMENTO_R2_URL_PUBLICA'),
    };
  }

  private obterVariavelObrigatoria(nome: string): string {
    const valor = process.env[nome];
    if (!valor) {
      throw new Error(`Variável de ambiente obrigatória ausente: ${nome}`);
    }
    return valor;
  }
}
