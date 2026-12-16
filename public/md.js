// 全站 Markdown 渲染工具（对齐洛谷格式手册：CommonMark + GFM + 洛谷扩展 + KaTeX）
// 用法：页面里依次引入
//   <link rel="stylesheet" href="/vendor/katex/katex.min.css">
//   <link rel="stylesheet" href="/md.css">
//   <script src="/vendor/katex/katex.min.js"></script>
//   <script src="/vendor/marked.min.js"></script>
//   <script src="/md.js"></script>
// 然后把容器 innerHTML 设为 renderMD(文本) 即可。
// 安全策略：原始 HTML 标签一律不解析（转义为文本），与洛谷一致。

var _tokenSeq = 0;
function _token(prefix) { return prefix + (_tokenSeq++) + "END"; }

// 把源码切成「受保护块」与「普通文本」：受保护块（代码块/洛谷扩展块）
// 内部内容不参与后续任何预处理，整体用占位符替代，渲染完再还原。
function extractProtected(s, store) {
  var out = "";
  var i = 0;
  while (i < s.length) {
    // 反引号代码块：```lang line-numbers lines=1-2 ...
    if (s.substr(i, 3) === "```") {
      var nl = s.indexOf("\n", i);
      if (nl !== -1) {
        var info = s.slice(i + 3, nl).trim();
        var end = s.indexOf("```", nl + 1);
        if (end !== -1) {
          var m = /^([a-zA-Z0-9_+-]*)\s*(.*)$/.exec(info) || ["", "", info];
          var token = _token("MDBLOCKTOKEN");
          store.blocks.push({
            token: token, lang: m[1], meta: m[2],
            code: s.slice(nl + 1, end)
          });
          out += token;
          i = end + 3;
          continue;
        }
      }
    }
    // 波浪号代码块：~~~lang ... ~~~
    if (s.substr(i, 3) === "~~~") {
      var nl2 = s.indexOf("\n", i);
      if (nl2 !== -1) {
        var end2 = s.indexOf("~~~", nl2 + 1);
        if (end2 !== -1) {
          var token2 = _token("MDBLOCKTOKEN");
          store.blocks.push({
            token: token2,
            lang: s.slice(i + 3, nl2).trim(),
            meta: "",
            code: s.slice(nl2 + 1, end2)
          });
          out += token2;
          i = end2 + 3;
          continue;
        }
      }
    }
    // 洛谷容器指令：:::align{center} / :::epigraph[arg] / :::info[标题]{open}
    // 支持嵌套：外层用更多冒号（::::::），内层用较少（:::），按成对冒号数匹配
    var cm = /^(:{3,})(\w+)(?:\[([^\]]*)\])?(?:\{([^}]*)\})?[ \t]*$/gm;
    cm.lastIndex = i;
    var mm = cm.exec(s);
    if (mm && mm.index === i) {
      var colons = mm[1], kind = mm[2];
      var arg = mm[3] || "";
      var opts = mm[4] || "";
      // align 的 {center}/{right} 作为参数；其余容器 {open} 作为展开标记
      if (kind === "align" && /^(center|right|left)$/.test(opts)) arg = opts;
      var open = /(^|\s)open(\s|$)/.test(opts);
      var closeRe = new RegExp("^" + colons + "[ \\t]*$", "gm");
      closeRe.lastIndex = cm.lastIndex;
      var close = closeRe.exec(s);
      if (close) {
        var innerRaw = s.slice(cm.lastIndex, close.index);
        var token3 = _token("MDCONTAINERTOKEN");
        store.containers.push({
          token: token3, kind: kind, arg: arg, open: open,
          inner: innerRaw, // 内容递归渲染（在还原阶段调用 renderMD）
          colons: colons.length
        });
        out += token3;
        i = close.index + close[0].length;
        continue;
      }
    }
    // cute-table 指令行
    if (s.substr(i) .indexOf("::cute-table{tuack}") === 0) {
      var token4 = _token("MDCUTETOKEN");
      store.cute.push(token4);
      out += token4;
      i += "::cute-table{tuack}".length;
      continue;
    }
    out += s.charAt(i);
    i++;
  }
  return out;
}

