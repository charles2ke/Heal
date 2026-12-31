import { KINDNESS_IDEAS } from '../data/kindness-ideas.js';
import { addDays, dayLabel, formatDay, formatLongDay, lastNDays } from '../dates.js';
import { ideaIndexForDay } from '../kindness.js';
import { setupReminder } from '../reminder-panel.js';
import { createSessionPlayer } from '../session-dialog.js';
import { SESSIONS, sessionFor, sessionLength } from '../sessions.js';
import { SLEEP_QUALITIES, parseHours, setSleep, sleepFor } from '../sleep.js';
import { SOUNDS, SoundPlayer, soundFor, volumeGain } from '../sounds.js';
import { LIMITS } from '../store.js';
import { setupSupport } from '../support-panel.js';
import { announce, el, hiddenText, startPage } from '../ui.js';
import {
  BREATHING_PATTERNS,
  GROUNDING_STEPS,
  LOW_MOOD,
  addGratitude,
  breathingStep,
  canCheckIn,
  checkinDays,
  checkinFor,
  gratitudeFor,
  moodFor,
  removeGratitude,
  sessionRounds,
  setCheckin,
} from '../wellbeing.js';

const checkinForm = document.getElementById('checkin-form');
const daySelect = document.getElementById('checkin-day');
const legend = document.getElementById('checkin-legend');
const noteInput = document.getElementById('checkin-note');
const sleepLegend = document.getElementById('sleep-legend');
const sleepQuality = document.getElementById('sleep-quality');
const sleepHours = document.getElementById('sleep-hours');
const checkinSubmit = document.getElementById('checkin-submit');
const checkinStatus = document.getElementById('checkin-status');
const nudge = document.getElementById('support-nudge');
const suggestion = document.getElementById('suggestion');
const suggestionText = document.getElementById('suggestion-text');
const suggestionLinks = document.getElementById('suggestion-links');
const suggestionRule = document.getElementById('suggestion-rule');
const weekList = document.getElementById('mood-week');

const gratitudeForm = document.getElementById('gratitude-form');
const gratitudeInput = document.getElementById('gratitude-text');
const gratitudeSubmit = document.getElementById('gratitude-submit');
const gratitudeStatus = document.getElementById('gratitude-status');
const gratitudeHeading = document.getElementById('gratitude-list-heading');
const gratitudeList = document.getElementById('gratitude-list');
const gratitudeEmpty = document.getElementById('gratitude-empty');

const patternSelect = document.getElementById('breathing-pattern');
const patternDescription = document.getElementById('breathing-description');
const lengthSelect = document.getElementById('breathing-length');
const breathingToggle = document.getElementById('breathing-toggle');
const circle = document.getElementById('breath-circle');
const countLabel = document.getElementById('breath-count');
const phaseLabel = document.getElementById('breath-phase');
const cyclesLabel = document.getElementById('breath-cycles');

const groundStep = document.getElementById('ground-step');
const groundCount = document.getElementById('ground-count');
const groundPrompt = document.getElementById('ground-prompt');
const groundHint = document.getElementById('ground-hint');
const groundSupport = document.getElementById('ground-support');
const groundBack = document.getElementById('ground-back');
const groundNext = document.getElementById('ground-next');

sleepQuality.append(...SLEEP_QUALITIES.map(({ value, label }) => el('option', { attrs: { value }, text: label })));

const moodInputs = [...checkinForm.querySelectorAll('input[name="mood"]')];

// The day being checked in for, the day the list of days to choose from was
// made on, the day the form was last filled in for, and whether it has changes
// that aren't saved yet.
let checkinDate = null;
let choicesDate = null;
let formDate = null;
let formEdited = false;
let sleepEdited = false;
let sleepRevision = 0;

// When the day changes, "Today" moves on to the new day and starts blank. An
// earlier day stays chosen while it's still in the list, and so does a day with
// unsaved changes, so a note started just before midnight isn't lost.
function updateDayChoices(today) {
  if (choicesDate === today) return;
  const days = checkinDays(today);
  if ((checkinDate === choicesDate && !formEdited) || !days.includes(checkinDate)) checkinDate = today;
  choicesDate = today;
  daySelect.replaceChildren(...days.map((date) => el('option', { attrs: { value: date }, text: dayLabel(date, today) })));
  daySelect.value = checkinDate;
}

function fillCheckinForm(data, date) {
  const checkin = checkinFor(data, date);
  for (const input of moodInputs) input.checked = Number(input.value) === checkin?.mood;
  noteInput.value = checkin?.note ?? '';
  const night = sleepFor(data, date);
  sleepQuality.value = String(night?.quality ?? '');
  sleepHours.value = String(night?.hours ?? '');
  formDate = date;
  formEdited = false;
  sleepEdited = false;
  sleepRevision += 1;
}

