/* Lucian UX/UI Prompt #206 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#206 */
/* #206 偏好分析网络的 3D 视图：3D 力导向布局 + 透视投影 + 自动缓慢旋转，由 /local/#pref 的 2D/3D 切换按需异步加载。
   节点、图例、配色与筛选规则与 2D 版保持一致；交互：拖动旋转、滚轮缩放、点击节点查看信息、键盘方向键切换节点。 */
(function () {
  var ALLOWED_CATS = { '': 1, 'D': 1, 'S': 1, 'A': 1 };
  var recentProblems = [], tagsByProblem = {}, allTags = {};

  function cssVar(name, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }
  function decodeTag(raw) {
    var meta = window.LiYangTagMeta;
    var d = meta ? meta.decode(raw, 'problem') : { label: String(raw), category: '', categoryLabel: '' };
    return { label: d.label || '', category: d.category || '', categoryLabel: d.categoryLabel || '' };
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
      var LL = window.LiYangLocal;
      var wrong = !!(LL && LL.isWrong && LL.isWrong(item.id));
      var fav = !!(LL && LL.isFavorite && LL.isFavorite('problem', item.id));
      nodes.push({ type: 1, id: String(item.id), title: item.title || ('P' + item.id), label: String(item.id), r: 11, pord: i, wrong: wrong, fav: fav });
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
          var shortLabel = d.label.length > 5 ? d.label.slice(0, 5) + '…' : d.label;
          nodes.push({ type: 2, label: shortLabel, fullLabel: d.label, catLabel: d.categoryLabel || '未分类', r: 8.5 });
        }
        edges.push([pIdx, tIdx]);
      });
    });
    return { nodes: nodes, edges: edges };
  }

  window.LiYangInitPrefNetwork2063D = function (opts) {
    opts = opts || {};
    var host = document.getElementById(opts.hostId || 'prefNetwork');
    if (!host) return null;
    var MARKUP = [
      '<div class="ux u206 u206-3d">',
      '  <canvas class="u206-cv" role="img" tabindex="0" aria-label="最近访问问题与标签关系网络（3D 视图）"></canvas>',
      '  <div class="u206-lg" role="group" aria-label="按类别筛选网络节点"></div>',
      '  <div class="u206-in" aria-live="polite"></div>',
      '</div>'
    ].join('\n');
    host.innerHTML = MARKUP;
    var root = host.querySelector('.u206');
    var cv = root.querySelector('.u206-cv'), cx = cv.getContext('2d');
    var lg = root.querySelector('.u206-lg'), info = root.querySelector('.u206-in');
    var rm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var S = 420;

    var N = [], E = [], deg = [], sel = -1, catSel = -1;
    var ink = '#3f3f46', surface = '#fffdfa';
    var meCol = '#f97316', probCol = '#1d4ed8', tagCol = '#2da44e', wrongCol = '#dc2626', favCol = '#eab308';
    var raf = 0, last = 0, vis = true, destroyed = false;
    var yaw = -0.55, pitch = 0.3, zoom = 1, dragging = false, down = null;
    var proj = [];
    var D = 460;
    var CAT_NAMES = ['你', '问题', '标签', '错题', '收藏'];

    function resize() {
      var rect = root.getBoundingClientRect();
      var size = Math.round(rect.width);
      if (size < 160) size = 420;
      if (size === S && cv.width === Math.round(size * dpr)) return;
      S = size;
      cv.width = Math.round(S * dpr);
      cv.height = Math.round(S * dpr);
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (rm) draw(); else drawFrame();
    }

    function nb(i, j) { return E.some(function (e) { return (e[0] === i && e[1] === j) || (e[1] === i && e[0] === j); }); }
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
        if (i === 0) {
          p = { x: 0, y: 0, z: 0 };
        } else if (n.type === 1) {
          var pi = n.pord != null ? n.pord : i - 1, pc = Math.max(1, recentProblems.length);
          var ang = pi / pc * Math.PI * 2 - Math.PI / 2;
          p = { x: Math.cos(ang) * 82 + (Math.random() - .5) * 8, y: (Math.random() - .5) * 26, z: Math.sin(ang) * 82 + (Math.random() - .5) * 8 };
        } else {
          var parentEdge = E.filter(function (e) { return e[1] === i; })[0];
          var pp = parentEdge ? arr[parentEdge[0]] : null;
          var base = pp ? Math.atan2(pp.z, pp.x) : (i * 2.4);
          p = {
            x: (pp ? pp.x : 0) + Math.cos(base) * 54 + (Math.random() - .5) * 14,
            y: (pp ? pp.y : 0) + (Math.random() - .5) * 42,
            z: (pp ? pp.z : 0) + Math.sin(base) * 54 + (Math.random() - .5) * 14
          };
        }
        arr.push(Object.assign({}, n, { x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0 }));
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
      setInfo();
      refreshColors();
      restart();
    }

    function step(dt) {
      var count = N.length;
      for (var a = 0; a < count; a++) for (var b = a + 1; b < count; b++) {
        var A = N[a], B = N[b];
        var dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z;
        var d2 = Math.max(400, dx * dx + dy * dy + dz * dz), d = Math.sqrt(d2), f = 3400 / d2 / d * dt * 60;
        A.vx -= dx * f; A.vy -= dy * f; A.vz -= dz * f;
        B.vx += dx * f; B.vy += dy * f; B.vz += dz * f;
      }
      E.forEach(function (e) {
        var A = N[e[0]], B = N[e[1]];
        var dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z;
        var d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
        var rest = e[0] === 0 ? 76 : 52;
        var f = (d - rest) * 5.2 / d * dt;
        A.vx += dx * f; A.vy += dy * f; A.vz += dz * f;
        B.vx -= dx * f; B.vy -= dy * f; B.vz -= dz * f;
      });
      N.forEach(function (p, i) {
        var k = i === 0 ? 7 : 0.42;
        p.vx -= p.x * k * dt; p.vy -= p.y * k * dt; p.vz -= p.z * k * dt;
        var damp = Math.exp(-3.2 * dt);
        p.vx *= damp; p.vy *= damp; p.vz *= damp;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        var d = Math.sqrt(p.x * p.x + p.y * p.y + p.z * p.z);
        if (d > 165) { var s = 165 / d; p.x *= s; p.y *= s; p.z *= s; }
      });
    }

    function project(p) {
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      var x1 = p.x * cy - p.z * sy;
      var z1 = p.x * sy + p.z * cy;
      var y1 = p.y * cp - z1 * sp;
      var z2 = p.y * sp + z1 * cp;
      var scale = (S / 420) * 1.05 * zoom;
      var persp = D / Math.max(150, D - z2);
      return { x: S / 2 + x1 * scale * persp, y: S / 2 + y1 * scale * persp + 2, z: z2, k: scale * persp };
    }

    function draw() {
      var n = N.length;
      proj = new Array(n);
      for (var i = 0; i < n; i++) proj[i] = project(N[i]);
      cx.clearRect(0, 0, S, S);

      // 边：按平均深度淡化
      E.forEach(function (e) {
        var A = N[e[0]], B = N[e[1]], PA = proj[e[0]], PB = proj[e[1]];
        if (!A || !B || !PA || !PB) return;
        var depth = Math.max(0, Math.min(1, ((PA.z + PB.z) * 0.5 + 150) / 300));
        var fade = 0.45 + 0.55 * depth;
        var lw = (PA.k + PB.k) / 2;
        if (catSel >= 0) {
          cx.strokeStyle = ink;
          cx.globalAlpha = 0.08 * fade;
          cx.lineWidth = 1.3 * lw;
        } else {
          var on = sel < 0 || e[0] === sel || e[1] === sel;
          var other = e[0] === sel ? B : A;
          cx.strokeStyle = sel >= 0 && on ? colorOf(other) : ink;
          cx.globalAlpha = (on ? (sel >= 0 ? 0.85 : 0.2) : 0.05) * fade;
          cx.lineWidth = (on && sel >= 0 ? 2.2 : 1.3) * lw;
        }
        cx.beginPath(); cx.moveTo(PA.x, PA.y); cx.lineTo(PB.x, PB.y); cx.stroke();
      });

      // 节点：由远到近绘制
      var order = [];
      for (var j = 0; j < n; j++) order.push(j);
      order.sort(function (a, b) { return proj[a].z - proj[b].z; });
      cx.globalAlpha = 1; cx.textAlign = 'center';
      order.forEach(function (idx) {
        var p = N[idx], pr = proj[idx];
        var depth = Math.max(0, Math.min(1, (pr.z + 150) / 300));
        var depthAlpha = 0.62 + 0.38 * depth;
        var alpha = depthAlpha;
        if (catSel >= 0 && !matchCat(p, catSel)) alpha = Math.min(alpha, 0.14);
        if (sel >= 0 && !(idx === sel || nb(idx, sel))) alpha = Math.min(alpha, 0.2);
        var r = p.r * pr.k;
        cx.globalAlpha = alpha;
        if (idx === sel) {
          cx.fillStyle = colorOf(p); cx.globalAlpha = 0.2;
          cx.beginPath(); cx.arc(pr.x, pr.y, r + 8 * pr.k, 0, Math.PI * 2); cx.fill();
          cx.globalAlpha = alpha;
        } else if (catSel >= 0 && matchCat(p, catSel)) {
          cx.fillStyle = colorOf(p); cx.globalAlpha = 0.16;
          cx.beginPath(); cx.arc(pr.x, pr.y, r + 6 * pr.k, 0, Math.PI * 2); cx.fill();
          cx.globalAlpha = alpha;
        }
        cx.fillStyle = colorOf(p);
        cx.beginPath(); cx.arc(pr.x, pr.y, r, 0, Math.PI * 2); cx.fill();
        cx.fillStyle = 'rgba(255,255,255,.28)';
        cx.beginPath(); cx.arc(pr.x - r * 0.3, pr.y - r * 0.35, r * 0.34, 0, Math.PI * 2); cx.fill();
        if (p.type === 0) {
          cx.fillStyle = cssVar('--white', '#fffdfa');
          cx.font = '800 ' + (15 * pr.k).toFixed(1) + 'px "Microsoft YaHei", system-ui, sans-serif';
          cx.fillText('你', pr.x, pr.y + 5.2 * pr.k);
        } else {
          cx.fillStyle = ink;
          var fs = (p.type === 1 ? 11 : 10) * pr.k;
          cx.font = (p.type === 1 ? '700 ' : '600 ') + fs.toFixed(1) + 'px "Microsoft YaHei", system-ui, sans-serif';
          cx.fillText(p.label, pr.x, pr.y + r + 13 * pr.k);
        }
      });
      cx.globalAlpha = 1;
    }

    function drawFrame() {
      if (rm) { draw(); return; }
      run();
    }

    function setInfo() {
      if (!N.length) { info.textContent = '加载中…'; return; }
      if (sel < 0) {
        if (catSel >= 0) {
          var cCount = 0;
          N.forEach(function (n) { if (matchCat(n, catSel)) cCount++; });
          info.textContent = CAT_NAMES[catSel] + ' · ' + cCount + ' 个 · 再次单击图例或点“全部”恢复';
          cv.setAttribute('aria-label', '已高亮' + CAT_NAMES[catSel] + '类别，共 ' + cCount + ' 个节点（3D 视图）');
          return;
        }
        var pc = 0, tc = 0;
        N.forEach(function (n) { if (n.type === 1) pc++; else if (n.type === 2) tc++; });
        info.textContent = recentProblems.length ? ('你 · ' + pc + ' 个最近问题 · ' + tc + ' 个标签') : '暂无问题访问记录';
        cv.setAttribute('aria-label', '最近访问问题与标签关系网络（3D 视图），你连接 ' + pc + ' 个问题、' + tc + ' 个标签');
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
      var dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
      last = now;
      step(dt);
      if (!dragging) yaw += 0.16 * dt;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function run() {
      if (destroyed || !root.isConnected || !vis) return;
      if (rm) { draw(); return; }
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }
    function restart() {
      cancelAnimationFrame(raf);
      raf = 0;
      if (rm) { for (var k = 0; k < 320; k++) step(0.033); draw(); }
      else run();
    }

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

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) run(); }, { threshold: 0.01 }).observe(root);
    }

    function loc(e) {
      var r = cv.getBoundingClientRect();
      var kx = S / (r.width || S), ky = S / (r.height || S);
      return [(e.clientX - r.left) * kx, (e.clientY - r.top) * ky];
    }
    function near(p) {
      var best = -1, bd = 22 * 22;
      for (var i = 0; i < proj.length; i++) {
        if (!proj[i]) continue;
        var dx = proj[i].x - p[0], dy = proj[i].y - p[1], d = dx * dx + dy * dy;
        var rr = Math.max(16, N[i].r * proj[i].k + 6);
        if (d < rr * rr && d < bd) { bd = d; best = i; }
      }
      return best;
    }
    cv.addEventListener('pointerdown', function (e) {
      down = { x: e.clientX, y: e.clientY, moved: false };
      try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    });
    cv.addEventListener('pointermove', function (e) {
      if (!down) {
        var hp = near(loc(e));
        cv.style.cursor = hp >= 0 ? 'pointer' : '';
        return;
      }
      var dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!down.moved && Math.abs(dx) + Math.abs(dy) > 4) {
        down.moved = true;
        dragging = true;
        root.classList.add('is-drag');
      }
      if (down.moved) {
        yaw += dx * 0.0075;
        pitch = Math.max(-1.15, Math.min(1.15, pitch + dy * 0.0055));
        down.x = e.clientX; down.y = e.clientY;
        if (rm) draw(); else { draw(); run(); }
      }
    });
    function up(e) {
      if (!down) return;
      var wasClick = !down.moved;
      down = null;
      dragging = false;
      root.classList.remove('is-drag');
      if (wasClick && e) {
        var p = loc(e), i = near(p);
        if (i >= 0) {
          if (catSel >= 0) { catSel = -1; refreshLegendState(); }
          sel = i === sel ? -1 : i;
          setInfo();
          if (rm) draw(); else { draw(); run(); }
        }
      }
    }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', function () { down = null; dragging = false; root.classList.remove('is-drag'); });
    cv.addEventListener('wheel', function (e) {
      e.preventDefault();
      zoom = Math.max(0.55, Math.min(1.9, zoom * Math.exp(-e.deltaY * 0.0012)));
      if (rm) draw(); else { draw(); run(); }
    }, { passive: false });
    cv.addEventListener('keydown', function (e) {
      if (!N.length) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { if (catSel >= 0) { catSel = -1; refreshLegendState(); } sel = (sel + 1) % N.length; }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { if (catSel >= 0) { catSel = -1; refreshLegendState(); } sel = (sel + N.length - 1) % N.length; }
      else if (e.key === 'Escape') { sel = -1; catSel = -1; refreshLegendState(); }
      else return;
      e.preventDefault(); setInfo(); if (rm) draw(); else { draw(); }
    });

    var mo = new MutationObserver(function () { refreshColors(); if (rm) draw(); else draw(); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-style', 'data-color'] });
    var ro = null;
    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(function () { resize(); });
      ro.observe(root);
    }

    var tagsLoaded = false, loadingTags = false;
    function loadTags() {
      if (loadingTags) return;
      loadingTags = true;
      fetch('/api/problems')
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (d && Array.isArray(d.items)) {
            var map = {};
            d.items.forEach(function (p) { if (p && p.id != null) map[String(p.id)] = Array.isArray(p.tags) ? p.tags.map(String) : []; });
            tagsByProblem = map;
            tagsLoaded = true;
          }
        })
        .catch(function () {})
        .then(function () { loadingTags = false; rebuild(true); });
    }

    resize();
    refreshColors();
    rebuild(false);
    loadTags();

    return {
      refresh: function () { rebuild(true); if (!tagsLoaded) loadTags(); },
      redraw: function () { refreshColors(); draw(); },
      destroy: function () {
        destroyed = true;
        cancelAnimationFrame(raf);
        mo.disconnect();
        if (ro) ro.disconnect();
      }
    };
  };
})();
