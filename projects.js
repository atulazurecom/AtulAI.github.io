/* Projects viewer for the AtulAI portfolio.
 * Loaded only when a visitor clicks "Projects". Reads the list from projects.json.
 * All text is written with textContent, so project data can never inject HTML. */
(function () {
  'use strict';
  if (window.AtulProjects) return;

  var DATA_URL = 'projects.json';
  var DEFAULT_NOTE = 'The projects below are created for learning and knowledge purposes only.';
  var note = DEFAULT_NOTE;
  var root, dlg, titleEl, bodyEl, backBtn, lastFocus = null, projects = null, loadErr = false, query = '';

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function str(v) { return typeof v === 'string' ? v.trim() : ''; }
  function arr(v) { return Array.isArray(v) ? v.filter(function (x) { return typeof x === 'string' && x.trim(); }) : []; }
  // Allowed: https:// or http:// links, and plain relative paths such as ip-isp.html (no colon, so no javascript: etc.)
  function safeUrl(u) {
    u = str(u);
    if (/^https?:\/\/[^\s]+$/i.test(u)) return u;
    return /^[A-Za-z0-9_][A-Za-z0-9_\-.\/]*$/.test(u) && u.indexOf('..') === -1 ? u : '';
  }
  function host(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }

  function build() {
    root = el('div', 'pj-root'); root.hidden = true;
    var back = el('div', 'pj-back');
    back.addEventListener('click', close);
    dlg = el('div', 'pj-dlg');
    dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-labelledby', 'pjTitle');
    var head = el('div', 'pj-head');
    backBtn = el('button', null, '\u2190 Back'); backBtn.type = 'button'; backBtn.hidden = true;
    backBtn.addEventListener('click', showList);
    titleEl = el('h2', null, 'Projects'); titleEl.id = 'pjTitle';
    var x = el('button', 'pj-x', '\u00D7'); x.type = 'button'; x.setAttribute('aria-label', 'Close projects');
    x.addEventListener('click', close);
    head.appendChild(backBtn); head.appendChild(titleEl); head.appendChild(x);
    bodyEl = el('div', 'pj-body');
    dlg.appendChild(head); dlg.appendChild(bodyEl);
    root.appendChild(back); root.appendChild(dlg);
    document.body.appendChild(root);
    root.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = dlg.querySelectorAll('button, a[href], input');
      f = Array.prototype.filter.call(f, function (n) { return !n.hidden && n.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  function message(text, bad) { bodyEl.textContent = ''; bodyEl.appendChild(el('div', 'pj-msg' + (bad ? ' bad' : ''), text)); }

  function load() {
    message('Loading projects...');
    return fetch(DATA_URL, { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('bad'); return r.json(); })
      .then(function (d) {
        var list = d && Array.isArray(d.projects) ? d.projects : [];
        projects = list.filter(function (p) { return p && typeof p === 'object' && str(p.title); });
        note = str(d && d.note) || DEFAULT_NOTE;
        loadErr = false;
      })
      .catch(function () { loadErr = true; projects = null; });
  }

  function matches(p, q) {
    if (!q) return true;
    var hay = [p.title, p.tagline, p.client, p.role].concat(arr(p.tech)).map(str).join(' ').toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  function showList() {
    backBtn.hidden = true; titleEl.textContent = 'Projects'; bodyEl.scrollTop = 0;
    if (loadErr) { message('Could not load the projects. Please check your connection and try again.', true); return; }
    if (!projects || !projects.length) { message('Projects will be added here soon.'); return; }
    bodyEl.textContent = '';
    bodyEl.appendChild(el('p', 'pj-note', note));
    var search = null, count = el('p', 'pj-count'), ul = el('ul', 'pj-list');
    if (projects.length > 5) {
      search = el('input', 'pj-search'); search.type = 'search'; search.placeholder = 'Search projects or technology';
      search.setAttribute('aria-label', 'Search projects'); search.value = query;
      search.addEventListener('input', function () { query = search.value.trim().toLowerCase(); fill(); });
      bodyEl.appendChild(search);
    }
    bodyEl.appendChild(count); bodyEl.appendChild(ul);
    function fill() {
      ul.textContent = '';
      var shown = projects.filter(function (p) { return matches(p, query); });
      count.textContent = shown.length + (shown.length === 1 ? ' project' : ' projects');
      shown.forEach(function (p) {
        var li = el('li'), ext = /^https?:\/\//i.test(safeUrl(p.url)) ? safeUrl(p.url) : '', b;
        if (ext) { b = el('a', 'pj-item'); b.href = ext; b.target = '_blank'; b.rel = 'noopener noreferrer'; }
        else { b = el('button', 'pj-item'); b.type = 'button'; }
        var head = el('strong', null, str(p.title));
        if (safeUrl(p.live)) head.appendChild(el('span', 'pj-live', 'Live'));
        b.appendChild(head);
        if (str(p.tagline)) b.appendChild(el('span', 'sub', str(p.tagline)));
        var tech = arr(p.tech).slice(0, 5);
        if (ext) { var ex = el('ul', 'pj-tags'); ex.appendChild(el('li', 'pj-ext', 'Opens ' + host(ext) + ' (external site)')); b.appendChild(ex); }
        else {
          if (tech.length) { var t = el('ul', 'pj-tags'); tech.forEach(function (x) { t.appendChild(el('li', null, x.trim())); }); b.appendChild(t); }
          b.addEventListener('click', function () { showDetail(p); });
        }
        li.appendChild(b); ul.appendChild(li);
      });
      if (!shown.length) ul.appendChild(el('li', 'pj-msg', 'No project matches your search.'));
    }
    fill();
    (search || ul.querySelector('button') || dlg.querySelector('.pj-x')).focus();
  }

  function section(title) { var s = el('section', 'pj-sec'); s.appendChild(el('h3', null, title)); return s; }

  function showDetail(p) {
    backBtn.hidden = false; titleEl.textContent = str(p.title); bodyEl.textContent = ''; bodyEl.scrollTop = 0;
    var meta = el('div', 'pj-meta');
    [['Client', p.client], ['Role', p.role], ['Period', p.period]].forEach(function (m) {
      if (str(m[1])) { var s = el('span'); s.appendChild(el('b', null, m[0] + ': ')); s.appendChild(document.createTextNode(str(m[1]))); meta.appendChild(s); }
    });
    if (str(p.tagline)) bodyEl.appendChild(el('p', 'pj-sub', str(p.tagline)));
    if (meta.children.length) bodyEl.appendChild(meta);
    var tech = arr(p.tech);
    if (tech.length) { var t = el('ul', 'pj-tags'); tech.forEach(function (x) { t.appendChild(el('li', null, x.trim())); }); bodyEl.appendChild(t); }
    if (str(p.overview)) {
      var o = section('Overview');
      str(p.overview).split(/\n+/).forEach(function (line) { if (line.trim()) o.appendChild(el('p', null, line.trim())); });
      bodyEl.appendChild(o);
    }
    [['What I did', p.highlights], ['Result', p.impact]].forEach(function (g) {
      var items = arr(g[1]);
      if (!items.length) return;
      var s = section(g[0]), u = el('ul', 'pj-pts');
      items.forEach(function (x) { u.appendChild(el('li', null, x.trim())); });
      s.appendChild(u); bodyEl.appendChild(s);
    });
    var links = [];
    if (safeUrl(p.live)) links.push({ label: 'Open live project', url: p.live, primary: true });
    if (safeUrl(p.code)) links.push({ label: 'View code', url: p.code });
    (Array.isArray(p.links) ? p.links : []).forEach(function (l) { if (l && safeUrl(l.url)) links.push(l); });
    if (links.length) {
      var s2 = section('Links'), wrap = el('div', 'pj-links');
      links.forEach(function (l) {
        var a = el('a', l.primary ? 'pj-primary' : null, str(l.label) || 'Open'); a.href = safeUrl(l.url); a.target = '_blank'; a.rel = 'noopener noreferrer'; wrap.appendChild(a);
      });
      s2.appendChild(wrap); bodyEl.appendChild(s2);
    }
    backBtn.focus();
  }

  function close() {
    if (!root || root.hidden) return;
    root.hidden = true; document.documentElement.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function open(trigger) {
    if (!root) build();
    lastFocus = trigger || document.activeElement;
    root.hidden = false; document.documentElement.style.overflow = 'hidden';
    if (projects) { showList(); return; }
    backBtn.hidden = true; titleEl.textContent = 'Projects';
    dlg.querySelector('.pj-x').focus();
    load().then(showList);
  }

  window.AtulProjects = { open: open, close: close };
})();
