import tsEslint from '@typescript-eslint/eslint-plugin';
import prettier from 'eslint-plugin-prettier/recommended';

export default [
  { ignores: ['**/dist', '**/coverage', '**/.angular', '**/.astro'] },
  ...tsEslint.configs['flat/recommended'],
  prettier,
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
];
