import {
  MAX_BACKUP_BYTES,
  backupFilename,
  canEncrypt,
  decryptBackup,
  encryptBackup,
  passphraseProblem,
  readBackup,
} from '../backup.js';
import { addDays, formatDay, formatMonth, monthOf } from '../dates.js';
import { calendarMove, dayDetails, isEmptyDay, monthRange, monthView } from '../history.js';
import {
  MAX_IMPORT_BYTES,
  TREND_DAYS,
  csvFilename,
  exportFilename,
  exportPayload,
  hasAnythingSaved,
  mergeData,
  moodComparisons,
  moodTrend,
  parseImport,
  summarize,
  toCsv,
} from '../impact.js';
import { JOURNAL_PAGE, JOURNAL_TYPES, searchJournal } from '../journal.js';
import { SLEEP_DAYS, sleepMoodComparisons, sleepQualityFor, sleepSummary } from '../sleep.js';
import { countEntries } from '../store.js';
import { forgetTheme } from '../theme.js';
import { TREND_RANGES, honestAverage, longTrend, monthComparison } from '../trends.js';
import { announce, download, el, hiddenText, plural, startPage } from '../ui.js';
import { MOODS, moodFor } from '../wellbeing.js';

const statGrid = document.getElementById('stat-grid');
const weekBody = document.getElementById('week-body');

const moodRange = document.getElementById('mood-range');
const moodFew = document.getElementById('mood-few');
const moodSummary = document.getElementById('mood-summary');
const moodChart = document.getElementById('mood-chart');
const moodBars = document.getElementById('mood-bars');
const moodStart = document.getElementById('mood-start');
const moodCompare = document.getElementById('mood-compare');
const moodCompareHint = document.getElementById('mood-compare-hint');

document.getElementById('mood-scale').replaceChildren(...[...MOODS].reverse().map((mood) => el('li', { text: mood.emoji })));

const sleepSummaryText = document.getElementById('sleep-summary');
const sleepCompare = document.getElementById('sleep-compare');
const sleepHint = document.getElementById('sleep-hint');

const journalQuery = document.getElementById('journal-query');
const journalType = document.getElementById('journal-type');
const journalStatus = document.getElementById('journal-status');
const journalList = document.getElementById('journal-list');
const journalMore = document.getElementById('journal-more');

const monthHeading = document.getElementById('month-heading');
const monthPrev = document.getElementById('month-prev');
const monthNext = document.getElementById('month-next');
const monthStatus = document.getElementById('month-status');
const monthSummary = document.getElementById('month-summary');
const calendarDays = document.getElementById('calendar-days');
const calendarBody = document.getElementById('calendar-body');
const dayHeading = document.getElementById('day-heading');
const dayEmpty = document.getElementById('day-empty');
const dayList = document.getElementById('day-list');

const exportButton = document.getElementById('export-data');
const encryptedButton = document.getElementById('export-encrypted');
const csvButton = document.getElementById('export-csv');
const importButton = document.getElementById('import-data');
const importInput = document.getElementById('import-file');
const deleteButton = document.getElementById('delete-data');
const dataStatus = document.getElementById('data-status');
const importDialog = document.getElementById('import-dialog');
const importDialogText = document.getElementById('import-dialog-text');

// "a", "a and b", "a, b and c"
function listing(parts) {
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : (parts[0] ?? '');
}

function statCard(label, value, detail) {
  return el(
    'li',
    { className: 'stat-card' },
    el('p', { className: 'stat-label', text: label }),
    el('p', { className: 'stat-value', text: String(value) }),
    el('p', { className: 'stat-detail', text: detail }),
  );
}

function streakCard(label, streak, longest, start) {
  return statCard(label, plural(streak, 'day', 'days'), longest ? `Longest: ${plural(longest, 'day', 'days')}` : start);
}

