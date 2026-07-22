import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['src/app/(dashboard)/dashboard/scan/ScanStationForm.tsx'],
    rules: {
      // The matter picker intentionally clears dependent confirmation, folder,
      // duplicate and retry state together. This is a controlled form reset,
      // not state derived from an external synchronization source.
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  globalIgnores([
    '.next/**',
    'node_modules/**',
    'dist/**',
    'services/document-scanner/dist/**',
  ]),
]);
