/* Lucian UX/UI Prompt #047 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#047 */
/* Period segmented control：首页流量按天更新，用分段控件切换日/周/月/年并联动数字与折线图 */
(function () {
  var CSS = [
    '.u047{position:relative;width:320px;height:236px;display:flex;flex-direction:column;padding:14px 14px 0;border-radius:22px;background:var(--ux-surface);box-shadow:0 0 0 1px var(--ux-line),0 30px 60px -38px var(--ux-shadow-strong);overflow:hidden}',
    '.u047-seg{position:relative;display:grid;grid-template-columns:repeat(4,1fr);padding:4px;border-radius:14px;background:var(--ux-surface-2)}',
    '.u047-knob{position:absolute;top:4px;bottom:4px;left:var(--l,4px);right:var(--r,4px);border-radius:10px;background:var(--ux-surface);box-shadow:0 4px 12px -6px var(--ux-shadow-strong),0 0 0 1px var(--ux-line)}',
    '.u047-seg.go-r .u047-knob{transition:right .3s var(--ux-ease),left .5s var(--ux-spring) .07s}',
    '.u047-seg.go-l .u047-knob{transition:left .3s var(--ux-ease),right .5s var(--ux-spring) .07s}',
    '.u047-opt{position:relative;height:34px;border:0;padding:0;border-radius:10px;background:none;font-size:13px;font-weight:680;color:var(--ux-ink-3);transition:color .3s,transform .3s var(--ux-spring);cursor:pointer}',
    '.u047-opt:hover{color:var(--ux-ink-2)}',
    '.u047-opt:active{transform:scale(.94)}',
    '.u047-opt[aria-checked="true"]{color:var(--ux-ink)}',
    '.u047-opt:focus-visible{outline:2px solid var(--ux-accent);outline-offset:1px}',
    '.u047-lab{margin:12px 4px 0;font-size:12px;font-weight:650;color:var(--ux-ink-3)}',
    '.u047-row{display:flex;align-items:center;gap:10px;margin:2px 4px 0}',
    '.u047-num{font-size:34px;font-weight:800;letter-spacing:-.055em;line-height:1.1;font-variant-numeric:tabular-nums;color:var(--ux-ink)}',
    '.u047-chg{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 9px;border-radius:999px;font-size:12px;font-weight:750;background:color-mix(in srgb,var(--ux-mint) 15%,transparent);color:var(--ux-mint);font-variant-numeric:tabular-nums;transition:background-color .4s,color .4s}',
    '.u047-chg.down{background:color-mix(in srgb,var(--ux-danger) 13%,transparent);color:var(--ux-danger)}',
    '.u047-chg svg{width:11px;height:11px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;transition:transform .45s var(--ux-spring)}',
    '.u047-chg.down svg{transform:rotate(180deg)}',
    '.u047-chart{position:relative;flex:1;margin:6px -14px 0}',
    '.u047-chart svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}',
    '.u047-line{fill:none;stroke:var(--ux-accent);stroke-width:2.6;stroke-linejoin:round;stroke-linecap:round}',
    '.u047-grid line{stroke:var(--ux-line);stroke-dasharray:3 5}',
    '.u047-dot{fill:var(--ux-surface);stroke:var(--ux-accent);stroke-width:3}',
    '.u047-halo{fill:var(--ux-accent);opacity:.18;transform-box:fill-box;transform-origin:center;animation:u047-p 2s ease-out infinite}',
    '@keyframes u047-p{0%{transform:scale(.6);opacity:.35}100%{transform:scale(2.2);opacity:0}}',
    '@media (max-width:700px){.u047{width:100%;max-width:320px;height:210px}}'
  ].join('\n');
  var style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  window.LiYangInitTraffic047 = function (options) {
    var host = document.getElementById("trafficChart");
    if (!host) return;
    host.innerHTML = [
      '<div class="ux u047">',
      '  <div class="u047-seg" role="radiogroup" aria-label="统计周期">',
      '    <span class="u047-knob" aria-hidden="true"></span>',
      '    <button class="u047-opt" type="button" role="radio" aria-checked="false">日</button>',
      '    <button class="u047-opt" type="button" role="radio" aria-checked="false">周</button>',
      '    <button class="u047-opt" type="button" role="radio" aria-checked="true">月</button>',
      '    <button class="u047-opt" type="button" role="radio" aria-checked="false">年</button>',
      '  </div>',
      '  <div class="u047-lab">访问量，按天更新</div>',
      '  <div class="u047-row" aria-live="polite"><span class="u047-num">0</span><span class="u047-chg"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 7.5L6 4l3.5 3.5"/></svg><span>0%</span></span></div>',
      '  <div class="u047-chart" aria-hidden="true">',
      '    <svg viewBox="0 0 350 150" preserveAspectRatio="xMidYMax meet">',
      '      <defs><linearGradient id="u047-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--ux-accent);stop-opacity:.28"/><stop offset="1" style="stop-color:var(--ux-accent);stop-opacity:0"/></linearGradient></defs>',
      '      <g class="u047-grid"><line x1="0" x2="350" y1="40" y2="40"/><line x1="0" x2="350" y1="85" y2="85"/></g>',
      '      <path class="u047-area"/><path class="u047-line"/>',
      '      <circle class="u047-halo" r="9"/><circle class="u047-dot" r="5.5"/>',
      '    </svg>',
      '  </div>',
      '</div>'
    ].join('\n');

    var root = host.querySelector('.u047');
    var seg = root.querySelector('.u047-seg'), knob = root.querySelector('.u047-knob');
    var opts = Array.prototype.slice.call(root.querySelectorAll('.u047-opt'));
    var num = root.querySelector('.u047-num'), lab = root.querySelector('.u047-lab');
    var chg = root.querySelector('.u047-chg'), pct = chg.querySelector('span');
    var area = root.querySelector('.u047-area'), line = root.querySelector('.u047-line');
    var dot = root.querySelector('.u047-dot'), halo = root.querySelector('.u047-halo');
    var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var gid = 'u047-f' + Math.random().toString(36).slice(2, 7);
    root.querySelector('linearGradient').id = gid;
    area.setAttribute('fill', 'url(#' + gid + ')');

    // DATA[i] 由 /api/traffic 的按天序列填充；默认全 0，避免闪烁
    var zeros = function () { var a = []; for (var i = 0; i < 14; i++) a.push(0.15); return a; };
    var DATA = [
      { l: '今日访问量', v: 0, p: 0, pts: zeros() },
      { l: '近 7 天访问量', v: 0, p: 0, pts: zeros() },
      { l: '近 30 天访问量', v: 0, p: 0, pts: zeros() },
      { l: '近一年访问量', v: 0, p: 0, pts: zeros() }
    ];
    var cur = 2, shown = { v: 0, p: 0, pts: DATA[2].pts.slice() }, raf = 0;
    function xy(pts) {
      var mx = Math.max.apply(null, pts.concat([0.05]));
      return pts.map(function (v, i) { return [i * 350 / (pts.length - 1), 140 - Math.max(0.05, Math.min(0.98, v / mx)) * 120]; });
    }
    function path(p) {
      var d = 'M' + p[0][0] + ',' + p[0][1];
      for (var i = 0; i < p.length - 1; i++) {
        var a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
        d += 'C' + (b[0] + (c[0] - a[0]) / 6).toFixed(1) + ',' + (b[1] + (c[1] - a[1]) / 6).toFixed(1) + ' ' + (c[0] - (e[0] - b[0]) / 6).toFixed(1) + ',' + (c[1] - (e[1] - b[1]) / 6).toFixed(1) + ' ' + c[0].toFixed(1) + ',' + c[1].toFixed(1);
      }
      return d;
    }
    function paint() {
      var p = xy(shown.pts), d = path(p), last = p[p.length - 1];
      line.setAttribute('d', d);
      area.setAttribute('d', d + 'L350,150L0,150Z');
      dot.setAttribute('cx', last[0]); dot.setAttribute('cy', last[1]);
      halo.setAttribute('cx', last[0]); halo.setAttribute('cy', last[1]);
      num.textContent = String(Math.round(shown.v));
      pct.textContent = Math.abs(shown.p).toFixed(1) + '%';
    }
    // 不同周期采样点数不同（日 7 点、其余 14 点），动画前先重采样到同一长度，避免插值出现 NaN
    function resample(arr, n) {
      if (!arr.length) return zeros();
      if (arr.length === n) return arr.slice();
      var out = [];
      for (var i = 0; i < n; i++) {
        var pos = n === 1 ? 0 : i * (arr.length - 1) / (n - 1);
        var a = Math.floor(pos), b = Math.min(arr.length - 1, a + 1), t = pos - a;
        out.push(arr[a] + (arr[b] - arr[a]) * t);
      }
      return out;
    }
    function tween(to, done, snap) {
      cancelAnimationFrame(raf);
      if (snap || rm) { shown = { v: to.v, p: to.p, pts: to.pts.slice() }; paint(); if (done) done(); return; }
      var from = { v: shown.v, p: shown.p, pts: resample(shown.pts, to.pts.length) }, t0 = 0, dur = 750;
      function step(now) {
        if (!root.isConnected) { if (done) done(); return; }
        if (!t0) t0 = now;
        var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 4);
        shown.v = from.v + (to.v - from.v) * e;
        shown.p = from.p + (to.p - from.p) * e;
        shown.pts = from.pts.map(function (v, i) { return v + (to.pts[i] - v) * e; });
        paint();
        if (k < 1) raf = requestAnimationFrame(step);
        else if (done) done();
      }
      raf = requestAnimationFrame(step);
    }
    function place(dir) {
      var o = opts[cur];
      seg.classList.toggle('go-r', dir > 0);
      seg.classList.toggle('go-l', dir < 0);
      knob.style.setProperty('--l', o.offsetLeft + 'px');
      knob.style.setProperty('--r', (seg.clientWidth - o.offsetLeft - o.offsetWidth) + 'px');
    }
    function select(i, focus, first, done, snap) {
      if (i === cur && !first) { if (done) done(); return; }
      var dir = first ? 0 : i > cur ? 1 : -1;
      cur = i;
      opts.forEach(function (o, k) { o.setAttribute('aria-checked', String(k === i)); o.tabIndex = k === i ? 0 : -1; });
      if (focus) opts[i].focus();
      place(dir);
      var d = DATA[i];
      lab.textContent = d.l;
      chg.classList.toggle('down', d.p < 0);
      chg.setAttribute('aria-label', (d.p < 0 ? '较上期下降 ' : '较上期上升 ') + Math.abs(d.p).toFixed(1) + '%');
      tween(d, done, snap);
    }
    opts.forEach(function (o, i) {
      o.addEventListener('click', function () { select(i); });
      o.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (d) { e.preventDefault(); select((i + d + 4) % 4, true); }
      });
    });
    window.addEventListener('resize', function () { place(0); });
    select(2, false, true);

    // 从 /api/traffic 读取按天序列，按日/周/月/年聚合，更新数字与图表
    function sample(arr, n) {
      if (!arr.length) return zeros();
      var out = [];
      for (var i = 0; i < n; i++) {
        var a = Math.floor(i * arr.length / n), b = Math.max(a + 1, Math.floor((i + 1) * arr.length / n));
        var s = 0;
        for (var j = a; j < b && j < arr.length; j++) s += arr[j];
        out.push(s / (b - a));
      }
      return out;
    }
    function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
    function pctChange(curSum, prevSum) { return prevSum > 0 ? (curSum - prevSum) / prevSum * 100 : (curSum > 0 ? 100 : 0); }
    function applyData(data, opts) {
      if (!data || !Array.isArray(data.days) || !data.days.length) return false;
      var counts = data.days.map(function (d) { return Number(d.count) || 0; });
      var N = counts.length;
      function slice(days) { return counts.slice(Math.max(0, N - days)); }
      function prevSlice(days) { return counts.slice(Math.max(0, N - days * 2), Math.max(0, N - days)); }
      var specs = [
        { l: '今日访问量', days: 1, ptsN: 7 },
        { l: '近 7 天访问量', days: 7, ptsN: 14 },
        { l: '近 30 天访问量', days: 30, ptsN: 14 },
        { l: '近一年访问量', days: 365, ptsN: 14 }
      ];
      DATA = specs.map(function (s) {
        var c = slice(s.days), p = prevSlice(s.days);
        return { l: s.l, v: sum(c), p: pctChange(sum(c), sum(p)), pts: sample(c, s.ptsN) };
      });
      opts = opts || {};
      select(cur, false, true, opts.done, opts.snap);
      return true;
    }

    // 有缓存时立即用缓存数据渲染，避免访问量先显示为 0
    if (options && options.initial) applyData(options.initial, { snap: true });

    // 返回在数据渲染（及数字过渡动画）完成后 resolve 的 Promise，供首页加载动画等待
    return fetch('/api/traffic')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        return new Promise(function (resolve) {
          if (!applyData(data, { done: function () { resolve(data); } })) resolve(null);
        });
      })
      .catch(function () { return null; });
  };
})();
