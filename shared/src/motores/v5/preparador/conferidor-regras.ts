import { conferirInstalados } from "../amplificadores";
import { ConferidorAtributos } from "../atributos";
import { LeitorClasse, type Formacao } from "../classes";
import { HabilidadeEnum, MaestriaEnum } from "../enums";
import { ConferidorEquipamento, LeitorModificacoes } from "../equipamento";
import { CalculadorFicha } from "../ficha";
import { ConferidorFragmentos } from "../fragmentos";
import type { AgenteFichaDto as Ficha } from "../gravacao/gravacao.dtos";
import { conferirMutacoes, ConferidorMelhorias } from "../habilidades";
import { conferirOrigem, conferirPersonalidade } from "../identidade";
import { conferirMaestria } from "../maestrias";
import type { Falha } from "./conferencia";
import { LeitorFicha } from "./leitor-ficha";

// Passa uma ficha que já está no formato pelas regras do livro. Cada motor confere o próprio
// assunto, e aqui as respostas ganham o lugar da ficha em que estão. Tudo é aviso: o Mestre pode
// abrir exceção.
export class ConferidorRegras {
    private readonly leitor: LeitorFicha;
    private readonly formacao: Formacao;
    private readonly classe: LeitorClasse;
    private readonly melhorias: ConferidorMelhorias;

    constructor(private readonly ficha: Ficha) {
        this.leitor = new LeitorFicha(ficha);
        this.formacao = this.leitor.obterFormacao();
        this.classe = new LeitorClasse(this.formacao);

        this.melhorias = new ConferidorMelhorias({
            ...this.formacao,
            nivel: ficha.escolhas.nivel,
            escolhas: this.leitor.listarEscolhasNivel(),
        });
    }

    /** O que não segue o livro, na ordem da ficha. Vazio quando está tudo certo. */
    listarFalhas(): readonly Falha[] {
        return [
            ...apontar("escolhas.formacao", this.classe.conferirArquetipo()),
            ...apontar("escolhas.atributos", this.conferirAtributos()),
            ...apontar("escolhas.maestria", this.conferirMaestria()),
            ...apontar("escolhas.personalidade", this.conferirPersonalidade()),
            ...apontar("escolhas.origem", this.conferirOrigem()),
            ...apontar("escolhas.habilidades", this.conferirHabilidades()),
            ...apontar("escolhas.mutacoes", conferirMutacoes(this.ficha.escolhas.mutacoes)),
            ...this.conferirModificacoes(),
            ...apontar("escolhas.itens", this.conferirEquipamento()),
            ...apontar("escolhas.fragmentos", this.conferirFragmentos()),
            ...apontar("escolhas.amplificadores", this.conferirAmplificadores()),
        ];
    }

    private conferirAtributos(): readonly string[] {
        const { atributos, maestria, nivel, pontosHerdados } = this.ficha.escolhas;

        return new ConferidorAtributos(atributos).conferirTotal({
            nivel,
            classe: this.classe.listarPontosBonus().length,
            ...pontosHerdados,
            temMaestria: maestria !== null,
        });
    }

    private conferirMaestria(): readonly string[] {
        const { atributos, maestria } = this.ficha.escolhas;

        return maestria ? conferirMaestria(maestria, atributos) : [];
    }

    private conferirPersonalidade(): readonly string[] {
        const { personalidade } = this.ficha.escolhas;

        if (!personalidade) return ["Falta a Personalidade."];

        return conferirPersonalidade(personalidade, this.melhorias.contarFortificacoes());
    }

    private conferirOrigem(): readonly string[] {
        const { escolhas: { origem }, estado: { amaldicoado } } = this.ficha;

        if (!origem) return ["Falta a Origem."];

        return conferirOrigem({
            ...origem, amaldicoado, ehExperimento: this.classe.ehExperimento(),
        });
    }

    private conferirHabilidades(): readonly string[] {
        const problemas = this.melhorias.listarProblemas();

        return this.leitor.faltaPeculiaridade()
            ? [...problemas, "Falta a Peculiaridade."] : problemas;
    }

    /** As de cada item, no lugar dele na lista. O item inventado na mesa não segue as do livro. */
    private conferirModificacoes(): readonly Falha[] {
        const { escolhas, estado } = this.ficha;

        return escolhas.itens.flatMap(({ item, ...posto }, indice) => {
            if (!item) return [];

            // O modificado no mercado irregular também não olha a patente.
            const montado = posto.montado || posto.irregular;
            const leitor = new LeitorModificacoes({ ...posto, item, montado });

            return apontar(`escolhas.itens[${indice}]`, leitor.listarProblemas(estado.patente));
        });
    }

    private conferirEquipamento(): readonly string[] {
        const { habilidades, maestria } = this.ficha.escolhas;

        return new ConferidorEquipamento({
            itens: this.leitor.listarItensLivro(),
            paiol: habilidades.some(({ habilidade }) => habilidade === HabilidadeEnum.PAIOL),
            maoPesada: maestria === MaestriaEnum.MAO_PESADA,
        }).listarProblemas();
    }

    private conferirFragmentos(): readonly string[] {
        const { fragmentos } = this.ficha.escolhas;

        return new ConferidorFragmentos(fragmentos, this.leitor.listarItensLivro())
            .listarProblemas();
    }

    private conferirAmplificadores(): readonly string[] {
        const { amplificadores } = this.ficha.escolhas;

        // Sem o arquétipo certo, a ficha não tem conta, e o limite sai dela.
        if (this.classe.conferirArquetipo().length > 0) return [];

        const { limiteAmplificadores } = new CalculadorFicha(this.leitor.montarAgente()).calcular();

        return conferirInstalados(amplificadores, limiteAmplificadores.total);
    }
}

function apontar(lugar: string, textos: readonly string[]): readonly Falha[] {
    return textos.map((texto) => ({ lugar, texto }));
}
