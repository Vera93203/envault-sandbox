import { ConfigManager } from '../lib/config';
import { VaultEngine } from '../lib/vault';
import { Logger, cliColors } from '../utils/logger';
import { EnvaultError } from '../utils/errors';

export interface ListOptions {
  profile?: string;
  reveal?: boolean;
}

/**
 * Executes the 'envault list' command
 */
export async function listCommand(options: ListOptions = {}): Promise<void> {
  const cwd = process.cwd();
  const config = ConfigManager.readConfig(cwd);
  const targetProfile = options.profile || config.activeProfile;

  Logger.header(`VAULT SECRETS LIST: ${targetProfile.toUpperCase()}`);

  try {
    const masterKey = ConfigManager.getMasterKey(cwd);
    const existingRawVault = ConfigManager.readVault(targetProfile, cwd);

    if (!existingRawVault || !existingRawVault.trim()) {
      Logger.warn(`The vault for profile '${targetProfile}' is currently empty.`);
      Logger.info(`Add secrets with: ${cliColors.bold}envault add KEY=value${cliColors.reset}`);
      return;
    }

    const secrets = VaultEngine.decryptPayload(existingRawVault, masterKey);
    const keys = Object.keys(secrets);

    if (keys.length === 0) {
      Logger.warn(`The vault for profile '${targetProfile}' contains zero key-value pairs.`);
      return;
    }

    // Determine padding
    const maxKeyLength = Math.max(...keys.map(k => k.length), 10);
    
    console.log(`${cliColors.magenta}${cliColors.bold}${'KEY'.padEnd(maxKeyLength)}   ${'VALUE'}${cliColors.reset}`);
    console.log(`${cliColors.dim}${'─'.repeat(maxKeyLength + 25)}${cliColors.reset}`);

    for (const key of keys) {
      const val = secrets[key];
      const printedVal = options.reveal ? val : '•'.repeat(8) + ` (${val.length} chars)`;
      console.log(`${cliColors.green}${key.padEnd(maxKeyLength)}${cliColors.reset} : ${cliColors.cyan}${printedVal}${cliColors.reset}`);
    }

    console.log(`${cliColors.dim}${'─'.repeat(maxKeyLength + 25)}${cliColors.reset}`);
    Logger.info(`Total secrets in '${targetProfile}': ${cliColors.bold}${keys.length}${cliColors.reset}`);
    
    if (!options.reveal) {
      Logger.info(`Values are currently masked. Re-run with ${cliColors.bold}--reveal${cliColors.reset} or ${cliColors.bold}-r${cliColors.reset} to show plaintext.`);
    }

  } catch (err: any) {
    throw new EnvaultError(`Failed to list secrets: ${err.message}`, 'LIST_FAILED');
  }
}
