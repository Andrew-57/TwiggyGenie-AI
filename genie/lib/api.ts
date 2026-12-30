function resolveApiBase(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL;
  if (configured && configured.trim().length > 0) {
    return configured.replace(/\/$/, "");
  }
  // When running standalone Next.js dev server on :3000 without Nginx, talk directly to :8000.
  if (typeof window !== "undefined" && window.location.port === "3000") {
    return `${window.location.protocol}//${window.location.hostname}:8000`;
  }
  // Behind Nginx (e.g., http://localhost:8080 or https://domain), use same-origin relative paths.
  return "";
}

export const API_BASE = resolveApiBase();

const CACHE_PREFIX = "tg_swr_v1:";
const DEFAULT_FRESH_MS = 20_000; // Consider cached GET fresh for 20s to avoid redundant requests
const MAX_STALE_MS = 10 * 60_000; // Show stale cached data up to 10m while revalidating

interface CacheEntry<T = any> {
  data: T;
  ts: number;
}

const memCache = new Map<string, CacheEntry>();
const inflightGets = new Map<string, Promise<any>>();
const listeners = new Set<(topic: string) => void>();

export function getToken(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("twiggy_token") || "";
}

function tokenScope(): string {
  const t = getToken();
  if (!t) return "anon";
  // Use trailing slice of token as lightweight non-secret cache scope so user isolation holds
  return t.slice(-16);
}

function cacheKey(path: string): string {
  return `${tokenScope()}|${path}`;
}

export function clearApiCache(): void {
  memCache.clear();
  inflightGets.clear();
  if (typeof window === "undefined") return;
  try {
    const toDelete: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) toDelete.push(k);
    }
    toDelete.forEach((k) => sessionStorage.removeItem(k));
  } catch {
    // Ignore storage errors (private mode / quota)
  }
}

export function readCache<T = any>(path: string): T | null {
  if (typeof window === "undefined") return null;
  const key = cacheKey(path);
  let entry = memCache.get(key);
  if (!entry) {
    try {
      const raw = sessionStorage.getItem(CACHE_PREFIX + key);
      if (raw) {
        entry = JSON.parse(raw) as CacheEntry<T>;
        if (entry && typeof entry.ts === "number") {
          memCache.set(key, entry);
        }
      }
    } catch {
      entry = undefined;
    }
  }
  if (!entry) return null;
  if (Date.now() - entry.ts > MAX_STALE_MS) {
    memCache.delete(key);
    return null;
  }
  return entry.data as T;
}

export function isCacheFresh(path: string, freshMs = DEFAULT_FRESH_MS): boolean {
  if (typeof window === "undefined") return false;
  const key = cacheKey(path);
  const entry = memCache.get(key);
  if (!entry) return false;
  return Date.now() - entry.ts < freshMs;
}

export function writeCache<T = any>(path: string, data: T): void {
  if (typeof window === "undefined") return;
  const key = cacheKey(path);
  const entry: CacheEntry<T> = { data, ts: Date.now() };
  memCache.set(key, entry);
  try {
    sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // Ignore storage quota issues; memCache still accelerates session navigation
  }
}

export function invalidateCache(prefixes: string[]): void {
  if (typeof window === "undefined") return;
  const scopePrefix = `${tokenScope()}|`;
  const removeKeys: string[] = [];
  memCache.forEach((_v, k) => {
    if (k.startsWith(scopePrefix)) {
      const path = k.slice(scopePrefix.length);
      if (prefixes.some((p) => path.startsWith(p))) {
        removeKeys.push(k);
      }
    }
  });
  removeKeys.forEach((k) => {
    memCache.delete(k);
    try {
      sessionStorage.removeItem(CACHE_PREFIX + k);
    } catch {
      // Ignore storage errors
    }
  });
}

export function notifyDataUpdate(topic: string): void {
  listeners.forEach((cb) => {
    try {
      cb(topic);
    } catch {
      // Isolate listener errors
    }
  });
}

