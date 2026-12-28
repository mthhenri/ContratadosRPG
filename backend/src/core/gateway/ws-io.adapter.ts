import type { INestApplicationContext } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import type { ServerOptions } from 'socket.io';

import { criarRegraOrigem } from '../origem/origem-permitida';

/**
 * Adaptador Socket.IO com as **origens travadas em `APP_FRONTEND_ORIGEM`** (SYSTEM.SPEC §9/§10.6).
 * O decorator `@WebSocketGateway` só aceita opções estáticas; como as origens permitidas vêm do
 * `ConfigService` (proibição #10 — nunca `process.env` direto), elas são injetadas aqui, no adaptador
 * montado no `bootstrap`, e aplicadas como `cors` do servidor Socket.IO. A regra é a mesma do CORS HTTP.
 */
export class WsIoAdapter extends IoAdapter {
  private readonly origemPermitida: (origem: string | undefined) => boolean;

  constructor(aplicacao: INestApplicationContext, frontendOrigens: readonly string[]) {
    super(aplicacao);
    this.origemPermitida = criarRegraOrigem(frontendOrigens);
  }

  createIOServer(porta: number, opcoes?: ServerOptions): unknown {
    return super.createIOServer(porta, {
      ...opcoes,
      cors: {
        origin: (
          origem: string | undefined,
          callback: (erro: Error | null, permitida?: boolean) => void,
        ) => callback(null, this.origemPermitida(origem)),
      },
    });
  }
}
