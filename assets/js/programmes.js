// Gentle programmes: a small thing a day for a week or two, made from what Heal
// already does. Progress counts the days you did it. Missing a day doesn't
// start you again.

export const PROGRAMMES = Object.freeze([
  {
    id: 'kindness-7',
    title: '7 days of kindness',
    days: 7,
    collection: 'kindness',
    description: 'Log one act of kindness a day, big or small.',
    link: { href: 'together.html', text: "See today's idea" },
  },
  {
    id: 'gratitude-14',
    title: '14 days of gratitude',
    days: 14,
    collection: 'gratitude',
    description: 'Note at least one good thing a day.',
    link: { href: 'you.html#gratitude', text: 'Note a good thing' },
  },
]);

export function programmeFor(id) {
  return PROGRAMMES.find((programme) => programme.id === id) ?? null;
}

// Null when it hasn't been started.
export function programmeProgress(data, programme, today) {
  const started = data.settings.programmes.find((item) => item.id === programme.id);
  if (!started) return null;
  const dates = new Set(data[programme.collection].map((entry) => entry.date).filter((date) => date >= started.startedOn && date <= today));
  const done = Math.min(dates.size, programme.days);
  return { startedOn: started.startedOn, done, complete: done === programme.days, doneToday: dates.has(today) };
}

function withProgrammes(data, programmes) {
  return { ...data, settings: { ...data.settings, programmes } };
}

export function leaveProgramme(data, id) {
  const programmeExplicit = [...new Set([...(data.settings.programmeExplicit ?? []), id])];
  return {
    ...data,
    settings: {
      ...data.settings,
      programmes: data.settings.programmes.filter((item) => item.id !== id),
      programmeExplicit,
    },
  };
}

// Starting one again begins from today.
export function startProgramme(data, id, today) {
  const left = leaveProgramme(data, id);
  return withProgrammes(left, [...left.settings.programmes, { id, startedOn: today }]);
}

// Only kindness is shared, and only the count: never what you wrote or felt.
export function canShareProgramme(programme) {
  return programme.collection === 'kindness';
}

export function programmeShare(programme, progress, url) {
  const text = progress.complete
    ? `I finished ${programme.title} with Heal. Want to try it too?`
    : `I've done ${progress.done} of ${programme.title} with Heal. Want to join me?`;
  return { title: programme.title, text, url };
}
