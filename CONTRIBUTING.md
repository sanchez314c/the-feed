# Contributing

Contributions are welcome. Here's how to do it right.

## Getting Started

1. Fork the repository on GitHub
2. Clone your fork: `git clone https://github.com/your-username/the-feed.git`
3. Create a branch: `git checkout -b feature/your-feature`
4. Install dependencies: `npm install`
5. Copy env: `cp .env.example .env`

## Development Setup

See [docs/INSTALLATION.md](docs/INSTALLATION.md) for full setup instructions including API keys and platform-specific steps.

Quick start:
```bash
npm install
./run-source-linux.sh   # or run-source-mac.sh / run-source-windows.bat
```

## Making Changes

Keep changes focused. One feature or fix per PR.

Before committing:
```bash
npm run type-check   # must pass
npm run lint         # auto-fixes, must pass
npm test             # must pass
```

## Commit Format

Use conventional commits:

```
feat: add Hacker News data source
fix: prevent arXiv duplicate entries
docs: update API reference
chore: update electron to v28.1
refactor: extract retry logic to shared utility
```

Pre-commit hooks run ESLint + Prettier automatically via husky. Don't skip them with `--no-verify`.

## Pull Request Process

1. Update [CHANGELOG.md](CHANGELOG.md) with your change in the `[Unreleased]` section
2. Make sure your PR description explains what changed and why
3. Link any related issues
4. Don't bump the version - maintainers handle releases

## Architecture Rules

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before making structural changes. Key rules:

- Never import Node.js modules in renderer files (`src/components/`, `src/renderer/`, `src/hooks/`, `src/store/`)
- All main-to-renderer data goes through `window.electronAPI` (defined in `src/main/preload.ts`)
- Main process code goes in `src/main/` or `src/services/`, compiled by `tsconfig.main.json`
- Renderer code uses the `@/` path alias, main process does not

## Code Style

- TypeScript everywhere, no `any` unless unavoidable
- Functions under 50 lines
- Files under 800 lines
- No mutation - return new objects
- Handle errors explicitly, no silent swallowing
- Use CSS custom properties (`var(--accent-teal)`) not hardcoded colors in the UI

## Testing

Tests use Jest + jsdom + `@testing-library/react`. Put test files in `tests/`. Coverage is collected from `src/**/*.{ts,tsx}`.

Write tests for:
- New data collection sources (mock axios, test parsing)
- Service logic (database operations, AI processing fallbacks)
- Any bug fix (regression test first)

## Questions?

Open an issue. Don't email directly - GitHub issues keep discussions visible and searchable.
