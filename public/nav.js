// 励洋辅助站 - 全站公共导航栏
// 用法：在页面原导航栏位置放置：
//   <div id="siteNav"></div>
//   <script src="/nav.js"></script>
// 站内链接全部使用绝对路径（站点部署在域名根目录），任何页面都能正确跳转。
// 导航栏样式在 common.css 中；修改导航栏内容只改本文件即可。

(function () {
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
