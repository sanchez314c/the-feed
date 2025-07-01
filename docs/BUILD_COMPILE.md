# Build and Compile

## Overview

AIFEED uses a two-step build process:

1. Vite compiles the React renderer to `build/renderer/`
2. TypeScript compiles the Electron main process to `build/main/`

Then `electron-builder` packages both into platform-specific installers.

## Build Commands

```bash
# Build renderer + main process (no packaging)
npm run build

# Build renderer only
npm run build:renderer

# Build main process only
npm run build:main

# Package for current platform
npm run dist:current

# Package for all platforms
npm run dist

# Package macOS only (DMG + ZIP, x64 + arm64)
npm run dist:mac

# Package Windows only (NSIS + MSI + ZIP, x64 + ia32)
npm run dist:win

# Package Windows MSI only
npm run dist:win:msi

# Package Linux only (AppImage, x64)
npm run dist:linux
```

## Build Script

The `scripts/compile-build-dist.sh` script handles a complete clean build with options:

```bash
# Full build for all platforms
./scripts/compile-build-dist.sh

# Windows only
./scripts/compile-build-dist.sh --platform win

# macOS only
./scripts/compile-build-dist.sh --platform mac

# Linux only
./scripts/compile-build-dist.sh --platform linux

# Quick build for current platform
./scripts/compile-build-dist.sh --quick

# Skip cleaning (faster for rebuilds)
./scripts/compile-build-dist.sh --no-clean
```

The script cleans `dist/`, `build/`, `out/`, and `node_modules/.cache/`, then runs `npm install`, `npm run build`, and the appropriate `dist:*` command.

## Output Structure

After `npm run dist`, binaries land in `dist/`:

```
dist/
├── AIFEED-0.0.3.dmg              # macOS Intel installer
├── AIFEED-0.0.3-arm64.dmg        # macOS ARM installer
├── AIFEED-0.0.3-mac.zip          # macOS Intel portable
├── AIFEED-0.0.3-arm64-mac.zip    # macOS ARM portable
├── AIFEED Setup 0.0.3.exe         # Windows NSIS installer
├── AIFEED Setup 0.0.3.msi         # Windows MSI installer
├── AIFEED-0.0.3-win.zip           # Windows portable
├── AIFEED-0.0.3.AppImage          # Linux AppImage
├── mac/                           # macOS app bundle
├── mac-arm64/                     # macOS ARM app bundle
├── win-unpacked/                  # Windows unpacked
├── linux-unpacked/                # Linux unpacked
└── *.yml                          # Auto-update manifests
```

## Platform Requirements

### Building macOS Installers

Must be run on macOS. Requires Xcode command line tools.

For notarized builds (optional): requires an Apple Developer account and code signing certificate. The current config has `hardenedRuntime: false` and `identity: null` for unsigned local builds.

### Building Windows Installers

Can be built on macOS or Linux with Wine, or natively on Windows.

With Wine installed, the build script detects it and uses it for better Windows installer compatibility.

The MSI `upgradeCode` in `package.json` is `A1B2C3D4-E5F6-G7H8-I9J0-K1L2M3N4O5P6` and should be changed if you fork this project.

### Building Linux Packages

Built on Linux. The AppImage is self-contained and runs on most distributions.

`.deb` packages require: `libgtk-3-0`, `libnotify4`, `libnss3`, `libxss1`, `libxtst6`, `xdg-utils`, `libatspi2.0-0`, `libuuid1`, `libsecret-1-0`

`.rpm` packages require: `gtk3`, `libnotify`, `nss`, `libXScrnSaver`, `libXtst`, `xdg-utils`, `at-spi2-core`, `libuuid`, `libsecret`

## TypeScript Configs

**tsconfig.json** (renderer, used by Vite):
- `target: "esnext"`, `module: "esnext"`
- JSX: `"react-jsx"`
- Path alias: `@/` maps to `src/`
- Excludes: `src/main/**`

**tsconfig.main.json** (main process):
- `target: "es2020"`, `module: "commonjs"`
- Compiles `src/main/**` and `src/services/**` and `src/types/**` and `src/utils/**`
- Output: `build/main/`

## Vite Config

```
root: src/renderer
build.outDir: ../../build/renderer
server.port: 53733
resolve.alias: @/ → src/
```

## Resources Required for Packaging

The `resources/` directory needs these files for a complete build:

- `resources/icons/icon.png` - Used for Linux AppImage (256x256 minimum)
- `resources/icon.icns` - macOS icon (required for macOS builds)
- `resources/icon.ico` - Windows icon (required for Windows builds)
- `resources/entitlements.mac.plist` - macOS entitlements

The `.icns` and `.ico` files are not in the repository. Generate them from `resources/icons/icon.png`:

```bash
# macOS .icns (requires iconutil on macOS)
mkdir icon.iconset
sips -z 1024 1024 icon.png --out icon.iconset/icon_1024x1024.png
iconutil -c icns icon.iconset

# Windows .ico (requires ImageMagick)
convert icon.png -resize 256x256 icon.ico
```

## Electron App ID

App ID: `com.aifeed.app`

Product name: `AIFEED`

Version: managed in `package.json`. The `electron-updater` auto-update system reads from auto-update YAML files in `dist/`.
