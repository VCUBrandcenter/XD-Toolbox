/* XD Toolbox: progressive enhancement for the rendered README.
   Without JavaScript the page is still a complete, readable list. */
(function () {
  'use strict';

  var main = document.getElementById('main');
  var input = document.getElementById('q');
  var chipsEl = document.getElementById('chips');
  var countEl = document.getElementById('count');
  var emptyEl = document.getElementById('empty');
  var themeBtn = document.getElementById('theme-toggle');

  /* Open every link in a new tab, except in-page anchors and the home link. */
  Array.prototype.forEach.call(document.querySelectorAll('a[href]'), function (a) {
    var href = a.getAttribute('href');
    if (href.charAt(0) === '#' || a.classList.contains('brand') || a.classList.contains('skip')) return;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  });

  if (!main || !input) return;

  var norm = function (s) {
    return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  };

  /* 1. Index the DOM: h2 = stage, h3 = category, li = resource card. */
  var stages = [];   // {name, h2, blurb, cats: [{h3, blurb, ul, items}]}
  var items = [];    // {li, text, stage, cat, nameEl, nameText}
  var stage = null, cat = null;

  Array.prototype.forEach.call(main.children, function (el) {
    if (el.tagName === 'H2') {
      stage = { name: el.textContent.trim(), h2: el, blurb: null, cats: [] };
      stages.push(stage); cat = null;
    } else if (el.tagName === 'H3' && stage) {
      cat = { h3: el, blurb: null, ul: null, items: [] };
      stage.cats.push(cat);
    } else if (el.tagName === 'P' && el.firstElementChild && el.firstElementChild.tagName === 'EM' &&
               el.textContent.trim() === el.firstElementChild.textContent.trim()) {
      if (cat && !cat.ul) cat.blurb = el; else if (stage && !cat) stage.blurb = el;
    } else if (el.tagName === 'UL' && cat) {
      cat.ul = el;
      Array.prototype.forEach.call(el.children, function (li) { enhance(li, stage, cat); });
    }
  });

  function enhance(li, stage, cat) {
    var link = li.querySelector('a');
    if (!link) return;
    /* Drop the " - " separator that follows the name in the markdown. */
    var next = link.nextSibling;
    if (next && next.nodeType === 3) next.textContent = next.textContent.replace(/^\s*-\s*/, '');
    var desc = document.createElement('span');
    desc.className = 'desc';
    while (link.nextSibling) desc.appendChild(link.nextSibling);
    li.appendChild(desc);

    /* Pull (Paid)/(Freemium) out of the description into a tag. */
    var meta = document.createElement('span');
    meta.className = 'card-meta';
    var host = '';
    try { host = new URL(link.href).hostname.replace(/^www\./, ''); } catch (e) {}
    var h = document.createElement('span'); h.className = 'host'; h.textContent = host;
    meta.appendChild(h);
    desc.innerHTML = desc.innerHTML.replace(/\s*\((Paid|Freemium)\)\s*\.?/g, function (_, t) {
      var tag = document.createElement('span');
      tag.className = 'tag'; tag.textContent = t;
      meta.appendChild(tag);
      return ' ';
    }).trim();
    li.appendChild(meta);

    var item = {
      li: li, stage: stage, cat: cat, nameEl: link, nameText: link.textContent,
      text: norm([link.textContent, desc.textContent, host, cat.h3.textContent, stage.name].join(' '))
    };
    items.push(item); cat.items.push(item);
  }

  /* 2. Stage chips. */
  var active = 'all';
  var chipNames = ['All'].concat(stages.map(function (s) { return s.name; }));
  chipNames.forEach(function (name) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = name;
    b.dataset.stage = name === 'All' ? 'all' : name;
    b.setAttribute('aria-pressed', String(b.dataset.stage === active));
    b.addEventListener('click', function () { setStage(b.dataset.stage); apply(true); });
    chipsEl.appendChild(b);
  });
  function setStage(s) {
    active = s;
    Array.prototype.forEach.call(chipsEl.children, function (c) {
      c.setAttribute('aria-pressed', String(c.dataset.stage === s));
    });
  }

  /* 3. Filtering. */
  var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  function apply(push) {
    var q = norm(input.value.trim());
    var terms = q ? q.split(/\s+/) : [];
    var shown = 0;
    var hl = terms.length ? new RegExp('(' + terms.map(esc).join('|') + ')', 'gi') : null;

    items.forEach(function (it) {
      var ok = (active === 'all' || it.stage.name === active) &&
               terms.every(function (t) { return it.text.indexOf(t) !== -1; });
      it.li.classList.toggle('is-hidden', !ok);
      highlight(it.nameEl, it.nameText, ok ? hl : null);
      if (ok) shown++;
    });
    stages.forEach(function (s) {
      var any = false;
      s.cats.forEach(function (c) {
        var vis = c.items.some(function (it) { return !it.li.classList.contains('is-hidden'); });
        [c.h3, c.blurb, c.ul].forEach(function (el) { if (el) el.classList.toggle('is-hidden', !vis); });
        any = any || vis;
      });
      [s.h2, s.blurb].forEach(function (el) { if (el) el.classList.toggle('is-hidden', !any); });
    });
    var first = true;
    stages.forEach(function (s) {
      var vis = !s.h2.classList.contains('is-hidden');
      s.h2.classList.toggle('first-visible', vis && first);
      if (vis) first = false;
    });

    countEl.textContent = (terms.length || active !== 'all')
      ? shown + ' of ' + items.length + ' resources'
      : items.length + ' resources';
    emptyEl.hidden = shown !== 0;

    if (push !== false) {
      var p = new URLSearchParams();
      if (input.value.trim()) p.set('q', input.value.trim());
      if (active !== 'all') p.set('stage', active);
      var qs = p.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    }
  }

  function highlight(el, text, re) {
    el.textContent = '';
    if (!re) { el.textContent = text; return; }
    var last = 0, m, src = norm(text);
    re.lastIndex = 0;
    while ((m = re.exec(src))) {
      if (!m[0]) { re.lastIndex++; continue; }
      el.appendChild(document.createTextNode(text.slice(last, m.index)));
      var mk = document.createElement('mark');
      mk.textContent = text.slice(m.index, m.index + m[0].length);
      el.appendChild(mk);
      last = m.index + m[0].length;
    }
    el.appendChild(document.createTextNode(text.slice(last)));
  }

  var raf = 0;
  input.addEventListener('input', function () {
    cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { apply(true); });
  });
  document.getElementById('clear').addEventListener('click', function () {
    input.value = ''; setStage('all'); apply(true); input.focus();
  });

  /* Keyboard: "/" focuses search, Esc clears it. */
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== input && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
      e.preventDefault(); input.focus(); input.select();
    } else if (e.key === 'Escape' && document.activeElement === input) {
      input.value = ''; apply(true);
    }
  });

  /* Restore state from the URL so filtered views are shareable. */
  var params = new URLSearchParams(location.search);
  if (params.get('q')) input.value = params.get('q');
  if (params.get('stage') && chipNames.indexOf(params.get('stage')) !== -1) setStage(params.get('stage'));
  apply(false);

  /* 4. Theme toggle (follows the OS until the user picks one). */
  if (themeBtn) {
    var current = function () {
      return document.documentElement.dataset.theme ||
        (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    };
    var label = function () {
      themeBtn.setAttribute('aria-label', current() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    };
    label();
    themeBtn.addEventListener('click', function () {
      var next = current() === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('xd-theme', next); } catch (e) {}
      label();
    });
  }
})();
