import { toNodeHandler } from 'better-auth/node';
import cors from 'cors';
import express, { type Express } from 'express';
import { auth } from './auth/auth.js';
import { AUTH_BASE_PATH } from './auth/config.js';
import { errorHandler } from './middleware/errorHandler.js';
import { loggingMiddleware } from './middleware/logging.js';
import { FINANCE_BASE_PATH } from './routes/finance.js';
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

// Finance API の本文は、認証の後にルート側で読む（routes/finance.ts）。
// 全データを1つで送るため上限を広げており、未認証の大きな本文まで読まないようにする
const parseJson = express.json();
app.use((req, res, next) => {
    if (
        req.path === FINANCE_BASE_PATH ||
        req.path.startsWith(`${FINANCE_BASE_PATH}/`)
    ) {
        next();
        return;
    }
    parseJson(req, res, next);
});

// ヘルスチェック（エラーハンドラーの前に配置）
app.get('/health', (_req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// ルーティング
app.use('/api', router);

// エラーハンドリング
app.use(errorHandler);
