/** Small in-memory cache with per-entry TTL; evicts the oldest entry past `maxEntries`. */
export class TtlCache {
  private readonly entries = new Map<string, { expiresAt: number; value: Promise<unknown> }>();

  constructor(private readonly maxEntries = 500) {}

  /**
   * Returns the cached value or computes it; concurrent callers share one computation.
   * Values rejected by `shouldCache` (e.g. "not found") are served once, not kept.
   */
  async get<T>(
    key: string,
    ttlMs: number,
    compute: () => Promise<T>,
    shouldCache: (value: T) => boolean = () => true,
  ): Promise<T> {
    const now = Date.now();
    const hit = this.entries.get(key);
    if (hit && hit.expiresAt > now) return hit.value as Promise<T>;

    const value = compute();
    this.entries.delete(key);
    this.entries.set(key, { expiresAt: now + ttlMs, value });
    if (this.entries.size > this.maxEntries) {
      this.entries.delete(this.entries.keys().next().value!);
    }
    // Failures are not cached.
    value.then(
      (v) => shouldCache(v) || this.entries.delete(key),
      () => this.entries.delete(key),
    );
    return value;
  }

  /** Drops every entry, e.g. after a write that changes cached reads. */
  clear(): void {
    this.entries.clear();
  }
}
