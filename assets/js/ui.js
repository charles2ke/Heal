// Shared page plumbing: safe DOM building, the store, keeping every open tab and
// every day boundary in sync, and saving Heal for offline use.

import { toDateKey } from './dates.js';
import { applyDisplay } from './display.js';
import { registerServiceWorker } from './pwa.js';
import { createReminderCheck } from './reminders.js';
import { STORAGE_KEY, Store } from './store.js';
import { setupThemeToggle } from './theme.js';

// Builds elements from text only. Nothing user-supplied is ever parsed as HTML.
export function el(tag, options = {}, ...children) {
  const node = document.createElement(tag);
  const { className, text, attrs = {}, on = {} } = options;
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  for (const [name, value] of Object.entries(attrs)) {
    if (value === false || value === null || value === undefined) continue;
    node.setAttribute(name, value === true ? '' : String(value));
  }
  for (const [type, handler] of Object.entries(on)) node.addEventListener(type, handler);
  node.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}

// Browsers differ on whether they put a space before hidden text in an accessible
// name, so start it with a space when it continues a visible word.
export function hiddenText(text) {
  return el('span', { className: 'visually-hidden', text });
}

export function plural(count, one, many) {
  return `${count} ${count === 1 ? one : many}`;
}

// Updates a live region. Repeating the same message still gets announced.
export function announce(region, message) {
  if (!region) return;
  region.textContent = region.textContent === message ? `${message}\u00a0` : message;
}

// Opens a link in a new tab safely, and says so to screen reader users.
export function externalLink(href, text, className) {
  return el('a', { className, attrs: { href, target: '_blank', rel: 'noopener noreferrer' } }, text, hiddenText(' (opens in a new tab)'));
}

// Saves a file to the person's device.
export function download(content, type, filename) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = el('a', { attrs: { href: url, download: filename } });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// Phones and some computers can pass a message to another app. Elsewhere, it's
// copied for pasting instead.
export const canShare = typeof navigator.share === 'function';

// Resolves to "shared", "copied", "cancelled" or "failed".
export async function shareOrCopy(share) {
  if (canShare) {
    try {
      await navigator.share(share);
      return 'shared';
    } catch (error) {
      // Closing the share menu without choosing anything isn't a problem.
      if (error?.name === 'AbortError') return 'cancelled';
    }
  }
  try {
    await navigator.clipboard.writeText(`${share.text}\n${share.url}`);
    return 'copied';
  } catch {
    return 'failed';
  }
}

// Sets up the page and calls render(store, today) now, whenever another tab
// changes Heal's data, and when a new day starts or the page is shown again on one.
export function startPage(render) {
  const store = new Store();
  const warning = document.getElementById('storage-warning');
  const checkReminder = createReminderCheck(store);
  let today = toDateKey();

  const refresh = () => {
    today = toDateKey();
    applyDisplay(store.data.settings.display);
    render(store, today);
    if (warning) warning.hidden = store.persistent;
  };

  globalThis.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    store.reload();
    refresh();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && toDateKey() !== today) refresh();
  });
  // Moves a page left open on to the new day just after midnight. Checking at
  // least once a minute also catches the computer waking up or the clock changing,
  // and the time for a reminder.
  const watchForNewDay = () => {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    setTimeout(
      () => {
        if (toDateKey() !== today) refresh();
        checkReminder();
        watchForNewDay();
      },
      Math.min(midnight - now + 500, 60_000),
    );
  };
  watchForNewDay();
  setupThemeToggle(document.getElementById('theme-toggle'));
  registerServiceWorker();
  refresh();

  return {
    store,
    refresh,
    // The date right now, which may be later than the last render.
    today: () => toDateKey(),
    // Applies a change, re-renders and returns whether it was saved.
    async update(change) {
      const saved = await store.update(change);
      refresh();
      return saved;
    },
  };
}
