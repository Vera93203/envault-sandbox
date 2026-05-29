import { ConfigManager } from '../lib/config';
import { VaultEngine } from '../lib/vault';
import { Logger, cliColors } from '../utils/logger';
import { ValidationError, EnvaultError } from '../utils/errors';

export interface AddOptions {
  profile?: string;
  silent?: boolean;
}

/**
 * Executes the 'envault add KEY=value' command
 */
export async function addCommand(keyValueArg: string, options: AddOptions = {}): Promise<void> {
  if (!keyValueArg || !keyValueArg.includes('=')) {
    throw new ValidationError(
      "Invalid format. Key-value argument must be in the format 'KEY=value' (e.g. 'DB_PORT=5432')."
    );
  }

  const index = keyValueArg.indexOf('=');
  const rawKey = keyValueArg.slice(0, index).trim();
  const rawValue = keyValueArg.slice(index + 1).trim();

  if (!rawKey) {
    throw new ValidationError("Secret key name cannot be empty.");
  }

  const cwd = process.cwd();
  const config = ConfigManager.readConfig(cwd);
  const targetProfile = options.profile || config.activeProfile;

  if (!options.silent) {
    Logger.info(`Adding/updating secret to profile: ${cliColors.bold}${targetProfile}${cliColors.reset}`);
  }

  try {
    const masterKey = ConfigManager.getMasterKey(cwd);
    const existingRawVault = ConfigManager.readVault(targetProfile, cwd);
    
    let secrets: Record<string, string> = {};
    
    if (existingRawVault && existingRawVault.trim()) {
      secrets = VaultEngine.decryptPayload(existingRawVault, masterKey);
    }

    // Set or overwrite key
    secrets[rawKey] = rawValue;

    // Encrypt and save back
    const encryptedPayload = VaultEngine.encryptPayload(secrets, masterKey);
    ConfigManager.writeVault(targetProfile, encryptedPayload, cwd);

    if (!options.silent) {
      Logger.success(
        `Successfully vault-encrypted and stored key: ${cliColors.bold}${rawKey}${cliColors.reset} (${targetProfile})`
      );
    }
  } catch (err: any) {
    throw new EnvaultError(`Failed to save secret: ${err.message}`, 'ADD_FAILED');
  }
}
