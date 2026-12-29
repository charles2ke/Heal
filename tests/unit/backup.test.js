import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { WRONG_PASSPHRASE, canEncrypt, decryptBackup, encryptBackup, passphraseProblem, readBackup } from '../../assets/js/backup.js';
import { parseImport } from '../../assets/js/impact.js';

const PASSPHRASE = 'four quiet garden snails';
// The fewest rounds a backup may use, to keep the tests quick.
const ROUNDS = 100_000;
const TEXT = '{"note":"Saw old friends 😄"}';

describe('encrypted backups', () => {
  it('open with the passphrase, and hide what is inside', async () => {
    const file = await encryptBackup(TEXT, PASSPHRASE, ROUNDS);
    assert.ok(!file.includes('friends'));
    assert.ok(!file.includes(PASSPHRASE));
    assert.deepEqual(await decryptBackup(readBackup(file), PASSPHRASE), { ok: true, text: TEXT });
  });

  it("don't open with another passphrase, or as a plain export", async () => {
    const file = await encryptBackup(TEXT, PASSPHRASE, ROUNDS);
    for (const guess of ['', `${PASSPHRASE} `, PASSPHRASE.toUpperCase()]) {
      assert.deepEqual(await decryptBackup(readBackup(file), guess), { ok: false, error: WRONG_PASSPHRASE });
    }
    assert.equal(parseImport(file).ok, false);
  });

  it('are different every time, even for the same data and passphrase', async () => {
    const [first, second] = (await Promise.all([1, 2].map(() => encryptBackup(TEXT, PASSPHRASE, ROUNDS)))).map(readBackup);
    for (const key of ['salt', 'iv', 'ciphertext']) assert.notEqual(first[key], second[key]);
  });

  it("don't open if anything in them was changed", async () => {
    const backup = readBackup(await encryptBackup(TEXT, PASSPHRASE, ROUNDS));
    const flipped = `${backup.ciphertext[0] === 'A' ? 'B' : 'A'}${backup.ciphertext.slice(1)}`;
    assert.equal((await decryptBackup({ ...backup, ciphertext: flipped }, PASSPHRASE)).ok, false);
    assert.equal((await decryptBackup({ ...backup, iterations: ROUNDS + 1 }, PASSPHRASE)).ok, false);
  });

  it('are refused, not attempted, when their settings make no sense', async () => {
    const backup = readBackup(await encryptBackup(TEXT, PASSPHRASE, ROUNDS));
    for (const change of [{ iterations: 1 }, { iterations: 1e12 }, { salt: 'AA==' }, { iv: 5 }, { ciphertext: '!' }, { version: 'x' }]) {
      const result = await decryptBackup({ ...backup, ...change }, PASSPHRASE);
      assert.match(result.error, /damaged, so it can't be opened/);
    }
    assert.match((await decryptBackup({ ...backup, version: 2 }, PASSPHRASE)).error, /newer version/);
  });

  it('open however an accent was typed', async () => {
    const file = await encryptBackup(TEXT, 'caf\u00e9 au lait please', ROUNDS);
    assert.equal((await decryptBackup(readBackup(file), 'cafe\u0301 au lait please')).ok, true);
  });

  it("tells backups from other files, and knows when it can't encrypt", () => {
    for (const text of ['nope', 'null', '[]', '{"app":"heal","data":{}}', '{"app":"other","encrypted":true}']) assert.equal(readBackup(text), null);
    assert.equal(canEncrypt({}), false);
    assert.equal(canEncrypt(), true);
  });

  it('ask for a long enough passphrase, typed the same twice', () => {
    assert.match(passphraseProblem('too short', 'too short'), /at least 12/);
    assert.match(passphraseProblem(PASSPHRASE, 'something else'), /don't match/);
    assert.equal(passphraseProblem(PASSPHRASE, PASSPHRASE), '');
  });
});