// 表格合并单元格：先按行拆分表格，把 ^（向上合并）与 <（向左合并）
// 转成带 rowspan/colspan 的占位符，再生成 HTML 表格。
function renderTables(s, store) {
  // 匹配整张表格：表头行 + 对齐行 + 若干数据行
  return s.replace(
    /(^[ \t]*\|[^\n]*\|[ \t]*$\n^[ \t]*\|[ \t]*:[^\n]*\|[ \t]*$(?:\n^[ \t]*\|[^\n]*\|[ \t]*$)*)/gm,
    function (whole) {
      var lines = whole.trim().split("\n");
      function cells(line) {
        var core = line.trim().replace(/^\|/, "").replace(/\|$/, "");
        return core.split("|").map(function (x) { return x.trim(); });
      }
      var head = cells(lines[0]);
      var alignRaw = cells(lines[1]);
      var bodyLines = lines.slice(2);
      function findUp(grid, col) {
        for (var r = grid.length - 1; r >= 0; r--) {
          for (var c = 0; c < grid[r].length; c++) {
            var cell = grid[r][c];
            if (!cell.skip && cell.col === col) return cell;
          }
        }
        return null;
      }
      var aligns = alignRaw.map(function (a) {
        if (/^:-+:$/.test(a)) return "center";
        if (/^:-+/.test(a)) return "left";
        if (/-+:$/.test(a)) return "right";
        return "";
      });

      // 用矩阵保存单元格：{ text, rowSpan, colSpan, skip }
      var grid = [];
      var rowSpans = {}; // 逻辑列 -> 被上方 ^ 合并的 td 对象
      bodyLines.forEach(function (line) {
        var raw = cells(line);
        var row = [];
        var col = 0;
        for (var k = 0; k < raw.length; k++) {
          // 跳过被上方 rowspan 占据的逻辑列
          while (rowSpans[col]) {
            row.push({ skip: true });
            col++;
          }
          var cell = raw[k];
          if (cell === "<") {
            // 向左合并：把上一个真实单元格 colSpan+1
            var prev = null;
            for (var p = row.length - 1; p >= 0; p--) {
              if (!row[p].skip) { prev = row[p]; break; }
            }
            if (prev) {
              prev.colSpan++;
              if (prev.rowSpan > 1) rowSpans[col] = prev;
              col++;
              continue;
            }
          }
          if (cell === "^") {
            // 向上合并：增加上一行对应列单元格的 rowspan
            var up = findUp(grid, col);
            if (up) {
              up.rowSpan++;
              rowSpans[col] = up;
              row.push({ skip: true });
              col++;
              continue;
            }
          }
          var obj = { text: cell, rowSpan: 1, colSpan: 1, skip: false, col: col };
          row.push(obj);
          rowSpans[col] = null;
          col++;
        }
        grid.push(row);
      });

      var html = '<table class="md-table' + (store.cuteCount ? ' cute-table' : '') + '"><thead><tr>';
      head.forEach(function (h, idx) {
        html += '<th' + (aligns[idx] ? ' style="text-align:' + aligns[idx] + '"' : '') + '>' + h + '</th>';
      });
      html += '</tr></thead><tbody>';
      grid.forEach(function (row) {
        html += '<tr>';
        row.forEach(function (c) {
          if (c.skip) return;
          var attr = '';
          var idx = typeof c.col === "number" ? c.col : row.indexOf(c);
          if (c.rowSpan > 1) attr += ' rowspan="' + c.rowSpan + '"';
          if (c.colSpan > 1) attr += ' colspan="' + c.colSpan + '"';
          if (aligns[idx]) attr += ' style="text-align:' + aligns[idx] + '"';
          html += '<td' + attr + '>' + c.text + '</td>';
        });
        html += '</tr>';
      });
      html += '</tbody></table>';
      var token = _token("MDTABLETOKEN");
      store.tables.push({ token: token, html: html });
      return token;
    }
  );
}

