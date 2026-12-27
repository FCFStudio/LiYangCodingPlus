/* Lucian UX/UI Prompt #460 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#460 */
/* Gooey menu：详情页悬浮工具组（题目/课程共用），四个动作（本地标签 / 笔记 / 回到顶部 / 返回列表）在所有页面风格中统一由此组件展示 */
(function () {
  var isLesson = /^\/lesson(\/|$)/.test(window.location.pathname);
  var noteLabel = isLesson ? '课程笔记' : '题目笔记';
  var listURL = isLesson ? '/lesson' : '/problem';
  var CSS = [
    '.fab-gooey{position:fixed;right:-45px;bottom:4%;z-index:90;width:340px;height:300px;pointer-events:none}',
    '.fab-gooey .u460{pointer-events:none;max-width:100%}',
    '.fab-gooey .u460 button{pointer-events:auto}',
    '.fab-stack{display:none!important}',
    '.u460{position:relative;width:340px;height:300px}',
    '.u460-defs{position:absolute;width:0;height:0;overflow:hidden}',
    '.u460-st{position:absolute;left:170px;top:190px;width:0;height:0}',
    '.u460-sh{position:absolute;left:-140px;top:-140px;width:280px;height:280px;filter:drop-shadow(0 10px 14px var(--ux-shadow));pointer-events:none}',
    '.u460-goo{position:absolute;inset:0}',
    '.u460-bb{position:absolute;left:140px;top:140px;width:52px;height:52px;margin:-26px;border-radius:50%;background:var(--ux-accent);transform:translate(var(--u460-tx,0px),var(--u460-ty,0px)) scale(var(--u460-sc,.5));transition:transform .5s cubic-bezier(.55,-.35,.4,1);transition-delay:calc((3 - var(--u460-i,0)) * 35ms)}',
    '.u460-bb.is-fab{width:62px;height:62px;margin:-31px;transform:none;transition:none}',
    '.u460.is-open .u460-bb:not(.is-fab){--u460-sc:1;transition:transform .7s cubic-bezier(.3,1.45,.45,1);transition-delay:calc(var(--u460-i,0) * 45ms)}',
    '.u460.is-open .u460-bb.is-hov{--u460-sc:1.12;transition:transform .45s cubic-bezier(.34,1.6,.5,1)}',
    '.u460-ic{position:absolute;left:0;top:0;width:0;height:0}',
    '.u460-a{position:absolute;left:-26px;top:-26px;width:52px;height:52px;padding:0;border:0;border-radius:50%;display:grid;place-items:center;background:none;color:var(--ux-accent-ink);opacity:0;visibility:hidden;transform:translate(var(--u460-tx,0px),var(--u460-ty,0px)) scale(.5);transition:transform .5s cubic-bezier(.55,-.35,.4,1),opacity .18s var(--ux-ease),visibility 0s linear .5s;transition-delay:calc((3 - var(--u460-i,0)) * 35ms),calc((3 - var(--u460-i,0)) * 35ms + .24s),calc((3 - var(--u460-i,0)) * 35ms + .5s)}',
    '.u460.is-open .u460-a{opacity:1;visibility:visible;transform:translate(var(--u460-tx,0px),var(--u460-ty,0px));transition:transform .7s cubic-bezier(.3,1.45,.45,1),opacity .25s var(--ux-ease),visibility 0s;transition-delay:calc(var(--u460-i,0) * 45ms),calc(var(--u460-i,0) * 45ms + .16s),0s}',
    '.u460-a svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.u460 .u460-a:focus-visible,.u460 .u460-fab:focus-visible{outline:2px solid var(--ux-accent);outline-offset:4px}',
    '.u460-fab{position:absolute;left:-31px;top:-31px;width:62px;height:62px;padding:0;border:0;border-radius:50%;display:grid;place-items:center;background:none;color:var(--ux-accent-ink)}',
    '.u460-fab svg{width:28px;height:28px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;transition:transform .55s cubic-bezier(.34,1.6,.5,1)}',
    '.u460.is-open .u460-fab svg{transform:rotate(135deg)}',
    '.u460-live{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}',
    '@media (max-width:700px){.fab-gooey{right:-40px;bottom:4%;transform:scale(.82);transform-origin:100% 100%}}'
  ].join('\n');

  var MARKUP = [
    '<div class="fab-gooey" id="fabGooey" hidden>',
    '  <div class="ux u460">',
    '    <svg class="u460-defs" aria-hidden="true" focusable="false"><filter class="u460-f" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="9" result="b"/><feColorMatrix in="b" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -11" result="g"/><feComposite in="SourceGraphic" in2="g" operator="atop"/></filter></svg>',
    '    <div class="u460-st">',
    '      <div class="u460-sh" aria-hidden="true">',
    '        <div class="u460-goo"><i class="u460-bb" style="--u460-i:0"></i><i class="u460-bb" style="--u460-i:1"></i><i class="u460-bb" style="--u460-i:2"></i><i class="u460-bb" style="--u460-i:3"></i><i class="u460-bb is-fab"></i></div>',
    '      </div>',
    '      <button type="button" class="u460-fab" aria-label="本地工具" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>',
    '      <div class="u460-ic" role="group" aria-label="本地工具选项">',
    '        <button type="button" class="u460-a" style="--u460-i:0" aria-label="本地标签" tabindex="-1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0l-6.6-6.6a2 2 0 0 1-.6-1.4V4.6A2 2 0 0 1 5.4 2.6h8a2 2 0 0 1 1.4.6l5.4 5.4a2 2 0 0 1 0 2.8z"/><circle cx="8.5" cy="8.5" r="1.4"/></svg></button>',
    '        <button type="button" class="u460-a" style="--u460-i:1" aria-label="' + noteLabel + '" tabindex="-1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.5A2.5 2.5 0 0 1 7.5 2h9A2.5 2.5 0 0 1 19 4.5v15a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 19.5z"/><path d="M9 8h6M9 12h6M9 16h4"/></svg></button>',
    '        <button type="button" class="u460-a" style="--u460-i:2" aria-label="回到顶部" tabindex="-1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button>',
    '        <button type="button" class="u460-a" style="--u460-i:3" aria-label="返回列表" tabindex="-1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg></button>',
    '      </div>',
    '    </div>',
    '  </div>',
    '</div>'
  ].join('\n');

  var style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  document.body.insertAdjacentHTML('beforeend', MARKUP);

  var root = document.getElementById('fabGooey').querySelector('.u460');
  var q = function (s) { return root.querySelector(s); };
  var fab = q('.u460-fab'), group = q('.u460-ic'), filt = q('.u460-f'), goo = q('.u460-goo'), fabBlob = q('.u460-bb.is-fab');
  var blobs = [].slice.call(root.querySelectorAll('.u460-bb:not(.is-fab)')), acts = [].slice.call(root.querySelectorAll('.u460-a'));
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var uid = 'u460' + Math.random().toString(36).slice(2, 7);
  filt.id = uid + 'g';
  var gooT = 0;
  // 方角风格（新粗野主义 / 瑞士风格 / 无障碍伦理 / 扁平设计）不使用融球效果
  var PLAIN_STYLES = ['brutalism', 'swiss', 'accessible', 'flat-design'];
  function isFlat() { return PLAIN_STYLES.indexOf(document.documentElement.getAttribute('data-style')) !== -1; }
  function gooOn(v) {
    clearTimeout(gooT);
    if (v) goo.style.filter = (open && !isFlat()) ? 'url(#' + uid + 'g)' : '';
    else gooT = setTimeout(function () { if (root.isConnected && !open) goo.style.filter = ''; }, rm ? 0 : 900);
  }
  // 风格切换时同步液体滤镜：方角风格不使用融球效果
  if (window.MutationObserver) {
    new MutationObserver(function () {
      goo.style.filter = (open && !isFlat()) ? 'url(#' + uid + 'g)' : '';
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-style'] });
  }
  group.id = uid + 'm';
  fab.setAttribute('aria-controls', group.id);
  var R = 94, open = false;
  [-157.5, -112.5, -67.5, -22.5].forEach(function (deg, i) {
    var a = deg * Math.PI / 180, x = (Math.cos(a) * R).toFixed(1) + 'px', y = (Math.sin(a) * R).toFixed(1) + 'px';
    acts[i].dataset.x = x; acts[i].dataset.y = y;
  });
  function squish(k) {
    if (rm || isFlat() || !fabBlob.animate) return;
    fabBlob.animate([{ transform: 'scale(1)' }, { transform: 'scale(' + k + ')', offset: .3 }, { transform: 'scale(1.06)', offset: .65 }, { transform: 'scale(1)' }], { duration: 560, easing: 'ease-out' });
  }
  function applyVars(v) {
    blobs.forEach(function (el, i) {
      el.style.setProperty('--u460-tx', v ? acts[i].dataset.x : '0px');
      el.style.setProperty('--u460-ty', v ? acts[i].dataset.y : '0px');
    });
    acts.forEach(function (el, i) {
      el.style.setProperty('--u460-tx', v ? el.dataset.x : '0px');
      el.style.setProperty('--u460-ty', v ? el.dataset.y : '0px');
    });
  }
  function setOpen(v, focusFab) {
    if (open === v) return;
    open = v;
    gooOn(v);
    root.classList.toggle('is-open', v);
    fab.setAttribute('aria-expanded', v ? 'true' : 'false');
    applyVars(v);
    acts.forEach(function (b) { b.tabIndex = v ? 0 : -1; });
    blobs.forEach(function (b) { b.classList.remove('is-hov'); });
    squish(v ? 0.86 : 0.9);
    if (!v && focusFab) fab.focus({ preventScroll: true });
  }
  // 后台标签页恢复时强制把菜单视觉同步到逻辑状态，避免浏览器缓存的滤镜/动画帧残留在原位
  function syncVisual() {
    clearTimeout(gooT);
    var next = !!open;
    root.classList.toggle('is-open', next);
    fab.setAttribute('aria-expanded', next ? 'true' : 'false');
    applyVars(next);
    acts.forEach(function (b) { b.tabIndex = next ? 0 : -1; });
    if (!next) blobs.forEach(function (b) { b.classList.remove('is-hov'); });
    [fabBlob].concat(blobs, acts).forEach(function (el) {
      if (el.getAnimations) el.getAnimations().forEach(function (a) {
        try { a.cancel(); } catch (e) {}
      });
    });
    goo.style.filter = 'none';
    void goo.offsetWidth;
    goo.style.filter = (next && !isFlat()) ? 'url(#' + uid + 'g)' : '';
  }
  fab.addEventListener('click', function () {
    // 展开菜单时收起已打开的标签/笔记面板，避免面板盖住菜单动作按钮
    if (!open) {
      var panels = document.querySelectorAll('.fab-panel');
      for (var p = 0; p < panels.length; p++) panels[p].hidden = true;
      ['tagToggle', 'noteToggle'].forEach(function (id) {
        var btn = document.getElementById(id);
        if (btn) btn.setAttribute('aria-expanded', 'false');
      });
    }
    setOpen(!open);
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) syncVisual(); });
  window.addEventListener('pageshow', syncVisual);
  var ACTIONS = [
    function () { var b = document.getElementById('tagToggle'); if (b) b.click(); },
    function () { var b = document.getElementById('noteToggle'); if (b) b.click(); },
    function () { window.scrollTo({ top: 0, behavior: rm ? 'auto' : 'smooth' }); },
    function () { window.location.href = listURL; }
  ];
  acts.forEach(function (b, i) {
    var on = function () { if (open) blobs[i].classList.add('is-hov'); }, off = function () { blobs[i].classList.remove('is-hov'); };
    b.addEventListener('pointerenter', on);
    b.addEventListener('pointerleave', off);
    b.addEventListener('focus', on);
    b.addEventListener('blur', off);
    b.addEventListener('click', function () {
      if (!open) return;
      var had = document.activeElement === b;
      if (!rm && blobs[i].animate) blobs[i].animate([{ transform: 'translate(' + b.dataset.x + ',' + b.dataset.y + ') scale(1.1)' }, { transform: 'translate(' + b.dataset.x + ',' + b.dataset.y + ') scale(1.28)' }, { transform: 'translate(' + b.dataset.x + ',' + b.dataset.y + ') scale(1)' }], { duration: 260, easing: 'ease-out' });
      // 立即收起菜单，不再依赖延时器（后台标签页会节流/冻结定时器，导致收起状态错乱）
      setOpen(false, had && i >= 2);
      ACTIONS[i]();
    });
  });
  root.addEventListener('keydown', function (e) {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setOpen(false, true); return; }
    var i = acts.indexOf(document.activeElement);
    if (/^Arrow(Left|Up|Right|Down)$/.test(e.key)) {
      e.preventDefault();
      var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
      acts[i < 0 ? (d > 0 ? 0 : 3) : (i + d + 4) % 4].focus({ preventScroll: true });
    }
  });
  root.addEventListener('focusout', function (e) { if (open && e.relatedTarget && !root.contains(e.relatedTarget)) setOpen(false); });
  root.addEventListener('pointerdown', function (e) { if (open && !e.target.closest('button')) setOpen(false); });

  window.LiYangGooey = {
    show: function () { document.getElementById('fabGooey').hidden = false; },
    hide: function () { document.getElementById('fabGooey').hidden = true; setOpen(false); }
  };
})();
