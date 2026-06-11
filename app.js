/* Rosey Chan Project Map — app logic (v3)
   Static site, no backend. Items (with subtasks), ticks and
   attachments persist in localStorage; Export/Import moves data. */

(function () {
  "use strict";

  // ============ state ============
  const STORE_KEY = "rosey-pm-v2"; // same key: v3 items are backwards-compatible
  const OLD_KEY = "rosey-pm-v1";
  const today = new Date();
  let viewYear = today.getFullYear();
  let viewMonth = today.getMonth();
  let activeProjects = new Set(PROJECTS.map(p => p.id));
  let drawerDate = null;
  let compareMode = false;
  let selectedDays = [];
  let deadlineSort = "date";
  let editingId = null;

  const projById = Object.fromEntries(PROJECTS.map(p => [p.id, p]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  function normalizeItem(it) {
    return {
      id: it.id || uid(),
      title: it.title || "Untitled",
      project: projById[it.project] ? it.project : PROJECTS[0].id,
      start: it.start || null,
      end: it.end || null,
      time: it.time || "",
      priority: it.priority || "",
      notes: it.notes || "",
      done: !!it.done,
      person: it.person || null,    // linked contact name (meetings)
      parent: it.parent || null,    // parent item id (subtasks)
      project2: (it.project2 && projById[it.project2] && it.project2 !== it.project) ? it.project2 : null,
      attachments: Array.isArray(it.attachments) ? it.attachments : []
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        s.items = (s.items || []).map(normalizeItem);
        s.people = s.people || {};
        return s;
      }
    } catch (e) {}
    try {
      const old = localStorage.getItem(OLD_KEY);
      if (old) {
        const o = JSON.parse(old);
        return {
          items: [...(o.events || []).map(e => normalizeItem({ ...e, start: e.date })),
                  ...(o.tasks || []).map(normalizeItem)],
          people: {}
        };
      }
    } catch (e) {}
    return { items: SEED_ITEMS.map(normalizeItem), people: {} };
  }
  let state = loadState();
  state.contacts = state.contacts || {};   // edits/additions keyed by name
  state.contactOrder = state.contactOrder || []; // names of user-added contacts
  // pull in new items added to seed-data.js since this device last loaded
  (function mergeSeeds() {
    const v = state.seedVersion || 1;
    if (typeof SEED_VERSION === "undefined" || v >= SEED_VERSION) return;
    if (typeof RESET_BELOW_VERSION !== "undefined" && v < RESET_BELOW_VERSION) {
      // one-time clean slate: drop placeholder/test items entirely
      state.items = SEED_ITEMS.map(normalizeItem);
    } else {
      // later updates: add new seed items without touching existing data
      const have = new Set(state.items.map(i => i.id));
      SEED_ITEMS.forEach(s => { if (!have.has(s.id)) state.items.push(normalizeItem(s)); });
    }
    state.seedVersion = SEED_VERSION;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  })();
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
    catch (e) { alert("Storage is full — try removing some attachments, or export a backup first."); }
  }

  // ============ helpers ============
  const pad = n => String(n).padStart(2, "0");
  const keyOf = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const todayKey = keyOf(today.getFullYear(), today.getMonth(), today.getDate());
  const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const DOWS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  const PRIO_LABEL = { high: "Urgent", med: "Medium", low: "Not urgent" };
  const PRIO_COLOR = { high: "var(--p-high)", med: "var(--p-med)", low: "var(--p-low)" };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, m =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }
  function endOf(it) { return it.end && it.end > it.start ? it.end : it.start; }
  function isMulti(it) { return !!(it.start && it.end && it.end > it.start); }
  function covers(it, k) { return it.start && it.start <= k && k <= endOf(it); }
  function byId(id) { return state.items.find(i => i.id === id); }
  function childrenOf(id) { return state.items.filter(i => i.parent === id); }
  function dateOfKey(k) { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); }

  function projMatch(it) {
    return activeProjects.has(it.project) || (it.project2 && activeProjects.has(it.project2));
  }
  function itemsOn(k, respectFilter = true) {
    return state.items.filter(it => covers(it, k) && (!respectFilter || projMatch(it)));
  }
  function daySort(a, b) {
    const am = isMulti(a), bm = isMulti(b);
    if (am !== bm) return am ? -1 : 1;
    if (am && bm) return a.start < b.start ? -1 : 1;
    const at = a.time || "99:99", bt = b.time || "99:99";
    if (at !== bt) return at < bt ? -1 : 1;
    return a.title.localeCompare(b.title);
  }
  function fmtLong(k) { return dateOfKey(k).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }); }
  function fmtShort(k) { return dateOfKey(k).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }); }
  function fmtTiny(k) { return dateOfKey(k).toLocaleDateString("en-GB", { day: "numeric", month: "short" }); }
  function fmtRange(it) {
    if (!it.start) return "No date";
    return isMulti(it) ? `${fmtShort(it.start)} → ${fmtShort(it.end)}` : fmtShort(it.start);
  }

  // ============ project chips (exclusive; jump back to calendar) ============
  const chipRow = document.getElementById("chipRow");
  function renderChips() {
    chipRow.innerHTML = "";
    const allOn = activeProjects.size === PROJECTS.length;
    const allChip = document.createElement("button");
    allChip.className = "chip" + (allOn ? " on" : "");
    allChip.textContent = "All";
    allChip.onclick = () => { activeProjects = new Set(PROJECTS.map(p => p.id)); renderAll(); };
    chipRow.appendChild(allChip);
    PROJECTS.forEach(p => {
      const only = !allOn && activeProjects.has(p.id) && activeProjects.size === 1;
      const c = document.createElement("button");
      c.className = "chip" + (only ? " on" : "");
      c.innerHTML = `<span class="dot" style="background:${p.hex}"></span>${p.name}`;
      c.onclick = () => { activeProjects = new Set([p.id]); renderAll(); };
      chipRow.appendChild(c);
    });
  }

  // ============ week strip (jumps back to calendar) ============
  const weekStrip = document.getElementById("weekStrip");
  function renderWeekStrip() {
    const start = new Date(today);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    weekStrip.innerHTML = "";
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const k = keyOf(d.getFullYear(), d.getMonth(), d.getDate());
      const evs = itemsOn(k).filter(it => !it.done);
      const cell = document.createElement("button");
      cell.className = "ws-day" + (k === todayKey ? " is-today" : "");
      const dots = evs.slice(0, 4).map(it =>
        `<span class="dot" style="background:${projById[it.project].hex}"></span>`).join("");
      cell.innerHTML = `
        <div class="ws-dow">${DOWS[i]}</div>
        <div class="ws-num">${d.getDate()}</div>
        ${evs.length ? `<div class="ws-dots">${dots}</div>` : `<div class="ws-state free">free</div>`}`;
      cell.onclick = () => { switchView("calendar"); handleDayTap(k); };
      weekStrip.appendChild(cell);
    }
  }

  // ============ calendar ============
  const calGrid = document.getElementById("calGrid");
  const monthTitle = document.getElementById("monthTitle");
  document.getElementById("dowRow").innerHTML = DOWS.map(d => `<span>${d}</span>`).join("");

  function renderCalendar() {
    monthTitle.textContent = `${MONTHS[viewMonth]} ${viewYear}`;
    calGrid.innerHTML = "";
    const startPad = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;
    const daysIn = new Date(viewYear, viewMonth + 1, 0).getDate();
    const narrow = window.innerWidth < 700;
    const maxRows = narrow ? 3 : 4;

    for (let i = 0; i < startPad; i++) {
      const padCell = document.createElement("div");
      padCell.className = "cal-cell pad";
      calGrid.appendChild(padCell);
    }
    for (let d = 1; d <= daysIn; d++) {
      const k = keyOf(viewYear, viewMonth, d);
      const evs = itemsOn(k).sort(daySort);
      const cell = document.createElement("div");
      cell.className = "cal-cell"
        + (k === todayKey ? " today" : "")
        + (selectedDays.includes(k) ? " selected" : "");
      cell.setAttribute("role", "button");
      cell.tabIndex = 0;
      let inner = `<span class="cell-num">${d}</span><div class="cell-events">`;
      let rows = 0;
      for (const it of evs) {
        if (rows >= maxRows) break;
        const hex = projById[it.project].hex;
        const cls = ["pill"];
        if (it.done) cls.push("done-pill");
        let label = esc(it.title);
        if (it.parent) {
          const par = byId(it.parent);
          label = "↳ " + (par ? esc(par.title) + ": " : "") + label;
        }
        if (isMulti(it)) {
          // the task name appears on every covered day
          if (it.start === k) label += " ⟶";
          else cls.push("cont");
        }
        inner += `<span class="${cls.join(" ")}" style="background:${hex}">${label}</span>`;
        rows++;
      }
      inner += `</div>`;
      if (evs.length > maxRows) inner += `<span class="more-count">+${evs.length - maxRows} more</span>`;
      cell.innerHTML = inner;
      cell.onclick = () => handleDayTap(k);
      cell.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); handleDayTap(k); } };
      calGrid.appendChild(cell);
    }
  }
  document.getElementById("prevMonth").onclick = () => {
    viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; } renderCalendar();
  };
  document.getElementById("nextMonth").onclick = () => {
    viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; } renderCalendar();
  };
  document.getElementById("todayBtn").onclick = () => {
    viewYear = today.getFullYear(); viewMonth = today.getMonth();
    switchView("calendar"); renderCalendar(); openDrawer(todayKey);
  };

  // ---- multi-day selection / compare ----
  const compareToggle = document.getElementById("compareToggle");
  const compareCard = document.getElementById("compareCard");
  compareToggle.onclick = () => {
    compareMode = !compareMode;
    compareToggle.classList.toggle("on", compareMode);
    compareToggle.textContent = compareMode ? "Done selecting" : "Select multiple days";
    if (!compareMode && !selectedDays.length) compareCard.hidden = true;
    renderCalendar();
  };
  document.getElementById("clearCompare").onclick = () => {
    selectedDays = []; compareCard.hidden = true; renderCalendar();
  };
  function handleDayTap(k) {
    if (compareMode) {
      const i = selectedDays.indexOf(k);
      if (i >= 0) selectedDays.splice(i, 1); else selectedDays.push(k);
      selectedDays.sort();
      renderCalendar(); renderCompare();
    } else {
      openDrawer(k);
    }
  }
  function renderCompare() {
    if (!selectedDays.length) { compareCard.hidden = true; return; }
    compareCard.hidden = false;
    const row = document.getElementById("compareRow");
    row.innerHTML = "";
    selectedDays.forEach(k => {
      const evs = itemsOn(k).sort(daySort);
      const card = document.createElement("div");
      card.className = "day-card";
      card.innerHTML = `<h4>${fmtShort(k)}</h4>
        <p class="muted">${evs.length ? evs.length + " scheduled" : "Free"}</p>`;
      if (!evs.length) card.innerHTML += `<div class="empty-note">Nothing on this day.</div>`;
      evs.forEach(it => card.appendChild(itemRow(it, k)));
      row.appendChild(card);
    });
    compareCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  // ============ shared item row ============
  // dayContext: a date key when shown inside a day; null in the deadlines list.
  // withSubs: nest this item's subtasks inside the row (deadlines list).
  function itemRow(it, dayContext, withSubs) {
    const p = projById[it.project];
    const parent = it.parent ? byId(it.parent) : null;
    const subs = withSubs ? childrenOf(it.id) : [];
    const row = document.createElement("div");
    row.className = "ev-row" + (it.done ? " is-done" : "")
      + (dayContext && isMulti(it) ? " pinned" : "")
      + (subs.length ? " has-subs" : "");

    const metaBits = [p.name + (it.project2 ? " + " + projById[it.project2].name : "")];
    if (dayContext) {
      if (isMulti(it)) metaBits.push(fmtRange(it));
      else if (it.time) metaBits.push(it.time);
    } else if (it.time) metaBits.push(it.time);
    if (it.person) metaBits.push("👤 " + it.person);

    let parentLine = "";
    if (parent) {
      parentLine = `<div class="ev-meta">↳ part of <b>${esc(parent.title)}</b>` +
        (parent.start ? ` — due ${esc(fmtRange(parent))}` : "") + `</div>`;
    }

    row.innerHTML = `
      <span class="ev-bar" style="background:${p.hex}"></span>
      <input type="checkbox" class="ev-check" ${it.done ? "checked" : ""} aria-label="Mark complete">
      <div class="ev-body">
        <div class="ev-title">${esc(it.title)}
          ${dayContext && isMulti(it) ? `<span class="badge multi">multi-day</span>` : ""}
          ${it.priority ? `<span class="prio-dot" style="background:${PRIO_COLOR[it.priority]}" title="${PRIO_LABEL[it.priority]}"></span>` : ""}
        </div>
        ${parentLine}
        <div class="ev-meta">${esc(metaBits.join(" · "))}${it.notes ? " · 📝" : ""}${it.attachments.length ? " · 📎" + it.attachments.length : ""}</div>
      </div>`;

    if (subs.length) {
      const list = document.createElement("div");
      list.className = "sub-list";
      subs.sort((a, b) => (a.start || "9999") < (b.start || "9999") ? -1 : 1).forEach(s => {
        const line = document.createElement("div");
        line.className = "sub-line" + (s.done ? " done" : "");
        line.innerHTML = `
          <input type="checkbox" ${s.done ? "checked" : ""} aria-label="Mark step done">
          <span class="sub-text">${esc(s.title)}</span>
          ${s.start ? `<span class="sub-date">${esc(fmtTiny(s.start))}</span>` : ""}`;
        line.querySelector("input").onclick = e => {
          e.stopPropagation();
          s.done = e.target.checked; save(); renderAll(); refreshDrawerIfOpen();
        };
        line.onclick = e => { e.stopPropagation(); openModal(s.id); };
        list.appendChild(line);
      });
      row.appendChild(list);
    }

    row.querySelector(".ev-check").onclick = e => {
      e.stopPropagation();
      it.done = e.target.checked; save(); renderAll(); refreshDrawerIfOpen();
    };
    row.onclick = () => openModal(it.id);
    return row;
  }

  // ============ day drawer ============
  const drawer = document.getElementById("dayDrawer");
  const backdrop = document.getElementById("drawerBackdrop");
  const evProject = document.getElementById("evProject");
  evProject.innerHTML = PROJECTS.map(p => `<option value="${p.id}">${p.name}</option>`).join("");

  function openDrawer(k) {
    drawerDate = k;
    document.getElementById("drawerDate").textContent = fmtLong(k);
    document.getElementById("evEnd").value = "";
    document.getElementById("evEnd").min = k;
    renderDrawerEvents();
    drawer.classList.add("open");
    backdrop.classList.add("open");
  }
  function closeDrawer() {
    drawer.classList.remove("open");
    backdrop.classList.remove("open");
  }
  backdrop.onclick = closeDrawer;
  function refreshDrawerIfOpen() {
    if (drawer.classList.contains("open") && drawerDate) renderDrawerEvents();
    if (selectedDays.length) renderCompare();
  }
  function renderDrawerEvents() {
    const evs = itemsOn(drawerDate).sort(daySort);
    document.getElementById("drawerCount").textContent =
      evs.length ? `${evs.length} scheduled` : "Nothing scheduled — this day is free.";
    const box = document.getElementById("drawerEvents");
    box.innerHTML = "";
    if (!evs.length) {
      box.innerHTML = `<div class="empty-note">No items yet.<br>Add one below to start shaping this day.</div>`;
      return;
    }
    evs.forEach(it => box.appendChild(itemRow(it, drawerDate)));
  }
  document.getElementById("addEventForm").onsubmit = e => {
    e.preventDefault();
    const title = document.getElementById("evTitle").value.trim();
    if (!title || !drawerDate) return;
    const end = document.getElementById("evEnd").value || null;
    state.items.push(normalizeItem({
      title, project: evProject.value, start: drawerDate,
      end: end && end > drawerDate ? end : null,
      time: document.getElementById("evTime").value || ""
    }));
    save();
    ["evTitle", "evTime", "evEnd"].forEach(id => document.getElementById(id).value = "");
    renderAll(); renderDrawerEvents();
  };

  // ============ item detail modal ============
  const modal = document.getElementById("itemModal");
  const modalBackdrop = document.getElementById("modalBackdrop");
  const mProject = document.getElementById("mProject");
  mProject.innerHTML = PROJECTS.map(p => `<option value="${p.id}">${p.name}</option>`).join("");
  const mProject2 = document.getElementById("mProject2");
  mProject2.innerHTML = `<option value="">—</option>` +
    PROJECTS.map(p => `<option value="${p.id}">${p.name}</option>`).join("");
  document.getElementById("contactNames").innerHTML =
    CONTACTS.map(c => `<option value="${esc(c.name)}">`).join("");

  function currentItem() { return state.items.find(i => i.id === editingId); }

  function openModal(id) {
    editingId = id;
    const it = currentItem();
    if (!it) return;
    document.getElementById("mTitle").value = it.title;
    mProject.value = it.project;
    mProject2.value = it.project2 || "";
    document.getElementById("mStart").value = it.start || "";
    document.getElementById("mEnd").value = it.end || "";
    document.getElementById("mTime").value = it.time || "";
    document.getElementById("mNotes").value = it.notes || "";
    document.getElementById("mDone").checked = it.done;
    paintBadge(); paintPrio(); paintAttachments(); paintDoneStyle();
    paintParentBanner(); paintPersonField(); paintSubtasks();
    modal.classList.add("open");
    modalBackdrop.classList.add("open");
    modal.scrollTop = 0;
  }
  function closeModal() {
    modal.classList.remove("open");
    modalBackdrop.classList.remove("open");
    editingId = null;
    renderAll(); refreshDrawerIfOpen();
  }
  modalBackdrop.onclick = closeModal;
  document.getElementById("modalClose").onclick = closeModal;
  document.getElementById("mSave").onclick = closeModal;

  function paintBadge() {
    const it = currentItem(); if (!it) return;
    const p = projById[it.project];
    const badge = document.getElementById("mProjBadge");
    badge.textContent = p.name;
    badge.style.background = p.hex;
  }
  function paintPrio() {
    const it = currentItem(); if (!it) return;
    document.querySelectorAll("#mPrio .prio-btn").forEach(b =>
      b.classList.toggle("on", b.dataset.p === it.priority));
  }
  function paintDoneStyle() {
    const it = currentItem(); if (!it) return;
    modal.classList.toggle("item-done", it.done);
  }
  function paintParentBanner() {
    const it = currentItem(); if (!it) return;
    const banner = document.getElementById("mParentBanner");
    const parent = it.parent ? byId(it.parent) : null;
    if (parent) {
      banner.hidden = false;
      banner.innerHTML = `↳ Part of <b>${esc(parent.title)}</b>` +
        (parent.start ? ` — due ${esc(fmtRange(parent))}` : "") + ` · tap to open`;
      banner.onclick = () => openModal(parent.id);
    } else banner.hidden = true;
  }
  function paintSubtasks() {
    const it = currentItem(); if (!it) return;
    const field = document.getElementById("mSubsField");
    if (it.parent) { field.hidden = true; return; } // one level deep: steps can't have steps
    field.hidden = false;
    const list = document.getElementById("mSubList");
    list.innerHTML = "";
    const kids = childrenOf(it.id).sort((a, b) => (a.start || "9999") < (b.start || "9999") ? -1 : 1);
    kids.forEach(s => {
      const line = document.createElement("div");
      line.className = "sub-line" + (s.done ? " done" : "");
      line.innerHTML = `
        <input type="checkbox" ${s.done ? "checked" : ""} aria-label="Mark step done">
        <span class="sub-text">${esc(s.title)}</span>
        ${s.start ? `<span class="sub-date">${esc(fmtTiny(s.start))}</span>` : ""}
        <button class="ev-del" aria-label="Remove step">✕</button>`;
      line.querySelector("input").onchange = e => { s.done = e.target.checked; save(); paintSubtasks(); };
      line.querySelector(".sub-text").onclick = () => openModal(s.id);
      line.querySelector(".ev-del").onclick = () => {
        state.items = state.items.filter(x => x.id !== s.id); save(); paintSubtasks();
      };
      list.appendChild(line);
    });
    if (!kids.length) {
      list.innerHTML = `<p class="muted">No steps yet — break this task down below. Steps with a date also appear on the calendar.</p>`;
    }
  }
  document.getElementById("mSubAdd").onsubmit = e => {
    e.preventDefault();
    const it = currentItem(); if (!it) return;
    const [textInput, dateInput] = e.target.querySelectorAll("input");
    if (!textInput.value.trim()) return;
    state.items.push(normalizeItem({
      title: textInput.value.trim(), project: it.project,
      parent: it.id, start: dateInput.value || null
    }));
    textInput.value = ""; dateInput.value = "";
    save(); paintSubtasks();
  };

  // ---- linked person (meetings) ----
  function findContact(name) {
    if (!name) return null;
    const n = name.trim().toLowerCase();
    return CONTACTS.find(c => c.name.toLowerCase() === n) || null;
  }
  function paintPersonField() {
    const it = currentItem(); if (!it) return;
    const field = document.getElementById("mPersonField");
    const input = document.getElementById("mPerson");
    const box = document.getElementById("mPersonBox");
    const show = it.project === "meetings" || it.person;
    field.hidden = !show;
    if (!show) return;
    input.value = it.person || "";
    const c = findContact(it.person);
    if (!c) { box.innerHTML = it.person ? `<p class="muted hint">Not found in People — check the spelling.</p>` : ""; return; }
    box.innerHTML = `
      <div class="person-card">
        <div class="pc-top">${avatarHTML(c)}<span class="pc-name">${esc(c.name)}</span></div>
        ${c.company ? `<p><b>Company:</b> ${esc(c.company)}</p>` : ""}
        ${c.lastCatchup ? `<p><b>Last catch-up:</b> ${esc(c.lastCatchup)}</p>` : ""}
        ${c.met ? `<p><b>Where you met:</b> ${esc(c.met)}</p>` : ""}
        ${c.email ? `<p><b>Email:</b> <a href="mailto:${esc(c.email)}">${esc(c.email)}</a></p>` : ""}
        ${c.phone ? `<p><b>Phone:</b> <a href="tel:${esc(c.phone)}">${esc(c.phone)}</a></p>` : ""}
        ${c.notes ? `<p><b>Notes:</b> ${esc(c.notes)}</p>` : ""}
        <button class="ghost-btn" id="pcOpen">Open in People ↗</button>
      </div>`;
    box.querySelector("#pcOpen").onclick = e => {
      e.preventDefault();
      closeModal(); closeDrawer();
      switchView("people");
      document.getElementById("peopleSearch").value = c.name;
      shown = 50; renderPeople();
    };
  }
  document.getElementById("mPerson").onchange = e => {
    const it = currentItem(); if (!it) return;
    it.person = e.target.value.trim() || null;
    save(); paintPersonField();
  };

  // live-save modal fields
  document.getElementById("mTitle").oninput = e => { const it = currentItem(); if (it) { it.title = e.target.value; save(); } };
  mProject.onchange = e => { const it = currentItem(); if (it) { it.project = e.target.value; if (it.project2 === it.project) it.project2 = null; mProject2.value = it.project2 || ""; save(); paintBadge(); paintPersonField(); } };
  mProject2.onchange = e => { const it = currentItem(); if (it) { const v = e.target.value || null; it.project2 = (v && v !== it.project) ? v : null; if (!it.project2) e.target.value = ""; save(); } };
  document.getElementById("mStart").onchange = e => { const it = currentItem(); if (it) { it.start = e.target.value || null; save(); } };
  document.getElementById("mEnd").onchange = e => {
    const it = currentItem(); if (!it) return;
    const v = e.target.value || null;
    it.end = (v && it.start && v > it.start) ? v : null;
    if (v && (!it.start || v <= it.start)) e.target.value = it.end || "";
    save();
  };
  document.getElementById("mTime").onchange = e => { const it = currentItem(); if (it) { it.time = e.target.value; save(); } };
  document.getElementById("mNotes").oninput = e => { const it = currentItem(); if (it) { it.notes = e.target.value; save(); } };
  document.getElementById("mDone").onchange = e => { const it = currentItem(); if (it) { it.done = e.target.checked; save(); paintDoneStyle(); } };
  document.querySelectorAll("#mPrio .prio-btn").forEach(b => b.onclick = () => {
    const it = currentItem(); if (it) { it.priority = b.dataset.p; save(); paintPrio(); }
  });
  document.getElementById("mDelete").onclick = () => {
    const kids = childrenOf(editingId).length;
    if (!confirm(kids ? `Delete this item and its ${kids} subtask${kids > 1 ? "s" : ""}?` : "Delete this item?")) return;
    state.items = state.items.filter(i => i.id !== editingId && i.parent !== editingId);
    save(); closeModal();
  };
  document.getElementById("mAttachInput").onchange = e => {
    const it = currentItem(); if (!it) return;
    [...e.target.files].forEach(f => {
      if (f.size > 2 * 1024 * 1024) { alert(`"${f.name}" is over 2 MB — too big to store in the browser.`); return; }
      const reader = new FileReader();
      reader.onload = () => {
        it.attachments.push({ name: f.name, type: f.type, data: reader.result });
        save(); paintAttachments();
      };
      reader.readAsDataURL(f);
    });
    e.target.value = "";
  };
  function paintAttachments() {
    const it = currentItem(); if (!it) return;
    const box = document.getElementById("mAttachList");
    box.innerHTML = "";
    it.attachments.forEach((a, idx) => {
      const row = document.createElement("div");
      row.className = "attach-row";
      row.innerHTML = `📎 <a href="${a.data}" download="${esc(a.name)}">${esc(a.name)}</a>
        <button class="ev-del" aria-label="Remove attachment">✕</button>`;
      row.querySelector(".ev-del").onclick = () => {
        it.attachments.splice(idx, 1); save(); paintAttachments();
      };
      box.appendChild(row);
    });
  }

  // ============ deadlines & to-do (week timeline) ============
  const deadlineList = document.getElementById("deadlineList");
  document.querySelectorAll(".seg-btn").forEach(b => b.onclick = () => {
    deadlineSort = b.dataset.sort;
    document.querySelectorAll(".seg-btn").forEach(x => x.classList.toggle("on", x === b));
    renderDeadlines();
  });

  function byDate(a, b) {
    const as = a.start || "9999", bs = b.start || "9999";
    if (as !== bs) return as < bs ? -1 : 1;
    return daySort(a, b);
  }
  function mondayKeyOf(k) {
    const d = dateOfKey(k);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return keyOf(d.getFullYear(), d.getMonth(), d.getDate());
  }
  function weekLabel(monKey, thisMon) {
    const mon = dateOfKey(monKey);
    const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
    const sameMonth = mon.getMonth() === sun.getMonth();
    const range = sameMonth
      ? `${mon.getDate()}–${sun.getDate()} ${MONTHS[mon.getMonth()].slice(0, 3)}`
      : `${mon.getDate()} ${MONTHS[mon.getMonth()].slice(0, 3)} – ${sun.getDate()} ${MONTHS[sun.getMonth()].slice(0, 3)}`;
    const yr = mon.getFullYear() !== today.getFullYear() ? " " + mon.getFullYear() : "";
    const diffWeeks = Math.round((dateOfKey(monKey) - dateOfKey(thisMon)) / 604800000);
    let name = `Week of ${mon.getDate()} ${MONTHS[mon.getMonth()].slice(0, 3)}${yr}`;
    if (diffWeeks === 0) name = "This week";
    else if (diffWeeks === 1) name = "Next week";
    return { name, range: range + yr, isThis: diffWeeks === 0 };
  }

  function dlRow(it) {
    const wrap = document.createElement("div");
    wrap.className = "dl-row";
    const block = document.createElement("div");
    if (it.start) {
      const d = dateOfKey(it.start);
      block.className = "dl-date" + (it.start === todayKey ? " dl-today" : "");
      block.innerHTML = `<span class="dl-dow">${DOWS[(d.getDay() + 6) % 7]}</span>
        <span class="dl-num">${d.getDate()}</span>
        <span class="dl-mon">${MONTHS[d.getMonth()].slice(0, 3)}</span>`;
    } else {
      block.className = "dl-date dl-nodate";
      block.innerHTML = `<span class="dl-num">—</span>`;
    }
    wrap.appendChild(block);
    wrap.appendChild(itemRow(it, null, false)); // subtasks now live in the To-do tab
    return wrap;
  }

  function renderDeadlines() {
    // top level only — subtasks render nested inside their parent's row
    const items = state.items.filter(it => projMatch(it) && !it.parent);
    deadlineList.innerHTML = "";
    if (!items.length) {
      deadlineList.innerHTML = `<div class="empty-note">Nothing here yet — add a deadline below, or from any day on the calendar.</div>`;
      return;
    }
    const addGroup = (labelHTML, cls, arr) => {
      const h = document.createElement("p");
      h.className = "group-label" + (cls ? " " + cls : "");
      h.innerHTML = labelHTML;
      deadlineList.appendChild(h);
      arr.forEach(it => deadlineList.appendChild(dlRow(it)));
    };

    if (deadlineSort === "date") {
      const thisMon = mondayKeyOf(todayKey);
      const dated = items.filter(i => i.start).sort(byDate);
      const past = dated.filter(i => mondayKeyOf(i.start) < thisMon);
      const current = dated.filter(i => mondayKeyOf(i.start) >= thisMon);
      const undated = items.filter(i => !i.start).sort(daySort);
      if (past.length) addGroup("Earlier", null, past);
      const byWeek = new Map();
      current.forEach(i => {
        const mk = mondayKeyOf(i.start);
        if (!byWeek.has(mk)) byWeek.set(mk, []);
        byWeek.get(mk).push(i);
      });
      [...byWeek.keys()].sort().forEach(mk => {
        const w = weekLabel(mk, thisMon);
        addGroup(`${esc(w.name)} <span class="week-range">· ${esc(w.range)}</span>`,
          w.isThis ? "this-week" : null, byWeek.get(mk));
      });
      if (undated.length) addGroup("No date yet", null, undated);
    } else if (deadlineSort === "urgency") {
      [["high", "Urgent"], ["med", "Medium"], ["low", "Not urgent"], ["", "No priority"]].forEach(([p, lbl]) => {
        const arr = items.filter(i => (i.priority || "") === p).sort(byDate);
        if (arr.length) addGroup(
          (PRIO_COLOR[p] ? `<span class="dot" style="background:${PRIO_COLOR[p]}"></span>` : "") + esc(lbl), null, arr);
      });
    } else {
      PROJECTS.forEach(p => {
        const arr = items.filter(i => i.project === p.id).sort(byDate);
        if (arr.length) addGroup(`<span class="dot" style="background:${p.hex}"></span>` + esc(p.name), null, arr);
      });
    }
  }
  document.getElementById("quickAddDeadline").onsubmit = e => {
    e.preventDefault();
    const input = document.getElementById("qaText");
    const proj = activeProjects.size === 1 ? [...activeProjects][0] : PROJECTS[0].id;
    state.items.push(normalizeItem({ title: input.value.trim(), project: proj }));
    input.value = ""; save(); renderDeadlines();
  };

  // ============ to-do (subtasks across all projects) ============
  const todoList = document.getElementById("todoList");
  let todoFilter = "open";
  document.querySelectorAll("[data-tsort]").forEach(b => b.onclick = () => {
    todoFilter = b.dataset.tsort;
    document.querySelectorAll("[data-tsort]").forEach(x => x.classList.toggle("on", x === b));
    renderTodo();
  });
  function renderTodo() {
    let subs = state.items.filter(it => it.parent && projMatch(it));
    if (todoFilter === "open") subs = subs.filter(s => !s.done);
    else if (todoFilter === "done") subs = subs.filter(s => s.done);
    todoList.innerHTML = "";
    if (!subs.length) {
      todoList.innerHTML = `<div class="empty-note todo-empty">No steps here. Open any task in Deadlines and add subtasks under it — they show up here.</div>`;
      return;
    }
    const dated = subs.filter(s => s.start).sort(byDate);
    const undated = subs.filter(s => !s.start).sort((a,b)=>a.title.localeCompare(b.title));
    dated.forEach(s => todoList.appendChild(dlRow(s)));
    if (undated.length) {
      const h = document.createElement("p");
      h.className = "group-label"; h.textContent = "No date yet";
      todoList.appendChild(h);
      undated.forEach(s => todoList.appendChild(dlRow(s)));
    }
  }

  // ============ people ============
  const peopleBody = document.getElementById("peopleBody");
  const peopleSearch = document.getElementById("peopleSearch");
  const sortFilter = document.getElementById("sortFilter");
  const projFilter = document.getElementById("projFilter");
  const tagFilter = document.getElementById("tagFilter");
  const metFilter = document.getElementById("metFilter");
  const loadMoreBtn = document.getElementById("loadMore");
  let shown = 50;
  const AVATAR_COLORS = ["#54B98A","#F0876F","#E9B62F","#E87722","#8E84D9","#5FA8D3","#C97BA6"];

  // merge CSV contacts with any user edits, then append user-added ones
  function allContacts() {
    const merged = CONTACTS.map(c => {
      const edit = state.contacts[c.name];
      return edit ? { ...c, ...edit } : c;
    });
    state.contactOrder.forEach(name => {
      if (!CONTACTS.some(c => c.name === name) && state.contacts[name]) {
        merged.push({ ...state.contacts[name], custom: true });
      }
    });
    return merged;
  }
  let WORKING = allContacts();
  function refreshContacts() { WORKING = allContacts(); }

  const allProj = [...new Set(CONTACTS.flatMap(c => c.projects || []))].sort();
  const allTags = [...new Set(CONTACTS.map(c => c.tag).filter(Boolean))].sort();
  const allMet = [...new Set(CONTACTS.map(c => (c.met || "").trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
  projFilter.innerHTML = `<option value="">All projects</option>` + allProj.map(p => `<option>${esc(p)}</option>`).join("");
  tagFilter.innerHTML = `<option value="">All tags</option>` + allTags.map(t => `<option>${esc(t)}</option>`).join("");
  metFilter.innerHTML = `<option value="">Where you met — all</option>` + allMet.map(m => `<option>${esc(m)}</option>`).join("");

  function parseUS(d) {
    if (!d) return 0;
    const m = d.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    return m ? (+m[3]) * 10000 + (+m[1]) * 100 + (+m[2]) : 0;
  }
  function ticksFor(name) {
    if (!state.people[name]) state.people[name] = { reached: false, confirmed: false, followup: false };
    return state.people[name];
  }
  function initials(name) {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join("");
  }
  function hashColor(name) {
    let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return AVATAR_COLORS[h % AVATAR_COLORS.length];
  }
  function avatarHTML(c) {
    if (c.photo) {
      return `<span class="avatar"><img src="${esc(c.photo)}" alt="" loading="lazy"
        onerror="this.parentNode.style.background='${hashColor(c.name)}';this.parentNode.innerHTML='${initials(c.name)}'">
        </span>`;
    }
    return `<span class="avatar" style="background:${hashColor(c.name)}">${initials(c.name)}</span>`;
  }

  function filteredPeople() {
    const q = peopleSearch.value.trim().toLowerCase();
    let list = WORKING.filter(c => {
      if (projFilter.value && !(c.projects || []).includes(projFilter.value)) return false;
      if (tagFilter.value && c.tag !== tagFilter.value) return false;
      if (metFilter.value && (c.met || "").trim() !== metFilter.value) return false;
      if (q) {
        const hay = [c.name, c.company, c.met, c.connection, c.location, c.notes, (c.interests || []).join(" ")].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (sortFilter.value === "alpha") list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortFilter.value === "oldest") list.sort((a, b) => parseUS(a.lastCatchup) - parseUS(b.lastCatchup));
    else list.sort((a, b) => parseUS(b.lastCatchup) - parseUS(a.lastCatchup));
    // priority people always float to the top
    list.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
    return list;
  }

  function renderPeople() {
    refreshContacts();
    const list = filteredPeople();
    document.getElementById("peopleCount").textContent = `${list.length} of ${WORKING.length} people`;
    peopleBody.innerHTML = "";
    list.slice(0, shown).forEach(c => {
      const t = ticksFor(c.name);
      const tr = document.createElement("tr");
      tr.className = "p-row";
      tr.innerHTML = `
        <td class="sticky-col">
          <div class="p-name-cell">
            ${avatarHTML(c)}
            <div>
              <div class="p-name">${esc(c.name)}</div>
              <div class="p-flags">${c.pinned ? `<span class="flag pin">⚑ priority</span>` : ""}${c.highValue ? `<span class="flag hv">★ key</span>` : ""}</div>
            </div>
          </div>
        </td>
        <td>${esc(c.lastCatchup || "—")}</td>
        <td class="td-met" title="${esc(c.met || "")}">${esc(c.met || "—")}</td>
        <td class="td-tick"><input type="checkbox" data-k="reached" ${t.reached ? "checked" : ""} aria-label="Reached out"></td>
        <td class="td-tick"><input type="checkbox" data-k="confirmed" ${t.confirmed ? "checked" : ""} aria-label="Confirmed"></td>
        <td class="td-tick"><input type="checkbox" data-k="followup" ${t.followup ? "checked" : ""} aria-label="Follow up"></td>
        <td><button class="meet-btn">+ Meeting</button> <button class="edit-btn" title="Edit contact">✎</button></td>`;

      tr.querySelectorAll(".td-tick input").forEach(cb => {
        cb.onclick = e => { e.stopPropagation(); ticksFor(c.name)[cb.dataset.k] = cb.checked; save(); };
      });
      tr.querySelector(".meet-btn").onclick = e => {
        e.stopPropagation();
        const item = normalizeItem({
          title: `Meeting — ${c.name}`, project: "meetings",
          start: todayKey, person: c.name
        });
        state.items.push(item); save(); renderAll();
        openModal(item.id);
      };
      tr.querySelector(".edit-btn").onclick = e => { e.stopPropagation(); openContact(c.name); };

      const det = document.createElement("tr");
      det.className = "p-detail-row";
      det.hidden = true;
      det.innerHTML = `<td colspan="7"><div class="p-detail-grid">
        ${c.tag ? `<p><b>Tag:</b> ${esc(c.tag)}</p>` : ""}
        ${c.connection ? `<p><b>Connection:</b> ${esc(c.connection)}</p>` : ""}
        ${c.relationship ? `<p><b>Status:</b> ${esc(c.relationship)}</p>` : ""}
        ${c.company ? `<p><b>Company:</b> ${esc(c.company)}</p>` : ""}
        ${c.location ? `<p><b>Location:</b> ${esc(c.location)}</p>` : ""}
        ${c.interests ? `<p><b>Interests:</b> ${esc(c.interests.join(", "))}</p>` : ""}
        ${c.email ? `<p><b>Email:</b> <a href="mailto:${esc(c.email)}">${esc(c.email)}</a></p>` : ""}
        ${c.phone ? `<p><b>Phone:</b> <a href="tel:${esc(c.phone)}">${esc(c.phone)}</a></p>` : ""}
        ${c.linkedin ? `<p><a href="${esc(c.linkedin)}" target="_blank" rel="noopener">LinkedIn profile ↗</a></p>` : ""}
        ${c.notes ? `<p><b>Notes:</b> ${esc(c.notes)}</p>` : ""}
        ${c.intro ? `<p><b>Potential intro:</b> ${esc(c.intro)}</p>` : ""}
        ${(c.projects || []).length ? `<div class="proj-tags">${c.projects.map(p => `<span class="proj-tag">${esc(p)}</span>`).join("")}</div>` : ""}
      </div></td>`;
      tr.onclick = () => { det.hidden = !det.hidden; };

      peopleBody.appendChild(tr);
      peopleBody.appendChild(det);
    });
    if (list.length > shown) {
      loadMoreBtn.hidden = false;
      loadMoreBtn.textContent = `Show ${Math.min(50, list.length - shown)} more`;
      loadMoreBtn.onclick = () => { shown += 50; renderPeople(); };
    } else loadMoreBtn.hidden = true;
  }
  peopleSearch.oninput = () => { shown = 50; renderPeople(); };
  sortFilter.onchange = projFilter.onchange = tagFilter.onchange = metFilter.onchange =
    () => { shown = 50; renderPeople(); };


  // ============ contact add / edit ============
  const contactModal = document.getElementById("contactModal");
  const contactBackdrop = document.getElementById("contactBackdrop");
  let editingContact = null; // the name currently open

  function contactFields() {
    return {
      name: document.getElementById("cName").value.trim(),
      company: document.getElementById("cCompany").value.trim(),
      lastCatchup: document.getElementById("cLast").value.trim(),
      met: document.getElementById("cMet").value.trim(),
      email: document.getElementById("cEmail").value.trim(),
      phone: document.getElementById("cPhone").value.trim(),
      tag: document.getElementById("cTag").value.trim(),
      projects: document.getElementById("cProjects").value.split(",").map(s => s.trim()).filter(Boolean),
      notes: document.getElementById("cNotes").value.trim(),
      pinned: document.getElementById("cPinned").checked
    };
  }
  function fillContact(c) {
    document.getElementById("cName").value = c.name || "";
    document.getElementById("cCompany").value = c.company || "";
    document.getElementById("cLast").value = c.lastCatchup || "";
    document.getElementById("cMet").value = c.met || "";
    document.getElementById("cEmail").value = c.email || "";
    document.getElementById("cPhone").value = c.phone || "";
    document.getElementById("cTag").value = c.tag || "";
    document.getElementById("cProjects").value = (c.projects || []).join(", ");
    document.getElementById("cNotes").value = c.notes || "";
    document.getElementById("cPinned").checked = !!c.pinned;
  }
  function openContact(name) {
    refreshContacts();
    editingContact = name || null;
    const existing = name ? WORKING.find(c => c.name === name) : null;
    fillContact(existing || {});
    document.getElementById("cBadge").textContent = name ? "Edit contact" : "New contact";
    document.getElementById("cDelete").style.display = (existing && existing.custom) ? "" : "none";
    contactModal.classList.add("open");
    contactBackdrop.classList.add("open");
    contactModal.scrollTop = 0;
  }
  function closeContact() {
    contactModal.classList.remove("open");
    contactBackdrop.classList.remove("open");
    editingContact = null;
    refreshContacts(); shown = 50; renderPeople();
  }
  function saveContact() {
    const f = contactFields();
    if (!f.name) { alert("Give the contact a name first."); return false; }
    // renamed? remove the old stored record entirely
    if (editingContact && editingContact !== f.name) {
      delete state.contacts[editingContact];
      state.contactOrder = state.contactOrder.filter(n => n !== editingContact);
    }
    // base values from the CSV row (so edits layer cleanly), then overlay edits
    const csv = CONTACTS.find(c => c.name === f.name);
    state.contacts[f.name] = { ...(csv || {}), ...f };
    if (!CONTACTS.some(c => c.name === f.name) && !state.contactOrder.includes(f.name)) {
      state.contactOrder.push(f.name);
    }
    save();
    return true;
  }
  document.getElementById("addContactBtn").onclick = () => openContact(null);
  contactBackdrop.onclick = () => { if (saveContact()) closeContact(); else closeContact(); };
  document.getElementById("contactClose").onclick = () => { if (saveContact()) closeContact(); };
  document.getElementById("cSave").onclick = () => { if (saveContact()) closeContact(); };
  document.getElementById("cDelete").onclick = () => {
    if (!editingContact) return;
    if (!confirm("Delete this contact? (Only contacts you added can be deleted.)")) return;
    delete state.contacts[editingContact];
    state.contactOrder = state.contactOrder.filter(n => n !== editingContact);
    save(); closeContact();
  };

  // ============ tabs ============
  function switchView(name) {
    document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === "view-" + name));
    document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.view === name));
    closeDrawer();
    window.scrollTo({ top: 0 });
  }
  document.querySelectorAll(".tab").forEach(t => t.onclick = () => switchView(t.dataset.view));

  // ============ export / import ============
  document.getElementById("exportBtn").onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `rosey-pm-backup-${todayKey}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  document.getElementById("importFile").onchange = e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (Array.isArray(data.items)) {
          state = { items: data.items.map(normalizeItem), people: data.people || {},
                    contacts: data.contacts || {}, contactOrder: data.contactOrder || [],
                    seedVersion: data.seedVersion };
          refreshContacts();
        } else if (Array.isArray(data.events)) {
          state = {
            items: [...data.events.map(ev => normalizeItem({ ...ev, start: ev.date })),
                    ...(data.tasks || []).map(normalizeItem)],
            people: {}
          };
        } else throw new Error("bad shape");
        save(); renderAll();
      } catch (err) {
        alert("That file couldn't be read. Use a backup made with the Export button.");
      }
      e.target.value = "";
    };
    reader.readAsText(file);
  };

  // ============ boot ============
  function renderAll() {
    renderChips(); renderWeekStrip(); renderCalendar(); renderDeadlines(); renderTodo(); renderPeople();
    if (selectedDays.length) renderCompare();
  }
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(renderCalendar, 150);
  });
  renderAll();
})();
