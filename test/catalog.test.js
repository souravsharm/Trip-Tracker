import test from 'node:test';
import assert from 'node:assert/strict';
import { catalog, findCountry } from '../catalog.js';
test('all 247 bundled destinations have unique codes', () => {
  assert.equal(catalog.length, 247);
  assert.equal(new Set(catalog.map(c => c.code)).size, 247);
});
test('exact matches and aliases', () => {
  for (const [input, code] of [['Australia','AU'],['au','AU'],['USA','US'],['UK','GB'],['Vietnam','VN'],['South Korea','KR'],['Iceland','IS'],['Hong Kong','HK']]) assert.equal(findCountry(input).country.code, code);
});
test('ambiguous, invalid and empty values do not select arbitrary countries', () => {
  for (const input of ['United', 'Korea', '', undefined, [], 'not-a-country']) assert.ok(findCountry(input).error);
});
