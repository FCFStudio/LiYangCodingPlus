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

function renderSolution() {
  var src = document.getElementById("solutionSource").textContent.replace(/\s+$/, "\n");
  // 实体还原后仍走 highlightCpp 内部的转义，浏览器最终显示原始字符
  document.getElementById("solutionCode").innerHTML = highlightCpp(unescapeEntities(src));
  var count = src.replace(/\n$/, "").split("\n").length;
  var nums = [];
  for (var i = 1; i <= count; i++) nums.push(i);
  document.getElementById("solutionGutter").textContent = nums.join("\n");
}

document.addEventListener("DOMContentLoaded", renderSolution);
