/**
 * 1回だけ使えるログインリンクを発行する管理コマンド。
 * 初回のパスキー登録や、パスキーを全部なくしたときの復旧に使う。
 *
 * 使い方（サーバー上で）:
 *   docker exec dskhys-api node packages/server/api/dist/admin/issue-login-link.js <email> [遷移先URL]
 *
 * リンクを開くとログイン状態で遷移先に移動するので、そこでパスキーを登録する。
 */
import { issueLoginLink, migrateAuthSchema } from '../auth/auth.js';
import { MAGIC_LINK_EXPIRES_IN_SECONDS } from '../auth/config.js';

const [email, callbackArg] = process.argv.slice(2);

if (!email) {
    console.error(
        'Usage: node packages/server/api/dist/admin/issue-login-link.js <email> [callbackURL]'
    );
    process.exit(1);
}

const domain = process.env.ALLOWED_DOMAIN || 'localhost';
const callbackURL = callbackArg || `https://finance.${domain}/settings`;

try {
    await migrateAuthSchema();
    const url = await issueLoginLink(email, callbackURL);
    console.log(
        `ログインリンク（${MAGIC_LINK_EXPIRES_IN_SECONDS / 60}分間・1回だけ有効）:`
    );
    console.log(url);
} catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
}
