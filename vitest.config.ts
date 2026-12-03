import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'node',
        include: ['extensions/*/src/**/*.test.ts'],
        coverage: {
            provider: 'v8',
            include: ['extensions/*/src/**/*.ts'],
            exclude: ['extensions/*/src/**/*.test.ts'],
            thresholds: {
                lines: 100,
                branches: 100,
                functions: 100,
                statements: 100,
            },
        },
    },
});
