import { test } from 'node:test';
import assert from 'node:assert/strict';
import { score } from '../src/score.ts';

const v = (title: string, description = '', location = '') => ({ source: 't', externalId: '1', url: 'u', title, description, location });

test('PMM in B2C subscription app in Warsaw is Tier A', () => {
  const s = score(v('Product Marketing Manager (Middle)', 'B2C subscription mobile app, web2app funnels', 'Warsaw, hybrid'));
  assert.equal(s.tier, 'A');
});

test('B2B SaaS is excluded', () => {
  assert.equal(score(v('Product Marketing Manager', 'We are a B2B SaaS platform')).excluded, 'B2B SaaS');
});

test('Head of Growth is penalised below Tier A', () => {
  assert.notEqual(score(v('Head of Growth Marketing', 'subscription app', 'Remote')).tier, 'A');
});

test('Unrelated role gets no tier', () => {
  assert.equal(score(v('Backend Developer', 'Go, Kubernetes', 'Warsaw')).tier, null);
});

test('Sales, BDR, VIP and support roles are excluded by title', () => {
  for (const t of ['Sales Specialist (B2C, Retention)', 'BDR', 'Business Development Manager', 'Specjalista ds. sprzedaży', 'VIP Retention Lead', 'Customer Support and Retention Specialist', 'Key Account Manager'])
    assert.ok(score(v(t, 'B2C subscription app', 'Warsaw')).excluded, t);
  assert.ok(!score(v('CRM Retention Manager', 'B2C subscription app; no sales targets', 'Remote')).excluded);
});

test('her stack adds points and names it', () => {
  const plain = score(v('Growth Marketing Manager', 'B2C app', 'Remote'));
  const stack = score(v('Growth Marketing Manager', 'B2C app; Amplitude, cohort analysis, onboarding quiz, paywall', 'Remote'));
  assert.ok(stack.score > plain.score);
  assert.ok(stack.reasons.some((r) => r.startsWith('стек:')));
});
