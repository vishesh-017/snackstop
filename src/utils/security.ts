/**
 * Input validation, file upload safety, secure random code generation,
 * and client-side rate-limiting helpers for Stage 7 security hardening.
 */

export function sanitizeText(value: string, maxLength = 240): string {
  return value
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validateImageUpload(
  file: File
): { ok: true } | { ok: false; error: string } {
  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

  if (!ALLOWED_TYPES.includes(file.type)) {
    return {
      ok: false,
      error: 'Unsupported image type. Please upload a JPG, PNG, or WebP image.',
    };
  }
  if (file.size > MAX_BYTES) {
    return {
      ok: false,
      error: 'Image size exceeds 2 MB limit. Please choose a smaller file.',
    };
  }
  return { ok: true };
}

/**
 * Cryptographically uniform pickup code generator when Web Crypto is available.
 */
export function generateSecurePickupCode(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    const buf = new Uint32Array(2);
    globalThis.crypto.getRandomValues(buf);
    const letter = letters[buf[0] % letters.length];
    const digits = 100 + (buf[1] % 900);
    return `${letter}${digits}`;
  }
  const letter = letters[Math.floor(Math.random() * letters.length)];
  const digits = Math.floor(100 + Math.random() * 900);
  return `${letter}${digits}`;
}

interface RateBucket {
  timestamps: number[];
}

const rateBuckets = new Map<string, RateBucket>();

/**
 * Sliding-window action rate limiter (e.g. pickup verification attempts, login attempts).
 */
export function checkActionRateLimit(
  actionKey: string,
  maxAttempts: number,
  windowMs: number
): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  const now = Date.now();
  const bucket = rateBuckets.get(actionKey) ?? { timestamps: [] };
  const recent = bucket.timestamps.filter((ts) => now - ts < windowMs);

  if (recent.length >= maxAttempts) {
    const oldest = recent[0];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((windowMs - (now - oldest)) / 1000)
    );
    rateBuckets.set(actionKey, { timestamps: recent });
    return { allowed: false, retryAfterSeconds };
  }

  recent.push(now);
  rateBuckets.set(actionKey, { timestamps: recent });
  return { allowed: true };
}

export function resetActionRateLimit(actionKey: string): void {
  rateBuckets.delete(actionKey);
}