function renderStats(summary) {
  const { checkins, gratitude, kindness, pledges } = summary;
  const averageMood = checkins.averageMood === null ? null : moodFor(Math.round(checkins.averageMood));

  statGrid.replaceChildren(
    statCard('Days checked in', checkins.total, `${checkins.week} in the last 7 days`),
    streakCard('Check-in streak', checkins.streak, checkins.longest, 'Check in today to start one'),
    statCard(
      'Average mood this week',
      averageMood ? `${checkins.averageMood} / 5` : '–',
      averageMood ? `Mostly ${averageMood.label.toLowerCase()}` : 'Check in to see your week',
    ),
    statCard('Good things noted', gratitude.total, `${gratitude.week} in the last 7 days`),
    statCard('Acts of kindness', kindness.total, `${kindness.week} in the last 7 days`),
    streakCard('Kindness streak', kindness.streak, kindness.longest, 'Do something kind to start one'),
    statCard('Pledges kept', pledges.done, `${pledges.active} still in progress`),
    statCard('Global Goals you are helping', `${pledges.goals} of 17`, pledges.goals ? 'Thank you' : 'Make a pledge to start'),
  );
}

function renderWeek(summary, today) {
  weekBody.replaceChildren(
    ...summary.days
      .slice()
      .reverse()
      .map((day) => {
        const mood = moodFor(day.mood);
        return el(
          'tr',
          {},
          el('th', { attrs: { scope: 'row' }, text: day.date === today ? 'Today' : formatDay(day.date) }),
          el(
            'td',
            {},
            ...(mood
              ? [el('span', { attrs: { 'aria-hidden': 'true' }, text: `${mood.emoji} ` }), mood.label]
              : [el('span', { attrs: { 'aria-hidden': 'true' }, text: '–' }), hiddenText('No check-in')]),
          ),
          el('td', { text: String(day.gratitude) }),
          el('td', { text: String(day.kindness) }),
        );
      }),
  );
}

function shortDay(date, today) {
  const options = { day: 'numeric', month: 'short' };
  if (date.slice(0, 4) !== today.slice(0, 4)) options.year = 'numeric';
  return formatDay(date, options);
}

function moodSentence(trend, days) {
  const average = honestAverage(trend.days.filter((day) => day.mood !== null));
  return `You checked in on ${trend.checkins} of ${days}, and ${average === null ? "that's too few for an average." : `your mood averaged ${average} out of 5.`}`;
}

// A bar for each week or month. One with too few check-ins is only a stub.
function renderLongTrend(data, today) {
  const range = TREND_RANGES[moodRange.value];
  const trend = longTrend(data, today, moodRange.value);
  moodChart.hidden = !trend.checkins;
  const average = trend.averageMood === null ? "That's too few for an average." : `Your mood averaged ${trend.averageMood} out of 5.`;
  const summary = trend.checkins ? `You checked in on ${plural(trend.checkins, 'day', 'days')} in ${range.label}. ${average}` : `No check-ins in ${range.label}.`;
  if (moodSummary.textContent !== summary) moodSummary.textContent = summary;
  moodStart.textContent = range.unit === 'month' ? formatMonth(monthOf(trend.start)) : shortDay(trend.start, today);
  moodFew.hidden = !trend.periods.some((period) => period.checkins && period.averageMood === null);
  moodBars.setAttribute('aria-label', `Your average mood each ${range.unit}`);
  moodBars.replaceChildren(
    ...trend.periods.map((period) => {
      if (!period.checkins) return el('li', { attrs: { 'aria-hidden': 'true' } });
      const name = range.unit === 'month' ? formatMonth(monthOf(period.start)) : `${shortDay(period.start, today)} to ${shortDay(period.end, today)}`;
      const count = plural(period.checkins, 'check-in', 'check-ins');
      const few = period.averageMood === null;
      const bar = el('span', { className: few ? 'mood-bar few' : 'mood-bar', attrs: { 'aria-hidden': 'true' } });
      // Each step up the scale is 2rem.
      if (!few) bar.style.setProperty('height', `${period.averageMood * 2}rem`);
      return el('li', {}, bar, hiddenText(few ? `${name}: ${count}, too few for an average` : `${name}: ${period.averageMood} out of 5, from ${count}`));
    }),
  );
}

