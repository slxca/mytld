# my.tld

[![CI](https://github.com/slxca/mytld/actions/workflows/ci.yml/badge.svg)](https://github.com/slxca/mytld/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Sponsor](https://img.shields.io/github/sponsors/slxca?label=Sponsor&logo=github&color=ea4aaa)](https://github.com/sponsors/slxca)

Find a domain that's still free. Type a name, see it across 640 endings at once.

- **Fast:** taken names come back via DNS within milliseconds.
- **Honest:** a name is only shown as *available* after the registry confirms it (RDAP or WHOIS). No DNS record alone never counts.
- **Simple:** one page, no accounts, no ads, no tracking.

Live at [mytld.dev](https://mytld.dev).

## Quick start

Requires Node.js 22+ and [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm dev            # http://localhost:3000
```

Redis is optional. Without it the cache and rate limits live in memory:

```bash
pnpm services:up    # starts Redis via docker compose
cp .env.example .env.local   # then set REDIS_URL
```

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Development server |
| `pnpm build` / `pnpm start` | Production build and server |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript |
| `pnpm test` | Unit tests (`node --test`, no extra tooling) |

## How it works

A search streams results from `POST /api/check` as Server-Sent Events. Per domain the engine tries the cache, then a DNS NS query, then RDAP, then WHOIS. See [docs/architecture.md](docs/architecture.md) for the pipeline and the code layout, and [src/engine/README.md](src/engine/README.md) for the engine itself.

## Configuration

All settings are environment variables and all are optional. See [docs/configuration.md](docs/configuration.md) and [.env.example](.env.example).

## Deploy

The app builds to a standalone Next.js server (`output: "standalone"`). The [Dockerfile](Dockerfile) produces a small image with a `/api/health` healthcheck, tested on Coolify. See [docs/deployment.md](docs/deployment.md).

## Contributing

Issues and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md) first. Report vulnerabilities privately, see [SECURITY.md](SECURITY.md). The short version: keep files small, run `pnpm lint && pnpm typecheck && pnpm test`, and don't change engine behavior without tests.

## License

[MIT](LICENSE)
