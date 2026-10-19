import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';

export default defineConfig([
  ...nextVitals,
  {
    rules: {
      // The views are a faithful port of the original site: plain <a> links (full page loads,
      // so the preloader runs as before) and plain <img> tags render exactly like the old pages.
      '@next/next/no-html-link-for-pages': 'off',
      '@next/next/no-img-element': 'off',
      'react/no-unescaped-entities': 'off',
      // Pages-Router rule; the App Router root layout loads the font for every page.
      '@next/next/no-page-custom-font': 'off',
      // React Compiler advisories (the compiler isn't enabled); flagged spots are in the original code.
      'react-hooks/purity': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/refs': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
  globalIgnores(['.next/**', 'node_modules/**', 'public/**']),
]);
