import { Module } from "@nestjs/common";
import { LivroController } from "./controllers/livro.controller";
import { RegraPecaController } from "./controllers/regra-peca.controller";
import { RegraPecaService } from "./services/regra-peca.service";
import { LivroRepository } from "./repositories/livro.repository";
import { LivroService } from "./services/livro.service";
import { LivroVersaoRepository } from "./repositories/livro-versao.repository";
import { RegraPecaRepository } from "./repositories/regra-peca.repository";
import { LivroPacoteController } from "./controllers/livro-pacote.controller";
import { LivroPacoteRepository } from "./repositories/livro-pacote.repository";
import { LivroPacoteService } from "./services/livro-pacote.service";

/**
 * Módulo `livro` (m11-02, m11-04) — os livros de regras no banco: cópia de trabalho (`regra_peca`),
 * fotografias (`livro_versao`), publicação e leitura por papel.
 */
@Module({
    controllers: [LivroPacoteController, LivroController, RegraPecaController],
    providers: [
        LivroPacoteRepository,
        LivroPacoteService,
        LivroRepository,
        RegraPecaRepository,
        LivroVersaoRepository,
        LivroService,
        RegraPecaService,
    ],
    exports: [LivroRepository, RegraPecaRepository, LivroVersaoRepository, LivroService, RegraPecaService],
})
export class LivroModule {}
