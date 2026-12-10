(function () {
  var form = document.getElementById("lessonForm");
  var list = document.getElementById("lessonList");
  var count = document.getElementById("lessonCount");
  var formTitle = document.getElementById("formTitle");
  var statusBar = document.getElementById("formStatus");
  var tagsBox = document.getElementById("tagsBox");
  var handoutsBox = document.getElementById("handoutsBox");
  var submitBtn = document.getElementById("submitBtn");
  var resetBtn = document.getElementById("resetBtn");
  var addTagBtn = document.getElementById("addTagBtn");
  var addHandoutBtn = document.getElementById("addHandoutBtn");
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
    statusBar.textContent = text;
    statusBar.className = "status-bar" + (type ? " " + type : "");
  }

  function setBusy(busy) {
    submitBtn.disabled = busy;
    submitBtn.textContent = busy ? "保存中…" : (editingId ? "保存修改" : "新增课程");
  }

  async function api(path, options) {
    var response = await fetch(path, Object.assign({ credentials: "same-origin" }, options || {}));
    if (response.status === 401) {
      window.location.replace("/admin/");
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

  function addTagRow(value) {
    var row = document.createElement("div");
    row.className = "tag-row";
    row.innerHTML =
      '<div class="field"><input type="text" maxlength="40" data-tag-value placeholder="如 入门"></div>' +
      '<button class="admin-btn danger" type="button" data-remove-tag>删除</button>';
    row.querySelector("[data-tag-value]").value = value || "";
    tagsBox.appendChild(row);
  }

  function clearTags() {
    tagsBox.innerHTML = "";
  }

  function addHandoutRow(label, url, tip) {
    var row = document.createElement("div");
    row.className = "sample-row";
    row.style.gridTemplateColumns = "minmax(0,1fr) minmax(0,2fr) minmax(0,1fr) auto";
    row.innerHTML =
      '<div class="field"><label>显示名称</label><input type="text" maxlength="200" data-handout-label placeholder="如 第一课-课堂讲义.pdf"></div>' +
      '<div class="field"><label>链接地址</label><input type="text" maxlength="2000" data-handout-url placeholder="https://... 或 1.pdf"></div>' +
      '<div class="field"><label>说明</label><input type="text" maxlength="500" data-handout-tip placeholder="可留空"></div>' +
      '<button class="admin-btn danger" type="button" data-remove-handout>删除</button>';
    row.querySelector("[data-handout-label]").value = label || "";
    row.querySelector("[data-handout-url]").value = url || "";
    row.querySelector("[data-handout-tip]").value = tip || "";
    handoutsBox.appendChild(row);
  }

  function clearHandouts() {
    handoutsBox.innerHTML = "";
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
      title: "第" + id + "课",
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
      var tags = (l.tags || []).join("、") || "无标签";
      var status = esc(l.status || "无状态");
      return '<div class="admin-row">' +
        '<span class="pid">' + id + '</span>' +
        '<span class="pname">' + title + ' - ' + name + '<small>' + status + ' · ' + esc(tags) + '</small></span>' +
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
    clearHandouts();
    addHandoutRow();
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
    fields.title.value = l.title || "";
    fields.name.value = l.name || "";
    fields.status.value = l.status || "";
    fields.intro.value = l.intro || "";
    fields.content.value = l.content || "";
    fields.homework.value = l.homework || "";

    clearTags();
    if (l.tags && l.tags.length) {
      l.tags.forEach(function (tag) { addTagRow(tag); });
    } else {
      addTagRow();
    }

    clearHandouts();
    if (l.handouts && l.handouts.length) {
      l.handouts.forEach(function (h) { addHandoutRow(h.label, h.url, h.tip); });
    } else {
      addHandoutRow();
    }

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
    var title = fields.title.value.trim();
    if (!title) throw new Error("课时名不能为空");
    var name = fields.name.value.trim();
    if (!name) throw new Error("课程名不能为空");

    var tags = [];
    Array.prototype.forEach.call(tagsBox.querySelectorAll(".tag-row"), function (row) {
      var tag = row.querySelector("[data-tag-value]").value.trim();
      if (tag && tags.indexOf(tag) === -1) tags.push(tag);
    });
    if (tags.length > 30) throw new Error("课程标签最多 30 个");

    var handouts = [];
    Array.prototype.forEach.call(handoutsBox.querySelectorAll(".sample-row"), function (row) {
      var label = row.querySelector("[data-handout-label]").value.trim();
      var url = row.querySelector("[data-handout-url]").value.trim();
      var tip = row.querySelector("[data-handout-tip]").value.trim();
      if (!label && !url && !tip) return;
      if (!url) throw new Error("讲义链接不能为空");
      handouts.push({ label: label, url: url, tip: tip });
    });
    if (handouts.length > 30) throw new Error("课堂讲义最多 30 条");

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

  handoutsBox.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-remove-handout]");
    if (!btn) return;
    var row = btn.closest(".sample-row");
    if (row) row.remove();
  });

  tagsBox.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-remove-tag]");
    if (!btn) return;
    var row = btn.closest(".tag-row");
    if (row) row.remove();
  });

  addHandoutBtn.addEventListener("click", function () { addHandoutRow(); });
  addTagBtn.addEventListener("click", function () { addTagRow(); });
  quickCreateBtn.addEventListener("click", quickCreate);

  fields.id.addEventListener("input", function () {
    this.value = this.value.replace(/\D/g, "");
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
    fetch("/api/admin/logout", { method: "POST", credentials: "same-origin" })
      .finally(function () { window.location.replace("/admin/"); });
  });

  fetch("/api/admin/session", { credentials: "same-origin" })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (!d || !d.authenticated) {
        window.location.replace("/admin/");
        return;
      }
      hideEditor();
      return loadLessons();
    })
    .catch(function () {
      setStatus("会话检查失败，请刷新重试", "error");
    });
})();
