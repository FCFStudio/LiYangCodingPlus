(function () {
  var devMode = !!window.LIYANG_DEV_MODE;
  var authSessionUrl = devMode ? "/api/developer/session" : "/api/" + "admin/session";
  var authLogoutUrl = devMode ? "/api/developer/logout" : "/api/" + "admin/logout";
  var authLoginUrl = devMode ? "/open/developer/" : "/open/admin/";
  var lastWriteTransferred = false;

  var form = document.getElementById("lessonForm");
  var list = document.getElementById("lessonList");
  var count = document.getElementById("lessonCount");
  var formTitle = document.getElementById("formTitle");
  var statusBar = document.getElementById("formStatus");
  var tagsBox = document.getElementById("tagsBox");
  var submitBtn = document.getElementById("submitBtn");
  var resetBtn = document.getElementById("resetBtn");
  var addTagBtn = document.getElementById("addTagBtn");
  var logoutBtn = document.getElementById("logoutBtn");
  var quickCreateBtn = document.getElementById("quickCreateBtn");
  var deleteModal = document.getElementById("deleteModal");
  var deleteModalText = document.getElementById("deleteModalText");
  var confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
  var cancelDeleteBtn = document.getElementById("cancelDeleteBtn");
  var editorEmpty = document.getElementById("editorEmpty");
  var editorBody = document.getElementById("editorBody");

  var fields = {
    id: document.getElementById("fId"),
    title: document.getElementById("fTitle"),
    name: document.getElementById("fName"),
    status: document.getElementById("fStatus"),
    intro: document.getElementById("fIntro"),
    content: document.getElementById("fContent"),
    homework: document.getElementById("fHomework"),
    handoutUrl: document.getElementById("fHandoutUrl"),
  };

  function escapeHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var esc = escapeHTML;
  var editingId = null;
  var lessons = [];
  var pendingDelete = null;

  function setStatus(text, type) {
    if (type === "success" && lastWriteTransferred) {
      text = "已移交开发者确认：" + text;
      lastWriteTransferred = false;
    }
    statusBar.textContent = text;
    statusBar.className = "status-bar" + (type ? " " + type : "");
  }

  function setBusy(busy) {
    submitBtn.disabled = busy;
    submitBtn.textContent = busy ? "保存中…" : (editingId ? "保存修改" : "新增课程");
  }

  async function api(path, options) {
    var opts = Object.assign({ credentials: "same-origin" }, options || {});
    opts.headers = Object.assign({}, opts.headers || {}, { "x-liyang-role": devMode ? "developer" : "admin" });
    var response = await fetch(path, opts);
    if (response.headers.get("x-liyang-transferred") === "1") lastWriteTransferred = true;
    if (response.status === 401) {
      window.location.replace(authLoginUrl);
      return null;
    }
    return response;
  }

  async function errorMessage(response) {
    try {
      var data = await response.json();
      return data.error || "操作失败，请重试";
    } catch (e) {
      return "操作失败，请重试";
    }
  }

  // 标签分类元数据由 /nav.js 提供；这里保留兜底实现，避免脚本加载顺序导致下拉为空。
  var tagMeta = window.LiYangTagMeta || null;
  var TAG_KIND = "lesson";
  // 本地标签类别（L）只用于用户在自己浏览器加的标签，不出现在管理端选项里。
  var LOCAL_CATEGORY = "L";
  var DEFAULT_CATEGORY = "D";
  var FALLBACK_OPTIONS = [
    { value: "O", label: "非原课程" },
    { value: "N", label: "特殊提醒" },
    { value: "D", label: "默认类别" },
  ];

  function tagOptions() {
    var items = [];
    if (tagMeta && typeof tagMeta.options === "function") {
      items = tagMeta.options(TAG_KIND) || [];
    }
    if (!items.length) items = FALLBACK_OPTIONS.slice();
    return items.filter(function (o) { return o.value !== LOCAL_CATEGORY; });
  }

  function decodeTag(value) {
    if (tagMeta && typeof tagMeta.decode === "function") {
      var parsed = tagMeta.decode(value, TAG_KIND);
      if (parsed && typeof parsed === "object") {
        return {
          label: parsed.label == null ? "" : String(parsed.label),
          category: parsed.category == null ? "" : String(parsed.category),
          categoryLabel: parsed.categoryLabel == null ? "" : String(parsed.categoryLabel),
        };
      }
    }
    var raw = String(value == null ? "" : value);
    var at = raw.indexOf("\u0001");
    if (at < 0) return { label: raw, category: "", categoryLabel: "" };
    var category = raw.slice(0, at);
    return { label: raw.slice(at + 1), category: category, categoryLabel: category };
  }

  function encodeTag(label, category) {
    if (tagMeta && typeof tagMeta.encode === "function") return tagMeta.encode(label, category);
    return category ? category + "\u0001" + label : label;
  }

  function categoryOptionsHTML(selected) {
    var items = [{ value: "", label: "未分类" }].concat(tagOptions().slice());
    if (selected && !items.some(function (opt) { return opt.value === selected; })) {
      items.push({ value: selected, label: selected });
    }
    return items.map(function (opt) {
      return '<option value="' + esc(opt.value) + '"' + (opt.value === selected ? " selected" : "") + ">" + esc(opt.label) + "</option>";
    }).join("");
  }

  function tagListHTML(tags) {
    return (tags || []).map(function (tag) {
      var parsed = decodeTag(tag);
      var label = esc(parsed.label || String(tag == null ? "" : tag));
      return parsed.categoryLabel
        ? '<span class="tag-cat">' + esc(parsed.categoryLabel) + "</span>" + label
        : label;
    }).join("、") || "无标签";
  }

  function addTagRow(value, category) {
    var parsed;
    if (arguments.length === 0) parsed = { label: "", category: DEFAULT_CATEGORY };
    else if (category === undefined) parsed = decodeTag(value || "");
    else parsed = { label: value || "", category: category };
    var selected = parsed.category;
    // 历史数据里若有 L 分类的服务器标签，打开时归为未分类，避免管理端继续管理本地标签类别。
    if (selected === LOCAL_CATEGORY) selected = "";
    var row = document.createElement("div");
    row.className = "tag-row";
    row.innerHTML =
      '<div class="field"><input type="text" maxlength="60" data-tag-value placeholder="如 入门"></div>' +
      '<div class="field"><select data-tag-category>' + categoryOptionsHTML(selected) + "</select></div>" +
      '<button class="admin-btn danger" type="button" data-remove-tag>删除</button>';
    row.querySelector("[data-tag-value]").value = parsed.label || "";
    tagsBox.appendChild(row);
  }

  function clearTags() {
    tagsBox.innerHTML = "";
  }

  function numberToChinese(n) {
    var digits = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
    var num = Number(n);
    if (!isFinite(num) || num <= 0 || num > 9999 || String(n).length > 4) return String(n);
    if (num < 10) return digits[num];

    var result = "";
    if (num >= 1000) {
      result += digits[Math.floor(num / 1000)] + "千";
      num %= 1000;
      if (num > 0 && num < 100) result += "零";
    }
    if (num >= 100) {
      result += digits[Math.floor(num / 100)] + "百";
      num %= 100;
      if (num > 0 && num < 10) result += "零";
    }
    if (num >= 10) {
      var tens = Math.floor(num / 10);
      var ones = num % 10;
      result += (!result && tens === 1 ? "" : digits[tens]) + "十";
      if (ones) result += digits[ones];
    } else if (num > 0) {
      result += digits[num];
    }
    return result;
  }

  function titleFromId(id) {
    var value = String(id == null ? "" : id).replace(/\D/g, "");
    return value ? "第" + numberToChinese(value) + "课" : "";
  }

  function syncTitle() {
    fields.title.value = titleFromId(fields.id.value);
  }

  function nextDefaultId() {
    var used = {};
    lessons.forEach(function (l) { used[l.id] = true; });
    var n = 1;
    while (used[String(n)]) n += 1;
    return String(n);
  }

  async function quickCreate() {
    if (quickCreateBtn.disabled) return;
    quickCreateBtn.disabled = true;
    quickCreateBtn.textContent = "创建中…";
    setStatus("正在创建默认课程…", "");

    var id = nextDefaultId();
    var payload = {
      id: id,
      title: titleFromId(id),
      name: "未命名课程",
      status: "更新中",
      tags: [],
      intro: "",
      content: "",
      homework: "",
      handouts: [],
    };

    try {
      var response = await api("/api/admin/lessons", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response) return;
      if (!response.ok) {
        setStatus(await errorMessage(response), "error");
        return;
      }
      await loadLessons();
      var detail = await api("/api/admin/lesson/" + encodeURIComponent(id));
      if (detail && detail.ok) fillForm(await detail.json());
      setStatus("已新建课程 " + id + "，可直接编辑", "success");
    } catch (err) {
      setStatus("网络异常，请稍后重试", "error");
    } finally {
      quickCreateBtn.disabled = false;
      quickCreateBtn.textContent = "+ 新建默认课程";
    }
  }

  function renderList() {
    count.textContent = "共 " + lessons.length + " 门课程";
    if (!lessons.length) {
      list.innerHTML = '<div class="admin-empty">暂无课程，点击上方“新建默认课程”开始。</div>';
      return;
    }

    list.innerHTML = lessons.map(function (l) {
      var id = esc(l.id);
      var title = esc(l.title || "未命名课时");
      var name = esc(l.name);
      var tagsHTML = tagListHTML(l.tags);
      var status = esc(l.status || "无状态");
      return '<div class="admin-row">' +
        '<span class="pid">' + id + '</span>' +
        '<span class="pname">' + title + ' - ' + name + '<small>' + status + ' · ' + tagsHTML + '</small></span>' +
        '<span class="admin-actions">' +
        '<button class="admin-btn" type="button" data-action="edit" data-id="' + id + '">编辑</button>' +
        '<button class="admin-btn danger" type="button" data-action="delete" data-id="' + id + '" data-name="' + name + '">删除</button>' +
        '</span></div>';
    }).join("");
  }

  async function loadLessons() {
    var response = await api("/api/admin/lessons");
    if (!response) return;
    if (!response.ok) {
      list.innerHTML = '<div class="admin-empty">' + esc(await errorMessage(response)) + '</div>';
      return;
    }
    var data = await response.json();
    lessons = data.items || [];
    renderList();
  }

  function resetForm() {
    editingId = null;
    form.reset();
    formTitle.textContent = "新增课程";
    submitBtn.textContent = "新增课程";
    clearTags();
    addTagRow();
    fields.handoutUrl.value = "";
    syncTitle();
    setStatus("");
  }

  function showEditor() {
    editorEmpty.hidden = true;
    editorBody.hidden = false;
  }

  function hideEditor() {
    resetForm();
    editorBody.hidden = true;
    editorEmpty.hidden = false;
  }

  function fillForm(l) {
    showEditor();
    editingId = l.id;
    fields.id.value = l.id || "";
    syncTitle();
    fields.name.value = l.name || "";
    fields.status.value = l.status || "";
    fields.intro.value = l.intro || "";
    fields.content.value = l.content || "";
    fields.homework.value = l.homework || "";

    clearTags();
    if (l.tags && l.tags.length) {
      l.tags.forEach(function (tag) {
        var parsed = decodeTag(tag);
        addTagRow(parsed.label, parsed.category);
      });
    } else {
      addTagRow();
    }

    fields.handoutUrl.value = l.handouts && l.handouts[0] ? (l.handouts[0].url || "") : "";

    formTitle.textContent = "编辑课程 " + l.id;
    submitBtn.textContent = "保存修改";
    setStatus("");
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function editLesson(id) {
    var response = await api("/api/admin/lesson/" + encodeURIComponent(id));
    if (!response) return;
    if (!response.ok) {
      setStatus(await errorMessage(response), "error");
      return;
    }
    fillForm(await response.json());
  }

  function openDeleteModal(id, name) {
    pendingDelete = { id: id, name: name || id };
    deleteModalText.textContent = "确定删除课程 " + id + " - " + pendingDelete.name + " 吗？该操作不可撤销。";
    deleteModal.hidden = false;
    confirmDeleteBtn.focus();
  }

  function closeDeleteModal() {
    pendingDelete = null;
    deleteModal.hidden = true;
  }

  async function deleteLesson(id) {
    closeDeleteModal();
    var response = await api("/api/admin/lesson/" + encodeURIComponent(id), { method: "DELETE" });
    if (!response) return;
    if (!response.ok) {
      setStatus(await errorMessage(response), "error");
      return;
    }
    if (editingId === id) hideEditor();
    await loadLessons();
    setStatus("已删除课程 " + id, "success");
  }

  function collectPayload() {
    var id = fields.id.value.trim();
    if (!/^[0-9]{1,40}$/.test(id)) throw new Error("课程编号只能是数字，且不超过 40 位");
    syncTitle();
    var title = fields.title.value.trim();
    if (!title) throw new Error("课时名不能为空");
    var name = fields.name.value.trim();
    if (!name) throw new Error("课程名不能为空");

    var tags = [];
    Array.prototype.forEach.call(tagsBox.querySelectorAll(".tag-row"), function (row) {
      var label = row.querySelector("[data-tag-value]").value.trim();
      var select = row.querySelector("[data-tag-category]");
      var category = select ? select.value : "";
      if (!label) return;
      var tag = encodeTag(label, category);
      if (tags.indexOf(tag) === -1) tags.push(tag);
    });
    if (tags.length > 30) throw new Error("课程标签最多 30 个");

    var handoutUrl = fields.handoutUrl.value.trim();
    var handouts = handoutUrl
      ? [{ label: title + "-课堂讲义", url: handoutUrl, tip: "" }]
      : [];

    return {
      id: id,
      title: title,
      name: name,
      status: fields.status.value.trim(),
      tags: tags,
      intro: fields.intro.value,
      content: fields.content.value,
      homework: fields.homework.value,
      handouts: handouts,
    };
  }

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    setStatus("");

    var payload;
    try {
      payload = collectPayload();
    } catch (err) {
      setStatus(err.message, "error");
      return;
    }

    setBusy(true);
    var isEdit = !!editingId;
    var url = isEdit
      ? "/api/admin/lesson/" + encodeURIComponent(editingId)
      : "/api/admin/lessons";

    try {
      var response = await api(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response) return;
      if (!response.ok) {
        setStatus(await errorMessage(response), "error");
        return;
      }
      var result = {};
      try { result = await response.json(); } catch (err) {}
      await loadLessons();
      if (isEdit) {
        var savedId = result.id || payload.id;
        if (savedId !== editingId) {
          editingId = savedId;
          fields.id.value = savedId;
          formTitle.textContent = "编辑课程 " + savedId;
        }
        setStatus(result.renamed ? "已保存修改，编号已改为 " + savedId : "已保存修改 " + savedId, "success");
      } else {
        var newId = result.id || payload.id;
        resetForm();
        setStatus("已新增课程 " + newId, "success");
      }
    } catch (err) {
      setStatus("网络异常，请稍后重试", "error");
    } finally {
      setBusy(false);
    }
  });

  list.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-action]");
    if (!btn) return;
    var id = btn.getAttribute("data-id");
    if (btn.getAttribute("data-action") === "edit") editLesson(id);
    else openDeleteModal(id, btn.getAttribute("data-name"));
  });

  tagsBox.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-remove-tag]");
    if (!btn) return;
    var row = btn.closest(".tag-row");
    if (row) row.remove();
  });

  addTagBtn.addEventListener("click", function () { addTagRow(); });
  quickCreateBtn.addEventListener("click", quickCreate);

  fields.id.addEventListener("input", function () {
    this.value = this.value.replace(/\D/g, "");
    syncTitle();
  });

  confirmDeleteBtn.addEventListener("click", function () {
    if (pendingDelete) deleteLesson(pendingDelete.id);
  });
  cancelDeleteBtn.addEventListener("click", closeDeleteModal);
  deleteModal.addEventListener("click", function (e) {
    if (e.target === deleteModal) closeDeleteModal();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !deleteModal.hidden) closeDeleteModal();
  });

  resetBtn.addEventListener("click", hideEditor);

  logoutBtn.addEventListener("click", function () {
    fetch(authLogoutUrl, { method: "POST", credentials: "same-origin" })
      .finally(function () { window.location.replace(authLoginUrl); });
  });

  fetch(authSessionUrl, { credentials: "same-origin" })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (!d || !d.authenticated) {
        window.location.replace(authLoginUrl);
        return;
      }
      hideEditor();
      return loadLessons();
    })
    .catch(function () {
      setStatus("会话检查失败，请刷新重试", "error");
    });
})();
