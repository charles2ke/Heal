// The "Daily reminder" panel on "For you": the one place reminders are turned
// on and off.

import { calendarFile, notificationState, setReminder } from './reminders.js';
import { isTime } from './store.js';
import { announce, download } from './ui.js';
import { checkinFor } from './wellbeing.js';

export function setupReminder(getPage) {
  const time = document.getElementById('reminder-time');
  const toggle = document.getElementById('reminder-toggle');
  const state = document.getElementById('reminder-state');
  const status = document.getElementById('reminder-status');
  // What the field was last filled in with, so an unsaved change isn't undone.
  let filled = null;

  function stateText({ enabled, time: at }) {
    const permission = notificationState();
    if (permission === 'unsupported') return "This browser can't show notifications, but you can still use your calendar.";
    if (enabled && permission !== 'granted') return "Reminders are on, but this browser isn't allowed to show notifications from Heal. Turn them off and on again, or check your browser's settings.";
    if (enabled) return `Reminders are on, for ${at}.`;
    return 'Reminders are off.';
  }

  function render(data) {
    const { reminder } = data.settings;
    if (filled !== reminder.time) {
      time.value = reminder.time;
      filled = reminder.time;
    }
    toggle.textContent = reminder.enabled ? 'Turn off reminders' : 'Turn on reminders';
    toggle.disabled = !reminder.enabled && notificationState() === 'unsupported';
    state.textContent = stateText(reminder);
  }

  function chosenTime() {
    if (isTime(time.value)) return time.value;
    announce(status, 'Choose a time first.');
    time.focus();
    return null;
  }

  toggle.addEventListener('click', async () => {
    const page = getPage();
    if (page.store.data.settings.reminder.enabled) {
      const saved = await page.update((data) => setReminder(data, { enabled: false }));
      announce(status, saved ? 'Reminders are off.' : "Turned off, but this browser can't save it.");
      return;
    }
    const at = chosenTime();
    if (!at) return;
    let permission = 'denied';
    try {
      permission = await Notification.requestPermission();
    } catch {
      // Treated the same as saying no.
    }
    if (permission !== 'granted') {
      announce(status, "Heal isn't allowed to show notifications, so reminders are still off. You can allow them in your browser's settings, or use your calendar.");
      return;
    }
    const saved = await page.update((data) => setReminder(data, { enabled: true, time: at }));
    announce(status, saved ? `Heal will remind you at ${at} while it's open, unless you've already checked in.` : "This browser can't save your choice, so reminders won't work.");
  });

  time.addEventListener('change', async () => {
    const page = getPage();
    const { reminder } = page.store.data.settings;
    if (!isTime(time.value) || time.value === reminder.time) return;
    const at = time.value;
    // A new time gets a new chance today.
    const saved = await page.update((data) => setReminder(data, { time: at, shownOn: null }));
    if (reminder.enabled) announce(status, saved ? `Reminder time changed to ${at}.` : "This browser can't save the new time.");
  });

  document.getElementById('reminder-calendar').addEventListener('click', () => {
    const page = getPage();
    const at = chosenTime();
    if (!at) return;
    const file = calendarFile({
      time: at,
      now: new Date(),
      url: new URL('you.html', location.href).href,
      checkedIn: Boolean(checkinFor(page.store.data, page.today())),
    });
    download(file, 'text/calendar;charset=utf-8', 'heal-reminder.ics');
    announce(status, `Downloaded a daily reminder for ${at}. Open the file to add it to your calendar.`);
  });

  return { render };
}
