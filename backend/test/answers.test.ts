import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formAnswer } from '../src/answers.ts';

const ctx = { company: 'Headway', role: 'Product Marketing Manager', focus: 'onboarding and retention', hypothesis: 'Looking at Headway, my first hypothesis: show the goal in the paywall.' };
const a = (q: string) => formAnswer(q, ctx);

test('questions from her real form get specific answers', () => {
  assert.match(a('What are your general expectations from the role and the company?'), /^From the role: .*onboarding and retention.*From Headway/);
  const p = a('What products have you worked with, and what was your specific role?');
  assert.match(p, /Jenzi.*30% → 36%/);
  assert.match(p, /AboutMatcha.*\$200K/);
  assert.match(p, /150 beta sign-ups/);
});

test('standard questions', () => {
  assert.equal(a('What are your salary expectations?'), 'From $2,200 per month.');
  assert.equal(a('Expected salary (gross)'), 'From $2,200 per month.');
  assert.equal(a('When can you start?'), 'Immediately.');
  assert.equal(a('Are you open to relocation?'), 'Based in Warsaw. Open to hybrid in Warsaw or fully remote.');
  assert.match(a('What is your English level?'), /English: B2\+/);
});

test('why / motivation / hypothesis', () => {
  assert.match(a('Why do you want to join Headway?'), /^Onboarding and retention is exactly/);
  assert.match(a('Why Headway?'), /Headway/);
  assert.match(a('Why are you leaving agency work?'), /moving from agency work into product/);
  assert.equal(a('How would you improve our onboarding?'.replace('onboarding', 'product')), 'show the goal in the paywall.');
  assert.match(a('Tell us about your experience with paywalls'), /show the goal in the paywall/);
  assert.match(a('Describe your biggest achievement'), /30% to 36%/);
});

test('never invents: unknown questions stay empty, no district, no CRO', () => {
  assert.equal(a('Do you have a valid work permit in Poland?'), '');
  assert.equal(a('How did you hear about us?'), '');
  const all = ['expectations', 'products you worked with', 'why join', 'about yourself', 'tools', 'AI', 'team', 'launch', 'partners', 'funnel'].map(a).join(' ');
  assert.doesNotMatch(all, /Wola|CRO|A\/B/);
});

test('no company known', () => {
  assert.match(formAnswer('What are your expectations from the company?', {}), /From the company: a B2C product/);
});

test('performance marketing uses her Meta Ads facts', () => {
  assert.match(a('Describe your performance marketing experience'), /\$10K paid and a \$20K influencer budget/);
  assert.match(a('Have you managed Meta Ads campaigns?'), /Meta Ads/);
});
