import { Injectable, Logger } from '@nestjs/common';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

@Injectable()
export class CryptoService {
  private readonly logger = new Logger(CryptoService.name);
  private readonly algorithm = 'aes-256-gcm';
  private readonly key: Buffer | null;

  constructor() {
    const hex = process.env.ENCRYPTION_KEY;
    if (!hex || hex.length !== 64 || hex === '0'.repeat(64)) {
      this.logger.warn(
        'ENCRYPTION_KEY not set or is default -- stored tokens will NOT be encrypted. Set a 32-byte hex key for production.',
      );
      this.key = null;
    } else {
      this.key = Buffer.from(hex, 'hex');
    }
  }

  encrypt(plaintext: string): string {
    if (!this.key) return plaintext;

    const iv = randomBytes(12);
    const cipher = createCipheriv(this.algorithm, this.key, iv);

    let encrypted = cipher.update(plaintext, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const tag = cipher.getAuthTag().toString('hex');

    return `enc:${iv.toString('hex')}:${tag}:${encrypted}`;
  }

  decrypt(ciphertext: string): string {
    if (!ciphertext.startsWith('enc:')) return ciphertext;
    if (!this.key) {
      this.logger.warn('Cannot decrypt: ENCRYPTION_KEY not configured');
      return ciphertext;
    }

    const parts = ciphertext.split(':');
    if (parts.length !== 4) return ciphertext;

    const iv = Buffer.from(parts[1], 'hex');
    const tag = Buffer.from(parts[2], 'hex');
    const encrypted = parts[3];

    const decipher = createDecipheriv(this.algorithm, this.key, iv);
    decipher.setAuthTag(tag);

    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }
}
