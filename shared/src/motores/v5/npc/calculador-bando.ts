import { CalculadorNpc, type Npc } from "./calculador-npc";

// Vários oponentes iguais numa ficha só. Defesa, DT e testes são os de um deles.
export interface Bando {
    readonly membros: number;
    readonly membro: Npc;
}

// A Vida do Bando com certo número de membros de pé.
export interface DegrauBando {
    readonly dePe: number;
    readonly maxima: number;
    readonly minima: number;
}

// Calcula a Vida de um Bando e quantos ainda estão de pé. Ele tem um turno só e não usa Socorro.
//
// Guia: "Bando" e "O Turno de Ataque".
export class CalculadorBando {
    private readonly vidaMembro: number;

    constructor(private readonly bando: Bando) {
        this.vidaMembro = new CalculadorNpc(bando.membro).calcularVida();
    }

    /** Vida = membros × Vida de um. */
    calcularVida(): number {
        return this.bando.membros * this.vidaMembro;
    }

    /** De pé = Vida atual ÷ Vida de um, para cima: o ferido ainda conta. */
    contarDePe(vidaAtual: number): number {
        return Math.max(0, Math.ceil(vidaAtual / this.vidaMembro));
    }

    /** No turno, um ataque simples por membro de pé. */
    contarAtaques(vidaAtual: number): number {
        return this.contarDePe(vidaAtual);
    }

    /** Vida = atual − dano × membros que a área pegou. Um golpe comum pega um só. */
    sofrerDano(vidaAtual: number, dano: number, atingidos = 1): number {
        // A área não pega quem já caiu.
        const pegos = Math.min(atingidos, this.contarDePe(vidaAtual));

        return Math.max(0, vidaAtual - dano * pegos);
    }

    /** O costume é quebrar quando metade cai. */
    quebrou(vidaAtual: number): boolean {
        return this.contarDePe(vidaAtual) * 2 <= this.bando.membros;
    }

    /** As marcas da ficha: entre quais Vidas cada número de membros continua de pé. */
    listarDegraus(): readonly DegrauBando[] {
        return Array.from({ length: this.bando.membros }, (_, caidos) => {
            const dePe = this.bando.membros - caidos;

            return {
                dePe, maxima: dePe * this.vidaMembro, minima: (dePe - 1) * this.vidaMembro + 1,
            };
        });
    }
}
