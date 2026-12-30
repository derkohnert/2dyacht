import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../src/worker.js';
import { holidayGreeting } from '../src/gift.js';

const request = (path, cookie) => new Request('https://example.test' + path, {
  headers: cookie ? { Cookie: cookie } : {}
});

test('gift links show the personal greeting once per recipient', async () => {
  const first = await worker.fetch(request('/Erhard/geschenk'), {});
  assert.equal(first.status, 200);
  const html = await first.text();
  assert.ok(html.includes('Hallo, Erhard!'));
  assert.ok(html.includes('href="/Erhard"'));
  assert.ok(html.includes('erhard.png'));
  assert.match(first.headers.get('Cache-Control'), /no-store/);
  const cookie = first.headers.get('Set-Cookie').split(';')[0];
  const repeat = await worker.fetch(request('/erhard/geschenk', cookie), {});
  assert.equal(repeat.status, 302);
  assert.equal(repeat.headers.get('Location'), '/erhard');

  const other = await worker.fetch(request('/J%C3%BCrgen/geschenk', cookie), {});
  assert.equal(other.status, 200);
  assert.ok((await other.text()).includes('Hallo, Jürgen!'));
});

test('seasonal greetings use the German calendar and festive date windows', () => {
  const greeting = day => holidayGreeting(new Date(day + 'T12:00:00Z'));
  assert.equal(greeting('2026-12-09'), '');
  assert.match(greeting('2026-12-10'), /Weihnachten/);
  assert.match(greeting('2026-12-28'), /Weihnachten/);
  assert.match(greeting('2026-12-31'), /neues Jahr/);
  assert.match(greeting('2027-01-03'), /neues Jahr/);
  assert.equal(greeting('2027-01-04'), '');
  assert.match(greeting('2027-03-28'), /Osterfest/);
  assert.match(greeting('2027-05-06'), /Himmelfahrt/);
  assert.match(greeting('2027-05-16'), /Pfingsten/);
  assert.equal(greeting('2027-07-01'), '');
});
