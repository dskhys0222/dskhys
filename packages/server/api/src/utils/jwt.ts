import { createHmac } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { err, ok, type Result } from 'neverthrow';
import { UnauthorizedError } from './errors.js';

/**
 * 署名鍵のもとになる秘密値。未設定のまま起動すると、公開リポジトリに書かれた
 * 既定値で署名することになり誰でもトークンを偽造できるため、起動を失敗させる。
 */
const getJwtSecret = (): string => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('JWT_SECRET is not set');
    }
    if (secret.length < 32) {
        console.warn('[API] JWT_SECRET is shorter than 32 characters');
    }
    return secret;
};

/**
 * 用途ごとに別の鍵を導出する。同じ鍵だとリフレッシュトークンを
 * アクセストークンとしても使えてしまうため。
 */
const deriveKey = (secret: string, purpose: string): string =>
    createHmac('sha256', secret).update(`dskhys-jwt-${purpose}`).digest('hex');

const JWT_SECRET = getJwtSecret();
const JWT_ACCESS_SECRET = deriveKey(JWT_SECRET, 'access');
const JWT_REFRESH_SECRET = deriveKey(JWT_SECRET, 'refresh');
const JWT_ACCESS_EXPIRES_IN = process.env.JWT_ACCESS_EXPIRATION || '15m';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRATION || '30d';
const JWT_ALGORITHM = 'HS256';

export interface TokenPayload {
    userId: number;
    email: string;
}

export interface DecodedToken extends TokenPayload {
    iat: number;
    exp: number;
}

/**
 * アクセストークンを生成
 */
export const generateAccessToken = (payload: TokenPayload): string => {
    return jwt.sign(payload, JWT_ACCESS_SECRET, {
        algorithm: JWT_ALGORITHM,
        expiresIn: JWT_ACCESS_EXPIRES_IN as `${number}m`,
    });
};

/**
 * リフレッシュトークンを生成
 */
export const generateRefreshToken = (payload: TokenPayload): string => {
    return jwt.sign(payload, JWT_REFRESH_SECRET, {
        algorithm: JWT_ALGORITHM,
        expiresIn: JWT_REFRESH_EXPIRES_IN as `${number}d`,
    });
};

/**
 * アクセストークンを検証
 */
export const verifyAccessToken = (
    token: string
): Result<DecodedToken, UnauthorizedError> => {
    try {
        const decoded = jwt.verify(token, JWT_ACCESS_SECRET, {
            algorithms: [JWT_ALGORITHM],
        }) as DecodedToken;
        return ok(decoded);
    } catch (_) {
        return err(new UnauthorizedError('Token verification failed'));
    }
};

/**
 * リフレッシュトークンを検証
 */
export const verifyRefreshToken = (
    token: string
): Result<DecodedToken, UnauthorizedError> => {
    try {
        const decoded = jwt.verify(token, JWT_REFRESH_SECRET, {
            algorithms: [JWT_ALGORITHM],
        }) as DecodedToken;
        return ok(decoded);
    } catch (_) {
        return err(new UnauthorizedError('Token verification failed'));
    }
};
