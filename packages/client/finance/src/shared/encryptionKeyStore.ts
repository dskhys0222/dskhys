import { create } from 'zustand';
import { isValidEncryptionKey } from './crypto';

/** 家計簿・ポートフォリオ・mf-scraper で共通の暗号化キー */
const STORAGE_KEY = 'finance-encryption-key';

const loadKey = (): string => {
    try {
        return localStorage.getItem(STORAGE_KEY) ?? '';
    } catch {
        return '';
    }
};

interface EncryptionKeyState {
    /** 64文字の16進数。未設定なら空文字 */
    encryptionKey: string;
    setEncryptionKey: (key: string) => void;
}

export const useEncryptionKeyStore = create<EncryptionKeyState>((set) => ({
    encryptionKey: loadKey(),
    setEncryptionKey: (key) => {
        const trimmed = key.trim();
        set({ encryptionKey: trimmed });
        try {
            if (trimmed) {
                localStorage.setItem(STORAGE_KEY, trimmed);
            } else {
                localStorage.removeItem(STORAGE_KEY);
            }
        } catch {
            // localStorage が使えない環境では保存しない
        }
    },
}));

/** 同期に使える（形式が正しい）キーなら返す。そうでなければ null */
export const getUsableEncryptionKey = (): string | null => {
    const { encryptionKey } = useEncryptionKeyStore.getState();
    return isValidEncryptionKey(encryptionKey) ? encryptionKey : null;
};

/** 形式が正しいキーが設定されているか（React から購読する用） */
export const useHasEncryptionKey = (): boolean =>
    useEncryptionKeyStore((s) => isValidEncryptionKey(s.encryptionKey));
