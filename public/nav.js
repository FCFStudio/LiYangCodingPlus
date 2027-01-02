// 励洋辅助站 - 全站公共导航栏
// 用法：在页面原导航栏位置放置：
//   <div id="siteNav"></div>
//   <script src="/nav.js"></script>
// 站内链接全部使用绝对路径（站点部署在域名根目录），任何页面都能正确跳转。
// 导航栏样式在 common.css 中；修改导航栏内容只改本文件即可。

(function () {
  // FontAwesome 图标样式：问题页已引入，其他页面按需注入
  if (!document.querySelector('link[href*="fontawesome"]')) {
    var faLink = document.createElement("link");
    faLink.rel = "stylesheet";
    faLink.href = "https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.7.2/css/all.min.css";
    document.head.appendChild(faLink);
  }

  // 主题初始化：light=亮色，dark=夜间，deep=深色，auto-time=按时间，system=跟随系统
  var THEME_KEY = "liyang-theme";
  var THEME_VALUES = ["light", "dark", "deep", "auto-time", "system"];
  var THEME_LABELS = {
    light: "亮色模式",
    dark: "夜间模式",
    deep: "深色模式",
    "auto-time": "按照当前时间调整",
    system: "跟随系统"
  };


  function systemPrefersDark() {
    return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  }

  function themeByTime(date) {
    var minutes = date.getHours() * 60 + date.getMinutes();
    if (minutes >= 360 && minutes <= 1080) return "light";   // 06:00-18:00
    if (minutes >= 1081 && minutes <= 1260) return "deep";   // 18:01-21:00
    return "dark";                                            // 21:01-05:59
  }

  function resolveTheme(pref) {
    if (pref === "light" || pref === "dark" || pref === "deep") return pref;
    if (pref === "auto-time") return themeByTime(new Date());
    return systemPrefersDark() ? "dark" : "light";
  }

  function readThemePreference() {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    if (saved === "night") return "dark";
    if (THEME_VALUES.indexOf(saved) !== -1) return saved;
    return "system";
  }

  var themePreference = readThemePreference();
  var initialTheme = resolveTheme(themePreference);
  document.documentElement.setAttribute("data-theme", initialTheme);

  // 页面风格初始化：classic=经典风，ai=AI风，brutalism=新粗野主义（原「扁平风」重命名），
  // swiss=瑞士风格，accessible=无障碍伦理，flat-design=扁平设计，brutalism2=新粗野2.0。
  // 风格只改圆角/阴影/边框/背景等视觉语言，随 data-theme 自动适配；主题色由 data-color 单独切换（默认橙色）。
  var STYLE_KEY = "liyang-style";
  var STYLE_VALUES = ["classic", "ai", "brutalism", "swiss", "accessible", "flat-design", "brutalism2"];
  var STYLE_LABELS = {
    classic: "经典风",
    ai: "AI风",
    brutalism: "新粗野主义",
    swiss: "瑞士风格",
    accessible: "无障碍伦理",
    "flat-design": "扁平设计",
    brutalism2: "新粗野2.0"
  };

  function readStylePreference() {
    var saved = null;
    try { saved = localStorage.getItem(STYLE_KEY); } catch (e) {}
    // 旧「扁平风」(flat) 已重命名为「新粗野主义」(brutalism)，迁移老用户偏好
    if (saved === "flat") return "brutalism";
    if (STYLE_VALUES.indexOf(saved) !== -1) return saved;
    return "classic";
  }

  var stylePreference = readStylePreference();
  document.documentElement.setAttribute("data-style", stylePreference);

  // 主题色初始化：orange=橙色主题，purple=紫色主题（仅替换颜色令牌值，不改变变量名）
  var COLOR_KEY = "liyang-color";
  var COLOR_VALUES = ["orange", "purple"];
  var COLOR_LABELS = {
    orange: "橙色主题",
    purple: "紫色主题"
  };

  function readColorPreference() {
    var saved = null;
    try { saved = localStorage.getItem(COLOR_KEY); } catch (e) {}
    if (COLOR_VALUES.indexOf(saved) !== -1) return saved;
    return "orange";
  }

  var colorPreference = readColorPreference();
  document.documentElement.setAttribute("data-color", colorPreference);

  // ===== 本地数据：问题/课程 的最近访问与收藏（分开存储，不混放） =====
  var LOCAL_EVENT = "liyang-local-change";
  var LOCAL_WRONG_KEY = "liyang-wrong-problems";        // 错题本（仅问题）
  var LOCAL_UNMASTERED_KEY = "liyang-unmastered-lessons"; // 未掌握点（仅课程）
  var LOCAL_NOTE_PREFIX = "liyang-note-problem-";       // 题目笔记（每题一个 key）
  var LOCAL_TAG_PREFIX = "liyang-tags-problem-";        // 题目本地标签（每题一个 key）
  var LOCAL_LESSON_NOTE_PREFIX = "liyang-note-lesson-"; // 课程笔记（每课一个 key）
  var LOCAL_LESSON_TAG_PREFIX = "liyang-tags-lesson-";  // 课程本地标签（每课一个 key）
  var LOCAL_KINDS = {
    problem: { recent: "liyang-recent-problems", fav: "liyang-favorite-problems", prefix: "P", label: "问题" },
    lesson: { recent: "liyang-recent-lessons", fav: "liyang-favorite-lessons", prefix: "L", label: "课程" },
    post: {
      recent: "liyang-recent-posts",
      fav: "liyang-favorite-posts",
      prefix: "F",
      label: "帖子",
      href: function (id) { return "/open/user/forum/post?id=" + encodeURIComponent(id); }
    }
  };

  function configOf(kind) { return LOCAL_KINDS[kind] || LOCAL_KINDS.problem; }
  function notePrefix(kind) { return kind === "lesson" ? LOCAL_LESSON_NOTE_PREFIX : LOCAL_NOTE_PREFIX; }
  function tagPrefix(kind) { return kind === "lesson" ? LOCAL_LESSON_TAG_PREFIX : LOCAL_TAG_PREFIX; }

  // 兼容旧调用：addRecent(id, title) 等价于 addRecent("problem", id, title)
  function targetOf(kind, id, title) {
    if (kind === "problem" || kind === "lesson" || kind === "post") return { kind: kind, id: String(id), title: title };
    return { kind: "problem", id: String(kind), title: id };
  }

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

  function safeURL(value) {
    var s = String(value == null ? "" : value).trim();
    if (/^(https?:)?\/\//i.test(s)) return s;
    if (/^\/(?!\/)/.test(s)) return s;
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(s)) return "#";
    return s;
  }

  window.LiYangEscape = escapeHTML;
  window.LiYangSafeURL = safeURL;

  window.LiYangLocal = {
    eventName: LOCAL_EVENT,
    escapeHTML: escapeHTML,
    config: configOf,
    getRecent: function (kind) { return readList(configOf(kind).recent); },
    addRecent: function (kind, id, title) {
      var t = targetOf(kind, id, title);
      var cfg = configOf(t.kind);
      var list = readList(cfg.recent).filter(function (x) { return x && x.id !== t.id; });
      list.unshift({ id: t.id, title: String(t.title || (cfg.prefix + t.id)), ts: Date.now() });
      list = list.slice(0, 10);
      writeList(cfg.recent, list);
      return list;
    },
    removeRecent: function (kind, id) {
      var t = targetOf(kind, id);
      var cfg = configOf(t.kind);
      writeList(cfg.recent, readList(cfg.recent).filter(function (x) { return x && x.id !== t.id; }));
    },
    clearRecent: function (kind) { writeList(configOf(kind).recent, []); },
    getFavorites: function (kind) { return readList(configOf(kind).fav); },
    isFavorite: function (kind, id) {
      var t = targetOf(kind, id);
      return readList(configOf(t.kind).fav).some(function (x) { return x && x.id === t.id; });
    },
    toggleFavorite: function (kind, id, title) {
      var t = targetOf(kind, id, title);
      var cfg = configOf(t.kind);
      var list = readList(cfg.fav);
      var index = -1;
      for (var i = 0; i < list.length; i++) {
        if (list[i] && list[i].id === t.id) { index = i; break; }
      }
      var added;
      if (index >= 0) {
        list.splice(index, 1);
        added = false;
      } else {
        list.unshift({ id: t.id, title: String(t.title || (cfg.prefix + t.id)), ts: Date.now() });
        added = true;
      }
      writeList(cfg.fav, list);
      return added;
    },
    removeFavorite: function (kind, id) {
      var t = targetOf(kind, id);
      var cfg = configOf(t.kind);
      writeList(cfg.fav, readList(cfg.fav).filter(function (x) { return x && x.id !== t.id; }));
    },
    clearFavorites: function (kind) { writeList(configOf(kind).fav, []); },

    // 错题本（仅问题）
    getWrongs: function () { return readList(LOCAL_WRONG_KEY); },
    isWrong: function (id) {
      var sid = String(id);
      return readList(LOCAL_WRONG_KEY).some(function (x) { return x && x.id === sid; });
    },
    toggleWrong: function (id, title) {
      var sid = String(id);
      var list = readList(LOCAL_WRONG_KEY);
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
      writeList(LOCAL_WRONG_KEY, list);
      return added;
    },
    removeWrong: function (id) {
      var sid = String(id);
      writeList(LOCAL_WRONG_KEY, readList(LOCAL_WRONG_KEY).filter(function (x) { return x && x.id !== sid; }));
    },
    clearWrongs: function () { writeList(LOCAL_WRONG_KEY, []); },

    // 未掌握点（默认已掌握：不在列表里就是已掌握）
    getUnmastered: function (kind) { return readList(LOCAL_UNMASTERED_KEY); },
    isUnmastered: function (kind, id) {
      var t = targetOf(kind, id);
      return readList(LOCAL_UNMASTERED_KEY).some(function (x) { return x && x.id === t.id; });
    },
    toggleUnmastered: function (kind, id, title) {
      var t = targetOf(kind, id, title);
      var cfg = configOf(t.kind);
      var list = readList(LOCAL_UNMASTERED_KEY);
      var index = -1;
      for (var i = 0; i < list.length; i++) {
        if (list[i] && list[i].id === t.id) { index = i; break; }
      }
      var added;
      if (index >= 0) {
        list.splice(index, 1);
        added = false;
      } else {
        list.unshift({ id: t.id, title: String(t.title || (cfg.prefix + t.id)), ts: Date.now() });
        added = true;
      }
      writeList(LOCAL_UNMASTERED_KEY, list);
      return added;
    },
    removeUnmastered: function (kind, id) {
      var t = targetOf(kind, id);
      writeList(LOCAL_UNMASTERED_KEY, readList(LOCAL_UNMASTERED_KEY).filter(function (x) { return x && x.id !== t.id; }));
    },
    clearUnmastered: function (kind) { writeList(LOCAL_UNMASTERED_KEY, []); },

    // 笔记：kind 默认为 problem；传 "lesson" 时存到课程笔记 key
    getNote: function (id, kind) {
      try { return localStorage.getItem(notePrefix(kind) + String(id)) || ""; } catch (e) { return ""; }
    },
    saveNote: function (id, text, kind) {
      var key = notePrefix(kind) + String(id);
      try {
        if (text) localStorage.setItem(key, String(text));
        else localStorage.removeItem(key);
      } catch (e) {}
      document.dispatchEvent(new CustomEvent(LOCAL_EVENT, { detail: { key: key } }));
    },
    hasNote: function (id, kind) { return !!this.getNote(id, kind); },

    // 本地标签：kind 默认为 problem；传 "lesson" 时用课程标签 key
    getTags: function (id, kind) {
      var key = tagPrefix(kind) + String(id);
      var list = readList(key);
      return list.filter(function (x) { return typeof x === "string" && x; });
    },
    saveTags: function (id, tags, kind) {
      var key = tagPrefix(kind) + String(id);
      var list = Array.isArray(tags)
        ? tags.filter(function (x) { return typeof x === "string" && x; })
        : [];
      writeList(key, list);
    },
    hasTags: function (id, kind) { return this.getTags(id, kind).length > 0; },

    // 首页本地偏好同意记录（liyang-consent-v1）中的功能开关：
    // 尚无记录时保持原有行为（允许）；明确关闭后返回 false。
    consentAllowed: function (key) {
      try {
        var raw = localStorage.getItem("liyang-consent-v1");
        if (!raw) return true;
        var rec = JSON.parse(raw);
        if (!rec || !rec.prefs || !(key in rec.prefs)) return true;
        return !!rec.prefs[key];
      } catch (e) {
        return true;
      }
    }
  };

  // ===== 标签分类元数据：题目页 / 课程页共用的编码契约 =====
  // 存储值仍是普通字符串：category + "\u0001" + label；无分类（或旧标签）就是原始 label。
  // decode 的第二个参数 kind 可选（默认 problem），用于把分类码翻译成对应页面的分类名。
  var TAG_SEP = "\u0001";
  var TAG_OPTIONS = {
    problem: [
      { value: "L", label: "本地标签类别" },
      { value: "D", label: "难度类别" },   // 难度类别暂未启用，先保留定义
      { value: "S", label: "来源" },
      { value: "A", label: "算法" },
      { value: "N", label: "特殊提醒" },
      { value: "O", label: "非原题标签" }
    ],
    lesson: [
      { value: "L", label: "本地标签类别" },
      { value: "O", label: "非原课程" },
      { value: "N", label: "特殊提醒" },
      { value: "D", label: "默认类别" }
    ]
  };

  function tagOptions(kind) {
    return (TAG_OPTIONS[kind] || TAG_OPTIONS.problem).slice();
  }

  function tagCategoryLabel(category, kind) {
    if (!category) return "";
    var list = TAG_OPTIONS[kind] || TAG_OPTIONS.problem;
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].value === category) return list[i].label;
    }
    // 未指定 kind 或跨页面分类码时，再查另一套定义，避免徽标丢失
    var other = kind === "lesson" ? TAG_OPTIONS.problem : TAG_OPTIONS.lesson;
    for (i = 0; i < other.length; i++) {
      if (other[i].value === category) return other[i].label;
    }
    return "";
  }

  function tagEncode(label, category) {
    var text = String(label == null ? "" : label);
    var cat = String(category == null ? "" : category);
    return cat ? cat + TAG_SEP + text : text;
  }

  function tagDecode(value, kind) {
    var raw = String(value == null ? "" : value);
    var at = raw.indexOf(TAG_SEP);
    if (at < 0) return { label: raw, category: "", categoryLabel: "" };
    var category = raw.slice(0, at);
    return {
      label: raw.slice(at + 1),
      category: category,
      categoryLabel: tagCategoryLabel(category, kind)
    };
  }

  window.LiYangTagMeta = {
    options: tagOptions,
    encode: tagEncode,
    decode: tagDecode,
    label: function (value) { return tagDecode(value).label; },
    categoryLabel: function (value, kind) { return tagDecode(value, kind).categoryLabel; }
  };

  // FontAwesome fa-angle-down 图标（内联 SVG，无需引入 FontAwesome 样式文件）
  var arrowSvg = '<svg viewBox="0 0 320 512" aria-hidden="true" focusable="false"><path fill="currentColor" d="M143 352.3L7 216.3c-9.4-9.4-9.4-24.6 0-33.9l22.6-22.6c9.4-9.4 24.6-9.4 33.9 0l96.4 96.4 96.4-96.4c9.4-9.4 24.6-9.4 33.9 0l22.6 22.6c9.4 9.4 9.4 24.6 0 33.9l-136 136c-9.4 9.4-24.6 9.4-33.9 0z"/></svg>';

  var html = [
    '<nav class="navbar">',
    '  <a class="logo" href="/">',
    '    <img class="logo-img" src="' + (colorPreference === "purple" ? "/logo-purple.png" : "/logo.png") + '" alt="励洋辅助站" width="240" height="132">',
    '  </a>',
    '',
    '  <div class="nav-menus">',
    '    <!-- 下拉框一：FCF工作室 -->',
    '    <div class="dropdown">',
    '      <button type="button" class="dropdown-btn" aria-haspopup="true" aria-expanded="false">FCF工作室 <span class="arrow">' + arrowSvg + '</span></button>',
    '      <div class="dropdown-menu">',
    '        <a href="https://fcfstudio.pages.dev" target="_blank" rel="noopener">FCF官网</a>',
    '        <a href="/about/">关于</a>',
    '        <a href="https://www.luogu.com.cn/team/127528" target="_blank" rel="noopener">我们的洛谷团队</a>',
    '      </div>',
    '    </div>',
    '',
    '    <!-- 下拉框二：站内导航 -->',
    '    <div class="dropdown">',
    '      <button type="button" class="dropdown-btn" aria-haspopup="true" aria-expanded="false">站内导航 <span class="arrow">' + arrowSvg + '</span></button>',
    '      <div class="dropdown-menu">',
    '        <a href="/">首页</a>',
    '        <a href="/lesson">课程（试运行）</a>',
    '        <a href="/problem">问题</a>',
    '        <a href="/open/">OPEN 站点</a>',
    '        <a href="/user/">查询励洋用户</a>',
    '        <a href="/status/">查询提交记录</a>',
    '        <a href="https://github.com/FCFstudio/LiYangCodingPlus" target="_blank" rel="noopener">查看源代码</a>',
    '        <a href="https://github.com/FCFstudio/LiYangCodingPlus/issues" target="_blank" rel="noopener">提交Bug</a>',
    '      </div>',
    '    </div>',
    '',
    '    <!-- 下拉框三：官方站点 -->',
    '    <div class="dropdown">',
    '      <button type="button" class="dropdown-btn" aria-haspopup="true" aria-expanded="false">官方站点 <span class="arrow">' + arrowSvg + '</span></button>',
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
    '      <button type="button" class="dropdown-btn" aria-haspopup="true" aria-expanded="false">本地设置 <span class="arrow">' + arrowSvg + '</span></button>',
    '      <div class="dropdown-menu local-menu">',
    '        <a href="/local/#problem-history">问题历史记录</a>',
        '        <a href="/local/#lesson-history">课程历史记录</a>',
        '        <a href="/local/#post-history">帖子历史记录</a>',
        '        <a href="/local/#problem-favorites">我收藏的问题</a>',
        '        <a href="/local/#lesson-favorites">我收藏的课程</a>',
        '        <a href="/local/#post-favorites">我收藏的帖子</a>',
        '        <a href="/local/#wrongs">错题本</a>',
        '        <a href="/local/#unmastered">未掌握课程</a>',
        '        <a href="/local/#pref">综合偏好分析</a>',
    '      </div>',
    '    </div>',
    '',
    '    <!-- 窄屏合并菜单：包含全部下拉内容，桌面端隐藏 -->',
    '    <div class="dropdown mobile-all-dropdown">',
    '      <button type="button" class="dropdown-btn" aria-haspopup="true" aria-expanded="false">菜单 <span class="arrow">' + arrowSvg + '</span></button>',
    '      <div class="dropdown-menu mobile-all-menu">',
    '        <div class="menu-group-title">FCF工作室</div>',
    '        <a href="https://fcfstudio.pages.dev" target="_blank" rel="noopener">FCF官网</a>',
    '        <a href="/about/">关于</a>',
    '        <a href="https://www.luogu.com.cn/team/127528" target="_blank" rel="noopener">我们的洛谷团队</a>',
    '        <div class="menu-group-title">站内导航</div>',
    '        <a href="/">首页</a>',
    '        <a href="/lesson">课程（试运行）</a>',
    '        <a href="/problem">问题</a>',
    '        <a href="/open/">OPEN 站点</a>',
    '        <a href="/user/">查询励洋用户</a>',
    '        <a href="/status/">查询提交记录</a>',
    '        <a href="https://github.com/FCFstudio/LiYangCodingPlus" target="_blank" rel="noopener">查看源代码</a>',
    '        <a href="https://github.com/FCFstudio/LiYangCodingPlus/issues" target="_blank" rel="noopener">提交Bug</a>',
    '        <div class="menu-group-title">官方站点</div>',
    '        <a href="https://liyangcode.com/" target="_blank" rel="noopener">励洋官网</a>',
    '        <a href="https://www.liyangoj.com/" target="_blank" rel="noopener">励洋OJ</a>',
    '        <a href="https://s.5aqima.com/" target="_blank" rel="noopener">励洋学习平台</a>',
    '        <a href="https://www.luogu.com.cn/team/59785" target="_blank" rel="noopener">励洋编程洛谷</a>',
    '        <div class="menu-group-title">本地设置</div>',
    '        <a href="/local/#problem-history">问题历史记录</a>',
        '        <a href="/local/#lesson-history">课程历史记录</a>',
        '        <a href="/local/#post-history">帖子历史记录</a>',
        '        <a href="/local/#problem-favorites">我收藏的问题</a>',
        '        <a href="/local/#lesson-favorites">我收藏的课程</a>',
        '        <a href="/local/#post-favorites">我收藏的帖子</a>',
        '        <a href="/local/#wrongs">错题本</a>',
        '        <a href="/local/#unmastered">未掌握课程</a>',
        '        <a href="/local/#pref">综合偏好分析</a>',
    '      </div>',
    '    </div>',
    '',
    '    <!-- 外观设置：模式 / 风格 / 主题色 合并为单个铅笔菜单 -->',
    '    <div class="dropdown prefs-dropdown">',
    '      <button type="button" class="prefs-toggle" id="prefsToggle" aria-label="外观设置" title="外观设置" aria-haspopup="true" aria-expanded="false">',
    '        <i class="fa-solid fa-pen" aria-hidden="true"></i>',
    '      </button>',
    '      <div class="dropdown-menu prefs-menu">',
    '        <div class="menu-group-title">模式</div>',
    '        <button type="button" class="theme-option" data-theme-value="light"><i class="fa-solid fa-sun" aria-hidden="true"></i><span>亮色模式</span></button>',
    '        <button type="button" class="theme-option" data-theme-value="dark"><i class="fa-solid fa-moon" aria-hidden="true"></i><span>夜间模式</span></button>',
    '        <button type="button" class="theme-option" data-theme-value="deep"><i class="fa-solid fa-cloud-moon" aria-hidden="true"></i><span>深色模式</span></button>',
    '        <button type="button" class="theme-option" data-theme-value="auto-time"><i class="fa-solid fa-clock" aria-hidden="true"></i><span>按照当前时间调整</span></button>',
    '        <button type="button" class="theme-option" data-theme-value="system"><i class="fa-solid fa-desktop" aria-hidden="true"></i><span>跟随系统</span></button>',
    '        <div class="menu-group-title">风格</div>',
    '        <button type="button" class="style-option" data-style-value="classic"><span class="style-dot" aria-hidden="true"></span><span>经典风</span></button>',
    '        <button type="button" class="style-option" data-style-value="ai"><span class="style-dot" aria-hidden="true"></span><span>AI风</span></button>',
    '        <button type="button" class="style-option" data-style-value="brutalism"><span class="style-dot" aria-hidden="true"></span><span>新粗野主义</span></button>',
    '        <button type="button" class="style-option" data-style-value="swiss"><span class="style-dot" aria-hidden="true"></span><span>瑞士风格</span></button>',
    '        <button type="button" class="style-option" data-style-value="accessible"><span class="style-dot" aria-hidden="true"></span><span>无障碍伦理</span></button>',
    '        <button type="button" class="style-option" data-style-value="flat-design"><span class="style-dot" aria-hidden="true"></span><span>扁平设计</span></button>',
    '        <button type="button" class="style-option" data-style-value="brutalism2"><span class="style-dot" aria-hidden="true"></span><span>新粗野2.0</span></button>',
    '        <div class="menu-group-title">主题色</div>',
    '        <button type="button" class="color-option" data-color-value="orange"><span class="color-dot color-dot-orange" aria-hidden="true"></span><span>橙色主题</span></button>',
    '        <button type="button" class="color-option" data-color-value="purple"><span class="color-dot color-dot-purple" aria-hidden="true"></span><span>紫色主题</span></button>',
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

  // 把图片加载（含解码完成）登记到首页加载动画：Logo 未加载完时动画不会提前结束
  function trackImageLoad(img) {
    var loading = window.LiYangHomeLoading;
    if (!img || !loading || typeof loading.track !== "function") return;
    var task = new Promise(function (resolve) {
      function done() {
        if (img.naturalWidth > 0 && typeof img.decode === "function") img.decode().then(resolve, resolve);
        else resolve();
      }
      if (img.complete) done();
      else {
        img.addEventListener("load", done, { once: true });
        img.addEventListener("error", resolve, { once: true });
      }
    });
    loading.track(task);
  }
  trackImageLoad(document.querySelector(".navbar .logo .logo-img"));

  // ===== 标记当前页面所在的导航菜单项（首页 / 课程 / 问题 等），避免高亮与当前页不符 =====
  (function () {
    var path = String(window.location.pathname || "/");
    if (path.length > 1) path = path.replace(/\/+$/, "");
    if (path === "/index.html") path = "/";
    var links = document.querySelectorAll(".navbar .dropdown-menu a[href]");
    Array.prototype.forEach.call(links, function (a) {
      var href = a.getAttribute("href") || "";
      if (href.charAt(0) !== "/" || href.indexOf("#") !== -1) return;
      var target = href.split("?")[0].replace(/\/+$/, "");
      if (!target) target = "/";
      var hit = target === "/"
        ? path === "/"
        : (path === target || path === target + ".html" || path.indexOf(target + "/") === 0);
      if (!hit) return;
      a.classList.add("current");
      a.setAttribute("aria-current", "page");
    });
  })();

  // ===== 输入框聚焦：只给独立背景层加高斯模糊，前景内容不受影响 =====
  var blurRestoreTimer = null;
  var TEXT_INPUT_TYPES = ["text", "search", "email", "number", "password", "tel", "url"];

  function isTextEntry(el) {
    if (!el) return false;
    if (el.isContentEditable) return true;
    var tag = String(el.tagName || "").toLowerCase();
    if (tag === "textarea") return true;
    if (tag !== "input") return false;
    return TEXT_INPUT_TYPES.indexOf(String(el.type || "text").toLowerCase()) !== -1;
  }

  function clearFocusBlur() {
    clearTimeout(blurRestoreTimer);
    document.body.classList.remove("input-focus-blur");
  }

  document.addEventListener("focusin", function (e) {
    if (!isTextEntry(e.target)) return;
    clearTimeout(blurRestoreTimer);
    document.body.classList.add("input-focus-blur");
  });

  document.addEventListener("focusout", function (e) {
    if (!isTextEntry(e.target)) return;
    clearTimeout(blurRestoreTimer);
    blurRestoreTimer = setTimeout(function () {
      if (!isTextEntry(document.activeElement)) clearFocusBlur();
    }, 0);
  });

  window.addEventListener("blur", clearFocusBlur);

  // ===== 外观设置：模式 / 风格 / 主题色（合并为单个铅笔菜单） =====
  var prefsBtn = document.getElementById("prefsToggle");
  var prefsMenu = document.querySelector(".prefs-menu");

  function themeDescription(pref) {
    var label = THEME_LABELS[pref] || THEME_LABELS.system;
    if (pref === "auto-time" || pref === "system") {
      var resolvedLabel = THEME_LABELS[resolveTheme(pref)] || THEME_LABELS.light;
      return label + "（实际" + resolvedLabel + "）";
    }
    return label;
  }

  function updatePrefsButton() {
    if (prefsBtn) {
      var themeText = themeDescription(themePreference);
      var styleText = STYLE_LABELS[stylePreference] || STYLE_LABELS.classic;
      var colorText = COLOR_LABELS[colorPreference] || COLOR_LABELS.orange;
      var summary = "当前：" + themeText + " · " + styleText + " · " + colorText + "，点击修改";
      prefsBtn.title = summary;
      prefsBtn.setAttribute("aria-label", summary);
    }

    Array.prototype.forEach.call(document.querySelectorAll(".theme-option"), function (opt) {
      var on = opt.getAttribute("data-theme-value") === themePreference;
      opt.classList.toggle("active", on);
      if (on) opt.setAttribute("aria-current", "true");
      else opt.removeAttribute("aria-current");
    });
    Array.prototype.forEach.call(document.querySelectorAll(".style-option"), function (opt) {
      var on = opt.getAttribute("data-style-value") === stylePreference;
      opt.classList.toggle("active", on);
      if (on) opt.setAttribute("aria-current", "true");
      else opt.removeAttribute("aria-current");
    });
    Array.prototype.forEach.call(document.querySelectorAll(".color-option"), function (opt) {
      var on = opt.getAttribute("data-color-value") === colorPreference;
      opt.classList.toggle("active", on);
      if (on) opt.setAttribute("aria-current", "true");
      else opt.removeAttribute("aria-current");
    });
  }

  function applyTheme(pref, persist) {
    if (THEME_VALUES.indexOf(pref) === -1) return;
    themePreference = pref;
    var resolved = resolveTheme(pref);
    document.documentElement.classList.add("theme-transition");
    document.documentElement.setAttribute("data-theme", resolved);
    updatePrefsButton();
    if (persist) {
      try { localStorage.setItem(THEME_KEY, pref); } catch (e) {}
    }
    setTimeout(function () { document.documentElement.classList.remove("theme-transition"); }, 300);
  }

  function applyStyle(pref, persist) {
    if (STYLE_VALUES.indexOf(pref) === -1) return;
    stylePreference = pref;
    document.documentElement.classList.add("theme-transition");
    document.documentElement.setAttribute("data-style", pref);
    updatePrefsButton();
    if (persist) {
      try { localStorage.setItem(STYLE_KEY, pref); } catch (e) {}
    }
    setTimeout(function () { document.documentElement.classList.remove("theme-transition"); }, 300);
  }

  var logoTimers = [];
  var LOGO_SRC = { orange: "/logo.png", purple: "/logo-purple.png", gradient: "/logo-gradient.png" };
  // 预加载紫色版与过渡版，避免切换主题色时首次加载闪烁；同样纳入首页加载动画等待
  ["/logo-purple.png", "/logo-gradient.png"].forEach(function (src) {
    var pre = new Image();
    trackImageLoad(pre);
    pre.src = src;
  });

  function playLogoColorTransition(targetColor) {
    var img = document.querySelector(".navbar .logo .logo-img");
    if (!img) return;
    logoTimers.forEach(clearTimeout);
    logoTimers = [];
    img.classList.remove("logo-anim");
    void img.offsetWidth;
    // 先显示橙紫过渡版，再切换到目标主题色版本
    img.src = LOGO_SRC.gradient;
    img.classList.add("logo-anim");
    logoTimers.push(setTimeout(function () {
      img.src = LOGO_SRC[targetColor] || LOGO_SRC.orange;
      img.classList.remove("logo-anim");
      void img.offsetWidth;
      img.classList.add("logo-anim");
    }, 300));
    logoTimers.push(setTimeout(function () {
      img.classList.remove("logo-anim");
    }, 620));
  }

  function applyColor(pref, persist) {
    if (COLOR_VALUES.indexOf(pref) === -1) return;
    var changed = colorPreference !== pref;
    colorPreference = pref;
    document.documentElement.classList.add("theme-transition");
    document.documentElement.setAttribute("data-color", pref);
    if (changed) playLogoColorTransition(pref);
    updatePrefsButton();
    if (persist) {
      try { localStorage.setItem(COLOR_KEY, pref); } catch (e) {}
    }
    setTimeout(function () { document.documentElement.classList.remove("theme-transition"); }, 300);
  }

  updatePrefsButton();
  if (prefsMenu) {
    prefsMenu.addEventListener("click", function (e) {
      var themeOpt = e.target.closest(".theme-option");
      if (themeOpt) { applyTheme(themeOpt.getAttribute("data-theme-value"), true); return; }
      var styleOpt = e.target.closest(".style-option");
      if (styleOpt) { applyStyle(styleOpt.getAttribute("data-style-value"), true); return; }
      var colorOpt = e.target.closest(".color-option");
      if (colorOpt) { applyColor(colorOpt.getAttribute("data-color-value"), true); }
    });
  }

  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    var onSystemChange = function () {
      if (readThemePreference() === "system") applyTheme("system", false);
    };
    if (mq.addEventListener) mq.addEventListener("change", onSystemChange);
    else if (mq.addListener) mq.addListener(onSystemChange);
  }

  // 时间模式：每分钟检查一次，跨过 18:01 / 21:01 / 06:00 时自动切换
  setInterval(function () {
    if (readThemePreference() !== "auto-time") return;
    var next = resolveTheme("auto-time");
    if (document.documentElement.getAttribute("data-theme") !== next) {
      applyTheme("auto-time", false);
    } else {
      updatePrefsButton();
    }
  }, 60000);

  // AI风：按钮点击后短暂上移一下，营造互动感
  function triggerAiPop(el) {
    if (!el || el.disabled || document.documentElement.getAttribute("data-style") !== "ai") return;
    if (el.classList.contains("style-option") || el.classList.contains("theme-option") || el.classList.contains("color-option")) return;
    el.classList.remove("ai-pop");
    void el.offsetWidth;
    el.classList.add("ai-pop");
    setTimeout(function () { el.classList.remove("ai-pop"); }, 280);
  }
  document.addEventListener("click", function (e) {
    if (!e.target || typeof e.target.closest !== "function") return;
    var el;
    try {
      el = e.target.closest("button, .quick-links a, .err-actions a, .handout-btn, .solution-btn, .message-btn");
    } catch (err) {
      return;
    }
    triggerAiPop(el);
  });

  // 下拉菜单：点击 / Enter / Space 切换，Esc 关闭并把焦点还给按钮
  var dropdowns = Array.prototype.slice.call(document.querySelectorAll(".dropdown"));
  function closeDropdown(dropdown, restoreFocus) {
    if (!dropdown) return;
    dropdown.classList.remove("open");
    var btn = dropdown.querySelector(".dropdown-btn, .prefs-toggle");
    if (btn) btn.setAttribute("aria-expanded", "false");
    if (restoreFocus && btn) btn.focus();
  }
  function closeAllDropdowns(except) {
    dropdowns.forEach(function (dropdown) {
      if (dropdown !== except) closeDropdown(dropdown, false);
    });
  }
  dropdowns.forEach(function (dropdown) {
    var btn = dropdown.querySelector(".dropdown-btn, .prefs-toggle");
    if (!btn) return;
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      triggerAiPop(btn);
      var willOpen = !dropdown.classList.contains("open");
      closeAllDropdowns(dropdown);
      dropdown.classList.toggle("open", willOpen);
      btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
    });
    btn.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!dropdown.classList.contains("open")) btn.click();
        var first = dropdown.querySelector(".dropdown-menu a, .dropdown-menu button");
        if (first) first.focus();
      } else if (e.key === "Escape") {
        closeDropdown(dropdown, true);
      }
    });
    dropdown.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeDropdown(dropdown, true);
      }
    });
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".dropdown")) closeAllDropdowns(null);
  });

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
    if (!e.target || typeof e.target.closest !== "function") return;
    var el;
    try {
      el = e.target.closest("button, .quick-links a, .handout-btn, .err-actions a");
    } catch (err) {
      return;
    }
    if (!el || el.isConnected === false || el.classList.contains("copy-btn")) return;

    var computed;
    var r;
    try {
      computed = window.getComputedStyle(el);
      r = el.getBoundingClientRect();
    } catch (err) {
      return;
    }
    var size = Math.max(r.width, r.height) * 2;
    var ripple = document.createElement("span");
    ripple.className = "ripple";
    // 关键样式内联：即使 common.css 被缓存成旧版，ripple 也不会变成 flex 子项撑开按钮
    ripple.style.position = "absolute";
    ripple.style.pointerEvents = "none";
    ripple.style.borderRadius = "50%";
    ripple.style.background = "color-mix(in srgb, var(--neutral-900) 12%, transparent)";
    ripple.style.transform = "scale(0)";
    ripple.style.opacity = "1";
    ripple.style.width = size + "px";
    ripple.style.height = size + "px";
    ripple.style.left = (e.clientX - r.left - size / 2) + "px";
    ripple.style.top = (e.clientY - r.top - size / 2) + "px";

    // 只补齐定位上下文，不改已声明的 position/overflow，避免按钮在按下瞬间跳位
    // 注意 getComputedStyle 返回的是实时对象，修改后需先记录再改，清理时才能正确还原
    var needPos = computed.position === "static";
    var needOverflow = computed.overflow === "visible";
    if (needPos) el.style.position = "relative";
    if (needOverflow) el.style.overflow = "hidden";
    el.classList.add("ripple-host");
    el.appendChild(ripple);

    var cleaned = false;
    function cleanup() {
      if (cleaned) return;
      cleaned = true;
      if (ripple.parentNode) ripple.parentNode.removeChild(ripple);
      el.classList.remove("ripple-host");
      if (needPos) el.style.position = "";
      if (needOverflow) el.style.overflow = "";
    }

    ripple.addEventListener("animationend", cleanup);
    setTimeout(cleanup, 600);
  });

  // ===== 站点访问埋点：一次会话只记一次（排除管理页/错误页） =====
  // sessionStorage 在同一标签页内跨刷新/跳转保持；关闭标签页后自动清除，
  // 下次打开算新会话、重新计数。
  (function () {
    var SESSION_KEY = "liyang-visit-counted";
    try {
      if (sessionStorage.getItem(SESSION_KEY) === "1") return;

      var p = window.location.pathname;
      if (p.indexOf("/admin/") === 0 || p.indexOf("/Error/") === 0) return;
      if (/\.(js|css|png|jpg|jpeg|gif|svg|ico|map|json|txt)$/i.test(p)) return;

      // 先标记再发送，避免同一会话内并发触发重复计数
      sessionStorage.setItem(SESSION_KEY, "1");

      var body = JSON.stringify({ path: p });
      if (navigator.sendBeacon) {
        navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
      } else {
        fetch("/api/track", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: body,
          keepalive: true
        }).catch(function () {});
      }
    } catch (e) {}
  })();

  // ===== exp 测试站左下角提示（仅 exp 分支；合并到主站时删除本段并删除 /exp-notice.html 即可） =====
  (function () {
    function mount() {
      if (document.getElementById("expNotice")) return;
      fetch("/exp-notice.html")
        .then(function (r) { return r.ok ? r.text() : ""; })
        .then(function (html) {
          if (!html || document.getElementById("expNotice")) return;
          var holder = document.createElement("div");
          holder.innerHTML = html.trim();
          while (holder.firstChild) document.body.appendChild(holder.firstChild);
        })
        .catch(function () {});
    }
    if (document.body) mount();
    else document.addEventListener("DOMContentLoaded", mount);
  })();
})();
