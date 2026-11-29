/** CRUD round trip of each resource against the test-mode server. */

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NotFoundError } from '../src/index.ts';
import { client, collect, needsServer, uniqueName } from './support.ts';

test('checks CRUD', { skip: needsServer }, async () => {
  const sp = client();
  const name = uniqueName();
  const check = await sp.checks.create({ name, config: { url: 'https://acme.com' } });
  assert.ok(check.uid);
  try {
    assert.equal(check.name, name);
    // By uid and by slug.
    assert.equal((await sp.checks.get(check.uid)).uid, check.uid);
    assert.equal((await sp.checks.get(check.slug as string)).uid, check.uid);
    assert.ok((await collect(sp.checks.list())).some((c) => c.uid === check.uid));
    assert.equal((await sp.checks.update(check.uid, { name: `${name}-b` })).name, `${name}-b`);
    assert.ok((await sp.checks.runNow(check.uid)).requestedAt);
  } finally {
    await sp.checks.delete(check.uid);
  }
  await assert.rejects(sp.checks.get(check.uid), NotFoundError);
});

test('checks upsert', { skip: needsServer }, async () => {
  const sp = client();
  const name = uniqueName();
  const check = await sp.checks.upsert(name, { name, config: { url: 'https://acme.com' } });
  try {
    assert.equal(check.slug, name);
    const again = await sp.checks.upsert(name, {
      name: `${name}-b`,
      config: { url: 'https://acme.com' },
    });
    assert.equal(again.uid, check.uid);
  } finally {
    await sp.checks.delete(check.uid as string);
  }
});

test('checks list filters', { skip: needsServer }, async () => {
  const sp = client();
  for await (const check of sp.checks.list({ status: 'down' })) {
    assert.equal(check.status, 'down');
  }
});

test('channels CRUD', { skip: needsServer }, async () => {
  const sp = client();
  const name = uniqueName();
  const channel = await sp.channels.create({
    type: 'webhook',
    name,
    settings: { url: 'https://acme.com/hook' },
  });
  const uid = channel.uid as string;
  try {
    assert.equal((await sp.channels.get(uid)).name, name);
    assert.ok((await collect(sp.channels.list())).some((c) => c.uid === uid));
    assert.equal((await sp.channels.update(uid, { name: `${name}-b` })).name, `${name}-b`);
  } finally {
    await sp.channels.delete(uid);
  }
  await assert.rejects(sp.channels.get(uid), NotFoundError);
});

test('status pages CRUD', { skip: needsServer }, async () => {
  const sp = client();
  const name = uniqueName();
  const page = await sp.statusPages.create({ name, slug: name });
  try {
    assert.equal((await sp.statusPages.get(page.uid)).slug, name);
    assert.ok((await collect(sp.statusPages.list())).some((p) => p.uid === page.uid));
    assert.equal((await sp.statusPages.update(page.uid, { description: 'd' })).description, 'd');
  } finally {
    await sp.statusPages.delete(page.uid);
  }
  await assert.rejects(sp.statusPages.get(page.uid), NotFoundError);
});

test('maintenance windows CRUD', { skip: needsServer }, async () => {
  const sp = client();
  const name = uniqueName();
  const window = await sp.maintenanceWindows.create({
    title: name,
    startAt: '2031-01-01T00:00:00Z',
    endAt: '2031-01-01T01:00:00Z',
  });
  const uid = window.uid as string;
  try {
    assert.equal((await sp.maintenanceWindows.get(uid)).title, name);
    assert.ok((await collect(sp.maintenanceWindows.list())).some((w) => w.uid === uid));
    const updated = await sp.maintenanceWindows.update(uid, { title: `${name}-b` });
    assert.equal(updated.title, `${name}-b`);
  } finally {
    await sp.maintenanceWindows.delete(uid);
  }
  await assert.rejects(sp.maintenanceWindows.get(uid), NotFoundError);
});

test('incidents list, get and actions', { skip: needsServer }, async () => {
  const sp = client();
  const incidents = await collect(sp.incidents.list({ state: 'active' }));
  assert.ok(incidents.length > 0, 'test mode seeds incidents');
  const uid = incidents[0].uid as string;
  assert.equal((await sp.incidents.get(uid)).uid, uid);
  assert.equal((await sp.incidents.acknowledge(uid, { note: 'seen' })).uid, uid);
  assert.equal((await sp.incidents.unacknowledge(uid)).uid, uid);
  assert.equal((await sp.incidents.snooze(uid, { duration: '1h' })).uid, uid);
  assert.equal((await sp.incidents.unsnooze(uid)).uid, uid);
});

test('list crosses pages and stops', { skip: needsServer }, async () => {
  const sp = client();
  const everything = (await collect(sp.incidents.list())).map((i) => i.uid);
  assert.ok(everything.length > 4, 'test mode seeds several incidents');
  const paged = (await collect(sp.incidents.list({ size: 2 }))).map((i) => i.uid);
  assert.deepEqual(paged, everything); // at least three pages, no duplicate, no missing item
  assert.equal(new Set(paged).size, paged.length);
});