function renderMonths(data, today) {
  const { current, previous } = monthComparison(data, today);
  document.getElementById('month-current').textContent = `${formatMonth(monthOf(current.start))}${current.end === today ? ' so far' : ''}`;
  document.getElementById('month-previous').textContent = formatMonth(monthOf(previous.start));
  const none = () => [el('span', { attrs: { 'aria-hidden': 'true' }, text: '–' }), hiddenText('Not enough to average')];
  const rows = [
    ['Days checked in', (month) => `${month.checkins} of ${month.days}`],
    ['Average mood', (month) => (month.averageMood === null ? none() : `${month.averageMood} / 5`)],
    ['Average sleep', (month) => (month.sleep.hours === null ? none() : plural(month.sleep.hours, 'hour', 'hours'))],
    ['Good things', (month) => String(month.gratitude)],
    ['Kind acts', (month) => String(month.kindness)],
  ];
  document
    .getElementById('months-body')
    .replaceChildren(
      ...rows.map(([label, value]) =>
        el('tr', {}, el('th', { attrs: { scope: 'row' }, text: label }), el('td', {}, value(current)), el('td', {}, value(previous))),
      ),
    );
}

function sleepText(night) {
  return [sleepQualityFor(night.quality)?.label, night.hours !== null && plural(night.hours, 'hour', 'hours')].filter(Boolean).join(', ');
}

function renderSleep(data, today) {
  const { nights, quality, hours } = sleepSummary(data, today);
  if (!nights) {
    sleepSummaryText.replaceChildren(
      `No sleep noted in the last ${SLEEP_DAYS} days. `,
      el('a', { attrs: { href: 'you.html#checkin' }, text: 'Add it when you check in' }),
      ' to see how it goes with your mood.',
    );
  } else {
    const parts = [quality !== null && `your sleep quality averaged ${quality} out of 5`, hours !== null && `you slept about ${plural(hours, 'hour', 'hours')} a night`].filter(Boolean);
    sleepSummaryText.textContent = `You noted your sleep on ${nights} of the last ${SLEEP_DAYS} days${parts.length ? `, and ${listing(parts)}.` : ". That's too few for an average."}`;
  }
  const comparison = sleepMoodComparisons(data);
  const compare = (result, after, other) =>
    result &&
    el('li', {
      text: `After ${plural(result.on.days, 'night', 'nights')} ${after}, your mood averaged ${result.on.averageMood} out of 5. After ${plural(result.other.days, 'night', 'nights')} ${other}, it averaged ${result.other.averageMood}.`,
    });
  const items = [
    compare(comparison.quality, 'you slept well', "you didn't"),
    compare(comparison.hours, `of ${comparison.hours?.usualHours} hours or more`, 'shorter than that'),
  ].filter(Boolean);
  sleepCompare.replaceChildren(...items);
  sleepCompare.hidden = !items.length;
  sleepHint.textContent = items.length
    ? "These use every day with both a mood and your sleep. They show what tends to go together for you, not what causes what, and they aren't medical advice."
    : "Once you've noted at least 3 better nights and 3 other nights, with your mood on those days, you'll see how they compare.";
}

// Your mood over time: a bar for each day you checked in, or for each week or
// month over a longer time, and how your mood compares on days you did
// something kind or noted a good thing.
function renderMoodTrend(data, today) {
  if (moodRange.value === '30') renderDailyTrend(data, today);
  else renderLongTrend(data, today);
  renderComparisons(data);
}

