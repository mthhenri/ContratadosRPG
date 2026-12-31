import type { Socket } from "socket.io";
import type { JwtPayload } from "../session/jwt-payload.interface";

/** Resposta de quem pede para entrar numa sala: o cliente sabe se a permissão foi concedida. */
export interface EntradaSalaResultado {
    readonly sucesso: boolean;
}

/** Quem está nesta conexão, conferido pelo `CampanhaGateway` quando ela abriu. */
export function obterUsuarioConexao(cliente: Socket): JwtPayload | null {
    return (cliente.data as { usuario?: JwtPayload }).usuario ?? null;
}
