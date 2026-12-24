import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        globals: true,
        environment: 'node',
        // モックや共有状態を使わないテストだけなので、ファイルごとの分離を省く
        isolate: false,
    },
});
