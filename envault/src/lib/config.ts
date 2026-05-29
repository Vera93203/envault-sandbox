import * as fs from 'fs';
import * as path from 'path';

export interface ProjectConfig {
  activeProfile: string;
  profiles: {
    [profileName: string]: string; // Maps profiles to their encrypted vault file path (e.g. dev -> .envault/dev.vault)
  };
}

export class ConfigManager {
  public static readonly CONFIG_DIR = '.envault';
  public static readonly CONFIG_FILE = path.join(this.CONFIG_DIR, 'config.json');
  public static readonly KEY_FILE = '.envault.key';

  /**
   * Checks if envault has been initialized in the current directory
   */
  public static isInitialized(cwd: string = process.cwd()): boolean {
    return fs.existsSync(path.join(cwd, this.CONFIG_FILE));
  }

  /**
   * Initializes config directories and active profile records
   */
  public static initProject(cwd: string = process.cwd()): { config: ProjectConfig; masterKey: string } {
    const configDir = path.join(cwd, this.CONFIG_DIR);
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }

    const initialConfig: ProjectConfig = {
      activeProfile: 'dev',
      profiles: {
        dev: path.join(this.CONFIG_DIR, 'dev.vault'),
        staging: path.join(this.CONFIG_DIR, 'staging.vault'),
        prod: path.join(this.CONFIG_DIR, 'prod.vault'),
      },
    };

    // Write config.json
    fs.writeFileSync(
      path.join(cwd, this.CONFIG_FILE),
      JSON.stringify(initialConfig, null, 2),
      'utf8'
    );

    // Generate Master Key
    const masterKey = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, ''); // 64 char high entropy hex-like key
    
    // Write local .envault.key (to be gitignored)
    fs.writeFileSync(path.join(cwd, this.KEY_FILE), masterKey, 'utf8');

    // Update .gitignore to avoid committing the key
    this.updateGitignore(cwd);

    // Create empty vaults for profiles
    for (const [profile, relativePath] of Object.entries(initialConfig.profiles)) {
      const vaultPath = path.join(cwd, relativePath);
      if (!fs.existsSync(vaultPath)) {
        fs.writeFileSync(vaultPath, '', 'utf8'); // empty for now
      }
    }

    return { config: initialConfig, masterKey };
  }

  /**
   * Reads current project configuration
   */
  public static readConfig(cwd: string = process.cwd()): ProjectConfig {
    const configPath = path.join(cwd, this.CONFIG_FILE);
    if (!fs.existsSync(configPath)) {
      throw new Error("Envault is not initialized in this workspace. Run 'envault init' first.");
    }
    const content = fs.readFileSync(configPath, 'utf8');
    return JSON.parse(content) as ProjectConfig;
  }

  /**
   * Writes back updated project configuration
   */
  public static writeConfig(config: ProjectConfig, cwd: string = process.cwd()): void {
    const configPath = path.join(cwd, this.CONFIG_FILE);
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
  }

  /**
   * Obtains the master key for vault cryptographic actions.
   * Looks up priority: ENVAULT_MASTER_KEY env var, then local file `.envault.key`.
   */
  public static getMasterKey(cwd: string = process.cwd()): string {
    // 1. Env variable validation
    if (process.env.ENVAULT_MASTER_KEY) {
      return process.env.ENVAULT_MASTER_KEY;
    }

    // 2. Local file validation
    const keyPath = path.join(cwd, this.KEY_FILE);
    if (fs.existsSync(keyPath)) {
      return fs.readFileSync(keyPath, 'utf8').trim();
    }

    throw new Error(
      "Master key not found! Set ENVAULT_MASTER_KEY environment variable or verify that '.envault.key' exists in your workspace."
    );
  }

  /**
   * Safe check/creation of Gitignore entries
   */
  public static updateGitignore(cwd: string = process.cwd()): void {
    const gitignorePath = path.join(cwd, '.gitignore');
    const ignoreLines = [this.KEY_FILE, '.env', '.env.local'];
    
    let content = '';
    if (fs.existsSync(gitignorePath)) {
      content = fs.readFileSync(gitignorePath, 'utf8');
    }

    const lines = content.split('\n').map(l => l.trim());
    let updated = false;

    for (const item of ignoreLines) {
      if (!lines.includes(item)) {
        content += content.endsWith('\n') || content === '' ? `${item}\n` : `\n${item}\n`;
        updated = true;
      }
    }

    if (updated || !fs.existsSync(gitignorePath)) {
      fs.writeFileSync(gitignorePath, content, 'utf8');
    }
  }

  /**
   * Writes the encrypted vault content for a profile
   */
  public static writeVault(profile: string, encryptedContent: string, cwd: string = process.cwd()): void {
    const config = this.readConfig(cwd);
    const relativePath = config.profiles[profile];
    if (!relativePath) {
      throw new Error(`Profile '${profile}' is not registered in envault configuration.`);
    }
    const fullPath = path.join(cwd, relativePath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, encryptedContent, 'utf8');
  }

  /**
   * Reads encrypted vault content for a profile
   */
  public static readVault(profile: string, cwd: string = process.cwd()): string {
    const config = this.readConfig(cwd);
    const relativePath = config.profiles[profile];
    if (!relativePath) {
      throw new Error(`Profile '${profile}' is not registered in envault configuration.`);
    }
    const fullPath = path.join(cwd, relativePath);
    if (!fs.existsSync(fullPath)) {
      return '';
    }
    return fs.readFileSync(fullPath, 'utf8');
  }
}