function renderDailyTrend(data, today) {
  const trend = moodTrend(data, today);
  moodFew.hidden = true;
  moodBars.setAttribute('aria-label', 'Your mood on each day you checked in');
  moodChart.hidden = !trend.checkins;
  if (trend.checkins) {
    const summary = moodSentence(trend, `the last ${TREND_DAYS} days`);
    if (moodSummary.textContent !== summary) moodSummary.textContent = summary;
  } else {
    const summary = `No check-ins in the last ${TREND_DAYS} days. Check in on the For you page to see how your mood changes over time.`;
    if (moodSummary.textContent !== summary) {
      moodSummary.replaceChildren(
        `No check-ins in the last ${TREND_DAYS} days. `,
        el('a', { attrs: { href: 'you.html#checkin' }, text: 'Check in on the For you page' }),
        ' to see how your mood changes over time.',
      );
    }
  }
  moodStart.textContent = formatDay(trend.days[0].date, { day: 'numeric', month: 'short' });
  moodBars.replaceChildren(
    ...trend.days.map((day) => {
      const mood = moodFor(day.mood);
      if (!mood) return el('li', { attrs: { 'aria-hidden': 'true' } });
      return el(
        'li',
        {},
        el('span', { className: `mood-bar mood-${mood.value}`, attrs: { 'aria-hidden': 'true' } }),
        hiddenText(`${day.date === today ? 'Today' : formatDay(day.date)}: ${mood.label}`),
      );
    }),
  );

}

function renderComparisons(data) {
  const { kindness, gratitude } = moodComparisons(data);
  const compare = (comparison, doing) =>
    comparison &&
    el('li', {
      text:
        `On the ${plural(comparison.on.days, 'day', 'days')} you ${doing}, your mood averaged ${comparison.on.averageMood} out of 5. ` +
        `On the other ${plural(comparison.other.days, 'day', 'days')} you checked in, it averaged ${comparison.other.averageMood}.`,
    });
  const items = [compare(kindness, 'did something kind'), compare(gratitude, 'noted good things')].filter(Boolean);
  moodCompare.replaceChildren(...items);
  moodCompare.hidden = !items.length;
  moodCompareHint.textContent = items.length
    ? "These use every check-in you've saved. They show what tends to happen on the same days, not what causes what."
    : "Keep checking in. Once you have a few days with acts of kindness or good things and a few without, you'll see how your mood compares.";
}

// Look back: a month at a time, with everything from the chosen day.
// The chosen day is always in the month on show.
let selectedDate = null;
let focusSelectedDay = false;

function dayName(date, today) {
  const options = { weekday: 'long', day: 'numeric', month: 'long' };
  if (date.slice(0, 4) !== today.slice(0, 4)) options.year = 'numeric';
  return formatDay(date, options);
}

function dayOverview(day) {
  const parts = [
    moodFor(day.mood)?.label,
    day.sleep && 'sleep noted',
    day.gratitude && plural(day.gratitude, 'good thing', 'good things'),
    day.kindness && plural(day.kindness, 'act of kindness', 'acts of kindness'),
    day.pledgesKept && plural(day.pledgesKept, 'pledge kept', 'pledges kept'),
    day.pledgesMade && plural(day.pledgesMade, 'pledge made', 'pledges made'),
  ].filter(Boolean);
  return parts.length ? parts.join(', ') : 'nothing recorded';
}

function monthOverview({ totals }, month, today) {
  const parts = [
    totals.checkins && `checked in on ${plural(totals.checkins, 'day', 'days')} (average mood ${totals.averageMood} / 5)`,
    totals.sleep && `noted sleep on ${plural(totals.sleep, 'night', 'nights')}`,
    totals.gratitude && `noted ${plural(totals.gratitude, 'good thing', 'good things')}`,
    totals.kindness && `shared ${plural(totals.kindness, 'act of kindness', 'acts of kindness')}`,
    totals.pledgesKept && `kept ${plural(totals.pledgesKept, 'pledge', 'pledges')}`,
    totals.pledgesMade && `made ${plural(totals.pledgesMade, 'pledge', 'pledges')}`,
  ].filter(Boolean);
  if (parts.length) return `In ${formatMonth(month)} you ${listing(parts)}.`;
  return `Nothing recorded in ${formatMonth(month)}${month === monthOf(today) ? ' yet' : ''}.`;
}

function renderCalendarDays() {
  // Any Monday will do: Heal's weeks start on a Monday.
  const monday = '2026-03-09';
  calendarDays.replaceChildren(
    ...Array.from({ length: 7 }, (_, index) => {
      const date = addDays(monday, index);
      return el('th', { attrs: { scope: 'col', abbr: formatDay(date, { weekday: 'long' }) }, text: formatDay(date, { weekday: 'short' }) });
    }),
  );
}

