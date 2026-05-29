import { ConfigManager } from '../lib/config';
import { Logger, cliColors } from '../utils/logger';
import { EnvaultError } from '../utils/errors';

export interface InitOptions {
  force?: boolean;
}

/**
 * Executes the 'envault init' command
 */
export async function initCommand(options: InitOptions = {}): Promise<void> {
  const cwd = process.cwd();

  Logger.header('ENVAULT WORKSPACE INITIALIZATION');

  if (ConfigManager.isInitialized(cwd) && !options.force) {
    throw new EnvaultError(
      "Envault is already initialized in this folder. Use 'envault init --force' or delete the '.envault/' directory if you explicitly wish to start over.",
      'ALREADY_INITIALIZED'
    );
  }

  Logger.info('Initializing secure local environment vault structure...');

  try {
    const { config, masterKey } = ConfigManager.initProject(cwd);

    Logger.success('Created secure configuration folder: ' + cliColors.bold + '.envault/' + cliColors.reset);
    Logger.success('Initialized blank vault profiles: ' + cliColors.bold + Object.keys(config.profiles).join(', ') + cliColors.reset);
    Logger.success('Added essential secrets and credentials to ' + cliColors.bold + '.gitignore' + cliColors.reset);
    
    console.log('\n' + '━'.repeat(50));
    console.log(`${cliColors.green}${cliColors.bold}🗝️  YOUR GENERATED MASTER KEY:${cliColors.reset}`);
    console.log(`${cliColors.cyan}${cliColors.bold}${masterKey}${cliColors.reset}`);
    console.log('━'.repeat(50));
    
    Logger.warn('Keep this Master Key extremely safe! It has been written to ' + cliColors.bold + '.envault.key' + cliColors.reset);
    Logger.warn('Never commit your Master Key to Git! It is excluded by default but double-check your commits.');
    Logger.info("To add a new secret, write: " + cliColors.bold + "envault add DB_PASSWORD=my_cool_pass" + cliColors.reset);
    Logger.info("To choose or change profiles, run: " + cliColors.bold + "envault profile staging" + cliColors.reset);
    Logger.info("To learn more, run: " + cliColors.bold + "envault --help" + cliColors.reset);

  } catch (err: any) {
    throw new EnvaultError(`Initialization failed: ${err.message}`, 'INIT_FAILED');
  }
}
