// StudyBuddy - SPA (Vanilla JS)
// ملاحظة: المشروع متعمد يكون بسيط، بدون تعقيد زيادة.

(function () {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const STORAGE_KEY = "studybuddy_v1";

  // ---------- Helpers ----------
  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function safeParse(json, fallback) {
    try { return JSON.parse(json); } catch (e) { return fallback; }
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function daysBetween(isoA, isoB) {
    // isoA, isoB: YYYY-MM-DD
    const a = new Date(isoA + "T00:00:00");
    const b = new Date(isoB + "T00:00:00");
    const ms = b.getTime() - a.getTime();
    return Math.round(ms / (1000 * 60 * 60 * 24));
  }

  function weekStartSaturday(d = new Date()) {
    // week = Sat..Fri (0=Sun,6=Sat)
    const day = d.getDay();
    // how many days to go back to Saturday:
    const back = (day + 1) % 7; // Sun->1, Mon->2, ... Sat->0
    const start = new Date(d);
    start.setDate(d.getDate() - back);
    start.setHours(0,0,0,0);
    return start;
  }

  function formatWeekLabel(weekStartISO) {
    const start = new Date(weekStartISO + "T00:00:00");
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(start.getDate())}/${pad(start.getMonth()+1)} - ${pad(end.getDate())}/${pad(end.getMonth()+1)}`;
  }

  function priorityRank(p) {
    if (p === "High") return 3;
    if (p === "Medium") return 2;
    return 1;
  }

  // ---------- State ----------
  const defaultState = {
    tasks: [],
    habits: [],
    favorites: [],
    settings: { theme: "light" },
    weekStartDate: null, // YYYY-MM-DD
  };

  let state = loadState();

  function loadState() {
    const raw = localStorage.getItem(STORAGE_KEY);
    const s = raw ? safeParse(raw, null) : null;
    const merged = Object.assign({}, defaultState, s || {});
    if (!merged.settings) merged.settings = { theme: "light" };
    if (!Array.isArray(merged.tasks)) merged.tasks = [];
    if (!Array.isArray(merged.habits)) merged.habits = [];
    if (!Array.isArray(merged.favorites)) merged.favorites = [];
    return merged;
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  // Weekly reset logic (simple but clear)
  function ensureWeek() {
    const start = weekStartSaturday(new Date());
    const iso = start.toISOString().slice(0, 10);
    if (!state.weekStartDate) {
      state.weekStartDate = iso;
      // init habits progress arrays if missing
      state.habits.forEach(h => {
        if (!Array.isArray(h.progress) || h.progress.length !== 7) {
          h.progress = [false,false,false,false,false,false,false];
        }
      });
      saveState();
      return;
    }

    if (state.weekStartDate !== iso) {
      // new week -> reset progress
      state.weekStartDate = iso;
      state.habits.forEach(h => {
        h.progress = [false,false,false,false,false,false,false];
      });
      saveState();
    }
  }

  ensureWeek();

  // ---------- Navigation (SPA) ----------
  const sections = ["dashboard","tasks","habits","resources","settings"];
  const navLinks = $$(".nav-link");
  const nav = $("#nav");
  const hamburgerBtn = $("#hamburgerBtn");

  hamburgerBtn.addEventListener("click", () => {
    nav.classList.toggle("show");
  });

  navLinks.forEach(link => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const target = link.getAttribute("data-target");
      showSection(target);
      nav.classList.remove("show");
    });
  });

  function showSection(id) {
    sections.forEach(s => {
      const el = document.getElementById(s);
      if (!el) return;
      el.classList.toggle("hidden", s !== id);
    });
    navLinks.forEach(a => {
      a.classList.toggle("active", a.getAttribute("data-target") === id);
    });

    // small refresh per section
    if (id === "dashboard") renderDashboard();
    if (id === "tasks") renderTasks();
    if (id === "habits") renderHabits();
    if (id === "resources") renderResourcesUIOnly();
    if (id === "settings") renderSettings();
  }

  // ---------- Theme ----------
  function applyTheme() {
    document.body.classList.toggle("dark", state.settings.theme === "dark");
  }

  applyTheme();

  // ---------- Tasks ----------
  let editingTaskId = null;

  const taskForm = $("#taskForm");
  const tTitle = $("#tTitle");
  const tDue = $("#tDue");
  const tDesc = $("#tDesc");
  const tPriority = $("#tPriority");
  const tCategory = $("#tCategory");
  const taskErr = $("#taskErr");
  const taskSubmitBtn = $("#taskSubmitBtn");
  const taskFormTitle = $("#taskFormTitle");

  const tasksList = $("#tasksList");
  const tasksEmpty = $("#tasksEmpty");

  const filterStatus = $("#filterStatus");
  const filterCategory = $("#filterCategory");
  const sortBy = $("#sortBy");

  taskForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const title = tTitle.value.trim();
    const dueDate = tDue.value;
    const desc = tDesc.value.trim();
    const priority = tPriority.value;
    const category = tCategory.value.trim();

    if (!title || !dueDate) {
      taskErr.hidden = false;
      return;
    }
    taskErr.hidden = true;

    if (editingTaskId) {
      const t = state.tasks.find(x => x.id === editingTaskId);
      if (t) {
        t.title = title;
        t.dueDate = dueDate;
        t.description = desc;
        t.priority = priority;
        t.category = category;
      }
      editingTaskId = null;
      taskSubmitBtn.textContent = "Add";
      taskFormTitle.textContent = "إضافة مهمة";
    } else {
      state.tasks.push({
        id: uid(),
        title,
        dueDate,
        description: desc,
        priority,
        category,
        completed: false
      });
    }

    saveState();
    taskForm.reset();
    tPriority.value = "Medium";
    renderTasks();
    renderDashboard();
  });

  // Filters
  [filterStatus, filterCategory, sortBy].forEach(el => {
    el.addEventListener("input", () => renderTasks());
    el.addEventListener("change", () => renderTasks());
  });

  // Delegation on list
  tasksList.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const action = btn.getAttribute("data-action");
    const id = btn.getAttribute("data-id");
    if (!action || !id) return;

    const task = state.tasks.find(t => t.id === id);
    if (!task) return;

    if (action === "toggle") {
      task.completed = !task.completed;
      saveState();
      renderTasks();
      renderDashboard();
      return;
    }

    if (action === "edit") {
      editingTaskId = id;
      tTitle.value = task.title;
      tDue.value = task.dueDate;
      tDesc.value = task.description || "";
      tPriority.value = task.priority || "Medium";
      tCategory.value = task.category || "";
      taskSubmitBtn.textContent = "Save";
      taskFormTitle.textContent = "تعديل مهمة";
      // scroll a bit to form
      document.getElementById("tasks").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    if (action === "delete") {
      if (!confirm("حذف المهمة؟")) return;
      state.tasks = state.tasks.filter(t => t.id !== id);
      // if we were editing it
      if (editingTaskId === id) {
        editingTaskId = null;
        taskForm.reset();
        tPriority.value = "Medium";
        taskSubmitBtn.textContent = "Add";
        taskFormTitle.textContent = "إضافة مهمة";
      }
      saveState();
      renderTasks();
      renderDashboard();
      return;
    }
  });

  function getFilteredSortedTasks() {
    const status = filterStatus.value;
    const catText = filterCategory.value.trim().toLowerCase();
    const sort = sortBy.value;

    let list = state.tasks.slice();

    if (status === "active") list = list.filter(t => !t.completed);
    if (status === "completed") list = list.filter(t => t.completed);

    if (catText) list = list.filter(t => (t.category || "").toLowerCase().includes(catText));

    if (sort === "dueDate") {
      list.sort((a,b) => (a.dueDate || "").localeCompare(b.dueDate || ""));
    } else {
      list.sort((a,b) => priorityRank(b.priority) - priorityRank(a.priority));
    }

    return list;
  }

  function renderTasks() {
    const list = getFilteredSortedTasks();

    tasksList.innerHTML = "";
    tasksEmpty.hidden = list.length !== 0;

    list.forEach(t => {
      const card = document.createElement("div");
      card.className = "card task-card";

      const top = document.createElement("div");
      top.className = "row-between";

      const title = document.createElement("div");
      title.innerHTML = `<strong>${escapeHtml(t.title)}</strong>
        <div class="muted tiny">${escapeHtml(t.category || "بدون فئة")}</div>`;

      const badge = document.createElement("span");
      badge.className = "badge " + (t.priority || "low").toLowerCase();
      badge.textContent = t.priority || "Low";

      top.appendChild(title);
      top.appendChild(badge);

      const meta = document.createElement("div");
      const status = t.completed ? "✅ مكتملة" : "⏳ فعّالة";
      meta.className = "muted tiny";
      meta.textContent = `Due: ${t.dueDate} • ${status}`;

      const desc = document.createElement("div");
      desc.className = "tiny";
      desc.textContent = t.description ? t.description : "";

      const actions = document.createElement("div");
      actions.className = "actions";

      actions.innerHTML = `
        <button class="btn secondary" data-action="toggle" data-id="${t.id}">${t.completed ? "Uncomplete" : "Complete"}</button>
        <button class="btn secondary" data-action="edit" data-id="${t.id}">Edit</button>
        <button class="btn danger" data-action="delete" data-id="${t.id}">Delete</button>
      `;

      card.appendChild(top);
      card.appendChild(meta);
      if (t.description) card.appendChild(desc);
      card.appendChild(actions);

      tasksList.appendChild(card);
    });
  }

  // Quick add from Dashboard
  const quickTaskForm = $("#quickTaskForm");
  const quickTitle = $("#quickTitle");
  const quickDue = $("#quickDue");
  const quickErr = $("#quickErr");

  quickTaskForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = quickTitle.value.trim();
    const due = quickDue.value;

    if (!title || !due) {
      quickErr.hidden = false;
      return;
    }
    quickErr.hidden = true;

    state.tasks.push({
      id: uid(),
      title,
      dueDate: due,
      description: "",
      priority: "Medium",
      category: "",
      completed: false
    });
    saveState();
    quickTaskForm.reset();
    renderDashboard();
  });

  // ---------- Habits ----------
  const habitForm = $("#habitForm");
  const hName = $("#hName");
  const hGoal = $("#hGoal");
  const habitErr = $("#habitErr");

  const habitsList = $("#habitsList");
  const habitsEmpty = $("#habitsEmpty");
  const habitsSummary = $("#habitsSummary");
  const weekLabel = $("#weekLabel");

  const DAYS = ["Sat","Sun","Mon","Tue","Wed","Thu","Fri"];

  habitForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = hName.value.trim();
    const goal = Number(hGoal.value);

    if (!name || !(goal >= 1 && goal <= 7)) {
      habitErr.hidden = false;
      return;
    }
    habitErr.hidden = true;

    state.habits.push({
      id: uid(),
      name,
      goal,
      progress: [false,false,false,false,false,false,false]
    });
    saveState();
    habitForm.reset();
    hGoal.value = 3;
    renderHabits();
    renderDashboard();
  });

  habitsList.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;

    const hid = btn.getAttribute("data-hid");
    const dayIndex = btn.getAttribute("data-day");
    const action = btn.getAttribute("data-action");

    if (!hid) return;
    const habit = state.habits.find(h => h.id === hid);
    if (!habit) return;

    if (action === "toggle-day") {
      const i = Number(dayIndex);
      habit.progress[i] = !habit.progress[i];
      saveState();
      renderHabits();
      renderDashboard();
      return;
    }

    if (action === "delete-habit") {
      if (!confirm("حذف العادة؟")) return;
      state.habits = state.habits.filter(h => h.id !== hid);
      saveState();
      renderHabits();
      renderDashboard();
      return;
    }
  });

  function countTrue(arr) {
    return arr.reduce((acc, v) => acc + (v ? 1 : 0), 0);
  }

  function renderHabits() {
    ensureWeek();
    weekLabel.textContent = "Week: " + formatWeekLabel(state.weekStartDate);

    habitsList.innerHTML = "";
    habitsEmpty.hidden = state.habits.length !== 0;

    let achieved = 0;

    state.habits.forEach(h => {
      if (!Array.isArray(h.progress) || h.progress.length !== 7) {
        h.progress = [false,false,false,false,false,false,false];
      }

      const checked = countTrue(h.progress);
      if (checked >= Number(h.goal)) achieved++;

      const card = document.createElement("div");
      card.className = "card";

      const head = document.createElement("div");
      head.className = "row-between";
      head.innerHTML = `
        <div>
          <strong>${escapeHtml(h.name)}</strong>
          <div class="muted tiny">Goal: ${h.goal} أيام</div>
        </div>
        <button class="btn danger" data-action="delete-habit" data-hid="${h.id}">Delete</button>
      `;

      const daysWrap = document.createElement("div");
      daysWrap.className = "habit-days";

      for (let i = 0; i < 7; i++) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "day-btn" + (h.progress[i] ? " on" : "");
        b.textContent = DAYS[i];
        b.setAttribute("data-action", "toggle-day");
        b.setAttribute("data-hid", h.id);
        b.setAttribute("data-day", String(i));
        daysWrap.appendChild(b);
      }

      const line = document.createElement("div");
      line.className = "muted tiny";
      line.textContent = `${checked} / ${h.goal}`;

      card.appendChild(head);
      card.appendChild(daysWrap);
      card.appendChild(line);

      habitsList.appendChild(card);
    });

    habitsSummary.textContent = `${achieved} / ${state.habits.length}`;
  }

  // ---------- Resources ----------
  let resourcesData = null; // loaded via fetch once
  const resLoading = $("#resLoading");
  const resError = $("#resError");
  const resourcesList = $("#resourcesList");
  const resourcesEmpty = $("#resourcesEmpty");
  const resSearch = $("#resSearch");
  const resCategory = $("#resCategory");

  resSearch.addEventListener("input", () => renderResources());
  resCategory.addEventListener("change", () => renderResources());

  resourcesList.addEventListener("click", (e) => {
    const star = e.target.closest("[data-star]");
    if (!star) return;
    const id = Number(star.getAttribute("data-star"));
    if (!id) return;

    toggleFavorite(id);
    renderResources();
  });

  function toggleFavorite(id) {
    const i = state.favorites.indexOf(id);
    if (i >= 0) state.favorites.splice(i, 1);
    else state.favorites.push(id);
    saveState();
  }

  function renderResourcesUIOnly() {
    // only show proper UI; actual renderResources() when data loaded
    if (resourcesData) renderResources();
  }

  function buildCategoryOptions(list) {
    const cats = Array.from(new Set(list.map(x => x.category))).sort();
    resCategory.innerHTML = `<option value="all" selected>All</option>`;
    cats.forEach(c => {
      const o = document.createElement("option");
      o.value = c;
      o.textContent = c;
      resCategory.appendChild(o);
    });
  }

  function renderResources() {
    if (!resourcesData) return;
    const q = resSearch.value.trim().toLowerCase();
    const cat = resCategory.value;

    let list = resourcesData.slice();

    if (cat !== "all") list = list.filter(r => r.category === cat);
    if (q) {
      list = list.filter(r =>
        (r.title || "").toLowerCase().includes(q) ||
        (r.description || "").toLowerCase().includes(q)
      );
    }

    resourcesList.innerHTML = "";

    resourcesEmpty.classList.toggle("hidden", list.length !== 0);

    list.forEach(r => {
      const isFav = state.favorites.includes(r.id);
      const card = document.createElement("div");
      card.className = "card";

      card.innerHTML = `
        <div class="row-between">
          <div>
            <strong>${escapeHtml(r.title)}</strong>
            <div class="muted tiny">${escapeHtml(r.category)}</div>
          </div>
          <div class="star" data-star="${r.id}" title="Favorite">${isFav ? "⭐" : "☆"}</div>
        </div>
        <p class="tiny">${escapeHtml(r.description || "")}</p>
        <a class="muted tiny" href="${escapeAttr(r.link)}" target="_blank" rel="noreferrer">Open link</a>
      `;

      resourcesList.appendChild(card);
    });
  }

  async function loadResources() {
    resLoading.classList.remove("hidden");
    resError.classList.add("hidden");
    resourcesList.classList.add("hidden");
    resourcesEmpty.classList.add("hidden");

    try {
      const resp = await fetch("./resources.json", { cache: "no-store" });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      const data = await resp.json();

      if (!Array.isArray(data)) throw new Error("Bad JSON shape");

      resourcesData = data;
      buildCategoryOptions(resourcesData);

      resLoading.classList.add("hidden");
      resourcesList.classList.remove("hidden");

      renderResources();
    } catch (err) {
      resLoading.classList.add("hidden");
      resError.classList.remove("hidden");
      // keep it simple: don't log too much
    }
  }

  // ---------- Dashboard ----------
  const dashSoon = $("#dashSoon");
  const dashCompleted = $("#dashCompleted");
  const dashHabitsOk = $("#dashHabitsOk");
  const dashProgressLabel = $("#dashProgressLabel");
  const dashProgressBar = $("#dashProgressBar");
  const dashTodayList = $("#dashTodayList");

  function renderDashboard() {
    const total = state.tasks.length;
    const completed = state.tasks.filter(t => t.completed).length;

    const today = todayISO();
    const soon = state.tasks.filter(t => {
      if (t.completed) return false;
      if (!t.dueDate) return false;
      const diff = daysBetween(today, t.dueDate);
      return diff >= 0 && diff <= 3;
    }).length;

    // tasks due today or within 2 days (including overdue? keep it simple: 0..2)
    const todayTasks = state.tasks
      .filter(t => !t.completed && t.dueDate)
      .map(t => ({ t, diff: daysBetween(today, t.dueDate) }))
      .filter(x => x.diff >= 0 && x.diff <= 2)
      .sort((a,b) => a.t.dueDate.localeCompare(b.t.dueDate))
      .slice(0, 8);

    dashSoon.textContent = String(soon);
    dashCompleted.textContent = String(completed);

    // habits achieved this week
    let achieved = 0;
    state.habits.forEach(h => {
      const checked = Array.isArray(h.progress) ? h.progress.filter(Boolean).length : 0;
      if (checked >= Number(h.goal)) achieved++;
    });
    dashHabitsOk.textContent = String(achieved);

    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
    dashProgressLabel.textContent = percent + "%";
    dashProgressBar.style.width = percent + "%";

    dashTodayList.innerHTML = "";
    if (todayTasks.length === 0) {
      const li = document.createElement("li");
      li.textContent = "لا يوجد مهام قريبة.";
      dashTodayList.appendChild(li);
    } else {
      todayTasks.forEach(x => {
        const li = document.createElement("li");
        li.innerHTML = `<strong>${escapeHtml(x.t.title)}</strong> <span class="muted tiny">(${x.t.dueDate})</span>`;
        dashTodayList.appendChild(li);
      });
    }
  }

  // ---------- Settings ----------
  const themeBtn = $("#themeBtn");
  const resetBtn = $("#resetBtn");

  themeBtn.addEventListener("click", () => {
    state.settings.theme = (state.settings.theme === "dark") ? "light" : "dark";
    saveState();
    applyTheme();
  });

  resetBtn.addEventListener("click", () => {
    if (!confirm("متأكد من Reset؟")) return;
    localStorage.removeItem(STORAGE_KEY);
    state = loadState();
    ensureWeek();
    applyTheme();
    // reset some UI bits
    editingTaskId = null;
    taskForm.reset();
    tPriority.value = "Medium";
    taskSubmitBtn.textContent = "Add";
    taskFormTitle.textContent = "إضافة مهمة";
    renderAll();
  });

  function renderSettings() {
    // currently nothing extra
  }

  // ---------- Escaping (basic) ----------
  function escapeHtml(str) {
    return String(str)
      .replaceAll("&","&amp;")
      .replaceAll("<","&lt;")
      .replaceAll(">","&gt;")
      .replaceAll('"',"&quot;")
      .replaceAll("'","&#039;");
  }
  function escapeAttr(str) {
    return escapeHtml(str).replaceAll("`","");
  }

  // ---------- Init ----------
  function renderAll() {
    renderDashboard();
    renderTasks();
    renderHabits();
    // resources render after load
  }

  renderAll();
  loadResources(); // async fetch

  // default due date quick add to today (optional)
  $("#quickDue").value = todayISO();
  $("#tDue").value = todayISO();
  $("#weekLabel").textContent = "Week: " + formatWeekLabel(state.weekStartDate);
})();