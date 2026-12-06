import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useFinanceSyncStore } from '@/features/sync/syncStore';
import { useSyncTriggerStore } from '@/features/sync/syncTriggerStore';
import { getAuthClient, useAuthStore } from '@/shared/authStore';
import { generateEncryptionKey, isValidEncryptionKey } from '@/shared/crypto';
import {
    useEncryptionKeyStore,
    useHasEncryptionKey,
} from '@/shared/encryptionKeyStore';
import { css } from '../../../styled-system/css';

interface PasskeyItem {
    id: string;
    name?: string | null;
    createdAt: Date | string;
}

const errorMessage = (e: unknown, fallback: string) =>
    e instanceof Error ? e.message : fallback;

const styles = {
    section: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '4',
        padding: '6',
        backgroundColor: 'white',
        borderRadius: 'lg',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'gray.200',
    }),
    sectionTitle: css({
        fontSize: 'md',
        fontWeight: 'bold',
        color: 'gray.800',
    }),
    label: css({
        fontSize: 'sm',
        fontWeight: 'medium',
        color: 'gray.700',
    }),
    input: css({
        width: 'full',
        paddingInline: '3',
        paddingBlock: '2',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'gray.300',
        borderRadius: 'md',
        fontSize: 'sm',
        outline: 'none',
        _focus: {
            borderColor: 'blue.500',
            boxShadow: '0 0 0 2px token(colors.blue.100)',
        },
    }),
    errorText: css({
        fontSize: 'xs',
        color: 'red.600',
        marginTop: '1',
    }),
    button: css({
        paddingInline: '4',
        paddingBlock: '2',
        borderRadius: 'md',
        fontSize: 'sm',
        fontWeight: 'medium',
        cursor: 'pointer',
        transition: 'background 0.2s',
        backgroundColor: 'blue.600',
        color: 'white',
        _hover: { backgroundColor: 'blue.700' },
        _disabled: { opacity: 0.5, cursor: 'not-allowed' },
    }),
    dangerButton: css({
        paddingInline: '4',
        paddingBlock: '2',
        borderRadius: 'md',
        fontSize: 'sm',
        fontWeight: 'medium',
        cursor: 'pointer',
        transition: 'background 0.2s',
        backgroundColor: 'red.600',
        color: 'white',
        _hover: { backgroundColor: 'red.700' },
    }),
    secondaryButton: css({
        paddingInline: '4',
        paddingBlock: '2',
        borderRadius: 'md',
        fontSize: 'sm',
        fontWeight: 'medium',
        cursor: 'pointer',
        transition: 'background 0.2s',
        backgroundColor: 'gray.100',
        color: 'gray.800',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'gray.300',
        _hover: { backgroundColor: 'gray.200' },
        _disabled: { opacity: 0.5, cursor: 'not-allowed' },
    }),
    conflictBox: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '3',
        padding: '3',
        backgroundColor: 'yellow.50',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'yellow.300',
        borderRadius: 'md',
        fontSize: 'sm',
        color: 'yellow.900',
    }),
    row: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '1',
    }),
    buttonRow: css({
        display: 'flex',
        gap: '2',
        flexWrap: 'wrap',
    }),
    statusBadge: css({
        display: 'inline-flex',
        alignItems: 'center',
        gap: '1',
        paddingInline: '2',
        paddingBlock: '0.5',
        borderRadius: 'full',
        fontSize: 'xs',
        fontWeight: 'medium',
    }),
    errorBanner: css({
        padding: '3',
        backgroundColor: 'red.50',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'red.200',
        borderRadius: 'md',
        fontSize: 'sm',
        color: 'red.700',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '2',
    }),
    infoText: css({
        fontSize: 'sm',
        color: 'gray.500',
    }),
};

/**
 * 家計簿・ポートフォリオで共通のサーバー設定とログイン
 */
export function AccountSettings() {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

    return (
        <div
            className={css({
                display: 'flex',
                flexDirection: 'column',
                gap: '6',
            })}
        >
            <ApiUrlSettings />

            <EncryptionKeySettings />

            {/* ログイン / パスキー */}
            <div className={styles.section}>
                <div className={styles.sectionTitle}>認証</div>
                {isAuthenticated ? <PasskeyManager /> : <PasskeySignIn />}
            </div>
        </div>
    );
}

/**
 * 家計簿・ポートフォリオの全データのサーバー同期
 */
