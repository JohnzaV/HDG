/* Compact lifetime aggregates. No browser dependencies or session-count limit. */
(function (root) {
  'use strict';
  const M = root.HeadingMath || (typeof require === 'function' ? require('./engine.js') : null);
  // Each heading stores [attempts, answered, hits, absolute error, seconds, signed error].
  const emptyBin = () => [0, 0, 0, 0, 0, 0];
  const empty = () => ({version: 1, migrated: false, firstAt: null, lastAt: null, profiles: []});
  function config(raw) {
    if (!raw || ![0, 30, 90].includes(raw.rose) || ![5, 15, 30].includes(raw.step) ||
        !Number.isInteger(raw.tolerance) || raw.tolerance < 0 || raw.tolerance > 15 ||
        !['practice', 'timed'].includes(raw.mode) || ![60, 120, 180].includes(raw.duration) ||
        ['showDegrees', 'moving', 'randomPosition'].some(key => typeof raw[key] !== 'boolean')) {
      throw new Error('Neplatné nastavení ve statistice.');
    }
    if ((raw.scene !== undefined && !['classic', 'simcity'].includes(raw.scene)) ||
        (raw.motionSpeed !== undefined && ![.25, .5, 1, 2, 5, 10, 20].includes(raw.motionSpeed))) {
      throw new Error('Neplatné prostředí nebo rychlost ve statistice.');
    }
    const scene = raw.scene || 'classic';
    return {rose: raw.rose, showDegrees: raw.showDegrees, moving: raw.moving,
      randomPosition: scene === 'simcity' ? false : raw.randomPosition, step: raw.step, tolerance: raw.tolerance,
      mode: raw.mode, duration: raw.mode === 'timed' ? raw.duration : 120,
      scene, motionSpeed: raw.moving ? raw.motionSpeed ?? 1 : 1};
  }
  const key = raw => JSON.stringify(config(raw));
  const validDate = date => typeof date === 'string' && Number.isFinite(Date.parse(date));
  function add(state, record, rawConfig, at = new Date().toISOString()) {
    const cfg = config(rawConfig);
    if (!record || !Number.isInteger(record.target) || record.target < 0 || record.target >= 360 ||
        !(record.answer === null || (Number.isInteger(record.answer) && record.answer >= 0 && record.answer < 360)) ||
        !Number.isFinite(record.seconds) || record.seconds < 0 || !validDate(at)) {
      throw new Error('Neplatná odpověď ve statistice.');
    }
    const profileKey = key(cfg);
    let profile = state.profiles.find(item => key(item.config) === profileKey);
    if (!profile) { profile = {config: cfg, bins: {}}; state.profiles.push(profile); }
    const bin = profile.bins[record.target] || (profile.bins[record.target] = emptyBin());
    const result = M.assess(record.answer, record.target, cfg.tolerance);
    bin[0]++;
    if (record.answer !== null) {
      bin[1]++; bin[2] += Number(result.hit); bin[3] += result.error;
      bin[4] += record.seconds; bin[5] += result.delta;
    }
    const date = new Date(at).toISOString();
    if (!state.firstAt || date < state.firstAt) state.firstAt = date;
    if (!state.lastAt || date > state.lastAt) state.lastAt = date;
    return state;
  }
  function migrate(state, sessions) {
    if (state.migrated) return state;
    for (const session of sessions) {
      for (const record of session.records) add(state, record, session.config, session.date);
    }
    state.migrated = true;
    return state;
  }
  function validate(raw) {
    if (!raw || raw.version !== 1 || typeof raw.migrated !== 'boolean' || !Array.isArray(raw.profiles)) {
      throw new Error('Neznámý formát dlouhodobých statistik.');
    }
    const state = empty();
    state.migrated = raw.migrated;
    const seen = new Set();
    let attempts = 0;
    for (const source of raw.profiles) {
      const cfg = config(source.config), profileKey = key(cfg);
      if (seen.has(profileKey) || !source.bins || typeof source.bins !== 'object' || Array.isArray(source.bins)) {
        throw new Error('Poškozené směrové statistiky.');
      }
      seen.add(profileKey);
      const profile = {config: cfg, bins: {}};
      for (const [heading, value] of Object.entries(source.bins)) {
        const n = Number(heading);
        if (!Number.isInteger(n) || n < 0 || n >= 360 || String(n) !== heading ||
            !Array.isArray(value) || value.length !== 6 || !value.every(Number.isFinite)) {
          throw new Error('Neplatný heading nebo součet ve statistice.');
        }
        const [total, answered, hits, error, seconds, bias] = value;
        if (![total, answered, hits].every(Number.isSafeInteger) || total < 1 || answered < 0 || answered > total ||
            hits < 0 || hits > answered || error < 0 || error > 180 * answered || seconds < 0 ||
            Math.abs(bias) > error + 1e-7 || (!answered && (seconds !== 0 || error !== 0 || bias !== 0))) {
          throw new Error('Nesouhlasí počty a součty ve statistice.');
        }
        profile.bins[heading] = value.slice();
        attempts += total;
      }
      state.profiles.push(profile);
    }
    if (!Number.isSafeInteger(attempts) || (attempts && (!validDate(raw.firstAt) || !validDate(raw.lastAt) ||
        Date.parse(raw.firstAt) > Date.parse(raw.lastAt))) || (!attempts && (raw.firstAt !== null || raw.lastAt !== null))) {
      throw new Error('Neplatné období statistiky.');
    }
    if (attempts) { state.firstAt = new Date(raw.firstAt).toISOString(); state.lastAt = new Date(raw.lastAt).toISOString(); }
    return state;
  }
  function summarize(bin) {
    const [total, answered, hits, error, seconds, bias] = bin;
    return {total, answered, hits, timeouts: total - answered,
      accuracy: total ? 100 * hits / total : null,
      meanError: answered ? error / answered : null,
      meanTime: answered ? seconds / answered : null,
      bias: answered ? bias / answered : null};
  }
  function aggregate(state, profileKey = 'all', sectorSize = 30) {
    if (![30, 90].includes(sectorSize)) throw new Error('Unsupported sector size');
    const bins = Array.from({length: 360 / sectorSize}, emptyBin), total = emptyBin();
    for (const profile of state.profiles) {
      if (profileKey !== 'all' && key(profile.config) !== profileKey) continue;
      for (const [heading, bin] of Object.entries(profile.bins)) {
        for (let i = 0; i < 6; i++) { bins[Math.floor(Number(heading) / sectorSize)][i] += bin[i]; total[i] += bin[i]; }
      }
    }
    return {summary: summarize(total), sectors: bins.map((bin, index) => ({
      start: index * sectorSize, end: (index + 1) * sectorSize - 1, ...summarize(bin)
    }))};
  }
  function ranking(sectors, metric) {
    const eligible = sectors.filter(sector => (metric === 'accuracy' ? sector.total : sector.answered) >= 5 && sector[metric] !== null);
    if (eligible.length < 2) return null;
    const ordered = eligible.slice().sort((a, b) => a[metric] - b[metric]);
    if (Math.abs(ordered[0][metric] - ordered[ordered.length - 1][metric]) < .001) return null;
    return metric === 'accuracy' ? {best: ordered.at(-1), worst: ordered[0]} : {best: ordered[0], worst: ordered.at(-1)};
  }
  const api = {empty, key, add, migrate, validate, aggregate, ranking};
  root.HeadingAnalytics = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
