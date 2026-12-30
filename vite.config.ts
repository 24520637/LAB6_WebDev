import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: { include: ['src/**/*.test.{ts,tsx}', 'server/**/*.test.ts', 'agent/**/*.test.ts', 'mcp-dev-agent/**/*.test.ts'] },
});
