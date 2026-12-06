import { toNodeHandler } from 'better-auth/node';
import cors from 'cors';
import express, { type Express } from 'express';
import { auth } from './auth/auth.js';
import { AUTH_BASE_PATH } from './auth/config.js';
import { errorHandler } from './middleware/errorHandler.js';
import { loggingMiddleware } from './middleware/logging.js';
import { router } from './routes/index.js';

export const app: Express = express();

// CORS設定：サブドメインからのリクエストを許可
const corsOptions = {
    origin: (
        origin: string | undefined,
        callback: (err: Error | null, allow?: boolean) => void
    ) => {
        // オリジンがない場合（同一オリジン、モバイルアプリなど）を許可
        if (!origin) {
            return callback(null, true);
        }

        // localhost と 127.0.0.1 を許可（開発環境用）
        if (
            origin.startsWith('https://localhost:') ||
            origin.startsWith('https://127.0.0.1:')
        ) {
            return callback(null, true);
        }

        // メインドメイン配下のサブドメインを許可
        const allowedDomain = process.env.ALLOWED_DOMAIN || 'localhost';
        if (
            origin.endsWith(`.${allowedDomain}`) ||
            origin === `http://${allowedDomain}` ||
            origin === `https://${allowedDomain}`
        ) {
            return callback(null, true);
        }

        // ホワイトリストに明示的に設定されたオリジンを許可
        const whitelist = (process.env.CORS_WHITELIST || '')
            .split(',')
            .filter(Boolean);
        if (whitelist.includes(origin)) {
            return callback(null, true);
        }

        callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type'],
    maxAge: 86400, // 24時間
};

// ミドルウェア
app.use(loggingMiddleware);
app.use(cors(corsOptions));

// Better Auth のハンドラー。body を自分で読むので express.json() より前に置く
app.all(`${AUTH_BASE_PATH}/*splat`, toNodeHandler(auth));

// Finance スナップショットは家計簿・ポートフォリオの全データを1つの暗号化データで送るため、
// 既定の上限（100kb）では足りなくなる。このパスだけ上限を広げる
app.use('/api/finance', express.json({ limit: '10mb' }));
app.use(express.json());

// ヘルスチェック（エラーハンドラーの前に配置）
app.get('/health', (_req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// ルーティング
app.use('/api', router);

// エラーハンドリング
app.use(errorHandler);
