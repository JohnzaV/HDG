/* SimCity ACS map, using the same north-up NM coordinates as the simulator. */
(function (root) {
  'use strict';
  const M = root.HeadingMath || (typeof require === 'function' ? require('./engine.js') : null);
  const CENTER = {x: 450, y: 380}, FIR_NM = 49, RADIUS = 270, SCALE = RADIUS / FIR_NM;
  const FIXES = {
    CAP: {x: 0, y: 0, kind: 'vor'}, ERL: {x: 0, y: 49, kind: 'vor'},
    VOK: {x: -24.5, y: 42.435, kind: 'fix'}, GPZ: {x: -42.435, y: 24.5, kind: 'fix'},
    KSC: {x: -49, y: 0, kind: 'vor'}, LDZ: {x: -42.435, y: -24.5, kind: 'vor'},
    CDA: {x: -24.5, y: -42.435, kind: 'fix'}, WGM: {x: 0, y: -49, kind: 'vor'},
    NIT: {x: 24.5, y: -42.435, kind: 'fix'}, LEG: {x: 42.435, y: -24.5, kind: 'fix'},
    BAY: {x: 49, y: 0, kind: 'vor'}, KLF: {x: 42.435, y: 24.5, kind: 'fix'},
    FWE: {x: 24.5, y: 42.435, kind: 'vor'}, WUR: {x: 0, y: 11, kind: 'ndb'},
    OKC: {x: 18.5, y: 32.043, kind: 'ndb'}, MDF: {x: 17, y: 0, kind: 'ndb'},
    HAM: {x: 0, y: -27, kind: 'ndb'}, BKD: {x: -28.579, y: -16.5, kind: 'ndb'}
  };
  const BOUNDARY = ['ERL', 'FWE', 'KLF', 'BAY', 'LEG', 'NIT', 'WGM', 'CDA', 'LDZ', 'KSC', 'GPZ', 'VOK'];
  for (const name of BOUNDARY) {
    const p = FIXES[name], r = Math.hypot(p.x, p.y);
    p.x *= FIR_NM / r; p.y *= FIR_NM / r;
  }
  const MAZES = [
    {name: 'MAZE NORTH', label: {x: -6, y: 30}, points: [[-18.917,9.616],[-9.927,16.084],[5.06,12.08],[15.076,18.548],[9.45,27.256],[1.921,22.692],[-13.272,26.54],[-25.102,17.266]]},
    {name: 'MAZE SOUTH', label: {x: 31, y: -13}, points: [[21.648,9.427],[29.347,3.147],[22.816,-5.528],[26.516,-20.467],[20.211,-30.939],[11.279,-25.395],[15.809,-17.944],[12.126,-2.825]]}
  ];
  const DISTANCES = [['38',1.2,29],['11',1.2,6],['37',12,24],['12',22,37],['49',-26,15],['33',-17,-10],['16',-35,-22],['17',10,-2.5],['32',32,-2.5],['27',1.2,-16],['22',1.2,-39],['26',-13,-48]];
  const pixel = p => ({x: CENTER.x + p.x * SCALE, y: CENTER.y - p.y * SCALE});
  const routes = BOUNDARY.flatMap(entry => BOUNDARY.filter(exit => exit !== entry).map(exit => {
    const aircraft = pixel(FIXES[entry]), waypoint = pixel(FIXES[exit]);
    return {entry, exit, aircraft, waypoint, target: M.answerHeading(aircraft, waypoint),
      inbound: M.answerHeading(aircraft, CENTER), distance: Math.hypot(waypoint.x - aircraft.x, waypoint.y - aircraft.y)};
  }));
  function pickRoute(step, previousHeading, rng = Math.random) {
    if (![5, 15, 30].includes(step)) throw new RangeError('Unsupported target step');
    const candidates = routes.filter(route => route.target % step === 0 && route.target !== previousHeading);
    const selected = candidates[Math.min(candidates.length - 1, Math.max(0, Math.floor(rng() * candidates.length)))];
    return {...selected, aircraft: {...selected.aircraft}, waypoint: {...selected.waypoint}};
  }
  function travel(position, heading, groundSpeed, seconds, multiplier = 1) {
    const distance = groundSpeed * seconds / 3600 * multiplier * SCALE;
    const unit = M.point(heading, 1, {x: 0, y: 0});
    const p = {x: position.x - CENTER.x, y: position.y - CENTER.y};
    const dot = p.x * unit.x + p.y * unit.y;
    // Keep a half-NM margin at the far boundary, avoiding a coincident target.
    const safeRadius = RADIUS - .5 * SCALE;
    const discriminant = dot * dot + safeRadius * safeRadius - p.x * p.x - p.y * p.y;
    const available = Math.max(0, -dot + Math.sqrt(Math.max(0, discriminant)));
    const actual = Math.min(distance, available);
    return {position: M.point(heading, actual, position), stopped: distance > available + 1e-8};
  }
  const api = {CENTER, FIR_NM, RADIUS, SCALE, FIXES, BOUNDARY, MAZES, DISTANCES, pixel, routes, pickRoute, travel};
  root.HeadingSector = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
