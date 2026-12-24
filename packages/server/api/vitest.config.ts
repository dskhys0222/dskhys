import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        dir: 'src',
        coverage: {
            exclude: ['index.ts'],
            reporter: ['text', 'json', 'html'],
            thresholds: {
                branches: 88,
                functions: 97,
                lines: 92,
                statements: 92,
            },
        },
        env: {
            ALLOWED_DOMAIN: 'example.test',
            AUTH_SECRET: 'test-auth-secret-for-vitest-only-0123456789',
            NODE_ENV: 'test',
        },
        environment: 'node',
        pool: 'vmForks',
        globals: true,
        include: ['**/*.test.ts'],
    },
});
