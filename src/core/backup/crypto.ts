/**
 * Web Crypto only — no third-party crypto (ARCHITECTURE §16, ADR-09).
 * gzip → PBKDF2-HMAC-SHA256 (600 000) → AES-GCM 256 with the envelope header bound as AAD.
 */

export const PBKDF2_ITERATIONS = 600_000
const SALT_BYTES = 16
const IV_BYTES = 12
const TAG_LENGTH = 128

// Uint8Array<ArrayBuffer> (not ArrayBufferLike) is what Web Crypto's BufferSource accepts under TS 7 lib types.
type Bytes = Uint8Array<ArrayBuffer>

export function randomBytes(length: number): Bytes {
  return crypto.getRandomValues(new Uint8Array(length))
}

export function newSalt(): Bytes {
  return randomBytes(SALT_BYTES)
}

export function newIv(): Bytes {
  return randomBytes(IV_BYTES)
}

export function toBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

export function fromBase64(b64: string): Bytes {
  const binary = atob(b64)
  const out = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i)
  return out
}

async function pipe(bytes: Bytes, stream: CompressionStream | DecompressionStream): Promise<Bytes> {
  const piped = new Blob([bytes]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(piped).arrayBuffer())
}

export const gzip = (bytes: Bytes) => pipe(bytes, new CompressionStream('gzip'))
export const gunzip = (bytes: Bytes) => pipe(bytes, new DecompressionStream('gzip'))

/** Non-extractable AES-GCM key from a password. */
export async function deriveKey(password: string, salt: Bytes, iterations: number = PBKDF2_ITERATIONS): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function encrypt(key: CryptoKey, iv: Bytes, plaintext: Bytes, aad: Bytes): Promise<Bytes> {
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad, tagLength: TAG_LENGTH }, key, plaintext)
  return new Uint8Array(ct)
}

/** Throws (OperationError) on a wrong password, a tampered header or a corrupted payload. */
export async function decrypt(key: CryptoKey, iv: Bytes, ciphertext: Bytes, aad: Bytes): Promise<Bytes> {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: aad, tagLength: TAG_LENGTH }, key, ciphertext)
  return new Uint8Array(pt)
}
