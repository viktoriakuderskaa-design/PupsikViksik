import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsers, parseDouCompany, parseLinks, placeOk, MARKETING_TITLE, NOT_HER_ROLE, toVacancy } from '../src/sources/careers.ts';
import { score } from '../src/score.ts';

test('Ashby jobs map with location and remote', () => {
  const [j] = parsers.ashby({ jobs: [{ id: 'a1', title: 'Product Marketing Manager, Mobile Gaming', jobUrl: 'https://jobs.ashbyhq.com/x/a1', location: 'Poland',
    secondaryLocations: [{ location: 'Remote' }], workplaceType: 'Remote', isRemote: true, descriptionPlain: 'Subscription app, 2+ years', publishedAt: '2026-12-10T10:00:00Z' }] });
  assert.equal(j.location, 'Poland; Remote · Remote');
  assert.equal(j.remote, true);
});

test('Greenhouse content is decoded to plain text', () => {
  const [j] = parsers.greenhouse({ jobs: [{ id: 5, title: 'Growth Manager', absolute_url: 'https://x/5', location: { name: 'Warsaw' }, content: '&lt;p&gt;Onboarding &amp;amp; paywall&lt;/p&gt;' }] }, 'x');
  assert.equal(j.description, 'Onboarding & paywall');
});

test('DOU company page gives title, cities and link', () => {
  const html = `<ul><li class="l-vacancy"><div class="date">12 грудня</div><div class="title"><a class="vt" href="https://jobs.dou.ua/companies/upstars/vacancies/354548/?from=list">Product Marketing Manager</a>
    <span class="cities">Київ, віддалено</span></div><div class="sh-info">Шукаємо PMM у B2C продукт.</div></li></ul>`;
  const [j] = parseDouCompany(html);
  assert.equal(j.id, '354548');
  assert.equal(j.url, 'https://jobs.dou.ua/companies/upstars/vacancies/354548/');
  assert.equal(j.remote, true);
  assert.match(j.description!, /PMM/);
});

test('Plain careers page: job links only, title from link text or URL', () => {
  const html = `<a href="/careers">Careers</a><a href="/careers/growth-manager-setapp"><small>Marketing</small><h3>Growth Manager, Setapp</h3><span>Remote</span></a>
    <a href="/careers/all">All</a><a href="https://x.com/careers/product-marketing-manager"><span>Apply</span></a>`;
  const jobs = parseLinks(html, 'https://x.com/careers', /\/careers\/(?!all\b)[\w-]+/);
  assert.deepEqual(jobs.map((j) => j.title), ['Growth Manager, Setapp', 'product marketing manager']);
  assert.match(jobs[0].location!, /Remote/);
  assert.equal(jobs[0].url, 'https://x.com/careers/growth-manager-setapp');
});

test('Places: Warsaw, Ukraine and remote Europe stay; US-only and Cyprus go', () => {
  assert.ok(placeOk('Warsaw, Poland'));
  assert.ok(placeOk('Kyiv, Ukraine; Ukraine'));
  assert.ok(placeOk('Remote, Europe'));
  assert.ok(placeOk(''));
  assert.ok(!placeOk('United States - Remote', true));
  assert.ok(!placeOk('Limassol, Cyprus'));
  assert.ok(placeOk('Remote · remote', true));
});

test('Marketing titles pass, engineering does not', () => {
  assert.ok(MARKETING_TITLE.test('Product Marketing Manager'));
  assert.ok(MARKETING_TITLE.test('Growth Manager'));
  assert.ok(!MARKETING_TITLE.test('Senior Backend Engineer'));
});

test('A career-page PMM job in Poland gets a tier; a Senior one is hidden', () => {
  const c = { name: 'Patrianna', ats: 'ashby' as const, slug: 'patrianna', niche: 'social casino, mobile gaming' };
  const ok = toVacancy(c, { id: '1', title: 'Product Marketing Manager, Mobile Gaming', url: 'https://x/1', location: 'Poland · Remote', remote: true, description: 'subscription app, go-to-market' });
  assert.equal(ok.source, 'careers');
  assert.equal(ok.company, 'Patrianna');
  assert.ok(score(ok).tier);
  const senior = toVacancy(c, { id: '2', title: 'Senior Product Marketing Manager', url: 'https://x/2', location: 'Poland' });
  assert.ok(score(senior).excluded);
});

test('Career pages keep her roles only: no UA, creative, analyst or HR onboarding', () => {
  const ok = (t: string) => MARKETING_TITLE.test(t) && !NOT_HER_ROLE.test(t);
  assert.ok(ok('Growth Marketing Manager'));
  assert.ok(ok('Product Marketing Manager - Dressly'));
  assert.ok(ok('Retention System Manager | Mid'));
  assert.ok(!ok('User Acquisition Manager (Meta)'));
  assert.ok(!ok('Creative Marketing Manager'));
  assert.ok(!ok('Retention Data Analyst | Mid'));
  assert.ok(!ok('Onboarding Coordinator'));
  assert.ok(!ok('Marketing Legal Counsel'));
});

test('Polish marketing titles pass', () => {
  assert.ok(MARKETING_TITLE.test('Specjalista ds. marketingu produktowego') && !NOT_HER_ROLE.test('Specjalista ds. marketingu produktowego'));
});
