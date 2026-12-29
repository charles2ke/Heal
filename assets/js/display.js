// Text size, motion and contrast. theme-init.js applies saved choices before the
// page paints, so keep the two in step.

const ATTRIBUTES = { textSize: 'data-text-size', motion: 'data-motion-choice', contrast: 'data-contrast' };
const DEFAULTS = new Set(['normal', 'system']);

export function applyDisplay(display, root = document.documentElement) {
  for (const [name, attribute] of Object.entries(ATTRIBUTES)) {
    if (DEFAULTS.has(display[name])) root.removeAttribute(attribute);
    else root.setAttribute(attribute, display[name]);
  }
}

export function setDisplay(data, name, value) {
  return {
    ...data,
    settings: {
      ...data.settings,
      display: { ...data.settings.display, [name]: value },
      displayExplicit: { ...data.settings.displayExplicit, [name]: true },
    },
  };
}
