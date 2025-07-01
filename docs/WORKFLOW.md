# Development Workflow

## Branching

- `main` - stable, release-ready code
- Feature branches: `feature/your-feature-name`
- Bug fixes: `fix/description`
- Always branch from `main`

## Making Changes

1. Create a branch: `git checkout -b feature/my-feature`
2. Make your changes
3. Test: `npm test`
4. Lint: `npm run lint`
5. Type check: `npm run type-check`
6. Commit: `git commit -m "feat: add my feature"`
7. Push and open a PR

## Commit Format

Conventional commits:

```
feat: add GitHub repository source
fix: correct arXiv category filter
chore: update electron to v28
docs: update API reference
refactor: extract HTTP client to shared utility
test: add unit tests for dataCollector
```

## Pre-commit Hooks

`husky` + `lint-staged` run automatically on `git commit`. They run ESLint and Prettier on all staged `.ts` and `.tsx` files. The commit will fail if lint or format errors are found.

To skip in emergencies (not recommended): `git commit --no-verify`

## Running Locally

```bash
# Full dev with hot reload
npm run dev

# Or two terminals for more control
npm run dev:renderer   # Terminal 1
npm run dev:main       # Terminal 2 (after Vite ready)
```

## Testing

```bash
npm test               # Run all tests
npm run test:watch     # Watch mode, runs on file change
npm run test:coverage  # Coverage report in coverage/
```

Tests use Jest + jsdom + `@testing-library/react`. Coverage collected from `src/**/*.{ts,tsx}`.

## Code Review

All PRs require:
- Passing CI (lint, type-check, tests)
- Review from at least one maintainer
- CHANGELOG.md updated with the change
- No new TODO/FIXME comments without a tracking issue

## Releasing

1. Update version in `package.json`
2. Add release entry to `CHANGELOG.md`
3. Commit: `git commit -m "chore: release v0.0.4"`
4. Tag: `git tag v0.0.4`
5. Push: `git push origin main --tags`
6. Build: `./scripts/compile-build-dist.sh`
7. Attach binaries to the GitHub Release

## Build Verification

Before tagging a release, verify the production build works:

```bash
npm run build
npm start    # Should open the app without dev tools
```

Check that:
- The app launches without errors
- Data refresh works
- Links open in the system browser
- Window controls (minimize/maximize/close) work

## CI/CD

No automated CI pipeline is currently configured. GitHub Actions can be added at `.github/workflows/`. Suggested checks: lint, type-check, test.

## Dependency Updates

Check for outdated packages: `npm outdated`

Update with care. Electron major version updates often require changes to build config and launch flags. Test thoroughly on all platforms after updating Electron.
