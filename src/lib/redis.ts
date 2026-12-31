import { Redis } from "@upstash/redis";

interface MemEntry {
  value: unknown;
  expiresAt?: number;
}

interface MemStore {
  kv: Map<string, MemEntry>;
  lists: Map<string, string[]>;
  sets: Map<string, Set<string>>;
  zsets: Map<string, Map<string, number>>;
}

declare global {
  var __sportlabMemStore: MemStore | undefined;
  var __sportlabUpstashClient: Redis | null | undefined;
}

function getMemStore(): MemStore {
  if (!globalThis.__sportlabMemStore) {
    globalThis.__sportlabMemStore = {
      kv: new Map(),
      lists: new Map(),
      sets: new Map(),
      zsets: new Map(),
    };
  }
  return globalThis.__sportlabMemStore;
}

function getRedisUrl(): string | undefined {
  return process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
}

function getRedisToken(): string | undefined {
  return process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
}

export function isUpstashConfigured(): boolean {
  return Boolean(getRedisUrl() && getRedisToken());
}

function getUpstash(): Redis | null {
  if (!isUpstashConfigured()) return null;
  if (globalThis.__sportlabUpstashClient === undefined) {
    globalThis.__sportlabUpstashClient = new Redis({
      url: getRedisUrl()!,
      token: getRedisToken()!,
    });
  }
  return globalThis.__sportlabUpstashClient;
}

function purgeIfExpired(key: string): void {
  const store = getMemStore();
  const entry = store.kv.get(key);
  if (entry && entry.expiresAt && entry.expiresAt <= Date.now()) {
    store.kv.delete(key);
  }
}

export type BatchOp =
  | { op: "set"; key: string; value: unknown; ex?: number }
  | { op: "sadd"; key: string; members: string[] }
  | { op: "zadd"; key: string; score: number; member: string }
  | { op: "lpush"; key: string; value: unknown }
  | { op: "rpush"; key: string; value: unknown };

