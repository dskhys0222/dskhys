import { webcrypto } from 'node:crypto';

// vmForks では jsdom の crypto が使われ、crypto.subtle がないため Node.js の実装で補う
if (!globalThis.crypto?.subtle) {
    Object.defineProperty(globalThis, 'crypto', {
        value: webcrypto,
        configurable: true,
    });
}
