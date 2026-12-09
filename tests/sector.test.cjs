const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../engine.js');
const S = require('../sector.js');
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('SimCity retains all twelve FIR fixes, orientation, radius and internal references', () => {
  assert.equal(S.BOUNDARY.length, 12);
  assert.equal(Object.keys(S.FIXES).length, 18);
  assert.equal(S.MAZES.length, 2);
  for (const name of S.BOUNDARY) assert.ok(Math.abs(Math.hypot(S.FIXES[name].x, S.FIXES[name].y) - 49) < 1e-8);
  assert.deepEqual(S.pixel(S.FIXES.ERL), {x: 450, y: 110});
  assert.deepEqual(S.pixel(S.FIXES.BAY), {x: 720, y: 380});
  assert.deepEqual(S.pixel(S.FIXES.WGM), {x: 450, y: 650});
  assert.deepEqual(S.pixel(S.FIXES.KSC), {x: 180, y: 380});
  assert.deepEqual(S.pixel(S.FIXES.CAP), {x: 450, y: 380});
});
test('Every route starts at an entry fix and ends at a different exit, with a plane-to-fix heading', () => {
  assert.equal(S.routes.length, 132);
  assert.equal(new Set(S.routes.map(r => r.entry + ':' + r.exit)).size, 132);
  for (const r of S.routes) {
    assert.notEqual(r.entry, r.exit);
    assert.deepEqual(r.aircraft, S.pixel(S.FIXES[r.entry]));
    assert.deepEqual(r.waypoint, S.pixel(S.FIXES[r.exit]));
    assert.equal(r.target, M.answerHeading(r.aircraft, r.waypoint));
    assert.equal(r.target % 15, 0);
    assert.ok(distance(r.aircraft, M.move(r.aircraft, r.inbound, 240, 2.5, S.SCALE)) > 0);
  }
  const route = S.routes.find(r => r.entry === 'ERL' && r.exit === 'BAY');
  assert.equal(route.target, 135);
  assert.equal(M.answerHeading(S.CENTER, route.waypoint), 90);
});
test('Target grids remain valid and consecutive target headings are excluded in the sector mode', () => {
  for (const step of [5, 15, 30]) {
    let previous = 135;
    for (let i = 0; i < 250; i++) {
      const route = S.pickRoute(step, previous, () => i / 250);
      assert.equal(route.target % step, 0);
      assert.notEqual(route.target, previous);
      previous = route.target;
    }
  }
  assert.throws(() => S.pickRoute(10));
  const first = S.pickRoute(5, null, () => 0); first.aircraft.x = 0;
  assert.notEqual(S.pickRoute(5, null, () => 0).aircraft.x, 0);
});
test('Movement multiplier scales real ground speed, preserving the 2.5-second scan interval', () => {
  const position = S.pixel(S.FIXES.ERL);
  for (const rate of [.25, .5, 1, 2, 5, 10, 20]) {
    const result = S.travel(position, 180, 240, 2.5, rate);
    assert.ok(Math.abs(distance(position, result.position) / S.SCALE - 240 / 3600 * 2.5 * rate) < 1e-8);
    assert.equal(result.stopped, false);
    const classic = M.move(position, 180, 240, 2.5 * rate, 25);
    assert.ok(Math.abs(distance(position, classic) / 25 - distance(position, result.position) / S.SCALE) < 1e-8);
  }
  assert.deepEqual(S.travel(position, 180, 240, 0, 20).position, position);
});
test('Motion changes the actual answer, and batched scans match individual scans', () => {
  const route = S.routes.find(r => r.entry === 'ERL' && r.exit === 'BAY');
  const moved = S.travel(route.aircraft, route.inbound, 240, 30, 20).position;
  assert.notEqual(M.answerHeading(moved, route.waypoint), route.target);
  const a = S.travel(route.aircraft, route.inbound, 240, 2.5, 5).position;
  const b = S.travel(a, route.inbound, 240, 2.5, 5).position;
  const c = S.travel(route.aircraft, route.inbound, 240, 5, 5).position;
  assert.ok(distance(b, c) < 1e-8);
});
test('Very delayed or fast scans stop before the far boundary without reaching a zero-distance target', () => {
  for (const route of S.routes) {
    const result = S.travel(route.aircraft, route.inbound, 280, 3600, 20);
    assert.equal(result.stopped, true);
    assert.ok(Math.abs(distance(result.position, S.CENTER) / S.SCALE - 48.5) < 1e-8);
    assert.ok(distance(result.position, route.waypoint) / S.SCALE >= .4999);
    assert.ok(Number.isInteger(M.answerHeading(result.position, route.waypoint)));
    const next = S.travel(result.position, route.inbound, 280, 2.5, 20);
    assert.ok(distance(result.position, next.position) < 1e-8);
  }
});
