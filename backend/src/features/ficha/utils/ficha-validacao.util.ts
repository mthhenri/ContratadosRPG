import type {
    FichaCriaturaDadosDto,
    FichaHabilidadeDto,
    FichaIdentidadeDto,
    FichaImagemFocoDto,
    FichaJogadorDadosDto,
    FichaOrigemDto,
    FichaRecuperadaDto,
    FichaVitalidadeAlterarDto,
} from "@contratados-rpg/shared/dtos/ficha";
import { ClasseEnum, ItemCategoriaEnum, TipoFichaEnum } from "@contratados-rpg/shared/enums";
import type { MotorFicha } from "@contratados-rpg/shared/motores/motor";
import { BusinessException } from "../../../core/exceptions";

const COR_HEXADECIMAL = /^#[0-9A-Fa-f]{6}$/;
const ESPACO = /\s/;
const UNIDADES_DE_MUNICAO: readonly string[] = ["CENA", "DISPARO"];

export function validarTipoFicha(ficha: FichaRecuperadaDto, tipo: TipoFichaEnum): void {
    // SQL resolve sempre tipo; o contrato legado ainda o declara opcional (m4-03).
    if (ficha.tipo !== undefined && ficha.tipo !== tipo) {
        throw new BusinessException("Tipo de ficha incompatível com esta operação");
    }
}

/**
 * Valida o documento de jogo salvo contra o motor de regras dela (§11 camada 2) — o
 * documento vence (proibição #27).
 *
 * **Revisto em m3-10 — liberdade total de edição.** O backend **não trava mais faixas do estado
 * salvo**: caíram as coerções "Nível/atributo dentro do limite de classe" e "Vida/Energia atual ≤
 * máximo" (o mestre/jogador reflete eventos de campanha; a atual pode exceder a máxima, que é
 * stored/editável — §10.4/§11). A única regra de domínio que permanece na ficha é a **Maestria**:
 * `null` ou um atributo com `MAESTRIA_PONTOS_MINIMO`+ pontos (`maestriaValida`, única por
 * construção). Incoerência → `BusinessException`.
 */
export function validarDadosContraRegras(dados: FichaJogadorDadosDto, motor: MotorFicha): void {
    if (!motor.maestriaValida(dados.atributos, dados.maestria)) {
        const minimo = motor.obterPontosMinimosMaestria();

        throw new BusinessException(
            `Maestria inválida: o atributo "${dados.maestria}" precisa existir e ter ${minimo}+ pontos`,
        );
    }

    validarFormaIdentidade(dados.identidade, dados.classe, dados.habilidades, motor);
    validarContagensMunicao(dados);
}

/** Valida o documento de criatura contra o motor da ficha (`m4-02`), o único árbitro. */
export function validarDadosCriaturaContraRegras(dados: FichaCriaturaDadosDto, motor: MotorFicha): void {
    const { violacoes } = motor.validarFichaCriatura(dados);

    if (violacoes.length > 0) {
        throw new BusinessException(`Ficha de criatura inválida: ${violacoes.join("; ")}`);
    }
}

/**
 * Valida a **forma** da cor de identidade visual da ficha (m3-61, §11 camada 1): ausente/`null`
 * é sempre válido (sem cor definida); presente, precisa ser hex de 6 dígitos (`#rrggbb`) — o
 * mesmo formato que `<input type="color">` sempre produz no frontend. Sem trava de contraste
 * (ao contrário do accent de tema, M1) — decisão explícita da spec, o picker é livre.
 */
export function validarCor(cor: string | null | undefined): void {
    if (cor === null || cor === undefined) {
        return;
    }

    if (!COR_HEXADECIMAL.test(cor)) {
        throw new BusinessException("Cor inválida: use o formato hexadecimal #RRGGBB");
    }
}

/** Enquadramento do avatar (ajuste pós-mockup) — `x`/`y` percentuais, `escala` o zoom. */
export function validarImagemFoco(foco: FichaImagemFocoDto | null | undefined): void {
    if (foco === null || foco === undefined) {
        return;
    }

    if (foco.x < 0 || foco.x > 100 || foco.y < 0 || foco.y > 100) {
        throw new BusinessException("Enquadramento inválido: x/y devem estar entre 0 e 100");
    }

    if (foco.escala < 1 || foco.escala > 3) {
        throw new BusinessException("Enquadramento inválido: escala deve estar entre 1 e 3");
    }
}

/** Só Vida e Energia atuais, e só as que vieram. */
export function extrairVitalidade(vitalidade: FichaVitalidadeAlterarDto | null | undefined): FichaVitalidadeAlterarDto {
    const informada: { vidaAtual?: number; energiaAtual?: number } = {};

    if (vitalidade?.vidaAtual !== undefined) {
        informada.vidaAtual = vitalidade.vidaAtual;
    }

    if (vitalidade?.energiaAtual !== undefined) {
        informada.energiaAtual = vitalidade.energiaAtual;
    }

    return informada;
}

