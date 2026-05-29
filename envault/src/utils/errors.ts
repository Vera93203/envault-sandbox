export class EnvaultError extends Error {
  constructor(message: string, public readonly code: string = 'GENERIC_ERROR') {
    super(message);
    this.name = 'EnvaultError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class VaultNotFoundError extends EnvaultError {
  constructor() {
    super("Envault is not initialized in this workspace. Try running 'envault init'.", 'VAULT_NOT_FOUND');
  }
}

export class DecryptionError extends EnvaultError {
  constructor() {
    super('Master key is incorrect or vault payload has been corrupted/tampered.', 'DECRYPTION_FAILED');
  }
}

export class ValidationError extends EnvaultError {
  constructor(message: string) {
    super(message, 'VALIDATION_FAILED');
  }
}