export function subscribeDataUpdate(cb: (topic: string) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function setToken(token: string): void {
  clearApiCache();
  if (typeof window !== "undefined") {
    localStorage.setItem("twiggy_token", token);
  }
}

export function clearToken(): void {
  clearApiCache();
  if (typeof window !== "undefined") {
    localStorage.removeItem("twiggy_token");
  }
}

function shouldCacheGet(path: string, method: string): boolean {
  if (method !== "GET") return false;
  // Never cache SSE streams or ephemeral health/eval endpoints
  if (path.includes("/stream") || path.startsWith("/api/health") || path.startsWith("/health")) {
    return false;
  }
  return path.startsWith("/api/");
}

function handlePostMutation(path: string, method: string, data: any): void {
  if (method === "GET") return;

  if (path.startsWith("/api/cart")) {
    if (data && Array.isArray(data.items)) {
      writeCache("/api/cart", data);
    } else {
      invalidateCache(["/api/cart"]);
    }
    notifyDataUpdate("cart");
  } else if (path === "/api/orders/place") {
    // Seed newly placed order into /api/orders cache and clear cart instantly!
    const existing = readCache<{ orders: any[] }>("/api/orders");
    if (data && data.order_id) {
      const restOrders = (existing?.orders || []).filter((o) => o.order_id !== data.order_id);
      writeCache("/api/orders", { orders: [data, ...restOrders] });
    } else {
      invalidateCache(["/api/orders"]);
    }
    writeCache("/api/cart", {
      restaurant_id: null,
      restaurant_name: null,
      items: [],
      subtotal: 0,
      delivery_fee: 0,
      total_amount: 0,
      eta_minutes: 0,
    });
    invalidateCache(["/api/orders/usual"]);
    notifyDataUpdate("cart");
    notifyDataUpdate("orders");
  } else if (path.startsWith("/api/orders/") && path.endsWith("/cancel")) {
    const existing = readCache<{ orders: any[] }>("/api/orders");
    if (data && data.order_id && existing?.orders) {
      writeCache("/api/orders", {
        orders: existing.orders.map((o) => (o.order_id === data.order_id ? data : o)),
      });
    } else {
      invalidateCache(["/api/orders"]);
    }
    notifyDataUpdate("orders");
  } else if (path === "/api/auth/profile") {
    if (data && data.id) {
      writeCache("/api/auth/profile", data);
    } else {
      invalidateCache(["/api/auth/profile"]);
    }
    // Diet/allergen/city changes affect menus & restaurant suggestions
    invalidateCache(["/api/restaurants", "/api/dishes/featured", "/api/dishes/search", "/api/suggestions"]);
    notifyDataUpdate("profile");
  } else if (path.startsWith("/api/admin/")) {
    invalidateCache(["/api/admin/", "/api/restaurants", "/api/dishes/"]);
    notifyDataUpdate("admin");
  }
}

export async function apiFetch<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
  const method = (opts.method || "GET").toUpperCase();
  const token = getToken();
  const base = resolveApiBase();
  const cacheable = shouldCacheGet(path, method);
  const key = cacheKey(path);

  if (cacheable) {
    const existing = inflightGets.get(key);
    if (existing) {
      return existing as Promise<T>;
    }
  }

  const exec = (async () => {
    const res = await fetch(`${base}${path}`, {
      ...opts,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(opts.headers || {}),
      },
    });

    if (res.status === 401) {
      clearToken();
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
      throw new Error("Session expired. Please sign in again.");
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || data.error || `Request failed (${res.status})`);
    }

    if (cacheable) {
      writeCache(path, data);
    } else {
      handlePostMutation(path, method, data);
    }
    return data as T;
  })();

  if (cacheable) {
    inflightGets.set(key, exec);
    exec.finally(() => {
      if (inflightGets.get(key) === exec) {
        inflightGets.delete(key);
      }
    });
  }

  return exec;
}

/**
 * Stale-while-revalidate helper: invokes onData immediately if cached, then
 * revalidates in the background (skipping network if fresh unless force=true).
 */
export function apiSWR<T = any>(
  path: string,
  onData: (data: T) => void,
  opts?: { force?: boolean; freshMs?: number; onError?: (err: Error) => void; onDone?: () => void }
): boolean {
  const cached = readCache<T>(path);
  const hasCached = cached !== null;
  if (hasCached) {
    onData(cached as T);
  }
  if (!opts?.force && hasCached && isCacheFresh(path, opts?.freshMs ?? DEFAULT_FRESH_MS)) {
    opts?.onDone?.();
    return true;
  }
  apiFetch<T>(path)
    .then((fresh) => {
      onData(fresh);
    })
    .catch((e) => {
      opts?.onError?.(e);
    })
    .finally(() => {
      opts?.onDone?.();
    });
  return hasCached;
}
