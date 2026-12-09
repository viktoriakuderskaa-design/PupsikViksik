import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tailorCv, isBanned } from '../src/tailor.ts';

const base = `Viktoria K.
Product & Growth Marketer

EXPERIENCE
Marketing Manager, EdTech app (2023–now)
- Ran Instagram content and influencer campaigns
- Built partner channel that brings 70% of revenue
- Improved onboarding emails and push for retention
- Ran CRO sprints on the landing page
- A/B tests on paywall lifted conversion by 12%

SKILLS
Skills: Figma, Canva, Amplitude, SQL, Notion`;

test('drops CRO and A/B percentages', () => {
  assert.ok(isBanned('- Ran CRO sprints'));
  assert.ok(isBanned('- A/B tests on paywall lifted conversion by 12%'));
  assert.ok(!isBanned('- Built partner channel that brings 70% of revenue'));
  const { text } = tailorCv(base, { title: 'PMM', description: 'paywall' });
  assert.ok(!/CRO|A\/B/.test(text));
});

test('reorders bullets by fit, keeps every true line', () => {
  const { text, matched } = tailorCv(base, { title: 'Retention & Lifecycle Manager', description: 'Own onboarding, push and email lifecycle. Amplitude, SQL.' });
  const bl = text.split('\n').filter((l) => l.startsWith('- '));
  assert.match(bl[0], /onboarding emails and push/);
  assert.equal(bl.length, 3);
  assert.match(text, /Skills: Amplitude, SQL, Figma/);
  assert.ok(matched.includes('onboarding'));
  for (const l of text.split('\n')) assert.ok(base.includes(l.split(': ')[0]), l);
});

test('stable when nothing matches', () => {
  const { text } = tailorCv(base, { title: 'Accountant', description: '' });
  assert.match(text, /- Ran Instagram content[\s\S]*- Built partner/);
});
