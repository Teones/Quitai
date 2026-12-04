import { defineConfig } from 'vitest/config'

// Estes testes precisam do emulador do Firestore: use "npm run test:regras".
export default defineConfig({
  test: {
    include: ['regras/**/*.test.ts'],
  },
})
