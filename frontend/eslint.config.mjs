// @ts-check
import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import angular from 'angular-eslint';

export default tseslint.config(
  {
    ignores: ['dist', 'out-tsc', '.angular', 'eslint.config.mjs'],
  },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.recommended,
      ...angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' },
      ],
      // `attribute` liberado (ui-01) só para os primitivos de `shared/ui` que precisam vestir o
      // elemento nativo do consumidor em vez de embrulhá-lo — `<button app-botao>`, no padrão do
      // `<button matButton>`. Sem isso, cada botão ganharia um nó a mais dentro de containers
      // flex/grid com `gap`. O prefixo `app` continua obrigatório nos dois tipos.
      '@angular-eslint/component-selector': [
        'error',
        { type: ['element', 'attribute'], prefix: 'app', style: 'kebab-case' },
      ],
      quotes: ['warn', 'double', { avoidEscape: true }],
      semi: ['warn', 'always'],
      'max-len': ['warn', { code: 100, ignoreUrls: true, ignoreStrings: true, ignoreTemplateLiterals: true }],
      // As contas chegam por `shared/regras/*`, as da 4.1.4. O seletor da API conhece as duas
      // versões, e importá-lo aqui levaria as duas para o navegador (m12-05).
      'no-restricted-imports': ['error', {
        patterns: [{
          group: ['@contratados-rpg/shared/motores', '@contratados-rpg/shared/motores/*', '**/shared/src/motores/**'],
          message: 'O site usa só as contas da 4.1.4: importe de @contratados-rpg/shared/regras/<área>.',
        }],
      }],
    },
  },
  {
    files: ['**/*.html'],
    extends: [
      ...angular.configs.templateRecommended,
      ...angular.configs.templateAccessibility,
    ],
    rules: {
      // `!= null` é o guard usado pra campo opcional que a SQL pode devolver como `null`
      // (não `undefined`) — `!==` sozinho não cobre os dois (P-069). Sem essa opção o lint
      // rejeitava o próprio padrão que o projeto adota pra esse caso.
      '@angular-eslint/template/eqeqeq': ['error', { allowNullOrUndefined: true }],
    },
  },
);
