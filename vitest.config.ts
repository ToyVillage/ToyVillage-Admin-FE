import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

// 단위 테스트는 src 아래 소스 옆 `.test.ts` 만 집는다.
// tests/e2e 의 Playwright 스펙(`*.spec.ts`)과 tests/harness 의 node:test 파일은 대상이 아니다.
// `@/` alias 는 vite.config.ts 설정을 그대로 물려받는다.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      include: ['src/**/*.test.ts'],
    },
  }),
)