function feelingQuestion(date, today) {
  if (date === today) return 'How are you feeling today?';
  if (date === addDays(today, -1)) return 'How did you feel yesterday?';
  return `How did you feel on ${formatLongDay(date)}?`;
}

function sleepQuestion(date, today) {
  if (date === today) return 'How did you sleep last night?';
  // The night that ended yesterday morning.
  if (date === addDays(today, -1)) return 'How did you sleep the night before last?';
  return `How did you sleep the night before ${formatLongDay(date)}?`;
}

// For the middle of a sentence: "yesterday" or "Sunday 8 March".
function inSentence(date, today) {
  return date === addDays(today, -1) ? 'yesterday' : formatLongDay(date);
}

function renderWeek(data, today) {
  weekList.replaceChildren(
    ...lastNDays(7, today).map((date) => {
      const mood = moodFor(checkinFor(data, date)?.mood);
      const isToday = date === today;
      // Today keeps its short day name so the strip fits a 320px screen, and is marked instead.
      return el(
        'li',
        { className: mood ? `day mood-${mood.value}` : 'day', attrs: { 'aria-current': isToday && 'date' } },
        el('span', { className: 'day-name', text: formatDay(date, { weekday: 'short' }) }, isToday && hiddenText(' (today)')),
        el('span', { className: 'day-mood', attrs: { 'aria-hidden': 'true' }, text: mood ? mood.emoji : '–' }),
        hiddenText(mood ? `: ${mood.label}` : ': no check-in'),
      );
    }),
  );
}

// One fixed rule, shown with the suggestion: a low check-in today suggests
// something short to do. Nothing else about you is looked at.
function renderSuggestion(data, today) {
  const mood = checkinFor(data, today)?.mood;
  const show = mood <= LOW_MOOD && checkinDate === today && data.settings.suggestionHiddenOn !== today;
  suggestion.hidden = !show;
  if (!show) return;
  const link = (href, text) => el('a', { attrs: { href }, text });
  if (mood === 1) {
    suggestionText.textContent = 'Something small that might help right now:';
    suggestionLinks.replaceChildren(link('#calm', 'Take two minutes to calm down'), link('#ground', 'Ground yourself'));
  } else {
    suggestionText.textContent = `Something small you could try: a few slow breaths, or a little kindness. ${KINDNESS_IDEAS[ideaIndexForDay(today)].text}`;
    suggestionLinks.replaceChildren(link('#breathe', 'Breathe'), link('together.html', "See today's act of kindness"));
  }
  suggestionRule.textContent = `Why this? You checked in as “${moodFor(mood).label}” today, and Heal always suggests this after that answer. It's a fixed rule in this browser, and isn't medical advice.`;
}

function renderGratitude(data, today) {
  const entries = gratitudeFor(data, today);
  gratitudeList.replaceChildren(
    ...entries.map((entry) =>
      el(
        'li',
        { className: 'entry' },
        el('span', { className: 'entry-text', text: entry.text }),
        el(
          'button',
          { className: 'link-button', attrs: { type: 'button' }, on: { click: () => removeEntry(entry.id) } },
          'Remove',
          hiddenText(` “${entry.text}”`),
        ),
      ),
    ),
  );
  gratitudeEmpty.hidden = entries.length > 0;
  const full = entries.length >= LIMITS.gratitudePerDay;
  gratitudeInput.disabled = full;
  gratitudeSubmit.disabled = full;
  gratitudeInput.placeholder = full ? "That's three good things today. Come back tomorrow!" : '';
}

function render(store, today) {
  const { data } = store;
  updateDayChoices(today);
  if (formDate !== checkinDate) fillCheckinForm(data, checkinDate);
  const checkin = checkinFor(data, checkinDate);
  legend.textContent = feelingQuestion(checkinDate, today);
  sleepLegend.textContent = sleepQuestion(checkinDate, today);
  checkinSubmit.textContent = checkin ? 'Update check-in' : 'Save check-in';
  nudge.hidden = !(checkin && checkin.mood <= LOW_MOOD);
  renderSuggestion(data, today);
  renderWeek(data, today);
  renderGratitude(data, today);
  reminder.render(data);
  support.render(data);
}

const reminder = setupReminder(() => page);
const support = setupSupport(() => page);
const page = startPage(render);

