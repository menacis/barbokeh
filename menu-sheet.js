// Loads the menu from the published Google Sheet.
// Sheet columns: Tab | Heading | Name | Description | Show
// If the sheet can't be read or looks wrong, the menu already written in index.html stays.
(function () {
  var SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQWtHdDNx9t4HRyaor8EyGINOkqewDnfAJZH889Lj2fIjc8NXgsApLu0v_8QohAAzMS5CoWzECFA0dK/pub?output=csv';
  if (!SHEET_CSV_URL) return;

  var TABS = ['cocktails', 'food', 'more'];

  function parseCSV(text) {
    var rows = [], row = [], field = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
        else if (c === '"') q = false;
        else field += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); rows.push(row); row = []; field = '';
      } else field += c;
    }
    if (field || row.length) { row.push(field); rows.push(row); }
    return rows;
  }

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function itemHTML(it) {
    var desc = it.desc ? '<p class="item-desc">' + esc(it.desc).replace(/\n/g, '<br />') + '</p>' : '';
    return '<li><div class="item-row"><span class="item-name">' + esc(it.name) + '</span></div>' + desc + '</li>';
  }

  function col(items, title) {
    var h = title ? '<h3 class="script menu-title">' + esc(title) + '</h3>' : '';
    return '<article class="menu-col">' + h + '<ul class="menu-list">' + items.map(itemHTML).join('') + '</ul></article>';
  }

  function render(panel, items) {
    var headings = [];
    items.forEach(function (it) { if (headings.indexOf(it.heading) < 0) headings.push(it.heading); });
    var out = '';
    if (headings.length > 1) {
      out = '<div class="menu-grid menu-grid-more">' + headings.map(function (h) {
        return col(items.filter(function (it) { return it.heading === h; }), h);
      }).join('') + '</div>';
    } else {
      var half = Math.ceil(items.length / 2);
      out = (headings[0] ? '<p class="menu-sub">' + esc(headings[0]) + '</p>' : '') +
        '<div class="menu-grid">' + col(items.slice(0, half)) + col(items.slice(half)) + '</div>';
    }
    panel.querySelectorAll('.menu-sub, .menu-grid').forEach(function (el) { el.remove(); });
    var aside = panel.querySelector('.menu-aside');
    var wrap = document.createElement('div');
    wrap.innerHTML = out;
    while (wrap.firstChild) panel.insertBefore(wrap.firstChild, aside);
  }

  fetch(SHEET_CSV_URL + (SHEET_CSV_URL.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now())
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
    .then(function (text) {
      var rows = parseCSV(text);
      var head = (rows.shift() || []).map(function (h) { return h.trim().toLowerCase(); });
      var ix = {};
      ['tab', 'heading', 'name', 'description', 'show'].forEach(function (k) { ix[k] = head.indexOf(k); });
      if (ix.tab < 0 || ix.name < 0) throw new Error('missing columns');
      var byTab = { cocktails: [], food: [], more: [] };
      rows.forEach(function (r) {
        var tab = (r[ix.tab] || '').trim().toLowerCase();
        var name = (r[ix.name] || '').trim();
        var show = ix.show < 0 ? '' : (r[ix.show] || '').trim().toLowerCase();
        if (!byTab[tab] || !name || ['no', 'n', 'false', 'hide', '0'].indexOf(show) >= 0) return;
        var heading = ix.heading < 0 ? '' : (r[ix.heading] || '').trim();
        // A heading that just repeats the tab name (or a dash) means "no heading".
        if (heading.toLowerCase() === tab || heading === '-') heading = '';
        byTab[tab].push({
          heading: heading,
          name: name,
          desc: ix.description < 0 ? '' : (r[ix.description] || '').trim(),
        });
      });
      TABS.forEach(function (t) {
        if (byTab[t].length) render(document.getElementById('panel-' + t), byTab[t]);
      });
    })
    .catch(function (e) { console.warn('Menu sheet not loaded, showing built-in menu.', e); });
})();
