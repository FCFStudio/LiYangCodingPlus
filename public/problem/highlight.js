// 题解代码自动高亮 + 行号生成（所有问题页共用）
// 配色对应 VSCode 默认 Dark+ 主题，语法分类：注释 / 字符串 / 预处理 / 控制流关键字 /
// 类型关键字 / 常量 / 标准库类型 / 标准库对象 / 函数名 / 数字
// 页面需要包含：
//   1. <script type="text/plain" id="solutionSource">纯文本C++代码</script>
//   2. <pre class="gutter" id="solutionGutter"></pre> 与 <pre id="solutionCode"></pre>
//   3. 页面底部引入 <script src="highlight.js"></script>

// 控制流 / 表达式关键字 → VSCode 紫色 #C586C0
var CPP_CONTROL = "return|if|else|for|while|do|break|continue|switch|case|default|goto|using|namespace|new|delete|sizeof|throw|try|catch|co_return|co_await";
// 类型 / 声明关键字 → VSCode 蓝色 #569CD6
var CPP_TYPES = "int|long|double|float|char|bool|void|signed|unsigned|short|const|static|struct|class|enum|typedef|template|typename|public|private|protected|virtual|inline|explicit|auto|register|volatile|extern|mutable|friend|operator|constexpr|noexcept|decltype";
// 语言常量 → VSCode 蓝色 #569CD6
var CPP_CONST = "true|false|nullptr|NULL";
// 常见标准库类型 → VSCode 青绿 #4EC9B0
var CPP_STD_TYPES = "string|wstring|vector|map|set|pair|queue|stack|deque|list|unordered_map|unordered_set|priority_queue|multimap|multiset|bitset|array|tuple|optional|variant|size_t|ptrdiff_t";
// 常见标准库对象 → VSCode 浅蓝 #9CDCFE
var CPP_STD_OBJ = "cin|cout|cerr|clog|endl|stdin|stdout|stderr";

function highlightCpp(code) {
  // 先转义 HTML，再做分词上色
  var esc = code.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  var re = new RegExp(
    "(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)" +              // 1 注释
    "|(\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')" +    // 2 字符串/字符
    "|(^[ \\t]*#[^\\n]*)" +                                  // 3 预处理行
    "|\\b(" + CPP_CONTROL + ")\\b" +                         // 4 控制流关键字
    "|\\b(" + CPP_TYPES + ")\\b" +                           // 5 类型关键字
    "|\\b(" + CPP_CONST + ")\\b" +                           // 6 常量
    "|\\b(" + CPP_STD_TYPES + ")\\b" +                       // 7 标准库类型
    "|\\b(" + CPP_STD_OBJ + ")\\b" +                         // 8 标准库对象
    "|\\b([a-zA-Z_]\\w*)(?=\\s*\\()" +                       // 9 函数名（标识符后接左括号）
    "|\\b(\\d+(?:\\.\\d+)?[uUlLfF]*)\\b",                    // 10 数字
    "gm");
  return esc.replace(re, function (m, com, str, pre, ctl, type, constant, stdType, stdObj, fn, num) {
    if (com) return '<span class="c">' + com + '</span>';
    if (str) return '<span class="s">' + str + '</span>';
    if (pre) return '<span class="p">' + pre + '</span>';
    if (ctl) return '<span class="k">' + ctl + '</span>';
    if (type) return '<span class="t">' + type + '</span>';
    if (constant) return '<span class="const">' + constant + '</span>';
    if (stdType) return '<span class="ty">' + stdType + '</span>';
    if (stdObj) return '<span class="obj">' + stdObj + '</span>';
    if (fn) return '<span class="f">' + fn + '</span>';
    if (num) return '<span class="n">' + num + '</span>';
    return m;
  });
}

