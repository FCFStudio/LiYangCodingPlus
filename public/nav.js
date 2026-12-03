// 励洋辅助站 - 全站公共导航栏
// 用法：在页面原导航栏位置放置：
//   <div id="siteNav"></div>
//   <script src="/nav.js"></script>
// 站内链接全部使用绝对路径（站点部署在域名根目录），任何页面都能正确跳转。
// 导航栏样式在 common.css 中；修改导航栏内容只改本文件即可。

(function () {
  // FontAwesome 图标样式：题目页已引入，其他页面按需注入
  if (!document.querySelector('link[href*="fontawesome"]')) {
    var faLink = document.createElement("link");
    faLink.rel = "stylesheet";
    faLink.href = "https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.7.2/css/all.min.css";
    document.head.appendChild(faLink);
  }

  // 主题初始化：本地选择优先，否则跟随系统偏好
  // 内部值：light=亮色，dark=夜间（旧版深色），deep=新增深色
  var THEME_KEY = "liyang-theme";
  var THEME_LABELS = { light: "亮色模式", dark: "夜间模式", deep: "深色模式" };
  var THEME_ICONS = { light: "fa-solid fa-sun", dark: "fa-solid fa-moon", deep: "fa-solid fa-cloud-moon" };
  var savedTheme = null;
  try { savedTheme = localStorage.getItem(THEME_KEY); } catch (e) {}
  var systemDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  var initialTheme;
  if (savedTheme === "light" || savedTheme === "dark" || savedTheme === "deep") initialTheme = savedTheme;
  else if (savedTheme === "night") initialTheme = "dark";
  else initialTheme = systemDark ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", initialTheme);

  // ===== 本地数据：最近访问 / 题目收藏 =====
  var RECENT_KEY = "liyang-recent-problems";
  var FAV_KEY = "liyang-favorite-problems";
  var LOCAL_EVENT = "liyang-local-change";

  function readList(key) {
    try {
      var raw = localStorage.getItem(key);
      var val = raw ? JSON.parse(raw) : null;
      return Array.isArray(val) ? val : [];
    } catch (e) {
      return [];
    }
  }

  function writeList(key, list) {
    try { localStorage.setItem(key, JSON.stringify(list)); } catch (e) {}
    document.dispatchEvent(new CustomEvent(LOCAL_EVENT, { detail: { key: key } }));
  }

  function escapeHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  window.LiYangLocal = {
    eventName: LOCAL_EVENT,
    escapeHTML: escapeHTML,
    getRecent: function () { return readList(RECENT_KEY); },
    addRecent: function (id, title) {
      var sid = String(id);
      var list = readList(RECENT_KEY).filter(function (x) { return x && x.id !== sid; });
      list.unshift({ id: sid, title: String(title || ("P" + sid)), ts: Date.now() });
      list = list.slice(0, 10);
      writeList(RECENT_KEY, list);
      return list;
    },
    removeRecent: function (id) {
      var sid = String(id);
      writeList(RECENT_KEY, readList(RECENT_KEY).filter(function (x) { return x && x.id !== sid; }));
    },
    clearRecent: function () { writeList(RECENT_KEY, []); },
    getFavorites: function () { return readList(FAV_KEY); },
    isFavorite: function (id) {
      var sid = String(id);
      return readList(FAV_KEY).some(function (x) { return x && x.id === sid; });
    },
    toggleFavorite: function (id, title) {
      var sid = String(id);
      var list = readList(FAV_KEY);
      var index = -1;
      for (var i = 0; i < list.length; i++) {
        if (list[i] && list[i].id === sid) { index = i; break; }
      }
      var added;
      if (index >= 0) {
        list.splice(index, 1);
        added = false;
      } else {
        list.unshift({ id: sid, title: String(title || ("P" + sid)), ts: Date.now() });
        added = true;
      }
      writeList(FAV_KEY, list);
      return added;
    },
    removeFavorite: function (id) {
      var sid = String(id);
      writeList(FAV_KEY, readList(FAV_KEY).filter(function (x) { return x && x.id !== sid; }));
    },
    clearFavorites: function () { writeList(FAV_KEY, []); }
  };

  // FontAwesome fa-angle-down 图标（内联 SVG，无需引入 FontAwesome 样式文件）
  var arrowSvg = '<svg viewBox="0 0 320 512" aria-hidden="true" focusable="false"><path fill="currentColor" d="M143 352.3L7 216.3c-9.4-9.4-9.4-24.6 0-33.9l22.6-22.6c9.4-9.4 24.6-9.4 33.9 0l96.4 96.4 96.4-96.4c9.4-9.4 24.6-9.4 33.9 0l22.6 22.6c9.4 9.4 9.4 24.6 0 33.9l-136 136c-9.4 9.4-24.6 9.4-33.9 0z"/></svg>';

  var html = [
    '<nav class="navbar">',
    '  <a class="logo" href="/">',
    '    <img src="https://www.liyangoj.com/tu2.png" alt="励洋">',
    '    <span>励洋辅助站</span>',
    '  </a>',
    '',
    '  <div class="nav-menus">',
    '    <!-- 下拉框一：FCF工作室 -->',
    '    <div class="dropdown">',
    '      <button class="dropdown-btn">FCF工作室 <span class="arrow">' + arrowSvg + '</span></button>',
    '      <div class="dropdown-menu">',
    '        <a href="https://fcfstudio.pages.dev" target="_blank" rel="noopener">FCF官网</a>',
    '        <a href="/about/">关于</a>',
    '        <a href="https://www.luogu.com.cn/team/127528" target="_blank" rel="noopener">我们的洛谷团队</a>',
    '      </div>',
    '    </div>',
    '',
    '    <!-- 下拉框二：站内导航 -->',
    '    <div class="dropdown">',
    '      <button class="dropdown-btn">站内导航 <span class="arrow">' + arrowSvg + '</span></button>',
    '      <div class="dropdown-menu">',
    '        <a href="/">首页</a>',
    '        <a href="/lesson" data-soon>未开放</a>',
    '        <a href="/problem">题目</a>',
    '        <a href="/user/">查询励洋用户</a>',
    '        <a href="/status/">查询提交记录</a>',
    '        <a href="https://github.com/FCFstudio/LiYangCodingPlus" target="_blank" rel="noopener">查看源代码</a>',
    '        <a href="https://github.com/FCFstudio/LiYangCodingPlus/issues" target="_blank" rel="noopener">提交Bug</a>',
    '      </div>',
    '    </div>',
    '',
    '    <!-- 下拉框三：官方站点 -->',
    '    <div class="dropdown">',
    '      <button class="dropdown-btn">官方站点 <span class="arrow">' + arrowSvg + '</span></button>',
    '      <div class="dropdown-menu">',
    '        <a href="https://liyangcode.com/" target="_blank" rel="noopener">励洋官网</a>',
    '        <a href="https://www.liyangoj.com/" target="_blank" rel="noopener">励洋OJ</a>',
    '        <a href="https://s.5aqima.com/" target="_blank" rel="noopener">励洋学习平台</a>',
    '        <a href="https://www.luogu.com.cn/team/59785" target="_blank" rel="noopener">励洋编程洛谷</a>',
    '      </div>',
    '    </div>',
    '',
    '    <!-- 下拉框四：本地设置 -->',
    '    <div class="dropdown">',
    '      <button class="dropdown-btn">本地设置 <span class="arrow">' + arrowSvg + '</span></button>',
    '      <div class="dropdown-menu local-menu">',
    '        <div class="local-group-title">最近访问</div>',
    '        <div id="navRecent"></div>',
    '        <div class="local-group-title">我的收藏</div>',
    '        <div id="navFavorites"></div>',
    '        <a href="/local/">管理本地数据</a>',
    '      </div>',
    '    </div>',
    '',
    '    <!-- 主题模式选择：亮色 / 夜间 / 深色 -->',
    '    <div class="dropdown theme-dropdown">',
    '      <button type="button" class="theme-toggle" id="themeToggle" aria-label="选择主题模式" title="选择主题模式" aria-haspopup="true">',
    '        <i class="fa-solid fa-sun" aria-hidden="true"></i>',
    '      </button>',
    '      <div class="dropdown-menu theme-menu">',
    '        <button type="button" class="theme-option" data-theme-value="light"><i class="fa-solid fa-sun" aria-hidden="true"></i><span>亮色模式</span></button>',
    '        <button type="button" class="theme-option" data-theme-value="dark"><i class="fa-solid fa-moon" aria-hidden="true"></i><span>夜间模式</span></button>',
    '        <button type="button" class="theme-option" data-theme-value="deep"><i class="fa-solid fa-cloud-moon" aria-hidden="true"></i><span>深色模式</span></button>',
    '      </div>',
    '    </div>',
    '  </div>',
    '</nav>'
  ].join("\n");

  // ===== 全站顶部提示：暂未开放 =====
  // 供导航栏 data-soon 项和首页灰色课程按钮调用；重复点击会重置计时。
  var noticeTimer = null;
  window.showSoonNotice = function () {
    var notice = document.getElementById("soonNotice");
    if (!notice) {
      notice = document.createElement("div");
      notice.id = "soonNotice";
      notice.className = "soon-notice";
      notice.setAttribute("role", "status");
      notice.textContent = "该功能暂未开放，看看别的吧！";
      document.body.appendChild(notice);
    }
    notice.classList.add("show");
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(function () { notice.classList.remove("show"); }, 2500);
  };

  var holder = document.getElementById("siteNav");
  if (holder) {
    holder.outerHTML = html;
  } else {
    document.body.insertAdjacentHTML("afterbegin", html);
  }

  // ===== 本地设置下拉框：最近访问 / 收藏题目 =====
  function renderLocalMenu() {
    var recentBox = document.getElementById("navRecent");
    var favBox = document.getElementById("navFavorites");
    if (!recentBox || !favBox || !window.LiYangLocal) return;

    var esc = window.LiYangLocal.escapeHTML;
    function rows(list) {
      if (!list.length) return '<span class="local-empty">暂无记录</span>';
      return list.slice(0, 5).map(function (x) {
        var title = esc(x.title);
        return '<a href="/problem/' + encodeURIComponent(x.id) + '" title="' + title + '">P' + esc(x.id) + ' ' + title + '</a>';
      }).join("");
    }

    recentBox.innerHTML = rows(window.LiYangLocal.getRecent());
    favBox.innerHTML = rows(window.LiYangLocal.getFavorites());
  }

  renderLocalMenu();
  document.addEventListener(LOCAL_EVENT, renderLocalMenu);
  window.addEventListener("storage", function (e) {
    if (e.key === RECENT_KEY || e.key === FAV_KEY) renderLocalMenu();
  });

  // ===== 亮色 / 夜间 / 深色模式选择 =====
  var themeBtn = document.getElementById("themeToggle");
  var themeMenu = document.querySelector(".theme-menu");

  function updateThemeButton(theme) {
    if (!themeBtn) return;
    var label = THEME_LABELS[theme] || THEME_LABELS.light;
    var icon = themeBtn.querySelector("i");
    if (icon) icon.className = THEME_ICONS[theme] || THEME_ICONS.light;
    themeBtn.setAttribute("aria-label", "当前" + label + "，选择主题模式");
    themeBtn.title = "当前" + label + "，点击选择主题模式";

    Array.prototype.forEach.call(document.querySelectorAll(".theme-option"), function (opt) {
      var on = opt.getAttribute("data-theme-value") === theme;
      opt.classList.toggle("active", on);
      if (on) opt.setAttribute("aria-current", "true");
      else opt.removeAttribute("aria-current");
    });
  }

  function applyTheme(theme, persist) {
    document.documentElement.classList.add("theme-transition");
    document.documentElement.setAttribute("data-theme", theme);
    updateThemeButton(theme);
    if (persist) {
      try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
    }
    setTimeout(function () { document.documentElement.classList.remove("theme-transition"); }, 300);
  }

  updateThemeButton(initialTheme);
  if (themeMenu) {
    themeMenu.addEventListener("click", function (e) {
      var opt = e.target.closest(".theme-option");
      if (!opt) return;
      applyTheme(opt.getAttribute("data-theme-value"), true);
    });
  }

  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    var onSystemChange = function (e) {
      var stored = null;
      try { stored = localStorage.getItem(THEME_KEY); } catch (err) {}
      if (!stored) applyTheme(e.matches ? "dark" : "light", false);
    };
    if (mq.addEventListener) mq.addEventListener("change", onSystemChange);
    else if (mq.addListener) mq.addListener(onSystemChange);
  }

  // 暂未开放的入口：阻止跳转，弹出顶部提示
  document.addEventListener("click", function (e) {
    var soon = e.target.closest("[data-soon]");
    if (!soon) return;
    e.preventDefault();
    window.showSoonNotice();
  });

  // 双击按钮时阻止浏览器默认选词/放大行为（与 CSS 的 user-select:none 双重保险）
  document.addEventListener("dblclick", function (e) {
    var btn = e.target.closest("button, [role='button'], .quick-links a, .dropdown-btn, .ms-btn, .handout-btn, .solution-btn, .copy-btn, .err-actions a");
    if (!btn) return;
    e.preventDefault();
  });

  // ===== 全站按钮扁平波纹 =====
  // 按下（mousedown）时在点击位置生成一个半透明圆，扩散淡出后移除。
  // 样式（.ripple-host / .ripple）在 common.css。列表行、下拉菜单项不是按钮，不触发。
  document.addEventListener("mousedown", function (e) {
    var el = e.target.closest("button, .quick-links a, .handout-btn, .err-actions a");
    if (!el) return;

    var prevPosition = el.style.position;
    var prevOverflow = el.style.overflow;
    var r = el.getBoundingClientRect();
    var size = Math.max(r.width, r.height) * 2;
    var ripple = document.createElement("span");
    ripple.className = "ripple";
    // 关键样式内联：即使 common.css 被缓存成旧版，ripple 也不会变成 flex 子项撑开按钮
    ripple.style.position = "absolute";
    ripple.style.pointerEvents = "none";
    ripple.style.borderRadius = "50%";
    ripple.style.background = "rgba(0, 0, 0, 0.12)";
    ripple.style.transform = "scale(0)";
    ripple.style.opacity = "1";
    ripple.style.width = size + "px";
    ripple.style.height = size + "px";
    ripple.style.left = (e.clientX - r.left - size / 2) + "px";
    ripple.style.top = (e.clientY - r.top - size / 2) + "px";

    el.style.position = "relative";
    el.style.overflow = "hidden";
    el.classList.add("ripple-host");
    el.appendChild(ripple);

    function cleanup() {
      if (ripple.parentNode) ripple.parentNode.removeChild(ripple);
      el.classList.remove("ripple-host");
      el.style.position = prevPosition;
      el.style.overflow = prevOverflow;
    }

    ripple.addEventListener("animationend", cleanup);
    setTimeout(cleanup, 600);
  });
})();
