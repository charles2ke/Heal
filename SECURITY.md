# Security policy

Heal is a static, browser-only web app published with GitHub Pages. It has no application backend, accounts, analytics or third-party scripts; saved entries stay in your browser's local storage. Action-search text and filters appear in the URL, which can be sent to GitHub Pages when the page is reloaded or a link is opened, and can be shared as part of the link.

## Supported versions

Only the current `main` branch, as published at [charles2ke.github.io/heal](https://charles2ke.github.io/heal/), receives fixes; tagged releases such as `v1.0` do not receive separate fixes. Older copies, such as one kept offline by the service worker, are updated when the browser next fetches the site.

## Reporting a vulnerability

Please report security issues privately, not in a public issue or pull request:

1. Open the repository's [Security tab](https://github.com/charles2ke/heal/security) and choose **Report a vulnerability** to send a [private vulnerability report](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability).
2. If that button isn't shown, private reporting may not be turned on yet. Use the contact options on the [Security page](https://github.com/charles2ke/heal/security), or open a public issue that asks for a private contact **without** including any details of the problem.

Helpful details include the affected page or file, steps to reproduce, the browser and device, and what an attacker could do.

## What to expect

There's no guaranteed response time or service-level agreement. Reports are read and answered as soon as practical. If a report is confirmed, the fix is made on `main` and goes live when GitHub Pages republishes the site; with your agreement, you'll be credited in the advisory or changelog. If it's declined, you'll be told why.

## Scope

In scope: the code in this repository and the site it publishes, for example cross-site scripting, weaknesses in the Content Security Policy, the service worker caching or serving something it shouldn't, or data import handling.

Out of scope: GitHub Pages or GitHub's own infrastructure (report those to [GitHub](https://bounty.github.com/)), issues that need a compromised device or browser, and data a person chooses to export or share themselves.
