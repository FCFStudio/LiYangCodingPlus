(function () {
  var devMode = !!window.LIYANG_DEV_MODE;
  var authSessionUrl = devMode ? "/api/developer/session" : "/api/" + "admin/session";
  var authLogoutUrl = devMode ? "/api/developer/logout" : "/api/" + "admin/logout";
  var authLoginUrl = devMode ? "/open/developer/" : "/open/admin/";
  var lastWriteTransferred = false;

  var list = document.getElementById("announcementList");
  var count = document.getElementById("announcementCount");
  var statusBar = document.getElementById("statusBar");
  var quickAddBtn = document.getElementById("quickAddBtn");
  var logoutBtn = document.getElementById("logoutBtn");
  var deleteModal = document.getElementById("deleteModal");
  var deleteModalText = document.getElementById("deleteModalText");
  var confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
  var cancelDeleteBtn = document.getElementById("cancelDeleteBtn");

  var items = [];
  var editingId = null;
  var pendingDelete = null;

  function escapeHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var esc = escapeHTML;

  function today() {
    var d = new Date();
    return d.getFullYear() + "-" +
      String(d.getMonth() + 1).padStart(2, "0") + "-" +
      String(d.getDate()).padStart(2, "0");
  }

  function setStatus(text, type) {
    if (type === "success" && lastWriteTransferred) {
      text = "已移交开发者确认：" + text;
      lastWriteTransferred = false;
    }
    statusBar.textContent = text;
    statusBar.className = "status-bar" + (type ? " " + type : "");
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

  function renderList() {
    count.textContent = "共 " + items.filter(function (a) { return !a.draft; }).length + " 条公告";
    if (!items.length) {
      list.innerHTML = '<div class="admin-empty">暂无公告，点击“新增公告”开始。</div>';
      return;
    }

    list.innerHTML = items.map(function (a) {
      var id = a.id;
      var content = esc(a.content);
      var date = esc(a.date);

      if (String(editingId) === String(id)) {
        return '<div class="ann-row editing" data-row-id="' + id + '">' +
          '<div class="ann-edit-grid">' +
          '<div class="field"><label>公告内容</label><textarea data-ann-content maxlength="2000">' + content + '</textarea></div>' +
          '<div class="field"><label>日期</label><input type="date" data-ann-date value="' + date + '"></div>' +
          '</div>' +
          '<div class="ann-actions">' +
          '<button class="admin-btn primary" type="button" data-action="save" data-id="' + id + '">保存</button>' +
          '<button class="admin-btn" type="button" data-action="cancel">取消</button>' +
          '</div></div>';
      }

      return '<div class="ann-row" data-row-id="' + id + '">' +
        '<span class="ann-content">' + content + '</span>' +
        '<span class="ann-date">' + date + '</span>' +
        '<span class="ann-actions">' +
        '<button class="admin-btn" type="button" data-action="edit" data-id="' + id + '">编辑</button>' +
        '<button class="admin-btn danger" type="button" data-action="delete" data-id="' + id + '">删除</button>' +
        '</span></div>';
    }).join("");
  }

  async function loadAnnouncements() {
    var response = await api("/api/admin/announcements");
    if (!response) return;
    if (!response.ok) {
      list.innerHTML = '<div class="admin-empty">' + esc(await errorMessage(response)) + '</div>';
      return;
    }
    var data = await response.json();
    items = data.items || [];
    renderList();
  }

  function startEdit(id) {
    editingId = id;
    renderList();
    var row = list.querySelector('[data-row-id="' + id + '"]');
    if (row) {
      var field = row.querySelector("[data-ann-content]");
      if (field) {
        field.focus();
        field.setSelectionRange(field.value.length, field.value.length);
      }
    }
  }

  function quickAdd() {
    var draftId = "draft-" + Date.now();
    items.unshift({ id: draftId, content: "新公告", date: today(), draft: true });
    startEdit(draftId);
    setStatus("已添加草稿，保存后才会创建公告；取消不会写库", "");
  }

  function cancelEdit(id) {
    var item = items.find(function (a) { return String(a.id) === String(id); });
    if (item && item.draft) {
      items = items.filter(function (a) { return String(a.id) !== String(id); });
    }
    editingId = null;
    renderList();
    setStatus(item && item.draft ? "已取消，未创建公告" : "");
  }

  async function saveAnnouncement(id, row) {
    var content = row.querySelector("[data-ann-content]").value;
    var date = row.querySelector("[data-ann-date]").value;
    var item = items.find(function (a) { return String(a.id) === String(id); });
    var isDraft = !!(item && item.draft);
    setStatus("正在保存…", "");

    var response = await api(
      isDraft ? "/api/admin/announcements" : "/api/admin/announcement/" + encodeURIComponent(id),
      {
        method: isDraft ? "POST" : "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ content: content, date: date }),
      }
    );
    if (!response) return;
    if (!response.ok) {
      setStatus(await errorMessage(response), "error");
      return;
    }

    var data = await response.json();
    editingId = null;
    await loadAnnouncements();
    setStatus(isDraft ? "已新增公告 " + (data.id == null ? "" : data.id) : "已保存公告 " + id, "success");
  }

  function openDeleteModal(id, content) {
    pendingDelete = { id: id, content: content };
    deleteModalText.textContent = "确定删除公告 " + id + " 吗？\n" + content;
    deleteModal.hidden = false;
    confirmDeleteBtn.focus();
  }

  function closeDeleteModal() {
    pendingDelete = null;
    deleteModal.hidden = true;
  }

  async function deleteAnnouncement(id) {
    closeDeleteModal();
    var response = await api("/api/admin/announcement/" + encodeURIComponent(id), { method: "DELETE" });
    if (!response) return;
    if (!response.ok) {
      setStatus(await errorMessage(response), "error");
      return;
    }
    if (editingId === id) editingId = null;
    await loadAnnouncements();
    setStatus("已删除公告 " + id, "success");
  }

  list.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-action]");
    if (!btn) return;
    var action = btn.getAttribute("data-action");
    var id = btn.getAttribute("data-id");

    if (action === "edit") {
      startEdit(id);
    } else if (action === "cancel") {
      var row = btn.closest(".ann-row");
      cancelEdit(row ? row.getAttribute("data-row-id") : "");
    } else if (action === "save") {
      saveAnnouncement(id, btn.closest(".ann-row"));
    } else if (action === "delete") {
      var item = items.find(function (a) { return String(a.id) === String(id); });
      openDeleteModal(id, item ? item.content : "");
    }
  });

  quickAddBtn.addEventListener("click", quickAdd);

  confirmDeleteBtn.addEventListener("click", function () {
    if (pendingDelete) deleteAnnouncement(pendingDelete.id);
  });
  cancelDeleteBtn.addEventListener("click", closeDeleteModal);
  deleteModal.addEventListener("click", function (e) {
    if (e.target === deleteModal) closeDeleteModal();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !deleteModal.hidden) closeDeleteModal();
  });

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
      return loadAnnouncements();
    })
    .catch(function () {
      setStatus("会话检查失败，请刷新重试", "error");
    });
})();
