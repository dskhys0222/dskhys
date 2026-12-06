/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
    /** ビルド時に埋め込まれるコミット ID（短縮形） */
    readonly VITE_APP_COMMIT?: string;
    /** ビルド時に埋め込まれるビルド日時（ISO 8601） */
    readonly VITE_APP_BUILT_AT?: string;
}
