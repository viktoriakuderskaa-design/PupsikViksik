import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRemotive, parseJobicy, parseHimalayas, parseWwr } from '../src/sources/remote.ts';
import { score } from '../src/score.ts';

const base = { source: 'x', externalId: '1', url: 'https://x' };

test('traffic-buying jobs are always out, whatever the title wording', () => {
  for (const title of ['User Acquisition Manager (AI RnD)', 'UAM / Growth Marketing Manager', 'Media Buyer (Mobile UA)', 'Growth App Specialist (Performance Marketing / User Acquisition)',
    'Performance Marketing Specialist (Meta Ads)', 'UA Manager', 'Affiliate Manager', 'Paid Social Manager', 'Медіабаєр'])
    assert.match(score({ ...base, title, description: 'B2C subscription app, remote' }).excluded ?? '', /закупівля трафіку/, title);
});

test('a "Growth" title whose text is all user acquisition or media buying is out', () => {
  const ua = 'You will own user acquisition. Scale user acquisition on Meta. Report user acquisition KPIs.';
  assert.match(score({ ...base, title: 'Growth Marketing Manager', description: ua }).excluded ?? '', /закупівля трафіку/);
  assert.match(score({ ...base, title: 'Growth Manager', description: 'Daily media buying on TikTok' }).excluded ?? '', /закупівля трафіку/);
  // A PMM job that mentions working with the UA team stays.
  const pmm = score({ ...base, title: 'Product Marketing Manager', description: 'B2C subscription app; work with the user acquisition team. Remote Europe.' });
  assert.equal(pmm.excluded, undefined);
  assert.ok(pmm.tier);
});

test('her roles still pass and score high', () => {
  for (const title of ['Lifecycle Marketing Specialist', 'Activation Manager', 'Growth Marketing Manager (Mental Health Unit)', 'Product Growth Manager'])
    assert.ok(score({ ...base, title, location: 'Warsaw', description: 'B2C subscription mobile app, onboarding, paywall' }).tier, title);
});

test('Remotive keeps her titles open to Europe only', () => {
  const json = { jobs: [
    { id: 1, url: 'https://remotive.com/1', title: 'Product Marketing Manager', company_name: 'Acme', candidate_required_location: 'Europe', description: '<p>B2C app</p>', publication_date: '2026-12-15T10:00:00' },
    { id: 2, url: 'https://remotive.com/2', title: 'Product Marketing Manager', company_name: 'Far', candidate_required_location: 'USA only' },
    { id: 3, url: 'https://remotive.com/3', title: 'User Acquisition Manager', company_name: 'Ads', candidate_required_location: 'Worldwide' },
  ] };
  const v = parseRemotive(json);
  assert.deepEqual(v.map((x) => x.company), ['Acme']);
  assert.equal(v[0].description, 'B2C app');
});

test('Jobicy, Himalayas and We Work Remotely map to vacancies', () => {
  const [j] = parseJobicy({ jobs: [{ id: 7, url: 'https://jobicy.com/7', jobTitle: 'Growth Marketing Manager', companyName: 'Fit', jobGeo: 'EMEA', jobLevel: 'Midweight', jobDescription: 'Fitness app', pubDate: '2026-12-14' }] });
  assert.equal(j.company, 'Fit');
  const [h] = parseHimalayas({ jobs: [{ title: 'Lifecycle Marketing Manager', companyName: 'Calm Co', locationRestrictions: ['Poland', 'Germany'], applicationLink: 'https://h/1', guid: 'g1', pubDate: 1765800000, description: 'Wellness' }] });
  assert.equal(h.location, 'Poland, Germany');
  assert.match(h.publishedAt!, /^2025|^2026/);
  const xml = '<rss><channel><item><title>Brainy: Product Marketing Manager</title><region>Anywhere in the World</region><link>https://wwr/1</link><guid>https://wwr/1</guid><description>EdTech</description><pubDate>Mon, 14 Dec 2026 10:00:00 +0000</pubDate></item>'
    + '<item><title>Ads Inc: Media Buyer</title><region>Anywhere</region><link>https://wwr/2</link><guid>https://wwr/2</guid><description>x</description></item></channel></rss>';
  const w = parseWwr(xml);
  assert.deepEqual(w.map((x) => [x.company, x.title]), [['Brainy', 'Product Marketing Manager']]);
});

test('more traffic-buying, other-market and rejected-company titles are out', () => {
  for (const [title, company] of [['Paid Growth Manager', 'OLX'], ['ASO/ASA Specialist', 'Devils'], ['Founder (Web2App • Mobile Apps • Affiliation)', 'Boosta'],
    ['Growth Manager (Taiwan)', 'OKX'], ['Sr. Manager, Product Marketing', 'Pinterest'], ['Middle Marketing Data Analyst', 'UPSTARS'], ['Growth Product Manager', 'MEGOGO']])
    assert.ok(score({ ...base, title, company, description: 'B2C app' }).excluded, title);
});
