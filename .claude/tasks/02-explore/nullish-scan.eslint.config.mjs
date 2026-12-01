import tsEslint from 'typescript-eslint';

const repositoryRoot = new URL('../../..', import.meta.url).pathname;

const rules = {
  '@typescript-eslint/strict-boolean-expressions': [
    'warn',
    {
      allowString: false,
      allowNumber: false,
      allowNullableObject: true,
      allowNullableBoolean: false,
      allowNullableString: false,
      allowNullableNumber: false,
      allowNullableEnum: false,
      allowAny: false,
    },
  ],
  '@typescript-eslint/prefer-optional-chain': 'warn',
  '@typescript-eslint/prefer-nullish-coalescing': 'warn',
  '@typescript-eslint/no-unnecessary-condition': 'warn',
  eqeqeq: ['warn', 'always'],
};

export default tsEslint.config(
  {
    // The project service picks the nearest tsconfig.json of each file
    files: ['packages/core/src/**/*.ts', 'packages/html/stories/**/*.ts'],
    extends: [tsEslint.configs.base],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: repositoryRoot } },
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    rules,
  },
  {
    // The nearest tsconfig.json of the tests is the one of the sources, which excludes them: name the test project
    files: ['packages/core/__tests__/**/*.ts'],
    extends: [tsEslint.configs.base],
    languageOptions: {
      parserOptions: { project: 'packages/core/tsconfig.test.json', tsconfigRootDir: repositoryRoot },
    },
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    rules,
  }
);
