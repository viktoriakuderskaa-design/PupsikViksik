import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseJustJoin, parseJustJoinPage } from '../src/sources/justjoin.ts';
import { parseDou } from '../src/sources/dou.ts';
import { parseNoFluff } from '../src/sources/nofluff.ts';
import { parsePracuj } from '../src/sources/pracuj.ts';
import { score } from '../src/score.ts';

test('JustJoin offers are found wherever they sit in the payload', () => {
  const json = { data: [{ slug: 'acme-product-marketing-manager-warszawa', title: 'Product Marketing Manager', companyName: 'Acme', workplaceType: 'hybrid',
    multilocation: [{ city: 'Warszawa' }], employmentTypes: [{ from: 15000, to: 18000, currency: 'pln', type: 'permanent' }], experienceLevel: 'mid', publishedAt: '2026-12-08T10:00:00Z' }], meta: { next: { cursor: 1 } } };
  const [v] = parseJustJoin(json);
  assert.equal(v.url, 'https://justjoin.it/job-offer/acme-product-marketing-manager-warszawa');
  assert.equal(v.company, 'Acme');
  assert.match(v.location!, /Warszawa · hybrid/);
  assert.match(v.salary!, /15000–18000 PLN/);
});

test('NoFluff postings map to vacancies', () => {
  const json = { postings: [{ id: 'X1', url: 'growth-marketing-manager-brainly-krakow', title: 'Growth Marketing Manager', name: 'Brainly',
    location: { places: [{ city: 'Kraków' }, { city: 'Remote' }], fullyRemote: true }, salary: { from: 14000, to: 19000, currency: 'PLN', type: 'b2b' }, category: 'marketing', posted: 1765000000000 }] };
  const [v] = parseNoFluff(json);
  assert.equal(v.url, 'https://nofluffjobs.com/pl/job/growth-marketing-manager-brainly-krakow');
  assert.equal(v.remote, true);
  assert.equal(v.company, 'Brainly');
});

test('Pracuj offers come from __NEXT_DATA__', () => {
  const data = { props: { pageProps: { dehydratedState: { queries: [{ state: { data: { groupedOffers: [{ groupId: 'g1', jobTitle: 'Specjalista ds. marketingu produktowego', companyName: 'Booksy',
    workModes: ['hybrydowa'], positionLevels: ['specjalista (Mid / Regular)'], salaryDisplayText: '12 000–15 000 zł brutto / mies.', offers: [{ partitionId: 101, offerAbsoluteUri: 'https://www.pracuj.pl/praca/x,oferta,101', displayWorkplace: 'Warszawa' }] }] } } }] } } } };
  const html = `<html><script id="__NEXT_DATA__" type="application/json">${JSON.stringify(data)}</script></html>`;
  const [v] = parsePracuj(html);
  assert.equal(v.url, 'https://www.pracuj.pl/praca/x,oferta,101');
  assert.match(v.location!, /Warszawa · hybrydowa/);
  assert.ok(score(v).tier, 'Polish PMM title in Warsaw should get a tier');
});

test('Pracuj page without data throws a clear error', () => {
  assert.throws(() => parsePracuj('<html>captcha</html>'), /no __NEXT_DATA__/);
});

test('JustJoin offers are read from the streamed search page', () => {
  const html = `<script>self.__next_f.push([1,"{\\"slug\\":\\"acme-growth-marketing-manager-warszawa\\",\\"title\\":\\"Growth Marketing Manager\\",\\"companyName\\":\\"Acme\\",\\"city\\":\\"Warszawa\\",\\"workplaceType\\":\\"hybrid\\",\\"publishedAt\\":\\"2026-12-10T08:00:00Z\\"}"])</script>`;
  const [v] = parseJustJoinPage(html);
  assert.equal(v.title, 'Growth Marketing Manager');
  assert.equal(v.company, 'Acme');
  assert.match(v.location!, /Warszawa · hybrid/);
});

test('DOU RSS titles split into role, company and city', () => {
  const xml = '<rss><channel><item><title>Product Marketing Manager в Acme, Київ, віддалено</title><link>https://jobs.dou.ua/companies/acme/vacancies/1/</link><guid>https://jobs.dou.ua/companies/acme/vacancies/1/</guid><description>B2C</description><pubDate>Wed, 10 Dec 2026 08:00:00 +0200</pubDate></item></channel></rss>';
  const [v] = parseDou(xml);
  assert.equal(v.title, 'Product Marketing Manager');
  assert.equal(v.company, 'Acme');
  assert.equal(v.remote, true);
});

test('DOU titles escaped twice come out clean', () => {
  const xml = '<rss><channel><item><title>Product Marketing Manager (R&amp;amp;amp;D) в Clario, Київ</title><link>https://jobs.dou.ua/x/1/</link><guid>https://jobs.dou.ua/x/1/</guid><description>&lt;p&gt;Brand&amp;amp;Growth&lt;/p&gt;</description></item></channel></rss>';
  const [v] = parseDou(xml);
  assert.equal(v.title, 'Product Marketing Manager (R&D)');
  assert.equal(v.company, 'Clario');
  assert.equal(v.description, 'Brand&Growth');
});