export function FinanceSyncSettings() {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    const hasEncryptionKey = useHasEncryptionKey();
    const dirty = useSyncTriggerStore((s) => s.dirty);
    const isSyncing = useFinanceSyncStore((s) => s.isSyncing);
    const lastSyncedAt = useFinanceSyncStore((s) => s.lastSyncedAt);
    const syncError = useFinanceSyncStore((s) => s.syncError);
    const hasConflict = useFinanceSyncStore((s) => s.hasConflict);
    const serverSnapshot = useFinanceSyncStore((s) => s.serverSnapshot);
    const sync = useFinanceSyncStore((s) => s.sync);
    const restoreFromServer = useFinanceSyncStore((s) => s.restoreFromServer);
    const resolveConflict = useFinanceSyncStore((s) => s.resolveConflict);
    const clearError = useFinanceSyncStore((s) => s.clearError);

    const canSync = !isSyncing && isAuthenticated && hasEncryptionKey;
    const formattedLastSync = lastSyncedAt
        ? new Date(lastSyncedAt).toLocaleString('ja-JP')
        : null;
    // revision が null なのは旧形式からの移行候補（保存時刻は意味がないので出さない）
    const isLegacyCandidate = serverSnapshot?.revision === null;
    const serverExportedAt =
        serverSnapshot && !isLegacyCandidate
            ? new Date(serverSnapshot.snapshot.exportedAt).toLocaleString(
                  'ja-JP'
              )
            : null;

    const status = isSyncing
        ? '同期中...'
        : !isAuthenticated || !hasEncryptionKey
          ? 'ログインと暗号化キーの設定が必要です'
          : hasConflict
            ? '競合しています'
            : dirty
              ? '未送信の変更があります'
              : formattedLastSync
                ? '同期済み'
                : '未同期';

    const onRestore = () => {
        if (
            confirm(
                'このデバイスの家計簿・ポートフォリオのデータを、サーバーのデータで上書きします。よろしいですか？'
            )
        ) {
            restoreFromServer();
        }
    };

    return (
        <div className={styles.section}>
            <div className={styles.sectionTitle}>データ同期</div>
            <span className={styles.infoText}>
                家計簿（予算・残高・履歴・収支・サブスク）とポートフォリオ（銘柄・カスタム集計・設定・マネーフォワード連携のマッピング）のすべてを、暗号化してサーバーと同期します。変更は自動で送信され、起動時・画面に戻ったとき・表示中は30秒ごとにサーバーの変更を取り込みます。両方で変更されて競合したときは、ポップアップでどちらを残すか選べます。
            </span>

            {syncError && (
                <div className={styles.errorBanner}>
                    <span>{syncError}</span>
                    <button
                        type="button"
                        onClick={clearError}
                        className={css({
                            fontSize: 'xs',
                            color: 'red.700',
                            fontWeight: 'medium',
                            cursor: 'pointer',
                            flexShrink: 0,
                        })}
                    >
                        閉じる
                    </button>
                </div>
            )}

            <div className={styles.infoText}>
                状態: {status}
                {formattedLastSync && <> ／ 最終同期: {formattedLastSync}</>}
            </div>

            {hasConflict && (
                <div className={styles.conflictBox}>
                    <span>
                        {isLegacyCandidate
                            ? 'このデバイスには未送信の変更（削除を含む）があり、サーバーには以前の形式のデータがあります。どちらを残すか選んでください。「サーバーのデータを残す」を選ぶと、このデバイスで空の部分を以前のデータで埋めて保存します。'
                            : 'このデバイスとサーバーの両方でデータが変更されています。どちらを残すか選んでください（選ばなかった方の変更は失われます）。'}
                        {serverExportedAt &&
                            `サーバーのデータは ${serverExportedAt} に保存されたものです。`}
                    </span>
                    <div className={styles.buttonRow}>
                        <button
                            type="button"
                            className={styles.button}
                            disabled={isSyncing}
                            onClick={() => resolveConflict('local')}
                        >
                            このデバイスのデータを残す
                        </button>
                        <button
                            type="button"
                            className={styles.secondaryButton}
                            disabled={isSyncing}
                            onClick={() => resolveConflict('server')}
                        >
                            サーバーのデータを残す
                        </button>
                    </div>
                </div>
            )}

            <div className={styles.buttonRow}>
                <button
                    type="button"
                    className={styles.button}
                    disabled={!canSync || hasConflict}
                    onClick={() => sync()}
                >
                    {isSyncing ? '同期中...' : '今すぐ同期'}
                </button>
                <button
                    type="button"
                    className={styles.secondaryButton}
                    disabled={!canSync}
                    onClick={onRestore}
                >
                    サーバーから復元
                </button>
            </div>
        </div>
    );
}

const apiUrlSchema = z.object({
    apiUrl: z
        .string()
        .trim()
        .refine(
            (value) => value === '' || /^https?:\/\/[^\s/]+/i.test(value),
            'http:// または https:// で始まるURLを入力してください'
        ),
});

type ApiUrlFormValues = z.infer<typeof apiUrlSchema>;

/**
 * API の URL。入力するたびに自動で保存し、形式が正しくなければエラーを表示する
 */
