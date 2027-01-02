/* Lucian UX/UI Prompt #402 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#402 */
/* OPEN 身份 / 功能入口按钮栈交互：点击后选中按钮滑到中间、其余收拢隐藏，显示加载与完成状态后跳转。
   原 #402 为登录按钮演示（加载 1500ms + 完成 1200ms 后复位）；本站为页面跳转，缩短等待时间。 */
(function () {
  var roots = document.querySelectorAll(".u402");
  var rm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function reset(root, st, bs) {
    st.classList.remove("is-pick");
    bs.forEach(function (o) {
      o.style.removeProperty("--y");
      o.style.removeProperty("--d");
      o.classList.remove("is-gone", "is-busy", "is-ok", "is-pick");
      o.removeAttribute("tabindex");
      o.removeAttribute("aria-hidden");
      o.removeAttribute("aria-busy");
    });
  }

  Array.prototype.forEach.call(roots, function (root) {
    var st = root.querySelector(".u402-st");
    var live = root.querySelector(".u402-live");
    if (!st) return;
    var bs = [].slice.call(st.querySelectorAll(".u402-b"));

    bs.forEach(function (b) {
      if (b.querySelector(".u402-ss")) return;
      var s = document.createElement("span");
      s.className = "u402-ss";
      s.setAttribute("aria-hidden", "true");
      s.innerHTML = '<i><svg viewBox="0 0 18 18"><path d="M4 9.4l3.2 3.1L14 5.6"/></svg></i><em><span>正在进入…</span><span>已进入</span></em>';
      var lb = b.querySelector(".u402-lb");
      if (lb) lb.appendChild(s);
    });

    function later(fn, ms) {
      setTimeout(function () { if (root.isConnected) fn(); }, ms);
    }

    bs.forEach(function (b, i) {
      b.addEventListener("click", function (e) {
        if (st.classList.contains("is-pick")) { e.preventDefault(); return; }
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        var href = b.getAttribute("href");
        if (!href) return;
        e.preventDefault();
        var name = b.getAttribute("data-n") || (b.querySelector(".u402-tt") || b).textContent.trim();
        var mid = (st.offsetHeight - b.offsetHeight) / 2;
        var top = b.offsetTop - st.offsetTop;
        st.classList.add("is-pick");
        bs.forEach(function (o, k) {
          var oTop = o.offsetTop - st.offsetTop;
          o.style.setProperty("--y", (k === i ? mid - top : (mid - oTop) * 0.55) + "px");
          o.style.setProperty("--d", Math.abs(k - i));
          o.classList.toggle("is-gone", k !== i);
          if (k !== i) { o.tabIndex = -1; o.setAttribute("aria-hidden", "true"); }
        });
        b.classList.add("is-pick", "is-busy");
        b.setAttribute("aria-busy", "true");
        if (live) live.textContent = name + "，正在进入";
        later(function () {
          b.classList.remove("is-busy");
          b.removeAttribute("aria-busy");
          b.classList.add("is-ok");
          if (live) live.textContent = name + "，已进入，正在跳转";
          later(function () { window.location.href = href; }, rm ? 450 : 600);
        }, rm ? 350 : 750);
      });
    });

    window.addEventListener("pageshow", function (e) {
      if (e.persisted) reset(root, st, bs);
    });
  });
})();
