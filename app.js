(function () {
  "use strict";

  const STORAGE_KEYS = {
    expenses: "pocketledger_expenses_v1",
    budget: "pocketledger_budget_v1",
    theme: "pocketledger_theme_v1",
  };

  const CATEGORY_COLORS = {
    Food: "#2563eb",
    Transport: "#0d9488",
    "Books & Study": "#7c3aed",
    "Hostel & Bills": "#ea580c",
    Entertainment: "#db2777",
    Other: "#64748b",
  };

  let expenses = loadJSON(STORAGE_KEYS.expenses, []);
  let monthlyBudget = Number(localStorage.getItem(STORAGE_KEYS.budget)) || 5000;
  let editingId = null;

  const monthFilter = document.getElementById("monthFilter");
  const themeToggle = document.getElementById("themeToggle");
  const totalSpentEl = document.getElementById("totalSpent");
  const expenseCountEl = document.getElementById("expenseCount");
  const budgetDisplayEl = document.getElementById("budgetDisplay");
  const budgetProgressEl = document.getElementById("budgetProgress");
  const remainingBudgetEl = document.getElementById("remainingBudget");
  const budgetStatusEl = document.getElementById("budgetStatus");
  const topCategoryEl = document.getElementById("topCategory");
  const topCategoryAmountEl = document.getElementById("topCategoryAmount");

  const formTitleEl = document.getElementById("formTitle");
  const expenseForm = document.getElementById("expenseForm");
  const titleInput = document.getElementById("titleInput");
  const amountInput = document.getElementById("amountInput");
  const dateInput = document.getElementById("dateInput");
  const categoryInput = document.getElementById("categoryInput");
  const submitBtn = document.getElementById("submitBtn");
  const cancelEditBtn = document.getElementById("cancelEditBtn");

  const searchInput = document.getElementById("searchInput");
  const categoryFilter = document.getElementById("categoryFilter");
  const tableBody = document.getElementById("expenseTableBody");
  const emptyState = document.getElementById("emptyState");
  const donutChart = document.getElementById("donutChart");
  const categoryLegend = document.getElementById("categoryLegend");

  const loadDemoBtn = document.getElementById("loadDemoBtn");
  const exportCsvBtn = document.getElementById("exportCsvBtn");
  const clearAllBtn = document.getElementById("clearAllBtn");

  const editBudgetBtn = document.getElementById("editBudgetBtn");
  const budgetModal = document.getElementById("budgetModal");
  const budgetForm = document.getElementById("budgetForm");
  const budgetInput = document.getElementById("budgetInput");
  const closeBudgetModal = document.getElementById("closeBudgetModal");

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function saveExpenses() {
    localStorage.setItem(STORAGE_KEYS.expenses, JSON.stringify(expenses));
  }

  function formatCurrency(value) {
    return "₹" + Number(value).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function todayISO() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function currentMonthISO() {
    return todayISO().slice(0, 7);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    themeToggle.textContent = theme === "dark" ? "Light mode" : "Dark mode";
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  }

  function getMonthExpenses() {
    const selectedMonth = monthFilter.value;
    return expenses
      .filter((item) => !selectedMonth || item.date.startsWith(selectedMonth))
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  function getFilteredExpenses(monthItems) {
    const query = searchInput.value.trim().toLowerCase();
    const selectedCategory = categoryFilter.value;
    return monthItems.filter((item) => {
      const matchesCategory =
        selectedCategory === "All" || item.category === selectedCategory;
      const matchesQuery =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  }

  function computeCategoryTotals(items) {
    const totals = {};
    for (const item of items) {
      totals[item.category] = (totals[item.category] || 0) + Number(item.amount);
    }
    return Object.entries(totals).sort((a, b) => b[1] - a[1]);
  }

  function renderSummary(monthItems) {
    const total = monthItems.reduce((sum, item) => sum + Number(item.amount), 0);
    const remaining = monthlyBudget - total;
    const pct = monthlyBudget > 0 ? (total / monthlyBudget) * 100 : 0;

    totalSpentEl.textContent = formatCurrency(total);
    expenseCountEl.textContent =
      monthItems.length === 1 ? "1 transaction" : `${monthItems.length} transactions`;
    budgetDisplayEl.textContent = formatCurrency(monthlyBudget);
    remainingBudgetEl.textContent = formatCurrency(remaining);

    budgetProgressEl.style.width = `${Math.min(pct, 100)}%`;
    budgetProgressEl.classList.remove("warn", "over");

    if (total > monthlyBudget) {
      budgetProgressEl.classList.add("over");
      budgetStatusEl.textContent = `Over budget by ${formatCurrency(total - monthlyBudget)}`;
    } else if (pct >= 80) {
      budgetProgressEl.classList.add("warn");
      budgetStatusEl.textContent = `${pct.toFixed(0)}% of budget used`;
    } else {
      budgetStatusEl.textContent = `${pct.toFixed(0)}% of budget used`;
    }

    const breakdown = computeCategoryTotals(monthItems);
    if (breakdown.length === 0) {
      topCategoryEl.textContent = "—";
      topCategoryAmountEl.textContent = "No spending yet";
    } else {
      const [topName, topVal] = breakdown[0];
      topCategoryEl.textContent = topName;
      topCategoryAmountEl.textContent = formatCurrency(topVal);
    }

    renderDonut(breakdown, total);
  }

  function createSvgElement(tag, attrs) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    return el;
  }

  function renderDonut(breakdown, total) {
    donutChart.textContent = "";
    categoryLegend.textContent = "";

    const cx = 90;
    const cy = 90;
    const radius = 64;
    const circumference = 2 * Math.PI * radius;

    donutChart.appendChild(
      createSvgElement("circle", {
        cx,
        cy,
        r: radius,
        fill: "none",
        stroke: "var(--border)",
        "stroke-width": 20,
      })
    );

    if (total <= 0) {
      const text = createSvgElement("text", {
        x: cx,
        y: cy + 5,
        "text-anchor": "middle",
        fill: "var(--muted)",
        "font-size": 14,
        "font-weight": 600,
      });
      text.textContent = "No data";
      donutChart.appendChild(text);

      const li = document.createElement("li");
      li.className = "legend-item";
      li.style.color = "var(--muted)";
      li.textContent = "Add an expense to see category split.";
      categoryLegend.appendChild(li);
      return;
    }

    let offset = 0;
    for (const [category, amount] of breakdown) {
      const fraction = amount / total;
      const slice = fraction * circumference;
      const color = CATEGORY_COLORS[category] || CATEGORY_COLORS.Other;

      donutChart.appendChild(
        createSvgElement("circle", {
          cx,
          cy,
          r: radius,
          fill: "none",
          stroke: color,
          "stroke-width": 20,
          "stroke-dasharray": `${slice} ${circumference - slice}`,
          "stroke-dashoffset": -offset,
          transform: `rotate(-90 ${cx} ${cy})`,
        })
      );
      offset += slice;

      const li = document.createElement("li");
      li.className = "legend-item";
      const left = document.createElement("span");
      left.className = "legend-left";
      const dot = document.createElement("span");
      dot.className = "legend-dot";
      dot.style.backgroundColor = color;
      const label = document.createElement("span");
      label.textContent = category;
      left.append(dot, label);

      const right = document.createElement("strong");
      right.textContent = `${(fraction * 100).toFixed(0)}%`;
      li.append(left, right);
      categoryLegend.appendChild(li);
    }

    const centerText = createSvgElement("text", {
      x: cx,
      y: cy - 2,
      "text-anchor": "middle",
      fill: "var(--text)",
      "font-size": 14,
      "font-weight": 700,
    });
    centerText.textContent = formatCurrency(total).replace(".00", "");
    const subText = createSvgElement("text", {
      x: cx,
      y: cy + 15,
      "text-anchor": "middle",
      fill: "var(--muted)",
      "font-size": 11,
    });
    subText.textContent = "total";
    donutChart.append(centerText, subText);
  }

  function renderTable(filteredItems) {
    tableBody.textContent = "";
    if (filteredItems.length === 0) {
      emptyState.classList.remove("hidden");
      return;
    }
    emptyState.classList.add("hidden");

    for (const item of filteredItems) {
      const tr = document.createElement("tr");

      const dateTd = document.createElement("td");
      dateTd.textContent = item.date;

      const titleTd = document.createElement("td");
      titleTd.textContent = item.title;

      const catTd = document.createElement("td");
      const badge = document.createElement("span");
      badge.className = "badge";
      badge.style.backgroundColor =
        CATEGORY_COLORS[item.category] || CATEGORY_COLORS.Other;
      badge.textContent = item.category;
      catTd.appendChild(badge);

      const amtTd = document.createElement("td");
      amtTd.className = "num";
      amtTd.textContent = formatCurrency(item.amount);

      const actTd = document.createElement("td");
      actTd.className = "actions-col";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "row-btn edit";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => startEdit(item.id));

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "row-btn delete";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", () => deleteExpense(item.id));

      actTd.append(editBtn, delBtn);
      tr.append(dateTd, titleTd, catTd, amtTd, actTd);
      tableBody.appendChild(tr);
    }
  }

  function render() {
    const monthItems = getMonthExpenses();
    const filtered = getFilteredExpenses(monthItems);
    renderSummary(monthItems);
    renderTable(filtered);
  }

  function resetForm() {
    editingId = null;
    expenseForm.reset();
    dateInput.value = todayISO();
    formTitleEl.textContent = "Add Expense";
    submitBtn.textContent = "Add Expense";
    cancelEditBtn.classList.add("hidden");
  }

  function startEdit(id) {
    const item = expenses.find((e) => e.id === id);
    if (!item) return;
    editingId = id;
    titleInput.value = item.title;
    amountInput.value = item.amount;
    dateInput.value = item.date;
    categoryInput.value = item.category;
    formTitleEl.textContent = "Edit Expense";
    submitBtn.textContent = "Update Expense";
    cancelEditBtn.classList.remove("hidden");
    titleInput.focus();
  }

  function deleteExpense(id) {
    expenses = expenses.filter((e) => e.id !== id);
    if (editingId === id) resetForm();
    saveExpenses();
    render();
  }

  function csvSafeCell(value) {
    const str = String(value);
    const safe = /^[=+\-@\t\r]/.test(str) ? "'" + str : str;
    return `"${safe.replace(/"/g, '""')}"`;
  }

  function exportCsv() {
    const items = getFilteredExpenses(getMonthExpenses());
    if (items.length === 0) {
      alert("No expenses to export for the current view.");
      return;
    }
    const lines = [["Date", "Description", "Category", "Amount"].join(",")];
    for (const item of items) {
      lines.push(
        [
          csvSafeCell(item.date),
          csvSafeCell(item.title),
          csvSafeCell(item.category),
          Number(item.amount).toFixed(2),
        ].join(",")
      );
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `expenses-${monthFilter.value || "all"}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function loadDemoData() {
    const month = monthFilter.value || currentMonthISO();
    const demo = [
      { id: "demo-1", title: "Canteen Meals", amount: 850, category: "Food", date: `${month}-03` },
      { id: "demo-2", title: "Metro & Bus Pass", amount: 420, category: "Transport", date: `${month}-05` },
      { id: "demo-3", title: "Data Structures Textbook", amount: 540, category: "Books & Study", date: `${month}-08` },
      { id: "demo-4", title: "Hostel Electricity Share", amount: 650, category: "Hostel & Bills", date: `${month}-10` },
      { id: "demo-5", title: "Weekend Movie", amount: 280, category: "Entertainment", date: `${month}-12` },
      { id: "demo-6", title: "Notebook & Pens", amount: 190, category: "Books & Study", date: `${month}-14` },
    ];
    let added = 0;
    for (const entry of demo) {
      if (!expenses.some((e) => e.id === entry.id)) {
        expenses.push(entry);
        added++;
      }
    }
    saveExpenses();
    render();
    if (added === 0) {
      alert("Demo expenses are already loaded for this month.");
    }
  }

  expenseForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = titleInput.value.trim();
    const amount = Number(amountInput.value);
    const date = dateInput.value;
    const category = categoryInput.value;

    if (!title || !date || !Number.isFinite(amount) || amount <= 0) {
      return;
    }

    if (editingId) {
      const target = expenses.find((e) => e.id === editingId);
      if (target) {
        target.title = title;
        target.amount = Math.round(amount * 100) / 100;
        target.date = date;
        target.category = category;
      }
    } else {
      expenses.push({
        id: "exp-" + Date.now() + "-" + Math.floor(Math.random() * 10000),
        title,
        amount: Math.round(amount * 100) / 100,
        date,
        category,
      });
    }

    monthFilter.value = date.slice(0, 7);
    saveExpenses();
    resetForm();
    render();
  });

  cancelEditBtn.addEventListener("click", resetForm);
  monthFilter.addEventListener("change", render);
  searchInput.addEventListener("input", render);
  categoryFilter.addEventListener("change", render);
  loadDemoBtn.addEventListener("click", loadDemoData);
  exportCsvBtn.addEventListener("click", exportCsv);

  clearAllBtn.addEventListener("click", () => {
    if (expenses.length === 0) return;
    if (confirm("Delete all saved expenses? This cannot be undone.")) {
      expenses = [];
      saveExpenses();
      resetForm();
      render();
    }
  });

  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    applyTheme(current === "dark" ? "light" : "dark");
  });

  editBudgetBtn.addEventListener("click", () => {
    budgetInput.value = monthlyBudget;
    budgetModal.classList.remove("hidden");
    budgetInput.focus();
  });

  closeBudgetModal.addEventListener("click", () => {
    budgetModal.classList.add("hidden");
  });

  budgetModal.addEventListener("click", (event) => {
    if (event.target === budgetModal) {
      budgetModal.classList.add("hidden");
    }
  });

  budgetForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const val = Number(budgetInput.value);
    if (!Number.isFinite(val) || val <= 0) return;
    monthlyBudget = Math.round(val * 100) / 100;
    localStorage.setItem(STORAGE_KEYS.budget, String(monthlyBudget));
    budgetModal.classList.add("hidden");
    render();
  });

  // Initialize app
  applyTheme(localStorage.getItem(STORAGE_KEYS.theme) || "light");
  monthFilter.value = currentMonthISO();
  dateInput.value = todayISO();
  render();
})();
