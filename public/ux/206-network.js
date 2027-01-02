/* Lucian UX/UI Prompt #206 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#206 */
/* Springy relationship network：偏好分析网络（大球“你”→ 最近访问的问题 → 问题标签；只保留难度/未分类/来源/算法标签） */
(function () {
  var CSS = [
    '.u206{position:relative;width:min(420px,100%);max-width:100%;aspect-ratio:1;height:auto;border-radius:30px;overflow:hidden;background:var(--ux-surface);color:var(--ux-ink);box-shadow:0 0 0 1px var(--ux-line),0 30px 60px -36px var(--ux-shadow-strong)}',
    '.u206-cv{position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:none}',
    '.u206.is-drag .u206-cv{cursor:grabbing}',
    '.u206-cv:focus-visible{outline:2px solid var(--ux-accent);outline-offset:-4px;border-radius:30px}',
    '.u206-lg{position:absolute;left:16px;top:14px;right:12px;display:flex;flex-wrap:wrap;align-content:flex-start;gap:2px 4px;font-size:11px;font-weight:750;line-height:1.4;color:var(--ux-ink-2);pointer-events:none;z-index:2}',
    '.u206-lg button{display:inline-flex;align-items:center;gap:4px;padding:3px 6px;margin:0;border:1px solid transparent;border-radius:999px;background:transparent;color:inherit;font:inherit;cursor:pointer;pointer-events:auto;transition:background .2s,color .2s,opacity .2s}',
    '.u206-lg button:hover{background:var(--ux-surface-2);color:var(--ux-ink)}',
    '.u206-lg button[aria-pressed="true"]{background:var(--ux-surface-2);color:var(--ux-ink);box-shadow:inset 0 0 0 1px var(--ux-line)}',
    '.u206-lg.is-filter button[aria-pressed="false"]{opacity:.45}',
    '.u206-lg.is-filter button[data-type="-1"]{opacity:.8}',
    '.u206-lg button:focus-visible{outline:2px solid var(--ux-accent);outline-offset:1px}',
    '.u206-lg i{display:inline-block;width:8px;height:8px;border-radius:50%;flex:none}',
    '.u206-in{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);max-width:calc(100% - 20px);padding:6px 12px;border-radius:999px;background:var(--ux-surface-2);box-shadow:inset 0 0 0 1px var(--ux-line);font-size:11px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;transition:background .2s;z-index:1}'
  ].join('\n');
  var style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  var MARKUP = [
    '<div class="ux u206">',
    '  <canvas class="u206-cv" role="img" tabindex="0" aria-label="最近访问问题与标签关系网络"></canvas>',
    '  <div class="u206-lg" role="group" aria-label="按类别筛选网络节点"></div>',
    '  <div class="u206-in" aria-live="polite"></div>',
    '</div>'
  ].join('\n');

  var ALLOWED_CATS = { '': 1, 'D': 1, 'S': 1, 'A': 1, 'L': 1 };
  var recentProblems = [], tagsByProblem = {}, allTags = {}, initialized = false;

  function cssVar(name, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }
  function decodeTag(raw) {
    var meta = window.LiYangTagMeta;
    var d = meta ? meta.decode(raw, 'problem') : { label: String(raw), category: '', categoryLabel: '' };
    return { label: d.label || '', category: d.category || '', categoryLabel: d.categoryLabel || '' };
  }
  // 长标签不再用“…”截断：按视觉宽度等比缩小字号（全角计 1，半角计 0.56，以 6 个全角字符为上限）
  function labelFontScale(text) {
    var w = 0, s = String(text == null ? '' : text);
    for (var i = 0; i < s.length; i++) w += s.charCodeAt(i) >= 0x2e80 ? 1 : 0.56;
    return w > 6 ? 6 / w : 1;
  }
  function collectTags() {
    allTags = {};
    recentProblems.forEach(function (x) {
      var list = tagsByProblem[x.id] || [];
      var local = window.LiYangLocal && window.LiYangLocal.getTags ? window.LiYangLocal.getTags(x.id) : [];
      allTags[x.id] = list.concat(local);
    });
  }
  function buildGraph() {
    var nodes = [{ type: 0, name: '你', label: '你', r: 26 }];
    var edges = [];
    var tagIndex = {};
    recentProblems.forEach(function (item, i) {
      var pIdx = nodes.length;
      var title = item.title || ('P' + item.id);
      var LL = window.LiYangLocal;
      var wrong = !!(LL && LL.isWrong && LL.isWrong(item.id));
      var fav = !!(LL && LL.isFavorite && LL.isFavorite('problem', item.id));
      nodes.push({ type: 1, id: String(item.id), title: title, label: String(item.id), r: 11, pord: i, wrong: wrong, fav: fav });
      edges.push([0, pIdx]);
      var rawTags = allTags[item.id] || [];
      var seen = {};
      rawTags.forEach(function (raw) {
        var d = decodeTag(raw);
        if (!d.label) return;
        if (!ALLOWED_CATS[d.category]) return;
        var key = d.category + '\u0001' + d.label;
        if (seen[key]) return;
        seen[key] = 1;
        var tIdx = tagIndex[key];
        if (tIdx === undefined) {
          tIdx = nodes.length;
          tagIndex[key] = tIdx;
          nodes.push({
            type: 2,
            label: d.label,
            fullLabel: d.label,
            catLabel: d.categoryLabel || '未分类',
            r: 8.5
          });
        }
        edges.push([pIdx, tIdx]);
      });
    });
    return { nodes: nodes, edges: edges };
  }

  window.LiYangInitPrefNetwork206 = function (opts) {
    opts = opts || {};
    var host = document.getElementById(opts.hostId || 'prefNetwork');
    if (!host) return null;
    host.innerHTML = MARKUP;
    var root = host.querySelector('.u206');
    var cv = root.querySelector('.u206-cv'), cx = cv.getContext('2d'), lg = root.querySelector('.u206-lg'), info = root.querySelector('.u206-in');
    var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var S = 420, W = S, H = S, dpr = 1, CXY = [S / 2, S / 2 + 2];
    if (cv.parentElement && cv.parentElement.parentElement) cv.style.width = '100%';
    // 画布位图随实际显示尺寸与设备像素比调整，避免显示尺寸放大后模糊（物理/逻辑坐标仍为 420×420）
    function resize() {
      var rect = root.getBoundingClientRect();
      var css = Math.round(rect.width) || S;
      dpr = Math.min(2.5, window.devicePixelRatio || 1);
      var bw = Math.max(1, Math.round(css * dpr));
      if (cv.width === bw && cv.height === bw) return;
      cv.width = bw; cv.height = bw;
      cx.setTransform(bw / S, 0, 0, bw / S, 0, 0);
      draw();
    }

    var N = [], E = [], deg = [], sel = -1, catSel = -1, dragI = -1, ink = '#3f3f46', surface = '#fffdfa';
    var meCol = '#f97316', probCol = '#1d4ed8', tagCol = '#2da44e', wrongCol = '#dc2626', favCol = '#eab308';
    var raf = 0, last = 0, vis = true, calm = 0, destroyed = false;

    function nb(i, j) { return E.some(function (e) { return (e[0] === i && e[1] === j) || (e[1] === i && e[0] === j); }); }
    var CAT_NAMES = ['你', '问题', '标签', '错题', '收藏'];
    // 图例筛选：0 你 / 1 问题 / 2 标签 / 3 错题本中的问题 / 4 收藏的问题
    function matchCat(n, c) {
      if (c === 0) return n.type === 0;
      if (c === 1) return n.type === 1;
      if (c === 2) return n.type === 2;
      if (c === 3) return n.type === 1 && !!n.wrong;
      if (c === 4) return n.type === 1 && !!n.fav;
      return true;
    }
    function refreshLegendState() {
      var btns = lg.querySelectorAll('button[data-type]');
      for (var i = 0; i < btns.length; i++) {
        btns[i].setAttribute('aria-pressed', String(+btns[i].getAttribute('data-type') === catSel));
      }
      lg.classList.toggle('is-filter', catSel >= 0);
    }
    function refreshColors() {
      meCol = cssVar('--ux-node-me', cssVar('--primary', '#f97316'));
      probCol = cssVar('--ux-node-problem', cssVar('--tag-info-text', '#1d4ed8'));
      tagCol = cssVar('--ux-node-tag', cssVar('--success', '#2da44e'));
      wrongCol = cssVar('--ux-node-wrong', cssVar('--danger', '#dc2626'));
      favCol = cssVar('--ux-node-fav', '#eab308');
      ink = getComputedStyle(root).color || '#3f3f46';
      surface = cssVar('--ux-surface', '#fffdfa');
      lg.innerHTML = [['全部', '', -1]].concat([
        ['你', meCol, 0], ['问题', probCol, 1], ['标签', tagCol, 2], ['错题', wrongCol, 3], ['收藏', favCol, 4]
      ]).map(function (x) {
        var dot = x[2] < 0
          ? '<i style="background:linear-gradient(135deg,' + meCol + ' 0 25%,' + probCol + ' 25% 50%,' + tagCol + ' 50% 75%,' + wrongCol + ' 75%)"></i>'
          : '<i style="background:' + x[1] + '"></i>';
        return '<button type="button" data-type="' + x[2] + '" aria-pressed="false">' + dot + x[0] + '</button>';
      }).join('');
      refreshLegendState();
    }
    // 错题本优先于收藏，收藏优先于普通问题
    function colorOf(n) {
      if (n.type === 0) return meCol;
      if (n.type === 2) return tagCol;
      if (n.wrong) return wrongCol;
      if (n.fav) return favCol;
      return probCol;
    }

    function rebuild(keepSelection) {
      var prevSel = null;
      if (keepSelection && sel >= 0 && N[sel]) prevSel = N[sel];
      recentProblems = (window.LiYangLocal && window.LiYangLocal.getRecent ? window.LiYangLocal.getRecent('problem') : []).slice(0, 8);
      collectTags();
      var g = buildGraph();
      E = g.edges;
      var arr = [];
      g.nodes.forEach(function (n, i) {
        var p;
        if (i === 0) p = { x: CXY[0], y: CXY[1] };
        else if (n.type === 1) {
          var pi = n.pord != null ? n.pord : i - 1, pc = Math.max(1, recentProblems.length);
          var ang = pi / pc * Math.PI * 2 - Math.PI / 2;
          p = { x: CXY[0] + Math.cos(ang) * 82 + (Math.random() - .5) * 8, y: CXY[1] + Math.sin(ang) * 82 + (Math.random() - .5) * 8 };
        } else {
          var parentEdge = E.filter(function (e) { return e[1] === i; })[0];
          var pp = parentEdge ? arr[parentEdge[0]] : null;
          var base = pp ? Math.atan2(pp.y - CXY[1], pp.x - CXY[0]) : (i * 2.4);
          p = { x: CXY[0] + Math.cos(base) * 126 + (Math.random() - .5) * 12, y: CXY[1] + Math.sin(base) * 126 + (Math.random() - .5) * 12 };
        }
        arr.push(Object.assign({}, n, { x: p.x, y: p.y, vx: 0, vy: 0 }));
      });
      N = arr;
      deg = N.map(function () { return 0; });
      E.forEach(function (e) { deg[e[0]]++; deg[e[1]]++; });
      sel = -1;
      if (prevSel) {
        for (var i = 0; i < N.length; i++) {
          if (N[i].type === prevSel.type && (N[i].type !== 1 || N[i].id === prevSel.id) &&
            (N[i].type !== 2 || (N[i].fullLabel === prevSel.fullLabel && N[i].catLabel === prevSel.catLabel))) { sel = i; break; }
        }
      }
      setInfo(); refreshColors(); calm = 0; restart();
    }

    function step(dt) {
      var count = N.length;
      for (var a = 0; a < count; a++) for (var b = a + 1; b < count; b++) {
        var A = N[a], B = N[b], dx = B.x - A.x, dy = B.y - A.y, d2 = Math.max(400, dx * dx + dy * dy), d = Math.sqrt(d2), f = 3400 / d2;
        A.vx -= dx / d * f * dt * 60; A.vy -= dy / d * f * dt * 60; B.vx += dx / d * f * dt * 60; B.vy += dy / d * f * dt * 60;
      }
      E.forEach(function (e) {
        var A = N[e[0]], B = N[e[1]], dx = B.x - A.x, dy = B.y - A.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        var rest = e[0] === 0 ? 76 : 52;
        var f = (d - rest) * 5.2;
        A.vx += dx / d * f * dt; A.vy += dy / d * f * dt; B.vx -= dx / d * f * dt; B.vy -= dy / d * f * dt;
      });
      N.forEach(function (p, i) {
        var k = i === 0 ? 7 : 0.42;
        p.vx += (CXY[0] - p.x) * k * dt; p.vy += (CXY[1] - p.y) * k * dt;
        var damp = Math.exp(-3.2 * dt); p.vx *= damp; p.vy *= damp;
        if (i === dragI) { p.vx = 0; p.vy = 0; return; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.x = Math.max(p.r + 10, Math.min(W - p.r - 10, p.x));
        p.y = Math.max(p.r + 34, Math.min(H - p.r - 42, p.y));
      });
    }

    function shapeOf(n) {
      cx.beginPath(); cx.arc(n.x, n.y, n.r, 0, Math.PI * 2); cx.fill();
    }
    function draw() {
      cx.clearRect(0, 0, W, H);
      E.forEach(function (e) {
        var A = N[e[0]], B = N[e[1]];
        if (!A || !B) return;
        if (catSel >= 0) {
          cx.strokeStyle = ink;
          cx.globalAlpha = 0.08;
          cx.lineWidth = 1.3;
        } else {
          var on = sel < 0 || e[0] === sel || e[1] === sel;
          var other = e[0] === sel ? B : A;
          cx.strokeStyle = sel >= 0 && on ? colorOf(other) : ink;
          cx.globalAlpha = on ? (sel >= 0 ? 0.85 : 0.2) : 0.05;
          cx.lineWidth = on && sel >= 0 ? 2.2 : 1.3;
        }
        cx.beginPath(); cx.moveTo(A.x, A.y); cx.lineTo(B.x, B.y); cx.stroke();
      });
      cx.globalAlpha = 1; cx.textAlign = 'center';
      N.forEach(function (p, i) {
        var alpha = 1;
        if (catSel >= 0 && !matchCat(p, catSel)) alpha = 0.14;
        if (sel >= 0 && !(i === sel || nb(i, sel))) alpha = Math.min(alpha, 0.2);
        cx.globalAlpha = alpha;
        if (i === sel || i === dragI) {
          cx.fillStyle = colorOf(p); cx.globalAlpha = 0.18;
          cx.beginPath(); cx.arc(p.x, p.y, p.r + 8, 0, Math.PI * 2); cx.fill();
          cx.globalAlpha = alpha;
        } else if (catSel >= 0 && matchCat(p, catSel)) {
          cx.fillStyle = colorOf(p); cx.globalAlpha = 0.16;
          cx.beginPath(); cx.arc(p.x, p.y, p.r + 6, 0, Math.PI * 2); cx.fill();
          cx.globalAlpha = alpha;
        }
        cx.fillStyle = colorOf(p);
        shapeOf(p);
        cx.fillStyle = 'rgba(255,255,255,.3)';
        cx.beginPath(); cx.arc(p.x - p.r * 0.3, p.y - p.r * 0.35, p.r * 0.34, 0, Math.PI * 2); cx.fill();
        if (p.type === 0) {
          cx.fillStyle = cssVar('--white', '#fffdfa');
          cx.font = '800 15px "Microsoft YaHei", system-ui, sans-serif';
          cx.fillText('你', p.x, p.y + 5.2);
        } else {
          cx.fillStyle = ink;
          var labelFs = (p.type === 1 ? 11 : 10) * labelFontScale(p.label);
          cx.font = (p.type === 1 ? '700 ' : '600 ') + labelFs.toFixed(1) + 'px "Microsoft YaHei", system-ui, sans-serif';
          cx.fillText(p.label, p.x, p.y + p.r + 13);
        }
      });
      cx.globalAlpha = 1;
    }
    function setInfo() {
      if (!N.length) { info.textContent = '加载中…'; return; }
      if (sel < 0) {
        if (catSel >= 0) {
          var cCount = 0;
          N.forEach(function (n) { if (matchCat(n, catSel)) cCount++; });
          info.textContent = CAT_NAMES[catSel] + ' · ' + cCount + ' 个 · 再次单击图例或点“全部”恢复';
          cv.setAttribute('aria-label', '已高亮' + CAT_NAMES[catSel] + '类别，共 ' + cCount + ' 个节点');
          return;
        }
        var pc = 0, tc = 0;
        N.forEach(function (n) { if (n.type === 1) pc++; else if (n.type === 2) tc++; });
        info.textContent = recentProblems.length ? ('你 · ' + pc + ' 个最近问题 · ' + tc + ' 个标签') : '暂无问题访问记录';
        cv.setAttribute('aria-label', '最近访问问题与标签关系网络，你连接 ' + pc + ' 个问题、' + tc + ' 个标签');
        return;
      }
      var n = N[sel];
      if (n.type === 0) {
        var pCount = 0, tCount = 0;
        N.forEach(function (x) { if (x.type === 1) pCount++; else if (x.type === 2) tCount++; });
        info.textContent = '你 · 最近访问 ' + pCount + ' 个问题 · ' + tCount + ' 个标签';
      } else if (n.type === 1) {
        var tags = E.filter(function (e) { return e[0] === sel || e[1] === sel; }).map(function (e) { return N[e[0] === sel ? e[1] : e[0]]; }).filter(function (x) { return x.type === 2; });
        var marks = [];
        if (n.wrong) marks.push('错题本');
        if (n.fav) marks.push('已收藏');
        info.textContent = n.title + ' · ' + (tags.length ? tags.length + ' 个标签' : '暂无标签') + (marks.length ? ' · ' + marks.join(' / ') : '');
      } else {
        info.textContent = n.fullLabel + ' · ' + n.catLabel + ' · 关联 ' + deg[sel] + ' 个问题';
      }
    }
    function frame(now) {
      raf = 0;
      if (destroyed || !root.isConnected || !vis) return;
      var dt = Math.min(0.033, Math.max(0, (now - last) / 1000)); last = now;
      step(dt); draw();
      var e = 0; N.forEach(function (p) { e += Math.abs(p.vx) + Math.abs(p.vy); });
      calm = e < 6 && dragI < 0 ? calm + 1 : 0;
      if (calm < 40) raf = requestAnimationFrame(frame);
    }
    function run() { calm = 0; if (!raf && vis && !destroyed) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function restart() { cancelAnimationFrame(raf); raf = 0; if (rm) { for (var k = 0; k < 300; k++) step(0.033); draw(); } else run(); }

    // 图例单击：按类别高亮同类节点并淡化其他类别；“全部”或再次单击当前项恢复所有节点
    lg.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('button[data-type]') : null;
      if (!btn) return;
      var t = +btn.getAttribute('data-type');
      if (t < 0) catSel = -1;
      else catSel = catSel === t ? -1 : t;
      sel = -1;
      refreshLegendState();
      setInfo();
      if (rm) draw(); else { draw(); run(); }
    });

    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) run(); }, { threshold: 0.01 }).observe(root);

    var down = null;
    function loc(e) { var r = cv.getBoundingClientRect(), k = W / (r.width || W); return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; }
    function near(p) {
      var best = -1, bd = 30 * 30;
      N.forEach(function (n, i) { var dx = n.x - p[0], dy = n.y - p[1], d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } });
      return best;
    }
    cv.addEventListener('pointerdown', function (e) {
      var p = loc(e), i = near(p); down = { p: p, i: i, moved: false };
      if (i >= 0) { dragI = i; root.classList.add('is-drag'); try { cv.setPointerCapture(e.pointerId); } catch (er) {} run(); }
    });
    cv.addEventListener('pointermove', function (e) {
      if (!down) return;
      var p = loc(e); if (Math.abs(p[0] - down.p[0]) + Math.abs(p[1] - down.p[1]) > 5) down.moved = true;
      if (dragI >= 0) {
        var pn = N[dragI];
        pn.x = Math.max(pn.r + 10, Math.min(W - pn.r - 10, p[0]));
        pn.y = Math.max(pn.r + 34, Math.min(H - pn.r - 42, p[1]));
        if (rm) { for (var k = 0; k < 6; k++) step(0.033); draw(); } else run();
      }
    });
    function up() {
      if (!down) return;
      if (!down.moved) {
        if (down.i >= 0 && catSel >= 0) { catSel = -1; refreshLegendState(); }
        sel = down.i === sel ? -1 : down.i;
        setInfo();
      }
      down = null; dragI = -1; root.classList.remove('is-drag');
      if (rm) { for (var k = 0; k < 200; k++) step(0.033); draw(); } else run();
    }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('keydown', function (e) {
      if (!N.length) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { if (catSel >= 0) { catSel = -1; refreshLegendState(); } sel = (sel + 1) % N.length; }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { if (catSel >= 0) { catSel = -1; refreshLegendState(); } sel = (sel + N.length - 1) % N.length; }
      else if (e.key === 'Escape') { sel = -1; catSel = -1; refreshLegendState(); }
      else return;
      e.preventDefault(); setInfo(); if (rm) draw(); else { draw(); }
    });

    // 主题 / 风格 / 主题色切换时重读颜色并重绘
    var mo = new MutationObserver(function () { refreshColors(); if (rm) draw(); else { draw(); } });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-style', 'data-color'] });
    var ro = null;
    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(function () { resize(); });
      ro.observe(root);
    }

    var tagsLoaded = false, loadingTags = false;
    function applyTags(d) {
      if (!d || !Array.isArray(d.items)) return;
      var map = {};
      d.items.forEach(function (p) { if (p && p.id != null) map[String(p.id)] = Array.isArray(p.tags) ? p.tags.map(String) : []; });
      tagsByProblem = map;
      tagsLoaded = true;
    }
    function fetchTags() {
      if (window.LiYangPrefTags && typeof window.LiYangPrefTags.load === 'function') return window.LiYangPrefTags.load();
      return fetch('/api/problems')
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; });
    }
    function loadTags() {
      if (loadingTags) return;
      loadingTags = true;
      fetchTags()
        .then(function (d) { applyTags(d); })
        .then(function () { loadingTags = false; if (!destroyed) rebuild(true); });
    }

    resize();
    refreshColors();
    if (window.LiYangPrefTags && window.LiYangPrefTags.data) applyTags(window.LiYangPrefTags.data);
    rebuild(false);
    if (!tagsLoaded) loadTags();

    return {
      refresh: function () { rebuild(true); if (!tagsLoaded) loadTags(); },
      redraw: function () { refreshColors(); draw(); },
      destroy: function () { destroyed = true; cancelAnimationFrame(raf); mo.disconnect(); if (ro) ro.disconnect(); }
    };
  };
})();
