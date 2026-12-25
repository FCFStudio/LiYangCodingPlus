/* Lucian UX/UI Prompt #429 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#429 */
/* Search autocomplete：经典风题目/课程列表搜索框，建议项来自真实列表，↑↓ 选择、Enter 跳转，保留原有范围多选 */
(function () {
  var CSS = [
    'html:not([data-style="classic"]) .search-box.u429-on .u429-f{display:contents}',
    'html:not([data-style="classic"]) .search-box.u429-on .u429-dd,',
    'html:not([data-style="classic"]) .search-box.u429-on .u429-live,',
    'html:not([data-style="classic"]) .search-box.u429-on .u429-f>.u429-kb,',
    'html:not([data-style="classic"]) .search-box.u429-on .u429-f>svg{display:none!important}',
    'html[data-style="classic"] .search-box.u429-on{position:relative;height:auto;zoom:1!important;display:flex;align-items:stretch;margin-bottom:16px}',
    'html[data-style="classic"] .search-box.u429-on .u429-f{position:relative;z-index:2;flex:1;min-width:0;display:flex;align-items:center;gap:10px;height:44px;padding:0 9px 0 15px;border-radius:14px 0 0 14px;background:var(--ux-surface);box-shadow:0 0 0 1px var(--ux-line-2),0 10px 24px -14px var(--ux-shadow-strong);cursor:text;transition:box-shadow .2s var(--ux-ease)}',
    'html[data-style="classic"] .search-box.u429-on .u429-f:focus-within,html[data-style="classic"] .search-box.u429-on.is-open .u429-f{box-shadow:0 0 0 1.5px var(--ux-accent),0 0 0 5px var(--ux-accent-soft),0 10px 24px -14px var(--ux-shadow-strong)}',
    'html[data-style="classic"] .search-box.u429-on .u429-f>svg{flex:none;width:18px;height:18px;fill:none;stroke:var(--ux-ink-3);stroke-width:2;stroke-linecap:round}',
    'html[data-style="classic"] .search-box.u429-on #searchInput{flex:1;min-width:0;height:100%!important;max-height:none!important;padding:0!important;border:0!important;border-radius:0!important;background:none!important;font-size:15px;font-weight:500;color:var(--ux-ink);outline:none}',
    'html[data-style="classic"] .search-box.u429-on #searchInput::placeholder{color:var(--ux-ink-3);opacity:1}',
    'html[data-style="classic"] .search-box.u429-on .u429-kb{flex:none;height:24px;padding:0 7px;border-radius:7px;display:grid;place-items:center;background:var(--ux-surface-2);box-shadow:inset 0 0 0 1px var(--ux-line);font:inherit;font-size:11.5px;font-weight:600;color:var(--ux-ink-3)}',
    'html[data-style="classic"] .search-box.u429-on .ms{position:relative;z-index:3;height:44px}',
    'html[data-style="classic"] .search-box.u429-on .ms-btn{height:44px!important;max-height:44px!important;border-radius:0 14px 14px 0!important;background:var(--ux-surface-2)!important;box-shadow:0 0 0 1px var(--ux-line-2)}',
    'html[data-style="classic"] .u429-dd{position:absolute;left:0;right:0;top:52px;z-index:60;margin:0;padding:6px;border-radius:14px;background:var(--ux-surface);box-shadow:0 0 0 1px var(--ux-line-2),0 22px 44px -18px var(--ux-shadow-strong);transform-origin:50% 0;opacity:0;transform:translateY(-8px) scale(.96);visibility:hidden;transition:opacity .16s var(--ux-ease),transform .2s var(--ux-ease),visibility 0s linear .2s}',
    'html[data-style="classic"] .search-box.u429-on.is-open .u429-dd{opacity:1;transform:none;visibility:visible;transition:opacity .18s var(--ux-ease),transform .5s cubic-bezier(.3,1.4,.5,1),visibility 0s}',
    'html[data-style="classic"] .u429-pill{position:absolute;left:6px;right:6px;top:6px;height:40px;border-radius:10px;background:color-mix(in srgb,var(--ux-ink) 7%,transparent);transform:translateY(var(--py,0px));opacity:var(--po,0);transition:transform .45s cubic-bezier(.3,1.5,.5,1),opacity .15s}',
    'html[data-style="classic"] .u429-lb{position:relative}',
    'html[data-style="classic"] .u429-o{position:relative;display:flex;align-items:center;gap:11px;height:40px;padding:0 10px;border-radius:10px;cursor:pointer;color:var(--ux-ink-2)}',
    'html[data-style="classic"] .search-box.u429-on.is-open .u429-o{animation:u429-row .45s cubic-bezier(.3,1.4,.5,1) both;animation-delay:calc(var(--i) * 35ms)}',
    '@keyframes u429-row{from{opacity:0;transform:translateY(-6px)}}',
    'html[data-style="classic"] .u429-o[aria-selected="true"]{color:var(--ux-ink)}',
    'html[data-style="classic"] .u429-ic{flex:none;width:26px;height:26px;border-radius:8px;display:grid;place-items:center;background:var(--ux-surface-2);color:var(--ux-ink-2)}',
    'html[data-style="classic"] .u429-ic svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}',
    'html[data-style="classic"] .u429-t{flex:1;min-width:0;font-size:13.5px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    'html[data-style="classic"] .u429-t mark{background:none;color:var(--ux-ink);font-weight:700}',
    'html[data-style="classic"] .u429-m{flex:none;font-size:11.5px;color:var(--ux-ink-3)}',
    'html[data-style="classic"] .u429-en{flex:none;width:20px;height:20px;border-radius:6px;display:grid;place-items:center;box-shadow:inset 0 0 0 1px var(--ux-line-2);font-size:11px;color:var(--ux-ink-3);opacity:0;transform:scale(.6);transition:opacity .15s,transform .35s cubic-bezier(.34,1.7,.5,1)}',
    'html[data-style="classic"] .u429-o[aria-selected="true"] .u429-en{opacity:1;transform:none}',
    'html[data-style="classic"] .u429-no{padding:12px 10px;font-size:13px;color:var(--ux-ink-3)}',
    'html[data-style="classic"] .u429-live{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}'
  ].join('\n');
  var style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  window.LiYangInitSearch429 = function (cfg) {
    var input = document.getElementById(cfg.inputId);
    var box = input && input.closest('.search-box');
    if (!input || !box) return;
    box.classList.add('u429-on');

    var iconSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>';
    var kbd = document.createElement('kbd');
    kbd.className = 'u429-kb';
    kbd.setAttribute('aria-hidden', 'true');
    var mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
    kbd.textContent = mac ? '⌘K' : 'Ctrl K';
    var iconWrap = document.createElement('span');
    iconWrap.innerHTML = iconSvg;
    var field = document.createElement('div');
    field.className = 'u429-f';
    input.parentNode.insertBefore(field, input);
    field.appendChild(iconWrap.firstChild);
    field.appendChild(input);
    field.appendChild(kbd);

    var dd = document.createElement('div');
    dd.className = 'u429-dd';
    dd.innerHTML = '<i class="u429-pill" aria-hidden="true"></i><div class="u429-lb" role="listbox"></div>';
    box.appendChild(dd);
    var live = document.createElement('p');
    live.className = 'u429-live';
    live.setAttribute('role', 'status');
    box.appendChild(live);

    var pill = dd.querySelector('.u429-pill'), lb = dd.querySelector('.u429-lb');
    var uid = 'u429' + cfg.kind + Math.random().toString(36).slice(2, 6);
    lb.id = uid + 'lb';
    input.setAttribute('aria-controls', lb.id);
    var list = [], act = -1, picked = false;
    var normFn = cfg.norm || function (s) { return String(s == null ? '' : s).toLowerCase().replace(/[\s\t]/g, ''); };
    var ICON = '<path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>';
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function idOf(r) {
      if (cfg.getId) return String(cfg.getId(r) || '').trim();
      var idEl = r.querySelector(cfg.idSelector);
      return idEl ? idEl.textContent.trim() : '';
    }
    function nameOf(r) {
      if (cfg.getName) return String(cfg.getName(r) || '').trim();
      var nameEl = r.querySelector(cfg.nameSelector);
      if (!nameEl) return '';
      var nodes = nameEl.childNodes, s = '';
      for (var i = 0; i < nodes.length; i++) if (nodes[i].nodeType === 3) s += nodes[i].nodeValue;
      return s.trim();
    }
    function hl(s, t) {
      if (!t) return esc(s);
      var map = [], chars = '';
      for (var i = 0; i < s.length; i++) {
        var ch = s[i];
        if (/[\s\t]/.test(ch)) continue;
        chars += ch.toLowerCase();
        map.push(i);
      }
      var at = chars.indexOf(t);
      if (at < 0) return esc(s);
      var a = map[at], b = map[at + t.length - 1] + 1;
      return esc(s.slice(0, a)) + '<mark>' + esc(s.slice(a, b)) + '</mark>' + esc(s.slice(b));
    }
    function setOpen(v) { box.classList.toggle('is-open', v); input.setAttribute('aria-expanded', v ? 'true' : 'false'); if (!v) input.removeAttribute('aria-activedescendant'); }
    function readData(t) {
      var rows = document.querySelectorAll(cfg.listSelector);
      var out = [];
      rows.forEach(function (r) {
        var id = idOf(r), name = nameOf(r);
        if (!id && !name) return;
        var ok;
        if (cfg.liveMatch) ok = !!cfg.liveMatch(r, t);
        else ok = normFn(id).indexOf(t) !== -1 || normFn(name).indexOf(t) !== -1;
        if (ok) out.push({ id: id, name: name, href: r.getAttribute('href') });
      });
      return out;
    }
    function render() {
      if (document.documentElement.getAttribute('data-style') !== 'classic') { setOpen(false); return; }
      var t = normFn(input.value);
      if (!t) { list = []; setOpen(false); return; }
      list = readData(t).slice(0, 4);
      lb.innerHTML = list.length ? list.map(function (d, i) {
        return '<div class="u429-o" role="option" id="' + uid + i + '" aria-selected="false" style="--i:' + i + '">' +
          '<span class="u429-ic" aria-hidden="true"><svg viewBox="0 0 24 24">' + ICON + '</svg></span>' +
          '<span class="u429-t">' + hl(d.name, t) + '</span>' +
          '<span class="u429-m">' + esc(d.id) + '</span>' +
          '<span class="u429-en" aria-hidden="true">↵</span></div>';
      }).join('') : '<div class="u429-no">没有匹配项</div>';
      var was = box.classList.contains('is-open');
      setOpen(true);
      if (!was) Array.prototype.forEach.call(lb.children, function (o) { o.style.animation = 'none'; void o.offsetWidth; o.style.animation = ''; });
      act = -1;
      picked = false;
      paint(true);
      live.textContent = list.length ? list.length + ' 个匹配项' : '没有匹配项';
    }
    function paint(jump) {
      Array.prototype.forEach.call(lb.querySelectorAll('.u429-o'), function (o, i) { o.setAttribute('aria-selected', i === act ? 'true' : 'false'); });
      if (jump) { pill.style.transition = 'none'; void pill.offsetWidth; }
      pill.style.setProperty('--py', (Math.max(0, act) * 40) + 'px');
      pill.style.setProperty('--po', act >= 0 ? 1 : 0);
      if (jump) { void pill.offsetWidth; pill.style.transition = ''; }
      if (act >= 0) input.setAttribute('aria-activedescendant', uid + act); else input.removeAttribute('aria-activedescendant');
    }
    function choose(i) {
      var d = list[i];
      if (!d) return;
      setOpen(false);
      live.textContent = d.name;
      window.location.href = d.href;
    }
    input.addEventListener('input', function () { if (cfg.onInput) cfg.onInput(); render(); });
    input.addEventListener('click', function () { if (!box.classList.contains('is-open') && input.value.trim()) render(); });
    input.addEventListener('keydown', function (e) {
      var open = box.classList.contains('is-open');
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && list.length) {
        e.preventDefault();
        if (!open) { render(); if (!list.length) return; }
        var d = e.key === 'ArrowDown' ? 1 : -1;
        act = act < 0 ? (d > 0 ? 0 : list.length - 1) : (act + d + list.length) % list.length;
        picked = true;
        paint(false);
      } else if (e.key === 'Enter' && open && act >= 0 && picked) {
        e.preventDefault(); e.stopPropagation(); choose(act);
      } else if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); setOpen(false); }
    }, true);
    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        if (document.documentElement.getAttribute('data-style') !== 'classic') return;
        if (document.getElementById('listView') && document.getElementById('listView').hidden) return;
        e.preventDefault(); input.focus({ preventScroll: true }); input.select();
      }
    });
    dd.addEventListener('mousedown', function (e) { e.preventDefault(); });
    lb.addEventListener('pointermove', function (e) {
      var o = e.target.closest('.u429-o');
      if (!o) return;
      var i = Array.prototype.indexOf.call(lb.children, o);
      if (i !== act) { act = i; picked = true; paint(false); }
    });
    lb.addEventListener('click', function (e) { var o = e.target.closest('.u429-o'); if (o) choose(Array.prototype.indexOf.call(lb.children, o)); });
    document.addEventListener('click', function (e) { if (!box.contains(e.target)) setOpen(false); });
    document.addEventListener('liyang-local-change', render);
    window.addEventListener('pageshow', render);
    render();
  };
})();
