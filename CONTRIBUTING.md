# Contributing

Thanks for helping. This project is deliberately small: one search page backed by a lookup engine.

## Setup

```bash
pnpm install
pnpm dev
```

Before opening a pull request:

```bash
pnpm lint && pnpm typecheck && pnpm test
```

## Guidelines

- **Keep files short and focused.** Around 150 lines is a good ceiling. If a component grows, split out a hook or a child component.
- **Pure logic goes in plain `.ts` files** (see `src/components/search/ranking.ts`) so it can be unit-tested without React. Add a test in `test/unit/` for new logic.
- **The engine (`src/engine`) is behavior-critical.** It must never report a domain as available without a registry answer. Changes there need tests and a clear explanation in the PR. UI changes should not touch it.
- **No new features beyond domain search** without discussing it in an issue first. Accounts, favorites and APIs were removed on purpose.
- **No tracking, no third-party scripts.** The privacy policy describes exactly what is processed. If you change what is stored or sent, update `src/app/datenschutz` (and, for operator details, `src/app/impressum`) too.
- **Be polite to registries.** Don't raise default rate limits, and don't add bulk scanning.
- Style: the repo uses ESLint (`pnpm lint`). Use the semantic color tokens from `src/app/globals.css` (`bg-surface`, `text-muted`, …) instead of raw colors.

## Commit and PR style

Small, focused pull requests with a short description of the *why*. Link the issue if there is one. The PR template lists what to check. By contributing you agree that your contribution is licensed under the MIT License.

## Reporting security issues

Please don't open a public issue for vulnerabilities. See [SECURITY.md](SECURITY.md).

## Code of Conduct

Participation is governed by the [Code of Conduct](CODE_OF_CONDUCT.md).
