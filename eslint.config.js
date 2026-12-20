import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['dist/**', 'coverage/**', 'node_modules/**', 'output/**', 'tmp/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      ecmaVersion: 2022,
      globals: {
        ...globals.browser,
        ...globals.node,
      },
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' }
      ],
      '@typescript-eslint/no-confusing-void-expression': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      'max-lines': ['error', { max: 1000, skipBlankLines: true, skipComments: true }]
    }
  },
  {
    files: ['src/core/**/*.ts', 'src/meshing/**/*.ts', 'src/physics/**/*.ts', 'tools/studio/*-recipes.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'three',
              message: 'Portable core/meshing/physics must not import Three.js; GPU integration belongs in src/three/.'
            }
          ],
          patterns: [
            {
              group: ['three/*'],
              message: 'Portable core/meshing/physics must not import Three.js subpaths; GPU integration belongs in src/three/.'
            }
          ]
        }
      ],
      'no-restricted-globals': [
        'error',
        {
          name: 'window',
          message: 'Portable core/meshing/physics must not access browser DOM globals.'
        },
        {
          name: 'document',
          message: 'Portable core/meshing/physics must not access browser DOM globals.'
        }
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.type='MemberExpression'][callee.object.name='Date'][callee.property.name='now']",
          message: 'Deterministic paths must not read Date.now() directly; inject time through the frame context.'
        },
        {
          selector: "CallExpression[callee.type='MemberExpression'][callee.object.name='performance'][callee.property.name='now']",
          message: 'Deterministic paths must not read performance.now() directly; inject time through the frame context.'
        }
      ]
    }
  },
  {
    files: ['eslint.config.js', 'scripts/**/*.mjs'],
    extends: [tseslint.configs.disableTypeChecked]
  },
  {
    files: ['fixtures/**/*.ts'],
    extends: [tseslint.configs.disableTypeChecked]
  }
);
