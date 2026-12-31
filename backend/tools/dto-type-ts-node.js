const { vite: { transform } } = require("./dto-type.js");

/* Os scripts de tools/ rodam pelo ts-node, que carrega este arquivo pelo tsconfig.json. */

const compilador = process[Symbol.for("ts-node.register.instance")];

if (compilador) {
    const compilar = compilador.compile;
    compilador.compile = (codigo, caminho, linha) => {
        return compilar(transform(codigo, caminho) ?? codigo, caminho, linha);
    };
}
