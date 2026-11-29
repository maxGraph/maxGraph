import tsEslint from 'typescript-eslint';
export default tsEslint.config(
  {
    files: ['packages/core/src/**/*.ts', 'packages/core/__tests__/**/*.ts', 'packages/html/stories/**/*.ts'],
    extends: [tsEslint.configs.base],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: new URL("../../..", import.meta.url).pathname } },
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    rules: {
      '@typescript-eslint/strict-boolean-expressions': ['warn', {
        allowString: false, allowNumber: false, allowNullableObject: true,
        allowNullableBoolean: false, allowNullableString: false, allowNullableNumber: false,
        allowNullableEnum: false, allowAny: false }],
      '@typescript-eslint/prefer-optional-chain': 'warn',
      '@typescript-eslint/prefer-nullish-coalescing': 'warn',
      '@typescript-eslint/no-unnecessary-condition': 'warn',
      eqeqeq: ['warn', 'always'],
    },
  },
);