function ApiUrlSettings() {
    const apiUrl = useAuthStore((s) => s.apiUrl);
    const setApiUrl = useAuthStore((s) => s.setApiUrl);

    const {
        register,
        formState: { errors },
    } = useForm<ApiUrlFormValues>({
        resolver: zodResolver(apiUrlSchema),
        mode: 'onChange',
        defaultValues: { apiUrl },
    });

    return (
        <form
            className={styles.section}
            onSubmit={(e) => e.preventDefault()}
            noValidate
        >
            <div className={styles.sectionTitle}>サーバー設定</div>
            <div className={styles.row}>
                <label className={styles.label} htmlFor="api-url">
                    API URL
                </label>
                <input
                    id="api-url"
                    type="url"
                    className={styles.input}
                    aria-invalid={!!errors.apiUrl}
                    aria-describedby={
                        errors.apiUrl ? 'api-url-error' : undefined
                    }
                    placeholder="https://example.com"
                    autoComplete="off"
                    {...register('apiUrl', {
                        onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                            // 形式が正しくなくても入力どおりに保存する
                            // （前の URL のまま同期が続き、画面と食い違うのを防ぐ）
                            setApiUrl(e.target.value.trim());
                        },
                    })}
                />
                {errors.apiUrl && (
                    <span id="api-url-error" className={styles.errorText}>
                        {errors.apiUrl.message}
                    </span>
                )}
            </div>
        </form>
    );
}

const encryptionKeySchema = z.object({
    // 空欄で保存するとキーを削除する
    encryptionKey: z
        .string()
        .trim()
        .refine(
            (value) => value === '' || isValidEncryptionKey(value),
            '64文字の16進数（0-9, a-f）で入力してください'
        ),
});

type EncryptionKeyFormInput = z.input<typeof encryptionKeySchema>;
type EncryptionKeyFormValues = z.output<typeof encryptionKeySchema>;

/**
 * 家計簿・ポートフォリオ・mf-scraper で共通の暗号化キー
 */
function EncryptionKeySettings() {
    const encryptionKey = useEncryptionKeyStore((s) => s.encryptionKey);
    const setEncryptionKey = useEncryptionKeyStore((s) => s.setEncryptionKey);
    const [saved, setSaved] = useState(false);

    const {
        control,
        register,
        handleSubmit,
        getValues,
        reset,
        setValue,
        formState: { errors, isValid },
    } = useForm<EncryptionKeyFormInput, unknown, EncryptionKeyFormValues>({
        resolver: zodResolver(encryptionKeySchema),
        mode: 'onChange',
        defaultValues: { encryptionKey },
    });

    // 別の画面や同期でキーが変わったらフォームにも反映する
    // （初回表示時に reset すると入力時の検証エラーが表示されなくなるため、値が違うときだけ）
    useEffect(() => {
        if (getValues('encryptionKey').trim() !== encryptionKey) {
            reset({ encryptionKey });
        }
    }, [encryptionKey, getValues, reset]);

    const draft = useWatch({ control, name: 'encryptionKey' });
    const trimmed = draft.trim();
    const isDirty = trimmed !== encryptionKey;

    // 生成しただけでは保存しないため、確認は保存時に行う
    const onGenerate = () => {
        setValue('encryptionKey', generateEncryptionKey(), {
            shouldValidate: true,
        });
        setSaved(false);
    };

    const onSave = handleSubmit((values) => {
        // Enter キーでの送信でも、今のキーを誤って置き換えたり削除したりしないよう確認する
        if (
            encryptionKey &&
            values.encryptionKey !== encryptionKey &&
            !confirm(
                values.encryptionKey === ''
                    ? '暗号化キーを削除すると、サーバー上のデータを同期できなくなります。削除しますか？'
                    : 'キーを変更すると、今のキーで暗号化されたサーバー上のデータは読めなくなります。変更しますか？'
            )
        ) {
            return;
        }
        setEncryptionKey(values.encryptionKey);
        setSaved(true);
    });

    return (
        <form className={styles.section} onSubmit={onSave} noValidate>
            <div className={styles.sectionTitle}>暗号化キー</div>
            <div className={styles.row}>
                <label className={styles.label} htmlFor="encryption-key">
                    暗号化キー（64文字の16進数）
                </label>
                <input
                    id="encryption-key"
                    type="password"
                    className={styles.input}
                    aria-invalid={!!errors.encryptionKey}
                    aria-describedby={
                        errors.encryptionKey
                            ? 'encryption-key-error'
                            : undefined
                    }
                    placeholder="0123...abcdef（64文字）"
                    autoComplete="off"
                    spellCheck={false}
                    {...register('encryptionKey', {
                        onChange: () => setSaved(false),
                    })}
                />
                {errors.encryptionKey && (
                    <span
                        id="encryption-key-error"
                        className={styles.errorText}
                    >
                        {errors.encryptionKey.message}
                    </span>
                )}
                <span className={styles.infoText}>
                    家計簿・ポートフォリオのデータ同期と mf-scraper
                    のデータは、すべてこのキーでE2E暗号化されます。すべてのデバイスと
                    mf-scraper
                    の設定ファイル（encryptionKey）に同じキーを設定してください。
                </span>
            </div>
            <div className={styles.buttonRow}>
                <button
                    type="submit"
                    className={styles.button}
                    disabled={!isDirty || !isValid}
                >
                    保存
                </button>
                <button
                    type="button"
                    className={styles.button}
                    onClick={onGenerate}
                >
                    新しいキーを生成
                </button>
                {draft && (
                    <button
                        type="button"
                        className={styles.button}
                        onClick={() => navigator.clipboard?.writeText(trimmed)}
                    >
                        コピー
                    </button>
                )}
            </div>
            {saved && !isDirty && (
                <span className={styles.infoText}>保存しました</span>
            )}
        </form>
    );
}

