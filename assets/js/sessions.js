// Short guided sessions: words on the screen, one at a time, that this device
// can also read aloud. Nothing is recorded, and nothing needs downloading.

export const SESSIONS = Object.freeze([
  {
    id: 'calm',
    title: 'Calm down now',
    description: 'A short pause for when everything feels like too much.',
    steps: [
      { text: "You're here, and that's enough. Let's slow down together.", seconds: 8 },
      { text: 'Put both feet on the floor, or feel what is holding you up.', seconds: 10 },
      { text: 'Let your shoulders drop, and loosen your jaw and hands.', seconds: 10 },
      { text: 'Breathe in gently.', seconds: 4 },
      { text: 'And breathe out slowly.', seconds: 6 },
      { text: 'Breathe in gently.', seconds: 4 },
      { text: 'And breathe out slowly.', seconds: 6 },
      { text: 'Breathe in gently.', seconds: 4 },
      { text: 'And breathe out slowly.', seconds: 6 },
      { text: 'Look around. Name three things you can see.', seconds: 14 },
      { text: 'Listen. Name two things you can hear.', seconds: 12 },
      { text: 'Touch something near you. Is it warm or cool, rough or smooth?', seconds: 12 },
      { text: 'Breathe in gently.', seconds: 4 },
      { text: 'And breathe out slowly.', seconds: 6 },
      { text: 'This feeling can change. You only need to do the next small thing.', seconds: 12 },
    ],
  },
  {
    id: 'first-steps',
    title: 'First steps: noticing your breath',
    description: 'New to this? Start here. You only need to notice.',
    steps: [
      { text: 'Sit or lie however is comfortable. Close your eyes, or rest them on one spot.', seconds: 14 },
      { text: "There's nothing to get right. For a few minutes, you'll simply notice your breath.", seconds: 14 },
      { text: 'Find where you feel your breath most: your nose, your chest or your belly.', seconds: 20 },
      { text: 'Let it come and go by itself. No need to change it.', seconds: 30 },
      { text: "Your mind will wander. That's what minds do. When you notice, come back to the next breath.", seconds: 35 },
      { text: 'Stay with one whole breath: the start, the middle and the end.', seconds: 30 },
      { text: 'Each time you come back is the practice. You are doing it.', seconds: 25 },
      { text: 'Now notice the room around you. Move your fingers and toes, and open your eyes when you are ready.', seconds: 16 },
    ],
  },
  {
    id: 'kind-words',
    title: 'Kind words',
    description: 'A few kind wishes, for yourself and for someone else.',
    steps: [
      { text: 'Get comfortable, and take one slow breath.', seconds: 12 },
      { text: 'Think of someone who is easy to care about. Picture them smiling.', seconds: 20 },
      { text: 'Quietly wish them well. May you be safe. May you be happy.', seconds: 25 },
      { text: 'Now offer yourself the same words. May I be safe. May I be happy.', seconds: 25 },
      { text: "If that feels strange, that's all right. You can just say: I'm doing my best.", seconds: 22 },
      { text: "Think of someone you'll see today or tomorrow, and wish them well too.", seconds: 25 },
      { text: 'Notice how you feel, whatever that is. Then come back to the room.', seconds: 14 },
    ],
  },
  {
    id: 'wind-down',
    title: 'Wind-down: relax your body',
    description: 'A slow journey from your feet to your face, for bedtime.',
    steps: [
      { text: 'Lie down and get comfortable. There is nothing else to do today.', seconds: 18 },
      { text: 'Let your breath slow down by itself.', seconds: 24 },
      { text: 'Notice your feet. Let them grow heavy, and let them rest.', seconds: 30 },
      { text: 'Move up to your legs. Let them sink into the bed.', seconds: 30 },
      { text: 'Notice your hips and lower back. Let the bed carry their weight.', seconds: 30 },
      { text: 'Feel your belly rise and fall. Let it be soft.', seconds: 30 },
      { text: 'Let your shoulders drop away from your ears.', seconds: 30 },
      { text: 'Your arms, your hands, each finger: let them be still.', seconds: 30 },
      { text: 'Loosen your jaw. Let your tongue rest.', seconds: 26 },
      { text: 'Soften your forehead and the space around your eyes.', seconds: 26 },
      { text: 'Your whole body is resting now. If you are still awake, that is fine. Resting is enough.', seconds: 30 },
    ],
  },
]);

export function sessionFor(id) {
  return SESSIONS.find((session) => session.id === id) ?? null;
}

export function sessionSeconds(session) {
  return session.steps.reduce((total, step) => total + step.seconds, 0);
}

export function sessionLength(session) {
  const minutes = Math.max(1, Math.round(sessionSeconds(session) / 60));
  return `About ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
}

// Milliseconds from the start of the session to the start of a step.
export function stepStart(session, index) {
  return session.steps.slice(0, index).reduce((total, step) => total + step.seconds, 0) * 1000;
}

// The step to show after `elapsedMs`, worked out from the time gone by so a
// throttled timer never drifts. Null once the session is over.
export function sessionStep(session, elapsedMs) {
  let left = Math.max(0, elapsedMs) / 1000;
  for (const [index, step] of session.steps.entries()) {
    if (left < step.seconds) return { index, step, secondsLeft: Math.ceil(step.seconds - left) };
    left -= step.seconds;
  }
  return null;
}