// 还原代码块：含行号 / 指定行高亮
function restoreBlocks(html, blocks) {
  return html.replace(/MDBLOCKTOKEN\d+END/g, function (token) {
    var b = null;
    for (var i = 0; i < blocks.length; i++) if (blocks[i].token === token) { b = blocks[i]; break; }
    if (!b) return "";
    var lines = b.code.replace(/\n$/, "").split("\n");
    var lang = (b.lang || "cpp").replace(/[^a-zA-Z0-9_+-]/g, "");
    var lineNums = /(^|\s)line-numbers(?=\s|$)/.test(b.meta);
    var lm = /(?:^|\s)lines=(\d+)-(\d+)/.exec(b.meta);
    var hlStart = lm ? parseInt(lm[1], 10) : 0;
    var hlEnd = lm ? parseInt(lm[2], 10) : 0;

    var out = '<pre class="md-code' + (lineNums ? ' line-numbers' : '') + '"><code class="language-' + lang + '">';
    lines.forEach(function (ln, idx) {
      var n = idx + 1;
      var cls = (hlStart && n >= hlStart && n <= hlEnd) ? ' class="md-code-line hl"' : ' class="md-code-line"';
      out += '<span' + cls + '>' + escapeHTML(ln) + '</span>';
      if (idx < lines.length - 1) out += "\n";
    });
    out += '</code></pre>';
    return out;
  });
}

function restoreContainers(html, containers, formulas) {
  return html.replace(/MDCONTAINERTOKEN\d+END/g, function (token) {
    var c = null;
    for (var i = 0; i < containers.length; i++) if (containers[i].token === token) { c = containers[i]; break; }
    if (!c) return "";
    var inner = renderMD(c.inner);
    // 标题支持 LaTeX：标题里的公式在抽容器前已被换成 token，这里单独还原
    var titleHtml = c.arg ? restoreFormulas(esc(c.arg), formulas || []) : '';
    var title = c.arg ? '<div class="md-box-title">' + titleHtml + '</div>' : '';
    if (c.kind === "align") {
      var pos = c.arg === "right" ? "right" : (c.arg === "center" ? "center" : "left");
      return '<div class="md-align-' + pos + '">' + inner + '</div>';
    }
    if (c.kind === "epigraph") {
      return '<blockquote class="md-epigraph">' + inner + (c.arg ? '<cite>' + titleHtml + '</cite>' : '') + '</blockquote>';
    }
    var kindClass = /^(info|success|warning|error)$/.test(c.kind) ? c.kind : "info";
    return '<div class="md-box md-box-' + kindClass + (c.open ? ' open' : '') + '">' +
      title + '<div class="md-box-body">' + inner + '</div></div>';
  });
}

