# CLAUDE.md

## Repository Overview

This repository (`adamsoapv1/logo`) hosts static assets for the **Soap Test Token (SOAPTST)**. It serves a token logo image and metadata JSON via GitHub Pages at `https://adamsoapv1.github.io/logo/`.

## Repository Structure

```
logo/
├── Soap.png         # Token logo (1024x1024 PNG, RGBA)
├── metadata.json    # Token metadata (name, symbol, description, image URL)
└── CLAUDE.md        # This file
```

## Files

- **`Soap.png`** — The token's logo image. 1024x1024 pixels, 8-bit RGBA PNG. Referenced by `metadata.json` and served publicly via GitHub Pages.
- **`metadata.json`** — Token metadata following a standard token metadata schema. Contains `name`, `symbol`, `description`, and `image` fields pointing to the hosted logo URL.

## Development Workflow

This is a static asset repository with no build steps, no dependencies, and no tests. Changes are made by directly editing or replacing the files and committing to the `master` branch.

### Making Changes

- **Updating the logo**: Replace `Soap.png` with a new image. Keep it as a 1024x1024 PNG with RGBA color for consistency.
- **Updating metadata**: Edit `metadata.json` directly. Maintain valid JSON format.
- **Adding new assets**: Place files in the repository root. Update `metadata.json` if the new files should be referenced.

### Deployment

Assets are served automatically via GitHub Pages from the `master` branch at the base URL `https://adamsoapv1.github.io/logo/`.

## Key Conventions

- The `image` field in `metadata.json` must be an absolute URL pointing to the GitHub Pages-hosted file (e.g., `https://adamsoapv1.github.io/logo/Soap.png`).
- The default branch is `master` (not `main`).
- There is no CI/CD pipeline, linter, or test suite.
