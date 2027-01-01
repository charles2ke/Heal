// Passphrase-encrypted backups, using the browser's own Web Crypto. The key is
// made from the passphrase with PBKDF2, and AES-GCM both hides the export and
// detects any change to it. The passphrase is never saved, so nobody can open
// a backup without it, including whoever made it.

import { APP_ID, MAX_IMPORT_BYTES } from './impact.js';

export const BACKUP_VERSION = 1;
export const MIN_PASSPHRASE = 12;
export const ITERATIONS = 600_000;
// A file sets its own count, so cap it: a huge one would freeze the page.
const MIN_ITERATIONS = 100_000;
const MAX_ITERATIONS = 5_000_000;
const SALT_BYTES = 16;
const IV_BYTES = 12;
const TAG_BYTES = 16;

// Encrypted text is stored as base64, which is a third larger.
export const MAX_BACKUP_BYTES = Math.ceil(MAX_IMPORT_BYTES * 1.4);

export const WRONG_PASSPHRASE = "That passphrase doesn't open this backup, or the file is damaged. Nothing was changed.";
const DAMAGED = "That encrypted backup is damaged, so it can't be opened.";

// Web Crypto is only available on secure (https or localhost) pages.
export function canEncrypt(crypto = globalThis.crypto) {
  return Boolean(crypto?.subtle);
}

function toBase64(bytes) {
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return btoa(binary);
}

function fromBase64(text) {
  if (typeof text !== 'string') return null;
  try {
    return Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
}

// The same passphrase can be typed as different characters on different
// devices, such as an accented letter, so settle on one form.
function passphraseBytes(passphrase) {
  return new TextEncoder().encode(passphrase.normalize('NFC'));
}

async function deriveKey(passphrase, salt, iterations, usage) {
  const material = await crypto.subtle.importKey('raw', passphraseBytes(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, material, { name: 'AES-GCM', length: 256 }, false, [usage]);
}

// The settings are authenticated too, so changing them is noticed.
function headerBytes({ version, iterations, salt, iv }) {
  return new TextEncoder().encode(JSON.stringify([APP_ID, version, iterations, salt, iv]));
}

export function passphraseProblem(passphrase, confirmation) {
  if (Array.from(passphrase.normalize('NFC')).length < MIN_PASSPHRASE) return `Use at least ${MIN_PASSPHRASE} characters. A few unrelated words work well.`;
  if (passphrase !== confirmation) return "The two passphrases don't match.";
  return '';
}

export async function encryptBackup(text, passphrase, iterations = ITERATIONS) {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const header = { version: BACKUP_VERSION, iterations, salt: toBase64(salt), iv: toBase64(iv) };
  const key = await deriveKey(passphrase, salt, iterations, 'encrypt');
  const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: headerBytes(header) }, key, new TextEncoder().encode(text));
  return JSON.stringify({ app: APP_ID, encrypted: true, ...header, ciphertext: toBase64(new Uint8Array(sealed)) }, null, 2);
}

// The backup if the text is an encrypted one, or null for anything else.
export function readBackup(text) {
  try {
    const parsed = JSON.parse(text);
    return parsed?.app === APP_ID && parsed.encrypted === true ? parsed : null;
  } catch {
    return null;
  }
}

// Returns { ok: true, text } or { ok: false, error } with a message to show.
export async function decryptBackup(backup, passphrase) {
  const { version, iterations, salt, iv, ciphertext } = backup;
  if (Number.isInteger(version) && version > BACKUP_VERSION) {
    return { ok: false, error: 'That backup comes from a newer version of Heal. Please reload Heal and try again.' };
  }
  const [saltBytes, ivBytes, sealed] = [salt, iv, ciphertext].map(fromBase64);
  const validIterations = Number.isInteger(iterations) && iterations >= MIN_ITERATIONS && iterations <= MAX_ITERATIONS;
  if (version !== BACKUP_VERSION || !validIterations || saltBytes?.length !== SALT_BYTES || ivBytes?.length !== IV_BYTES || !(sealed?.length > TAG_BYTES)) {
    return { ok: false, error: DAMAGED };
  }
  if (sealed.length - TAG_BYTES > MAX_IMPORT_BYTES) return { ok: false, error: 'That file is too large to be a Heal export.' };
  try {
    const key = await deriveKey(passphrase, saltBytes, iterations, 'decrypt');
    const opened = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ivBytes, additionalData: headerBytes(backup) }, key, sealed);
    return { ok: true, text: new TextDecoder().decode(opened) };
  } catch {
    // AES-GCM can't tell a wrong passphrase from a changed file.
    return { ok: false, error: WRONG_PASSPHRASE };
  }
}

export function backupFilename(today) {
  return `heal-backup-${today}.encrypted.json`;
}