export const db = {
  async get<T = unknown>(key: string): Promise<T | null> {
    const client = getUpstash();
    if (client) {
      const val = await client.get<T>(key);
      return val ?? null;
    }
    purgeIfExpired(key);
    const entry = getMemStore().kv.get(key);
    if (!entry) return null;
    return entry.value as T;
  },

  async mget<T = unknown>(keys: string[]): Promise<(T | null)[]> {
    if (keys.length === 0) return [];
    const client = getUpstash();
    if (client) {
      const vals = await client.mget<T[]>(...keys);
      return vals.map((v) => (v === undefined ? null : v));
    }
    return keys.map((k) => {
      purgeIfExpired(k);
      const entry = getMemStore().kv.get(k);
      return entry ? (entry.value as T) : null;
    });
  },

  async set(
    key: string,
    value: unknown,
    opts?: { ex?: number; nx?: boolean }
  ): Promise<boolean> {
    const client = getUpstash();
    if (client) {
      if (opts?.nx && opts?.ex) {
        const res = await client.set(key, value, { nx: true, ex: opts.ex });
        return res === "OK";
      }
      if (opts?.nx) {
        const res = await client.set(key, value, { nx: true });
        return res === "OK";
      }
      if (opts?.ex) {
        await client.set(key, value, { ex: opts.ex });
        return true;
      }
      await client.set(key, value);
      return true;
    }
    purgeIfExpired(key);
    const store = getMemStore();
    if (opts?.nx && store.kv.has(key)) {
      return false;
    }
    store.kv.set(key, {
      value: structuredClone(value),
      expiresAt: opts?.ex ? Date.now() + opts.ex * 1000 : undefined,
    });
    return true;
  },

  async del(...keys: string[]): Promise<number> {
    if (keys.length === 0) return 0;
    const client = getUpstash();
    if (client) {
      return await client.del(...keys);
    }
    const store = getMemStore();
    let count = 0;
    for (const k of keys) {
      if (store.kv.delete(k)) count++;
      if (store.lists.delete(k)) count++;
      if (store.sets.delete(k)) count++;
      if (store.zsets.delete(k)) count++;
    }
    return count;
  },

  async expire(key: string, seconds: number): Promise<void> {
    const client = getUpstash();
    if (client) {
      await client.expire(key, seconds);
      return;
    }
    purgeIfExpired(key);
    const entry = getMemStore().kv.get(key);
    if (entry) {
      entry.expiresAt = Date.now() + seconds * 1000;
    }
  },

  async incr(key: string, exSeconds?: number): Promise<number> {
    const client = getUpstash();
    if (client) {
      const next = await client.incr(key);
      if (exSeconds && next === 1) {
        await client.expire(key, exSeconds);
      }
      return next;
    }
    purgeIfExpired(key);
    const store = getMemStore();
    const cur = store.kv.get(key);
    const next = (typeof cur?.value === "number" ? cur.value : Number(cur?.value || 0)) + 1;
    store.kv.set(key, {
      value: next,
      expiresAt:
        cur?.expiresAt ?? (exSeconds ? Date.now() + exSeconds * 1000 : undefined),
    });
    return next;
  },

  async keys(pattern: string): Promise<string[]> {
    const client = getUpstash();
    if (client) {
      return await client.keys(pattern);
    }
    const store = getMemStore();
    const regex = new RegExp(
      "^" + pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$"
    );
    const found = new Set<string>();
    for (const k of store.kv.keys()) {
      purgeIfExpired(k);
      if (store.kv.has(k) && regex.test(k)) found.add(k);
    }
    for (const k of store.lists.keys()) {
      if (regex.test(k)) found.add(k);
    }
    for (const k of store.sets.keys()) {
      if (regex.test(k)) found.add(k);
    }
    for (const k of store.zsets.keys()) {
      if (regex.test(k)) found.add(k);
    }
    return Array.from(found);
  },

  async lpush(key: string, value: unknown): Promise<void> {
    const serialized = typeof value === "string" ? value : JSON.stringify(value);
    const client = getUpstash();
    if (client) {
      await client.lpush(key, serialized);
      return;
    }
    const store = getMemStore();
    const list = store.lists.get(key) ?? [];
    list.unshift(serialized);
    store.lists.set(key, list);
  },

  async rpush(key: string, value: unknown): Promise<void> {
    const serialized = typeof value === "string" ? value : JSON.stringify(value);
    const client = getUpstash();
    if (client) {
      await client.rpush(key, serialized);
      return;
    }
    const store = getMemStore();
    const list = store.lists.get(key) ?? [];
    list.push(serialized);
    store.lists.set(key, list);
  },

  async lrange<T = unknown>(key: string, start: number, stop: number): Promise<T[]> {
    const client = getUpstash();
    if (client) {
      const items = await client.lrange(key, start, stop);
      return items.map((item) => {
        if (typeof item === "string") {
          try {
            return JSON.parse(item) as T;
          } catch {
            return item as unknown as T;
          }
        }
        return item as T;
      });
    }
    const list = getMemStore().lists.get(key) ?? [];
    const end = stop < 0 ? list.length + stop + 1 : stop + 1;
    return list.slice(start, end).map((item) => {
      try {
        return JSON.parse(item) as T;
      } catch {
        return item as unknown as T;
      }
    });
  },

  async ltrim(key: string, start: number, stop: number): Promise<void> {
    const client = getUpstash();
    if (client) {
      await client.ltrim(key, start, stop);
      return;
    }
    const list = getMemStore().lists.get(key);
    if (!list) return;
    const end = stop < 0 ? list.length + stop + 1 : stop + 1;
    getMemStore().lists.set(key, list.slice(start, end));
  },

  async lpop<T = unknown>(key: string): Promise<T | null> {
    const client = getUpstash();
    if (client) {
      const item = await client.lpop(key);
      if (item === null || item === undefined) return null;
      if (typeof item === "string") {
        try {
          return JSON.parse(item) as T;
        } catch {
          return item as unknown as T;
        }
      }
      return item as T;
    }
    const list = getMemStore().lists.get(key);
    if (!list || list.length === 0) return null;
    const item = list.shift()!;
    try {
      return JSON.parse(item) as T;
    } catch {
      return item as unknown as T;
    }
  },

  async sadd(key: string, ...members: string[]): Promise<void> {
    if (members.length === 0) return;
    const client = getUpstash();
    if (client) {
      await client.sadd(key, ...(members as [string, ...string[]]));
      return;
    }
    const store = getMemStore();
    const set = store.sets.get(key) ?? new Set<string>();
    for (const m of members) set.add(m);
    store.sets.set(key, set);
  },

  async smembers(key: string): Promise<string[]> {
    const client = getUpstash();
    if (client) {
      return await client.smembers(key);
    }
    return Array.from(getMemStore().sets.get(key) ?? []);
  },

  async srem(key: string, member: string): Promise<void> {
    const client = getUpstash();
    if (client) {
      await client.srem(key, member);
      return;
    }
    getMemStore().sets.get(key)?.delete(member);
  },

  async zadd(key: string, score: number, member: string): Promise<void> {
    const client = getUpstash();
    if (client) {
      await client.zadd(key, { score, member });
      return;
    }
    const store = getMemStore();
    const z = store.zsets.get(key) ?? new Map<string, number>();
    z.set(member, score);
    store.zsets.set(key, z);
  },

  async zrange(key: string, start = 0, stop = -1): Promise<string[]> {
    const client = getUpstash();
    if (client) {
      const res = await client.zrange<string[]>(key, start, stop);
      return res.map(String);
    }
    const z = getMemStore().zsets.get(key);
    if (!z) return [];
    const sorted = Array.from(z.entries())
      .sort((a, b) => a[1] - b[1])
      .map(([m]) => m);
    const end = stop < 0 ? sorted.length + stop + 1 : stop + 1;
    return sorted.slice(start, end);
  },

  async zrem(key: string, member: string): Promise<void> {
    const client = getUpstash();
    if (client) {
      await client.zrem(key, member);
      return;
    }
    getMemStore().zsets.get(key)?.delete(member);
  },

  async acquireSlotsLock(
    keys: string[],
    value: string,
    ttlSeconds?: number
  ): Promise<boolean> {
    if (keys.length === 0) return true;
    const uniqueKeys = Array.from(new Set(keys));
    const client = getUpstash();
    if (client) {
      const script = ttlSeconds
        ? `
          for i = 1, #KEYS do
            if redis.call('EXISTS', KEYS[i]) == 1 then
              return 0
            end
          end
          for i = 1, #KEYS do
            redis.call('SET', KEYS[i], ARGV[1], 'EX', tonumber(ARGV[2]))
          end
          return 1
        `
        : `
          for i = 1, #KEYS do
            if redis.call('EXISTS', KEYS[i]) == 1 then
              return 0
            end
          end
          for i = 1, #KEYS do
            redis.call('SET', KEYS[i], ARGV[1])
          end
          return 1
        `;
      const args = ttlSeconds ? [value, String(ttlSeconds)] : [value];
      const res = await client.eval(script, uniqueKeys, args);
      return Number(res) === 1;
    }
    const store = getMemStore();
    for (const k of uniqueKeys) {
      purgeIfExpired(k);
      if (store.kv.has(k)) return false;
    }
    const expiresAt = ttlSeconds ? Date.now() + ttlSeconds * 1000 : undefined;
    for (const k of uniqueKeys) {
      store.kv.set(k, { value, expiresAt });
    }
    return true;
  },

  async releaseSlotsIfOwned(keys: string[], expectedValue: string): Promise<void> {
    if (keys.length === 0) return;
    const uniqueKeys = Array.from(new Set(keys));
    const client = getUpstash();
    if (client) {
      const script = `
        for i = 1, #KEYS do
          if redis.call('GET', KEYS[i]) == ARGV[1] then
            redis.call('DEL', KEYS[i])
          end
        end
        return 1
      `;
      await client.eval(script, uniqueKeys, [expectedValue]);
      return;
    }
    const store = getMemStore();
    for (const k of uniqueKeys) {
      purgeIfExpired(k);
      if (store.kv.get(k)?.value === expectedValue) {
        store.kv.delete(k);
      }
    }
  },

  async extendSlotsIfOwned(
    keys: string[],
    expectedValue: string,
    ttlSeconds: number
  ): Promise<boolean> {
    if (keys.length === 0) return true;
    const uniqueKeys = Array.from(new Set(keys));
    const client = getUpstash();
    if (client) {
      const script = `
        for i = 1, #KEYS do
          if redis.call('GET', KEYS[i]) ~= ARGV[1] then
            return 0
          end
        end
        for i = 1, #KEYS do
          redis.call('EXPIRE', KEYS[i], tonumber(ARGV[2]))
        end
        return 1
      `;
      const res = await client.eval(script, uniqueKeys, [
        expectedValue,
        String(ttlSeconds),
      ]);
      return Number(res) === 1;
    }
    const store = getMemStore();
    for (const k of uniqueKeys) {
      purgeIfExpired(k);
      if (store.kv.get(k)?.value !== expectedValue) return false;
    }
    const expiresAt = Date.now() + ttlSeconds * 1000;
    for (const k of uniqueKeys) {
      const entry = store.kv.get(k);
      if (entry) entry.expiresAt = expiresAt;
    }
    return true;
  },

  async convertHoldToBooking(
    keys: string[],
    holdValue: string,
    bookingValue: string
  ): Promise<boolean> {
    if (keys.length === 0) return true;
    const uniqueKeys = Array.from(new Set(keys));
    const client = getUpstash();
    if (client) {
      const script = `
        for i = 1, #KEYS do
          local v = redis.call('GET', KEYS[i])
          if v ~= false and v ~= ARGV[1] then
            return 0
          end
        end
        for i = 1, #KEYS do
          redis.call('SET', KEYS[i], ARGV[2])
        end
        return 1
      `;
      const res = await client.eval(script, uniqueKeys, [holdValue, bookingValue]);
      return Number(res) === 1;
    }
    const store = getMemStore();
    for (const k of uniqueKeys) {
      purgeIfExpired(k);
      const existing = store.kv.get(k)?.value;
      if (existing !== undefined && existing !== holdValue) {
        return false;
      }
    }
    for (const k of uniqueKeys) {
      store.kv.set(k, { value: bookingValue });
    }
    return true;
  },

  async execBatch(ops: BatchOp[], chunkSize = 150): Promise<void> {
    if (ops.length === 0) return;
    const client = getUpstash();
    if (client) {
      for (let i = 0; i < ops.length; i += chunkSize) {
        const slice = ops.slice(i, i + chunkSize);
        const p = client.pipeline();
        for (const item of slice) {
          switch (item.op) {
            case "set":
              if (item.ex) {
                p.set(item.key, item.value, { ex: item.ex });
              } else {
                p.set(item.key, item.value);
              }
              break;
            case "sadd":
              if (item.members.length > 0) {
                p.sadd(item.key, ...(item.members as [string, ...string[]]));
              }
              break;
            case "zadd":
              p.zadd(item.key, { score: item.score, member: item.member });
              break;
            case "lpush": {
              const serialized =
                typeof item.value === "string" ? item.value : JSON.stringify(item.value);
              p.lpush(item.key, serialized);
              break;
            }
            case "rpush": {
              const serialized =
                typeof item.value === "string" ? item.value : JSON.stringify(item.value);
              p.rpush(item.key, serialized);
              break;
            }
          }
        }
        await p.exec();
      }
      return;
    }

    // In-memory fallback
    const store = getMemStore();
    for (const item of ops) {
      switch (item.op) {
        case "set":
          store.kv.set(item.key, {
            value: structuredClone(item.value),
            expiresAt: item.ex ? Date.now() + item.ex * 1000 : undefined,
          });
          break;
        case "sadd": {
          if (item.members.length === 0) break;
          const set = store.sets.get(item.key) ?? new Set<string>();
          for (const m of item.members) set.add(m);
          store.sets.set(item.key, set);
          break;
        }
        case "zadd": {
          const z = store.zsets.get(item.key) ?? new Map<string, number>();
          z.set(item.member, item.score);
          store.zsets.set(item.key, z);
          break;
        }
        case "lpush": {
          const serialized =
            typeof item.value === "string" ? item.value : JSON.stringify(item.value);
          const list = store.lists.get(item.key) ?? [];
          list.unshift(serialized);
          store.lists.set(item.key, list);
          break;
        }
        case "rpush": {
          const serialized =
            typeof item.value === "string" ? item.value : JSON.stringify(item.value);
          const list = store.lists.get(item.key) ?? [];
          list.push(serialized);
          store.lists.set(item.key, list);
          break;
        }
      }
    }
  },

  async flushSportlabKeys(): Promise<void> {
    const client = getUpstash();
    if (client) {
      const all = await client.keys("sportlab:*");
      if (all.length > 0) {
        const chunkSize = 100;
        for (let i = 0; i < all.length; i += chunkSize) {
          await client.del(...all.slice(i, i + chunkSize));
        }
      }
      return;
    }
    const store = getMemStore();
    store.kv.clear();
    store.lists.clear();
    store.sets.clear();
    store.zsets.clear();
  },
};

export async function checkRateLimit(
  ip: string,
  route: string,
  maxRequests = 30,
  windowSeconds = 60
): Promise<boolean> {
  const key = `sportlab:ratelimit:${ip}:${route}`;
  const count = await db.incr(key, windowSeconds);
  return count <= maxRequests;
}
