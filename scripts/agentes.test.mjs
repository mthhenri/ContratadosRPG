import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// No Windows, "bash" no PATH pode ser o do WSL; os scripts rodam no do Git.
function caminhoDoBash() {
    if (process.platform !== "win32") return "bash";
    const nucleo = execFileSync("git", ["--exec-path"], { encoding: "utf8" }).trim();
    return resolve(nucleo, "../../../bin/bash.exe");
}

// Os wrappers gravam registro em `.agentes/`, então rodam numa cópia, num repositório próprio.
function copiarWrappers() {
    const pasta = mkdtempSync(join(tmpdir(), "agentes-"));
    mkdirSync(join(pasta, "scripts/agentes"), { recursive: true });
    for (const arquivo of ["claude-delegar.sh", "_comum.sh", "cabecalho-delegado.md"]) {
        copyFileSync(join(RAIZ, "scripts/agentes", arquivo), join(pasta, "scripts/agentes", arquivo));
    }
    writeFileSync(join(pasta, "claude-duble.sh"), "#!/usr/bin/env bash\nprintf '%s\\n' \"$@\"\n");
    chmodSync(join(pasta, "claude-duble.sh"), 0o755);
    execFileSync("git", ["init", "-q"], { cwd: pasta });
    return pasta;
}

function argumentosDoClaude(modo) {
    const pasta = copiarWrappers();
    try {
        const execucao = spawnSync(caminhoDoBash(), ["scripts/agentes/claude-delegar.sh", "--modo", modo], {
            cwd: pasta,
            input: "tarefa de teste",
            encoding: "utf8",
            env: {
                ...process.env,
                CLAUDE_BIN: join(pasta, "claude-duble.sh").replaceAll("\\", "/"),
                AGENTES_CLAUDE: "on",
                AGENTES_CLAUDE_MODELO: "",
                AGENTES_PROFUNDIDADE: "0",
            },
        });
        assert.equal(execucao.status, 0, execucao.stderr);
        return execucao.stdout.split(/\r?\n/);
    } finally {
        rmSync(pasta, { recursive: true, force: true });
    }
}

test("o Claude delegado carrega só as permissões do projeto, nos dois modos", () => {
    for (const modo of ["consulta", "implementacao"]) {
        const argumentos = argumentosDoClaude(modo);
        assert.equal(argumentos[argumentos.indexOf("--setting-sources") + 1], "project", modo);
    }
});

test("o hook de profundidade vale para o Bash e para o PowerShell", () => {
    const configuracao = JSON.parse(readFileSync(join(RAIZ, ".claude/settings.json"), "utf8"));
    const grupo = configuracao.hooks.PreToolUse.find((item) =>
        item.hooks.some((hook) => hook.command.includes("hook-profundidade.sh")));
    const alcance = new RegExp(`^(?:${grupo.matcher})$`);

    for (const ferramenta of ["Bash", "PowerShell"]) {
        assert.match(ferramenta, alcance);
        const execucao = spawnSync(caminhoDoBash(), [join(RAIZ, "scripts/agentes/hook-profundidade.sh")], {
            encoding: "utf8",
            input: JSON.stringify({
                agent_id: "a1",
                tool_name: ferramenta,
                tool_input: { command: "bash scripts/agentes/codex-delegar.sh --modo consulta" },
            }),
        });
        assert.equal(execucao.status, 2, ferramenta);
    }
});
