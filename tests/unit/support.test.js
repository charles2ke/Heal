import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { LAST_REVIEWED, SUPPORT, supportFor, telLink } from '../../assets/js/data/support.js';
import { isDateKey } from '../../assets/js/dates.js';

describe('support by country', () => {
  it('has complete entries, in order of country', () => {
    assert.ok(isDateKey(LAST_REVIEWED));
    assert.equal(new Set(SUPPORT.map(({ code }) => code)).size, SUPPORT.length);
    const countries = SUPPORT.map(({ country }) => country);
    assert.deepEqual(countries, [...countries].sort());
    for (const { code, name, phone, emergency, url } of SUPPORT) {
      assert.match(code, /^[A-Z]{2}$/);
      assert.ok(name, code);
      assert.match(telLink(phone), /^tel:\d{3,}$/, code);
      assert.match(telLink(emergency), /^tel:\d{3}$/, code);
      assert.equal(new URL(url).protocol, 'https:', code);
    }
  });

  it('knows nothing about other countries', () => {
    assert.equal(supportFor(null), null);
    assert.equal(supportFor('XX'), null);
  });
});