// 清洗 HTML：完全移除原始标签（转义为文本），与洛谷"不解析 HTML"策略一致。
// KaTeX 与代码块还原在清洗之后进行，所以它们注入的标签不受影响。
function sanitizeNoHTML(html) {
  var raw = String(html == null ? "" : html);
  if (typeof DOMParser === "undefined") {
    return raw.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  var doc = new DOMParser().parseFromString(raw, "text/html");
  // 把所有元素节点替换成它的文本（递归），从而彻底移除原始标签
  function unwrap(node) {
    var children = Array.prototype.slice.call(node.childNodes);
    children.forEach(function (child) {
      if (child.nodeType === 1) {
        var text = doc.createTextNode(child.textContent);
        node.replaceChild(text, child);
      } else if (child.nodeType === 3) {
        var v = child.nodeValue.replace(/</g, "&lt;").replace(/>/g, "&gt;");
        if (v !== child.nodeValue) child.nodeValue = v;
      }
    });
  }
  // 先处理一层：marked 输出的合法标签要保留，只清除「源码里的原始 HTML」。
  // 做法：marked 渲染前已把原始 HTML 转义，这里只需清理残留的危险属性。
  var removeTags = "script,style,iframe,object,embed,link,meta,base,form,input,button,textarea,select,option";
  Array.prototype.forEach.call(doc.querySelectorAll(removeTags), function (el) { el.remove(); });
  Array.prototype.forEach.call(doc.querySelectorAll("*"), function (el) {
    Array.prototype.slice.call(el.attributes).forEach(function (attr) {
      var name = attr.name.toLowerCase();
      var value = String(attr.value).replace(/[\u0000-\u0020]/g, "").toLowerCase();
      if (/^on/.test(name) || name === "srcdoc" || name === "formaction") {
        el.removeAttribute(attr.name);
        return;
      }
      if ((name === "href" || name === "src" || name === "xlink:href") && /^(javascript|vbscript):/.test(value)) {
        el.removeAttribute(attr.name);
        return;
      }
      if (name === "style" && /expression\(|url\s*\(/i.test(value)) el.removeAttribute(attr.name);
    });
  });
  return doc.body.innerHTML;
}

// 折叠框标题点击展开/收起（全局事件委托，只注册一次）
if (typeof document !== "undefined" && !window._mdFoldBound) {
  window._mdFoldBound = true;
  document.addEventListener("click", function (e) {
    var title = e.target && e.target.closest ? e.target.closest(".md-box-title") : null;
    if (!title) return;
    var box = title.parentElement;
    if (box && box.classList.contains("md-box")) box.classList.toggle("open");
  });
}

// 转义源码中的原始 HTML 标签（在 marked 之前调用），使其作为纯文本显示
function escapeRawHTML(s) {
  return s.replace(/<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g, function (m) {
    return m.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  });
}

function renderMD(text) {
  var raw = String(text == null ? "" : text);
  var store = { blocks: [], containers: [], tables: [], cute: [] };

  // 1) 公式抽占位符
  var formulas = [];
  var t = extractFormulas(raw, formulas);

  // 2) 受保护块抽占位符（代码块 / 洛谷容器 / cute-table 指令）
  t = extractProtected(t, store);

  // 3) 原始 HTML 转义为文本（洛谷风格：不解析 HTML）
  t = escapeRawHTML(t);

  // 4) 任务列表标记抽占位符
  var tasks = [];
  t = extractTasks(t, tasks);

  // 5) 粗斜体保护
  t = t.replace(/\*\*\*([^*]+?)\*\*\*/g, "<strong><em>$1</em></strong>");

  // 6) 下标保护：先保护删除线 ~~...~~，再处理单 ~ 下标
  var dels = [];
  t = t.replace(/~~([^~\n]+?)~~/g, function (m, inner) {
    var token = _token("MDDELTOKEN");
    dels.push({ token: token, inner: inner });
    return token;
  });
  t = renderSubs(t);

  // 7) cute-table 标记记录 + 表格合并处理（marked 之前抽成占位符）
  store.cuteCount = store.cute.length;
  t = renderTables(t, store);

  // 8) 交给 marked 渲染整段文本
  var html = t;
  if (window.marked && marked.parse) {
    try { html = marked.parse(t); } catch (e) { html = t; }
  }

  // 8.5) 块级 token 独占一行时 marked 会用 <p> 包裹，导致 <p><div>/<p><pre> 无效嵌套。
  // 这些 token 还原后本身是块级元素，这里提前剥掉多余 <p>。
  html = html.replace(/<p>\s*((?:MDBLOCKTOKEN|MDCONTAINERTOKEN|MDTABLETOKEN|MDCUTETOKEN)\d+END)\s*<\/p>/g, "$1");

  // 9) 清洗：移除危险标签与属性（此时标记/公式仍是 token，不受影响）
  var out = sanitizeNoHTML(html);

  // 10) 还原各类占位符
  out = restoreFormulas(out, formulas);
  out = out.replace(/MDDELTOKEN\d+END/g, function (token) {
    var d = null;
    for (var i = 0; i < dels.length; i++) if (dels[i].token === token) { d = dels[i]; break; }
    return d ? "<del>" + esc(d.inner) + "</del>" : "";
  });
  out = restoreTasks(out, tasks);
  out = restoreContainers(out, store.containers, formulas);
  out = restoreBlocks(out, store.blocks);
  out = out.replace(/MDTABLETOKEN\d+END/g, function (token) {
    var x = null;
    for (var i = 0; i < store.tables.length; i++) if (store.tables[i].token === token) { x = store.tables[i]; break; }
    // 表格在步骤 7 就被抽成占位符，单元格里的公式 token 没经过步骤 10 的还原，
    // 返回前必须再还原一次，否则会显示成 KATEXMDTOKEN…END 字面量。
    return x ? restoreFormulas(x.html, formulas) : "";
  });
  // cute-table 标记移除（表格 class 已在 renderTables 中根据 cuteCount 添加）
  out = out.replace(/MDCUTETOKEN\d+END/g, "");

  return out;
}

// 抽取任务列表标记：- [ ] / - [x] / - [/]（[/] 为扩展：部分完成）
function extractTasks(s, tasks) {
  return s.replace(/(^[\t ]*(?:[-*+]|\d+\.)[\t ]+)\[([ xX/])\](?=[\t ]|$)/gm,
    function (m, prefix, mark) {
      var token = _token("MDTASKTOKEN");
      tasks.push({ token: token, mark: mark });
      return prefix + token;
    });
}

function restoreTasks(html, tasks) {
  if (!tasks.length) return html;
  return html.replace(/MDTASKTOKEN\d+END/g, function (token) {
    var found = null;
    for (var i = 0; i < tasks.length; i++) if (tasks[i].token === token) { found = tasks[i]; break; }
    if (!found) return "";
    var cls = found.mark === " " ? "todo" : (found.mark === "/" ? "partial" : "done");
    return '<span class="md-task md-task-' + cls + '" aria-hidden="true"></span>';
  });
}

// 抽取行内 $...$ 与块 $$...$$；转义的 \$ 保持字面美元符号
function extractFormulas(s, formulas) {
  var out = "";
  var i = 0;
  while (i < s.length) {
    if (s.charAt(i) === "\\" && s.charAt(i + 1) === "$") { out += "$"; i += 2; continue; }
    if (s.substr(i, 2) === "$$") {
      var end = s.indexOf("$$", i + 2);
      if (end > i + 2) {
        var token = _token("KATEXMDTOKEN");
        formulas.push({ token: token, src: s.slice(i + 2, end), display: true });
        out += token;
        i = end + 2;
        continue;
      }
    }
    if (s.charAt(i) === "$") {
      var j = i + 1;
      while (j < s.length && s.charAt(j) !== "\n") {
        if (s.charAt(j) === "\\") { j += 2; continue; }
        if (s.charAt(j) === "$" && j > i + 1) break;
        j++;
      }
      if (j < s.length && s.charAt(j) === "$") {
        var token2 = _token("KATEXMDTOKEN");
        formulas.push({ token: token2, src: s.slice(i + 1, j), display: false });
        out += token2;
        i = j + 1;
        continue;
      }
    }
    out += s.charAt(i);
    i++;
  }
  return out;
}

function escapeHTML(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function esc(s) { return escapeHTML(s); }

function restoreFormulas(html, formulas) {
  if (!formulas.length) return html;
  return html.replace(/KATEXMDTOKEN\d+END/g, function (token) {
    var f = null;
    for (var i = 0; i < formulas.length; i++) if (formulas[i].token === token) { f = formulas[i]; break; }
    if (!f) return "";
    if (window.katex && katex.renderToString) {
      try {
        return katex.renderToString(f.src, {
          displayMode: f.display,
          throwOnError: false,
          strict: false
        });
      } catch (e) {}
    }
    var dollar = f.display ? "$$" : "$";
    return dollar + escapeHTML(f.src) + dollar;
  });
}

// MediaWiki 风格下标：~x~ → <sub>x</sub>（支持嵌套，回溯解析）
function renderSubs(s) {
  var pos = [];
  for (var i = 0; i < s.length; i++) if (s.charAt(i) === "~") pos.push(i);
  if (pos.length === 0 || pos.length > 30) return s;
  var acts = [];
  var actions = null;
  function solve(idx, stack) {
    if (actions) return;
    if (idx === pos.length) {
      if (stack.length === 0) actions = acts.slice();
      return;
    }
    if (stack.length > 0) {
      var inner = s.slice(stack[stack.length - 1] + 1, pos[idx]).replace(/~/g, "");
      if (inner.length > 0) {
        acts.push(0);
        solve(idx + 1, stack.slice(0, stack.length - 1));
        acts.pop();
        if (actions) return;
      }
    }
    acts.push(1);
    solve(idx + 1, stack.concat([pos[idx]]));
    acts.pop();
  }
  solve(0, []);
  if (!actions) return s;
  var out = "";
  var last = 0;
  for (var k = 0; k < pos.length; k++) {
    out += s.slice(last, pos[k]);
    out += actions[k] === 1 ? "<sub>" : "</sub>";
    last = pos[k] + 1;
  }
  return out + s.slice(last);
}
