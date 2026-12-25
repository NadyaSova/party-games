import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';

// На GitHub Pages сайт живёт в подпапке с именем репозитория.
// Сборка в GitHub Actions передаёт её через BASE_PATH ("/party-games/").
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  plugins: [preact()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