function dayCell(day, today) {
  if (day.date > today) {
    return el('td', {}, el('span', { className: 'calendar-day future', text: String(Number(day.date.slice(8))) }));
  }
  const mood = moodFor(day.mood);
  const busy = day.sleep || day.gratitude + day.kindness + day.pledgesKept + day.pledgesMade > 0;
  const selected = day.date === selectedDate;
  return el(
    'td',
    {},
    el(
      'button',
      {
        className: 'calendar-day',
        attrs: {
          type: 'button',
          tabindex: selected ? '0' : '-1',
          'aria-pressed': String(selected),
          'aria-current': day.date === today && 'date',
          'data-date': day.date,
        },
        on: { click: () => showDay(day.date) },
      },
      el('span', { className: 'calendar-number', attrs: { 'aria-hidden': 'true' }, text: String(Number(day.date.slice(8))) }),
      el('span', { className: 'calendar-mark', attrs: { 'aria-hidden': 'true' }, text: mood ? mood.emoji : busy ? '•' : '' }),
      hiddenText(`${dayName(day.date, today)}: ${dayOverview(day)}`),
    ),
  );
}

function renderCalendar(view, today) {
  const cells = [...Array.from({ length: view.offset }, () => el('td')), ...view.days.map((day) => dayCell(day, today))];
  while (cells.length % 7) cells.push(el('td'));
  const rows = [];
  for (let index = 0; index < cells.length; index += 7) rows.push(el('tr', {}, cells.slice(index, index + 7)));
  calendarBody.replaceChildren(...rows);
}

function textList(texts, none) {
  return texts.length ? el('ul', { className: 'detail-list' }, texts.map((text) => el('li', { text }))) : none;
}

function detail(term, content) {
  return [el('dt', { text: term }), el('dd', {}, content)];
}

function renderDay(data, today) {
  const day = dayDetails(data, selectedDate);
  dayHeading.textContent = dayName(selectedDate, today);
  const empty = isEmptyDay(day);
  dayEmpty.hidden = !empty;
  dayList.hidden = empty;
  if (empty) {
    dayList.replaceChildren();
    return;
  }
  const mood = moodFor(day.checkin?.mood);
  const texts = (list) => list.map((item) => item.text);
  dayList.replaceChildren(
    ...[
      detail('Mood', mood ? [el('span', { attrs: { 'aria-hidden': 'true' }, text: `${mood.emoji} ` }), mood.label] : 'No check-in'),
      day.checkin?.note ? detail('Note', el('span', { className: 'entry-text', text: day.checkin.note })) : [],
      day.sleep ? detail('Sleep', sleepText(day.sleep)) : [],
      detail('Good things', textList(texts(day.gratitude), 'None')),
      detail('Acts of kindness', textList(texts(day.kindness), 'None')),
      day.pledgesKept.length ? detail('Pledges kept', textList(texts(day.pledgesKept))) : [],
      day.pledgesMade.length ? detail('Pledges made', textList(texts(day.pledgesMade))) : [],
    ].flat(),
  );
}

function calendarRange(data, today) {
  return { min: `${monthRange(data, today).first}-01`, max: today };
}

function renderLookBack(data, today) {
  const focus = focusSelectedDay || calendarBody.contains(document.activeElement);
  focusSelectedDay = false;
  const { min, max } = calendarRange(data, today);
  if (!selectedDate || selectedDate < min || selectedDate > max) selectedDate = today;
  const month = monthOf(selectedDate);
  const view = monthView(data, month);

  monthHeading.textContent = formatMonth(month);
  monthPrev.setAttribute('aria-disabled', String(month <= monthOf(min)));
  monthNext.setAttribute('aria-disabled', String(month >= monthOf(max)));
  monthSummary.textContent = monthOverview(view, month, today);
  renderCalendar(view, today);
  renderDay(data, today);
  if (focus) calendarBody.querySelector('[aria-pressed="true"]')?.focus();
}

// Your journal.
let journalShown = JOURNAL_PAGE;

