# Contributing to Heal

Thanks for helping. Heal is a small, static, browser-only web app, so contributions should keep it simple, private and working offline.

## Ground rules

- **Privacy first.** No accounts, analytics, tracking or third-party scripts. Saved entries stay in the browser's local storage. Action-search text and filters are in the URL and can reach GitHub Pages on reload or when a link is opened.
- **No build step.** Plain HTML, CSS and JavaScript modules. Keep the Content Security Policy in each page intact (`'self'` only).
- **Accessible and calm.** Work with a keyboard and screen reader, in light and dark themes, on phones and computers.
- **Not a medical service.** Don't add wording that suggests diagnosis or crisis care.
- Security problems go through [SECURITY.md](SECURITY.md), not public issues.

## Making a change

1. Fork the repository and create a branch from `main`.
2. Install Node.js 22.18 or later in the 22.x series, or Node.js 24 or later, then install the dependencies and browser:

   ```sh
   npm ci
   npx playwright install chromium   # first time and after Playwright updates
   ```

3. Run it locally with `npm start` (needs Python 3), then open http://127.0.0.1:4173.
4. If you add, remove or change a page, `manifest.webmanifest` or anything under `assets/`, run `npm run sw:version`. If you change `assets/icon.svg`, run `npm run icons` first.
5. If you change how a page looks, run `npm run readme:screenshots` to refresh `docs/images/`.
6. Run the tests:

   ```sh
   npm run lint
   npm test
   npm run test:e2e
   ```

7. Add a line under **Unreleased** in [CHANGELOG.md](CHANGELOG.md) for anything people will notice.
8. Open a pull request that explains what changed and why. CI lints, runs `npm audit --audit-level=high` and both test suites. Same-repository pull requests receive a comment linking the screenshots and Playwright report; for fork pull requests, download those artifacts from the workflow run in the Actions tab.

## Licence

By contributing, you agree that your contribution is licensed under the [GNU AGPL v3.0](LICENSE), like the rest of Heal.
