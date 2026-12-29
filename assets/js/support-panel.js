// Support for the country someone chooses. Heal never guesses where they are,
// and the choice stays in this browser.

import { CHECKED_ON_OFFICIAL_SITES, LAST_REVIEWED, SUPPORT, supportFor, telLink } from './data/support.js';
import { formatDay } from './dates.js';
import { setCountry } from './store.js';
import { el, externalLink } from './ui.js';

export function setupSupport(getPage) {
  const select = document.getElementById('support-country');
  const local = document.getElementById('support-local');
  select.append(...SUPPORT.map(({ code, country }) => el('option', { attrs: { value: code }, text: country })));

  const reviewed = formatDay(LAST_REVIEWED, { day: 'numeric', month: 'long', year: 'numeric' });
  document.getElementById('support-reviewed').textContent = CHECKED_ON_OFFICIAL_SITES
    ? `Numbers last checked on ${reviewed}. They can change, so if one doesn't work, use Find a Helpline.`
    : `Numbers compared with published lists on ${reviewed}, not yet with each helpline's own website. They can change, so if one doesn't work, use Find a Helpline.`;

  function render(data) {
    const support = supportFor(data.settings.country);
    select.value = support?.code ?? '';
    const phone = (number) => el('a', { attrs: { href: telLink(number) }, text: number });
    local.replaceChildren(
      ...(support
        ? [
            el('p', {}, 'Emergency: ', el('strong', {}, phone(support.emergency)), support.emergencyNote ? ` (${support.emergencyNote})` : null),
            el(
              'p',
              {},
              'To talk to someone: ',
              el('strong', {}, externalLink(support.url, support.name)),
              ', call ',
              el('strong', {}, phone(support.phone)),
              support.language ? ` (in ${support.language})` : null,
              '.',
            ),
          ]
        : []),
    );
  }

  select.addEventListener('change', () => {
    const country = select.value || null;
    getPage().update((data) => setCountry(data, country));
  });

  return { render };
}