function renderJournal(data, today) {
  const query = journalQuery.value.trim();
  const found = searchJournal(data, { query, type: journalType.value });
  const filtered = Boolean(query) || journalType.value !== 'all';
  let message = plural(found.length, 'entry', 'entries');
  if (filtered) message = found.length ? `${message} found, on ${plural(new Set(found.map((entry) => entry.date)).size, 'day', 'days')}.` : 'Nothing found. Try another word.';
  else if (!found.length) message = 'Nothing written yet. Your notes, good things, kind acts and pledges will appear here.';
  else message += '.';
  if (journalStatus.textContent !== message) journalStatus.textContent = message;
  journalList.replaceChildren(
    ...found.slice(0, journalShown).map((entry) =>
      el(
        'li',
        { className: 'entry journal-entry' },
        el(
          'button',
          { className: 'link-button entry-date', attrs: { type: 'button' }, on: { click: () => openDay(entry.date) } },
          shortDay(entry.date, today),
          hiddenText(': look back at this day'),
        ),
        el('span', { className: 'entry-text', text: entry.text }),
        el('span', { className: 'pledge-meta', text: JOURNAL_TYPES[entry.type] }),
      ),
    ),
  );
  journalMore.hidden = found.length <= journalShown;
}

function render(store, today) {
  const summary = summarize(store.data, today);
  renderStats(summary);
  renderWeek(summary, today);
  renderMoodTrend(store.data, today);
  renderMonths(store.data, today);
  renderSleep(store.data, today);
  renderLookBack(store.data, today);
  renderJournal(store.data, today);
}

const JOURNAL_FILTERS = { note: 'Check-in notes', gratitude: 'Good things', kindness: 'Acts of kindness', pledge: 'Pledges' };
journalType.append(...Object.entries(JOURNAL_FILTERS).map(([value, text]) => el('option', { attrs: { value }, text })));
renderCalendarDays();
const page = startPage(render);

function showDay(date, focus = false) {
  selectedDate = date;
  focusSelectedDay = focus;
  page.refresh();
}

moodRange.addEventListener('change', () => renderMoodTrend(page.store.data, page.today()));

function openDay(date) {
  showDay(date);
  dayHeading.scrollIntoView({ block: 'center' });
  dayHeading.focus({ preventScroll: true });
}

function searchAgain() {
  journalShown = JOURNAL_PAGE;
  renderJournal(page.store.data, page.today());
}

journalQuery.addEventListener('input', searchAgain);
journalType.addEventListener('change', searchAgain);
journalMore.addEventListener('click', () => {
  const next = journalShown;
  journalShown += JOURNAL_PAGE;
  renderJournal(page.store.data, page.today());
  // The button may have gone, so carry on from the first new entry.
  journalList.children[next]?.querySelector('button').focus();
});

calendarBody.addEventListener('keydown', (event) => {
  const from = event.target.closest?.('[data-date]')?.dataset.date;
  if (!from || event.altKey || event.ctrlKey || event.metaKey) return;
  const target = calendarMove(from, event.key, calendarRange(page.store.data, page.today()));
  if (!target) return;
  event.preventDefault();
  showDay(target, true);
});

function changeMonth(button, key) {
  if (button.getAttribute('aria-disabled') === 'true') return;
  showDay(calendarMove(selectedDate, key, calendarRange(page.store.data, page.today())));
  announce(monthStatus, monthHeading.textContent);
}

monthPrev.addEventListener('click', () => changeMonth(monthPrev, 'PageUp'));
monthNext.addEventListener('click', () => changeMonth(monthNext, 'PageDown'));

// Your data.
function exportText(data) {
  return `${JSON.stringify(exportPayload(data), null, 2)}\n`;
}

exportButton.addEventListener('click', () => {
  const data = page.store.reload();
  download(exportText(data), 'application/json', exportFilename(page.today()));
  const count = countEntries(data);
  announce(dataStatus, count ? `Exported ${plural(count, 'entry', 'entries')}.` : 'Exported an empty file: there is nothing saved yet.');
});