export function validarVitalidade(vitalidade: FichaVitalidadeAlterarDto): void {
    let informados = 0;
    let todosInteiros = true;

    for (const valor of [vitalidade.vidaAtual, vitalidade.energiaAtual]) {
        if (valor !== undefined) {
            informados += 1;

            if (!Number.isInteger(valor)) {
                todosInteiros = false;
            }
        }
    }

    const vidaNegativa = vitalidade.vidaAtual !== undefined && vitalidade.vidaAtual < 0;

    if (!informados || !todosInteiros || vidaNegativa) {
        throw new BusinessException("Informe Vida atual (não negativa) e/ou Energia atual como inteiros");
    }
}

/** Protege o JSONB contra saldo impossível de munição, inclusive clientes externos. */
function validarContagensMunicao(dados: FichaJogadorDadosDto): void {
    for (const item of dados.inventario.itens) {
        const contagem = item.contagemMunicao;

        if (!contagem) {
            continue;
        }

        const elegivel =
            item.categoria === ItemCategoriaEnum.MUNICOES ||
            (item.categoria === ItemCategoriaEnum.FRAGMENTO_CONSTRUTOR &&
                item.categoriaEmprestada === ItemCategoriaEnum.MUNICOES);

        if (
            !elegivel ||
            !Number.isInteger(contagem.atual) ||
            !Number.isInteger(contagem.maxima) ||
            contagem.atual < 0 ||
            contagem.maxima < 0 ||
            contagem.atual > contagem.maxima ||
            !UNIDADES_DE_MUNICAO.includes(contagem.unidade)
        ) {
            throw new BusinessException("Contagem de munição inválida");
        }
    }
}

/**
 * Valida a **forma** do bloco `identidade` (m3-24, §11 camada 1 — não trava faixa, só forma):
 * Personalidade uma única palavra (sem espaço interno, aparada), Origem com `nome`/`descricao`/
 * `saberDeCampo` preenchidos e exatamente 2 Formações, cada bônus de Formação existente em
 * `FORMACOES` com `parametro` presente quando a definição exige, `texto` sempre obrigatório
 * (inclusive no bônus custom `bonus: null`) e Especialidade com `gatilho`/`efeito` preenchidos
 * (`efeito` é texto livre — o Mestre arbitra o teto de poder, `sistema-v4.1.3.md` "⬦
 * Especialidade" não lista um catálogo fechado como a Formação lista). Reusa o catálogo de
 * Formações do motor da ficha (m3-23) — nenhuma regra de conteúdo é reimplementada aqui
 * (proibições #26/#28). Ficha sem `identidade` (anterior à m3-23) não valida nada.
 *
 * **Experimento + Peculiaridade zera a Origem (m3-41).** `classe`/`habilidades` entram só pra essa
 * checagem — `experimentoComPeculiaridade` (motor da ficha) reusa o mesmo catálogo que
 * já descreve a habilidade "Peculiaridade" das três subclasses de Experimento.
 */
function validarFormaIdentidade(
    identidade: FichaIdentidadeDto | undefined,
    classe: ClasseEnum,
    habilidades: readonly FichaHabilidadeDto[],
    motor: MotorFicha,
): void {
    if (!identidade) {
        return;
    }

    if (identidade.personalidade !== null && ESPACO.test(identidade.personalidade)) {
        throw new BusinessException("Personalidade inválida: precisa ser uma única palavra, sem espaços");
    }

    if (identidade.origem === null) {
        return;
    }

    if (motor.experimentoComPeculiaridade(classe, habilidades)) {
        throw new BusinessException(
            "Origem inválida: um Experimento com a habilidade Peculiaridade não pode ter Origem — " +
                "a Peculiaridade substitui os bônus de Origem",
        );
    }

    validarFormaOrigem(identidade.origem, motor);
}

/**
 * Valida a forma da Origem (m3-24), incluindo os textos livres obrigatórios (`nome`/
 * `saberDeCampo` — `descricao` é opcional) e a **Especialidade acoplada** (m3-41 — Entregável 3):
 * `especialidade` é campo obrigatório de `FichaOrigemDto` (nunca existe Origem sem Especialidade,
 * por construção do contrato); esta validação garante que nenhum dos textos obrigatórios chega
 * **vazio/incompleto** — mesma exigência já feita para o `texto` de cada Formação.
 */
function validarFormaOrigem(origem: FichaOrigemDto, motor: MotorFicha): void {
    if (!origem.nome.trim()) {
        throw new BusinessException("Origem inválida: o nome é obrigatório");
    }

    if (!origem.saberDeCampo.trim()) {
        throw new BusinessException("Origem inválida: o Saber de Campo é obrigatório");
    }

    if (origem.formacao.length !== 2) {
        throw new BusinessException("Origem inválida: a Formação precisa ter exatamente 2 entradas");
    }

    for (const formacaoAplicada of origem.formacao) {
        if (!formacaoAplicada.texto) {
            throw new BusinessException("Formação inválida: o texto é obrigatório");
        }

        if (formacaoAplicada.bonus !== null) {
            const definicao = motor.obterFormacao(formacaoAplicada.bonus);

            if (!definicao) {
                throw new BusinessException(`Formação inválida: bônus "${formacaoAplicada.bonus}" não existe`);
            }

            if (definicao.parametro !== null && !formacaoAplicada.parametro) {
                throw new BusinessException(`Formação inválida: "${definicao.rotulo}" exige parâmetro`);
            }
        }
    }

    if (!origem.especialidade.gatilho.trim()) {
        throw new BusinessException("Especialidade inválida: o gatilho é obrigatório");
    }

    if (!origem.especialidade.efeito.trim()) {
        throw new BusinessException("Especialidade inválida: o efeito é obrigatório");
    }
}

