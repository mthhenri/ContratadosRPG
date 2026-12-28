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
      // Este site só usa as contas da 5.0.0, de `shared/motores/v5/<área>`. `shared/regras/*` são as da
      // 4.1.4, e o seletor da API conhece as duas versões: importá-lo levaria as duas para o navegador.
      'no-restricted-imports': ['error', {
        patterns: [{
          regex: '^@contratados-rpg/shared/(?:regras(?:/|$)|motores(?!/v5/))|shared/src/motores/(?!v5/)|/frontend/',
          message: 'O site da 5.0.0 usa só as contas dela: importe de @contratados-rpg/shared/motores/v5/<área>.',
        }],
      }],
      // Os dois sites trocam de endereço no lançamento, e um nome igual misturaria os dados (m13-01).
      'no-restricted-syntax': ['error', ...['Literal[value=/^contratados-rpg[.:]/]', 'TemplateElement[value.raw=/^contratados-rpg[.:]/]'].map((selector) => ({
        selector,
        message: 'Nome guardado no navegador passa por chaveNavegador() (core/navegador), que põe v5 no começo.',
      }))],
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
