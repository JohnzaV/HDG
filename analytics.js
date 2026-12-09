/* Lifetime statistics view and local persistence; independent of radar gameplay. */
(() => {
  'use strict';
  const S = window.HeadingAnalytics, M = window.HeadingMath;
  const STORAGE = 'heading-lab.analytics.v1';
  const $ = id => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const number = (value, places = 1) => value === null ? '—' : value.toLocaleString('cs-CZ', {minimumFractionDigits: places, maximumFractionDigits: places});
  const int = value => number(value, 0);
  const esc = value => String(value).replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[char]));
  const sectorName = sector => `${String(sector.start).padStart(3, '0')}–${String(sector.end).padStart(3, '0')}°`;
  const names = {meanError: 'Průměrná odchylka', accuracy: 'Úspěšnost', meanTime: 'Průměrný čas'};
  function valueText(sector, metric) {
    return `${number(sector[metric], metric === 'accuracy' ? 0 : 1)}${metric === 'accuracy' ? ' %' : metric === 'meanTime' ? ' s' : '°'}`;
  }
  function configName(cfg) {
    return `${cfg.scene === 'simcity' ? 'SimCity · ' : ''}${cfg.rose ? 'Růžice ' + cfg.rose + '°' + (cfg.showDegrees ? ' s čísly' : ' bez čísel') : 'Bez růžice'} · krok ${cfg.step}° · ±${cfg.tolerance}° · ${cfg.moving ? 'pohyb ' + (cfg.motionSpeed ?? 1).toLocaleString('cs-CZ') + '×' : 'statické'} · ${cfg.scene === 'simcity' ? 'vstup/výstup' : cfg.randomPosition ? 'náhodná poloha' : 'střed'} · ${cfg.mode === 'timed' ? 'test ' + cfg.duration + ' s' : 'trénink'}`;
  }
  function svg(name, attributes = {}, text) {
    const node = document.createElementNS(NS, name);
    Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
    if (text !== undefined) node.textContent = text;
    return node;
  }
  const center = {x: 255, y: 255};
  const polar = (angle, radius) => M.point(angle, radius, center);
  function wedge(start, end) {
    const a = polar(start, 201), b = polar(end, 201), c = polar(end, 59), d = polar(start, 59);
    return `M${a.x} ${a.y} A201 201 0 0 1 ${b.x} ${b.y} L${c.x} ${c.y} A59 59 0 0 0 ${d.x} ${d.y} Z`;
  }
  function heat(value, metric) {
    if (value === null) return null;
    const severity = Math.min(1, Math.max(0, metric === 'accuracy' ? 1 - value / 100 : metric === 'meanTime' ? (value - 3) / 9 : value / 15));
    const from = severity < .5 ? [145, 207, 135] : [225, 190, 110];
    const to = severity < .5 ? [225, 190, 110] : [244, 115, 119];
    const ratio = severity < .5 ? severity * 2 : (severity - .5) * 2;
    return {severity, color: `rgb(${from.map((v, i) => Math.round(v + (to[i] - v) * ratio)).join(',')})`};
  }

  window.HeadingAnalyticsUI = {
    create({history, getConfig}) {
      let state = S.empty(), persistent = true, damaged = false, selected = null, pendingImport = null;
      try {
        const raw = localStorage.getItem(STORAGE);
        if (raw !== null) state = S.validate(JSON.parse(raw));
      } catch { persistent = false; damaged = true; }
      const needsMigration = !state.migrated;
      S.migrate(state, history);
      function save() {
        if (!persistent) return false;
        try { localStorage.setItem(STORAGE, JSON.stringify(state)); return true; }
        catch { persistent = false; return false; }
      }
      if (needsMigration) save();
      function storageNotice() {
        $('analytics-storage-note').hidden = persistent;
        $('analytics-storage-note').textContent = damaged
          ? 'Uložené statistiky se nepodařilo načíst. Původní data nepřepisujeme; tento přehled je dočasný. Exportuj zálohu, než stránku zavřeš.'
          : 'Prohlížeč teď nedovoluje ukládání statistik. Nové výsledky jsou jen v tomto okně; před zavřením si exportuj zálohu.';
        $('analytics-button').classList.toggle('storage-warning', !persistent);
        $('analytics-button').title = persistent ? 'Dlouhodobá mapa silných a slabých směrů' : 'Statistiky se nyní neukládají. Otevři přehled a exportuj zálohu.';
      }
      function selectionKey() {
        const value = $('analytics-profile').value;
        return value === 'current' ? S.key(getConfig()) : value === 'all' ? 'all' : value.slice(8);
      }
      function profiles() {
        const select = $('analytics-profile'), previous = select.value || 'all';
        select.replaceChildren(new Option('Všechna nastavení', 'all'), new Option('Aktuální nastavení hry', 'current'));
        const group = document.createElement('optgroup'); group.label = 'Uložená nastavení';
        state.profiles.forEach(profile => group.append(new Option(configName(profile.config), 'profile:' + S.key(profile.config))));
        if (group.children.length) select.append(group);
        select.value = Array.from(select.options).some(option => option.value === previous) ? previous : 'all';
      }
      function metrics(summary) {
        $('analytics-summary').innerHTML = [
          ['CELKEM CÍLŮ', int(summary.total), `${int(summary.hits)} zásahů`],
          ['ÚSPĚŠNOST', valueText(summary, 'accuracy'), 's původní tolerancí'],
          ['PRŮM. ODCHYLKA', valueText(summary, 'meanError'), 'absolutní chyba'],
          ['PRŮM. ČAS', valueText(summary, 'meanTime'), 'aktivní odpovídání']
        ].map(([label, value, note]) => `<div class="analytics-metric"><span>${label}</span><strong>${value}</strong><small>${note}</small></div>`).join('');
      }
      function detail(sector) {
        const samples = $('analytics-metric').value === 'accuracy' ? sector.total : sector.answered;
        $('analytics-detail-title').textContent = sectorName(sector);
        $('analytics-detail').innerHTML = sector.total ? `<p class="analytics-sample-count">${int(sector.total)} cílů · ${int(sector.answered)} zadaných odpovědí</p>
          <dl><div><dt>Úspěšnost</dt><dd>${valueText(sector, 'accuracy')}</dd></div><div><dt>Prům. odchylka</dt><dd>${valueText(sector, 'meanError')}</dd></div><div><dt>Prům. čas</dt><dd>${valueText(sector, 'meanTime')}</dd></div><div><dt>Bez odpovědi</dt><dd>${int(sector.timeouts)}</dd></div></dl>
          <p>${sector.bias === null ? 'Zatím bez zadané odpovědi.' : Math.abs(sector.bias) < .05 ? 'Průměrná podepsaná odchylka je přibližně nulová.' : `Průměrná podepsaná odchylka: <b>${number(Math.abs(sector.bias))}° ${sector.bias > 0 ? 'vpravo' : 'vlevo'}</b>.`}</p>
          ${samples < 5 ? '<p class="analytics-low-sample">Málo dat pro zvolenou metriku: tento směr ber zatím orientačně.</p>' : ''}` : '<p>V tomto směru zatím nemáš žádný pokus. Šedá plocha znamená chybějící data.</p>';
      }
      function chart(data, metric, size) {
        const node = $('analytics-target'); node.replaceChildren();
        const title = svg('title', {id: 'analytics-chart-title'}, `Mapa headingů: ${names[metric].toLowerCase()}. Klikni na sektor pro podrobnosti.`);
        node.append(title);
        const defs = svg('defs'), filter = svg('filter', {id: 'analytics-blur', x: '-100%', y: '-100%', width: '300%', height: '300%'});
        filter.append(svg('feGaussianBlur', {stdDeviation: 16})); defs.append(filter); node.append(defs);
        node.append(svg('circle', {cx: 255, cy: 255, r: 201, fill: '#12212a', stroke: '#40545e'}));
        for (const sector of data.sectors) {
          const color = heat(sector[metric], metric), active = selected === sector.start;
          const group = svg('g', {class: 'analytics-sector', role: 'button', tabindex: '0', 'aria-pressed': active,
            'aria-label': `${sectorName(sector)}, ${sector.total} cílů, ${names[metric]} ${valueText(sector, metric)}`});
          group.append(svg('path', {d: wedge(sector.start + .6, sector.end + .4),
            fill: color ? color.color : '#45545f', 'fill-opacity': color ? .24 + color.severity * .15 : .15,
            stroke: active ? '#e5f3f5' : '#40525e', 'stroke-width': active ? 2.5 : .6,
            'stroke-dasharray': sector.total ? '' : '3 4'}));
          if (color) {
            const point = polar(sector.start + size / 2, 143);
            group.append(svg('circle', {cx: point.x, cy: point.y, r: size === 90 ? 48 : 25,
              fill: color.color, opacity: .3 + color.severity * .28, filter: 'url(#analytics-blur)', 'pointer-events': 'none'}));
          }
          const choose = () => { selected = sector.start; render(); };
          group.addEventListener('click', choose);
          group.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault(); choose();
              Array.from(node.querySelectorAll('.analytics-sector'))[sector.start / size].focus();
            }
          });
          node.append(group);
        }
        const guides = svg('g', {'pointer-events': 'none', fill: 'none', stroke: '#aec4cf', opacity: .17});
        for (const r of [95, 131, 167, 201]) guides.append(svg('circle', {cx: 255, cy: 255, r}));
        for (let heading = 0; heading < 360; heading += 90) {
          const a = polar(heading, 59), b = polar(heading, 201);
          guides.append(svg('line', {x1: a.x, y1: a.y, x2: b.x, y2: b.y}));
        }
        node.append(guides);
        for (let heading = 0; heading < 360; heading += 5) {
          const a = polar(heading, 208), b = polar(heading, heading % 30 ? 212 : 220);
          node.append(svg('line', {x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: '#718a99', opacity: heading % 30 ? .35 : .8}));
          if (heading % 30 === 0) {
            const p = polar(heading, 239);
            node.append(svg('text', {x: p.x, y: p.y, 'text-anchor': 'middle', 'dominant-baseline': 'middle', fill: heading % 90 ? '#8fa7b4' : '#e1ebee', 'font-size': 14, 'font-family': 'Consolas, monospace'}, M.format(heading) + '°'));
          }
        }
        node.append(svg('circle', {cx: 255, cy: 255, r: 57, fill: '#192934', stroke: '#4b626e'}));
        node.append(svg('text', {x: 255, y: 249, 'text-anchor': 'middle', fill: '#e5edf0', 'font-size': 22, 'font-family': 'Consolas, monospace'}, valueText(data.summary, metric)));
        node.append(svg('text', {x: 255, y: 273, 'text-anchor': 'middle', fill: '#91a9b5', 'font-size': 10, 'font-family': 'Consolas, monospace'}, 'CELÝ VÝBĚR'));
      }
      function render() {
        const size = Number($('analytics-sector-size').value), metric = $('analytics-metric').value;
        const data = S.aggregate(state, selectionKey(), size);
        const date = state.firstAt ? new Date(state.firstAt).toLocaleDateString('cs-CZ') : null;
        $('analytics-period').textContent = date ? `Za celou dobu · od ${date} · ${state.profiles.length} nastavení` : 'Za celou dobu · na tomto zařízení';
        $('analytics-filter-note').textContent = selectionKey() === 'all' ? 'Souhrn všech nastavení. Pro srovnání stejné obtížnosti vyber konkrétní nastavení.' : 'Vybraná kombinace prostředí, růžice, čísel, kroku, tolerance, pohybu i jeho rychlosti, polohy a režimu.';
        metrics(data.summary);
        if (selected === null || !data.sectors.some(sector => sector.start === selected)) {
          selected = (data.sectors.find(sector => sector.total) || data.sectors[0]).start;
        }
        chart(data, metric, size); detail(data.sectors.find(sector => sector.start === selected));
        $('analytics-empty').hidden = data.summary.total > 0;
        $('analytics-scale').textContent = metric === 'meanError' ? '0° · přesně' : metric === 'accuracy' ? '100 % · zásahy' : '≤ 3 s · rychle';
        $('analytics-scale-end').textContent = metric === 'meanError' ? '≥ 15° · odchylka' : metric === 'accuracy' ? '0 % · zásahy' : '≥ 12 s · pomaleji';
        const ranked = S.ranking(data.sectors, metric);
        $('analytics-insights').innerHTML = ranked ? [
          ['Silný směr', ranked.best, 'strong'], ['Prostor pro zlepšení', ranked.worst, 'weak']
        ].map(([label, sector, css]) => `<button class="analytics-insight ${css}" data-sector="${sector.start}"><span>${label}</span><strong>${sectorName(sector)}</strong><small>${names[metric]} ${valueText(sector, metric)} · ${int(sector.total)} cílů</small></button>`).join('')
          : '<p class="analytics-ranking-note">Silný a slabý směr označíme, až budou alespoň dva sektory s 5 a více relevantními pokusy a rozdílným výsledkem. U odchylky a času počítáme zadané odpovědi.</p>';
        $('analytics-table-body').innerHTML = data.sectors.map(sector => `<tr class="${selected === sector.start ? 'selected' : ''}"><th scope="row"><button class="text-button" data-sector="${sector.start}" aria-pressed="${selected === sector.start}">${sectorName(sector)}</button></th><td>${int(sector.total)}</td><td>${valueText(sector, 'accuracy')}</td><td>${valueText(sector, 'meanError')}</td><td>${valueText(sector, 'meanTime')}</td></tr>`).join('');
        $('analytics-dialog').querySelectorAll('[data-sector]').forEach(button => button.addEventListener('click', () => {
          selected = Number(button.dataset.sector); render();
          // Keep the selected table/card control focusable after a redraw.
          $('analytics-dialog').querySelector(`[data-sector="${selected}"]`)?.focus({preventScroll: true});
        }));
        storageNotice();
      }
      function open() {
        profiles(); render(); $('analytics-dialog').showModal();
      }
      function record(result, cfg) {
        // Read a newer saved state first when another tab has played in the meantime.
        if (persistent) {
          try {
            const raw = localStorage.getItem(STORAGE);
            if (raw !== null) state = S.validate(JSON.parse(raw));
          } catch { persistent = false; damaged = true; }
        }
        S.add(state, result, cfg); save(); storageNotice();
      }
      $('analytics-metric').addEventListener('change', render);
      $('analytics-profile').addEventListener('change', () => { selected = null; render(); });
      $('analytics-sector-size').addEventListener('change', () => { selected = null; render(); });
      $('analytics-export').addEventListener('click', () => {
        const blob = new Blob([JSON.stringify({app: 'heading-lab', type: 'analytics', version: 1,
          exportedAt: new Date().toISOString(), data: state}, null, 2)], {type: 'application/json'});
        const url = URL.createObjectURL(blob), anchor = document.createElement('a');
        anchor.href = url; anchor.download = `heading-lab-statistiky-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.append(anchor); anchor.click(); anchor.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
        $('analytics-file-status').textContent = 'Záloha je připravená ke stažení. Obsahuje všechna nastavení, i při zapnutém filtru.';
      });
      $('analytics-import-button').addEventListener('click', () => $('analytics-import').click());
      $('analytics-import').addEventListener('change', async event => {
        const file = event.target.files[0]; event.target.value = ''; pendingImport = null;
        $('analytics-import-confirm').hidden = true;
        if (!file) return;
        try {
          if (file.size > 10 * 1024 * 1024) throw new Error('Záloha je příliš velká (limit 10 MB).');
          const raw = JSON.parse(await file.text());
          if (raw.app !== 'heading-lab' || raw.type !== 'analytics' || raw.version !== 1) throw new Error('Tohle není podporovaná záloha Heading Lab.');
          pendingImport = S.validate(raw.data); pendingImport.migrated = true;
          const count = S.aggregate(pendingImport).summary.total;
          $('analytics-import-preview').textContent = `Záloha obsahuje ${int(count)} cílů. Obnova nahradí všechny dlouhodobé statistiky, včetně výsledků mimo aktuální filtr. Historie cvičení zůstane. Zálohy se nesčítají, aby nevznikaly duplicity.`;
          $('analytics-import-confirm').hidden = false;
          $('analytics-file-status').textContent = '';
        } catch (error) { $('analytics-file-status').textContent = 'Zálohu nelze načíst: ' + error.message; }
      });
      $('analytics-import-cancel').addEventListener('click', () => { pendingImport = null; $('analytics-import-confirm').hidden = true; });
      $('analytics-import-apply').addEventListener('click', () => {
        if (!pendingImport) return;
        try { localStorage.setItem(STORAGE, JSON.stringify(pendingImport)); }
        catch { $('analytics-file-status').textContent = 'Obnova se neuložila. Stávající statistiky zůstaly zachované.'; return; }
        state = pendingImport; pendingImport = null; persistent = true; damaged = false; selected = null;
        $('analytics-import-confirm').hidden = true; profiles(); render();
        $('analytics-file-status').textContent = 'Dlouhodobé statistiky byly obnoveny ze zálohy.';
      });
      storageNotice();
      return {open, record};
    }
  };
})();