/**
 * Impõe a imutabilidade de Personalidade e Origem já definidas, só para o **dono** da ficha
 * (m3-24 — "trava para o dono, o mestre passa"): `docs/core/sistema-v4.1.3.md` — "Assim que
 * receber a descrição e efeito de sua personalidade, ela não poderá mais ser mudada" e "Uma vez
 * definida, a Origem não pode ser alterada." O mestre é quem constrói as duas (erro de digitação
 * precisa de conserto) e o sistema não versiona ficha (SYSTEM.SPEC) — por isso só o dono é
 * travado. Campo a campo: travar Personalidade não trava Origem; definir pela primeira vez
 * (`null` → valor) é sempre permitido, inclusive ao dono.
 */
export function validarImutabilidadeIdentidade(
    identidadeAtual: FichaIdentidadeDto | undefined,
    identidadeNova: FichaIdentidadeDto | undefined,
): void {
    const personalidadeAtual = identidadeAtual?.personalidade ?? null;
    const personalidadeNova = identidadeNova?.personalidade ?? null;

    if (personalidadeAtual !== null && personalidadeNova !== personalidadeAtual) {
        throw new BusinessException("Personalidade já definida — imutável para o dono da ficha");
    }

    const origemAtual = identidadeAtual?.origem ?? null;

    if (origemAtual !== null && !origensIguais(origemAtual, identidadeNova?.origem ?? null)) {
        throw new BusinessException("Origem já definida — imutável para o dono da ficha");
    }
}

/**
 * Trava o Contrato (m3-40) para o **dono** — só o mestre da campanha define/altera o número
 * (o front já esconde o lápis; aqui é a validação autoritativa, mesmo padrão de
 * `validarImutabilidadeIdentidade`). O dono nunca dispara este caminho pra Contrato; se o
 * payload trouxer um valor diferente do persistido (ex.: chamada direta à API), rejeita.
 */
export function validarContratoSomenteMestre(
    contratoAtual: string | undefined,
    contratoNovo: string | undefined,
): void {
    if ((contratoNovo ?? "") !== (contratoAtual ?? "")) {
        throw new BusinessException("Contrato só pode ser alterado pelo Mestre");
    }
}

/**
 * Igualdade estrutural de duas Origens — usada só pela trava de imutabilidade (m3-24): compara
 * campo a campo, não por referência/serialização, porque o payload que o dono reenvia é a mesma
 * Origem persistida, só reconstruída pelo cliente (a ordem das chaves não é garantida).
 */
function origensIguais(atual: FichaOrigemDto, nova: FichaOrigemDto | null): boolean {
    if (!nova) {
        return false;
    }

    let iguais =
        atual.nome === nova.nome &&
        atual.descricao === nova.descricao &&
        atual.saberDeCampo === nova.saberDeCampo &&
        atual.especialidade.gatilho === nova.especialidade.gatilho &&
        atual.especialidade.efeito === nova.especialidade.efeito &&
        atual.formacao.length === nova.formacao.length;

    for (const [indice, formacaoAtual] of atual.formacao.entries()) {
        const formacaoNova = nova.formacao[indice];

        if (
            formacaoAtual.bonus !== formacaoNova?.bonus ||
            formacaoAtual.parametro !== formacaoNova?.parametro ||
            formacaoAtual.texto !== formacaoNova?.texto
        ) {
            iguais = false;
        }
    }

    return iguais;
}

/**
 * Precedência da ocultação sobre a concessão (§14, fix-ficha-oculta-concessao-e-leitura): uma
 * ficha de `JOGADOR` vinculada a campanha e marcada `oculta` não é lida por concessão — a linha
 * de `usuario_ficha_acesso` continua gravada, só fica **suspensa** até a ficha ser exibida de
 * novo. Dono e mestre são decididos antes deste teste. Criatura/NPC não entram: nelas a própria
 * concessão é a revelação. Ficha solta também não: sem campanha, não há esquadrão do qual ocultar.
 * Mesmo predicado das consultas `FichaRepository.listarVisiveisParaUsuario` e
 * `CampanhaRepository.listarPorUsuario` (SQL não chama a service).
 */
export function concessaoSuspensaPorOcultacao(ficha: FichaRecuperadaDto): boolean {
    const suspensa =
        ficha.campanhaId !== null && ficha.oculta && (ficha.tipo ?? TipoFichaEnum.JOGADOR) === TipoFichaEnum.JOGADOR;

    return suspensa;
}
