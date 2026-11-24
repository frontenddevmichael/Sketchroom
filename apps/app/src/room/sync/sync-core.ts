/**
 * Client side of room sync, with no transport of its own: the caller supplies
 * `elements.load`, `elements.push` and `elements.since` (docs/01 section 4).
 *
 * Responsibilities: collect elements whose version changed on `onChange`,
 * debounce 150 ms, push in batches of at most 200, skip echoes, keep a version
 * map for LWW, buffer while offline and flush on reconnect. Applying remote
 * changes is the caller's job so it can pass `captureUpdate: NEVER` and keep
 * remote edits out of local undo.
 */
import { beats, mergeVersions, type Versioned } from "./merge";

export type SyncStatus = "saved" | "saving" | "offline";

export type PushBatch<T> = {
  roomId: string;
  elements: T[];
};

export type RoomTransport<T extends Versioned> = {
  load: (roomId: string, cursor: string | null) => Promise<{ records: T[]; next: string | null }>;
  push: (batch: PushBatch<T>) => Promise<void>;
  since: (roomId: string, since: number) => Promise<T[]>;
};

export type RoomSyncOptions<T extends Versioned> = {
  roomId: string;
  transport: RoomTransport<T>;
  /** Called with winners only; apply with `captureUpdate: NEVER`. */
  applyRemote: (elements: T[]) => void;
  /**
   * Elements the canvas already holds (loaded before mount). Their versions
   * seed the map so opening a room does not push the whole scene back.
   */
  seed?: readonly T[];
  onStatus?: (status: SyncStatus) => void;
  /** docs/01: debounce 150 ms, 200 elements per push. */
  debounceMs?: number;
  batchSize?: number;
  /** docs/01: reload the live stream from last seen minus this overlap. */
  overlapMs?: number;
};

export type RoomSync<T extends Versioned> = {
  load: () => Promise<void>;
  /** Feed every `onChange` snapshot; unchanged elements are ignored. */
  receiveLocal: (elements: readonly T[]) => void;
  /** Feed a live `elements.since` batch. */
  receiveRemote: (records: readonly T[]) => void;
  /** Reconnect: flush what we buffered, then refill from the overlap window. */
  resume: () => Promise<void>;
  flush: () => Promise<void>;
  status: () => SyncStatus;
  lastSeen: () => number;
  dispose: () => void;
};

const DEFAULT_DEBOUNCE_MS = 150;
const DEFAULT_BATCH_SIZE = 200;
const DEFAULT_OVERLAP_MS = 2000;

export function createRoomSync<T extends Versioned>({
  roomId,
  transport,
  applyRemote,
  seed,
  onStatus,
  debounceMs = DEFAULT_DEBOUNCE_MS,
  batchSize = DEFAULT_BATCH_SIZE,
  overlapMs = DEFAULT_OVERLAP_MS,
}: RoomSyncOptions<T>): RoomSync<T> {
  const versions = new Map<string, T>();
  const pending = new Map<string, T>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  let inFlight: Promise<void> | null = null;
  let status: SyncStatus = "saved";
  let lastSeen = 0;

  for (const record of seed ?? []) versions.set(record.id, record);

  const setStatus = (next: SyncStatus) => {
    if (status === next) return;
    status = next;
    onStatus?.(next);
  };

  const commit = async () => {
    timer = null;
    if (pending.size === 0) return;
    const batch = [...pending.values()];
    pending.clear();
    setStatus("saving");
    try {
      for (let index = 0; index < batch.length; index += batchSize) {
        await transport.push({ roomId, elements: batch.slice(index, index + batchSize) });
      }
      setStatus("saved");
    } catch {
      // Keep the unsent elements; the next flush attempts them again.
      for (const element of batch) {
        if (!pending.has(element.id)) pending.set(element.id, element);
      }
      setStatus("offline");
    }
  };

  const flush = async () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    if (inFlight) await inFlight;
    await commit();
  };

  const schedule = () => {
    if (timer !== null) return;
    timer = setTimeout(() => {
      inFlight = commit().finally(() => {
        inFlight = null;
      });
    }, debounceMs);
  };

  const accept = (records: readonly T[]) => {
    const { apply } = mergeVersions(versions, records);
    for (const record of records) {
      const updated = "updated" in record && typeof record.updated === "number" ? record.updated : 0;
      if (updated > lastSeen) lastSeen = updated;
    }
    if (apply.length > 0) applyRemote(apply);
  };

  return {
    async load() {
      let cursor: string | null = null;
      do {
        const page = await transport.load(roomId, cursor);
        accept(page.records);
        cursor = page.next;
      } while (cursor !== null);
      setStatus("saved");
    },

    receiveLocal(elements) {
      let changed = false;
      for (const element of elements) {
        if (!beats(element, versions.get(element.id))) continue;
        versions.set(element.id, element);
        pending.set(element.id, element);
        changed = true;
      }
      if (changed) {
        setStatus("saving");
        schedule();
      }
    },

    receiveRemote(records) {
      accept(records);
    },

    flush,

    async resume() {
      await flush();
      const since = Math.max(0, lastSeen - overlapMs);
      accept(await transport.since(roomId, since));
      setStatus("saved");
    },

    status: () => status,
    lastSeen: () => lastSeen,

    dispose() {
      if (timer !== null) clearTimeout(timer);
      timer = null;
    },
  };
}
