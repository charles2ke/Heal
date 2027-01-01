// Free helplines by country, for people to choose from. Heal never works out
// where someone is.
//
// Review this list every six months (.github/workflows/support-review.yml opens
// an issue to ask for it): check each number on the helpline's own website, then
// update LAST_REVIEWED and set CHECKED_ON_OFFICIAL_SITES to true.
//
// For this review the official sites couldn't be reached. Helpline and emergency
// numbers were compared with published listings instead, and most of the links
// haven't been opened.

export const LAST_REVIEWED = '2026-12-29';
export const CHECKED_ON_OFFICIAL_SITES = false;

export const FIND_A_HELPLINE = 'https://findahelpline.com';

export const SUPPORT = Object.freeze([
  { code: 'AU', country: 'Australia', emergency: '000', name: 'Lifeline', phone: '13 11 14', url: 'https://www.lifeline.org.au/' },
  { code: 'CA', country: 'Canada', emergency: '911', name: '9-8-8: Suicide Crisis Helpline', phone: '988', url: 'https://988.ca/' },
  { code: 'FR', country: 'France', emergency: '112', name: '3114', phone: '3114', url: 'https://3114.fr/', language: 'French' },
  { code: 'DE', country: 'Germany', emergency: '112', name: 'TelefonSeelsorge', phone: '0800 111 0 111', url: 'https://www.telefonseelsorge.de/', language: 'German' },
  { code: 'IN', country: 'India', emergency: '112', name: 'Tele MANAS', phone: '14416', url: 'https://telemanas.mohfw.gov.in/' },
  { code: 'IE', country: 'Ireland', emergency: '112', name: 'Samaritans', phone: '116 123', url: 'https://www.samaritans.org/' },
  { code: 'NL', country: 'Netherlands', emergency: '112', name: '113 Zelfmoordpreventie', phone: '113', url: 'https://www.113.nl/', language: 'Dutch' },
  { code: 'NZ', country: 'New Zealand', emergency: '111', name: '1737, need to talk?', phone: '1737', url: 'https://1737.org.nz/' },
  { code: 'ZA', country: 'South Africa', emergency: '112', emergencyNote: 'from a mobile phone', name: 'SADAG', phone: '0800 567 567', url: 'https://www.sadag.org/' },
  { code: 'ES', country: 'Spain', emergency: '112', name: 'Línea 024', phone: '024', url: 'https://www.sanidad.gob.es/linea024/home.htm', language: 'Spanish' },
  { code: 'GB', country: 'United Kingdom', emergency: '999', name: 'Samaritans', phone: '116 123', url: 'https://www.samaritans.org/' },
  { code: 'US', country: 'United States', emergency: '911', name: '988 Suicide & Crisis Lifeline', phone: '988', url: 'https://988lifeline.org/' },
]);

export function supportFor(code) {
  return SUPPORT.find((item) => item.code === code) ?? null;
}

export function telLink(phone) {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}
