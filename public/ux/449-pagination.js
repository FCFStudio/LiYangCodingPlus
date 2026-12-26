/* Lucian UX/UI Prompt #449 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#449 */
/* Pagination：显示在题目/课程列表下方，按真实条目数分页，当前页滑块弹簧过渡，联动过滤 */
(function () {
  var CSS = [
    '.u449{position:relative;display:flex;justify-content:center;margin:18px 0 4px}',
    '.u449-nav{display:flex;align-items:center;gap:6px;padding:6px;border-radius:16px;background:var(--ux-surface);box-shadow:inset 0 0 0 1px var(--ux-line),0 10px 26px -18px var(--ux-shadow-strong)}',
    '.u449-ar{width:32px;height:36px;display:grid;place-items:center;border:0;border-radius:10px;background:none;color:var(--ux-ink-2);transition:background .2s,color .2s,opacity .25s,transform .35s var(--ux-spring)}',
    '.u449-ar:hover:not(:disabled){background:var(--ux-surface-2);color:var(--ux-ink)}',
    '.u449-ar:active:not(:disabled){transform:scale(.9)}',
    '.u449-ar:disabled{opacity:.3;cursor:default}',
    '.u449-ar svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.u449 button:focus-visible{outline:2px solid var(--ux-accent);outline-offset:1px}',
    '.u449-sl{position:relative;display:grid;grid-template-columns:repeat(var(--cols,7),32px);gap:2px}',
    '.u449-pill{position:absolute;left:0;top:0;width:32px;height:36px;border-radius:10px;background:var(--ux-accent);transform:translateX(var(--x,0px));transition:transform .55s var(--ux-spring)}',
    '.u449-pill.is-sq{animation:u449-sq .55s var(--ux-ease)}',
    '@keyframes u449-sq{35%{scale:1.22 .9}}',
    '.u449-n{position:relative;width:32px;height:36px;padding:0;border:0;border-radius:10px;background:none;font-size:13.5px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--ux-ink-2);overflow:hidden;transition:color .3s,background .2s}',
    '.u449-n:hover:not(.is-dots):not([aria-current]){background:var(--ux-surface-2);color:var(--ux-ink)}',
    '.u449-n[aria-current]{color:var(--ux-accent-ink)}',
    '.u449-n.is-dots{cursor:default;color:var(--ux-ink-3)}',
    '.u449-n span{position:absolute;inset:0;display:grid;place-items:center}',
    '.u449-n span.is-in{animation:u449-in .4s var(--ux-spring)}',
    '.u449-n span.is-out{animation:u449-out .3s var(--ux-ease) forwards}',
    '.u449-n.is-back span.is-in{animation-name:u449-in-b}',
    '.u449-n.is-back span.is-out{animation-name:u449-out-b}',
    '@keyframes u449-in{from{transform:translateY(22px);opacity:0}}',
    '@keyframes u449-out{to{transform:translateY(-22px);opacity:0}}',
    '@keyframes u449-in-b{from{transform:translateY(-22px);opacity:0}}',
    '@keyframes u449-out-b{to{transform:translateY(22px);opacity:0}}',
    '.u449-live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
    '@media (max-width:700px){.u449-sl{grid-template-columns:repeat(var(--cols,7),28px);gap:2px}.u449-pill{width:28px}.u449-n{width:28px}}'
  ].join('\n');
  var style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  window.LiYangInitPagination = function (cfg) {
    var wrap = document.getElementById(cfg.wrapId);
    if (!wrap) return;
    var pageSize = cfg.pageSize || 10;
    var T = { page: function (n) { return '第 ' + n + ' 页'; } };
    var TOTAL = 1, cur = 1, matched = [];
    wrap.innerHTML = [
      '<div class="ux u449">',
      '  <nav class="u449-nav" aria-label="分页">',
      '    <button type="button" class="u449-ar u449-pv" aria-label="上一页"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5"/></svg></button>',
      '    <div class="u449-sl"><span class="u449-pill" aria-hidden="true"></span></div>',
      '    <button type="button" class="u449-ar u449-nx" aria-label="下一页"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg></button>',
      '  </nav>',
      '  <p class="u449-live" role="status"></p>',
      '</div>'
    ].join('\n');
    var root = wrap.querySelector('.u449');
    var sl = root.querySelector('.u449-sl'), pill = root.querySelector('.u449-pill');
    var pv = root.querySelector('.u449-pv'), nx = root.querySelector('.u449-nx'), live = root.querySelector('.u449-live');
    var slots = [];
    for (var k = 0; k < 7; k++) { var b = document.createElement('button'); b.type = 'button'; b.className = 'u449-n'; b.innerHTML = '<span></span>'; sl.appendChild(b); slots.push(b); }
    function win(c) {
      if (TOTAL <= 7) { var a = []; for (var i = 1; i <= TOTAL; i++) a.push(i); return a; }
      if (c <= 4) return [1, 2, 3, 4, 5, '', TOTAL];
      if (c >= TOTAL - 3) return [1, '', TOTAL - 4, TOTAL - 3, TOTAL - 2, TOTAL - 1, TOTAL];
      return [1, '', c - 1, c, c + 1, '', TOTAL];
    }
    function render(back) {
      var pages = win(cur);
      sl.style.setProperty('--cols', pages.length);
      slots.forEach(function (b, k) { b.style.display = k < pages.length ? '' : 'none'; });
      pages.forEach(function (v, k) {
        var b = slots[k], old = b.getAttribute('data-v');
        var blank = v === '' || v === 0;
        b.classList.toggle('is-dots', blank);
        if (blank) { b.setAttribute('aria-hidden', 'true'); b.tabIndex = -1; b.removeAttribute('aria-label'); }
        else { b.removeAttribute('aria-hidden'); b.tabIndex = 0; b.setAttribute('aria-label', T.page(v)); }
        if (v === cur) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
        if (old === String(v)) return;
        b.setAttribute('data-v', v);
        var txt = v === '' ? '…' : v === 0 ? '' : String(v);
        if (old === null) { b.firstChild.textContent = txt; return; }
        b.querySelectorAll('.is-out').forEach(function (s) { s.remove(); });
        var o = b.querySelector('span'), s = document.createElement('span');
        s.textContent = txt; s.className = 'is-in';
        b.classList.toggle('is-back', !!back);
        o.className = 'is-out'; b.appendChild(s);
        setTimeout(function () { if (o.isConnected) o.remove(); }, 320);
      });
      var at = pages.indexOf(cur);
      var step = window.innerWidth <= 700 ? 30 : 34;
      pill.style.setProperty('--x', (at * step) + 'px');
      pv.disabled = cur === 1; nx.disabled = cur === TOTAL;
    }
    function applyPage() {
      var start = (cur - 1) * pageSize, end = start + pageSize;
      matched.forEach(function (row, idx) { row.style.display = (idx >= start && idx < end) ? '' : 'none'; });
      var no = document.getElementById(cfg.noResultId);
      if (no) no.style.display = matched.length === 0 ? 'block' : 'none';
    }
    function recalc() {
      var rows = Array.prototype.slice.call(document.querySelectorAll(cfg.listSelector));
      matched = rows.filter(function (r) { return r.style.display !== 'none'; });
      TOTAL = Math.max(1, Math.ceil(matched.length / pageSize));
      if (cur > TOTAL) cur = TOTAL;
      applyPage();
      render(false);
    }
    function go(n) {
      n = Math.max(1, Math.min(TOTAL, n));
      if (n === cur) return;
      var back = n < cur; cur = n;
      pill.classList.remove('is-sq'); void pill.offsetWidth; pill.classList.add('is-sq');
      applyPage();
      render(back);
      live.textContent = T.page(cur);
      if (cfg.onPage) cfg.onPage();
    }
    slots.forEach(function (b) { b.addEventListener('click', function () { var v = b.getAttribute('data-v'); if (v && v !== '' && v !== '0') go(+v); }); });
    pv.addEventListener('click', function () { go(cur - 1); });
    nx.addEventListener('click', function () { go(cur + 1); });
    window.addEventListener('resize', function () { render(false); });
    recalc();
    return {
      recalc: recalc,
      reset: function () { cur = 1; recalc(); live.textContent = T.page(cur); }
    };
  };
})();
