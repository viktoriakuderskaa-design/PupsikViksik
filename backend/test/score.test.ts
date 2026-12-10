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

test('years of experience: parsed from EN, UA and PL', async () => {
  const { yearsRequired } = await import('../src/score.ts');
  assert.equal(yearsRequired('Requirements 5+ years of experience in growth'), 5);
  assert.equal(yearsRequired('Що важливо: Від 3-х років досвіду в Product'), 3);
  assert.equal(yearsRequired('Experience: 1.5–3 years in CRM / Retention'), 1.5);
  assert.equal(yearsRequired('min. 5 lat doświadczenia'), 5);
  assert.equal(yearsRequired('IT-компанія. З 2016 року ми запускаємо'), null);
  assert.equal(yearsRequired('4 роки на ринку — стабільність'), null);
  assert.equal(yearsRequired('Вже 12 років ми допомагаємо брендам'), null);
});

test('5+ years and Senior/Lead are excluded, up to 3 years is preferred', () => {
  assert.ok(score(v('Growth Marketing Manager', 'B2C app. Must-have: 5+ years of experience', 'Remote')).excluded);
  assert.ok(score(v('Senior Product Marketing Manager', 'B2C app', 'Remote')).excluded);
  assert.ok(score(v('Retention Team Lead', 'B2C app', 'Remote')).excluded);
  assert.ok(!score(v('Strong Middle / Senior Product Marketing Analyst', 'B2C', 'Remote')).excluded);
  const junior = score(v('Growth Marketing Manager', 'B2C subscription app. 2+ years of experience', 'Remote'));
  const four = score(v('Growth Marketing Manager', 'B2C subscription app. 4+ years of hands-on experience', 'Remote'));
  assert.ok(junior.score > four.score);
  assert.ok(junior.reasons.includes('досвід: 2+ роки'));
});

test('iGaming CRM retention, other-market GEO and other required languages are excluded', () => {
  assert.equal(score(v('Retention Manager', 'Turn a new user into a loyal player. iGaming product.', 'Remote')).excluded, 'CRM-ретеншн в iGaming');
  assert.ok(!score(v('Product Marketing Manager', 'iGaming product, B2C', 'Remote')).excluded);
  assert.ok(score(v('Retention Manager (Italy GEO)', 'B2C app', 'Remote')).excluded);
  assert.ok(score(v('Retention Manager (Spanish-speaking)', 'B2C app', 'Remote')).excluded);
  assert.equal(score(v('Growth Manager', 'B2C app. Іспанська: усна B2+/C1', 'Remote')).excluded, 'потрібна інша мова');
  assert.equal(score(v('Growth Manager', 'B2C app. Fluent German is a must.', 'Remote')).excluded, 'потрібна інша мова');
  assert.ok(!score(v('Growth Manager', 'B2C subscription app. Fluent English and Polish.', 'Warsaw')).excluded);
});

test('Plain Marketing Manager in Warsaw at mid level gets Tier B, not hidden', () => {
  const s = score({ source: 'nofluff', externalId: 'm1', url: 'u', title: 'Marketing Manager (Mid)', location: 'Warszawa', remote: false, description: 'marketing' });
  assert.equal(s.tier, 'B');
  assert.ok(s.reasons.includes('роль: маркетинг'));
});
