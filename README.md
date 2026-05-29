<div align="center">

# Envault Sandbox

**Interactive developer playground + production-ready CLI for encrypted environment secrets**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Open_Playground-06b6d4?style=for-the-badge)](https://envault-sandbox-507307610839.europe-west2.run.app)
[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg?style=flat-square)](https://opensource.org/licenses/Apache-2.0)
[![Node](https://img.shields.io/badge/node-%3E%3D18-green?style=flat-square)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178c6?style=flat-square)](https://www.typescriptlang.org/)

[Try the live sandbox](https://envault-sandbox-507307610839.europe-west2.run.app) · [Report an issue](https://github.com/Vera93203/envault-sandbox/issues) · [CLI docs](envault/README.md)

</div>

---

## Live showcase

**[Open the live demo →](https://envault-sandbox-507307610839.europe-west2.run.app)**

Try `envault` in your browser—no install, no risk to real projects. The playground includes a terminal simulator, virtual filesystem, guided demo flows, source browser, and live vault inspector.

![Envault CLI Sandbox — interactive terminal, virtual filesystem, and vault inspector](docs/sandbox-preview.png)

| In the UI | What it does |
|-----------|----------------|
| **CLI Sandbox** | Run `envault init`, `add`, `list`, `export`, and more in a simulated `zsh` terminal |
| **Virtual Filesystem** | Watch `.envault/`, `.envault.key`, and `.gitignore` update as you work |
| **Quick Assistant** | One-click demo steps from init → encrypt secrets → export `.env` |
| **Vault Inspector** | See active profile, master key state, and decrypted secrets on demand |
| **Source Code** | Browse the real TypeScript CLI modules (`vault.ts`, commands, config) |
| **Jest Test Suites** | Educational test-runner UI for crypto and command flows |

---

## About this project

**Envault** helps teams store API keys, database URLs, and other config in **encrypted local vaults** instead of plaintext `.env` files in git. This repository ships two pieces:

1. **`envault/`** — A Node.js CLI using **AES-256-GCM**, PBKDF2, and multi-profile vaults (`dev` / `staging` / `prod`).
2. **Web sandbox** — A React + Vite app deployed on Google Cloud Run for learning, demos, and portfolio showcase.

Use the **live link** to explore the product visually; clone the repo to run locally or embed the CLI in your own workflow.

---

## What’s in this repo

| Path | Description |
|------|-------------|
| [`envault/`](envault/) | Node.js CLI — AES-256-GCM via Node `crypto` |
| [`src/`](src/) | React + Vite playground (terminal, VFS, source browser) |
| [`docs/sandbox-preview.png`](docs/sandbox-preview.png) | README screenshot of the live UI |
| [`envault/README.md`](envault/README.md) | CLI command reference and crypto details |

```text
envault-sandbox/
├── envault/              # Publishable CLI package
│   └── src/
│       ├── commands/     # init, add, get, list, export, sync
│       └── lib/          # VaultEngine, ConfigManager
├── src/                  # Interactive sandbox UI
├── docs/                 # Screenshots & assets
└── package.json
```

---

## Features

### CLI (`envault`)

- **AES-256-GCM** authenticated encryption with per-write salt, IV, and auth tag
- **PBKDF2** key derivation (100,000 iterations, SHA-256)
- **Multi-profile vaults** — `dev`, `staging`, `prod` out of the box
- **Git-safe defaults** — `envault init` appends `.envault.key`, `.env`, and `.env.local` to `.gitignore`
- **Script-friendly** — `envault get KEY --raw` for piping into shells and CI
- **Masked listing** — `envault list` hides values; `envault list --reveal` shows plaintext
- **Export** — decrypt active profile to `.env` (or custom path via `--output`)
- **Team sync hooks** — `envault sync --push` / `--pull` (coordinate API integration is stubbed; see [Sync](#sync-team-secrets))

### Web sandbox

- Simulated terminal with full `envault` command flow
- Virtual project filesystem (`.envault/`, `.envault.key`, `.gitignore`)
- Live vault inspector with optional value reveal
- Embedded source browser for CLI modules
- Demo test-runner UI (educational; not wired to Jest in CI)

> **Note:** The browser sandbox uses a **simplified client-side cipher** for demos. The CLI under `envault/` uses **Node.js `crypto`** and is the authoritative implementation.

---

## Quick start

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or newer
- npm (or pnpm / yarn)

### Option A — Use the live demo (fastest)

Visit **[envault-sandbox-507307610839.europe-west2.run.app](https://envault-sandbox-507307610839.europe-west2.run.app)** and click **STEP 1 → `envault init`**, then follow the quick assistant buttons.

### Option B — Run locally

```bash
git clone https://github.com/Vera93203/envault-sandbox.git
cd envault-sandbox
npm install
npm run dev
```

Open **http://localhost:3000**, then try:

1. `envault init` — create `.envault/` and a master key  
2. `envault add PORT=3000` — encrypt a secret into the active profile  
3. `envault list` — view masked keys  
4. `envault export` — write a decrypted `.env` and update `.gitignore`

```bash
npm run build    # Production build of the sandbox UI
npm run preview  # Preview production build
npm run lint     # Typecheck (tsc --noEmit)
```

### Option C — Build and use the CLI

```bash
cd envault
npm install
npm run build
node dist/index.cjs --help

# Or link globally for development
npm link
envault init
```

From any project directory:

```bash
envault init
envault add DATABASE_URL=postgres://localhost:5432/mydb
envault list
envault get DATABASE_URL
envault export --output .env
```

---

## Vault layout

After `envault init`, your project contains:

```text
.envault/
├── config.json       # activeProfile + profile → vault file paths
├── dev.vault         # encrypted secrets (JSON envelope)
├── staging.vault
└── prod.vault
.envault.key          # master key — never commit
```

### Master key resolution

The CLI loads the master key in this order:

1. `ENVAULT_MASTER_KEY` environment variable  
2. `.envault.key` in the project root  

---

## Command reference

| Command | Description |
|---------|-------------|
| `envault init` | Create `.envault/`, profiles, master key, and `.gitignore` entries |
| `envault init --force` | Re-initialize (overwrites existing setup) |
| `envault add KEY=value` | Encrypt and store a secret in the active profile |
| `envault get KEY` | Decrypt and print one secret |
| `envault get KEY --raw` | Print value only (for `export VAR=$(envault get VAR --raw)`) |
| `envault list` | List keys with masked values |
| `envault list --reveal` | List keys with plaintext values |
| `envault export` | Write decrypted secrets to `.env` |
| `envault export -o .env.production` | Custom output file |
| `envault sync --push` | Push encrypted vault to team server (stub) |
| `envault sync --pull` | Pull team vault from server (stub) |

### Profile selection

```bash
envault add API_KEY=sk_live_xxx --profile prod
envault list --profile staging
envault export --profile dev --output .env.development
```

To change the default profile, edit `activeProfile` in `.envault/config.json`.  
The web sandbox supports `envault profile <name>`; that subcommand is **not** in the CLI yet.

### Sync (team secrets)

`envault sync` validates local vault state and logs push/pull steps. HTTP calls are **placeholder** — set `ENVAULT_TEAM_SERVER` when you wire a real backend.

```bash
export ENVAULT_TEAM_SERVER=https://your-sync-api.example.com
envault sync --push --profile dev
envault sync --pull --profile dev
```

---

## Security model

| Layer | Mechanism |
|-------|-----------|
| Algorithm | AES-256-GCM |
| Key derivation | PBKDF2-HMAC-SHA256, 100k iterations, 32-byte key |
| Per encryption | Random 16-byte salt, 12-byte IV, GCM auth tag |
| Integrity | Decryption fails if master key or ciphertext is wrong |
| Version control | `.envault.key` and common `.env*` paths ignored via `.gitignore` |

**Operational practices:** treat `.envault.key` like a password; use `ENVAULT_MASTER_KEY` in CI; never commit production `.env` files.

---

## Architecture

```mermaid
flowchart LR
  subgraph CLI["envault CLI"]
    CMD[Commands]
    CFG[ConfigManager]
    VAULT[VaultEngine]
    CMD --> CFG
    CMD --> VAULT
  end

  subgraph Disk["Project disk"]
    KEY[.envault.key]
    CONF[.envault/config.json]
    VFILES["*.vault encrypted JSON"]
  end

  CFG --> CONF
  CFG --> KEY
  VAULT --> VFILES

  subgraph UI["Web sandbox"]
    TERM[Terminal simulator]
    VFS[Virtual filesystem]
    TERM --> VFS
  end
```

**Tech stack:** React 19, Vite 6, Tailwind CSS 4, Motion · TypeScript, Commander, tsup

**Deployment:** Sandbox hosted on [Google Cloud Run](https://cloud.google.com/run) — [live instance](https://envault-sandbox-507307610839.europe-west2.run.app)

---

## Development

```bash
# Sandbox (repo root)
npm install && npm run dev

# CLI package
cd envault && npm install && npm run build
```

---

## Roadmap

- [ ] `envault profile <name>` in the CLI  
- [ ] Real HTTP client for `envault sync`  
- [ ] Jest tests for `VaultEngine` and commands  
- [ ] GitHub Actions (build + lint)

---

## License

Apache-2.0 — see [SPDX headers](envault/src/index.ts) in source files.

---

## Author & links

| | |
|---|---|
| **Repository** | [github.com/Vera93203/envault-sandbox](https://github.com/Vera93203/envault-sandbox) |
| **Live demo** | [envault-sandbox-507307610839.europe-west2.run.app](https://envault-sandbox-507307610839.europe-west2.run.app) |

Issues and pull requests are welcome. If this project helped you, consider starring the repo.
