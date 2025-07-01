# Deployment

AIFEED is a desktop app distributed as platform-specific installers. There's no server to deploy. This document covers building release binaries and distributing them.

## Release Checklist

Before cutting a release:

- [ ] Update version in `package.json`
- [ ] Update `CHANGELOG.md` with the new version entry and date
- [ ] Verify all API keys in `.env.example` are current
- [ ] Run `npm run type-check` to ensure no TypeScript errors
- [ ] Run `npm test` to ensure tests pass
- [ ] Run `npm run lint` to ensure no lint errors
- [ ] Test on at least one platform in production mode (`npm start`)

## Building Release Binaries

From the project root:

```bash
# Full multi-platform build
./scripts/compile-build-dist.sh

# Or individual platforms
npm run dist:mac
npm run dist:win
npm run dist:linux
```

Output lands in `dist/`. See `docs/BUILD_COMPILE.md` for detailed build options.

## macOS Distribution

The build produces:
- `AIFEED-x.x.x.dmg` (Intel)
- `AIFEED-x.x.x-arm64.dmg` (Apple Silicon)
- Matching `.zip` portables for both

**Gatekeeper**: The current build config has `hardenedRuntime: false` and no code signing identity. Users on macOS Ventura+ will need to right-click > Open on first launch to bypass Gatekeeper for unsigned builds.

For signed distribution: set `hardenedRuntime: true` in the `mac` section of `package.json`, add your Developer ID in the `identity` field, and run `notarytool` after building.

## Windows Distribution

The build produces:
- `AIFEED Setup x.x.x.exe` (NSIS, user-level install)
- `AIFEED Setup x.x.x.msi` (MSI, machine-level install)
- `AIFEED-x.x.x-win.zip` (portable, no install)

Both x64 and ia32 architectures are built. The NSIS installer allows users to choose the installation directory and creates desktop + Start Menu shortcuts.

## Linux Distribution

The build produces:
- `AIFEED-x.x.x.AppImage` (runs on most distros, x64 only)

For maximum compatibility, distribute the AppImage. Users run `chmod +x AIFEED-x.x.x.AppImage && ./AIFEED-x.x.x.AppImage`.

The `deb` and `rpm` targets are defined in the build config but require native build tools on the target platform.

## Auto-Updates

`electron-updater` is configured in `src/main/main.ts` and runs in production (`!isDev`). It checks for updates automatically on launch and shows notifications via the `updater:update-available` and `updater:update-downloaded` IPC channels.

Currently `publish: null` in `package.json` disables auto-update server publication. To enable auto-updates, configure a publish target (GitHub Releases, S3, or a generic server) in the `publish` field.

## GitHub Releases

To distribute via GitHub Releases:

1. Tag the release: `git tag v0.0.3 && git push origin v0.0.3`
2. Build binaries: `./scripts/compile-build-dist.sh`
3. Create a GitHub Release and attach the files from `dist/`

To enable auto-updates via GitHub:
```json
"publish": {
  "provider": "github",
  "owner": "sanchez314c",
  "repo": "the-feed"
}
```

Then set `GH_TOKEN` in the build environment.

## Environment for Production Builds

Production builds do not read `.env` from the project directory. The `.env` file is for development only. Users who install the app need to configure their API keys through the Settings screen (not yet implemented) or by setting environment variables before launching.

For now, users clone the repo, add their keys to `.env`, and build from source for a personal installation.
