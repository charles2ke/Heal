// An optional daily reminder to check in. Heal has no server to send
// notifications from, so its own reminder can only appear while Heal is open,
// even if it's in the background. A calendar file covers the rest of the time.

import { addDays, fromDateKey, toDateKey } from './dates.js';
import { checkinFor } from './wellbeing.js';

export const REMINDER_TITLE = 'A moment for you';
export const REMINDER_TEXT = 'How are you feeling today? Check in with Heal, or do one small kind thing.';
export const REMINDER_PAGE = 'you.html#checkin';

function timeOn(date, time) {
  const [hours, minutes] = time.split(':').map(Number);
  const at = fromDateKey(date);
  at.setHours(hours, minutes, 0, 0);
  return at;
}

export function setReminder(data, changes) {
  return { ...data, settings: { ...data.settings, reminder: { ...data.settings.reminder, ...changes } } };
}

// Whether a reminder is still wanted for the day: it's on, there's no check-in
// and it hasn't been shown yet.
export function wantsReminder(data, date) {
  const { enabled, shownOn } = data.settings.reminder;
  return enabled && shownOn !== date && !checkinFor(data, date);
}

// Due when the chosen time passed since the last look. Opening Heal later in
// the day isn't a reason to be told to open it.
export function reminderDue(data, previous, now) {
  const today = toDateKey(now);
  if (!wantsReminder(data, today)) return false;
  const at = timeOn(today, data.settings.reminder.time);
  return previous < at && at <= now;
}

const escapeText = (text) => text.replace(/[\\;,]/g, '\\$&').replaceAll('\n', '\\n');

// Calendar lines are at most 75 bytes, carried on after a space. Everything
// here is plain ASCII, so characters are bytes.
function foldLine(line) {
  return line.length <= 75 ? line : [line.slice(0, 75), ...(line.slice(75).match(/.{1,74}/g) ?? [])].join('\r\n ');
}

const compact = (date) => date.toISOString().replace(/[-:]|\.\d+/g, '');

// A daily event with an alert. The time has no timezone, so it stays the same
// time of day wherever you are. The same UID each time lets a calendar app
// update the event rather than add another.
export function calendarFile({ time, now, url, checkedIn = false }) {
  const today = toDateKey(now);
  const start = checkedIn || timeOn(today, time) <= now ? addDays(today, 1) : today;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Heal//Daily reminder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    'UID:heal-daily-reminder@heal.local',
    `DTSTAMP:${compact(now)}`,
    `DTSTART:${start.replaceAll('-', '')}T${time.replace(':', '')}00`,
    'DURATION:PT5M',
    'RRULE:FREQ=DAILY',
    `SUMMARY:${escapeText(REMINDER_TITLE)}`,
    `DESCRIPTION:${escapeText(`${REMINDER_TEXT}\n${url}`)}`,
    `URL:${url}`,
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(REMINDER_TITLE)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .map((line) => `${foldLine(line)}\r\n`)
    .join('');
}

// Browser notifications.
export function notificationState() {
  return 'Notification' in globalThis ? Notification.permission : 'unsupported';
}

export async function showReminder() {
  const options = {
    body: REMINDER_TEXT,
    icon: 'assets/icons/icon-192.png',
    // A second reminder replaces the first rather than piling up.
    tag: 'heal-reminder',
  };
  // Phones only allow notifications through the service worker, which also opens
  // Heal when one is chosen (see sw.js).
  const registration = await navigator.serviceWorker?.getRegistration().catch(() => null);
  if (registration?.active) return registration.showNotification(REMINDER_TITLE, options);
  const notification = new Notification(REMINDER_TITLE, options);
  notification.addEventListener('click', () => {
    globalThis.open(REMINDER_PAGE, '_blank');
  });
  return undefined;
}

// Check eligibility and deliver under the store's cross-tab lock, so another
// tab can't change the reminder or deliver it at the same time.
export function createReminderCheck(store, show = showReminder, permission = notificationState) {
  let previous = new Date();
  let retrySince = null;
  let queue = Promise.resolve();

  const check = async (now) => {
    const since = retrySince ?? previous;
    previous = now;
    retrySince = null;
    if (!store.locks?.request) return false;
    if (permission() !== 'granted' || !reminderDue(store.read(), since, now)) return false;
    const today = toDateKey(now);
    let delivered = false;
    let deliveryFailed = false;
    try {
      const saved = await store.update(async (data) => {
        if (permission() !== 'granted' || !reminderDue(data, since, now)) return data;
        try {
          await show();
        } catch (error) {
          deliveryFailed = true;
          throw error;
        }
        delivered = true;
        return setReminder(data, { shownOn: today });
      });
      return Boolean(saved && delivered);
    } catch {
      if (deliveryFailed) retrySince = since;
      return false;
    }
  };

  // Keep failed attempts and overlapping timer checks in invocation order.
  return (now = new Date()) => {
    const result = queue.then(() => check(now));
    queue = result.catch(() => {});
    return result;
  };
}
