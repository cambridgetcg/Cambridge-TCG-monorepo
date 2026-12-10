/**
 * Encryption utilities for secure token storage
 *
 * Uses AES-256-GCM authenticated encryption for sensitive data such as
 * Shopify offline/online access and refresh tokens.
 *
 * Format history:
 * - v2 (current writer): "v2:" + base64(salt[16] | iv[12] | authTag[16] | ciphertext)
 *   Per-token subkey derived via HKDF-SHA256 from the cached master key.
 *   Eliminates the 100k-iteration synchronous PBKDF2 event-loop stall on every
 *   encrypt()/decrypt() call while using NIST SP 800-38D's 96-bit GCM IV.
 * - v1 (legacy reader): base64(salt[64] | iv[16] | authTag[16] | ciphertext)
 *   Kept for transparent decryption of existing Session rows written before v2.
 *
 * Key rotation:
 * Set ENCRYPTION_SECRET_PREVIOUS (and optionally ENCRYPTION_SALT_PREVIOUS if
 * the salt also changed) while rotating ENCRYPTION_SECRET. encrypt() always
 * writes v2 under the current key; decrypt() falls back to the previous key.
 */

import crypto from 'node:crypto';

// Algorithm configuration
const ALGORITHM = 'aes-256-gcm';
const TAG_LENGTH = 16; // 128 bits
const KEY_LENGTH = 32; // 256 bits

// v2 (HKDF-SHA256 + standard 96-bit GCM IV)
const V2_PREFIX = 'v2:';
const V2_SALT_LENGTH = 16; // 128 bits
const V2_IV_LENGTH = 12; // 96 bits (NIST SP 800-38D recommended for GCM)
const V2_HKDF_INFO = Buffer.from('rewardspro-token-encryption-v2', 'utf8');

// v1 (legacy PBKDF2-per-ciphertext format, kept for decrypt compatibility)
const V1_IV_LENGTH = 16; // 128 bits
const V1_SALT_LENGTH = 64; // 512 bits
const V1_ITERATIONS = 100000;

// Master key cache: PBKDF2 at 100k iterations is deliberately slow, so each
// (secret, salt) master key is derived once per process instead of per call.
const MAX_MASTER_KEY_CACHE = 8;
const masterKeyCache = new Map<string, Buffer>();

function deriveMasterKey(secret: string, saltHex: string): Buffer {
  const cacheKey = `${secret}\0${saltHex}`;
  const cached = masterKeyCache.get(cacheKey);
  if (cached) return cached;
  if (masterKeyCache.size >= MAX_MASTER_KEY_CACHE) masterKeyCache.clear();
  const key = crypto.pbkdf2Sync(secret, Buffer.from(saltHex, 'hex'), V1_ITERATIONS, KEY_LENGTH, 'sha256');
  masterKeyCache.set(cacheKey, key);
  return key;
}

/**
 * Derive the current master key from ENCRYPTION_SECRET and ENCRYPTION_SALT.
 *
 * SECURITY: ENCRYPTION_SECRET is a dedicated key. There is deliberately no
 * fallback to SHOPIFY_API_SECRET, so rotating the Shopify client secret can
 * never make stored tokens unreadable, and a missing key fails closed.
 */
function getEncryptionKey(): Buffer {
  const secret = process.env.ENCRYPTION_SECRET;

  if (!secret) {
    throw new Error(
      'ENCRYPTION_SECRET environment variable is required. ' +
      'Generate with: openssl rand -hex 32'
    );
  }

  // SECURITY: Require explicit salt configuration - no hardcoded fallback
  const saltHex = process.env.ENCRYPTION_SALT;
  if (!saltHex) {
    throw new Error(
      'ENCRYPTION_SALT environment variable is required. ' +
      'Generate with: openssl rand -hex 32'
    );
  }

  return deriveMasterKey(secret, saltHex);
}

/**
 * Optional previous master key for zero-downtime secret rotation.
 * Uses ENCRYPTION_SALT_PREVIOUS when set, otherwise the current ENCRYPTION_SALT.
 */
function getPreviousEncryptionKey(): Buffer | null {
  const previousSecret = process.env.ENCRYPTION_SECRET_PREVIOUS;
  if (!previousSecret) return null;
  const previousSaltHex = process.env.ENCRYPTION_SALT_PREVIOUS || process.env.ENCRYPTION_SALT;
  if (!previousSaltHex) return null;
  return deriveMasterKey(previousSecret, previousSaltHex);
}

/**
 * Throw a clear error unless ENCRYPTION_SECRET and ENCRYPTION_SALT are set.
 * Call at startup from anything that must not run without encryption.
 */
export function assertEncryptionConfigured(): void {
  getEncryptionKey();
}

/**
 * Encrypt sensitive data using the v2 envelope (HKDF-SHA256 + 12-byte GCM IV).
 *
 * @param text - The plain text to encrypt
 * @returns Encrypted data formatted as "v2:" + base64(salt | iv | authTag | ciphertext)
 */
