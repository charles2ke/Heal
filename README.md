
[![Sponsor](https://img.shields.io/badge/Sponsor-charles2ke-ea4aaa?logo=githubsponsors)](https://github.com/sponsors/charles2ke)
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
| **[For you](https://charles2ke.github.io/heal/you.html)** | `you.html` | Check in with your mood each day (or fill in a day you missed this week) and note three good things, with how you slept if you like. After a low check-in, Heal suggests something small to try, says why, and lets you hide it. Take a short guided session, including a one-tap calm-down and a bedtime wind-down. Follow a guided breathing exercise, with four patterns and an optional timer, or ground yourself with the 5-4-3-2-1 exercise, one sense at a time. Play soothing sounds (rain, ocean waves, wind or a gentle hum), made in your browser so they work offline, with a volume control and a sleep timer. Set an optional daily reminder. Low days point you to free support, for the country you choose. |
| **[For each other](https://charles2ke.github.io/heal/together.html)** | `together.html` | Get an act-of-kindness idea each day and share it with a friend, log your own kind acts and keep a streak going. |
| **[For everyone](https://charles2ke.github.io/heal/world.html)** | `world.html` | Browse practical actions for the 17 UN Global Goals, search and filter them, pledge the ones you'll do or make a pledge in your own words, and mark them done. |
| **[Your impact](https://charles2ke.github.io/heal/impact.html)** | `impact.html` | See what your small steps add up to, with your streaks, and how your mood has changed over the last 30 days, 90 days or 12 months, including how it compares on days you're kind, note good things or sleep well. See this month beside the last. Look back at any day or month on a calendar, or search everything you've written. Export your data, an encrypted backup or a spreadsheet copy, import a file to combine with or replace what's there, or delete it all. |

The home page also has gentle programmes (7 days of kindness and 14 days of gratitude, where a missed day never sets you back) and options for text size, movement and contrast.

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

Averages and comparisons need at least 3 entries. With fewer, the trend, monthly comparison and sleep views say so instead of showing a number. They show what you recorded, not what caused it, and aren't medical advice.

### Encrypted backups

**Export my data** and the spreadsheet are plain files: anyone who opens them can read your moods, sleep and notes. **Export an encrypted backup** protects the same data with a passphrase of at least 12 characters, using the browser's own Web Crypto (AES-256-GCM, with a key made from the passphrase by PBKDF2-SHA-256 with 600,000 rounds). Heal never saves the passphrase, so if you forget it, nobody can open the backup.

### Reminders

Reminders are off until you turn them on, in **For you**, and are turned off in the same place. There are two kinds, each with a limit that comes from Heal having no server:

- **Heal's own notification** never appears on a day you've already checked in, but only works while Heal is open, even in the background. Phones often pause apps in the background, so it may not appear there.
- **A calendar file** adds a daily event to your own calendar app, which works whether or not Heal is open. Your calendar can't see your check-ins, so it reminds you every day, and you stop it by deleting the event there.

### Support by country

Heal never guesses where you are: you choose a country, and the choice stays in your browser. The list is in `assets/js/data/support.js`, and a scheduled workflow opens an issue every six months to ask for a review. For the current list, numbers were compared with published listings but **not yet checked on each helpline's own website**, and Heal says so beside them. Corrections are very welcome.

## Use it as an app, and offline

Heal can be installed from the browser, on a phone or a computer: open [charles2ke.github.io/heal](https://charles2ke.github.io/heal/), then use the **Install Heal** button on the home page where the browser offers one, or **Install** / **Add to Home Screen** in the browser's menu. After your first visit, a service worker (`sw.js`) keeps a copy of Heal in the browser, so every page works offline; the home page says when it's ready. It caches Heal's own files and does not access saved entries, but forwards page requests, including their query strings, to the network when online.

On an iPhone or iPad, and for web apps added from Safari on a Mac, the installed app keeps its own data, separate from the browser's. To bring your data across, export it from **Your impact** in the browser and import it in the app.

## Use it on more than one device

Your saved entries don't sync by themselves. To bring two devices together, export your data on one and import it on the other, choosing **Combine with my data**. Heal keeps everything that's already there and adds what's new, without duplicates and within Heal's usual limits, such as three good things a day. If both devices have a check-in for the same day, the one already there is kept, and the same goes for a night's sleep. Your settings there are kept too, and the file only fills in ones you haven't changed: your country, display options and any programmes you haven't started. Combining never turns a reminder on. **Replace my data** takes everything from the file, settings included. The spreadsheet (CSV) export is for reading or charting, and can't be imported.

## Run it locally

Heal is a static site with no build step. Serve the folder over HTTP (browsers won't load its JavaScript modules from `file://`):

```sh
npm start   # needs Python 3; serves http://127.0.0.1:4173
```

## Test it

Development tools require Node.js 22.18 or later in the 22.x series, or Node.js 24 or later.

```sh
npm ci
npx playwright install chromium   # first time and after Playwright updates
npm run lint                      # lint the code
npm test                          # unit tests (Node's built-in test runner)
npm run test:e2e                  # Playwright tests on desktop Chrome and Pixel 7
```

The Playwright run starts its own server and saves full-page screenshots of every page, in light and dark themes, to `screenshots/`. On each pull request and push to `main`, CI lints the code, runs `npm audit --audit-level=high` and both test suites. For same-repository pull requests, CI comments with links to the screenshots and the Playwright report. For fork pull requests, that comment job is skipped; download the artifacts from the workflow run in the Actions tab instead.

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
| Releases and changelog | `v1.0` is an existing release; its tagged `package.json` says `0.1.0`. `main` is the live version. Notable changes go under **Unreleased** in [CHANGELOG.md](CHANGELOG.md); see [Release a version](#release-a-version). |
| Contributing | See [CONTRIBUTING.md](CONTRIBUTING.md). |
| Monitoring, logging, alerting, backups | N/A: there's no server and Heal collects no telemetry. Users back up their own data with **Export**. |
| Database, migrations, secrets rotation | N/A: no backend, database or secrets. |
| Authentication, rate limiting | N/A: no accounts or APIs. |
| Input validation | Saved entries stay in the browser and user input is shown with text, not HTML. Action-search text also appears in the URL, as described under [Privacy](#privacy). Imports must be valid JSON with a Heal app identifier, supported version and data object; invalid envelopes are rejected without changing existing data. Collections that are missing or not arrays are treated as empty, and invalid entries in arrays are dropped. Replace overwrites existing data with the normalized import, which may be empty; non-array collections are not counted as skipped entries (see `parseImport` in `assets/js/impact.js`). The Content Security Policy blocks inline and third-party scripts as a second line of defence. |
| Secrets in the repository | No secrets are needed or expected. The full git history hasn't been scanned for this checklist; turning on secret scanning (below) is the way to check it. |
| Timeouts, retries, graceful shutdown | There's no application server process. The service worker tries the network first and falls back to a cached file when the fetch rejects. It has no application-level timeout or retry; a stalled request can wait, and an HTTP error response is not a cache fallback. |
| Load, availability, environments | Static files served by GitHub Pages, so load and availability depend on GitHub Pages; Heal has no service-level agreement of its own. There's no separate staging or production stage: `main` is the live site, and pull requests are checked by CI and their screenshots before merging. |

### Release a version

Releases are optional snapshots: the site always serves `main`. The existing `v1.0` tag predates this process and does not match the `0.1.0` package version at that tag. Before choosing a new [semantic version](https://semver.org/), review existing tags and releases and choose an unused version that accounts for that history.

1. On a branch, check the version in `package.json`. If it differs from the chosen release version, set it with `npm version <version> --no-git-tag-version`. If it already matches, skip that command.
2. In `CHANGELOG.md`, rename **Unreleased** to `[<version>] - YYYY-MM-DD` and add a new empty **Unreleased** section above it.
3. Run `npm run sw:version` if any page, `manifest.webmanifest` or asset changed, open a pull request and merge it once CI passes.
4. Identify the full commit SHA on `main` that merged the release changes, verify it includes the intended version and changelog, and use it in place of `<release-commit-sha>` below. Tag that commit explicitly (not whichever commit is currently checked out) and push the tag:

   ```sh
   git tag -a v<version> <release-commit-sha> -m "Heal <version>"
   git push origin v<version>
   git ls-remote origin 'refs/tags/v<version>^{}'
   ```

   Confirm the returned commit SHA matches `<release-commit-sha>` before publishing. Then create the release from the existing remote tag, with the changelog entry:

   ```sh
   gh release create v<version> --verify-tag --title "Heal <version>" --notes-file <notes>
   ```

Still to confirm in the repository and Pages settings (not verifiable from the code):

- Private vulnerability reporting is turned on (**Settings → Code security**).
- Dependabot alerts and security updates are turned on, and CodeQL alerts are reviewed.
- Branch protection on `main` requires the CI checks and a review before merging.
- GitHub Pages is set to deploy from `main` with **Enforce HTTPS** on.
- Secret scanning and push protection are turned on, where available.

## Licence

[GNU AGPL v3.0](LICENSE)
