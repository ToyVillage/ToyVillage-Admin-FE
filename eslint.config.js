import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import boundaries from 'eslint-plugin-boundaries'
import prettier from 'eslint-config-prettier'
import { defineConfig, globalIgnores } from 'eslint/config'
import { existsSync, globSync } from 'node:fs'
import { join } from 'node:path'

// 같은 이름의 `.test.ts` 가 있는 로직 파일. 단위 테스트가 순수 로직만 다루도록 아래 import 제한을 건다.
// 테스트 파일에서 자동으로 뽑으므로 테스트를 추가하면 대상도 함께 늘어난다.
const unitTestedSources = globSync('src/**/*.test.ts', {
  cwd: import.meta.dirname,
})
  .map((testFile) => testFile.replace(/\.test\.ts$/, '.ts'))
  .filter((source) => existsSync(join(import.meta.dirname, source)))

export default defineConfig([
  globalIgnores(['dist', '.yarn/**', '.pnp.*', 'node_modules/**']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  // FSD-lite 레이어 경계 규칙: app → pages → features → entities → shared (하향식)
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'boundaries/include': ['src/**/*'],
      'boundaries/elements': [
        { type: 'app', pattern: 'src/app/**' },
        { type: 'pages', pattern: 'src/pages/**' },
        { type: 'features', pattern: 'src/features/**' },
        { type: 'entities', pattern: 'src/entities/**' },
        { type: 'shared', pattern: 'src/shared/**' },
      ],
      'import/resolver': {
        typescript: { project: './tsconfig.app.json' },
      },
    },
    rules: {
      // v6에서 boundaries/dependencies로 리네임 예정(deprecation 경고). 기능은 정상.
      'boundaries/element-types': [
        'error',
        {
          default: 'disallow',
          rules: [
            {
              from: 'app',
              allow: ['app', 'pages', 'features', 'entities', 'shared'],
            },
            {
              from: 'pages',
              allow: ['pages', 'features', 'entities', 'shared'],
            },
            { from: 'features', allow: ['features', 'entities', 'shared'] },
            { from: 'entities', allow: ['entities', 'shared'] },
            { from: 'shared', allow: ['shared'] },
          ],
        },
      ],
    },
  },
  // 단위 테스트 대상 로직 파일은 React·axios·API 모듈을 값으로 import 하지 않는다(타입 import 는 허용).
  // ESLint 는 `files: []` 를 거부하므로 대상이 없으면 블록을 넣지 않는다.
  ...(unitTestedSources.length > 0
    ? [
        {
          files: unitTestedSources,
          rules: {
            '@typescript-eslint/no-restricted-imports': [
              'error',
              {
                paths: [
                  { name: 'react', allowTypeImports: true },
                  { name: 'react-dom', allowTypeImports: true },
                  { name: 'axios', allowTypeImports: true },
                ],
                patterns: [
                  {
                    group: ['react/*', 'react-dom/*', 'axios/*'],
                    allowTypeImports: true,
                  },
                  {
                    // src/shared/api, src/{entities,features}/*/api 아래 모듈
                    group: ['**/api', '**/api/**'],
                    allowTypeImports: true,
                    message:
                      '단위 테스트 대상 로직 파일은 API 모듈을 값으로 import 하지 않습니다. 타입은 import type 으로 가져오세요.',
                  },
                ],
              },
            ],
          },
        },
      ]
    : []),
  // Prettier와 충돌하는 포맷 규칙 비활성화 (항상 마지막)
  prettier,
])
