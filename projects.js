/* Projects drop-down for the AtulAI portfolio.
 * Nothing here runs until a visitor first hovers, focuses or taps "Projects".
 * The list comes from projects.json. All text is written with textContent,
 * so project data can never inject HTML. */
(function () {
  'use strict';
  if (window.AtulProjects) return;

  var DATA_URL = 'projects.json';
  var DEFAULT_NOTE = 'The projects below are created for learning and knowledge purposes only.';
  var note = DEFAULT_NOTE;
  var li, link, pop, card, projects = null, loadErr = false, loading = false;
  var isOpen = false, closeTimer = null, lastPtr = 'mouse', attached = false;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function str(v) { return typeof v === 'string' ? v.trim() : ''; }
  // Allowed: https:// or http:// links, and plain relative paths such as ip-isp.html.
  function safeUrl(u) {
    u = str(u);
    if (/^https?:\/\/[^\s]+$/i.test(u)) return u;
    return /^[A-Za-z0-9_][A-Za-z0-9_\-.\/]*$/.test(u) && u.indexOf('..') === -1 ? u : '';
  }
  function host(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }

  function items() { return Array.prototype.slice.call(card.querySelectorAll('a.pj-item')); }

  function render() {
    card.textContent = '';
    if (loading) { card.appendChild(el('p', 'pj-msg', 'Loading projects...')); return; }
    if (loadErr) {
      card.appendChild(el('p', 'pj-msg bad', 'Could not load the projects.'));
      var r = el('button', 'pj-retry', 'Try again'); r.type = 'button';
      r.addEventListener('click', function () { fetchList(); });
      card.appendChild(r);
      return;
    }
    if (!projects || !projects.length) { card.appendChild(el('p', 'pj-msg', 'Projects will be added here soon.')); return; }
    card.appendChild(el('p', 'pj-note', note));
    var ul = el('ul', 'pj-list');
    projects.forEach(function (p) {
      var href = safeUrl(p.url) || safeUrl(p.live);
      var ext = /^https?:\/\//i.test(href), x = el('li');
      var b;
      if (href) {
        b = el('a', 'pj-item'); b.href = href;
        if (ext) { b.target = '_blank'; b.rel = 'noopener noreferrer'; }
      } else { b = el('div', 'pj-item pj-off'); }
      var t = el('strong', null, str(p.title));
      if (safeUrl(p.live) && !safeUrl(p.url)) t.appendChild(el('span', 'pj-live', 'Live'));
      b.appendChild(t);
      if (str(p.tagline)) b.appendChild(el('span', 'sub', str(p.tagline)));
      if (ext) b.appendChild(el('span', 'pj-ext', 'Opens ' + host(href) + ' \u2197'));
      x.appendChild(b); ul.appendChild(x);
    });
    card.appendChild(ul);
  }

  function fetchList() {
    loading = true; loadErr = false; render(); place();
    return fetch(DATA_URL, { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('bad'); return r.json(); })
      .then(function (d) {
        var list = d && Array.isArray(d.projects) ? d.projects : [];
        projects = list.filter(function (p) { return p && typeof p === 'object' && str(p.title); });
        note = str(d && d.note) || DEFAULT_NOTE;
      })
      .catch(function () { loadErr = true; projects = null; })
      .then(function () { loading = false; render(); place(); });
  }

  // Keep the panel inside the screen (it is centred under the link).
  function place() {
    if (!isOpen || !pop) return;
    pop.style.setProperty('--pj-shift', '0px');
    var r = pop.getBoundingClientRect(), vw = document.documentElement.clientWidth, s = 0;
    if (r.right > vw - 8) s = vw - 8 - r.right;
    if (r.left + s < 8) s = 8 - r.left;
    pop.style.setProperty('--pj-shift', Math.round(s) + 'px');
  }

  function open() {
    clearTimeout(closeTimer);
    if (isOpen) return;
    isOpen = true; pop.hidden = false; link.setAttribute('aria-expanded', 'true'); place();
    if (projects === null && !loading) fetchList();
  }
  function close(refocus) {
    clearTimeout(closeTimer);
    if (!isOpen) return;
    isOpen = false; pop.hidden = true; link.setAttribute('aria-expanded', 'false');
    if (refocus) link.focus();
  }
  function closeSoon() { clearTimeout(closeTimer); closeTimer = setTimeout(function () { close(false); }, 240); }

  function attach(item, a, openNow) {
    if (attached) return;
    attached = true; li = item; link = a;
    pop = el('div', 'pj-pop'); pop.hidden = true; pop.id = 'pjMenu';
    card = el('div', 'pj-card');
    pop.appendChild(card); li.appendChild(pop);
    link.setAttribute('aria-controls', 'pjMenu');

    link.addEventListener('pointerdown', function (e) { lastPtr = e.pointerType || 'mouse'; });
    li.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') open(); });
    li.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') closeSoon(); });
    link.addEventListener('click', function (e) {
      e.preventDefault();
      // Mouse: the hover already opened it, so a click keeps it open. Touch and keyboard toggle.
      if (e.detail > 0 && lastPtr === 'mouse') open();
      else if (isOpen) close(false); else open();
    });
    li.addEventListener('focusout', function (e) {
      if (isOpen && e.relatedTarget && !li.contains(e.relatedTarget)) close(false);
    });
    li.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen) { e.stopPropagation(); close(true); return; }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      if (!isOpen) open();
      var list = items(); if (!list.length) return;
      var i = list.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') i = i < list.length - 1 ? i + 1 : 0;
      else i = i > 0 ? i - 1 : list.length - 1;
      list[i].focus();
    });
    document.addEventListener('pointerdown', function (e) { if (isOpen && !li.contains(e.target)) close(false); });
    addEventListener('resize', place);
    if (openNow) open();
  }

  window.AtulProjects = { attach: attach, open: function () { if (attached) open(); }, close: function () { if (attached) close(false); } };
})();
