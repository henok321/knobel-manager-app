# Knobel Manager App

> [!IMPORTANT]
> This repository has moved to [henok321/knobel-manager](https://github.com/henok321/knobel-manager/tree/main/app) and is archived. Development continues in the monorepo.

[![Pipeline](https://github.com/henok321/knobel-manager-app/actions/workflows/pipeline.yml/badge.svg)](https://github.com/henok321/knobel-manager-app/actions/workflows/pipeline.yml)
[![CodeQL](https://github.com/henok321/knobel-manager-app/actions/workflows/github-code-scanning/codeql/badge.svg)](https://github.com/henok321/knobel-manager-app/actions/workflows/github-code-scanning/codeql)
[![CodeFactor](https://www.codefactor.io/repository/github/henok321/knobel-manager-app/badge)](https://www.codefactor.io/repository/github/henok321/knobel-manager-app)

Tournament manager for the dice game "Knobeln" (aka "Schocken"). React 19 + TypeScript + Redux Toolkit + Mantine UI

**Backend service**: [knobel-manager-service](https://github.com/henok321/knobel-manager-service)

## Architecture

```mermaid
graph LR
    Web-App[Web App] -->|Credentials| Auth[Firebase Auth]
    Auth -->|JWT Token| Web-App
    Web-App -->|HTTP API| Backend[Knobel Manager Service]
    Backend -->|Validate token| Auth
```

## Software Stack

- **React 19**: UI framework with modern hooks and concurrent features
- **TypeScript**: Type-safe JavaScript with strict mode enabled
- **Redux Toolkit (RTK Query)**: Server-state management; endpoints and types generated from the backend OpenAPI spec
- **Mantine UI v9**: Component library with built-in theming
- **Firebase v12**: Hosting and authentication with JWT tokens
- **Vite**: Build tool and dev server
- **React Compiler**: Automatic memoization — no manual `React.memo`/`useMemo`/`useCallback`

## Setup

```bash
nvm install && nvm use
npm install -g corepack && corepack enable  # Node 26+ no longer bundles corepack
pnpm install
```

## Development

```bash
pnpm local         # Dev server, /api → localhost:8080 (requires a local backend)
pnpm local:remote  # Dev server, /api → the deployed API (VITE_API_URL)
```

## Build & Deploy

```bash
pnpm build   # Production build
pnpm deploy  # Build + Firebase deploy
```

## Code Quality

```bash
pnpm fix    # Auto-fix linting and formatting (runs on pre-commit)
pnpm check  # tsc + biome + i18next checks (status, lint, extract --ci)
pnpm test   # Run tests
pnpm knip   # Check for unused files/dependencies
```

## Translations

The default locale is `en`. The config `src/i18n/i18next.d.ts` enforces type safety for the default locale as a single
source of truth. Other locales are checked with `i18next-cli status`.

```bash
pnpm exec i18next-cli extract                      # Apply drift (sort, remove unused)
pnpm exec i18next-cli status de --hide-translated  # Show missing keys per namespace
```

## Maintenance

```bash
pnpm up -i                          # Update dependencies interactively
pnpm dlx npm-check-updates -u -i   # Alternative updater
pnpm clean                          # Remove node_modules and dist
```

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