// Encrypted backups. Passphrases are wiped from the page as soon as a dialog closes.
function passphraseDialog(name) {
  const dialog = document.getElementById(`${name}-dialog`);
  const form = document.getElementById(`${name}-form`);
  const error = document.getElementById(`${name}-error`);
  const submit = document.getElementById(`${name}-submit`);
  const inputs = [...form.querySelectorAll('input[type="password"]')];
  const reveal = form.querySelector('[data-reveal]');
  const showText = () => {
    for (const input of inputs) input.type = reveal.checked ? 'text' : 'password';
  };
  // Resolves to what `attempt` returns once it succeeds, or null if cancelled.
  // `attempt` takes what was typed and returns { error } to ask again.
  let attempt = null;
  let resolve = null;

  reveal.addEventListener('change', showText);
  document.getElementById(`${name}-cancel`).addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    form.reset();
    showText();
    error.textContent = '';
    attempt = null;
    resolve?.(null);
    resolve = null;
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    const current = attempt;
    submit.disabled = true;
    error.textContent = 'Working…';
    const result = await current(...inputs.map((input) => input.value)).catch(() => ({ error: "Sorry, that didn't work. Please try again." }));
    submit.disabled = false;
    // Closed, and perhaps opened again, while it was working.
    if (attempt !== current) return;
    if (result.error) {
      announce(error, result.error);
      inputs[0].focus();
      return;
    }
    resolve(result);
    resolve = null;
    dialog.close();
  });

  return (tryPassphrase) =>
    new Promise((done) => {
      attempt = tryPassphrase;
      resolve = done;
      dialog.showModal();
    });
}

const askToEncrypt = passphraseDialog('encrypt');
const askToDecrypt = passphraseDialog('decrypt');

if (!canEncrypt()) {
  encryptedButton.disabled = true;
  document.getElementById('encrypt-unsupported').hidden = false;
}

encryptedButton.addEventListener('click', async () => {
  const data = page.store.reload();
  const text = exportText(data);
  if (new Blob([text]).size > MAX_IMPORT_BYTES) {
    announce(dataStatus, "Your data is too large for an encrypted backup that Heal can import. Nothing was exported.");
    return;
  }
  const result = await askToEncrypt(async (passphrase, confirmation) => {
    const problem = passphraseProblem(passphrase, confirmation);
    return problem ? { error: problem } : { text: await encryptBackup(text, passphrase) };
  });
  if (!result) return;
  download(result.text, 'application/json', backupFilename(page.today()));
  announce(dataStatus, `Exported ${plural(countEntries(data), 'entry', 'entries')} in an encrypted backup. Keep your passphrase somewhere safe.`);
});

csvButton.addEventListener('click', () => {
  const data = page.store.reload();
  download(toCsv(data), 'text/csv;charset=utf-8', csvFilename(page.today()));
  const count = countEntries(data);
  announce(
    dataStatus,
    count ? `Exported ${plural(count, 'entry', 'entries')} as a spreadsheet.` : 'Exported an empty spreadsheet: there is nothing saved yet.',
  );
});

importButton.addEventListener('click', () => importInput.click());

// Resolves to "merge", "replace", or "" if the person cancels.
function askHowToImport(fileCount, hereCount, enablesReminders) {
  importDialogText.textContent = `The file has ${plural(fileCount, 'entry', 'entries')}. This browser already has ${plural(hereCount, 'entry', 'entries')}.`;
  if (enablesReminders) {
    importDialogText.textContent += ' Replacing will turn on daily reminders on this device. Choose Combine to keep reminders off.';
  }
  importDialog.returnValue = '';
  return new Promise((resolve) => {
    importDialog.addEventListener('close', () => resolve(importDialog.returnValue), { once: true });
    importDialog.showModal();
  });
}

for (const [id, choice] of [
  ['import-merge', 'merge'],
  ['import-replace', 'replace'],
  ['import-cancel', ''],
]) {
  document.getElementById(id).addEventListener('click', () => importDialog.close(choice));
}

function skippedMessage(skipped) {
  const reason = skipped === 1 ? 'it was invalid or repeated' : 'they were invalid or repeated';
  return `${plural(skipped, 'entry was', 'entries were')} skipped because ${reason}.`;
}

