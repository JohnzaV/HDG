const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../stats.js');
const M = require('../engine.js');
const cfg = {rose: 90, showDegrees: false, moving: false, randomPosition: false,
  step: 5, tolerance: 0, mode: 'practice', duration: 120};
const at = '2026-12-06T12:00:00.000Z';
const answer = (target, submitted = target, seconds = 3) => ({...M.assess(submitted, target, 0), seconds});

test('A lifetime store is empty without fabricated scores', () => {
  const store = S.validate(S.empty()), result = S.aggregate(store);
  assert.equal(result.summary.total, 0);
  assert.equal(result.summary.accuracy, null);
  assert.equal(result.summary.meanError, null);
  assert.equal(result.summary.bias, null);
  assert.equal(result.sectors.length, 12);
});
test('A saved answer uses its real target heading, shortest error, and original tolerance', () => {
  const store = S.empty();
  S.add(store, answer(355, 5, 2), {...cfg, moving: true, tolerance: 10}, at);
  S.add(store, answer(1, 359, 4), cfg, at);
  const result = S.aggregate(store);
  assert.equal(result.summary.total, 2);
  assert.equal(result.summary.accuracy, 50);
  assert.equal(result.summary.meanError, 6);
  assert.equal(result.summary.bias, 4);
  assert.equal(result.sectors[11].meanError, 10);
  assert.equal(result.sectors[0].meanError, 2);
});
test('Timeouts lower accuracy but never skew the answered error, bias or time averages', () => {
  const store = S.empty();
  S.add(store, answer(225, 230, 4), {...cfg, tolerance: 5}, at);
  S.add(store, answer(225, null, 50), cfg, at);
  const summary = S.aggregate(store).summary;
  assert.deepEqual(summary, {total: 2, answered: 1, hits: 1, timeouts: 1, accuracy: 50, meanError: 5, meanTime: 4, bias: 5});
});
test('Migration imports retained sessions once, including empty-history first use', () => {
  const store = S.empty();
  const sessions = [{date: at, config: cfg, records: [answer(180), answer(210), answer(240)]}];
  S.migrate(store, sessions); S.migrate(store, sessions);
  assert.equal(S.aggregate(store).summary.total, 3);
  assert.equal(store.migrated, true);
  const newStore = S.migrate(S.empty(), []);
  S.add(newStore, answer(30), cfg, at);
  S.migrate(newStore, sessions);
  assert.equal(S.aggregate(newStore).summary.total, 1);
});
test('Lifetime answers remain complete beyond the recent twenty sessions and after reload', () => {
  const store = S.migrate(S.empty(), []);
  for (let session = 0; session < 50; session++) {
    for (let target = 0; target < 360; target += 5) S.add(store, answer(target), cfg, at);
  }
  const reloaded = S.validate(JSON.parse(JSON.stringify(store)));
  assert.equal(S.aggregate(reloaded).summary.total, 3600);
  assert.equal(S.aggregate(reloaded).summary.accuracy, 100);
  assert.equal(reloaded.profiles.length, 1);
  assert.equal(Object.keys(reloaded.profiles[0].bins).length, 72);
});
test('Profiles separate all gameplay conditions; irrelevant practice timer does not fragment them', () => {
  const store = S.empty();
  S.add(store, answer(180), cfg, at);
  S.add(store, answer(180, 185), {...cfg, tolerance: 5}, at);
  S.add(store, answer(180), {...cfg, duration: 60}, at);
  assert.equal(store.profiles.length, 2);
  assert.equal(S.aggregate(store, S.key(cfg)).summary.total, 2);
  assert.equal(S.aggregate(store, S.key({...cfg, moving: true})).summary.total, 0);
  for (const change of [{rose: 0}, {showDegrees: true}, {step: 15}, {moving: true}, {randomPosition: true}, {mode: 'timed'}]) {
    assert.notEqual(S.key(cfg), S.key({...cfg, ...change}));
  }
});
test('Heading boundaries belong to exactly one correct 30-degree sector or quadrant', () => {
  const store = S.empty();
  for (const target of [0, 29, 30, 89, 90, 179, 180, 269, 270, 359]) S.add(store, answer(target), cfg, at);
  const sectors = S.aggregate(store).sectors;
  assert.deepEqual(sectors.map(s => s.total), [2, 1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1]);
  assert.deepEqual(S.aggregate(store, 'all', 90).sectors.map(s => s.total), [4, 2, 2, 2]);
  assert.equal(sectors.reduce((sum, s) => sum + s.total, 0), 10);
});
test('Small samples and ties do not invent strong or weak directions', () => {
  const store = S.empty();
  for (let i = 0; i < 4; i++) { S.add(store, answer(0), cfg, at); S.add(store, answer(180, 200), cfg, at); }
  assert.equal(S.ranking(S.aggregate(store).sectors, 'meanError'), null);
  S.add(store, answer(0), cfg, at); S.add(store, answer(180, 200), cfg, at);
  const result = S.ranking(S.aggregate(store).sectors, 'meanError');
  assert.equal(result.best.start, 0); assert.equal(result.worst.start, 180);
  assert.equal(S.ranking([result.best, {...result.best, start: 90}], 'meanError'), null);
  const accuracy = S.ranking(S.aggregate(store).sectors, 'accuracy');
  assert.equal(accuracy.best.start, 0); assert.equal(accuracy.worst.start, 180);
});
test('Serialized backup round-trips exactly and date range includes migrated and new answers', () => {
  const store = S.empty();
  S.add(store, answer(350), cfg, at);
  S.add(store, answer(230, 220), cfg, '2026-11-01T10:00:00Z');
  S.add(store, answer(135, null), {...cfg, moving: true}, '2026-12-07T10:00:00Z');
  assert.deepEqual(S.validate(JSON.parse(JSON.stringify(store))), store);
  assert.equal(store.firstAt, '2026-11-01T10:00:00.000Z');
  assert.equal(store.lastAt, '2026-12-07T10:00:00.000Z');
});
test('Older lifetime backups inherit classic mode and real speed without losing any attempts', () => {
  const store = S.empty(); S.add(store, answer(225), cfg, at);
  const legacy = JSON.parse(JSON.stringify(store));
  delete legacy.profiles[0].config.scene; delete legacy.profiles[0].config.motionSpeed;
  const loaded = S.validate(legacy);
  assert.equal(loaded.profiles[0].config.scene, 'classic');
  assert.equal(loaded.profiles[0].config.motionSpeed, 1);
  assert.equal(S.aggregate(loaded, S.key({...cfg, scene: 'classic', motionSpeed: 1})).summary.total, 1);
});
test('Lifetime filters distinguish scene and active speed, while ignoring inactive settings', () => {
  const store = S.empty();
  const moving = {...cfg, moving: true};
  S.add(store, answer(225), moving, at);
  S.add(store, answer(225), {...moving, motionSpeed: 5}, at);
  S.add(store, answer(225), {...moving, scene: 'simcity', motionSpeed: 5}, at);
  assert.equal(store.profiles.length, 3);
  assert.equal(S.aggregate(store, S.key({...moving, scene: 'simcity', motionSpeed: 5})).summary.total, 1);
  assert.equal(S.key({...cfg, motionSpeed: 20}), S.key(cfg));
  assert.equal(S.key({...cfg, scene: 'simcity', randomPosition: true}), S.key({...cfg, scene: 'simcity', randomPosition: false}));
  assert.throws(() => S.key({...cfg, motionSpeed: 0}));
  assert.throws(() => S.key({...cfg, scene: 'other'}));
});
test('Malformed or inconsistent backups are rejected instead of silently losing history', () => {
  const store = S.empty(); S.add(store, answer(225), cfg, at);
  const copy = () => JSON.parse(JSON.stringify(store));
  for (const bad of [null, {}, {...store, version: 2}, {...store, firstAt: null}, {...store, profiles: [...store.profiles, ...store.profiles]}]) {
    assert.throws(() => S.validate(bad));
  }
  for (const bin of [[1, 2, 0, 0, 0, 0], [1, 1, 2, 0, 0, 0], [1, 1, 0, 181, 2, 0], [1, 1, 0, 1, 2, 2], [1, 0, 0, 0, 4, 0]]) {
    const bad = copy(); bad.profiles[0].bins[225] = bin;
    assert.throws(() => S.validate(bad));
  }
  const bad = copy(); bad.profiles[0].bins['__proto__'] = [1, 1, 1, 0, 2, 0];
  assert.deepEqual(S.validate(bad), store);
  assert.throws(() => S.add(store, answer(360), cfg, at));
  assert.throws(() => S.add(store, answer(180, 361), cfg, at));
});
