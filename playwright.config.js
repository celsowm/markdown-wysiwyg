import { defineConfig, devices } from '@playwright/test';

// Regression suite: every spec runs against both published builds.
export default defineConfig({
    testDir: './test',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    reporter: process.env.CI ? 'github' : 'list',
    use: { ...devices['Desktop Chrome'] },
    projects: [
        { name: 'esm', use: { build: 'esm' } },
        { name: 'umd', use: { build: 'umd' } },
    ],
});
