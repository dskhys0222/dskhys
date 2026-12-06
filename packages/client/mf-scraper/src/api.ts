import { type EncryptedData, encryptedToBase64 } from './encrypt.js';

interface ApiClientOptions {
    baseUrl: string;
    /** Finance の設定画面で発行した API キー */
    apiKey: string;
}

/**
 * APIクライアント
 */
export class ApiClient {
    private baseUrl: string;
    private apiKey: string;

    constructor(options: ApiClientOptions) {
        this.baseUrl = options.baseUrl.replace(/\/$/, ''); // 末尾のスラッシュを削除
        this.apiKey = options.apiKey;
    }

    /**
     * 暗号化ポートフォリオデータを送信
     */
    async sendEncryptedPortfolio(
        encryptedData: EncryptedData,
        scrapedAt: string
    ): Promise<void> {
        const base64Data = encryptedToBase64(encryptedData);

        const response = await fetch(
            `${this.baseUrl}/api/portfolio/encrypted`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-api-key': this.apiKey,
                },
                body: JSON.stringify({
                    iv: base64Data.iv,
                    data: base64Data.encryptedData,
                    tag: base64Data.authTag,
                    scrapedAt,
                }),
            }
        );

        if (response.status === 401) {
            throw new Error(
                'API キーが無効です。Finance の設定画面で発行し直し、設定ファイルの apiKey を更新してください。'
            );
        }
        if (!response.ok) {
            const text = await response.text();
            throw new Error(`データ送信失敗: ${response.status} ${text}`);
        }
    }
}
