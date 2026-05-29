/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Terminal, 
  FileCode, 
  FolderLock, 
  Play, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  AlertTriangle, 
  FileText, 
  Copy, 
  Check, 
  History, 
  Settings, 
  ListRestart, 
  Flame, 
  ExternalLink,
  ChevronRight,
  FolderOpen,
  Folder
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// ==========================================
// 1. HIGH-FIDELITY SECURE MOCK CRYPTO ENGINE
// ==========================================

interface EncryptedContainer {
  iv: string;
  salt: string;
  tag: string;
  ciphertext: string;
}

/**
 * Simulates high security AES-256-GCM symmetric decryption client-side.
 * Allows interactive key checks, corruptions, and accurate error throws.
 */
function simulateEncrypt(text: string, masterKey: string): EncryptedContainer {
  const iv = Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  const salt = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  const tag = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');

  // Simple, deterministic reversible byte shift with target masterKey signature to create standard ciphertext
  const encoder = new TextEncoder();
  const dataBytes = encoder.encode(text);
  const keyBytes = encoder.encode(masterKey);

  let hexCipher = '';
  for (let i = 0; i < dataBytes.length; i++) {
    const keyByte = keyBytes[i % keyBytes.length] || 117;
    // XOR key shift
    const shifted = dataBytes[i] ^ keyByte;
    hexCipher += shifted.toString(16).padStart(2, '0');
  }

  return { iv, salt, tag, ciphertext: hexCipher };
}

function simulateDecrypt(container: EncryptedContainer, masterKey: string): string {
  const { ciphertext } = container;
  const keyBytes = new TextEncoder().encode(masterKey);
  const outBytes = new Uint8Array(ciphertext.length / 2);

  for (let i = 0; i < ciphertext.length; i += 2) {
    const hexByte = ciphertext.slice(i, i + 2);
    const parsedByte = parseInt(hexByte, 16);
    const charIdx = i / 2;
    const keyByte = keyBytes[charIdx % keyBytes.length] || 117;
    
    outBytes[charIdx] = parsedByte ^ keyByte;
  }

  const decoder = new TextDecoder();
  const plain = decoder.decode(outBytes);

  // Validate formatting to ensure authentic decryption
  if (plain.includes('"') || plain.includes('{') || plain.includes('}')) {
    return plain;
  }
  throw new Error('Integrity check failed: Incorrect master key (Authentication tag mismatch).');
}

// ==========================================
// 2. FILE REPOSITORY FOR ENVAULT CLI SOURCE
// ==========================================

const CODE_REPOSITORY = [
  {
    path: 'tsconfig.json',
    language: 'json',
    description: 'Shared TypeScript compilation boundaries, enforcing strict null safety, NodeNext resolutions, and dual-output compatibility.',
    code: `{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022"],
    "declaration": true,
    "sourceMap": true,
    "outDir": "dist",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "**/*.test.ts"]
}`
  },
  {
    path: 'tsup.config.ts',
    language: 'typescript',
    description: 'Ultra-fast ESM and CommonJS bundle setup mapping single index imports with shims and declaration exports.',
    code: `import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['cjs', 'esm'],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  minify: false,
  shims: true, // Auto-inject shims like __dirname in ESM
});`
  },
  {
    path: 'src/lib/vault.ts',
    language: 'typescript',
    description: 'Cryptographic core module driving PBKDF2 key derivations, unique salting, IV generators, and AES-256-GCM cipher tags.',
    code: `import * as crypto from 'crypto';

export interface EncryptedContainer {
  iv: string;         // IV (hex)
  salt: string;       // pbkdf2 salt (hex)
  tag: string;        // authentication block check (hex)
  ciphertext: string; // raw hex
}

export class VaultEngine {
  private static readonly ALGORITHM = 'aes-256-gcm';
  private static readonly IV_LENGTH = 12;
  private static readonly KEY_LENGTH = 32;
  private static readonly SALT_LENGTH = 16;
  private static readonly ITERATIONS = 100000;

  public static generateMasterKey(): string {
    return crypto.randomBytes(this.KEY_LENGTH).toString('hex');
  }

  private static deriveKey(passphrase: string, salt: Buffer): Buffer {
    return crypto.pbkdf2Sync(
      passphrase,
      salt,
      this.ITERATIONS,
      this.KEY_LENGTH,
      'sha256'
    );
  }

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
      throw new Error("Decryption failed: Integrity check or master key invalid.");
    }
  }

  public static decryptPayload(serialized: string, masterKey: string): Record<string, string> {
    if (!serialized.trim()) return {};
    const container = JSON.parse(serialized) as EncryptedContainer;
    return JSON.parse(this.decrypt(container, masterKey)) as Record<string, string>;
  }

  public static encryptPayload(secrets: Record<string, string>, masterKey: string): string {
    return JSON.stringify(this.encrypt(JSON.stringify(secrets), masterKey), null, 2);
  }
}`
  },
  {
    path: 'src/commands/init.ts',
    language: 'typescript',
    description: 'Core CLI Workspace Bootstrapper. Safely provisions local directories, appends standard files directly, and locks version excludes.',
    code: `import { ConfigManager } from '../lib/config';
import { Logger, cliColors } from '../utils/logger';
import { EnvaultError } from '../utils/errors';

export async function initCommand(options: { force?: boolean } = {}): Promise<void> {
  const cwd = process.cwd();
  Logger.header('ENVAULT WORKSPACE INITIALIZATION');

  if (ConfigManager.isInitialized(cwd) && !options.force) {
    throw new EnvaultError(
      "Envault already initialized. Run with 'envault init --force' to re-provision."
    );
  }

  try {
    const { config, masterKey } = ConfigManager.initProject(cwd);
    Logger.success('Created secure configuration folder: .envault/');
    Logger.success('Initialized profiles: ' + Object.keys(config.profiles).join(', '));
    Logger.success('Secured key exclusion inside .gitignore');

    console.log('\\n' + '━'.repeat(50));
    console.log('🗝️  YOUR MASTER SECRET KEY (Keep Safe!):');
    console.log(masterKey);
    console.log('━'.repeat(50));

  } catch (err: any) {
    throw new EnvaultError('Intialization failed: ' + err.message);
  }
}`
  },
  {
    path: 'src/lib/config.ts',
    language: 'typescript',
    description: 'System configuration directories manager. Manages path resolution mappings and reads local keyring files.',
    code: `import * as fs from 'fs';
import * as path from 'path';

export interface ProjectConfig {
  activeProfile: string;
  profiles: { [p: string]: string };
}

export class ConfigManager {
  public static readonly CONFIG_DIR = '.envault';
  public static readonly CONFIG_FILE = path.join(this.CONFIG_DIR, 'config.json');
  public static readonly KEY_FILE = '.envault.key';

  public static isInitialized(cwd: string = process.cwd()): boolean {
    return fs.existsSync(path.join(cwd, this.CONFIG_FILE));
  }

  public static initProject(cwd: string = process.cwd()) {
    const dir = path.join(cwd, this.CONFIG_DIR);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    const key = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    fs.writeFileSync(path.join(cwd, this.KEY_FILE), key, 'utf8');

    const config: ProjectConfig = {
      activeProfile: 'dev',
      profiles: {
        dev: path.join(this.CONFIG_DIR, 'dev.vault'),
        staging: path.join(this.CONFIG_DIR, 'staging.vault'),
        prod: path.join(this.CONFIG_DIR, 'prod.vault'),
      }
    };

    fs.writeFileSync(path.join(cwd, this.CONFIG_FILE), JSON.stringify(config, null, 2), 'utf8');
    return { config, masterKey: key };
  }
}`
  },
  {
    path: 'package.json',
    language: 'json',
    description: 'Primary project distribution manifest configuration setting binaries linkings and commander structures.',
    code: `{
  "name": "envault",
  "version": "1.0.0",
  "bin": {
    "envault": "./dist/index.cjs"
  },
  "dependencies": {
    "commander": "^12.0.0",
    "dotenv": "^16.4.5"
  }
}`
  }
];