checkinForm.addEventListener('input', (event) => {
  if (event.target !== daySelect) formEdited = true;
  if (event.target === sleepQuality || event.target === sleepHours) {
    sleepEdited = true;
    sleepRevision += 1;
  }
});

daySelect.addEventListener('change', () => {
  checkinDate = daySelect.value;
  checkinStatus.textContent = '';
  page.refresh();
});

checkinForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const selected = moodInputs.find((input) => input.checked);
  if (!selected) {
    announce(checkinStatus, checkinDate === page.today() ? "Choose how you're feeling first." : 'Choose how you felt first.');
    moodInputs[0].focus();
    return;
  }
  const hours = sleepHours.validity.badInput ? NaN : parseHours(sleepHours.value);
  if (Number.isNaN(hours)) {
    announce(checkinStatus, 'Enter the hours you slept as a number from 0 to 24, to the nearest half hour, or leave it blank.');
    sleepHours.focus();
    return;
  }
  const quality = sleepQuality.value ? Number(sleepQuality.value) : null;
  const today = page.today();
  const date = checkinDate;
  const note = noteInput.value;
  // Only reachable if the clock moves on (or back) between renders.
  if (!canCheckIn(date, today)) {
    page.refresh();
    announce(checkinStatus, 'Choose a day from the last week.');
    daySelect.focus();
    return;
  }
  const existed = Boolean(checkinFor(page.store.data, date));
  const saveSleep = sleepEdited;
  const submittedSleepRevision = sleepRevision;
  const saved = await page.update((data) => {
    const updated = setCheckin(data, { date, mood: Number(selected.value), note });
    // An untouched sleep form may be older than a night saved in another tab.
    return saveSleep ? setSleep(updated, { date, quality, hours }) : updated;
  });
  if (sleepRevision === submittedSleepRevision) sleepEdited = false;
  formEdited = false;
  if (!saved) announce(checkinStatus, "Check-in noted, but this browser can't save it.");
  else if (date !== today) {
    const day = inSentence(date, today);
    announce(checkinStatus, existed ? `Check-in for ${day} updated.` : `Check-in saved for ${day}.`);
  } else announce(checkinStatus, existed ? 'Check-in updated.' : 'Check-in saved. Thank you for taking a moment for yourself.');
});

document.getElementById('suggestion-hide').addEventListener('click', async () => {
  const today = page.today();
  await page.update((data) => ({ ...data, settings: { ...data.settings, suggestionHiddenOn: today } }));
  announce(checkinStatus, 'Suggestions hidden for today.');
  checkinSubmit.focus();
});

async function removeEntry(id) {
  await page.update((data) => removeGratitude(data, id));
  announce(gratitudeStatus, 'Removed.');
  gratitudeHeading.focus();
}

gratitudeForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const text = gratitudeInput.value;
  if (!text.trim()) {
    announce(gratitudeStatus, 'Write something good first, however small.');
    gratitudeInput.focus();
    return;
  }
  const today = page.today();
  let added = false;
  const saved = await page.update((data) => {
    const next = addGratitude(data, { date: today, text });
    added = next !== data;
    return next;
  });
  if (!added) {
    announce(gratitudeStatus, "You've already noted three good things today.");
    return;
  }
  gratitudeInput.value = '';
  // The form is disabled once today's three are in, so move focus to the list.
  const full = gratitudeInput.disabled;
  if (!saved) announce(gratitudeStatus, "Added, but this browser can't save it.");
  else announce(gratitudeStatus, full ? "Added. That's your three good things for today." : 'Added.');
  if (full) gratitudeHeading.focus();
});

// Breathing. Each phase is worked out from the time since Start, so a slow or
// throttled timer never makes the guide drift.
let timer = null;
let startedAt = 0;
let shownPhase = '';
// Rounds in this session, or 0 to keep going until Stop.
let rounds = 0;

function breathingPattern() {
  return BREATHING_PATTERNS[patternSelect.value] ?? BREATHING_PATTERNS.box;
}

function describePattern() {
  patternDescription.textContent = breathingPattern().description;
}

function roundsDone(count) {
  return count ? `Rounds completed: ${count}` : '';
}

function tick() {
  const step = breathingStep(breathingPattern(), performance.now() - startedAt);
  if (rounds && step.cycles >= rounds) {
    stopBreathing(rounds, 'Session complete. Well done.');
    return;
  }
  const phaseKey = `${step.cycles}:${step.index}`;
  if (phaseKey !== shownPhase) {
    shownPhase = phaseKey;
    circle.style.setProperty('--phase-seconds', `${step.phase.seconds}s`);
    circle.dataset.motion = step.phase.motion;
    phaseLabel.textContent = step.phase.label;
    cyclesLabel.textContent = rounds ? `Round ${step.cycles + 1} of ${rounds}` : roundsDone(step.cycles);
  }
  countLabel.textContent = String(step.secondsLeft);
}

