<p align="center">
  <a href="https://charles2ke.github.io/heal/"><img src="assets/icon.svg" alt="Heal" width="88" height="88"></a>
</p>

<h1 align="center">Heal</h1>

<p align="center">
  Heal the world, make it a better place, for you and me and the entire human race.
</p>

<p align="center">
  <a href="https://charles2ke.github.io/heal/"><strong>Open Heal at charles2ke.github.io/heal</strong></a>
  ·
  <a href="#use-it-as-an-app-and-offline">Install it</a>
  ·
  <a href="#run-it-locally">Run it locally</a>
</p>

<p align="center">
  <a href="https://github.com/charles2ke/heal/actions/workflows/ci.yml"><img src="https://github.com/charles2ke/heal/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-AGPL--3.0-0f766e" alt="Licence: GNU AGPL v3.0"></a>
</p>

<p align="center">
  <a href="https://charles2ke.github.io/heal/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/images/home-dark.png">
      <img src="docs/images/home-light.png" alt="Heal's home page in a browser window and on a phone: how you feel today, today's act of kindness, your pledges, and where to start">
    </picture>
  </a>
</p>

Heal turns that mission into small, steady, private actions, in four feature sets:

| Feature set | Page | What you can do |
|---|---|---|
| **[For you](https://charles2ke.github.io/heal/you.html)** | `you.html` | Check in with your mood each day (or fill in a day you missed this week) and note three good things. Follow a guided breathing exercise, with four patterns and an optional timer, or ground yourself with the 5-4-3-2-1 exercise, one sense at a time. Play soothing sounds (rain, ocean waves, wind or a gentle hum), made in your browser so they work offline, with a volume control and a sleep timer. Low days point you to free support. |
| **[For each other](https://charles2ke.github.io/heal/together.html)** | `together.html` | Get an act-of-kindness idea each day and share it with a friend, log your own kind acts and keep a streak going. |
| **[For everyone](https://charles2ke.github.io/heal/world.html)** | `world.html` | Browse practical actions for the 17 UN Global Goals, search and filter them, pledge the ones you'll do or make a pledge in your own words, and mark them done. |
| **[Your impact](https://charles2ke.github.io/heal/impact.html)** | `impact.html` | See what your small steps add up to, with your streaks, and how your mood has changed over the last 30 days, including how it compares on days you're kind or note good things. Look back at any day or month on a calendar. Export your data or a spreadsheet copy, import a file to combine with or replace what's there, or delete it all. |

<table>
  <tr>
    <td align="center" width="25%">
      <a href="https://charles2ke.github.io/heal/you.html">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="docs/images/you-dark.png">
          <img src="docs/images/you-light.png" alt="For you on a phone: the daily check-in, with moods from Struggling to Great and a note" width="180">
        </picture>
      </a>
      <br><strong>For you</strong>
    </td>
    <td align="center" width="25%">
      <a href="https://charles2ke.github.io/heal/together.html">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="docs/images/together-dark.png">
          <img src="docs/images/together-light.png" alt="For each other on a phone: today's act of kindness, and a box to log your own" width="180">
        </picture>
      </a>
      <br><strong>For each other</strong>
    </td>
    <td align="center" width="25%">
      <a href="https://charles2ke.github.io/heal/world.html">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="docs/images/world-dark.png">
          <img src="docs/images/world-light.png" alt="For everyone on a phone: pledges for the UN Global Goals, one ticked off as done" width="180">
        </picture>
      </a>
      <br><strong>For everyone</strong>
    </td>
    <td align="center" width="25%">
      <a href="https://charles2ke.github.io/heal/impact.html">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="docs/images/impact-dark.png">
          <img src="docs/images/impact-light.png" alt="Your impact on a phone: days checked in, check-in streak and average mood this week" width="180">
        </picture>
      </a>
      <br><strong>Your impact</strong>
    </td>
  </tr>
</table>

## Privacy

Heal has no accounts, no analytics and no tracking. Saved entries stay in your browser's local storage, and you can export or delete them at any time from **Your impact**. Action-search text and filters appear in the URL: they can be shared in the link and sent to GitHub Pages when the page is reloaded or the link is opened. Sharing a kindness idea only passes the idea and a link to Heal to your device's share menu, or copies them, when you ask.

Heal is a self-care companion, not a medical or crisis service. If you or someone else is in immediate danger, call your local emergency number.

## Use it as an app, and offline

Heal can be installed from the browser, on a phone or a computer: open [charles2ke.github.io/heal](https://charles2ke.github.io/heal/), then use the **Install Heal** button on the home page where the browser offers one, or **Install** / **Add to Home Screen** in the browser's menu. After your first visit, a service worker (`sw.js`) keeps a copy of Heal in the browser, so every page works offline; the home page says when it's ready. It caches Heal's own files and does not access saved entries, but forwards page requests, including their query strings, to the network when online.

On an iPhone or iPad, and for web apps added from Safari on a Mac, the installed app keeps its own data, separate from the browser's. To bring your data across, export it from **Your impact** in the browser and import it in the app.

## Use it on more than one device

Your saved entries don't sync by themselves. To bring two devices together, export your data on one and import it on the other, choosing **Combine with my data**. Heal keeps everything that's already there and adds what's new, without duplicates and within Heal's usual limits, such as three good things a day. If both devices have a check-in for the same day, the one already there is kept. The spreadsheet (CSV) export is for reading or charting, and can't be imported.

## Run it locally

Heal is a static site with no build step. Serve the folder over HTTP (browsers won't load its JavaScript modules from `file://`):

```sh
npm start   # needs Python 3; serves http://127.0.0.1:4173
```

## Test it

Development tools require Node.js 22.18 or later in the 22.x series, or Node.js 24 or later.

```sh
npm ci
npx playwright install chromium   # first time only
npm run lint                      # lint the code
npm test                          # unit tests (Node's built-in test runner)
npm run test:e2e                  # Playwright tests on desktop Chrome and Pixel 7
```

The Playwright run starts its own server and saves full-page screenshots of every page, in light and dark themes, to `screenshots/`. On each pull request and push to `main`, CI lints the code, runs `npm audit --audit-level=high` and both test suites, and on pull requests comments with links to the screenshots and the Playwright report.

## Change it

After adding, removing or changing a page, `manifest.webmanifest` or anything under `assets/`, update the service worker's list of files and its version, so browsers fetch the new copy:

```sh
npm run sw:version
```

The unit tests fail if you forget. If you change `assets/icon.svg`, run `npm run icons` to redraw the app icons in `assets/icons/`, then `npm run sw:version`.

If you change how a page looks, retake the pictures in this README, in `docs/images/`:

```sh
npm run readme:screenshots
```

GitHub Pages publishes Heal from the `main` branch, at [charles2ke.github.io/heal](https://charles2ke.github.io/heal/), so changes go live soon after they're merged.

## How it's built

- **Architecture.** A static progressive web app: five HTML pages, plain CSS and JavaScript modules under `assets/`, a web app manifest and a service worker (`sw.js`). No build step, no backend, no accounts, no analytics and no third-party scripts. Each page sets a Content Security Policy that only allows Heal's own files. Saved entries live in the browser's local storage and can be exported or imported. Action-search text and filters are in the URL and can be sent to GitHub Pages when the page is reloaded or the link is opened.
- **Deployment.** GitHub Pages publishes the `main` branch as-is. There's no deploy workflow, staging site or rollback tooling: to roll back, revert the commit on `main`. Browsers pick up a new version when `sw.js` changes (`npm run sw:version`).
- **Environment and secrets.** None. Heal needs no environment variables, API keys or server configuration, and the repository should never contain any. CI uses only GitHub's built-in token, with read-only contents permission and pull-request write access limited to the job that posts the screenshot comment.

### Operations and release checklist

| Area | Status |
|---|---|
| CI | `.github/workflows/ci.yml` runs `npm run lint`, `npm audit --audit-level=high`, unit tests and Playwright tests on pull requests and pushes to `main`. Check the badge above or the Actions tab for the current result; it isn't guaranteed green. |
| Dependency updates | Dependabot (`.github/dependabot.yml`) checks npm packages and GitHub Actions weekly and opens update pull requests. Actions in CI are pinned to commit SHAs. npm packages (`@playwright/test`, `eslint`) are development-only; nothing from npm is shipped to the site. |
| Code scanning | GitHub's default CodeQL setup runs on the repository. Its alerts couldn't be read for this checklist, so no claim is made that there are none; maintainers should check the Security tab. |
| Vulnerability reports | See [SECURITY.md](SECURITY.md). |
| Releases and changelog | No release has been tagged yet; `main` is the live version and `package.json` is at `0.1.0`. Notable changes go under **Unreleased** in [CHANGELOG.md](CHANGELOG.md); see [Release a version](#release-a-version). |
| Contributing | See [CONTRIBUTING.md](CONTRIBUTING.md). |
| Monitoring, logging, alerting, backups | N/A: there's no server and Heal collects no telemetry. Users back up their own data with **Export**. |
| Database, migrations, secrets rotation | N/A: no backend, database or secrets. |
| Authentication, rate limiting | N/A: no accounts or APIs. |
| Input validation | Saved entries stay in the browser and user input is shown with text, not HTML. Action-search text also appears in the URL, as described under [Privacy](#privacy). Imports must be valid JSON with a Heal app identifier, supported version and data object; invalid envelopes are rejected without changing existing data. Collections that are missing or not arrays are treated as empty, and invalid entries in arrays are dropped. Replace overwrites existing data with the normalized import, which may be empty; non-array collections are not counted as skipped entries (see `parseImport` in `assets/js/impact.js`). The Content Security Policy blocks inline and third-party scripts as a second line of defence. |
| Secrets in the repository | No secrets are needed or expected. The full git history hasn't been scanned for this checklist; turning on secret scanning (below) is the way to check it. |
| Timeouts, retries, graceful shutdown | N/A: there's no server process or outgoing API call. The service worker serves cached files when the network is unavailable. |
| Load, availability, environments | Static files served by GitHub Pages, so load and availability depend on GitHub Pages; Heal has no service-level agreement of its own. There's no separate staging or production stage: `main` is the live site, and pull requests are checked by CI and their screenshots before merging. |

### Release a version

Releases are optional snapshots: the site always serves `main`. To cut one, using [semantic versioning](https://semver.org/) starting from `0.1.0`:

1. On a branch, set the version with `npm version <version> --no-git-tag-version` (for the first release, `package.json` already says `0.1.0`).
2. In `CHANGELOG.md`, rename **Unreleased** to `[<version>] - YYYY-MM-DD` and add a new empty **Unreleased** section above it.
3. Run `npm run sw:version` if any page, `manifest.webmanifest` or asset changed, open a pull request and merge it once CI passes.
4. Tag the merge commit on `main` and publish a GitHub release with the changelog entry:

   ```sh
   git tag -a v<version> -m "Heal <version>"
   git push origin v<version>
   gh release create v<version> --title "Heal <version>" --notes-file <notes>
   ```

Still to confirm in the repository and Pages settings (not verifiable from the code):

- Private vulnerability reporting is turned on (**Settings → Code security**).
- Dependabot alerts and security updates are turned on, and CodeQL alerts are reviewed.
- Branch protection on `main` requires the CI checks and a review before merging.
- GitHub Pages is set to deploy from `main` with **Enforce HTTPS** on.
- Secret scanning and push protection are turned on, where available.

## Licence

[GNU AGPL v3.0](LICENSE)
