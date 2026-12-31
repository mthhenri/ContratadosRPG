import { defineConfig } from 'vitest/config';
import { vite as dtoTipo } from './tools/dto-type.js';

/**
 * Configuração de testes do backend (Vitest, mesmo runner do `shared/`). Os testes de
 * service são unitários: instanciam a service com colaboradores dublados (repositório e
 * `JwtService`), sem subir o container Nest nem tocar o banco.
 */
export default defineConfig({
  plugins: [dtoTipo],
  test: {
    environment: 'node',
    include: ['src/**/*.spec.ts', 'tools/**/*.spec.ts'],
  },
});
