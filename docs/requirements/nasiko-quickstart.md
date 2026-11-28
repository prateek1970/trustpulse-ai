# Nasiko Quickstart Guide

> **Source**: [Notion Quickstart Guide](https://gelatinous-ringer-b89.notion.site/Nasiko-Quickstart-Guide-91491ccef93f4ff9b85ab07aa8ad6256) & [Official Nasiko Docs](https://docs.nasiko.com)

Nasiko is the **OpenRuntime for AI agents**. It discovers your team's coding agents, tracks their token costs via TokenOps, routes requests to your chosen models, and provides an A2A-compliant execution runtime.

---

## 1. Installation

### macOS & Linux
```bash
curl -fsSL https://registry.nasiko.com/r/nasiko/install | bash
```

### Windows (PowerShell)
```powershell
irm https://registry.nasiko.com/r/nasiko/install-ps1 | iex
```

### Build from Source
```bash
cargo install --path cli/ --force
```

---

## 2. Server Quick Start

Start the local Nasiko control plane via Docker Compose:
```bash
git clone https://github.com/Nasiko-Labs/nasiko.git && cd nasiko
cp .env.example .env
docker compose up -d
```
Open **`http://localhost:8080`** and log in with default credentials (`admin` / `changeme`).

### Connect the CLI
```bash
nasiko connect http://localhost:8080
```

---

## 3. Core Commands

| Command | Action |
| :--- | :--- |
| `nasiko status` | Discovers installed coding harnesses (Claude Code, Codex, Cursor, OpenCode) |
| `nasiko agents setup` | Connects detected coding agents and imports past session history |
| `nasiko sessions` | Lists recorded sessions, token metrics, and cost attributions |
| `nasiko new <template> <name>` | Scaffolds a new A2A agent from an official template |
| `nasiko deploy .` | Builds, pushes, and deploys an A2A agent to the local registry |
| `nasiko chat --agent <name> "<msg>"` | Interacts directly with a deployed A2A agent |
| `nasiko mcp` | Manages tool integrations and permissions via the MCP Gateway |
| `nasiko secrets set` | Stores AES-256 encrypted per-agent secrets |

---

## 4. Replay Evals Workflow (Buildathon Focus)

To run evaluations on whether cheaper models perform well on your work:
```bash
# 1. Check eval status & harness connectivity
nasiko eval harnesses

# 2. Inspect recorded sessions
nasiko eval sessions --harness claude

# 3. Create a benchmark dataset from verified sessions
nasiko eval datasets create --limit 5 --wait

# 4. Run comparative evaluations across candidate models
nasiko eval runs create --dataset <dataset-id> --model gpt-4o --model gpt-4o-mini --wait

# 5. Generate cost & accuracy comparison report
nasiko eval report <run-id> --format md
```

---

## 5. Key Troubleshooting Points
- **Permission denied on Docker socket**: Ensure Docker Desktop is active.
- **Port collisions (8080, 5432, 6379)**: Run `lsof -i :<port>` to check conflicting processes.
- **Always route LLM calls through Nasiko**: Set `OPENAI_BASE_URL=http://localhost:8080/v1` in agent containers.
