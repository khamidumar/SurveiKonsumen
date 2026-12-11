import js from '@eslint/js';
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';

const strictRules = {
  'no-undef': 'error',
  'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrors: 'none' }],
  eqeqeq: ['error', 'always'],
  'no-implicit-coercion': 'error',
  'no-var': 'error',
  'prefer-const': 'error',
};

export default [
  {
    ignores: [
      '**/node_modules/**',
      'frontend/dist/**',
      'backend/uploads/**',
      'coverage/**',
      'playwright-report/**',
      'test-results/**',
      // Skill agen pihak ketiga (bukan kode proyek).
      '.claude/**',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.node } },
    rules: strictRules,
  },
  {
    files: ['frontend/**/*.js', 'frontend/**/*.vue'],
    languageOptions: { globals: { ...globals.browser } },
  },
  ...pluginVue.configs['flat/recommended'],
  {
    files: ['frontend/**/*.vue'],
    rules: {
      ...strictRules,
      'vue/multi-word-component-names': 'off',
      'vue/max-attributes-per-line': 'off',
      'vue/singleline-html-element-content-newline': 'off',
      'vue/html-self-closing': 'off',
      'vue/html-indent': 'off',
      'vue/html-closing-bracket-newline': 'off',
      'vue/multiline-html-element-content-newline': 'off',
    },
  },
  {
    files: ['frontend/src/components/ui/**/*.vue'],
    rules: { 'vue/require-default-prop': 'off' },
  },
  {
    files: ['**/*.test.js', 'e2e/**/*.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
];