// 只还原 HTML 实体（不解析标签）：数据库里存成 &lt; 的代码显示时转回 <
// &amp; 放最后，保证 "&amp;lt;" 还原为字面 "&lt;" 而不是 "<"
var HTML_ENTITIES = [
  [/&lt;/g, "<"],
  [/&gt;/g, ">"],
  [/&quot;/g, '"'],
  [/&#39;/g, "'"],
  [/&nbsp;/g, " "],
  [/&amp;/g, "&"]
];

function unescapeEntities(s) {
  HTML_ENTITIES.forEach(function (p) { s = s.replace(p[0], p[1]); });
  return s;
}

// ===== 多语言支持 =====
// 语言键归一化：兼容 cpp / c++ / C++ / cxx / py / 显示名等写法
function normalizeLanguage(language) {
  var s = String(language == null ? "" : language).toLowerCase().replace(/[^a-z0-9+#]/g, "");
  if (s === "c++" || s === "cpp" || s === "cxx" || s === "cc" || s === "cplusplus") return "cpp";
  if (s === "c") return "c";
  if (s === "python" || s === "py") return "python";
  if (s === "java") return "java";
  return "cpp";
}

// java / python 关键字集合（C / C++ 直接复用上面的 highlightCpp）
// 分组沿用既有 CSS class 语义：k 控制流 / t 类型 / const 常量 / ty 库类型 / obj 库对象
var LANG_KEYWORDS = {
  java: {
    control: "return|if|else|for|while|do|break|continue|switch|case|default|try|catch|finally|throw|throws|new|instanceof|this|super|import|package",
    types: "class|interface|extends|implements|abstract|final|static|public|private|protected|void|int|long|double|float|char|boolean|byte|short|enum|synchronized|volatile|transient|native",
    constant: "true|false|null",
    stdTypes: "String|Integer|Long|Double|Float|Boolean|Character|Object|Math|List|Map|Set|ArrayList|HashMap|HashSet|StringBuilder|StringBuffer|System",
    stdObj: "out|in|err",
    commentStyle: "slash",   // // 与 /* */
    triple: false,
    preproc: false
  },
  python: {
    control: "def|class|import|from|return|if|elif|else|for|while|in|not|and|or|lambda|try|except|finally|with|as|yield|pass|break|continue|global|nonlocal|assert|del|raise|is",
    types: "",
    constant: "None|True|False|self",
    stdTypes: "int|float|str|bool|list|dict|set|tuple|bytes|object",
    stdObj: "print|len|range|enumerate|zip|map|filter|sum|min|max|sorted|open|input|isinstance|type|super",
    commentStyle: "hash",    // #
    triple: true,            // 支持三引号字符串
    preproc: false
  }
};

// 按关键字配置做分词上色（java / python 走这里）
function highlightGeneric(code, cfg) {
  var esc = String(code == null ? "" : code)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  var alts = [];
  var kinds = [];
  var dq = "\"(?:\\\\.|[^\"\\\\])*\"";
  var sq = "'(?:\\\\.|[^'\\\\])*'";

  // 1 注释：python 用 #，java 用 // 与 /* */
  if (cfg.commentStyle === "hash") alts.push("#[^\\n]*");
  else alts.push("(?:\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)");
  kinds.push("c");

  // 2 字符串：单双引号，python 额外支持三引号
  if (cfg.triple) alts.push("(?:\"\"\"[\\s\\S]*?\"\"\"|'''[\\s\\S]*?'''|" + dq + "|" + sq + ")");
  else alts.push("(?:" + dq + "|" + sq + ")");
  kinds.push("s");

  // 3 关键字 / 常量 / 库类型 / 库对象（预处理行仅 C/C++ 有）
  if (cfg.preproc) { alts.push("^[ \\t]*#[^\\n]*"); kinds.push("p"); }
  [["control", "k"], ["types", "t"], ["constant", "const"], ["stdTypes", "ty"], ["stdObj", "obj"]]
    .forEach(function (pair) {
      if (cfg[pair[0]]) { alts.push("\\b(?:" + cfg[pair[0]] + ")\\b"); kinds.push(pair[1]); }
    });

  // 4 函数名与数字，与 highlightCpp 一致
  alts.push("\\b[a-zA-Z_]\\w*(?=\\s*\\()"); kinds.push("f");
  alts.push("\\b\\d+(?:\\.\\d+)?[uUlLfF]*\\b"); kinds.push("n");

  var re = new RegExp(alts.map(function (a) { return "(" + a + ")"; }).join("|"), "gm");
  return esc.replace(re, function () {
    for (var i = 0; i < kinds.length; i++) {
      if (arguments[i + 1]) return '<span class="' + kinds[i] + '">' + arguments[i + 1] + '</span>';
    }
    return arguments[0];
  });
}

// 通用入口：cpp / c 复用 highlightCpp（保证原 C++ 高亮输出不变），java / python 走通用分词
function highlightByLanguage(code, language) {
  var lang = normalizeLanguage(language);
  if (lang === "cpp" || lang === "c") return highlightCpp(code);
  return highlightGeneric(code, LANG_KEYWORDS[lang] || LANG_KEYWORDS.python);
}

// 无参调用：读取 #solutionSource 并按 cpp 高亮（后台预览页 admin/problems/index.html 依赖此行为）
// 传参调用：renderSolution(code, language) 使用传入的代码与语言键
function renderSolution(code, language) {
  var hasCode = typeof code === "string";
  var src = hasCode ? code : "";
  if (!hasCode) {
    var sourceEl = document.getElementById("solutionSource");
    src = sourceEl ? sourceEl.textContent : "";
  }
  var lang = language != null ? language : "cpp";
  var text = String(src).replace(/\s+$/, "\n");
  // 实体还原后再交给高亮函数内部的转义，浏览器最终显示原始字符
  var highlighted = highlightByLanguage(unescapeEntities(text), lang);

  var codeEl = document.getElementById("solutionCode");
  if (codeEl) codeEl.innerHTML = highlighted;
  var gutterEl = document.getElementById("solutionGutter");
  if (gutterEl) {
    var count = text.replace(/\n$/, "").split("\n").length;
    var nums = [];
    for (var i = 1; i <= count; i++) nums.push(i);
    gutterEl.textContent = nums.join("\n");
  }
}

// 显式暴露给页面调用（普通脚本里的顶层函数本身也是全局，这里再明确挂到 window）
window.highlightCpp = highlightCpp;
window.highlightByLanguage = highlightByLanguage;
window.normalizeLanguage = normalizeLanguage;
window.renderSolution = renderSolution;

// DOMContentLoaded 无参自动渲染：事件对象会作为 code 传入，非字符串时自动回退读取 #solutionSource
document.addEventListener("DOMContentLoaded", renderSolution);
