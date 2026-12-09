import { test } from 'node:test';
import assert from 'node:assert/strict';
import { netto } from '../src/netto.ts';

test('student under 26 on zlecenie: netto equals brutto under the limit', () => {
  assert.equal(netto(7000, 'zlecenie', true, true).netto, 7000);
});
test('student over 26 on zlecenie pays ZUS, health and PIT', () => {
  const n = netto(10000, 'zlecenie', false, true).netto;
  assert.ok(n > 7000 && n < 7600, String(n));
});
test('UoP 15,000 over 26 is about 10.3-10.7k netto', () => {
  const n = netto(15000, 'uop', false, false).netto;
  assert.ok(n > 10000 && n < 10800, String(n));
});
test('under 26 on UoP saves PIT but still pays ZUS', () => {
  const a = netto(6000, 'uop', true, false), b = netto(6000, 'uop', false, false);
  assert.equal(a.pit, 0); assert.ok(a.zus > 0); assert.ok(a.netto > b.netto);
});
test('above the 85,528 limit the excess is taxed', () => {
  assert.ok(netto(15000, 'zlecenie', true, true).pit > 0);
});
test('works as standalone source for the page', () => {
  const fn = new Function(`return ${netto.toString()}`)();
  assert.equal(fn(7000, 'zlecenie', true, true).netto, 7000);
});
