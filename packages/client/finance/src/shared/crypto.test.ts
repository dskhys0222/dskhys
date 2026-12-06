import { describe, expect, it } from 'vitest';
import {
    decryptData,
    decryptJson,
    encryptData,
    generateEncryptionKey,
    isValidEncryptionKey,
} from './crypto';

const testKey =
    '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

describe('crypto', () => {
    it('Node.js（mf-scraper）で暗号化したデータを復号できる', async () => {
        // key = testKey, iv = 12 bytes of 0x00, plaintext = 'Hello, World!'
        const result = await decryptData(
            {
                iv: 'AAAAAAAAAAAAAAAA',
                data: 'QmKMOBiMegnO8F9M+Q==',
                tag: '4o9XxVn8+Zw1lHBIdZF8wA==',
            },
            testKey
        );
        expect(result).toBe('Hello, World!');
    });

    it('暗号化→復号のラウンドトリップ', async () => {
        const obj = { stocks: [{ id: '1', name: 'AAPL' }], version: '1.0' };
        const encrypted = await encryptData(JSON.stringify(obj), testKey);
        expect(await decryptJson(encrypted, testKey)).toEqual(obj);
    });

    it('毎回異なるIVと暗号文が生成される', async () => {
        const enc1 = await encryptData('same', testKey);
        const enc2 = await encryptData('same', testKey);
        expect(enc1.iv).not.toBe(enc2.iv);
        expect(enc1.data).not.toBe(enc2.data);
    });

    it('別のキーでは復号できない', async () => {
        const encrypted = await encryptData('secret', testKey);
        await expect(
            decryptData(encrypted, generateEncryptionKey())
        ).rejects.toThrow();
    });

    it('改ざんされたtagでは復号できない', async () => {
        const encrypted = await encryptData('secret', testKey);
        await expect(
            decryptData(
                { ...encrypted, tag: btoa('tampered-tag-123') },
                testKey
            )
        ).rejects.toThrow();
    });

    it('64文字の16進数以外のキーはエラー', async () => {
        await expect(encryptData('x', 'my-secret-key')).rejects.toThrow(
            '64文字の16進数'
        );
        await expect(
            decryptData({ iv: '', data: '', tag: '' }, testKey.slice(2))
        ).rejects.toThrow('64文字の16進数');
    });

    it('生成したキーは有効な形式', () => {
        const key = generateEncryptionKey();
        expect(isValidEncryptionKey(key)).toBe(true);
        expect(generateEncryptionKey()).not.toBe(key);
        expect(isValidEncryptionKey('zz'.repeat(32))).toBe(false);
    });
});