export function encrypt(text: string): string {
  try {
    const salt = crypto.randomBytes(V2_SALT_LENGTH);
    const iv = crypto.randomBytes(V2_IV_LENGTH);
    const key = Buffer.from(crypto.hkdfSync('sha256', getEncryptionKey(), salt, V2_HKDF_INFO, KEY_LENGTH));

    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    const encrypted = Buffer.concat([
      cipher.update(text, 'utf8'),
      cipher.final()
    ]);
    const authTag = cipher.getAuthTag();

    const combined = Buffer.concat([salt, iv, authTag, encrypted]);
    return `${V2_PREFIX}${combined.toString('base64')}`;
  } catch (error) {
    console.error('[Encryption] Error encrypting data:', error);
    throw new Error('Failed to encrypt data');
  }
}

function decryptWithMasterKey(encryptedData: string, masterKey: Buffer): string {
  if (encryptedData.startsWith(V2_PREFIX)) {
    const combined = Buffer.from(encryptedData.slice(V2_PREFIX.length), 'base64');
    if (combined.length < V2_SALT_LENGTH + V2_IV_LENGTH + TAG_LENGTH) {
      throw new Error('Encrypted v2 payload is too short');
    }
    const salt = combined.subarray(0, V2_SALT_LENGTH);
    const iv = combined.subarray(V2_SALT_LENGTH, V2_SALT_LENGTH + V2_IV_LENGTH);
    const authTag = combined.subarray(V2_SALT_LENGTH + V2_IV_LENGTH, V2_SALT_LENGTH + V2_IV_LENGTH + TAG_LENGTH);
    const encrypted = combined.subarray(V2_SALT_LENGTH + V2_IV_LENGTH + TAG_LENGTH);

    const key = Buffer.from(crypto.hkdfSync('sha256', masterKey, salt, V2_HKDF_INFO, KEY_LENGTH));
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
  }

  // Legacy v1 format: base64(salt[64] | iv[16] | authTag[16] | ciphertext)
  const combined = Buffer.from(encryptedData, 'base64');
  if (combined.length < V1_SALT_LENGTH + V1_IV_LENGTH + TAG_LENGTH) {
    throw new Error('Encrypted v1 payload is too short');
  }
  const salt = combined.subarray(0, V1_SALT_LENGTH);
  const iv = combined.subarray(V1_SALT_LENGTH, V1_SALT_LENGTH + V1_IV_LENGTH);
  const authTag = combined.subarray(V1_SALT_LENGTH + V1_IV_LENGTH, V1_SALT_LENGTH + V1_IV_LENGTH + TAG_LENGTH);
  const encrypted = combined.subarray(V1_SALT_LENGTH + V1_IV_LENGTH + TAG_LENGTH);

  const key = crypto.pbkdf2Sync(masterKey, salt, V1_ITERATIONS, KEY_LENGTH, 'sha256');
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
}

/**
 * Decrypt sensitive data (supports both v2 HKDF and legacy v1 PBKDF2 formats,
 * with fallback to ENCRYPTION_SECRET_PREVIOUS during key rotation).
 *
 * @param encryptedData - The encrypted payload string
 * @returns Decrypted plain text
 */
export function decrypt(encryptedData: string): string {
  try {
    const currentKey = getEncryptionKey();
    try {
      return decryptWithMasterKey(encryptedData, currentKey);
    } catch (primaryError) {
      const previousKey = getPreviousEncryptionKey();
      if (!previousKey) throw primaryError;
      return decryptWithMasterKey(encryptedData, previousKey);
    }
  } catch (error) {
    console.error('[Encryption] Error decrypting data:', error);
    throw new Error('Failed to decrypt data');
  }
}

/**
 * Returns true when a valid ciphertext was written in the legacy v1 format
 * or under ENCRYPTION_SECRET_PREVIOUS, so callers can re-encrypt on write.
 */
export function needsReencryption(encryptedData: string): boolean {
  if (!encryptedData.startsWith(V2_PREFIX)) return true;
  try {
    decryptWithMasterKey(encryptedData, getEncryptionKey());
    return false;
  } catch {
    const previousKey = getPreviousEncryptionKey();
    if (!previousKey) return false;
    try {
      decryptWithMasterKey(encryptedData, previousKey);
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Hash a value using SHA-256
 * Useful for creating deterministic identifiers
 *
 * @param value - The value to hash
 * @returns SHA-256 hash as hex string
 */
export function hash(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

/**
 * Compare two strings in constant time without leaking length or throwing
 * on differing UTF-8 byte lengths.
 *
 * @param a - First value
 * @param b - Second value
 * @returns True if values are equal
 */
export function constantTimeCompare(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

/**
 * Generate a cryptographically secure random token
 * 
 * @param length - Length of the token in bytes (default 32)
 * @returns Random token as hex string
 */
export function generateSecureToken(length: number = 32): string {
  return crypto.randomBytes(length).toString('hex');
}

/**
 * Validate that encryption is properly configured
 * Call this during app initialization
 */
export function validateEncryptionConfig(): boolean {
  try {
    const testData = 'test-encryption-validation';
    const encrypted = encrypt(testData);
    const decrypted = decrypt(encrypted);
    
    if (decrypted !== testData) {
      throw new Error('Encryption validation failed: decrypted data does not match original');
    }
    
    console.log('[Encryption] Configuration validated successfully');
    return true;
  } catch (error) {
    console.error('[Encryption] Configuration validation failed:', error);
    return false;
  }
}