function startBreathing() {
  rounds = sessionRounds(breathingPattern(), Number(lengthSelect.value));
  startedAt = performance.now();
  shownPhase = '';
  breathingToggle.textContent = 'Stop';
  patternSelect.disabled = true;
  lengthSelect.disabled = true;
  tick();
  timer = setInterval(tick, 200);
}

function stopBreathing(completed, message) {
  clearInterval(timer);
  timer = null;
  breathingToggle.textContent = 'Start';
  patternSelect.disabled = false;
  lengthSelect.disabled = false;
  delete circle.dataset.motion;
  countLabel.textContent = '';
  cyclesLabel.textContent = roundsDone(completed);
  phaseLabel.textContent = message;
}

breathingToggle.addEventListener('click', () => {
  if (!timer) {
    startBreathing();
    return;
  }
  const { cycles } = breathingStep(breathingPattern(), performance.now() - startedAt);
  stopBreathing(cycles, 'Well done. Press Start whenever you need another moment.');
});
patternSelect.addEventListener('change', describePattern);
describePattern();

// Grounding. Nothing is saved: it's a moment for you, not something to record.
// The step is -1 before you begin and GROUNDING_STEPS.length once you finish.
let groundIndex = -1;

function groundButtonLabel(index) {
  if (index >= GROUNDING_STEPS.length) return 'Begin again';
  if (index === GROUNDING_STEPS.length - 1) return 'Finish';
  return 'Next';
}

function showGrounding(index) {
  groundIndex = index;
  const step = GROUNDING_STEPS[index];
  const finished = !step;
  groundStep.textContent = finished ? '' : `Step ${index + 1} of ${GROUNDING_STEPS.length}`;
  groundCount.textContent = finished ? '✓' : String(step.count);
  groundCount.hidden = false;
  groundPrompt.textContent = finished ? 'Well done. Take a slow breath, and notice how you feel now.' : step.prompt;
  groundHint.textContent = finished ? '' : step.hint;
  groundSupport.hidden = !finished;
  groundBack.hidden = finished || index === 0;
  groundNext.textContent = groundButtonLabel(index);
}

groundNext.addEventListener('click', () => {
  showGrounding(groundIndex >= GROUNDING_STEPS.length ? 0 : groundIndex + 1);
});

groundBack.addEventListener('click', () => {
  showGrounding(groundIndex - 1);
  // Back is hidden on the first step, so keep focus on the exercise.
  if (groundBack.hidden) groundNext.focus();
});

// Soothing sounds. Like grounding, nothing is saved. Sounds keep playing when
// the page is in the background, so they can help you fall asleep.
const soundList = document.getElementById('sound-list');
const soundVolume = document.getElementById('sound-volume');
const soundTimer = document.getElementById('sound-timer');
const soundStatus = document.getElementById('sound-status');
const player = new SoundPlayer();
let soundTimeout = null;

function timerText(minutes) {
  if (!minutes) return '';
  return minutes === 60 ? ' It will stop after 1 hour.' : ` It will stop after ${minutes} minutes.`;
}

function showPlaying() {
  const playing = player.playing?.id;
  for (const button of soundList.querySelectorAll('button')) {
    const pressed = button.dataset.sound === playing;
    button.setAttribute('aria-pressed', String(pressed));
    button.querySelector('.sound-state').textContent = pressed ? 'Playing' : 'Play';
  }
}

function setSoundTimer() {
  clearTimeout(soundTimeout);
  soundTimeout = null;
  const minutes = Number(soundTimer.value);
  if (!player.playing || !minutes) return;
  soundTimeout = setTimeout(() => {
    const { label } = player.playing;
    stopSound();
    announce(soundStatus, `${label} stopped after ${minutes === 60 ? '1 hour' : `${minutes} minutes`}.`);
  }, minutes * 60_000);
}

function stopSound() {
  player.stop();
  clearTimeout(soundTimeout);
  soundTimeout = null;
  showPlaying();
}

function toggleSound(id) {
  const sound = soundFor(id);
  if (player.playing?.id === id) {
    stopSound();
    announce(soundStatus, `${sound.label} stopped.`);
    return;
  }
  try {
    player.play(sound);
  } catch {
    stopSound();
    announce(soundStatus, "Sorry, this browser couldn't play that sound.");
    return;
  }
  showPlaying();
  setSoundTimer();
  announce(soundStatus, `Playing ${sound.label}.${timerText(Number(soundTimer.value))}`);
}

