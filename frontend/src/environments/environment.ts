/**
 * Configuração de ambiente de desenvolvimento (padrão). `apiBase` vazio mantém as chamadas
 * HTTP relativas (`/health`), que o dev-server encaminha ao backend via `proxy.conf.json`.
 * O build de produção substitui este arquivo por `environment.production.ts`
 * (fileReplacements no `angular.json`), onde `apiBase` aponta para a URL do backend no Render.
 */
export const environment = {
  producao: false,
  apiBase: '',
  /** Endereço do site da 5.0.0 (m13-04). Vazio, o link para ele não aparece. */
  enderecoSiteV5: 'http://localhost:4301',
};
