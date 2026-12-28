// @ts-check
import eslint from '@eslint/js';
import globals from 'globals';
import { resolve } from 'node:path';
import tseslint from 'typescript-eslint';
import motoresSeparados from './tools/eslint/motores-separados.mjs';

export default tseslint.config(
  {
    ignores: ['dist', 'eslint.config.mjs'],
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
      quotes: ['warn', 'double', { avoidEscape: true }],
      semi: ['warn', 'always'],
      'max-len': ['warn', { code: 100, ignoreUrls: true, ignoreStrings: true, ignoreTemplateLiterals: true }],
    },
  },
  {
    // Trava entre as contas da 4.1.4 e as da 5.0.0 (m12-04).
    plugins: { local: { rules: { 'motores-separados': motoresSeparados } } },
    rules: {
      'local/motores-separados': ['error', { raiz: resolve(import.meta.dirname, 'src') }],
    },
  },
);