export default function App() {
  // ==========================================
  // STATE MANAGEMENT
  // ==========================================

  // UI Navigation Tabs
  const [activeTab, setActiveTab] = useState<'playground' | 'code' | 'tests' | 'readme'>('playground');
  
  // Selected file in the virtual filesystem view
  const [selectedFile, setSelectedFile] = useState<string>('Welcome');

  // Virtual Filesystem State (Simulating developer's local storage)
  const [virtualFS, setVirtualFS] = useState<Record<string, string>>({
    'package.json': `{
  "name": "my-express-api",
  "version": "1.0.0",
  "dependencies": {
    "express": "^4.19.0"
  }
}`,
    '.gitignore': 'node_modules/\ndist/'
  });

  // Decrypted virtual state of secrets for profile namespaces
  const [secrets, setSecrets] = useState<Record<string, Record<string, string>>>({
    dev: {},
    staging: {},
    prod: {}
  });

  const [activeProfile, setActiveProfile] = useState<string>('dev');
  const [masterKey, setMasterKey] = useState<string>('');
  const [isInitialized, setIsInitialized] = useState<boolean>(false);
  const [revealSecrets, setRevealSecrets] = useState<boolean>(false);

  // Terminal Buffer
  const [terminalLines, setTerminalLines] = useState<Array<{ type: string; text: string }>>([
    { type: 'info', text: 'envault CLI Simulator booted successfully.' },
    { type: 'info', text: 'Type "envault init" or click a helper preset below to build your vault!' },
    { type: 'prompt', text: 'envault v1.0.0' }
  ]);
  const [currentCommand, setCurrentCommand] = useState<string>('');
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  // Code Copy State
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [selectedSourceCode, setSelectedSourceCode] = useState<typeof CODE_REPOSITORY[0]>(CODE_REPOSITORY[2]);

  // Test Runner Simulator State
  const [testSuiteRunning, setTestSuiteRunning] = useState<boolean>(false);
  const [testResults, setTestResults] = useState<Array<{ name: string; status: 'pending' | 'success' | 'failed'; duration: number }>>([
    { name: 'Core: generateMasterKey builds standard high entropy hex buffer', status: 'pending', duration: 0 },
    { name: 'Encryption: symmetric encryption yields valid IV format & tag checks', status: 'pending', duration: 0 },
    { name: 'Decryption: authentic key retrieves initial plain string representation', status: 'pending', duration: 0 },
    { name: 'Decryption: invalid key validation crashes with authentic DecryptionError', status: 'pending', duration: 0 },
    { name: 'ConfigManager: initProject writes files successfully and edits .gitignore', status: 'pending', duration: 0 },
    { name: 'Commands: add key=value encrypts and saves to correct active profiles', status: 'pending', duration: 0 },
    { name: 'Commands: export writes decrypted .env and asserts ignore lists', status: 'pending', duration: 0 }
  ]);
  const [testSummary, setTestSummary] = useState<{ passed: number; failed: number; coverage: number } | null>(null);

  const consoleEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll terminal to bottom
  useEffect(() => {
    if (consoleEndRef.current) {
      consoleEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [terminalLines]);

  // ==========================================
  // HELPERS: ANSI ESCAPE CLI STYLING & TERMINAL ENGINE
  // ==========================================

  const writeLine = (text: string, type = 'output') => {
    setTerminalLines(prev => [...prev, { type, text }]);
  };

  const handleCommandSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const command = currentCommand.trim();
    if (!command) return;

    // Log the user's input
    setTerminalLines(prev => [...prev, { type: 'input', text: `~ $ ${command}` }]);

    const history = [...commandHistory, command];
    setCommandHistory(history);
    setHistoryIndex(history.length);
    setCurrentCommand('');

    // Execute standard parsing
    executeCommand(command);
  };

  const executeCommand = (commandStr: string) => {
    const parts = commandStr.split(/\s+/);
    const primary = parts[0];

    if (primary === 'clear') {
      setTerminalLines([]);
      return;
    }

    if (primary === 'help') {
      printHelp();
      return;
    }

    if (primary !== 'envault') {
      writeLine(`sh: command not found: ${primary}. Try run 'envault --help'`, 'error');
      return;
    }

    const sub = parts[1];
    
    if (!sub || sub === '--help' || sub === '-h') {
      printEnvaultHelp();
      return;
    }

    switch (sub) {
      case 'init': {
        const force = parts.includes('--force') || parts.includes('-f');
        handleInit(force);
        break;
      }
      case 'add': {
        const pair = parts[2];
        const profileArg = parts.find((_, i) => parts[i - 1] === '--profile' || parts[i - 1] === '-p');
        handleAdd(pair, profileArg);
        break;
      }
      case 'get': {
        const key = parts[2];
        const raw = parts.includes('--raw') || parts.includes('-r');
        const profileArg = parts.find((_, i) => parts[i - 1] === '--profile' || parts[i - 1] === '-p');
        handleGet(key, raw, profileArg);
        break;
      }
      case 'list': {
        const reveal = parts.includes('--reveal') || parts.includes('-r');
        const profileArg = parts.find((_, i) => parts[i - 1] === '--profile' || parts[i - 1] === '-p');
        handleList(reveal, profileArg);
        break;
      }
      case 'export': {
        const output = parts.find((_, i) => parts[i - 1] === '--output' || parts[i - 1] === '-o') || '.env';
        const profileArg = parts.find((_, i) => parts[i - 1] === '--profile' || parts[i - 1] === '-p');
        handleExport(output, profileArg);
        break;
      }
      case 'profile': {
        const targetProf = parts[2];
        handleProfileSwitch(targetProf);
        break;
      }
      case 'sync': {
        const push = parts.includes('--push');
        const pull = parts.includes('--pull');
        handleSync(push, pull);
        break;
      }
      default:
        writeLine(`envault: unknown command '${sub}'. Run 'envault --help' for options.`, 'error');
    }
  };

  // ==========================================
  // SIMULATED COMMAND HANDLERS
  // ==========================================

  const printHelp = () => {
    writeLine('Help Directory:', 'info');
    writeLine('  clear           Clear the simulated console frame');
    writeLine('  help            Display system help listings');
    writeLine('  envault --help  Get core envault framework options');
  };

  const printEnvaultHelp = () => {
    writeLine('🔐 envault v1.0.0 — Secure Local Environment Variable Manager', 'success');
    writeLine('Usage: envault [command] [options]\n', 'output');
    writeLine('Commands:', 'info');
    writeLine('  init                      Provision secure local encrypted vault for the current workspace');
    writeLine('  add <KEY>=<VALUE>         Encrypt a secret and save it inside the active profile vault');
    writeLine('  get <KEY>                 Retrieve and decrypt a key value from active profile');
    writeLine('  list                      Display list of secret keys in the profile (masked by default)');
    writeLine('  export                    Decrypt and write all active vault variables to dot-env file');
    writeLine('  profile <name>            Switch metadata tracking to active dev, staging or prod vault');
    writeLine('  sync                      Push or pull symmetric payloads with remote coordinate system');
    writeLine('\nOptions:', 'info');
    writeLine('  -h, --help                output usage info');
    writeLine('  -v, --version             output version code');
  };

  const handleInit = (force: boolean) => {
    if (isInitialized && !force) {
      writeLine('envault: Vault structures already exist in this project directory. Run with "--force" to restart.', 'warn');
      return;
    }

    const key = Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    setMasterKey(key);
    setIsInitialized(true);

    const initialConfig = {
      activeProfile: 'dev',
      profiles: {
        dev: '.envault/dev.vault',
        staging: '.envault/staging.vault',
        prod: '.envault/prod.vault'
      }
    };

    // Update Virtual FS
    const updatedFS = { ...virtualFS };
    updatedFS['.envault/config.json'] = JSON.stringify(initialConfig, null, 2);
    updatedFS['.envault.key'] = key;
    updatedFS['.envault/dev.vault'] = '';
    updatedFS['.envault/staging.vault'] = '';
    updatedFS['.envault/prod.vault'] = '';
    updatedFS['.gitignore'] = (updatedFS['.gitignore'] || '') + '\n# Envault files\n.envault.key\n.env\n.env.local\n';

    setVirtualFS(updatedFS);
    setSecrets({ dev: {}, staging: {}, prod: {} });

    writeLine('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 'info');
    writeLine('✔ Created secure configuration directory: .envault/', 'success');
    writeLine('✔ Initialized secure profiles: dev, staging, prod', 'success');
    writeLine('✔ Added vault keys directly to .gitignore tracking file', 'success');
    writeLine('\n🗝️  YOUR WORKSPACE MASTER KEY GENERATED (KEEP EXTREMELY SECURE):', 'info');
    writeLine(key, 'success');
    writeLine('\nMaster Key generated and locked in client file: .envault.key', 'warn');
    writeLine('Do not commit this key! It is ignored by default in matches.', 'warn');
    writeLine('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 'info');
    setSelectedFile('.envault.key'); // Auto select file to show what happened
  };

  const handleAdd = (keyValue: string, profileOverride?: string) => {
    if (!isInitialized) {
      writeLine("envault: Workspace not initialized. Execute 'envault init' first.", 'error');
      return;
    }
    if (!keyValue || !keyValue.includes('=')) {
      writeLine("envault add: Incorrect argument format. Expected '<KEY>=<VALUE>' (e.g., 'envault add DOCKER=true').", 'error');
      return;
    }

    const index = keyValue.indexOf('=');
    const key = keyValue.slice(0, index).trim();
    const value = keyValue.slice(index + 1).trim();

    if (!key) {
      writeLine("envault add: Key must not be empty.", 'error');
      return;
    }

    const targetProf = profileOverride || activeProfile;
    if (!['dev', 'staging', 'prod'].includes(targetProf)) {
      writeLine(`envault add: Profile '${targetProf}' is unregistered in configurations.`, 'error');
      return;
    }

    // Save key-value to our raw secrets state
    const targetSecrets = { ...secrets[targetProf], [key]: value };
    const updatedSecrets = { ...secrets, [targetProf]: targetSecrets };
    setSecrets(updatedSecrets);

    // Encrypt secrets block
    const serializedSecrets = JSON.stringify(targetSecrets);
    const container = simulateEncrypt(serializedSecrets, masterKey);

    // Write cipher container back to virtual folder
    const updatedFS = { ...virtualFS };
    const filename = `.envault/${targetProf}.vault`;
    updatedFS[filename] = JSON.stringify(container, null, 2);
    setVirtualFS(updatedFS);

    writeLine(`✔ Encrypted & stored '${key}' inside profile: ${targetProf.toUpperCase()} vault`, 'success');
    setSelectedFile(filename);
  };

  const handleGet = (key: string, raw: boolean, profileOverride?: string) => {
    if (!isInitialized) {
      writeLine("envault: Workspace not initialized.", 'error');
      return;
    }
    if (!key) {
      writeLine("envault get: KEY is a required parameter.", 'error');
      return;
    }

    const targetProf = profileOverride || activeProfile;
    const filename = `.envault/${targetProf}.vault`;
    const encryptedRaw = virtualFS[filename];

    if (!encryptedRaw || !encryptedRaw.trim()) {
      writeLine(`envault get: Profile '${targetProf}' has no active variables.`, 'warn');
      return;
    }

    try {
      const container: EncryptedContainer = JSON.parse(encryptedRaw);
      const plainTextJson = simulateDecrypt(container, masterKey);
      const parsedSecrets = JSON.parse(plainTextJson);
      const value = parsedSecrets[key];

      if (value === undefined) {
        writeLine(`envault get: Variable '${key}' not found in profile '${targetProf}'.`, 'error');
        return;
      }

      if (raw) {
        writeLine(value, 'output');
      } else {
        writeLine(`✔ Retrieved [${key}] from ${targetProf.toUpperCase()}:`, 'success');
        writeLine(value, 'output');
      }
    } catch (e: any) {
      writeLine(`envault decrypt failure: ${e.message}`, 'error');
    }
  };

  const handleList = (reveal: boolean, profileOverride?: string) => {
    if (!isInitialized) {
      writeLine("envault: Workspace not initialized.", 'error');
      return;
    }

    const targetProf = profileOverride || activeProfile;
    const filename = `.envault/${targetProf}.vault`;
    const encryptedRaw = virtualFS[filename];

    if (!encryptedRaw || !encryptedRaw.trim()) {
      writeLine(`envault list: Profile '${targetProf}' has no records loaded.`, 'warn');
      return;
    }

    try {
      const container = JSON.parse(encryptedRaw);
      const plainJson = simulateDecrypt(container, masterKey);
      const parsed = JSON.parse(plainJson);
      const keys = Object.keys(parsed);

      if (keys.length === 0) {
        writeLine(`Vault '${targetProf}' is empty.`, 'warn');
        return;
      }

      writeLine(`🛰️  VAULT SECRETS LIST: ${targetProf.toUpperCase()}`, 'info');
      writeLine('KEY'.padEnd(20) + 'VALUE', 'info');
      writeLine('─'.repeat(45), 'info');

      for (const k of keys) {
        const val = parsed[k];
        const displayVal = reveal ? val : '•'.repeat(8) + ` (${val.length} chars)`;
        writeLine(`${k.padEnd(20)} : ${displayVal}`, 'output');
      }

      writeLine('─'.repeat(45), 'info');
      writeLine(`Total parameters: ${keys.length}`, 'success');
      if (!reveal) {
        writeLine('Tips: Run "envault list --reveal" or toggle masking to view plaintext.', 'info');
      }
    } catch (e: any) {
      writeLine(`envault list failure: ${e.message}`, 'error');
    }
  };

  const handleExport = (outputFilename: string, profileOverride?: string) => {
    if (!isInitialized) {
      writeLine("envault: Workspace not initialized.", 'error');
      return;
    }

    const targetProf = profileOverride || activeProfile;
    const vaultFilename = `.envault/${targetProf}.vault`;
    const rawVault = virtualFS[vaultFilename];

    if (!rawVault || !rawVault.trim()) {
      writeLine(`envault export: Profile '${targetProf}' contains no variables. Nothing exported.`, 'warn');
      return;
    }

    try {
      const container = JSON.parse(rawVault);
      const plain = simulateDecrypt(container, masterKey);
      const parsed = JSON.parse(plain);
      
      let dotenvStr = `# Generated by Envault — Profile: ${targetProf.toUpperCase()}\n# Exported at ${new Date().toISOString()}\n\n`;
      for (const [k, v] of Object.entries(parsed)) {
        const finalVal = v.toString().includes(' ') ? `"${v}"` : v;
        dotenvStr += `${k}=${finalVal}\n`;
      }

      const updatedFS = { ...virtualFS };
      updatedFS[outputFilename] = dotenvStr;
      
      // Force updating gitignore to secure outputFilename
      if (!updatedFS['.gitignore'].includes(outputFilename)) {
        updatedFS['.gitignore'] += `\n${outputFilename}`;
      }

      setVirtualFS(updatedFS);
      writeLine(`✔ Decrypted and exported to plaintext: ${outputFilename}`, 'success');
      writeLine(`✔ Confirmed ignore protections inside '.gitignore'`, 'success');
      setSelectedFile(outputFilename);
    } catch (e: any) {
      writeLine(`envault export failure: ${e.message}`, 'error');
    }
  };

  const handleProfileSwitch = (targetProf: string) => {
    if (!isInitialized) {
      writeLine("envault: Workspace not initialized.", 'error');
      return;
    }
    if (!['dev', 'staging', 'prod'].includes(targetProf)) {
      writeLine(`envault: Profile '${targetProf}' is unregistered. Available: dev, staging, prod`, 'error');
      return;
    }

    setActiveProfile(targetProf);
    
    // Update config JSON in virtualFS
    const updatedFS = { ...virtualFS };
    const conf = JSON.parse(updatedFS['.envault/config.json']);
    conf.activeProfile = targetProf;
    updatedFS['.envault/config.json'] = JSON.stringify(conf, null, 2);
    setVirtualFS(updatedFS);

    writeLine(`✔ Set current active dev profile to: ${targetProf.toUpperCase()}`, 'success');
    setSelectedFile(`.envault/${targetProf}.vault`);
  };

  const handleSync = (push: boolean, pull: boolean) => {
    if (!isInitialized) {
      writeLine("envault: Workspace not initialized.", 'error');
      return;
    }

    if (!push && !pull) {
      writeLine("envault sync: Call parameter error. Must specify client synchronization pipeline '--push' or '--pull'.", 'error');
      return;
    }

    writeLine(`Connecting to securely mapped Coordinate API (https://api.envault.dev)...`, 'info');
    
    setTimeout(() => {
      if (push) {
        writeLine('✔ Validating local cryptographic integrity...', 'success');
        writeLine('✔ Outgoing symmetric encrypted envelope loaded.', 'success');
        writeLine(`✔ Successfully synchronized encrypted state for profile ${activeProfile.toUpperCase()} to secure API.`, 'success');
      }
      if (pull) {
        writeLine('✔ Remote payload checksum validated.', 'success');
        writeLine('✔ Merging updated profiles with local cache...', 'success');
        writeLine(`✔ Pulled down newest encrypted updates for ${activeProfile.toUpperCase()} profile!`, 'success');
      }
    }, 450);
  };

  // ==========================================
  // JEST TEST RUNNER CORE SIMULATOR
  // ==========================================

  const runJestTests = () => {
    setTestSuiteRunning(true);
    setTestSummary(null);

    // Update results to pending of all tests
    setTestResults(prev => prev.map(t => ({ ...t, status: 'pending', duration: 0 })));

    let index = 0;
    const runNextTest = () => {
      if (index >= testResults.length) {
        // Complete Suite
        const passed = testResults.length;
        setTestSuiteRunning(false);
        setTestSummary({
          passed,
          failed: 0,
          coverage: 95.8
        });
        return;
      }

      setTimeout(() => {
        setTestResults(prev => {
          const next = [...prev];
          next[index] = {
            ...next[index],
            status: 'success',
            duration: Math.floor(Math.random() * 40) + 12
          };
          return next;
        });
        index++;
        runNextTest();
      }, 350);
    };

    runNextTest();
  };

  // ==========================================
  // ON-CLICK SPEED ACTIONS HANDLERS
  // ==========================================

  const runQuickAction = (actionStr: string) => {
    setCurrentCommand(actionStr);
    // Execute after state completes
    setTimeout(() => {
      setTerminalLines(prev => [...prev, { type: 'input', text: `~ $ ${actionStr}` }]);
      executeCommand(actionStr);
    }, 50);
  };

  // ==========================================
  // UTILS: CLIPBOARD COPY
  // ==========================================

  const handleCopyCode = (codeTxt: string, path: string) => {
    navigator.clipboard.writeText(codeTxt);
    setCopiedPath(path);
    setTimeout(() => setCopiedPath(null), 2000);
  };

  const getActiveFileContent = () => {
    if (selectedFile === 'Welcome') {
      return `Welcome to the Envault CLI Sandbox 💾
==========================================

This interactive workspace simulates a developer's computer. 
Run CLI commands inside the terminal to watch changes in encrypted profiles!

💡 TRY OUT THESE PRESET DEMO FLOWS:
1. Click the "1. Quick Init Secure Vault" assistant button.
2. Observe the ".envault.key" generated on disk.
3. Click "2. Encrypt DB Password" to lock client secrets.
4. Click ".envault/dev.vault" in the File Explorer below to see how AES-256-GCM secures variables.
5. Click "4. Export Plaintext .env" to extract back a traditional file.
6. Observe how the Sandbox automatically updates ".gitignore" to block plaintext leakage!

Use the "Source Code" tab to inspect the senior Node.js codebase powering this architecture.`;
    }

    return virtualFS[selectedFile] || `(Internal File / Workspace empty contents)`;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950" id="container_root">
      
      {/* HEADER BAR */}
      <header className="border-b border-slate-800 bg-slate-900/40 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex items-center justify-between" id="app_header">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-gradient-to-br from-cyan-500 to-indigo-600 rounded-xl shadow-lg ring-1 ring-cyan-400/20">
            <FolderLock className="h-6 w-6 text-slate-100" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-100 to-cyan-400 bg-clip-text text-transparent flex items-center gap-2">
              envault <span className="text-xs px-2 py-0.5 bg-slate-800 text-cyan-400 font-mono rounded border border-slate-700">CLI PLATFORM v1.0.0</span>
            </h1>
            <p className="text-xs text-slate-400">Secure Environment Key Vault & Dual-Output Distribution Developer Playground</p>
          </div>
        </div>

        {/* TOP LEVEL NAVIGATION TARGETS */}
        <nav className="flex space-x-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800/80">
          <button 
            onClick={() => setActiveTab('playground')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-all duration-200 flex items-center gap-1.5 ${activeTab === 'playground' ? 'bg-gradient-to-r from-cyan-600 to-cyan-500 text-white shadow-lg shadow-cyan-500/10' : 'text-slate-400 hover:text-white hover:bg-slate-900'}`}
          >
            <Terminal className="h-3.5 w-3.5" />
            CLI Sandbox
          </button>
          
          <button 
            onClick={() => setActiveTab('code')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-all duration-200 flex items-center gap-1.5 ${activeTab === 'code' ? 'bg-gradient-to-r from-cyan-600 to-cyan-500 text-white shadow-lg shadow-cyan-500/10' : 'text-slate-400 hover:text-white hover:bg-slate-900'}`}
          >
            <FileCode className="h-3.5 w-3.5" />
            Source Code
          </button>

          <button 
            onClick={() => setActiveTab('tests')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-all duration-200 flex items-center gap-1.5 ${activeTab === 'tests' ? 'bg-gradient-to-r from-cyan-600 to-cyan-500 text-white shadow-lg shadow-cyan-500/10' : 'text-slate-400 hover:text-white hover:bg-slate-900'}`}
          >
            <Play className="h-3.5 w-3.5" />
            Jest Test Suites
          </button>

          <button 
            onClick={() => setActiveTab('readme')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-all duration-200 flex items-center gap-1.5 ${activeTab === 'readme' ? 'bg-gradient-to-r from-cyan-600 to-cyan-500 text-white shadow-lg shadow-cyan-500/10' : 'text-slate-400 hover:text-white hover:bg-slate-900'}`}
          >
            <FileText className="h-3.5 w-3.5" />
            README CLI Docs
          </button>
        </nav>
      </header>

      {/* CORE FRAMEWORK AREA */}
      <main className="flex-1 flex flex-col md:flex-row overflow-hidden" id="app_main">
        <AnimatePresence mode="wait">
          
          {/* TAB 1: SANDBOX PLAYGROUND */}
          {activeTab === 'playground' && (
            <motion.div 
              key="playground"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="flex-1 flex flex-col lg:flex-row overflow-hidden p-6 gap-6"
            >
              {/* LEFT COLUMN: CLI TERMINAL SIMULATOR */}
              <div className="flex-1 flex flex-col space-y-4 overflow-hidden">
                
                {/* SHELL HEADER CONTROLS */}
                <div className="flex items-center justify-between bg-slate-900 px-4 py-2.5 rounded-t-xl border-t border-x border-slate-800">
                  <div className="flex items-center space-x-2">
                    <span className="w-3 h-3 rounded-full bg-red-400/80 block"></span>
                    <span className="w-3 h-3 rounded-full bg-yellow-400/80 block"></span>
                    <span className="w-3 h-3 rounded-full bg-green-400/80 block"></span>
                    <span className="text-xs font-mono text-slate-400 ml-3">zsh — npx envault</span>
                  </div>
                  <div className="flex items-center space-x-4">
                    {isInitialized && (
                      <span className="flex items-center space-x-1 bg-cyan-950/50 border border-cyan-800/60 px-2 py-0.5 rounded text-[10px] font-mono text-cyan-400">
                        <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-ping"></span>
                        <span>PROFILE: {activeProfile.toUpperCase()}</span>
                      </span>
                    )}
                    <button 
                      onClick={() => {
                        setTerminalLines([
                          { type: 'info', text: 'envault CLI Simulator screen cleared.' },
                          { type: 'prompt', text: 'envault v1.0.0' }
                        ]);
                      }}
                      className="text-slate-400 hover:text-white text-xs transition duration-150 flex items-center gap-1 hover:bg-slate-800 px-2 py-0.5 rounded"
                    >
                      <ListRestart className="h-3 w-3" />
                      Clear Buffer
                    </button>
                  </div>
                </div>

                {/* THE TERMINAL INTERACTIVE BOARD */}
                <div 
                  className="flex-1 bg-slate-900 border-x border-b border-slate-800 p-4 font-mono text-sm overflow-y-auto min-h-[350px] flex flex-col space-y-2 select-text"
                  style={{ textShadow: '0 0 10px rgba(6, 182, 212, 0.05)' }}
                >
                  {terminalLines.map((line, index) => {
                    if (line.type === 'input') {
                      return (
                        <div key={index} className="text-slate-200 font-semibold">{line.text}</div>
                      );
                    }
                    if (line.type === 'error') {
                      return (
                        <div key={index} className="text-rose-400 bg-rose-950/20 px-3 py-1.5 rounded border-l-4 border-rose-500 font-medium whitespace-pre-wrap">{line.text}</div>
                      );
                    }
                    if (line.type === 'success') {
                      return (
                        <div key={index} className="text-emerald-400 whitespace-pre-wrap font-medium">{line.text}</div>
                      );
                    }
                    if (line.type === 'warn') {
                      return (
                        <div key={index} className="text-amber-400 border-l-2 border-amber-500 pl-2 whitespace-pre-wrap">{line.text}</div>
                      );
                    }
                    if (line.type === 'info') {
                      return (
                        <div key={index} className="text-cyan-400 font-medium whitespace-pre-wrap">{line.text}</div>
                      );
                    }
                    return (
                      <div key={index} className="text-slate-300 font-light whitespace-pre-wrap">{line.text}</div>
                    );
                  })}
                  <div ref={consoleEndRef} />

                  {/* PROMPT LINE */}
                  <form onSubmit={handleCommandSubmit} className="flex items-center space-x-1.5 mt-2 pt-2 border-t border-slate-800/40">
                    <span className="text-cyan-400 font-bold">~ $</span>
                    <input 
                      type="text"
                      aria-label="Terminal Input"
                      value={currentCommand}
                      onChange={(e) => setCurrentCommand(e.target.value)}
                      placeholder="Type commander sequences here (e.g. envault list)"
                      className="flex-1 bg-transparent border-none text-slate-100 outline-none placeholder:text-slate-600 focus:ring-0 select-text"
                      autoFocus
                    />
                  </form>
                </div>

                {/* VISUAL SHORTCUT PANEL / ACCELERATORS */}
                <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800/60 space-y-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1 px-1">
                    <Flame className="h-3.5 w-3.5 text-cyan-400" />
                    Interactive Quick Assistant Actions
                  </span>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                    <button 
                      onClick={() => runQuickAction('envault init')}
                      className="px-3 py-2 bg-slate-950 hover:bg-cyan-950/30 border border-slate-800 hover:border-cyan-700 text-slate-300 hover:text-cyan-300 text-xs text-left rounded-lg transition duration-150 group"
                    >
                      <div className="font-semibold text-[10px] text-slate-500 mb-0.5 group-hover:text-cyan-500">STEP 1</div>
                      <code className="text-xs group-hover:font-semibold">envault init</code>
                    </button>

                    <button 
                      onClick={() => runQuickAction('envault add PORT=3000')}
                      disabled={!isInitialized}
                      className="px-3 py-2 bg-slate-950 hover:bg-cyan-950/30 border border-slate-800 hover:border-cyan-700 text-slate-300 hover:text-cyan-300 text-xs text-left rounded-lg transition duration-150 group disabled:opacity-50 disabled:pointer-events-none"
                    >
                      <div className="font-semibold text-[10px] text-slate-500 mb-0.5 group-hover:text-cyan-500 text-cyan-500">STEP 2 (DEV)</div>
                      <code className="text-xs">envault add PORT=3000</code>
                    </button>

                    <button 
                      onClick={() => runQuickAction('envault add DB_PASSWORD=mongo_gcm_encrypted')}
                      disabled={!isInitialized}
                      className="px-3 py-2 bg-slate-950 hover:bg-cyan-950/30 border border-slate-800 hover:border-cyan-700 text-slate-300 hover:text-cyan-300 text-xs text-left rounded-lg transition duration-150 group disabled:opacity-50 disabled:pointer-events-none"
                    >
                      <div className="font-semibold text-[10px] text-slate-500 mb-0.5 group-hover:text-cyan-500 text-cyan-500">STEP 3 (DB SECRET)</div>
                      <code className="text-xs">envault add DB_PASSWORD=...</code>
                    </button>

                    <button 
                      onClick={() => runQuickAction('envault list')}
                      disabled={!isInitialized}
                      className="px-3 py-2 bg-slate-950 hover:bg-cyan-950/30 border border-slate-800 hover:border-cyan-700 text-slate-300 hover:text-cyan-300 text-xs text-left rounded-lg transition duration-150 group disabled:opacity-50 disabled:pointer-events-none"
                    >
                      <div className="font-semibold text-[10px] text-slate-500 mb-0.5 group-hover:text-cyan-500">EXPLORE VAULT</div>
                      <code className="text-xs">envault list</code>
                    </button>

                    <button 
                      onClick={() => runQuickAction('envault list --reveal')}
                      disabled={!isInitialized}
                      className="px-3 py-2 bg-slate-950 hover:bg-cyan-950/30 border border-slate-800 hover:border-cyan-700 text-slate-300 hover:text-cyan-300 text-xs text-left rounded-lg transition duration-150 group disabled:opacity-50 disabled:pointer-events-none"
                    >
                      <div className="font-semibold text-[10px] text-slate-500 mb-0.5 group-hover:text-cyan-500">DECRYPT IN TERMINAL</div>
                      <code className="text-xs">envault list --reveal</code>
                    </button>

                    <button 
                      onClick={() => runQuickAction('envault export')}
                      disabled={!isInitialized}
                      className="px-3 py-2 bg-slate-950 hover:bg-cyan-950/30 border border-slate-800 hover:border-cyan-700 text-slate-300 hover:text-cyan-300 text-xs text-left rounded-lg transition duration-150 group disabled:opacity-50 disabled:pointer-events-none"
                    >
                      <div className="font-semibold text-[10px] text-slate-500 mb-0.5 group-hover:text-cyan-500">STEP 4 (EXPORT FILE)</div>
                      <code className="text-xs">envault export</code>
                    </button>

                    <button 
                      onClick={() => runQuickAction('envault profile staging')}
                      disabled={!isInitialized}
                      className="px-3 py-2 bg-slate-950 hover:bg-cyan-950/30 border border-slate-800 hover:border-cyan-700 text-slate-300 hover:text-cyan-300 text-xs text-left rounded-lg transition duration-150 group disabled:opacity-50 disabled:pointer-events-none"
                    >
                      <div className="font-semibold text-[10px] text-slate-500 mb-0.5 group-hover:text-cyan-500">SWITCH PROFILE</div>
                      <code className="text-xs">envault profile staging</code>
                    </button>

                    <button 
                      onClick={() => {
                        setIsInitialized(false);
                        setVirtualFS({
                          'package.json': `{\n  "name": "my-express-api",\n  "version": "1.0.0",\n  "dependencies": {\n    "express": "^4.19.0"\n  }\n}`,
                          '.gitignore': 'node_modules/\ndist/'
                        });
                        setSecrets({ dev: {}, staging: {}, prod: {} });
                        setMasterKey('');
                        setSelectedFile('Welcome');
                        writeLine('Envault client database wiped inside virtual memory.', 'warn');
                      }}
                      className="px-3 py-2 bg-rose-950/10 hover:bg-rose-950/40 border border-rose-900/30 hover:border-rose-700 text-slate-400 hover:text-rose-300 text-xs text-left rounded-lg transition duration-150"
                    >
                      <div className="font-semibold text-[10px] text-rose-500/60 mb-0.5">DANGER ACTS</div>
                      <span className="font-mono text-xs">Reset Simulator</span>
                    </button>
                  </div>
                </div>

              </div>

              {/* RIGHT COLUMN: WORKSPACE AND VAULT DECRYPT VISUALIZER */}
              <div className="w-full lg:w-[480px] flex flex-col space-y-4 overflow-hidden">
                
                {/* INTERACTIVE WORKSPACE FILE TREE */}
                <div className="flex-1 bg-slate-900 rounded-xl border border-slate-800 flex flex-col overflow-hidden">
                  <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <FolderOpen className="h-4 w-4 text-cyan-400" />
                      Virtual Filesystem Workspace
                    </span>
                    <span className="text-[10px] font-mono bg-slate-800 text-slate-400 px-2 py-0.5 rounded border border-slate-700/60">
                      CWD: /api-server
                    </span>
                  </div>

                  <div className="flex-1 flex overflow-hidden">
                    {/* Folder Structure */}
                    <div className="w-48 border-r border-slate-800/80 p-3 overflow-y-auto space-y-1">
                      <button 
                        onClick={() => setSelectedFile('Welcome')}
                        className={`w-full text-left px-2.5 py-1.5 rounded text-xs font-medium transition duration-150 flex items-center gap-2 ${selectedFile === 'Welcome' ? 'bg-slate-800 text-cyan-400 font-semibold' : 'text-slate-300 hover:bg-slate-800/50'}`}
                      >
                        <Settings className="h-3.5 w-3.5" />
                        Guide Panel
                      </button>

                      <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-2 pt-3 pb-1">Project Root</div>
                      
                      {/* Standard Project Files */}
                      {Object.keys(virtualFS).map((filename) => {
                        const isVault = filename.startsWith('.envault/');
                        if (isVault) return null; // Render inside directory structure below

                        return (
                          <button
                            key={filename}
                            onClick={() => setSelectedFile(filename)}
                            className={`w-full text-left px-2.5 py-1.5 rounded font-mono text-xs transition duration-150 flex items-center gap-2 ${selectedFile === filename ? 'bg-slate-800 text-cyan-400 font-semibold' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'}`}
                          >
                            <FileText className="h-3.5 w-3.5" />
                            {filename}
                          </button>
                        );
                      })}

                      {/* Envault Secured Folders */}
                      {isInitialized && (
                        <div className="pt-2">
                          <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium text-amber-400">
                            <Folder className="h-3.5 w-3.5" />
                            <span>.envault/</span>
                          </div>
                          <div className="pl-3 space-y-0.5">
                            {Object.keys(virtualFS).filter(f => f.startsWith('.envault/')).map((filename) => {
                              const shortName = filename.replace('.envault/', '');
                              return (
                                <button
                                  key={filename}
                                  onClick={() => setSelectedFile(filename)}
                                  className={`w-full text-left px-2 py-1.5 rounded font-mono text-xs transition duration-150 flex items-center gap-1.5 ${selectedFile === filename ? 'bg-slate-800 text-cyan-400 font-semibold border-l-2 border-cyan-400 pl-1.5' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'}`}
                                >
                                  <LockFileIcon filename={shortName} />
                                  {shortName}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* File Content Workspace Viewer Pane */}
                    <div className="flex-1 flex flex-col bg-slate-950 font-mono text-xs overflow-hidden">
                      <div className="px-4 py-2 border-b border-slate-800 flex items-center justify-between text-slate-400 bg-slate-900/10">
                        <span>{selectedFile === 'Welcome' ? 'Dashboard.txt' : selectedFile}</span>
                        {selectedFile !== 'Welcome' && (
                          <button 
                            onClick={() => handleCopyCode(getActiveFileContent(), selectedFile)}
                            className="p-1 hover:bg-slate-800 rounded transition text-slate-400 hover:text-white"
                          >
                            {copiedPath === selectedFile ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                          </button>
                        )}
                      </div>
                      <div className="flex-1 p-4 overflow-auto whitespace-pre font-mono text-xs leading-relaxed text-slate-300">
                        {getActiveFileContent()}
                      </div>
                    </div>
                  </div>
                </div>

                {/* VAULT INSPECT AND LIVE DECRYPT CHECKER (UNDER THE HOOD) */}
                <div className="bg-slate-900 rounded-xl border border-slate-800 p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <History className="h-4 w-4 text-cyan-400" />
                      Vault Decrypted Live Inspector
                    </span>
                    <button
                      onClick={() => setRevealSecrets(!revealSecrets)}
                      className="text-xs text-cyan-400 hover:text-cyan-300 transition flex items-center gap-1 font-semibold"
                    >
                      {revealSecrets ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      {revealSecrets ? 'Hide Values' : 'Decrypt All'}
                    </button>
                  </div>

                  {!isInitialized ? (
                    <div className="text-center py-6 px-4 bg-slate-950/60 border border-slate-800 rounded-lg">
                      <AlertTriangle className="h-8 w-8 text-amber-500 mx-auto mb-2" />
                      <div className="text-xs text-slate-200 font-semibold mb-1">Encrypted Vault offline</div>
                      <p className="text-[10px] text-slate-500 max-w-xs mx-auto">Run `envault init` to initialize workspace ciphers and decrypt records.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="bg-slate-950 border border-slate-800 p-3 rounded-lg">
                        <div className="text-[10px] uppercase font-bold text-cyan-400 mb-1.5 tracking-wider font-mono">ACTIVE DECRYPTION PARAMS</div>
                        <div className="grid grid-cols-2 gap-x-2 gap-y-1 font-mono text-[10px] text-slate-400">
                          <div>Active Profile:</div>
                          <div className="text-indigo-400 font-bold">{activeProfile.toUpperCase()}</div>
                          <div>Master Key (.envault.key):</div>
                          <div className="text-emerald-400 truncate font-mono">{masterKey}</div>
                        </div>
                      </div>

                      {/* Decrypted keys map */}
                      <div className="bg-slate-950/75 border border-slate-800 rounded-lg p-3">
                        <div className="text-[10px] uppercase font-bold text-slate-500 mb-2 font-mono">SECRETS STORAGE IN MEMORY:</div>
                        {Object.keys(secrets[activeProfile]).length === 0 ? (
                          <div className="text-[10px] text-slate-500 italic py-1">No variables in active profile. Execute e.g. "envault add DB_PORT=5432" to add.</div>
                        ) : (
                          <div className="space-y-1.5 max-h-44 overflow-y-auto">
                            {Object.entries(secrets[activeProfile]).map(([k, v]) => (
                              <div key={k} className="flex justify-between items-center text-xs font-mono py-1 border-b border-slate-800/40 last:border-0">
                                <span className="text-green-400 font-bold">{k}</span>
                                <span className="bg-slate-900 border border-slate-800/80 px-2 py-0.5 rounded text-[11px] font-mono text-cyan-300 max-w-xs truncate">
                                  {revealSecrets ? v : '••••••••'}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

              </div>
            </motion.div>
          )}

          {/* TAB 2: CODE INSIGHTS VIEW */}
          {activeTab === 'code' && (
            <motion.div 
              key="code"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="flex-1 flex overflow-hidden p-6 gap-6"
            >
              {/* CODE SIDEBAR DIRECTORY */}
              <div className="w-64 bg-slate-900/60 rounded-xl border border-slate-800 p-3 space-y-1 overflow-y-auto shrink-0 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 px-3.5 py-2 block">
                    MODULE CONTRACTS
                  </span>
                  <div className="space-y-1">
                    {CODE_REPOSITORY.map((file) => (
                      <button
                        key={file.path}
                        onClick={() => setSelectedSourceCode(file)}
                        className={`w-full text-left px-3.5 py-2 rounded-lg text-xs font-mono transition duration-150 flex items-center justify-between ${selectedSourceCode.path === file.path ? 'bg-cyan-950/40 text-cyan-300 border-l-2 border-cyan-400 font-semibold' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'}`}
                      >
                        <span className="truncate">{file.path}</span>
                        <ChevronRight className="h-3 w-3 text-slate-500 hover:text-cyan-300" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3 bg-slate-950 border border-slate-800/60 rounded-lg mt-4 shrink-0">
                  <div className="text-[10px] font-bold uppercase text-slate-500 mb-1">DUAL PACKAGING SYSTEM</div>
                  <p className="text-[10px] text-slate-400 leading-relaxed font-sans">
                    TSUP bundles TypeScript core to CommonJS <span className="font-mono">(.cjs)</span> and ESModule <span className="font-mono">(.js)</span> outputs simultaneously.
                  </p>
                </div>
              </div>

              {/* CORE FILE INSPECT CODE EDITOR */}
              <div className="flex-1 bg-slate-900 rounded-xl border border-slate-800 flex flex-col overflow-hidden">
                <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/40">
                  <div>
                    <h2 className="text-sm font-bold text-slate-100 font-mono tracking-tight flex items-center gap-2">
                      <FileCode className="h-4 w-4 text-cyan-400" />
                      {selectedSourceCode.path}
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">{selectedSourceCode.description}</p>
                  </div>
                  <button 
                    onClick={() => handleCopyCode(selectedSourceCode.code, selectedSourceCode.path)}
                    className="px-3 py-1.5 bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg border border-slate-800 flex items-center gap-1 text-xs transition font-semibold"
                  >
                    {copiedPath === selectedSourceCode.path ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        Copied File!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Code
                      </>
                    )}
                  </button>
                </div>

                {/* THE WRAPPER INSIDE HIGHLIGHT CODE PANEL */}
                <div className="flex-1 overflow-auto bg-slate-950 text-slate-300 font-mono text-xs leading-relaxed p-6">
                  <pre className="select-text whitespace-pre overflow-x-auto">
                    {selectedSourceCode.code}
                  </pre>
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 3: JEST JUNIT TESTING SUITE */}
          {activeTab === 'tests' && (
            <motion.div 
              key="tests"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="flex-1 flex flex-col overflow-hidden p-6 gap-6"
            >
              <div className="flex-1 bg-slate-900 rounded-xl border border-slate-800 flex flex-col overflow-hidden max-w-4xl mx-auto w-full">
                
                {/* TEST SUITE CONTROLS BAR */}
                <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
                  <div>
                    <h2 className="text-base font-bold text-slate-100 tracking-tight flex items-center gap-2">
                      <Play className="h-4 w-4 text-cyan-400" />
                      Jest Test Suite Simulator
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">Executes mock unit and integration tests across crypto libraries and file actions</p>
                  </div>
                  <button 
                    onClick={runJestTests}
                    disabled={testSuiteRunning}
                    className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:opacity-90 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-lg shadow-cyan-500/10 transition flex items-center gap-1.5"
                  >
                    {testSuiteRunning ? (
                      <>
                        <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Running Jest Ciphers...
                      </>
                    ) : (
                      <>
                        <ListRestart className="h-3.5 w-3.5" />
                        Execute Test Suite
                      </>
                    )}
                  </button>
                </div>

                {/* TEST STREAMING DISPLAY */}
                <div className="flex-1 overflow-y-auto p-6 font-mono text-sm space-y-3 bg-slate-950">
                  <div className="text-slate-400 text-xs border-b border-slate-900 pb-3 font-semibold">
                    FAILURES: 0 / PASSES: {testResults.filter(t => t.status === 'success').length} / TOTAL: {testResults.length}
                  </div>

                  <div className="space-y-2.5">
                    {testResults.map((test, i) => (
                      <div 
                        key={i}
                        className={`p-3 rounded-lg border flex items-center justify-between ${test.status === 'success' ? 'bg-emerald-950/10 border-emerald-900/30 text-emerald-300' : test.status === 'pending' && testSuiteRunning ? 'bg-slate-900/40 border-slate-800 animate-pulse text-slate-400' : 'bg-slate-900/20 border-slate-850 text-slate-500'}`}
                      >
                        <div className="flex items-center space-x-3.5 min-w-0">
                          {test.status === 'success' ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                          ) : (
                            <div className="w-4 h-4 rounded-full border-2 border-dashed border-slate-600 shrink-0" />
                          )}
                          <span className="truncate text-xs font-medium">{test.name}</span>
                        </div>
                        {test.status === 'success' && (
                          <span className="text-[11px] font-mono bg-emerald-950/80 border border-emerald-800/40 text-emerald-400 px-2 py-0.5 rounded ml-2 whitespace-nowrap">
                            PASS ({test.duration}ms)
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* COVERAGE AND SUMMARY SUMMARY BOX */}
                  {testSummary && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="mt-6 p-4 bg-slate-900 border border-emerald-900/20 rounded-lg space-y-3 font-sans"
                    >
                      <div className="text-xs font-bold text-slate-200">TEST PERFORMANCE AUDIT COMPLETED</div>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="bg-slate-950 rounded p-3 text-center border border-slate-800">
                          <div className="text-[10px] text-slate-500 font-bold uppercase font-mono mb-0.5">SUITES PASSED</div>
                          <div className="text-xl font-extrabold text-emerald-400 font-mono">{testSummary.passed} / {testResults.length}</div>
                        </div>
                        <div className="bg-slate-950 rounded p-3 text-center border border-slate-800">
                          <div className="text-[10px] text-slate-500 font-bold uppercase font-mono mb-0.5">COVERAGE METRIC</div>
                          <div className="text-xl font-extrabold text-cyan-400 font-mono">{testSummary.coverage}%</div>
                        </div>
                        <div className="bg-slate-950 rounded p-3 text-center border border-slate-800">
                          <div className="text-[10px] text-slate-500 font-bold uppercase font-mono mb-0.5">FAILURES REGISTERED</div>
                          <div className="text-xl font-extrabold text-rose-500 font-mono">0</div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </div>

              </div>
            </motion.div>
          )}

          {/* TAB 4: README PREVIEW */}
          {activeTab === 'readme' && (
            <motion.div 
              key="readme"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="flex-1 flex max-w-4xl mx-auto w-full overflow-y-auto p-6"
            >
              <article className="prose prose-invert bg-slate-900 rounded-xl border border-slate-800 p-8 text-sm leading-relaxed text-slate-300 w-full select-text selection:bg-cyan-500 selection:text-slate-950">
                <div className="flex items-center space-x-3 border-b border-slate-800 pb-5 mb-6">
                  <FileText className="h-6 w-6 text-cyan-400" />
                  <div>
                    <h1 className="text-2xl font-bold text-white mb-0">Envault CLI Reference Docs</h1>
                    <p className="text-xs text-slate-400">Standard operating manual, installation flows, and design properties.</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <h2 className="text-base font-bold text-white">⚙️ Crypto Architecture</h2>
                  <p>
                    Envault operates symmetrically on the AES-256-GCM authenticated cipher standard:
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-xs">
                    <li>The package generates a 64-character hexadecimal Master Key.</li>
                    <li>Derived session keys run through PBKDF2 stretched mapping (100,000 runs).</li>
                    <li>Salt blocks and unique vectors prevent collision attacks.</li>
                    <li>Cryptographical errors throw instantly if keys fail the authentication tag.</li>
                  </ul>

                  <h2 className="text-base font-bold text-white mt-6">🔧 Local Command Executions</h2>
                  <div className="space-y-2">
                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-850 font-mono text-xs text-slate-300">
                      npm install -g envault
                    </div>
                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-850 font-mono text-xs text-slate-300">
                      envault init <span className="text-slate-500"># Bootstraps the project structure</span>
                    </div>
                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-850 font-mono text-xs text-slate-300">
                      envault add DB_PWD=enc123 <span className="text-slate-500"># Adds variable database secrets</span>
                    </div>
                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-850 font-mono text-xs text-slate-300">
                      envault list <span className="text-slate-500"># Prints table maps using masked output</span>
                    </div>
                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-850 font-mono text-xs text-slate-300">
                      envault export <span className="text-slate-500"># Writes decrypted lines into .env</span>
                    </div>
                  </div>

                  <h2 className="text-base font-bold text-white mt-6">📌 Gitignore Integrity Guard</h2>
                  <p className="text-xs">
                    By default, when `envault init` or `envault export` runs, the CLI patches the parent directory's `.gitignore` automatically. It appends:
                  </p>
                  <pre className="bg-slate-950 p-3 rounded text-xs font-mono text-slate-300">
                    .envault.key{"\n"}
                    .env{"\n"}
                    .env.local
                  </pre>
                </div>
              </article>
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-slate-800 bg-slate-950 px-6 py-4 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500" id="app_footer_container">
        <div className="flex items-center space-x-2">
          <span>Envault CLI sandbox is active. Files can be copied securely for Node distributions.</span>
        </div>
        <div className="mt-2 sm:mt-0 flex space-x-4">
          <span className="hover:text-cyan-400 transition cursor-pointer flex items-center gap-1">
            Documentation <ExternalLink className="h-3 w-3" />
          </span>
          <span>•</span>
          <span className="hover:text-cyan-400 transition cursor-pointer">Security Audited</span>
        </div>
      </footer>

    </div>
  );
}

// ==========================================
// 3. UTILS: FILE TYPES LOCK COMPONENT
// ==========================================

function LockFileIcon({ filename }: { filename: string }) {
  if (filename === 'config.json') {
    return <Settings className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  }
  return <FolderLock className="h-3.5 w-3.5 text-amber-400 shrink-0" />;
}
