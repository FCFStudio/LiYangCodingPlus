// 全站 Markdown 渲染工具（支持 $行内公式$ 与 $$块公式$$，由 KaTeX 渲染）
// 用法：页面里依次引入
//   <link rel="stylesheet" href="/vendor/katex/katex.min.css">
//   <script src="/vendor/katex/katex.min.js"></script>
//   <script src="/vendor/marked.min.js"></script>
//   <script src="/md.js"></script>
// 然后把容器 innerHTML 设为 renderMD(文本) 即可。
// 兼容旧内容：若文本本身已是 HTML 片段（含标签），仍会经过白名单清洗后再返回。

// 清洗 HTML：保留 Markdown / KaTeX 需要的标签，移除脚本与危险属性。
function sanitizeHTML(html) {
  var raw = String(html == null ? "" : html);
  if (typeof DOMParser === "undefined") {
    return raw.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, "");
  }
  var doc = new DOMParser().parseFromString(raw, "text/html");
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
      if (name === "style" && /expression\(|url\s*\(/i.test(value)) {
        el.removeAttribute(attr.name);
      }
    });
  });
  return doc.body.innerHTML;
}

function renderMD(text) {
  var raw = String(text == null ? "" : text);
  // 先把 $...$ / $$...$$ 抽成占位符：公式里的 ~ 下标、* 乘法、< > 不会
  // 被后面的 Markdown 预处理破坏或误判成 HTML 标签。
  var formulas = [];
  var t = extractFormulas(raw, formulas);
  // 已包含 HTML 标签 → 按旧内容处理；但仍解析 ``` 代码块（先抽成占位符，
  // 清洗 HTML 后再还原成 <pre><code>，避免代码块被当普通文本显示）
  if (/<[a-z][^>]*>/i.test(t)) {
    var blocks = [];
    var withTokens = t.replace(/```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g, function (m, lang, code) {
      var i = blocks.length;
      blocks.push({ lang: lang, code: code });
      return "MDBLOCKTOKEN" + i + "END";
    });
    var html = restoreFormulas(sanitizeHTML(withTokens), formulas);
    html = html.replace(/MDBLOCKTOKEN(\d+)END/g, function (_, n) {
      var b = blocks[Number(n)];
      if (!b) return "";
      var cls = b.lang ? ' class="language-' + b.lang.replace(/[^a-zA-Z0-9_-]/g, "") + '"' : "";
      return "<pre><code" + cls + ">" + escapeFormulaText(b.code) + "</code></pre>";
    });
    return html;
  }
  // 乘法星号保护：紧跟在数字/小数点后面的 * 是数学符号不是 Markdown 标记，
  // 转成 HTML 实体，防止被误解析成斜体（如 1*2*3*...*n、**1*2*3*...*n**）
  t = t.replace(/([\d.])\*(?=[\d.a-z])/gi, "$1&#42;");
  // 粗斜体保护：***x*** 直接转 <strong><em>x</em></strong>，
  // 绕过 CommonMark 对标点边界的限制（如 为***(L,R)*** 中文后接括号时 marked 无法开启）
  t = t.replace(/\*\*\*([^*]+?)\*\*\*/g, "<strong><em>$1</em></strong>");
  // 下标保护：先把 ~x~ 转成 <sub>x</sub>（支持嵌套，如 t~i,m~i~~），
  // 避免连续的 ~ 被 marked 误判成 GFM 删除线（~~…~~）
  t = renderSubs(t);
  // 纯 Markdown → 交给 marked 渲染
  var html = t;
  if (window.marked && marked.parse) {
    try { html = marked.parse(t); } catch (e) { html = t; }
  }
  // 最后把公式还原成 KaTeX 渲染结果（KaTeX 未加载时原样显示 $...$）
  return restoreFormulas(sanitizeHTML(html), formulas);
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
        var di = formulas.length;
        formulas.push({ src: s.slice(i + 2, end), display: true });
        out += "KATEXMDTOKEN" + di + "END";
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
        var ii = formulas.length;
        formulas.push({ src: s.slice(i + 1, j), display: false });
        out += "KATEXMDTOKEN" + ii + "END";
        i = j + 1;
        continue;
      }
    }
    out += s.charAt(i);
    i++;
  }
  return out;
}

function escapeFormulaText(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function restoreFormulas(html, formulas) {
  if (!formulas.length) return html;
  return html.replace(/KATEXMDTOKEN(\d+)END/g, function (_, n) {
    var f = formulas[Number(n)];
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
    return dollar + escapeFormulaText(f.src) + dollar;
  });
}

// MediaWiki 风格下标：~x~ → <sub>x</sub>
// 波浪号配对用回溯解析：每个 ~ 作为开层或闭层，要求全部消耗、
// 结尾无未闭合层、每层内容非空；无解时原样保留（孤立 ~ 不误伤）。
// 优先闭层 → 相邻下标（a~1~,b~2~）各自独立不跨界；闭层走不通再回溯开层 →
// 嵌套写法（t~i,m~i~~）也能正确解析为 t<sub>i,m<sub>i</sub></sub>。
function renderSubs(s) {
  var pos = [];
  for (var i = 0; i < s.length; i++) if (s.charAt(i) === "~") pos.push(i);
  // 波浪太多时回溯代价过高，直接不处理（正常题面到不了这个量级）
  if (pos.length === 0 || pos.length > 30) return s;

  var acts = [];       // 每个波浪的分工：1=开层 0=闭层
  var actions = null;  // 第一个可行解
  function solve(idx, stack) {
    if (actions) return;
    if (idx === pos.length) {
      if (stack.length === 0) actions = acts.slice();
      return;
    }
    // 优先闭层：内容（去掉内部波浪后）非空才允许
    if (stack.length > 0) {
      var inner = s.slice(stack[stack.length - 1] + 1, pos[idx]).replace(/~/g, "");
      if (inner.length > 0) {
        acts.push(0);
        solve(idx + 1, stack.slice(0, stack.length - 1));
        acts.pop();
        if (actions) return;
      }
    }
    // 闭层走不通 → 作为新的开层
    acts.push(1);
    solve(idx + 1, stack.concat([pos[idx]]));
    acts.pop();
  }
  solve(0, []);
  if (!actions) return s;

  // 按解析结果重建：文本与 <sub>/</sub> 交替输出，天然形成嵌套
  var out = "";
  var last = 0;
  for (var k = 0; k < pos.length; k++) {
    out += s.slice(last, pos[k]);
    out += actions[k] === 1 ? "<sub>" : "</sub>";
    last = pos[k] + 1;
  }
  return out + s.slice(last);
}
