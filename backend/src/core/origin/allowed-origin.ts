/**
 * Cria a regra de origem da API, usada no CORS HTTP (`main.ts`) e no Socket.IO (`WsIoAdapter`):
 * vale cada endereço de `APP_FRONTEND_ORIGEM` e, nos `https`, as prévias do mesmo projeto no
 * Cloudflare Pages, que publica uma URL por branch (`https://<hash>.<projeto>.pages.dev`). Pedido
 * sem origem não vem de um navegador em outro site e passa.
 */
export function criarRegraOrigem(
    origens: readonly string[],
): (origem: string | undefined) => boolean {
    const exatas = new Set(origens);
    const previas = origens
        .filter((origem) => origem.startsWith("https://"))
        .map((origem) => {
            const dominio = origem.replace("https://", "").replace(/\.$/, "").replace(/\./g, "\\.");
            return new RegExp(`^https://[a-z0-9-]+\\.${dominio}$`);
        });
    return (origem) =>
        !origem || exatas.has(origem) || previas.some((previa) => previa.test(origem));
}
