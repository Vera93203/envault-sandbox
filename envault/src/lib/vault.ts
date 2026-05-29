import * as crypto from 'crypto';

export interface EncryptedContainer {
  iv: string;      // Initialization Vector (hex)
  salt: string;    // Salt used for key derivation (hex)
  tag: string;     // Auth tag for sub-block authentication in GCM (hex)
  ciphertext: string; // The encrypted data (hex)
}

/**
 * Vault Encryption Engine
 * Uses authenticated symmetric AES-256-GCM encryption for full data confidentiality and integrity.
 */
export class VaultEngine {
  private static readonly ALGORITHM = 'aes-256-gcm';
  private static readonly IV_LENGTH = 12; // 12 bytes recommended for GCM
  private static readonly KEY_LENGTH = 32; // 256-bit key
  private static readonly SALT_LENGTH = 16;
  private static readonly ITERATIONS = 100000;

  /**
   * Generates a new secure random master key (32 bytes / 256 bits)
   */
  public static generateMasterKey(): string {
    return crypto.randomBytes(this.KEY_LENGTH).toString('hex');
  }

  /**
   * Derives a key from a raw master key or user passphrase using PBKDF2 (Scrypt-equivalent security)
   */
  private static deriveKey(passphrase: string, salt: Buffer): Buffer {
    return crypto.pbkdf2Sync(
      passphrase,
      salt,
      this.ITERATIONS,
      this.KEY_LENGTH,
      'sha256'
    );
  }

  /**
   * Encrypt arbitrary string content with a key/passphrase
   */
  public static encrypt(plainText: string, masterKey: string): EncryptedContainer {
    const salt = crypto.randomBytes(this.SALT_LENGTH);
    const key = this.deriveKey(masterKey, salt);
    const iv = crypto.randomBytes(this.IV_LENGTH);

    const cipher = crypto.createCipheriv(this.ALGORITHM, key, iv);
    
    let ciphertext = cipher.update(plainText, 'utf8', 'hex');
    ciphertext += cipher.final('hex');

    const tag = cipher.getAuthTag().toString('hex');

    return {
      iv: iv.toString('hex'),
      salt: salt.toString('hex'),
      tag: tag,
      ciphertext: ciphertext,
    };
  }

  /**
   * Decrypt an encrypted container with a key/passphrase
   */
  public static decrypt(container: EncryptedContainer, masterKey: string): string {
    try {
      const salt = Buffer.from(container.salt, 'hex');
      const iv = Buffer.from(container.iv, 'hex');
      const tag = Buffer.from(container.tag, 'hex');
      const key = this.deriveKey(masterKey, salt);

      const decipher = crypto.createDecipheriv(this.ALGORITHM, key, iv);
      decipher.setAuthTag(tag);

      let plainText = decipher.update(container.ciphertext, 'hex', 'utf8');
      plainText += decipher.final('utf8');

      return plainText;
    } catch (err: any) {
      throw new Error(`Decryption failed: Integrity check or master key invalid. Details: ${err.message}`);
    }
  }

  /**
   * Helper to parse and decrypt a serialized vault payload
   */
  public static decryptPayload(serialized: string, masterKey: string): Record<string, string> {
    if (!serialized.trim()) return {};
    const container = JSON.parse(serialized) as EncryptedContainer;
    const decryptedJson = this.decrypt(container, masterKey);
    return JSON.parse(decryptedJson) as Record<string, string>;
  }

  /**
   * Helper to encrypt and serialize a secret dictionary
   */
  public static encryptPayload(secrets: Record<string, string>, masterKey: string): string {
    const jsonStr = JSON.stringify(secrets);
    const container = this.encrypt(jsonStr, masterKey);
    return JSON.stringify(container, null, 2);
  }
}
