#!/usr/bin/env node

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * envault: Production-Grade Local Environment Variable & Team Secrets Manager
 */

import { Command } from 'commander';
import { initCommand } from './commands/init';
import { addCommand } from './commands/add';
import { getCommand } from './commands/get';
import { listCommand } from './commands/list';
import { exportCommand } from './commands/export';
import { syncCommand } from './commands/sync';
import { Logger } from './utils/logger';

const program = new Command();

program
  .name('envault')
  .description('🔐 Secure local environment variable manager and symmetric workspace secrets vault')
  .version('1.0.0');

// 1. INIT command
program
  .command('init')
  .description('Initialize secure local encrypted vault for the current workspace')
  .option('-f, --force', 'Force initialization, overwriting any existing configurations', false)
  .action(async (options) => {
    try {
      await initCommand(options);
    } catch (err: any) {
      Logger.error(err.message);
      process.exit(1);
    }
  });

// 2. ADD command
program
  .command('add <keyValue>')
  .description('Encrypt and save a secret key=value pair (e.g. DB_HOST=localhost)')
  .option('-p, --profile <profile>', 'Override the target vault profile name')
  .option('-s, --silent', 'Silences verbose transaction logs', false)
  .action(async (keyValue, options) => {
    try {
      await addCommand(keyValue, options);
    } catch (err: any) {
      Logger.error(err.message);
      process.exit(1);
    }
  });

// 3. GET command
program
  .command('get <keyName>')
  .description('Retrieve and decrypt a key value from the active profile')
  .option('-p, --profile <profile>', 'Override lookup to a specific profile name')
  .option('-r, --raw', 'Output ONLY the raw value, suitable for terminal script piping', false)
  .action(async (keyName, options) => {
    try {
      await getCommand(keyName, options);
    } catch (err: any) {
      Logger.error(err.message);
      process.exit(1);
    }
  });

// 4. LIST command
program
  .command('list')
  .description('Display list of secret keys in the profile (masked by default)')
  .option('-p, --profile <profile>', 'Filter lookup to a specific profile name')
  .option('-r, --reveal', 'Discloses raw unmasked secret values', false)
  .action(async (options) => {
    try {
      await listCommand(options);
    } catch (err: any) {
      Logger.error(err.message);
      process.exit(1);
    }
  });

// 5. EXPORT command
program
  .command('export')
  .description('Decrypt vault and write results into a standard .env dotenv workspace file')
  .option('-p, --profile <profile>', 'Override lookups to a specific profile')
  .option('-o, --output <filename>', 'Specify target output file path (defaults to .env)', '.env')
  .action(async (options) => {
    try {
      await exportCommand(options);
    } catch (err: any) {
      Logger.error(err.message);
      process.exit(1);
    }
  });

// 6. SYNC command
program
  .command('sync')
  .description('Synchronize team secrets profiles securely from coordinate backend')
  .option('-p, --profile <profile>', 'Specify target vault profile')
  .option('--push', 'Push local encrypted envelope state to remote API coordinates')
  .option('--pull', 'Pull remote encrypted envelope state from API coordinates')
  .option('--server <url>', 'Override synchronization server endpoint URL')
  .action(async (options) => {
    try {
      await syncCommand(options);
    } catch (err: any) {
      Logger.error(err.message);
      process.exit(1);
    }
  });

// Parse commands
program.parse(process.argv);

// Fallback to custom help if arguments are empty
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
