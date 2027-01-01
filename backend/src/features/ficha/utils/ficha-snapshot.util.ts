import type {
    FichaDerivadosDto,
    FichaJogadorDadosDto,
    FichaNpcDadosDto,
    FichaRecuperadaDto,
    FichaVitalidadeAlterarDto,
} from "@contratados-rpg/shared/dtos/ficha";
import type { MotorFicha } from "@contratados-rpg/shared/motores/motor";
import { obterMotorDoRegistro } from "../../../core/motor";
import { copyWith } from "../../../core/utils/copy-with.util";
import { PRESET_INICIATIVA_PADRAO } from "../ficha-presets-padrao";

/**
 * Preenche o **snapshot** de derivados no `dados` **na criação** (m3-10 — "nada é exclusivamente
 * calculado"): calcula uma vez pelo motor da ficha e grava Vida/Energia máximas (`estado`) e o
 * bloco `derivados` (Defesa, Deslocamento, Dano, Percepção, Inventário, Hab./turno…), que a partir
 * daí são editáveis e nunca recalculados. Respeita valores já enviados pelo cliente (só preenche os
 * ausentes) — a `alterarFicha` **não** passa por aqui, preservando o que foi editado.
 *
 * **Delta de Formação da Origem (m3-41).** Quando o backend precisa calcular `derivados` do zero
 * (cliente não enviou) e a ficha já chega com `identidade.origem` definida, o snapshot já nasce
 * com o delta da Formação aplicado (`aplicarFormacaoAosDerivados`) — mesmo cálculo que o frontend
 * faz ao vivo (`ficha-visualizacao.component.ts`) e ao trocar a Origem (`ajustarOrigem`,
 * `visualizar.page.ts`), agora também coberto quando é o **backend** quem deriva o snapshot pela
 * primeira vez. Cliente que já manda `derivados` pronto (fluxo normal da UI) não passa por aqui —
 * ele já aplicou o delta antes de enviar.
 */
export function aplicarSnapshotDeMaximos(dados: FichaJogadorDadosDto, motor: MotorFicha): FichaJogadorDadosDto {
    const vidaMaxima = dados.estado.vidaMaxima ?? calcularVidaMaxima(dados, motor);
    const energiaMaxima = dados.estado.energiaMaxima ?? calcularEnergiaMaxima(dados, motor);
    const derivados = dados.derivados ?? calcularDerivadosComOrigem(dados, motor);

    const maximos = {
        vidaMaxima: vidaMaxima,
        energiaMaxima: energiaMaxima,
    };

    const estado = copyWith(dados.estado, maximos);

    const snapshot = {
        estado: estado,
        derivados: derivados,
    };

    const comSnapshot = copyWith(dados, snapshot);

    return comSnapshot;
}

function calcularVidaMaxima(dados: FichaJogadorDadosDto, motor: MotorFicha): number {
    const entrada: Parameters<MotorFicha["calcularVida"]>[0] = {
        classe: dados.classe,
        nivel: dados.nivel,
        vigor: dados.atributos.vigor,
        habilidades: dados.habilidades,
    };

    const vida = motor.calcularVida(entrada);

    return vida;
}

function calcularEnergiaMaxima(dados: FichaJogadorDadosDto, motor: MotorFicha): number {
    const entrada: Parameters<MotorFicha["calcularEnergia"]>[0] = {
        classe: dados.classe,
        nivel: dados.nivel,
        destreza: dados.atributos.destreza,
    };

    const energia = motor.calcularEnergia(entrada);

    return energia;
}

/**
 * Garante o preset de Iniciativa (m3-47) em toda ficha nova, sem duplicar caso o cliente já
 * tenha enviado um preset de mesmo nome (ex.: wizard futuro que replique a mesma semente).
 */
export function aplicarPresetIniciativa(dados: FichaJogadorDadosDto): FichaJogadorDadosDto {
    const rolagens = dados.rolagens ?? [];

    for (const preset of rolagens) {
        if (preset.nome === PRESET_INICIATIVA_PADRAO.nome) {
            return dados;
        }
    }

    const alteracoes = {
        rolagens: rolagens.concat(PRESET_INICIATIVA_PADRAO),
    };

    const comPreset = copyWith(dados, alteracoes);

    return comPreset;
}

/** `calcularDerivados` cru + delta de Formação da Origem, quando `identidade.origem` já está definida. */
function calcularDerivadosComOrigem(dados: FichaJogadorDadosDto, motor: MotorFicha): FichaDerivadosDto {
    const derivadosBase = motor.calcularDerivados(dados.classe, dados.nivel, dados.atributos, dados.habilidades);
    const formacao = dados.identidade?.origem?.formacao ?? [];

    if (!formacao.length) {
        return derivadosBase;
    }

    const derivados = motor.aplicarFormacaoAosDerivados(derivadosBase, formacao);

    return derivados;
}

/** Morrendo segue a Vida; sem a marca no documento novo, vale a que já estava gravada. */
export function resolverCondicoesNpc(
    dados: FichaNpcDadosDto,
    motor: MotorFicha,
    anteriores?: FichaNpcDadosDto,
): FichaNpcDadosDto {
    const vitalidade: Parameters<MotorFicha["resolverMorrendo"]>[0] = {
        vidaAtual: dados.vidaAtual,
        morrendo: dados.condicoes?.morrendo ?? anteriores?.condicoes?.morrendo ?? false,
    };

    const condicoes = {
        morrendo: motor.resolverMorrendo(vitalidade),
    };

    const alteracoes = {
        condicoes: condicoes,
    };

    const comCondicoes = copyWith(dados, alteracoes);

    return comCondicoes;
}

/**
 * Deriva o Machucado (I-032) a partir da Vida quando `estado` traz `vidaAtual` — histerese de
 * `resolverMachucadoPelaVida` (motor da ficha): liga em ≤ 50%, mantém entre 50%-99%,
 * desliga só em 100%. Não altera nada quando só `energiaAtual` mudou (Vida intacta) — o toggle
 * manual (Anestesia etc., `ajustarCondicoes`) continua valendo até a próxima mudança de Vida.
 */
export function resolverMachucadoNaVitalidade(
    ficha: FichaRecuperadaDto,
    estado: FichaVitalidadeAlterarDto,
): FichaVitalidadeAlterarDto & { readonly machucado?: boolean } {
    if (estado.vidaAtual === undefined) {
        return estado;
    }

    const estadoAtual = ficha.dados.estado;

    const vitalidade: Parameters<MotorFicha["resolverMachucadoPelaVida"]>[0] = {
        vidaAtual: estado.vidaAtual,
        vidaMaxima: estadoAtual.vidaMaxima,
        machucado: estadoAtual.machucado ?? false,
    };

    const alteracoes = {
        machucado: obterMotorDoRegistro(ficha).ficha.resolverMachucadoPelaVida(vitalidade),
    };

    const comMachucado = copyWith(estado, alteracoes);

    return comMachucado;
}
