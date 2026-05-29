# Envault CLI 🔐

> **Secure, local, and team environment variable manager.** Encrypt your configuration files with AES-256-GCM and never leak a secret again.

`envault` is a lightweight, developer-first command-line tool built to manage and share sensitive project configurations without sacrificing safety. It creates highly secure local workspace containers encrypted with professional authenticated symmetric encryption (`aes-256-gcm`), with built-in multi-profile management (`dev`, `staging`, `prod`) and optional sync coordinate servers.

---

## 🚀 Key Features

*   **Zero Leakage**: Auto-injects decryption targets and raw keys into `.gitignore` files.
*   **AES-256-GCM Encryption**: Highly robust, secure authenticated encryption utilizing standard crypto APIs.
*   **Decoupled Profiles**: Dev, Staging, and Production environments, all namespaced natively.
*   **Piping Compatible**: Extract raw variables instantly into system variables (e.g., `export PORT=$(envault get PORT --raw)`).
*   **Elegantly Masked Display**: Secure terminals display unrevealed secrets with character length tags.

---

## 🛠️ Installation

```bash
# Globally install via npm
npm install -g envault

# Or use directly without installation via npx
npx envault init
```

---

## 📖 Command Reference

### `envault init`
Initialize a secure vault in your project repository. Generates a fresh **Master Key** and adds configuration elements to your `.gitignore`.
```bash
envault init
```

### `envault add <KEY>=<VALUE>`
Encrypt a secret and store it inside the active profile vault.
```bash
envault add DATABASE_PASSWORD=super_secret_1234
```

### `envault get <KEY>`
Look up a secret. Prints plaintext to console or streams raw results.
```bash
# Stylized printed view
envault get DATABASE_PASSWORD

# Piping mode
envault get DATABASE_PASSWORD --raw
```

### `envault list`
Lists all secrets in tabular layout with variable masking.
```bash
# Masked values
envault list

# Reveal values
envault list --reveal
```

### `envault export`
Decrypts and serializes all active vault secrets to a `.env` file for runtime consumption.
```bash
envault export --output .env
```

### `envault sync`
Push local updates or fetch shared environments with team server coordinates.
```bash
# Push encrypted content
envault sync --push

# Retrieve and decrypt remote coordinates
envault sync --pull
```

---

## 📦 Project Directory Architecture

```
.envault/
  ├── config.json       # Project-level namespace mapping (profiles)
  ├── dev.vault         # AES-256-GCM encrypted dev configuration
  ├── staging.vault     # AES-256-GCM encrypted staging configuration
  └── prod.vault        # AES-256-GCM encrypted prod configuration
.envault.key            # Master Key (NEVER commit to version control)
```

---

## 🔒 Cryptographic Details
Envault employs Node's native authenticated symmetric `aes-256-gcm` pipeline.
1. Keys are stretched or parsed into **256-bit** structures.
2. An **Initialization Vector (IV)** of 12 random bytes is generated for every write operation.
3. PBKDF2 with **100,000 iterations** of `sha256` derives secure keys.
4. An **auth tag** verifies ciphertext integrity, preventing bit-flipping attacks.
