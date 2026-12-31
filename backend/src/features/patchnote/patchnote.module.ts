import { Module } from "@nestjs/common";
import { StorageModule } from "../../core/storage";
import { PatchnoteController } from "./controllers/patchnote.controller";
import { PatchnoteService } from "./services/patchnote.service";

/**
 * Módulo `patchnote` (pn-03) — notas de versão públicas lidas do armazenamento. Sem repository nem
 * tabela: o R2 é a fonte de verdade (ver `PatchnoteService`).
 */
@Module({
    imports: [StorageModule],
    controllers: [PatchnoteController],
    providers: [PatchnoteService],
})
export class PatchnoteModule {}
