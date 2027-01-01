// @ts-check
import eslint from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['eslint.config.mjs'],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      globals: {
        ...globals.node,
      },
      sourceType: 'commonjs',
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-floating-promises': 'warn',
      '@typescript-eslint/no-unsafe-argument': 'warn',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', ignoreRestSiblings: true }],
      quotes: ['warn', 'double', { avoidEscape: true }],
      semi: ['warn', 'always'],
      'max-len': ['warn', { code: 100, ignoreUrls: true, ignoreStrings: true, ignoreTemplateLiterals: true }],
    },
  },
  {
    // O padrão da API (PADRAO.md). Cada módulo entra aqui quando passa para ele.
    files: ['src/core/generics/**/*.ts', 'src/features/{usuario,impersonacao,patchnote,rolagem,campanha-projecao,autenticacao,ficha-agente,calendario,pagina-caderno,cena,quadro-propagacao,quadro,livro,campanha,documento,encontro,ficha}/**/*.ts'],
    ignores: ['**/*.spec.ts', '**/*-spec.ts', '**/generated-dtos.ts'],
    rules: {
      'no-restricted-syntax': ['error', {
        selector: 'ReturnStatement > .argument:not(Identifier):not(Literal)',
        message: 'O return só devolve o que já está pronto. Monte o DTO na linha de antes.',
      }, {
        selector: 'ObjectExpression > SpreadElement, ObjectPattern > RestElement',
        message: 'Objeto não se monta com spread. Escreva cada propriedade.',
      }, {
        // Os decorators e o `criarEntidade` são declarações, e ficam de fora.
        selector: ':not(Decorator) > CallExpression:not([callee.name="criarEntidade"]) > ObjectExpression',
        message: 'Declare o objeto antes, numa variável com o nome do DTO.',
      }, {
        selector: 'ArrowFunctionExpression',
        message: 'Não há função no meio do método. Use um laço ou um método com nome.',
      }, {
        selector: 'Decorator > CallExpression[callee.name="Body"]',
        message: 'Use @BodyOrEmpty(): sem corpo, o @Body() entrega undefined e a rota responde 500.',
      }],
      'object-curly-newline': ['error', { ObjectExpression: { multiline: true, minProperties: 1 } }],
      'object-property-newline': 'error',
      'object-shorthand': ['error', 'never'],
      'max-len': ['error', { code: 120, ignoreUrls: true, ignoreStrings: true, ignoreTemplateLiterals: true }],
    },
  },
);
