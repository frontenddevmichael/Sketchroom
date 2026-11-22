/**
 * Last-writer-wins merge, by Excalidraw's own rule (docs/01 section 4):
 * higher `version` wins; on equal version the lower `versionNonce` wins. Equal
 * version and nonce means nothing changed, so the local copy stays and both
 * clients converge without an extra write.
 */

export type Versioned = {
  id: string;
  version: number;
  versionNonce: number;
};

/** Positive when `a` is newer than `b`, negative when older, 0 when equal. */
export function compareVersion(a: Versioned, b: Versioned): number {
  if (a.version !== b.version) return a.version - b.version;
  if (a.versionNonce !== b.versionNonce) return b.versionNonce - a.versionNonce;
  return 0;
}

/** True when `candidate` should replace `current`. */
export function beats(candidate: Versioned, current: Versioned | undefined): boolean {
  return current === undefined || compareVersion(candidate, current) > 0;
}

export type MergeResult<T> = {
  /** Winners to apply, in input order. */
  apply: T[];
  /** Records that lost to what we already had (echoes, stale or duplicate). */
  skipped: number;
};

/**
 * Folds records into the version map and returns only the ones that should be
 * applied. The version map is updated for every winner, so an echo of our own
 * write is skipped rather than reapplied.
 */
export function mergeVersions<T extends Versioned>(
  versions: Map<string, T>,
  incoming: readonly T[],
): MergeResult<T> {
  const apply: T[] = [];
  let skipped = 0;
  for (const record of incoming) {
    const current = versions.get(record.id);
    if (beats(record, current)) {
      versions.set(record.id, record);
      apply.push(record);
    } else {
      skipped += 1;
    }
  }
  return { apply, skipped };
}
