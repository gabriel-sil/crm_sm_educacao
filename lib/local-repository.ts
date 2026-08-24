export type AsyncRepository<T> = { load: () => Promise<T | null>; save: (value: T) => Promise<void>; clear: () => Promise<void> };
export type StorageAdapter = { getItem: (key: string) => string | null; setItem: (key: string, value: string) => void; removeItem: (key: string) => void };
export type MigrationResult<T> = { value: T; backup?: unknown };
export type Migration<T> = (legacy: unknown) => MigrationResult<T> | null;
export type RepositoryContracts<TSimulations, TParameters, TApprovals, TProposals, TProfile> = { simulations: AsyncRepository<TSimulations>; parameters: AsyncRepository<TParameters>; approvals: AsyncRepository<TApprovals>; proposals: AsyncRepository<TProposals>; profile: AsyncRepository<TProfile> };

const browserStorage = (): StorageAdapter | null => typeof window === "undefined" ? null : window.localStorage;
export const memoryStorage = (): StorageAdapter => { const data = new Map<string, string>(); return { getItem: key => data.get(key) ?? null, setItem: (key, value) => void data.set(key, value), removeItem: key => void data.delete(key) }; };

export function createLocalRepository<T>(key: string, version: number, migration?: Migration<T>, storage: StorageAdapter | null = browserStorage()): AsyncRepository<T> {
  const storageKey = `${key}:v${version}`; const backupKey = `${key}:migration-backup`;
  return {
    async load() {
      if (!storage) return null;
      try { const current = storage.getItem(storageKey); if (current) return JSON.parse(current) as T; if (!migration) return null; for (let prior = version - 1; prior >= 1; prior -= 1) { const legacy = storage.getItem(`${key}:v${prior}`); if (!legacy) continue; const migrated = migration(JSON.parse(legacy)); if (!migrated) continue; storage.setItem(storageKey, JSON.stringify(migrated.value)); if (migrated.backup !== undefined) storage.setItem(backupKey, JSON.stringify({ migratedAt: new Date().toISOString(), backup: migrated.backup })); return migrated.value; } return null; } catch { return null; }
    },
    async save(value) { if (storage) storage.setItem(storageKey, JSON.stringify(value)); },
    async clear() { if (storage) storage.removeItem(storageKey); },
  };
}
