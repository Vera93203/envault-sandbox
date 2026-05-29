import { ConfigManager } from '../lib/config';
import { VaultEngine } from '../lib/vault';
import { Logger, cliColors } from '../utils/logger';
import { ValidationError, EnvaultError } from '../utils/errors';

export interface GetOptions {
  profile?: string;
  raw?: boolean;
}

/**
 * Executes the 'envault get KEY' command
 */
export async function getCommand(keyName: string, options: GetOptions = {}): Promise<string | undefined> {
  if (!keyName) {
    throw new ValidationError('A key name must be provided (e.g. envault get API_TOKEN).');
  }

  const cwd = process.cwd();
  const config = ConfigManager.readConfig(cwd);
  const targetProfile = options.profile || config.activeProfile;

  try {
    const masterKey = ConfigManager.getMasterKey(cwd);
    const existingRawVault = ConfigManager.readVault(targetProfile, cwd);

    if (!existingRawVault || !existingRawVault.trim()) {
      if (options.raw) {
        return undefined;
      }
      Logger.warn(`The vault for profile '${targetProfile}' is currently empty.`);
      return undefined;
    }

    const secrets = VaultEngine.decryptPayload(existingRawVault, masterKey);
    const value = secrets[keyName];

    if (value === undefined) {
      if (options.raw) {
        return undefined;
      }
      Logger.error(`Key '${keyName}' was not found in profile '${targetProfile}'.`);
      return undefined;
    }

    if (options.raw) {
      console.log(value);
    } else {
      Logger.success(`Decrypted secret: ${cliColors.bold}${keyName}${cliColors.reset}`);
      console.log(`${cliColors.cyan}${value}${cliColors.reset}`);
    }

    return value;
  } catch (err: any) {
    throw new EnvaultError(`Failed to fetch secret: ${err.message}`, 'GET_FAILED');
  }
}
