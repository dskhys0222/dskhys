import { fileURLToPath } from 'node:url';
import babel from '@rolldown/plugin-babel';
import { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    // 本番と同じく React Compiler を通す（メモ化で起きる不具合をテストで検出するため）
    plugins: [babel({ presets: [reactCompilerPreset()] })],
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
