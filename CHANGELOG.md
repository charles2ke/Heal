# Changelog

Notable changes to Heal are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). `main` is published continuously to [charles2ke.github.io/heal](https://charles2ke.github.io/heal/). The existing `v1.0` release predates this changelog and its tagged `package.json` says `0.1.0`; later changes are listed under **Unreleased** until released. See [Release a version](README.md#release-a-version).

## Unreleased

### Added

- `SECURITY.md` with private vulnerability reporting instructions, replacing the template.
- `CONTRIBUTING.md` and this changelog.
- Architecture, deployment, configuration and operations notes in the README.
- CI runs `npm run lint` and `npm audit --audit-level=high`; Dependabot checks npm packages and GitHub Actions weekly; CI actions are pinned to commit SHAs.

### Changed

- Contributor tools require Node.js 22.18 or later in the 22.x series, or Node.js 24 or later. Install dependencies and Chromium before generating icons or README screenshots, and reinstall Chromium after Playwright updates.
- Contributor instructions cover manifest changes when regenerating the service worker and explain where fork pull requests can download test artifacts.

## [v1.0] - 2027-01-01

This release predates this changelog; see the release notes and commit history for detail.

### Already in Heal

- **For you:** daily mood check-in (including missed days this week), three good things, guided breathing, 5-4-3-2-1 grounding, and soothing sounds generated in the browser with a sleep timer.
- **For each other:** a daily act-of-kindness idea to share, a kind-acts log and streak.
- **For everyone:** actions for the 17 UN Global Goals, with search, filters, custom pledges and completion.
- **Your impact:** totals, streaks, 30-day mood trends, a calendar, JSON and CSV export, import (combine or replace) and delete all.
- Installable PWA with offline support via a service worker, light and dark themes.
