export default [
  {
    ignores: ['playwright-report/**', 'test-results/**', 'screenshots/**'],
  },
  {
    files: ['**/*.js'],
    rules: {
      'constructor-super': 'error',
      'no-const-assign': 'error',
      'no-dupe-args': 'error',
      'no-dupe-class-members': 'error',
      'no-dupe-keys': 'error',
      'no-duplicate-case': 'error',
      'no-func-assign': 'error',
      'no-invalid-regexp': 'error',
      'no-unreachable': 'error',
      'no-unsafe-finally': 'error',
    },
  },
];
