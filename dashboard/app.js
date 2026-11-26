/* Token Radar — the page. Renders window.RADAR (board.json's rows, the live
   set and the model) as a sortable, filterable board with a detail view.
   No network: the data ships beside the page in data.js, and nothing here
   fetches, imports or links out. */
(function () {
  'use strict';

  var R = window.RADAR;
  if (!R || !Array.isArray(R.rows)) {
    document.body.insertAdjacentHTML('beforeend', '<p style="padding:24px">Radar data missing: data.js did not load.</p>');
    return;
  }

  // The board rows carry no watchlist flag; the set comes from the snapshot's own list.
  var watchSlugs = new Set();
  (R.watchlist || []).forEach(function (s) { watchSlugs.add(s); });
  var isWatch = function (row) { return watchSlugs.has(row.slug); };

  var state = { view: 'board', q: '', cat: '', chain: '', watchOnly: false, sort: 'rank', detail: null };

  var $ = function (id) { return document.getElementById(id); };
  var rowsEl = $('rows'), liveRowsEl = $('liveRows'), boardTable = $('boardTable'), liveTable = $('liveTable');
  var emptyEl = $('empty'), countEl = $('count'), viewNote = $('viewNote');

  /** Escape text for HTML. */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /** $1,234,567,890 -> $1.23B; $512,720,081 -> $512.7M; $48,200 -> $48.2K. */
  function money(n) {
    if (n == null || !isFinite(n)) return '—';
    var abs = Math.abs(n);
    if (abs >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (abs >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (abs >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n);
  }

  function moneyFull(n) {
    if (n == null || !isFinite(n)) return '—';
    return '$' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function pct(n) {
    if (n == null || !isFinite(n)) return '—';
    var sign = n > 0 ? '+' : '';
    return sign + n.toFixed(1) + '%';
  }

  function pctClass(n) {
    if (n == null) return '';
    return n >= 0 ? 'pos' : 'neg';
  }

  function ageText(n) {
    if (n == null) return '—';
    if (n < 365) return n + 'd';
    var y = (n / 365).toFixed(1);
    return y + 'y';
  }

  function chainsText(chains) {
    if (!chains || chains.length === 0) return '—';
    if (chains.length <= 2) return chains.join(', ');
    return chains[0] + ' +' + (chains.length - 1);
  }

  /** The model, in the dashboard's own words. */
  function formulaText() {
    var m = R.model;
    return (
      'implied = TVL × ' + m.base_multiple +
      ' × (1 + clamp(7d, ' + m.growth_floor + '%, ' + m.growth_cap + '%) / 100 × ' + m.growth_weight + ')' +
      ' × (' + m.maturity_floor + ' + min(age, ' + m.maturity_days + 'd) / ' + m.maturity_days + 'd × ' + m.maturity_range + ')' +
      ' × (1 + min(chains, ' + m.breadth_chains + ') × ' + m.breadth_step + ')'
    );
  }

  /** Header facts, stats and the source line. */
  function renderHead() {
    $('modelTag').textContent = 'model ' + R.model_version;
    $('mastMeta').textContent = 'Snapshot ' + R.as_of + '  ·  Floor $50M  ·  No network, no tracking';
    var top = R.rows[0];
    var total = R.rows.reduce(function (a, r) { return a + r.implied_value_usd; }, 0);
    $('stats').innerHTML =
      '<div><dt>Protocols in snapshot</dt><dd>' + R.rows.length + ' <small>ranked of 758</small></dd></div>' +
      '<div><dt>Watchlist covered</dt><dd>' + R.watchlist_size + ' <small>of ' + R.watchlist_size + '</small></dd></div>' +
      '<div><dt>Early finds below the floor</dt><dd>' + R.early_size + '</dd></div>' +
      '<div><dt>Top implied value</dt><dd>' + money(top ? top.implied_value_usd : 0) + '</dd></div>' +
      '<div><dt>Total implied value</dt><dd>' + money(total) + '</dd></div>';
    $('formula').textContent = formulaText();
    $('sourceLine').textContent = 'Source: ' + R.source + '. Snapshot as of ' + R.as_of +
      '. “Records no token” is what the snapshot says, not proof a protocol has none. Implied values are this radar’s own claim, never the snapshot’s.';
  }

  /** Fill the category and chain selects from the rows. */
  function renderOptions() {
    var cats = {}, chains = {};
    R.rows.forEach(function (r) {
      if (r.category) cats[r.category] = true;
      (r.chains || []).forEach(function (c) { chains[c] = true; });
    });
    var catSel = $('cat'), chainSel = $('chain');
    Object.keys(cats).sort().forEach(function (c) {
      var o = document.createElement('option'); o.value = c; o.textContent = c; catSel.appendChild(o);
    });
    Object.keys(chains).sort().forEach(function (c) {
      var o = document.createElement('option'); o.value = c; o.textContent = c; chainSel.appendChild(o);
    });
  }

  /** The rows after the current filters, in the current sort. */
  function filteredRows() {
    var q = state.q.trim().toLowerCase();
    var list = R.rows.filter(function (r) {
      if (state.watchOnly && !isWatch(r)) return false;
      if (state.cat && r.category !== state.cat) return false;
      if (state.chain && (!r.chains || r.chains.indexOf(state.chain) < 0)) return false;
      if (q && r.name.toLowerCase().indexOf(q) < 0 && r.slug.toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    var dir = 1;
    var key = state.sort;
    list.sort(function (a, b) {
      if (key === 'rank') return a.rank - b.rank;
      if (key === 'tvl') return b.tvl_usd - a.tvl_usd;
      if (key === 'growth') return (b.change_7d == null ? -Infinity : b.change_7d) - (a.change_7d == null ? -Infinity : a.change_7d);
      if (key === 'age') return (b.age_days == null ? -1 : b.age_days) - (a.age_days == null ? -1 : a.age_days);
      if (key === 'name') return a.name.localeCompare(b.name);
      return 0;
    });
    return list;
  }

  function renderBoard() {
    var list = filteredRows();
    var max = R.rows.length ? R.rows[0].implied_value_usd : 1;
    var html = list.map(function (r) {
      var w = Math.max(2, Math.round((r.implied_value_usd / max) * 100));
      return '<tr data-slug="' + esc(r.slug) + '" data-selected="' + (state.detail === r.slug) + '">' +
        '<td class="num">' + r.rank + '</td>' +
        '<td class="name-cell"><span class="name">' + esc(r.name) + '</span>' +
        (isWatch(r) ? '<span class="badge">WATCHLIST</span>' : '') +
        '<br><span class="sub">' + esc(r.slug) + '</span></td>' +
        '<td>' + esc(r.category || '—') + '</td>' +
        '<td>' + esc(chainsText(r.chains)) + '</td>' +
        '<td class="num">' + money(r.tvl_usd) + '</td>' +
        '<td class="num ' + pctClass(r.change_7d) + '">' + pct(r.change_7d) + '</td>' +
        '<td class="num">' + ageText(r.age_days) + '</td>' +
        '<td><span class="implied"><span class="num">' + money(r.implied_value_usd) +
        '</span><span class="bar"><i style="width:' + w + '%"></i></span></span></td></tr>';
    }).join('');
    rowsEl.innerHTML = html;
    emptyEl.hidden = list.length > 0;
    countEl.textContent = 'Showing ' + list.length + ' of ' + R.rows.length;
    viewNote.textContent = 'Pre-token protocols only — live tokens sit under Live tokens.';
  }

  function renderLive() {
    var html = R.live.map(function (r) {
      return '<tr><td class="name-cell"><span class="name">' + esc(r.name) + '</span><br><span class="sub">' + esc(r.slug) + '</span></td>' +
        '<td>' + esc(r.category || '—') + '</td>' +
        '<td>' + esc(chainsText(r.chains)) + '</td>' +
        '<td class="num">' + money(r.tvl_usd) + '</td>' +
        '<td class="num ' + pctClass(r.change_7d) + '">' + pct(r.change_7d) + '</td>' +
        '<td class="num">' + money(r.mcap_usd) + '</td></tr>';
    }).join('');
    liveRowsEl.innerHTML = html;
    countEl.textContent = R.live.length + ' live-token protocols, by market cap';
    viewNote.textContent = 'These already trade — shown at the market’s own value, never ranked.';
  }

  function renderView() {
    var board = state.view === 'board';
    boardTable.hidden = !board;
    liveTable.hidden = board;
    $('controls').style.display = board ? '' : 'none';
    $('tabBoard').setAttribute('aria-pressed', String(board));
    $('tabLive').setAttribute('aria-pressed', String(!board));
    if (board) renderBoard(); else renderLive();
  }

  /** One farm step string -> its action plus a cost/time line. */
  function stepHtml(step) {
    var m = step.match(/^(.*?)\s+Cost:\s+(.*?)\s+Time:\s+(.*?)\.?$/);
    if (!m) return '<li>' + esc(step) + '</li>';
    return '<li>' + esc(m[1]) + '<span class="cost">Cost: ' + esc(m[2]) + ' · Time: ' + esc(m[3]) + '</span></li>';
  }

  function openDetail(slug) {
    var row = null;
    for (var i = 0; i < R.rows.length; i++) if (R.rows[i].slug === slug) { row = R.rows[i]; break; }
    var panel = $('detail');
    if (!row) { state.detail = null; panel.hidden = true; return; }
    state.detail = slug;
    $('dSub').textContent = 'Rank ' + row.rank + ' · ' + (row.category || 'Uncategorised') + ' · ' + (row.chains || []).join(', ');
    $('dName').textContent = row.name;
    var m = row.model;
    var base = Math.round(row.tvl_usd * m.base_multiple);
    $('dFacts').innerHTML =
      '<div><dt>TVL</dt><dd>' + moneyFull(row.tvl_usd) + '</dd></div>' +
      '<div><dt>7-day change</dt><dd>' + pct(row.change_7d) + '</dd></div>' +
      '<div><dt>Age without a token</dt><dd>' + (row.age_days == null ? 'unknown' : row.age_days + ' days') + '</dd></div>' +
      '<div><dt>Chains</dt><dd>' + (row.chains || []).length + '</dd></div>' +
      '<div><dt>Listed</dt><dd>' + (row.listed_at || '—') + '</dd></div>' +
      '<div><dt>Watchlist</dt><dd>' + (isWatch(row) ? 'yes' : 'early find') + '</dd></div>';
    $('dEquation').innerHTML =
      '<div><span>Base · TVL × ' + m.base_multiple + '</span><b>' + moneyFull(base) + '</b></div>' +
      '<div><span>Growth · 7d ' + pct(row.change_7d) + ' clamped to ' + m.growth_pct + '%</span><b>× ' + m.growth_multiplier + '</b></div>' +
      '<div><span>Maturity · ' + (row.age_days == null ? 'age unknown, 365d assumed' : row.age_days + ' days') + '</span><b>× ' + m.maturity_multiplier + '</b></div>' +
      '<div><span>Breadth · ' + (row.chains || []).length + ' chain' + ((row.chains || []).length === 1 ? '' : 's') + '</span><b>× ' + m.breadth_multiplier + '</b></div>' +
      '<div class="total"><span>Implied value</span><b>' + moneyFull(row.implied_value_usd) + '</b></div>';
    $('dSteps').innerHTML = row.farm_steps.map(stepHtml).join('');
    panel.hidden = false;
    renderBoardSelection();
  }

  function renderBoardSelection() {
    var trs = rowsEl.querySelectorAll('tr');
    for (var i = 0; i < trs.length; i++) {
      trs[i].setAttribute('data-selected', String(trs[i].getAttribute('data-slug') === state.detail));
    }
  }

  function closeDetail() {
    state.detail = null;
    $('detail').hidden = true;
    renderBoardSelection();
    syncHash();
  }

  /** Keep the URL hash in step with the view, so a link opens the same screen. */
  function syncHash() {
    var parts = [];
    if (state.view === 'live') parts.push('live');
    if (state.cat) parts.push('cat=' + encodeURIComponent(state.cat));
    if (state.q) parts.push('q=' + encodeURIComponent(state.q));
    if (state.detail) parts.push('detail=' + encodeURIComponent(state.detail));
    var h = parts.join('&');
    try {
      if (('' + location.hash).slice(1) !== h) history.replaceState(null, '', h ? '#' + h : location.pathname + location.search);
    } catch (e) { /* a file URL without history: the screen still renders */ }
  }

  function readHash() {
    var h = ('' + location.hash).replace(/^#/, '');
    if (!h) return;
    h.split('&').forEach(function (part) {
      var kv = part.split('=');
      var k = kv[0], v = kv[1] ? decodeURIComponent(kv[1]) : '';
      if (k === 'live') state.view = 'live';
      else if (k === 'cat') { state.cat = v; $('cat').value = v; }
      else if (k === 'chain') { state.chain = v; $('chain').value = v; }
      else if (k === 'q') { state.q = v; $('q').value = v; }
      else if (k === 'detail') state.detail = v;
      else if (k === 'watch') { state.watchOnly = true; $('watchOnly').checked = true; }
    });
  }

  // Wire up the controls.
  $('q').addEventListener('input', function (e) { state.q = e.target.value; renderBoard(); syncHash(); });
  $('cat').addEventListener('change', function (e) { state.cat = e.target.value; renderBoard(); syncHash(); });
  $('chain').addEventListener('change', function (e) { state.chain = e.target.value; renderBoard(); syncHash(); });
  $('watchOnly').addEventListener('change', function (e) { state.watchOnly = e.target.checked; renderBoard(); syncHash(); });
  $('sort').addEventListener('change', function (e) { state.sort = e.target.value; renderBoard(); syncHash(); });
  $('tabBoard').addEventListener('click', function () { state.view = 'board'; state.detail = null; $('detail').hidden = true; renderView(); syncHash(); });
  $('tabLive').addEventListener('click', function () { state.view = 'live'; state.detail = null; $('detail').hidden = true; renderView(); syncHash(); });
  $('dClose').addEventListener('click', closeDetail);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDetail(); });
  rowsEl.addEventListener('click', function (e) {
    var tr = e.target.closest ? e.target.closest('tr[data-slug]') : null;
    if (tr) { openDetail(tr.getAttribute('data-slug')); syncHash(); }
  });
  boardTable.querySelectorAll('th button[data-sort]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.sort = btn.getAttribute('data-sort');
      $('sort').value = state.sort;
      renderBoard();
      syncHash();
    });
  });

  renderHead();
  renderOptions();
  readHash();
  renderView();
  if (state.detail) openDetail(state.detail);
})();
