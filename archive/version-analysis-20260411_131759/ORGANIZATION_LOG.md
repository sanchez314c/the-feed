# The Feed - Organization Log

**Date:** 2026-01-10
**Operation:** Version Consolidation

---

## Summary

| Metric | Value |
|--------|-------|
| Distinct programs | 1 |
| Total versions | 3 |
| Duplicates archived | 3 |
| Empty scaffolds deleted | 2 |
| Naming format | the-feed_v0.0.X |

---

## Final Structure

```
the-feed/
├── the-feed_v0.0.1/     (180 KB - Python, May 2025)
├── the-feed_v0.0.2/     (1.1 GB - Electron v1, Aug 2025)
├── the-feed_v0.0.3/     (2.1 GB - Electron v2, Sep 2025)
│
├── archive/
│   └── duplicates_20260110_221712/
│
└── .version-analysis/
    └── ORGANIZATION_LOG.md
```

---

## Version Details

| Version | Original Name | Size | Tech Stack | Date | Description |
|---------|---------------|------|------------|------|-------------|
| v0.0.1 | TheFeed0 | 180 KB | Python | May 2025 | Original Python implementation |
| v0.0.2 | theFEED_02 | 1.1 GB | Electron | Aug 2025 | First Electron rewrite |
| v0.0.3 | theFEED_00 | 2.1 GB | Electron/Vite | Sep 2025 | Latest with TypeScript |

---

## MD5 Fingerprint Analysis

### README.md Groups
| MD5 Hash | Locations |
|----------|-----------|
| e4b8460759f8 | TheFeed0, the.Feed_01 (v0.0.1 + duplicate) |
| 6ceef9238627 | theFEED_02, TheFeed-v1.0.0 (v0.0.2 + duplicate) |
| 747af0f0f8de | theFEED_00 (v0.0.3) |

### package.json Groups
| MD5 Hash | Locations |
|----------|-----------|
| dda663ad0779 | theFEED_02, TheFeed-v1.0.0 (v0.0.2 + duplicate) |
| bd273b022fde | theFEED_00, TheFeed3/the.FEED2/theFEED (v0.0.3 + duplicate) |

### Source Code (app.py - Python)
| MD5 Hash | Locations |
|----------|-----------|
| a3660e6dd54e | TheFeed0, the.Feed_01 (IDENTICAL) |

### Source Code (vite.config.ts - Electron)
| MD5 Hash | Locations |
|----------|-----------|
| 9a11db701fc3 | theFEED_00, TheFeed3/the.FEED2/theFEED (IDENTICAL) |

---

## Archived Contents

Location: `archive/duplicates_20260110_221712/`

| Directory | Reason | Size |
|-----------|--------|------|
| the.Feed_01_duplicate | Identical to TheFeed0 (v0.0.1) | 180 KB |
| TheFeed-v1.0.0_duplicate | Identical to theFEED_02 (v0.0.2) | 1.1 GB |
| TheFeed3_duplicate | Nested copy of theFEED_00 (v0.0.3) | 2.1 GB |

## Deleted (Empty Scaffolds)

| Directory | Reason |
|-----------|--------|
| the.FEED2_00 | Empty directory structure (0 files) |
| theFEED2_03 | Empty directory structure (0 files) |

---

## Architecture Evolution

```
v0.0.1 (Python)         → Original Flask/Python implementation (May 2025)
         ↓
v0.0.2 (Electron v1)    → First Electron rewrite (Aug 2025)
         ↓
v0.0.3 (Electron/Vite)  → TypeScript with Vite build system (Sep 2025)
```

---

## Tech Stack by Version

### v0.0.1 (Python)
- **Framework**: Flask/Python
- **Files**: app.py, data_collector.py, data_manager.py
- **Config**: config.yaml

### v0.0.2 (Electron v1)
- **Framework**: Electron
- **Build**: compile-build-dist.sh
- **Features**: Initial desktop app

### v0.0.3 (Electron/Vite)
- **Framework**: Electron with Vite
- **Language**: TypeScript
- **Config**: vite.config.ts, tsconfig.json
- **Features**: Modern build pipeline, enhanced UI

---

## Rollback Instructions

```bash
BASE="/media/mpRAID/Development/Projects/the-feed"
ARCHIVE="$BASE/archive/duplicates_20260110_221712"

# Restore original names
mv "$BASE/the-feed_v0.0.1" "$BASE/TheFeed0"
mv "$BASE/the-feed_v0.0.2" "$BASE/theFEED_02"
mv "$BASE/the-feed_v0.0.3" "$BASE/theFEED_00"

# Restore duplicates
mv "$ARCHIVE/the.Feed_01_duplicate" "$BASE/the.Feed_01"
mv "$ARCHIVE/TheFeed-v1.0.0_duplicate" "$BASE/TheFeed-v1.0.0"
mv "$ARCHIVE/TheFeed3_duplicate" "$BASE/TheFeed3"

# Recreate empty scaffolds (if needed)
mkdir -p "$BASE/the.FEED2_00/src" "$BASE/theFEED2_03/src"
```

---

**END OF LINE.**
