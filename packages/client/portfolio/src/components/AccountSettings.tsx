import { useCallback, useEffect, useState } from 'react';
import { settingsStyles } from '../routes/settings.styles';
import { getAuthClient } from '../utils/authClient';

interface Item {
    id: string;
    name?: string | null;
    createdAt: Date | string;
}

const toDate = (value: Date | string) =>
    new Date(value).toLocaleDateString('ja-JP');

/**
 * 一覧の取得・追加・削除をまとめたフック
 */
const useManagedList = (load: () => Promise<Item[]>) => {
    const [items, setItems] = useState<Item[] | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const reload = useCallback(async () => {
        try {
            setItems(await load());
        } catch (e) {
            setError(e instanceof Error ? e.message : '取得に失敗しました');
        }
    }, [load]);

    useEffect(() => {
        reload();
    }, [reload]);

    const run = async (action: () => Promise<void>) => {
        setBusy(true);
        setError(null);
        try {
            await action();
            await reload();
        } catch (e) {
            setError(e instanceof Error ? e.message : '操作に失敗しました');
        } finally {
            setBusy(false);
        }
    };

    return { busy, error, items, run };
};

const unwrap = <T,>(
    result: { data: T | null; error: { message?: string } | null },
    fallback: string
): T => {
    if (result.error) {
        throw new Error(result.error.message ?? fallback);
    }
    return result.data as T;
};

function ItemList({
    items,
    busy,
    label,
    onDelete,
}: {
    items: Item[];
    busy: boolean;
    label: string;
    onDelete: (id: string) => void;
}) {
    return (
        <ul className={settingsStyles.info}>
            {items.map((item) => (
                <li
                    key={item.id}
                    style={{
                        alignItems: 'center',
                        display: 'flex',
                        gap: '0.5rem',
                        justifyContent: 'space-between',
                    }}
                >
                    <span>
                        {item.name || label}（{toDate(item.createdAt)}に登録）
                    </span>
                    <button
                        type="button"
                        disabled={busy}
                        className={settingsStyles.mfLogoutButton}
                        onClick={() => {
                            if (
                                window.confirm(`この${label}を削除しますか？`)
                            ) {
                                onDelete(item.id);
                            }
                        }}
                    >
                        削除
                    </button>
                </li>
            ))}
        </ul>
    );
}

/**
 * パスキーの一覧・追加・削除
 */
export function PasskeySettings({ apiUrl }: { apiUrl: string }) {
    const load = useCallback(
        async () =>
            unwrap(
                await getAuthClient(apiUrl).passkey.listUserPasskeys(),
                'パスキーの取得に失敗しました'
            ) ?? [],
        [apiUrl]
    );
    const { items, busy, error, run } = useManagedList(load);

    const add = () =>
        run(async () => {
            const result = await getAuthClient(apiUrl).passkey.addPasskey({
                name: navigator.userAgent.includes('Mobile')
                    ? 'スマートフォン'
                    : 'PC',
            });
            if (result?.error) {
                throw new Error(
                    result.error.message ?? 'パスキーの登録に失敗しました'
                );
            }
        });

    const remove = (id: string) =>
        run(async () => {
            unwrap(
                await getAuthClient(apiUrl).passkey.deletePasskey({ id }),
                'パスキーの削除に失敗しました'
            );
        });

    return (
        <div className={settingsStyles.mfConfigForm}>
            <h4 className={settingsStyles.mfConfigLabel}>パスキー</h4>
            {items?.length === 0 && (
                <div className={settingsStyles.errorMessage}>
                    パスキーが未登録です。次回からログインできるよう、このデバイスに登録してください。
                </div>
            )}
            {items && items.length > 0 && (
                <ItemList
                    items={items}
                    busy={busy}
                    label="パスキー"
                    onDelete={remove}
                />
            )}
            {error && (
                <div className={settingsStyles.errorMessage}>{error}</div>
            )}
            <div>
                <button
                    type="button"
                    disabled={busy}
                    onClick={add}
                    className={settingsStyles.mfLoginButton}
                >
                    このデバイスにパスキーを追加
                </button>
            </div>
        </div>
    );
}

/**
 * mf-scraper 用 API キーの発行・削除。
 * キーで呼べるのはポートフォリオデータのアップロードだけ。
 */
export function ApiKeySettings({ apiUrl }: { apiUrl: string }) {
    const load = useCallback(async () => {
        const data = unwrap(
            await getAuthClient(apiUrl).apiKey.list(),
            'API キーの取得に失敗しました'
        );
        return data?.apiKeys ?? [];
    }, [apiUrl]);
    const { items, busy, error, run } = useManagedList(load);
    const [createdKey, setCreatedKey] = useState<string | null>(null);

    const create = () =>
        run(async () => {
            const data = unwrap(
                await getAuthClient(apiUrl).apiKey.create({
                    name: 'mf-scraper',
                }),
                'API キーの発行に失敗しました'
            );
            setCreatedKey(data.key);
        });

    const remove = (keyId: string) =>
        run(async () => {
            unwrap(
                await getAuthClient(apiUrl).apiKey.delete({ keyId }),
                'API キーの削除に失敗しました'
            );
        });

    return (
        <div className={settingsStyles.mfConfigForm}>
            <h4 className={settingsStyles.mfConfigLabel}>
                mf-scraper 用 API キー
            </h4>
            <p className={settingsStyles.mfConfigNote}>
                mf-scraper
                の設定ファイル（apiKey）に貼り付けて使います。キーで呼べるのはポートフォリオデータのアップロードだけです。
            </p>
            {createdKey && (
                <div className={settingsStyles.successMessage}>
                    <p>
                        発行したキー（この画面を離れると二度と表示されません）:
                    </p>
                    <code style={{ wordBreak: 'break-all' }}>{createdKey}</code>
                </div>
            )}
            {items && items.length > 0 && (
                <ItemList
                    items={items}
                    busy={busy}
                    label="API キー"
                    onDelete={remove}
                />
            )}
            {error && (
                <div className={settingsStyles.errorMessage}>{error}</div>
            )}
            <div>
                <button
                    type="button"
                    disabled={busy}
                    onClick={create}
                    className={settingsStyles.mfLoginButton}
                >
                    API キーを発行
                </button>
            </div>
        </div>
    );
}
