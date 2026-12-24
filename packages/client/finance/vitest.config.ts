import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'jsdom',
        // jsdom の起動がテスト時間の大半を占めるため、ワーカーを使い回して VM で分離する
        pool: 'vmForks',
        setupFiles: ['./vitest.setup.ts'],
        include: [
            'src/**/test.tsx',
            'src/**/test.ts',
            'src/**/*.test.tsx',
            'src/**/*.test.ts',
        ],
    },
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
        },
    },
});