function PasskeySignIn() {
    const signInWithPasskey = useAuthStore((s) => s.signInWithPasskey);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const onSignIn = async () => {
        setIsSubmitting(true);
        setError(null);
        try {
            await signInWithPasskey();
        } catch (e) {
            setError(errorMessage(e, 'ログインに失敗しました'));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div
            className={css({
                display: 'flex',
                flexDirection: 'column',
                gap: '3',
            })}
        >
            <div>
                <button
                    type="button"
                    className={styles.button}
                    disabled={isSubmitting}
                    onClick={onSignIn}
                >
                    {isSubmitting ? 'ログイン中...' : 'パスキーでログイン'}
                </button>
            </div>
            {error && <span className={styles.errorText}>{error}</span>}
            <span className={styles.infoText}>
                初めて使うときやパスキーをなくしたときは、サーバーでログインリンクを発行してください。
            </span>
        </div>
    );
}

function PasskeyManager() {
    const apiUrl = useAuthStore((s) => s.apiUrl);
    const email = useAuthStore((s) => s.email);
    const logout = useAuthStore((s) => s.logout);
    const [passkeys, setPasskeys] = useState<PasskeyItem[] | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        const { data, error } =
            await getAuthClient(apiUrl).passkey.listUserPasskeys();
        if (error) {
            setError(error.message ?? 'パスキーの取得に失敗しました');
            return;
        }
        setPasskeys(data ?? []);
    }, [apiUrl]);

    useEffect(() => {
        load();
    }, [load]);

    const run = async (action: () => Promise<void>, fallback: string) => {
        setBusy(true);
        setError(null);
        try {
            await action();
            await load();
        } catch (e) {
            setError(errorMessage(e, fallback));
        } finally {
            setBusy(false);
        }
    };

    const addPasskey = () =>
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
        }, 'パスキーの登録に失敗しました');

    const deletePasskey = (id: string) =>
        run(async () => {
            const { error } = await getAuthClient(apiUrl).passkey.deletePasskey(
                { id }
            );
            if (error) {
                throw new Error(
                    error.message ?? 'パスキーの削除に失敗しました'
                );
            }
        }, 'パスキーの削除に失敗しました');

    return (
        <div
            className={css({
                display: 'flex',
                flexDirection: 'column',
                gap: '3',
            })}
        >
            <div className={styles.infoText}>
                {email ? `${email} でログイン中です。` : 'ログイン中です。'}
            </div>

            {passkeys?.length === 0 && (
                <div className={styles.errorBanner}>
                    パスキーが未登録です。次回からログインできるよう、このデバイスに登録してください。
                </div>
            )}

            {passkeys && passkeys.length > 0 && (
                <ul
                    className={css({
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2',
                    })}
                >
                    {passkeys.map((passkey) => (
                        <li
                            key={passkey.id}
                            className={css({
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '2',
                                fontSize: 'sm',
                            })}
                        >
                            <span>
                                {passkey.name || 'パスキー'}（
                                {new Date(passkey.createdAt).toLocaleDateString(
                                    'ja-JP'
                                )}
                                に登録）
                            </span>
                            <button
                                type="button"
                                className={styles.dangerButton}
                                disabled={busy}
                                onClick={() => {
                                    if (
                                        window.confirm(
                                            'このパスキーを削除しますか？'
                                        )
                                    ) {
                                        deletePasskey(passkey.id);
                                    }
                                }}
                            >
                                削除
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            {error && <span className={styles.errorText}>{error}</span>}

            <div className={styles.buttonRow}>
                <button
                    type="button"
                    className={styles.button}
                    disabled={busy}
                    onClick={addPasskey}
                >
                    このデバイスにパスキーを追加
                </button>
                <button
                    type="button"
                    className={styles.dangerButton}
                    onClick={() => logout()}
                >
                    ログアウト
                </button>
            </div>
        </div>
    );
}
