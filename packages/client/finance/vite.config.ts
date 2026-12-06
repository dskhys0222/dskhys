import { execSync } from 'node:child_process';
import { fileURLToPath, URL } from 'node:url';
import babel from '@rolldown/plugin-babel';
import { devtools } from '@tanstack/devtools-vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import basicSsl from '@vitejs/plugin-basic-ssl';
import viteReact, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/** ビルド対象のコミット ID（短縮形）。取得できなければ 'unknown' */
function resolveCommit(): string {
    const fromEnv = process.env.GITHUB_SHA;
    if (fromEnv) return fromEnv.slice(0, 7);
    try {
        return execSync('git rev-parse --short=7 HEAD', {
            stdio: ['ignore', 'pipe', 'ignore'],
        })
            .toString()
            .trim();
    } catch {
        return 'unknown';
    }
}

// https://vitejs.dev/config/
export default defineConfig({
    define: {
        'import.meta.env.VITE_APP_COMMIT': JSON.stringify(resolveCommit()),
        'import.meta.env.VITE_APP_BUILT_AT': JSON.stringify(
            new Date().toISOString()
        ),
    },
    plugins: [
        devtools(),
        tanstackRouter({
            target: 'react',
            autoCodeSplitting: true,
            routeFileIgnorePattern: 'styles\\.ts$',
        }),
        viteReact(),
        babel({ presets: [reactCompilerPreset()] }),
        VitePWA({
            registerType: 'autoUpdate',
            devOptions: {
                enabled: true,
            },
            workbox: {
                globPatterns: ['**/*.{js,css,html,ico,png,svg,json}'],
            },
            manifest: {
                name: 'Finance',
                short_name: 'Finance',
                description: '家計簿・ポートフォリオ管理アプリケーション',
                theme_color: '#000000',
                background_color: '#ffffff',
                display: 'standalone',
                icons: [
                    {
                        src: 'icons/android/android-launchericon-192-192.png',
                        sizes: '192x192',
                        type: 'image/png',
                    },
                    {
                        src: 'icons/android/android-launchericon-512-512.png',
                        sizes: '512x512',
                        type: 'image/png',
                        purpose: 'any',
                    },
                    {
                        src: 'icons/android/android-launchericon-512-512.png',
                        sizes: '512x512',
                        type: 'image/png',
                        purpose: 'maskable',
                    },
                ],
            },
        }),
        basicSsl(),
    ],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
        },
    },
});
