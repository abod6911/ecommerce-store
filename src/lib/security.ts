import { BOOKS_DATA, COURSES_DATA } from "@/data/mockData";

export const MAX_IMPORT_JSON_BYTES = 1024 * 1024; // 1 MB max for JSON backup imports

/**
 * Allow only safe URL schemes (relative single-slash paths, hash anchors, https, http, mailto, tel).
 * Rejects javascript:, data:, vbscript:, and protocol-relative // URLs to prevent XSS.
 */
export function sanitizeSafeUrl(url: string | null | undefined, fallback = "#"): string {
  if (!url || typeof url !== "string") return fallback;
  const cleaned = url.replace(/[\u0000-\u001F\u007F]/g, "").trim();
  if (!cleaned) return fallback;
  if (/^\/(?!\/)/.test(cleaned) || /^#/.test(cleaned)) {
    return cleaned;
  }
  if (/^(https?:|mailto:|tel:)/i.test(cleaned)) {
    return cleaned;
  }
  return fallback;
}

/**
 * Strip HTML tags, control characters, and limit string length to prevent XSS/injection.
 */
export function sanitizeText(input: string | null | undefined, maxLength = 300): string {
  if (!input || typeof input !== "string") return "";
  return input
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, maxLength);
}

/**
 * Neutralize CSV formula injection (Excel / Google Sheets DDE/formula execution)
 * and properly quote RFC-4180 CSV cells.
 */
export function escapeCsvCell(value: unknown): string {
  let text = String(value ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

/**
 * Cryptographically strong order reference (SHW-XXXXXX), avoiding predictable 4-digit IDs.
 */
export function generateSecureOrderNumber(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  const cryptoApi = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;

  if (cryptoApi && typeof cryptoApi.getRandomValues === "function") {
    cryptoApi.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  let suffix = "";
  for (let i = 0; i < bytes.length; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `SHW-${suffix}`;
}

/**
 * Safe Web Storage wrappers (handles QuotaExceededError, private-browsing SecurityError, bad JSON).
 */
export function safeStorageGet<T>(
  storage: Storage | null | undefined,
  key: string,
  fallback: T
): T {
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function safeStorageSet(
  storage: Storage | null | undefined,
  key: string,
  value: unknown
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function safeStorageRemove(
  storage: Storage | null | undefined,
  key: string
): void {
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {}
}

/**
 * PBKDF2-SHA256 key derivation via Web Crypto API for local preview passphrase verification.
 */
export async function pbkdf2Hex(
  password: string,
  salt: string,
  iterations = 120000
): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derivedBits = await window.crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: encoder.encode(salt),
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );
  return Array.from(new Uint8Array(derivedBits))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Generate a random hex salt using CSPRNG.
 */
export function generateRandomSaltHex(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Validate email address format strictly.
 */
export function isValidEmail(email: string): boolean {
  if (!email || email.length > 254) return false;
  return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email.trim());
}

/**
 * Normalize & validate Saudi phone numbers (05XXXXXXXX or +9665XXXXXXXX or 5XXXXXXXX).
 */
export function normalizeSaudiPhone(phone: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.startsWith("966")) return digits.slice(0, 12);
  if (digits.startsWith("05")) return `966${digits.slice(1, 10)}`;
  if (digits.startsWith("5")) return `966${digits.slice(0, 9)}`;
  return digits.slice(0, 15);
}

export function isValidSaudiPhone(phone: string): boolean {
  const normalized = normalizeSaudiPhone(phone);
  return /^9665\d{8}$/.test(normalized) || /^\d{9,15}$/.test(phone.replace(/[^\d]/g, ""));
}

/**
 * Constant-time string comparison to prevent timing side-channel attacks.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const maxLen = Math.max(a.length, b.length);
  let mismatch = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) {
    const codeA = i < a.length ? a.charCodeAt(i) : 0;
    const codeB = i < b.length ? b.charCodeAt(i) : 0;
    mismatch |= codeA ^ codeB;
  }
  return mismatch === 0;
}

/**
 * Sliding-window rate limiter to mitigate brute-force and spam flooding.
 */
const rateLimitBuckets = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  maxAttempts: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const timestamps = (rateLimitBuckets.get(key) || []).filter((t) => now - t < windowMs);

  if (timestamps.length >= maxAttempts) {
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - timestamps[0])) / 1000));
    rateLimitBuckets.set(key, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  rateLimitBuckets.set(key, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

/**
 * Server-trusted price calculation against official catalog (prevents client price tampering).
 */
export function computeVerifiedOrderTotal(params: {
  items?: Array<{ id: string; quantity: number }>;
  quantity?: number;
  shippingCity: string;
}): { subtotal: number; shippingCost: number; vatAmount: number; totalSar: number } {
  let subtotal = 0;

  if (params.items && params.items.length > 0) {
    for (const entry of params.items) {
      const qty = Math.max(1, Math.min(50, Math.floor(Number(entry.quantity) || 1)));
      const foundBook = BOOKS_DATA.find((b) => b.id === entry.id);
      const foundCourse = COURSES_DATA.find((c) => c.id === entry.id);
      const matched = foundBook || foundCourse;
      if (matched) {
        subtotal += matched.price * qty;
      } else {
        subtotal += 50 * qty;
      }
    }
  } else {
    const qty = Math.max(1, Math.min(50, Math.floor(Number(params.quantity) || 1)));
    const defaultBookPrice = BOOKS_DATA[0]?.price ?? 50;
    subtotal = defaultBookPrice * qty;
  }

  const totalSar = Math.max(0, Math.round(subtotal * 100) / 100);
  return { subtotal: totalSar, shippingCost: 0, vatAmount: 0, totalSar };
}
