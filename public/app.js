(function () {
  if (!Auth.isLoggedIn()) {
    window.location.replace("index.html");
    return;
  }

  const CLIENTS = [
    { id: "kashif_uc15", name: "Kashif UC 15", rate: 40 },
    { id: "shahid_uc20", name: "Shahid UC 20", rate: 40 },
    { id: "baba_nazir_561eb", name: "Baba Nazir 561/EB", rate: 40 },
    { id: "essa_uc08", name: "Essa UC 08", rate: 35 },
    { id: "essa_56wb", name: "Essa 56/WB", rate: 35 },
    { id: "hafiz_allah_bukhsh_25", name: "Hafiz Allah Bukhsh 25", rate: 35 },
    { id: "sultan_uc06", name: "Sultan UC 06", rate: 35 },
    { id: "farman_machiwala", name: "Farman Machiwala", rate: 35 },
    { id: "mumtaz_uc09", name: "Mumtaz UC 09", rate: 30 }
  ];


  const dateInput = document.getElementById("ledgerDate");
  const ledgerBody = document.getElementById("ledgerBody");
  const dateSummaryBody = document.getElementById("dateSummaryBody");
  const searchInput = document.getElementById("clientSearch");

  document.getElementById("sessionUser").textContent = "User: " + Auth.getSessionUser();

  function todayStr() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }

  function formatPKR(num) {
    return "PKR " + Number(num || 0).toLocaleString("en-PK");
  }

  const loadRecords = () => Store.load();
  const saveRecords = (records) => Store.save(records);

  function emptyDayRows() {
    const map = {};
    CLIENTS.forEach((c) => {
      map[c.id] = { forms: 0, collected: 0 };
    });
    return map;
  }


  let selectedClientId = null;

  function renderClientReport(clientId) {
    const card = document.getElementById("clientReportCard");
    const clearBtn = document.getElementById("clearSelectedClientBtn");
    if (!clientId) {
      card.hidden = true;
      card.innerHTML = "";
      if (clearBtn) clearBtn.hidden = true;
      return;
    }

    const client = CLIENTS.find((c) => c.id === clientId);
    if (!client) return;

    const records = loadRecords();
    const dates = Object.keys(records).sort().reverse();

    let totalForms = 0;
    let totalRec = 0;
    let totalCol = 0;
    const rows = [];

    dates.forEach((d) => {
      const dayData = records[d] || {};
      const row = dayData[client.id] || { forms: 0, collected: 0 };
      const f = Number(row.forms) || 0;
      const col = Number(row.collected) || 0;
      if (f === 0 && col === 0) return;
      const rec = f * client.rate;
      const diff = rec - col;
      totalForms += f;
      totalRec += rec;
      totalCol += col;
      rows.push({ d, f, rec, col, diff });
    });

    const netDiff = totalRec - totalCol;
    const statusBadge =
      netDiff > 0
        ? `<span class="pill pending">Pending: ${formatPKR(netDiff)}</span>`
        : netDiff < 0
        ? `<span class="pill advance">Advance: ${formatPKR(Math.abs(netDiff))}</span>`
        : `<span class="pill clear">Clear</span>`;

    let historyHtml = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Date</th><th>Forms</th><th>Wasool Karny</th><th>Wasool Howay</th><th>Status</th></tr>
          </thead>
          <tbody>
    `;
    if (!rows.length) {
      historyHtml += `<tr><td colspan="5" class="muted center">Is client ka koi saved record nahi hai.</td></tr>`;
    } else {
      rows.forEach((r) => {
        const st =
          r.diff > 0
            ? `<span class="pill pending">Pending: ${formatPKR(r.diff)}</span>`
            : r.diff < 0
            ? `<span class="pill advance">Advance: ${formatPKR(Math.abs(r.diff))}</span>`
            : `<span class="pill clear">Clear</span>`;
        historyHtml += `<tr><td><strong>${r.d}</strong></td><td>${r.f}</td><td>${formatPKR(r.rec)}</td><td>${formatPKR(r.col)}</td><td>${st}</td></tr>`;
      });
    }
    historyHtml += `</tbody></table></div>`;

    card.innerHTML = `
      <div class="client-report-head">
        <div>
          <h3>${client.name} — Summary Report</h3>
          <p class="muted">Individual saved history across all dates</p>
        </div>
        <div>${statusBadge}</div>
      </div>
      <div class="client-kpis">
        <div class="client-kpi"><span>Total Forms</span><strong>${totalForms}</strong></div>
        <div class="client-kpi"><span>Wasool Karny</span><strong>${formatPKR(totalRec)}</strong></div>
        <div class="client-kpi"><span>Wasool Howay</span><strong>${formatPKR(totalCol)}</strong></div>
        <div class="client-kpi"><span>Net Baqaya</span><strong>${netDiff >= 0 ? formatPKR(netDiff) + " Pending" : formatPKR(Math.abs(netDiff)) + " Advance"}</strong></div>
      </div>
      ${historyHtml}
    `;
    card.hidden = false;
    if (clearBtn) clearBtn.hidden = false;
  }

  function renderRatesGrid() {
    const grid = document.getElementById("ratesGrid");
    grid.innerHTML = CLIENTS.map(
      (c, i) => `
        <button type="button" class="rate-tile rate-tile-btn ${selectedClientId === c.id ? "active" : ""}" data-client-id="${c.id}">
          <span class="rate-idx">#${i + 1}</span>
          <strong>${c.name}</strong>
        </button>
      `
    ).join("");

    grid.querySelectorAll(".rate-tile-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedClientId = btn.dataset.clientId;
        renderRatesGrid();
        renderClientReport(selectedClientId);
      });
    });
  }

  function updateEntryDateLabel() {
    const labelEl = document.getElementById("activeEntryDateLabel");
    if (!labelEl) return;
    const val = dateInput.value;
    if (!val) {
      labelEl.textContent = "Not selected";
      return;
    }
    const [y, m, d] = val.split("-");
    const dt = new Date(Number(y), Number(m) - 1, Number(d));
    const formatted = dt.toLocaleDateString("en-GB", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
    labelEl.textContent = `${formatted} (${val})`;
  }

  function renderLedgerTable() {
    updateEntryDateLabel();
    const records = loadRecords();
    const selectedDate = dateInput.value;
    const dayData = records[selectedDate] || emptyDayRows();
    const query = (searchInput.value || "").trim().toLowerCase();

    ledgerBody.innerHTML = "";
    CLIENTS.forEach((c, idx) => {
      if (query && !c.name.toLowerCase().includes(query)) return;
      const rowData = dayData[c.id] || { forms: 0, collected: 0 };
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${idx + 1}</td>
        <td><button type="button" class="link-btn client-name-link" data-client-id="${c.id}">${c.name}</button></td>
        <td><input type="number" min="0" class="tbl-input forms-input" data-id="${c.id}" value="${rowData.forms}" /></td>
        <td class="receivable-cell" data-id="${c.id}">PKR 0</td>
        <td><input type="number" min="0" class="tbl-input collected-input" data-id="${c.id}" value="${rowData.collected}" /></td>
        <td class="status-cell" data-id="${c.id}">Clear</td>
      `;
      ledgerBody.appendChild(tr);
    });

    ledgerBody.querySelectorAll(".tbl-input").forEach((inp) => {
      inp.addEventListener("input", () => {
        recalculateDay();
        scheduleAutoSave();
        if (selectedClientId) renderClientReport(selectedClientId);
      });
    });

    ledgerBody.querySelectorAll(".client-name-link").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedClientId = btn.dataset.clientId;
        renderRatesGrid();
        renderClientReport(selectedClientId);
        document.getElementById("sec-clients").scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    recalculateDay();
  }

  function recalculateDay() {
    let totalForms = 0;
    let totalReceivable = 0;
    let totalCollected = 0;
    let netDiff = 0;

    CLIENTS.forEach((c) => {
      const formsEl = ledgerBody.querySelector(`.forms-input[data-id="${c.id}"]`);
      const colEl = ledgerBody.querySelector(`.collected-input[data-id="${c.id}"]`);
      if (!formsEl || !colEl) return;

      const recCell = ledgerBody.querySelector(`.receivable-cell[data-id="${c.id}"]`);
      const stCell = ledgerBody.querySelector(`.status-cell[data-id="${c.id}"]`);

      const forms = Math.max(0, Number(formsEl.value) || 0);
      const collected = Math.max(0, Number(colEl.value) || 0);
      const receivable = forms * c.rate;
      const diff = receivable - collected;

      totalForms += forms;
      totalReceivable += receivable;
      totalCollected += collected;
      netDiff += diff;

      recCell.textContent = formatPKR(receivable);
      if (diff > 0) {
        stCell.innerHTML = `<span class="pill pending">Pending: ${formatPKR(diff)}</span>`;
      } else if (diff < 0) {
        stCell.innerHTML = `<span class="pill advance">Advance: ${formatPKR(Math.abs(diff))}</span>`;
      } else {
        stCell.innerHTML = `<span class="pill clear">Clear</span>`;
      }
    });

    document.getElementById("dayForms").textContent = totalForms;
    document.getElementById("dayReceivable").textContent = formatPKR(totalReceivable);
    document.getElementById("dayCollected").textContent = formatPKR(totalCollected);
    const todayBadge = document.getElementById("todayEarningBadge");
    const todayHint = document.getElementById("todayEarningHint");
    if (todayBadge) todayBadge.textContent = formatPKR(totalReceivable);
    if (todayHint) {
      const sel = dateInput.value || todayStr();
      todayHint.textContent = (sel === todayStr() ? "Today" : sel) + " • Collected: " + formatPKR(totalCollected);
    }
    const dayStatusEl = document.getElementById("dayStatus");
    if (netDiff > 0) {
      dayStatusEl.textContent = "Pending: " + formatPKR(netDiff);
    } else if (netDiff < 0) {
      dayStatusEl.textContent = "Advance: " + formatPKR(Math.abs(netDiff));
    } else {
      dayStatusEl.textContent = "Clear";
    }
  }

  function saveCurrentDay() {
    const selectedDate = dateInput.value;
    if (!selectedDate) {
      alert("Please select a date.");
      return;
    }
    const records = loadRecords();
    const existing = records[selectedDate] || emptyDayRows();
    const dayData = { ...existing };

    CLIENTS.forEach((c) => {
      const formsEl = ledgerBody.querySelector(`.forms-input[data-id="${c.id}"]`);
      const colEl = ledgerBody.querySelector(`.collected-input[data-id="${c.id}"]`);
      if (formsEl && colEl) {
        dayData[c.id] = {
          forms: Math.max(0, Number(formsEl.value) || 0),
          collected: Math.max(0, Number(colEl.value) || 0)
        };
      }
    });

    records[selectedDate] = dayData;
    saveRecords(records);
    renderSummaries();
    alert("Entry saved for date: " + selectedDate);
  }

  function deleteDateRecord(targetDate) {
    if (!targetDate) return;
    const records = loadRecords();
    if (!records[targetDate]) {
      alert("No record found for " + targetDate);
      return;
    }
    if (!confirm("Kya aap waqai " + targetDate + " ka sara data delete karna chahte hain?")) {
      return;
    }
    delete records[targetDate];
    saveRecords(records);
    renderLedgerTable();
    renderSummaries();
  }

  function computeClientBalances(records) {
    return CLIENTS.map((c) => {
      let forms = 0;
      let receivable = 0;
      let collected = 0;
      Object.values(records).forEach((dayData) => {
        const row = dayData[c.id] || { forms: 0, collected: 0 };
        const f = Number(row.forms) || 0;
        const col = Number(row.collected) || 0;
        forms += f;
        receivable += f * c.rate;
        collected += col;
      });
      const diff = receivable - collected;
      return {
        ...c,
        forms,
        receivable,
        collected,
        pending: diff > 0 ? diff : 0,
        advance: diff < 0 ? Math.abs(diff) : 0
      };
    });
  }

  function renderSummaries() {
    const records = loadRecords();
    const clientStats = computeClientBalances(records);

    let sumForms = 0, sumReceivable = 0, sumCollected = 0, sumPending = 0, sumAdvance = 0;
    clientStats.forEach((s) => {
      sumForms += s.forms;
      sumReceivable += s.receivable;
      sumCollected += s.collected;
      sumPending += s.pending;
      sumAdvance += s.advance;
    });

    document.getElementById("sumForms").textContent = sumForms;
    document.getElementById("sumReceivable").textContent = formatPKR(sumReceivable);
    document.getElementById("sumCollected").textContent = formatPKR(sumCollected);
    document.getElementById("sumPending").textContent = formatPKR(sumPending);
    document.getElementById("sumAdvance").textContent = formatPKR(sumAdvance);

    const netBaqaya = sumPending - sumAdvance;
    const badge = document.getElementById("totalBaqayaBadge");
    if (netBaqaya >= 0) {
      badge.textContent = formatPKR(netBaqaya) + " Pending";
    } else {
      badge.textContent = formatPKR(Math.abs(netBaqaya)) + " Advance";
    }

    const dates = Object.keys(records).sort().reverse();
    dateSummaryBody.innerHTML = "";
    if (!dates.length) {
      dateSummaryBody.innerHTML = `<tr><td colspan="7" class="muted center">Abhi koi date record save nahi hai.</td></tr>`;
      return;
    }

    dates.forEach((d) => {
      const dayData = records[d];
      let dForms = 0, dRec = 0, dCol = 0, dPen = 0, dAdv = 0;
      CLIENTS.forEach((c) => {
        const row = dayData[c.id] || { forms: 0, collected: 0 };
        const f = Number(row.forms) || 0;
        const col = Number(row.collected) || 0;
        const rec = f * c.rate;
        const diff = rec - col;
        dForms += f;
        dRec += rec;
        dCol += col;
        if (diff > 0) dPen += diff;
        if (diff < 0) dAdv += Math.abs(diff);
      });

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>${d}</strong></td>
        <td>${dForms}</td>
        <td>${formatPKR(dRec)}</td>
        <td>${formatPKR(dCol)}</td>
        <td class="text-danger">${formatPKR(dPen)}</td>
        <td class="text-success">${formatPKR(dAdv)}</td>
        <td>
          <button type="button" class="btn btn-sm btn-ghost load-date-btn" data-date="${d}">Open</button>
          <button type="button" class="btn btn-sm btn-danger-soft del-date-btn" data-date="${d}">Delete</button>
        </td>
      `;
      dateSummaryBody.appendChild(tr);
    });

    dateSummaryBody.querySelectorAll(".load-date-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        dateInput.value = btn.dataset.date;
        renderLedgerTable();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    dateSummaryBody.querySelectorAll(".del-date-btn").forEach((btn) => {
      btn.addEventListener("click", () => deleteDateRecord(btn.dataset.date));
    });
  }

  function openBaqayaModal() {
    const records = loadRecords();
    const stats = computeClientBalances(records);
    const totalPending = stats.reduce((a, b) => a + b.pending, 0);
    const totalAdvance = stats.reduce((a, b) => a + b.advance, 0);

    let html = `
      <div class="baqaya-banner">
        <div><strong>Total Pending:</strong> <span class="text-danger">${formatPKR(totalPending)}</span></div>
        <div><strong>Total Advance:</strong> <span class="text-success">${formatPKR(totalAdvance)}</span></div>
      </div>
      <table>
        <thead><tr><th>Client</th><th>Receivable</th><th>Collected</th><th>Balance</th></tr></thead>
        <tbody>
    `;
    stats.forEach((s) => {
      let balText = `<span class="pill clear">Clear</span>`;
      if (s.pending > 0) balText = `<span class="pill pending">Pending: ${formatPKR(s.pending)}</span>`;
      if (s.advance > 0) balText = `<span class="pill advance">Advance: ${formatPKR(s.advance)}</span>`;
      html += `<tr><td>${s.name}</td><td>${formatPKR(s.receivable)}</td><td>${formatPKR(s.collected)}</td><td>${balText}</td></tr>`;
    });
    html += "</tbody></table>";

    document.getElementById("baqayaContent").innerHTML = html;
    document.getElementById("baqayaModal").hidden = false;
  }

  function exportCSV() {
    const records = loadRecords();
    const rows = [["Date", "Client", "Forms", "Receivable", "Collected", "Pending", "Advance"]];
    Object.keys(records).sort().forEach((d) => {
      const dayData = records[d];
      CLIENTS.forEach((c) => {
        const row = dayData[c.id] || { forms: 0, collected: 0 };
        const f = Number(row.forms) || 0;
        const col = Number(row.collected) || 0;
        const rec = f * c.rate;
        const diff = rec - col;
        rows.push([d, c.name, f, rec, col, diff > 0 ? diff : 0, diff < 0 ? Math.abs(diff) : 0]);
      });
    });
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "anas_office_management_system.csv";
    a.click();
    URL.revokeObjectURL(url);
  }


  let autoSaveTimer = null;

  function setAutoSaveStatus(text, isSaving) {
    const el = document.getElementById("autoSaveStatus");
    if (!el) return;
    el.textContent = text;
    el.classList.toggle("saving", Boolean(isSaving));
  }

  function persistCurrentDayAuto() {
    const selectedDate = dateInput.value;
    if (!selectedDate) return;
    const records = loadRecords();
    const existing = records[selectedDate] || emptyDayRows();
    const dayData = { ...existing };

    let hasAnyInput = false;
    CLIENTS.forEach((c) => {
      const formsEl = ledgerBody.querySelector(`.forms-input[data-id="${c.id}"]`);
      const colEl = ledgerBody.querySelector(`.collected-input[data-id="${c.id}"]`);
      if (formsEl && colEl) {
        const f = Math.max(0, Number(formsEl.value) || 0);
        const col = Math.max(0, Number(colEl.value) || 0);
        dayData[c.id] = { forms: f, collected: col };
        if (f > 0 || col > 0) hasAnyInput = true;
      }
    });

    if (!hasAnyInput && !records[selectedDate]) {
      setAutoSaveStatus("Ready", false);
      return;
    }

    records[selectedDate] = dayData;
    saveRecords(records);
    renderSummaries();
    if (selectedClientId) renderClientReport(selectedClientId);
    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    setAutoSaveStatus("Auto-saved " + nowTime, false);
  }

  function scheduleAutoSave() {
    setAutoSaveStatus("Saving...", true);
    if (autoSaveTimer) clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => { autoSaveTimer = null; persistCurrentDayAuto(); }, 250);
  }

  function downloadBackupJson() {
    const records = loadRecords();
    const payload = {
      app: "Anas office menagment system",
      exportedAt: new Date().toISOString(),
      records
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "anas_office_management_backup_" + todayStr() + ".json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function restoreBackupJsonFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (ev) {
      try {
        const parsed = JSON.parse(String(ev.target.result || "{}"));
        const incoming = parsed && parsed.records && typeof parsed.records === "object"
          ? parsed.records
          : parsed;
        if (!incoming || typeof incoming !== "object") {
          alert("Invalid backup file.");
          return;
        }
        const current = loadRecords();
        const merged = { ...current, ...incoming };
        saveRecords(merged);
        renderLedgerTable();
        renderSummaries();
        alert("Backup successfully restore ho gaya!");
      } catch (_) {
        alert("Backup file read nahi ho saki.");
      }
    };
    reader.readAsText(file);
  }


  // Events
  dateInput.value = todayStr();
  dateInput.addEventListener("change", renderLedgerTable);
  searchInput.addEventListener("input", renderLedgerTable);
  document.getElementById("saveDayBtn").addEventListener("click", saveCurrentDay);
  document.getElementById("deleteDateBtn").addEventListener("click", () => deleteDateRecord(dateInput.value));
  document.getElementById("clearInputsBtn").addEventListener("click", () => {
    ledgerBody.querySelectorAll(".tbl-input").forEach((i) => (i.value = 0));
    recalculateDay();
  });
  document.getElementById("totalBaqayaBtn").addEventListener("click", openBaqayaModal);
  document.getElementById("uploadSyncBtn").addEventListener("click", () => {
    persistCurrentDayAuto();
    Store.refresh().then((ok) => setAutoSaveStatus(ok ? "Online synced ✓" : "Sync baqi hai", false));
  });
  document.getElementById("backupJsonBtn").addEventListener("click", downloadBackupJson);
  const restoreInput = document.getElementById("restoreJsonInput");
  document.getElementById("restoreJsonBtn").addEventListener("click", () => restoreInput.click());
  restoreInput.addEventListener("change", (e) => {
    if (e.target.files && e.target.files[0]) {
      restoreBackupJsonFile(e.target.files[0]);
      e.target.value = "";
    }
  });
  document.getElementById("exportCsvBtn").addEventListener("click", exportCSV);

  document.getElementById("logoutBtn").addEventListener("click", () => {
    Auth.logout();
  });

  // Sidebar navigation & mobile drawer
  const sidebar = document.getElementById("sidebar");
  document.getElementById("openSidebarBtn").addEventListener("click", () => sidebar.classList.add("open"));
  document.getElementById("closeSidebarBtn").addEventListener("click", () => sidebar.classList.remove("open"));
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".nav-item").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const target = document.getElementById(btn.dataset.target);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      sidebar.classList.remove("open");
    });
  });

  // Password modal
  const passModal = document.getElementById("passwordModal");
  const passForm = document.getElementById("passwordForm");
  const passMsg = document.getElementById("passMsg");

  document.getElementById("openPasswordBtn").addEventListener("click", () => {
    passForm.reset();
    passMsg.hidden = true;
    passModal.hidden = false;
  });

  passForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const cur = document.getElementById("currentPass").value;
    const nw = document.getElementById("newPass").value;
    const cf = document.getElementById("confirmPass").value;
    if (nw !== cf) {
      passMsg.textContent = "New password aur confirm password match nahi kar rahay.";
      passMsg.className = "error-text";
      passMsg.hidden = false;
      return;
    }
    const res = await Auth.changePassword(cur, nw);
    passMsg.textContent = res.message;
    passMsg.className = res.ok ? "info-text" : "error-text";
    passMsg.hidden = false;
    if (res.ok) {
      setTimeout(() => { passModal.hidden = true; }, 900);
    }
  });

  document.querySelectorAll(".close-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById(btn.dataset.close).hidden = true;
    });
  });

  renderRatesGrid();
  renderLedgerTable();
  renderSummaries();

  Store.start(() => {
    if (autoSaveTimer) return;
    renderLedgerKeepFocus();
    renderSummaries();
    if (selectedClientId) renderClientReport(selectedClientId);
  }, (text) => setAutoSaveStatus(text, false));

  function renderLedgerKeepFocus() {
    const a = document.activeElement;
    const sel = a && a.classList.contains("tbl-input") ? `.${a.classList[1]}[data-id="${a.dataset.id}"]` : null;
    renderLedgerTable();
    const el = sel && ledgerBody.querySelector(sel);
    if (el) el.focus();
  }
})();