soundList.replaceChildren(
  ...SOUNDS.map((sound) =>
    el(
      'li',
      {},
      el(
        'button',
        {
          className: 'sound-button',
          attrs: {
            type: 'button',
            'aria-pressed': 'false',
            'aria-labelledby': `sound-${sound.id}-label`,
            'aria-describedby': `sound-${sound.id}-description`,
            'data-sound': sound.id,
            disabled: !player.supported,
          },
          on: { click: () => toggleSound(sound.id) },
        },
        el('span', { className: 'sound-emoji', attrs: { 'aria-hidden': 'true' }, text: sound.emoji }),
        el('span', { className: 'sound-label', attrs: { id: `sound-${sound.id}-label` }, text: sound.label }),
        el('span', { className: 'sound-description', attrs: { id: `sound-${sound.id}-description` }, text: sound.description }),
        el('span', { className: 'sound-state', attrs: { 'aria-hidden': 'true' }, text: 'Play' }),
      ),
    ),
  ),
);

if (player.supported) {
  player.setVolume(volumeGain(soundVolume.value));
} else {
  document.getElementById('sounds-unsupported').hidden = false;
  soundVolume.disabled = true;
  soundTimer.disabled = true;
}

soundVolume.addEventListener('input', () => player.setVolume(volumeGain(soundVolume.value)));
soundTimer.addEventListener('change', () => {
  setSoundTimer();
  if (player.playing) announce(soundStatus, `Playing ${player.playing.label}.${timerText(Number(soundTimer.value))}`);
});

// Guided sessions. Like the rest of these, nothing is saved.
const sessions = createSessionPlayer();
const sessionList = document.getElementById('session-list');

// Calming down and winding down have their own places on the page.
sessionList.replaceChildren(
  ...SESSIONS.filter(({ id }) => id !== 'calm' && id !== 'wind-down').map((session) =>
    el(
      'li',
      {},
      el(
        'button',
        {
          className: 'sound-button session-button',
          attrs: { type: 'button', 'aria-describedby': `session-${session.id}-description` },
          on: { click: () => sessions.start(session) },
        },
        el('span', { className: 'sound-label', text: session.title }),
        el('span', { className: 'sound-description', attrs: { id: `session-${session.id}-description` }, text: `${session.description} ${sessionLength(session)}.` }),
      ),
    ),
  ),
);

document.querySelector('[data-session="calm"]').addEventListener('click', () => sessions.start(sessionFor('calm')));

// A link or app shortcut to #calm starts it straight away. The address is tidied
// so that reloading the page doesn't start it again.
function startFromAddress() {
  if (location.hash !== '#calm') return;
  history.replaceState(null, '', location.pathname + location.search);
  sessions.start(sessionFor('calm'));
}
globalThis.addEventListener('hashchange', startFromAddress);
startFromAddress();

const windDownSound = document.getElementById('wind-down-sound');
const windDownTimer = document.getElementById('wind-down-timer');
windDownSound.replaceChildren(
  ...SOUNDS.map((sound) => el('option', { attrs: { value: sound.id }, text: sound.label })),
  el('option', { attrs: { value: '' }, text: 'Nothing' }),
);
if (!player.supported) {
  windDownSound.value = '';
  windDownSound.disabled = true;
  windDownTimer.disabled = true;
}

document.getElementById('wind-down-start').addEventListener('click', () => {
  const sound = soundFor(windDownSound.value);
  let soundUnavailable = false;
  let notice = '';
  if (sound) {
    const previousContext = player.context;
    try {
      player.prepare();
    } catch {
      soundUnavailable = true;
      notice = "Sorry, this browser couldn't prepare the sound. Your wind-down session will continue without it.";
      if (!previousContext && player.context) {
        const context = player.context;
        player.context = null;
        player.master = null;
        try {
          context.close?.()?.catch(() => {});
        } catch {
          // The session can continue even if the audio context cannot be closed.
        }
      }
      announce(soundStatus, notice);
    }
  }
  sessions.start(sessionFor('wind-down'), () => {
    if (!sound) return 'Sleep well.';
    if (soundUnavailable) return "Sleep well. Sorry, this browser couldn't play that sound.";
    soundTimer.value = windDownTimer.value;
    if (player.playing?.id === sound.id) setSoundTimer();
    else toggleSound(sound.id);
    return player.playing
      ? `Sleep well. Playing ${sound.label}.${timerText(Number(windDownTimer.value))}`
      : "Sleep well. Sorry, this browser couldn't play that sound.";
  }, notice);
});