function mergeMessage({ added, markedDone, alreadyHere, differentCheckins, differentSleep, overLimit }) {
  const parts = [added ? `Added ${plural(added, 'new entry', 'new entries')} from the file.` : 'Nothing new to add from that file.'];
  if (markedDone) parts.push(`Marked ${plural(markedDone, 'pledge', 'pledges')} as kept.`);
  if (alreadyHere) parts.push(`${plural(alreadyHere, 'entry was', 'entries were')} already here.`);
  if (differentCheckins) {
    const days = differentCheckins === 1 ? 'a different one for that day' : 'different ones for those days';
    parts.push(`${plural(differentCheckins, "check-in from the file wasn't", "check-ins from the file weren't")} added, because this browser already has ${days}.`);
  }
  if (differentSleep) {
    const days = differentSleep === 1 ? 'that day' : 'those days';
    parts.push(`${plural(differentSleep, "night's sleep from the file wasn't", "nights' sleep from the file weren't")} added, because this browser already has something different for ${days}.`);
  }
  if (overLimit) {
    parts.push(`${plural(overLimit, 'entry was', 'entries were')} left out to stay within Heal's limits, such as three good things a day.`);
  }
  return parts;
}

importInput.addEventListener('change', async () => {
  const file = importInput.files?.[0];
  if (!file) return;
  let text;
  try {
    // An encrypted backup is a little larger than what's inside it.
    if (file.size > MAX_BACKUP_BYTES) {
      announce(dataStatus, 'That file is too large to be a Heal export.');
      return;
    }
    text = await file.text();
  } catch {
    announce(dataStatus, "That file couldn't be read.");
    return;
  } finally {
    // Lets the same file be chosen again.
    importInput.value = '';
  }

  const backup = readBackup(text);
  if (!backup && file.size > MAX_IMPORT_BYTES) {
    announce(dataStatus, 'That file is too large to be a Heal export.');
    return;
  }
  if (backup) {
    if (!canEncrypt()) {
      announce(dataStatus, 'That backup is encrypted, and can only be opened on a secure (https) connection.');
      return;
    }
    const opened = await askToDecrypt(async (passphrase) => {
      const result = await decryptBackup(backup, passphrase);
      return result.ok ? result : { error: result.error };
    });
    importButton.focus();
    if (!opened) {
      announce(dataStatus, 'Import cancelled. Nothing was changed.');
      return;
    }
    text = opened.text;
  }

  const result = parseImport(text);
  if (!result.ok) {
    announce(dataStatus, result.error);
    return;
  }
  const current = page.store.reload();
  let choice = 'replace';
  const enablesReminders = result.data.settings.reminder.enabled && !current.settings.reminder.enabled;
  if (hasAnythingSaved(current) || enablesReminders) {
    choice = await askHowToImport(countEntries(result.data), countEntries(current), enablesReminders);
    importButton.focus();
  }
  if (!choice) {
    announce(dataStatus, 'Import cancelled. Nothing was changed.');
    return;
  }

  let parts;
  let saved;
  if (choice === 'merge') {
    let merged;
    saved = await page.update((data) => {
      merged = mergeData(data, result.data);
      return merged.data;
    });
    parts = mergeMessage(merged);
  } else {
    saved = await page.update(() => result.data);
    parts = [`Imported ${plural(countEntries(result.data), 'entry', 'entries')}.`];
  }
  if (result.skipped) parts.push(skippedMessage(result.skipped));
  if (!saved) parts.push("This browser can't save them, though.");
  announce(dataStatus, parts.join(' '));
});

deleteButton.addEventListener('click', async () => {
  if (!globalThis.confirm('Delete all of your Heal data from this browser? This cannot be undone.')) return;
  const cleared = await page.store.clear();
  forgetTheme();
  page.refresh();
  announce(dataStatus, cleared ? 'All of your Heal data has been deleted from this browser.' : "Your data couldn't be deleted. Try clearing this site's data in your browser settings.");
});
