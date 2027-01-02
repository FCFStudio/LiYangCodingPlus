/* Lucian UX/UI Prompt #206 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#206 */
/* #206 偏好分析网络的 3D 视图：3D 力导向布局 + 透视投影 + 自动缓慢旋转，由 /local/#pref 的 2D/3D 切换按需异步加载。
   节点改用欧氏几何（柏拉图立体）表示：你=正二十面体、问题=正方体、标签=正四面体、错题=正八面体、收藏=正十二面体；
   拖动空白处旋转视角，拖动几何体可拉扯相连的节点与边，滚轮缩放，点击节点查看信息，键盘方向键切换节点。 */
(function () {
  var ALLOWED_CATS = { '': 1, 'D': 1, 'S': 1, 'A': 1, 'L': 1 };
  var recentProblems = [], tagsByProblem = {}, allTags = {};

  // ===== 欧氏几何（柏拉图立体）数据：顶点归一化到单位外接球，面片由对偶多面体顶点方向生成 =====
  var PHI = (1 + Math.sqrt(5)) / 2, IP = 1 / PHI;
  function vnorm(v) {
    var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  function cross3(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  // 通用凸多面体找面：枚举顶点三元组确定支撑平面，收集该平面上的全部顶点并按绕法线顺序排列
  function convexFaces(verts) {
    var n = verts.length, faces = [], seen = {}, i, j, k, t;
    for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) for (k = j + 1; k < n; k++) {
      var a = verts[i], b = verts[j], c = verts[k];
      var nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
      var ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
      var nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      var nl = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (nl < 1e-9) continue;
      nx /= nl; ny /= nl; nz /= nl;
      var d0 = nx * a[0] + ny * a[1] + nz * a[2];
      var pos = false, neg = false, on = [];
      for (t = 0; t < n; t++) {
        var d = nx * verts[t][0] + ny * verts[t][1] + nz * verts[t][2] - d0;
        if (d > 1e-6) pos = true;
        else if (d < -1e-6) neg = true;
        else if (Math.abs(d) <= 1e-6) on.push(t);
      }
      if (pos && neg) continue;
      if (on.length < 3) continue;
      var key = on.slice().sort(function (x, y) { return x - y; }).join(',');
      if (seen[key]) continue;
      seen[key] = 1;
      var cen = [0, 0, 0];
      on.forEach(function (idx) { cen[0] += verts[idx][0]; cen[1] += verts[idx][1]; cen[2] += verts[idx][2]; });
      cen = vnorm(cen);
      var ref = Math.abs(cen[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
      var u = vnorm(cross3(cen, ref)), w = cross3(cen, u);
      on.sort(function (p, q) {
        var vp = verts[p], vq = verts[q];
        return Math.atan2(dot3(vp, w), dot3(vp, u)) - Math.atan2(dot3(vq, w), dot3(vq, u));
      });
      faces.push(on);
    }
    return faces;
  }

  var ICO_VERTS = [
    [0, 1, PHI], [0, 1, -PHI], [0, -1, PHI], [0, -1, -PHI],
    [1, PHI, 0], [1, -PHI, 0], [-1, PHI, 0], [-1, -PHI, 0],
    [PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, 1], [-PHI, 0, -1]
  ].map(vnorm);
  var DOD_VERTS = [
    [0, IP, PHI], [0, IP, -PHI], [0, -IP, PHI], [0, -IP, -PHI],
    [IP, PHI, 0], [IP, -PHI, 0], [-IP, PHI, 0], [-IP, -PHI, 0],
    [PHI, 0, IP], [PHI, 0, -IP], [-PHI, 0, IP], [-PHI, 0, -IP],
    [1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1],
    [-1, 1, 1], [-1, 1, -1], [-1, -1, 1], [-1, -1, -1]
  ].map(vnorm);
  var TETRA_VERTS = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(vnorm);
  var TETRA_FACES = [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]];
  var CUBE_VERTS = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(vnorm);
  var CUBE_FACES = [[4, 5, 6, 7], [0, 1, 2, 3], [1, 2, 6, 5], [0, 4, 7, 3], [3, 2, 6, 7], [0, 1, 5, 4]];
  var OCTA_VERTS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  var OCTA_FACES = [];
  for (var xi = 0; xi < 2; xi++) for (var yi = 2; yi < 4; yi++) for (var zi = 4; zi < 6; zi++) OCTA_FACES.push([xi, yi, zi]);

  var SOLIDS = {
    icosa: { verts: ICO_VERTS, faces: convexFaces(ICO_VERTS) },
    cube: { verts: CUBE_VERTS, faces: CUBE_FACES },
    tetra: { verts: TETRA_VERTS, faces: TETRA_FACES },
    octa: { verts: OCTA_VERTS, faces: OCTA_FACES },
    dodeca: { verts: DOD_VERTS, faces: convexFaces(DOD_VERTS) }
  };
  // 与图例类别一一对应的多面体：0 你 / 1 问题 / 2 标签 / 3 错题 / 4 收藏
  var SHAPE_BY_CAT = { 0: 'icosa', 1: 'cube', 2: 'tetra', 3: 'octa', 4: 'dodeca' };
  var SHAPE_NAMES = { icosa: '正二十面体', cube: '正方体', tetra: '正四面体', octa: '正八面体', dodeca: '正十二面体' };
  var LEGEND_PATHS = {
    0: '<polygon points="6,0.8 10.4,3.3 10.4,8.7 6,11.2 1.6,8.7 1.6,3.3"/><path d="M6,0.8 L6,6.2 M10.4,8.7 L6,6.2 M1.6,8.7 L6,6.2" fill="none"/>',
    1: '<polygon points="6,1 10.5,3.5 10.5,8.5 6,11 1.5,8.5 1.5,3.5"/><path d="M1.5,3.5 L6,6 L10.5,3.5 M6,6 L6,11" fill="none"/>',
    2: '<polygon points="6,1 11,10.4 1,10.4"/>',
    3: '<polygon points="6,1 11,6 6,11 1,6"/><path d="M1,6 H11 M6,1 V11" fill="none"/>',
    4: '<polygon points="6,1 10.8,4.5 9,10.4 3,10.4 1.2,4.5"/>'
  };
  // 图例色块在 3D 模式下改为对应几何体的小图标
  var style3d = document.createElement('style');
  style3d.textContent = [
    '.u206-3d .u206-lg i.u206-poly{display:inline-grid;place-items:center;width:13px;height:13px;border-radius:0;background:none}',
    '.u206-3d .u206-lg i.u206-poly svg{display:block;width:13px;height:13px;overflow:visible}'
  ].join('\n');
  document.head.appendChild(style3d);

  function parseColor(str) {
    var s = String(str == null ? '' : str).trim(), m;
    if ((m = /^#([0-9a-f]{3})$/i.exec(s))) {
      return [parseInt(m[1].charAt(0) + m[1].charAt(0), 16), parseInt(m[1].charAt(1) + m[1].charAt(1), 16), parseInt(m[1].charAt(2) + m[1].charAt(2), 16)];
    }
    if ((m = /^#([0-9a-f]{6})$/i.exec(s))) {
      return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)];
    }
    if ((m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(s))) return [+m[1], +m[2], +m[3]];
    return null;
  }
  function shadeRGB(c, f) {
    var r, g, b;
    if (f >= 1) {
      var t = Math.min(1, (f - 1) / 0.35);
      r = c[0] + (255 - c[0]) * t;
      g = c[1] + (255 - c[1]) * t;
      b = c[2] + (255 - c[2]) * t;
    } else {
      r = c[0] * f; g = c[1] * f; b = c[2] * f;
    }
    return [Math.max(0, Math.min(255, r)), Math.max(0, Math.min(255, g)), Math.max(0, Math.min(255, b))];
  }
  function rgbCss(c) {
    return 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')';
  }
  function rgbaCss(c, a) {
    return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + a + ')';
  }
  function mixRGB(a, b, t) {
    t = Math.max(0, Math.min(1, t));
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function shade(c, f) { return rgbCss(shadeRGB(c, f)); }
  var LX = -0.42, LY = -0.55, LZ = 0.72;
  (function () { var l = Math.sqrt(LX * LX + LY * LY + LZ * LZ); LX /= l; LY /= l; LZ /= l; })();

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
    var nodes = [{ type: 0, name: '你', label: '你', r: 27 }];
    var edges = [];
    var tagIndex = {};
    recentProblems.forEach(function (item, i) {
      var pIdx = nodes.length;
      var LL = window.LiYangLocal;
      var wrong = !!(LL && LL.isWrong && LL.isWrong(item.id));
      var fav = !!(LL && LL.isFavorite && LL.isFavorite('problem', item.id));
      nodes.push({ type: 1, id: String(item.id), title: item.title || ('P' + item.id), label: String(item.id), r: 12.5, pord: i, wrong: wrong, fav: fav });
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
          nodes.push({ type: 2, label: d.label, fullLabel: d.label, catLabel: d.categoryLabel || '未分类', r: 10 });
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
    var dpr = Math.min(2.5, window.devicePixelRatio || 1);
    var S = 420;

    var N = [], E = [], deg = [], sel = -1, catSel = -1, dragI = -1;
    var ink = '#3f3f46', surface = '#fffdfa';
    var meCol = '#f97316', probCol = '#1d4ed8', tagCol = '#2da44e', wrongCol = '#dc2626', favCol = '#eab308';
    var rgbCache = {};
    var raf = 0, last = 0, vis = true, destroyed = false, tspin = 0;
    var yaw = -0.55, pitch = 0.3, zoom = 1, dragging = false, down = null;
    var proj = [];
    var D = 460;
    var CAT_NAMES = ['你', '问题', '标签', '错题', '收藏'];

    function resize() {
      var rect = root.getBoundingClientRect();
      var size = Math.round(rect.width);
      if (size < 160) size = 420;
      dpr = Math.min(2.5, window.devicePixelRatio || 1);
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
    // 每个节点的类别（用于对应多面体）：错题本优先于收藏，收藏优先于普通问题
    function shapeKeyOf(n) {
      if (n.type === 0) return 'icosa';
      if (n.type === 2) return 'tetra';
      if (n.wrong) return 'octa';
      if (n.fav) return 'dodeca';
      return 'cube';
    }
    function solidOf(n) { return SOLIDS[shapeKeyOf(n)] || SOLIDS.cube; }
    function refreshLegendState() {
      var btns = lg.querySelectorAll('button[data-type]');
      for (var i = 0; i < btns.length; i++) {
        btns[i].setAttribute('aria-pressed', String(+btns[i].getAttribute('data-type') === catSel));
      }
      lg.classList.toggle('is-filter', catSel >= 0);
    }
    function legendIcon(cat, color) {
      var key = SHAPE_BY_CAT[cat];
      return '<svg viewBox="0 0 12 12" aria-hidden="true"><g fill="' + color + '" stroke="rgba(0,0,0,.35)" stroke-width=".9" stroke-linejoin="round">' + LEGEND_PATHS[cat] + '</g></svg>';
    }
    function refreshColors() {
      meCol = cssVar('--ux-node-me', cssVar('--primary', '#f97316'));
      probCol = cssVar('--ux-node-problem', cssVar('--tag-info-text', '#1d4ed8'));
      tagCol = cssVar('--ux-node-tag', cssVar('--success', '#2da44e'));
      wrongCol = cssVar('--ux-node-wrong', cssVar('--danger', '#dc2626'));
      favCol = cssVar('--ux-node-fav', '#eab308');
      ink = getComputedStyle(root).color || '#3f3f46';
      surface = cssVar('--ux-surface', '#fffdfa');
      rgbCache = {};
      lg.innerHTML = [['全部', '', -1]].concat([
        ['你', meCol, 0], ['问题', probCol, 1], ['标签', tagCol, 2], ['错题', wrongCol, 3], ['收藏', favCol, 4]
      ]).map(function (x) {
        if (x[2] < 0) {
          return '<button type="button" data-type="-1" aria-pressed="false" title="显示全部"><i style="background:linear-gradient(135deg,' + meCol + ' 0 25%,' + probCol + ' 25% 50%,' + tagCol + ' 50% 75%,' + wrongCol + ' 75%)"></i>' + x[0] + '</button>';
        }
        return '<button type="button" data-type="' + x[2] + '" aria-pressed="false" title="' + x[0] + ' · ' + SHAPE_NAMES[SHAPE_BY_CAT[x[2]]] + '"><i class="u206-poly">' + legendIcon(x[2], x[1]) + '</i>' + x[0] + '</button>';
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
    function rgbOf(c) {
      if (!rgbCache[c]) rgbCache[c] = parseColor(c) || [128, 128, 128];
      return rgbCache[c];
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
        // 拖动节点时弹簧更硬一些，拉扯后回弹更跟手
        var k = dragI >= 0 && (e[0] === dragI || e[1] === dragI) ? 7 : 5.2;
        var f = (d - rest) * k / d * dt;
        A.vx += dx * f; A.vy += dy * f; A.vz += dz * f;
        B.vx -= dx * f; B.vy -= dy * f; B.vz -= dz * f;
      });
      N.forEach(function (p, i) {
        if (i === dragI) { p.vx = 0; p.vy = 0; p.vz = 0; return; }
        var k = i === 0 ? 7 : 0.42;
        p.vx -= p.x * k * dt; p.vy -= p.y * k * dt; p.vz -= p.z * k * dt;
        var damp = Math.exp(-3.2 * dt);
        p.vx *= damp; p.vy *= damp; p.vz *= damp;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        var d = Math.sqrt(p.x * p.x + p.y * p.y + p.z * p.z);
        if (d > 165) { var s = 165 / d; p.x *= s; p.y *= s; p.z *= s; }
      });
    }

    // 相机旋转：世界坐标 → 视图坐标（+z 朝向观察者）
    var CAM = { cy: 1, sy: 0, cp: 1, sp: 0 };
    function setCam() { CAM.cy = Math.cos(yaw); CAM.sy = Math.sin(yaw); CAM.cp = Math.cos(pitch); CAM.sp = Math.sin(pitch); }
    function viewOf(p) {
      var x1 = p.x * CAM.cy - p.z * CAM.sy;
      var z1 = p.x * CAM.sy + p.z * CAM.cy;
      var y1 = p.y * CAM.cp - z1 * CAM.sp;
      var z2 = p.y * CAM.sp + z1 * CAM.cp;
      return { x: x1, y: y1, z: z2 };
    }
    function screenOf(v) {
      var scale = (S / 420) * 1.05 * zoom;
      var persp = D / Math.max(150, D - v.z);
      return { x: S / 2 + v.x * scale * persp, y: S / 2 + v.y * scale * persp + 2, z: v.z, k: scale * persp };
    }
    function project(p) { return screenOf(viewOf(p)); }

    // 绘制一个多面体节点：背面剔除 + 按面法线做平面着色，呈现棱角分明的实体
    function drawSolid(p, idx, screen, cRGB) {
      var solid = solidOf(p);
      var verts = solid.verts, faces = solid.faces;
      var centerV = viewOf(p);
      var ax = rm ? 0.55 : 0.55 + tspin * 0.32 + idx * 0.65;
      var ay = rm ? 0.7 : 0.7 + tspin * 0.46 + idx * 1.25;
      var cax = Math.cos(ax), sax = Math.sin(ax), cay = Math.cos(ay), say = Math.sin(ay);
      var r = p.r, vn = verts.length, i, j;
      var pv = new Array(vn), sx = new Array(vn), sy = new Array(vn);
      for (i = 0; i < vn; i++) {
        var v = verts[i];
        var x = v[0] * cay + v[2] * say;
        var z = -v[0] * say + v[2] * cay;
        var y = v[1] * cax - z * sax;
        var z2 = v[1] * sax + z * cax;
        var vv = viewOf({ x: p.x + x * r, y: p.y + y * r, z: p.z + z2 * r });
        pv[i] = vv;
        var sp = screenOf(vv);
        sx[i] = sp.x; sy[i] = sp.y;
      }
      var list = [];
      for (i = 0; i < faces.length; i++) {
        var f = faces[i];
        var a = pv[f[0]], b = pv[f[1]], c = pv[f[2]];
        var nx = (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y);
        var ny = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z);
        var nz = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
        var gz = 0;
        for (j = 0; j < f.length; j++) gz += pv[f[j]].z;
        gz /= f.length;
        // 面心（视图坐标）与相对节点中心的方向，用于把法线校正为朝外
        var fcx = 0, fcy = 0, fcz = 0;
        for (j = 0; j < f.length; j++) { fcx += pv[f[j]].x; fcy += pv[f[j]].y; fcz += pv[f[j]].z; }
        fcx /= f.length; fcy /= f.length; fcz /= f.length;
        var rcx = fcx - centerV.x, rcy = fcy - centerV.y, rcz = fcz - centerV.z;
        if (nx * rcx + ny * rcy + nz * rcz < 0) { nx = -nx; ny = -ny; nz = -nz; }
        var nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        // 透视相机位于视图坐标 (0,0,D)：用面心指向相机的向量判断可见性，
        // 避免偏离画面中心的节点按 nz>0 判断时把仍可见的窄面片提前剔除（或被遮挡的背面误画出来）
        var vx = -fcx, vy = -fcy, vz = D - fcz;
        var vl = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1;
        var facing = (nx * vx + ny * vy + nz * vz) / (nl * vl);
        if (facing <= 0) continue;
        var lam = Math.max(0, (nx * LX + ny * LY + nz * LZ) / nl);
        list.push({
          f: f, z: gz, b: 0.68 + 0.42 * lam,
          fillA: Math.min(1, facing / 0.05),
          edgeA: Math.min(1, facing / 0.22)
        });
      }
      list.sort(function (u, w) { return u.z - w.z; });
      // 棱线颜色减淡：同色系略深一点点 + 低透明度，避免黑色硬边；面片保持不透明实心填充
      var edgeRGB = shadeRGB(cRGB, 0.88);
      for (i = 0; i < list.length; i++) {
        var fc = list[i], poly = fc.f;
        cx.beginPath();
        cx.moveTo(sx[poly[0]], sy[poly[0]]);
        for (j = 1; j < poly.length; j++) cx.lineTo(sx[poly[j]], sy[poly[j]]);
        cx.closePath();
        cx.globalAlpha = fc.fillA;
        cx.fillStyle = shade(cRGB, fc.b);
        cx.fill();
        cx.globalAlpha = 1;
        cx.strokeStyle = rgbaCss(edgeRGB, 0.5 * fc.edgeA);
        cx.lineWidth = Math.max(0.6, 0.85 * screen.k);
        cx.lineJoin = 'round';
        cx.stroke();
      }
      cx.globalAlpha = 1;
    }

    function draw() {
      var n = N.length;
      setCam();
      proj = new Array(n);
      for (var i = 0; i < n; i++) proj[i] = project(N[i]);
      cx.clearRect(0, 0, S, S);

      // 边：按平均深度淡化；被拖动的节点相连的边加粗高亮，体现拉扯
      E.forEach(function (e) {
        var A = N[e[0]], B = N[e[1]], PA = proj[e[0]], PB = proj[e[1]];
        if (!A || !B || !PA || !PB) return;
        var depth = Math.max(0, Math.min(1, ((PA.z + PB.z) * 0.5 + 150) / 300));
        var fade = 0.45 + 0.55 * depth;
        var lw = (PA.k + PB.k) / 2;
        var dragged = dragI >= 0 && (e[0] === dragI || e[1] === dragI);
        if (catSel >= 0) {
          cx.strokeStyle = ink;
          cx.globalAlpha = 0.08 * fade;
          cx.lineWidth = 1.3 * lw;
        } else if (dragged) {
          var otherD = e[0] === dragI ? B : A;
          cx.strokeStyle = colorOf(otherD);
          cx.globalAlpha = 0.9;
          cx.lineWidth = 2.8 * lw;
        } else {
          var on = sel < 0 || e[0] === sel || e[1] === sel;
          var other = e[0] === sel ? B : A;
          cx.strokeStyle = sel >= 0 && on ? colorOf(other) : ink;
          cx.globalAlpha = (on ? (sel >= 0 ? 0.85 : 0.2) : 0.05) * fade;
          cx.lineWidth = (on && sel >= 0 ? 2.2 : 1.3) * lw;
        }
        cx.beginPath(); cx.moveTo(PA.x, PA.y); cx.lineTo(PB.x, PB.y); cx.stroke();
      });

      // 节点：由远到近绘制多面体
      var surfRGB = parseColor(surface) || [255, 255, 255];
      var order = [];
      for (var j = 0; j < n; j++) order.push(j);
      order.sort(function (a, b) { return proj[a].z - proj[b].z; });
      cx.globalAlpha = 1; cx.textAlign = 'center';
      order.forEach(function (idx) {
        var p = N[idx], pr = proj[idx];
        // 几何体始终保持不透明与原本的饱满颜色；仅在选中/筛选需要弱化其他节点时才向底色混合
        var alpha = 1;
        if (catSel >= 0 && !matchCat(p, catSel)) alpha = 0.14;
        if (sel >= 0 && !(idx === sel || nb(idx, sel))) alpha = Math.min(alpha, 0.2);
        var r = p.r * pr.k;
        cx.globalAlpha = alpha;
        if (idx === sel || idx === dragI) {
          cx.fillStyle = colorOf(p); cx.globalAlpha = 0.2;
          cx.beginPath(); cx.arc(pr.x, pr.y, r + 8 * pr.k, 0, Math.PI * 2); cx.fill();
        } else if (catSel >= 0 && matchCat(p, catSel)) {
          cx.fillStyle = colorOf(p); cx.globalAlpha = 0.16;
          cx.beginPath(); cx.arc(pr.x, pr.y, r + 6 * pr.k, 0, Math.PI * 2); cx.fill();
        }
        var tone = alpha >= 1 ? rgbOf(colorOf(p)) : mixRGB(rgbOf(colorOf(p)), surfRGB, 1 - alpha);
        cx.globalAlpha = 1;
        drawSolid(p, idx, pr, tone);
        cx.globalAlpha = alpha;
        if (p.type === 0) {
          cx.font = '800 ' + (15 * pr.k).toFixed(1) + 'px "Microsoft YaHei", system-ui, sans-serif';
          cx.lineWidth = 3 * pr.k;
          cx.strokeStyle = 'rgba(0,0,0,.32)';
          cx.lineJoin = 'round';
          cx.strokeText('你', pr.x, pr.y + 5.2 * pr.k);
          cx.fillStyle = cssVar('--white', '#fffdfa');
          cx.fillText('你', pr.x, pr.y + 5.2 * pr.k);
        } else {
          cx.fillStyle = ink;
          var fs = (p.type === 1 ? 11 : 10) * labelFontScale(p.label) * pr.k;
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
      tspin += dt;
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
    // 拖动节点：把屏幕位移换算为当前相机平面内的世界位移（沿相机右/上方向移动节点）
    function dragNodeToClient(node, dxClient, dyClient) {
      var rect = cv.getBoundingClientRect();
      var k = project(node).k;
      var dx1 = dxClient * (S / (rect.width || S)) / k;
      var dy1 = dyClient * (S / (rect.height || S)) / k;
      var cy = CAM.cy, sy = CAM.sy, cp = CAM.cp, sp = CAM.sp;
      // 相机右方向 (cy,0,-sy)，上方向 (-sy*sp, cp, -cy*sp)
      node.x += cy * dx1 + (-sy * sp) * dy1;
      node.y += cp * dy1;
      node.z += (-sy) * dx1 + (-cy * sp) * dy1;
      var d = Math.sqrt(node.x * node.x + node.y * node.y + node.z * node.z);
      if (d > 165) { var s = 165 / d; node.x *= s; node.y *= s; node.z *= s; }
    }
    cv.addEventListener('pointerdown', function (e) {
      var p = loc(e);
      var hit = near(p);
      down = { x: e.clientX, y: e.clientY, moved: false, node: hit, wasSel: hit >= 0 && hit === sel };
      if (hit >= 0) {
        dragI = hit;
        root.classList.add('is-drag');
        sel = hit;
        setInfo();
      }
      try { cv.setPointerCapture(e.pointerId); } catch (er) {}
      if (rm) draw(); else { draw(); run(); }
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
        if (dragI >= 0) {
          dragNodeToClient(N[dragI], dx, dy);
          down.x = e.clientX; down.y = e.clientY;
        } else {
          yaw += dx * 0.0075;
          pitch = Math.max(-1.15, Math.min(1.15, pitch + dy * 0.0055));
          down.x = e.clientX; down.y = e.clientY;
        }
        if (rm) draw(); else { draw(); run(); }
      }
    });
    function up(e) {
      if (!down) return;
      var wasClick = !down.moved;
      var node = down.node;
      var wasSel = down.wasSel;
      down = null;
      dragI = -1;
      dragging = false;
      root.classList.remove('is-drag');
      if (wasClick && node >= 0) {
        if (catSel >= 0) { catSel = -1; refreshLegendState(); }
        sel = wasSel ? -1 : node;
        setInfo();
        if (rm) draw(); else { draw(); run(); }
      } else if (wasClick) {
        var i = near(loc(e));
        if (catSel >= 0) { catSel = -1; refreshLegendState(); }
        sel = i >= 0 ? (i === sel ? -1 : i) : -1;
        setInfo();
        if (rm) draw(); else { draw(); run(); }
      } else if (rm) {
        for (var k = 0; k < 120; k++) step(0.033);
        draw();
      }
    }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', function () { down = null; dragI = -1; dragging = false; root.classList.remove('is-drag'); });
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
      destroy: function () {
        destroyed = true;
        cancelAnimationFrame(raf);
        mo.disconnect();
        if (ro) ro.disconnect();
      }
    };
  };
})();
