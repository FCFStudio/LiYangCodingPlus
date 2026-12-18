(function () {
  var devMode = !!window.LIYANG_DEV_MODE;
  var authSessionUrl = devMode ? "/api/developer/session" : "/api/admin/session";
  var authLogoutUrl = devMode ? "/api/developer/logout" : "/api/admin/logout";
  var authLoginUrl = devMode ? "/open/developer/" : "/open/admin/";

  var form = document.getElementById("problemForm");
  var list = document.getElementById("problemList");
  var count = document.getElementById("problemCount");
  var formTitle = document.getElementById("formTitle");
  var statusBar = document.getElementById("formStatus");
  var samplesBox = document.getElementById("samplesBox");
  var tagsBox = document.getElementById("tagsBox");
  var submitBtn = document.getElementById("submitBtn");
  var resetBtn = document.getElementById("resetBtn");
  var addSampleBtn = document.getElementById("addSampleBtn");
  var addTagBtn = document.getElementById("addTagBtn");
  var logoutBtn = document.getElementById("logoutBtn");
  var quickCreateBtn = document.getElementById("quickCreateBtn");
  var solutionSource = document.getElementById("solutionSource");
  var deleteModal = document.getElementById("deleteModal");
  var deleteModalText = document.getElementById("deleteModalText");
  var confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
  var cancelDeleteBtn = document.getElementById("cancelDeleteBtn");
  var editorEmpty = document.getElementById("editorEmpty");
  var editorBody = document.getElementById("editorBody");

  var fields = {
    id: document.getElementById("fId"),
    name: document.getElementById("fName"),
    description: document.getElementById("fDescription"),
    inputFormat: document.getElementById("fInputFormat"),
    outputFormat: document.getElementById("fOutputFormat"),
    hint: document.getElementById("fHint"),
    solutionsBox: document.getElementById("solutionsBox"),
    addSolutionBtn: document.getElementById("addSolutionBtn"),
  };
  var solutionsBox = fields.solutionsBox;
  var addSolutionBtn = fields.addSolutionBtn;

  var SOLUTION_LANGUAGES = [
    { value: "cpp", label: "C++" },
    { value: "python", label: "Python" },
    { value: "java", label: "Java" },
    { value: "c", label: "C" },
  ];
  var DEFAULT_SOLUTION_LANGUAGE = "cpp";

  function escapeHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var esc = escapeHTML;
  var editingId = null;
  var problems = [];
  var pendingDelete = null;

  var lastWriteTransferred = false;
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
    submitBtn.textContent = busy ? "保存中…" : (editingId ? "保存修改" : "新增问题");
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

  function addSampleRow(input, output) {
    var row = document.createElement("div");
    row.className = "sample-row";
    row.innerHTML =
      '<div class="field"><label>输入样例</label><textarea data-sample-input placeholder="可留空"></textarea></div>' +
      '<div class="field"><label>输出样例</label><textarea data-sample-output placeholder="可留空"></textarea></div>' +
      '<button class="admin-btn danger" type="button" data-remove-sample>删除</button>';
    row.querySelector("[data-sample-input]").value = input || "";
    row.querySelector("[data-sample-output]").value = output || "";
    samplesBox.appendChild(row);
  }

  function clearSamples() {
    samplesBox.innerHTML = "";
  }

  function addSolutionRow(language, code) {
    var lang = SOLUTION_LANGUAGES.some(function (item) { return item.value === language; })
      ? language
      : DEFAULT_SOLUTION_LANGUAGE;

    var row = document.createElement("div");
    row.className = "solution-row";
    row.style.display = "flex";
    row.style.flexWrap = "wrap";
    row.style.gap = "10px";
    row.style.alignItems = "flex-start";

    var langField = document.createElement("div");
    langField.className = "field";
    langField.style.flex = "0 0 110px";
    var select = document.createElement("select");
    select.setAttribute("data-sol-lang", "");
    SOLUTION_LANGUAGES.forEach(function (item) {
      var option = document.createElement("option");
      option.value = item.value;
      option.textContent = item.label;
      if (item.value === lang) option.selected = true;
      select.appendChild(option);
    });
    langField.appendChild(select);

    var codeField = document.createElement("div");
    codeField.className = "field";
    codeField.style.flex = "1 1 320px";
    codeField.style.minWidth = "0";
    var textarea = document.createElement("textarea");
    textarea.className = "code";
    textarea.style.minHeight = "120px";
    textarea.setAttribute("data-sol-code", "");
    textarea.placeholder = "可留空；留空的题解不会保存";
    textarea.value = code == null ? "" : String(code);
    codeField.appendChild(textarea);

    var removeBtn = document.createElement("button");
    removeBtn.className = "admin-btn danger";
    removeBtn.type = "button";
    removeBtn.setAttribute("data-remove-solution", "");
    removeBtn.textContent = "删除";

    row.appendChild(langField);
    row.appendChild(codeField);
    row.appendChild(removeBtn);
    solutionsBox.appendChild(row);
    return row;
  }

  function clearSolutions() {
    solutionsBox.innerHTML = "";
  }

  function currentSolutionCode() {
    var rows = solutionsBox.querySelectorAll(".solution-row");
    var firstCode = "";
    for (var i = 0; i < rows.length; i += 1) {
      var textarea = rows[i].querySelector("[data-sol-code]");
      if (!textarea) continue;
      if (i === 0) firstCode = textarea.value;
      if (textarea.value.trim()) return textarea.value;
    }
    return firstCode;
  }

  // 标签分类元数据由 /nav.js 提供；这里保留兜底实现，避免脚本加载顺序导致下拉为空。
  var tagMeta = window.LiYangTagMeta || null;
  var TAG_KIND = "problem";
  // 本地标签类别（L）只用于用户在自己浏览器加的标签，不出现在管理端选项里。
  var LOCAL_CATEGORY = "L";
  var DEFAULT_CATEGORY = "";
  var FALLBACK_OPTIONS = [
    { value: "D", label: "难度类别（暂未启用）" },
    { value: "S", label: "来源" },
    { value: "A", label: "算法" },
    { value: "N", label: "特殊提醒" },
    { value: "O", label: "非原题标签" },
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

  function updatePreview() {
    var panels = {
      description: fields.description.value,
      inputFormat: fields.inputFormat.value,
      outputFormat: fields.outputFormat.value,
      hint: fields.hint.value,
    };

    Object.keys(panels).forEach(function (key) {
      var panel = document.querySelector('[data-preview-panel="' + key + '"]');
      if (!panel) return;
      var text = panels[key];
      if (text.trim() && typeof renderMD === "function") {
        panel.innerHTML = renderMD(text);
      } else {
        panel.innerHTML = '<p class="preview-empty">暂无内容，填写后在上方选项卡查看。</p>';
      }
    });

    var code = currentSolutionCode();
    if (solutionSource) solutionSource.textContent = code;
    if (code.trim() && typeof renderSolution === "function") {
      renderSolution();
    } else if (code.trim()) {
      document.getElementById("solutionCode").textContent = code;
      document.getElementById("solutionGutter").textContent = "";
    } else {
      document.getElementById("solutionCode").textContent = "暂无题解源码";
      document.getElementById("solutionGutter").textContent = "";
    }
  }

  function nextDefaultId() {
    var used = {};
    problems.forEach(function (p) { used[p.id] = true; });
    var n = 1;
    while (used[String(n).padStart(4, "0")]) n += 1;
    return String(n).padStart(4, "0");
  }

  async function quickCreate() {
    if (quickCreateBtn.disabled) return;
    quickCreateBtn.disabled = true;
    quickCreateBtn.textContent = "创建中…";
    setStatus("正在创建默认问题…", "");

    var id = nextDefaultId();
    var payload = {
      id: id,
      name: "未命名",
      description: "",
      inputFormat: "",
      outputFormat: "",
      hint: "",
      solution: "",
      solutions: [],
      tags: [],
      samples: [],
    };

    try {
      var response = await api("/api/admin/problems", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response) return;
      if (!response.ok) {
        setStatus(await errorMessage(response), "error");
        return;
      }
      await loadProblems();
      var detail = await api("/api/admin/problem/" + encodeURIComponent(id));
      if (detail && detail.ok) fillForm(await detail.json());
      setStatus("已新建问题 " + id + "，可直接编辑", "success");
    } catch (err) {
      setStatus("网络异常，请稍后重试", "error");
    } finally {
      quickCreateBtn.disabled = false;
      quickCreateBtn.textContent = "+ 新建默认问题";
    }
  }

  function renderList() {
    if (!problems.length) {
      list.innerHTML = '<div class="admin-empty">暂无问题，点击上方“新建默认问题”开始。</div>';
      return;
    }

    list.innerHTML = problems.map(function (p) {
      var id = esc(p.id);
      var name = esc(p.name);
      var tagsHTML = tagListHTML(p.tags);
      return '<div class="admin-row">' +
        '<span class="pid">' + id + '</span>' +
        '<span class="pname">' + name + '<small>' + tagsHTML + '</small></span>' +
        '<span class="admin-actions">' +
        '<button class="admin-btn" type="button" data-action="edit" data-id="' + id + '">编辑</button>' +
        '<button class="admin-btn danger" type="button" data-action="delete" data-id="' + id + '" data-name="' + name + '">删除</button>' +
        '</span></div>';
    }).join("");
  }

  async function loadProblems() {
    var response = await api("/api/admin/problems");
    if (!response) return;
    if (!response.ok) {
      list.innerHTML = '<div class="admin-empty">' + esc(await errorMessage(response)) + '</div>';
      return;
    }
    var data = await response.json();
    problems = data.items || [];
    count.textContent = "共 " + problems.length + " 道问题";
    renderList();
  }

  function resetForm() {
    editingId = null;
    form.reset();
    fields.id.disabled = false;
    formTitle.textContent = "新增问题";
    submitBtn.textContent = "新增问题";
    clearSamples();
    addSampleRow();
    clearTags();
    addTagRow();
    clearSolutions();
    addSolutionRow();
    setStatus("");
    updatePreview();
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

  function fillForm(p) {
    showEditor();
    editingId = p.id;
    fields.id.value = p.id || "";
    fields.id.disabled = false;
    fields.name.value = p.name || "";
    fields.description.value = p.description || "";
    fields.inputFormat.value = p.inputFormat || "";
    fields.outputFormat.value = p.outputFormat || "";
    fields.hint.value = p.hint || "";

    clearSolutions();
    if (p.solutions && p.solutions.length) {
      p.solutions.forEach(function (s) { addSolutionRow(s.language, s.code); });
    } else if (p.solution) {
      addSolutionRow(DEFAULT_SOLUTION_LANGUAGE, p.solution);
    } else {
      addSolutionRow();
    }

    clearSamples();
    if (p.samples && p.samples.length) {
      p.samples.forEach(function (s) { addSampleRow(s.input, s.output); });
    } else {
      addSampleRow();
    }

    clearTags();
    if (p.tags && p.tags.length) {
      p.tags.forEach(function (tag) {
        var parsed = decodeTag(tag);
        addTagRow(parsed.label, parsed.category);
      });
    } else {
      addTagRow();
    }

    formTitle.textContent = "编辑问题 " + p.id;
    submitBtn.textContent = "保存修改";
    setStatus("");
    updatePreview();
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function editProblem(id) {
    var response = await api("/api/admin/problem/" + encodeURIComponent(id));
    if (!response) return;
    if (!response.ok) {
      setStatus(await errorMessage(response), "error");
      return;
    }
    fillForm(await response.json());
  }

  function openDeleteModal(id, name) {
    pendingDelete = { id: id, name: name || id };
    deleteModalText.textContent = "确定删除问题 " + id + " - " + pendingDelete.name + " 吗？该操作不可撤销。";
    deleteModal.hidden = false;
    confirmDeleteBtn.focus();
  }

  function closeDeleteModal() {
    pendingDelete = null;
    deleteModal.hidden = true;
  }

  async function deleteProblem(id, name) {
    closeDeleteModal();
    var response = await api("/api/admin/problem/" + encodeURIComponent(id), { method: "DELETE" });
    if (!response) return;
    if (!response.ok) {
      setStatus(await errorMessage(response), "error");
      return;
    }
    if (editingId === id) hideEditor();
    await loadProblems();
    setStatus("已删除问题 " + id, "success");
  }

  function collectPayload() {
    var tags = [];
    Array.prototype.forEach.call(tagsBox.querySelectorAll(".tag-row"), function (row) {
      var label = row.querySelector("[data-tag-value]").value.trim();
      var select = row.querySelector("[data-tag-category]");
      var category = select ? select.value : "";
      if (label) tags.push(encodeTag(label, category));
    });

    var samples = [];
    Array.prototype.forEach.call(samplesBox.querySelectorAll(".sample-row"), function (row) {
      var input = row.querySelector("[data-sample-input]").value;
      var output = row.querySelector("[data-sample-output]").value;
      if (input || output) samples.push({ input: input, output: output });
    });

    var solutions = [];
    Array.prototype.forEach.call(solutionsBox.querySelectorAll(".solution-row"), function (row) {
      var code = row.querySelector("[data-sol-code]").value;
      if (!code.trim()) return;
      var select = row.querySelector("[data-sol-lang]");
      var language = select ? select.value : DEFAULT_SOLUTION_LANGUAGE;
      solutions.push({ language: language, code: code });
    });

    return {
      id: fields.id.value.trim(),
      name: fields.name.value.trim(),
      tags: tags,
      description: fields.description.value,
      inputFormat: fields.inputFormat.value,
      outputFormat: fields.outputFormat.value,
      hint: fields.hint.value,
      samples: samples,
      solutions: solutions,
      solution: solutions.length ? solutions[0].code : "",
    };
  }

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    setStatus("");
    setBusy(true);

    var payload = collectPayload();
    var isEdit = !!editingId;
    var url = isEdit
      ? "/api/admin/problem/" + encodeURIComponent(editingId)
      : "/api/admin/problems";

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
      try { result = await response.json(); } catch (e) {}
      await loadProblems();
      if (isEdit) {
        var savedId = result.id || payload.id;
        if (savedId !== editingId) {
          editingId = savedId;
          fields.id.value = savedId;
          formTitle.textContent = "编辑问题 " + savedId;
        }
        setStatus(result.renamed ? "已保存修改，编号已改为 " + savedId : "已保存修改 " + savedId, "success");
      } else {
        var newId = result.id || payload.id;
        resetForm();
        setStatus("已新增问题 " + newId, "success");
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
    if (btn.getAttribute("data-action") === "edit") editProblem(id);
    else openDeleteModal(id, btn.getAttribute("data-name"));
  });

  samplesBox.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-remove-sample]");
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

  addSampleBtn.addEventListener("click", function () { addSampleRow(); });
  addTagBtn.addEventListener("click", function () { addTagRow(); });
  addSolutionBtn.addEventListener("click", function () { addSolutionRow(); });

  solutionsBox.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-remove-solution]");
    if (!btn) return;
    var row = btn.closest(".solution-row");
    if (row) row.remove();
    updatePreview();
  });

  solutionsBox.addEventListener("input", function (e) {
    if (e.target && e.target.matches("[data-sol-code]")) updatePreview();
  });
  solutionsBox.addEventListener("change", function (e) {
    if (e.target && e.target.matches("[data-sol-lang]")) updatePreview();
  });

  quickCreateBtn.addEventListener("click", quickCreate);

  fields.id.addEventListener("input", function () {
    this.value = this.value.replace(/\D/g, "");
  });

  ["description", "inputFormat", "outputFormat", "hint"].forEach(function (key) {
    fields[key].addEventListener("input", updatePreview);
  });
  // solution 相关输入由 solutionsBox 上的代理监听处理（data-sol-code / data-sol-lang）。

  document.querySelectorAll("[data-preview-tab]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var tab = btn.getAttribute("data-preview-tab");
      document.querySelectorAll("[data-preview-tab]").forEach(function (other) {
        other.classList.toggle("active", other === btn);
      });
      document.querySelectorAll("[data-preview-panel]").forEach(function (panel) {
        panel.hidden = panel.getAttribute("data-preview-panel") !== tab;
      });
    });
  });

  confirmDeleteBtn.addEventListener("click", function () {
    if (pendingDelete) deleteProblem(pendingDelete.id, pendingDelete.name);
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
      return loadProblems();
    })
    .catch(function () {
      setStatus("会话检查失败，请刷新重试", "error");
    });
})();
