/**
 * Finance アプリ共通の AES-256-GCM 暗号化／復号。
 *
 * 家計簿・ポートフォリオのサーバー同期と、mf-scraper がアップロードする
 * マネーフォワードデータのすべてを、ひとつの暗号化キー（64文字の16進数 = 32バイト）で扱う。
 * キーは PBKDF2 などで導出せず、そのまま AES キーとして使う（mf-scraper と同じ方式）。
 */

export interface EncryptedPayload {
    iv: string;
    data: string;
    tag: string;
}

const KEY_HEX_PATTERN = /^[0-9a-fA-F]{64}$/;
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

export const isValidEncryptionKey = (keyHex: string): boolean =>
    KEY_HEX_PATTERN.test(keyHex);

/** 新しい暗号化キー（64文字の16進数）をランダムに生成する */
export const generateEncryptionKey = (): string =>
    Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
        b.toString(16).padStart(2, '0')
    ).join('');

const base64ToBytes = (base64: string): Uint8Array<ArrayBuffer> => {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
};

const bytesToBase64 = (bytes: Uint8Array): string => {
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
};

const hexToBytes = (hex: string): Uint8Array<ArrayBuffer> => {
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i++) {
        bytes[i] = Number.parseInt(hex.substring(i * 2, i * 2 + 2), 16);
    }
    return bytes;
};

const importKey = (keyHex: string): Promise<CryptoKey> => {
    if (!isValidEncryptionKey(keyHex)) {
        throw new Error(
            '暗号化キーは64文字の16進数（32バイト）である必要があります'
        );
    }
    return crypto.subtle.importKey(
        'raw',
        hexToBytes(keyHex),
        { name: 'AES-GCM' },
        false,
        ['encrypt', 'decrypt']
    );
};

/** 文字列を暗号化する。戻り値はすべて Base64。 */
export const encryptData = async (
    plaintext: string,
    keyHex: string
): Promise<EncryptedPayload> => {
    const key = await importKey(keyHex);
    const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
    const encrypted = new Uint8Array(
        await crypto.subtle.encrypt(
            { name: 'AES-GCM', iv, tagLength: TAG_LENGTH * 8 },
            key,
            new TextEncoder().encode(plaintext)
        )
    );
    // Web Crypto の出力は「暗号文 + 認証タグ（末尾16バイト）」
    return {
        iv: bytesToBase64(iv),
        data: bytesToBase64(encrypted.slice(0, encrypted.length - TAG_LENGTH)),
        tag: bytesToBase64(encrypted.slice(encrypted.length - TAG_LENGTH)),
    };
};

/** 暗号化されたデータを復号して文字列を返す */
export const decryptData = async (
    payload: EncryptedPayload,
    keyHex: string
): Promise<string> => {
    const key = await importKey(keyHex);
    const data = base64ToBytes(payload.data);
    const tag = base64ToBytes(payload.tag);
    const ciphertext = new Uint8Array(data.length + tag.length);
    ciphertext.set(data);
    ciphertext.set(tag, data.length);

    const decrypted = await crypto.subtle.decrypt(
        {
            name: 'AES-GCM',
            iv: base64ToBytes(payload.iv),
            tagLength: TAG_LENGTH * 8,
        },
        key,
        ciphertext
    );
    return new TextDecoder().decode(decrypted);
};

/** 復号して JSON としてパースする */
export const decryptJson = async <T>(
    payload: EncryptedPayload,
    keyHex: string
): Promise<T> => JSON.parse(await decryptData(payload, keyHex)) as T;
