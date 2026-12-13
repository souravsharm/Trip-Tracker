import { readFileSync } from 'node:fs';

export const catalog = readFileSync(new URL('./countries.csv', import.meta.url), 'utf8')
  .trim().split(/\r?\n/).slice(1).map(line => {
    const match = line.match(/^\d+,([A-Z]{2}),(.*)$/);
    if (!match) throw new Error('Invalid country catalog row');
    return { code: match[1], name: match[2].replace(/^"|"$/g, '').replace(/""/g, '"') };
  }).sort((a, b) => a.name.localeCompare(b.name));

const normalize = text => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ');
const aliases = new Map(Object.entries({
  usa: 'US', america: 'US', uk: 'GB', britain: 'GB', uae: 'AE',
  'south korea': 'KR', 'north korea': 'KP', vietnam: 'VN',
  'czechia': 'CZ', 'turkiye': 'TR', 'ivory coast': 'CI', 'taiwan': 'TW'
}));

export function findCountry(input) {
  if (typeof input !== 'string' || !input.trim() || input.length > 100) return { error: 'Enter a valid country name or code.' };
  const value = normalize(input);
  const code = aliases.get(value) || value.toUpperCase();
  const exact = catalog.find(c => c.code === code || normalize(c.name) === value);
  if (exact) return { country: exact };
  const matches = catalog.filter(c => normalize(c.name).includes(value));
  if (matches.length === 1) return { country: matches[0] };
  return { error: matches.length ? 'Multiple matches: ' + matches.slice(0, 6).map(c => c.name).join(', ') + '. Enter a more specific name or code.' : 'Country not found. Choose a name from the available destinations.' };
}
