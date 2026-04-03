const balance = document.getElementById("balance");
const balanceLabel = document.getElementById("balance-label");
const list = document.getElementById("list");
const form = document.getElementById("form");
const text = document.getElementById("text");
const amount = document.getElementById("amount");
const category = document.getElementById("category");

const themeCheckbox = document.getElementById("checkbox");
const limitInput = document.getElementById("limit");
const limitWarning = document.getElementById("limit-warning");
const customCategoryInput = document.getElementById("custom-category");
const addCategoryBtn = document.getElementById("add-category-btn");

const sortSelect = document.getElementById("sort");
const periodFilterSelect = document.getElementById("period-filter");
const recapBtns = document.querySelectorAll(".recap-btn");
const recapContent = document.getElementById("monthly-summary");

let transactions = JSON.parse(localStorage.getItem("transactions")) || [];
let categories = JSON.parse(localStorage.getItem("categories")) || [
  "Food",
  "Transport",
  "Fun",
];
let spendingLimit = localStorage.getItem("limit") || "";
let currentRecapType = "monthly";
let expenseChart;

// 1. Logika Mode Gelap (Smart Switch)
if (localStorage.getItem("theme") === "dark") {
  document.body.classList.add("dark-mode");
  themeCheckbox.checked = true;
}

themeCheckbox.addEventListener("change", (e) => {
  if (e.target.checked) {
    document.body.classList.add("dark-mode");
    localStorage.setItem("theme", "dark");
  } else {
    document.body.classList.remove("dark-mode");
    localStorage.setItem("theme", "light");
  }
  updateChart();
});

// 2. Logika Batas Pengeluaran
limitInput.value = spendingLimit;
limitInput.addEventListener("input", (e) => {
  spendingLimit = e.target.value;
  localStorage.setItem("limit", spendingLimit);
  updateDOM();
});

// 3. Logika Kategori Kustom
function renderCategories() {
  category.innerHTML = categories
    .map((cat) => `<option value="${cat}">${cat}</option>`)
    .join("");
}

addCategoryBtn.addEventListener("click", () => {
  const newCat = customCategoryInput.value.trim();
  if (newCat && !categories.includes(newCat)) {
    categories.push(newCat);
    localStorage.setItem("categories", JSON.stringify(categories));
    renderCategories();
    customCategoryInput.value = "";
  }
});

// 4. Logika Pengiriman Form
form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (text.value.trim() === "" || amount.value.trim() === "") {
    alert("Please fill in all fields");
    return;
  }

  const transaction = {
    id: Math.floor(Math.random() * 100000000),
    text: text.value,
    amount: +amount.value,
    category: category.value,
    date: new Date().toISOString(),
  };

  transactions.push(transaction);
  localStorage.setItem("transactions", JSON.stringify(transactions));
  text.value = "";
  amount.value = "";
  updateDOM();
});

function removeTransaction(id) {
  transactions = transactions.filter((t) => t.id !== id);
  localStorage.setItem("transactions", JSON.stringify(transactions));
  updateDOM();
}

// 5. FILTER WAKTU (HISTORY) LOGIC
periodFilterSelect.addEventListener("change", updateDOM);
sortSelect.addEventListener("change", updateDOM);

function getFilteredTransactions() {
  const period = periodFilterSelect.value;
  const now = new Date();
  const currMonth = now.getMonth();
  const currYear = now.getFullYear();

  return transactions.filter((t) => {
    if (period === "all") return true;
    const d = new Date(t.date || now);
    const m = d.getMonth();
    const y = d.getFullYear();

    if (period === "this-month") return m === currMonth && y === currYear;
    if (period === "last-month") {
      let lm = currMonth - 1;
      let ly = currYear;
      if (lm < 0) {
        lm = 11;
        ly--;
      }
      return m === lm && y === ly;
    }
    if (period === "this-year") return y === currYear;
    if (period === "last-year") return y === currYear - 1;
    return true;
  });
}

function renderList(filteredData) {
  list.innerHTML = "";

  if (filteredData.length === 0) {
    list.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📂</div>
                <p>No history found</p>
                <span>For the selected period</span>
            </div>
        `;
    return;
  }

  let sorted = [...filteredData];

  if (sortSelect.value === "amount-asc")
    sorted.sort((a, b) => a.amount - b.amount);
  else if (sortSelect.value === "amount-desc")
    sorted.sort((a, b) => b.amount - a.amount);
  else sorted.sort((a, b) => new Date(b.date) - new Date(a.date));

  sorted.forEach((t) => {
    const d = new Date(t.date || new Date());
    const dateStr = d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const li = document.createElement("li");
    li.innerHTML = `
            <div class="item-info">
                <span class="item-name">${t.text} <span class="item-date">(${dateStr})</span></span>
                <span class="item-category">${t.category}</span>
                <span class="item-amount">$${t.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            <button class="delete-btn" onclick="removeTransaction(${t.id})">Delete</button>
        `;
    list.appendChild(li);
  });
}

// 6. REKAPITULASI DINAMIS
recapBtns.forEach((btn) => {
  btn.addEventListener("click", (e) => {
    recapBtns.forEach((b) => b.classList.remove("active"));
    e.target.classList.add("active");
    currentRecapType = e.target.getAttribute("data-type");
    renderRecap();
  });
});

function renderRecap() {
  const recapData = {};
  const chronoTransactions = [...transactions].sort(
    (a, b) => new Date(b.date) - new Date(a.date),
  );

  chronoTransactions.forEach((t) => {
    const d = new Date(t.date || new Date());
    let key = "";

    if (currentRecapType === "daily") {
      key = d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } else if (currentRecapType === "weekly") {
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1);
      const startOfWeek = new Date(d);
      startOfWeek.setDate(diff);
      key = `Week of ${startOfWeek.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
    } else if (currentRecapType === "monthly") {
      key = d.toLocaleString("en-US", { month: "long", year: "numeric" });
    } else if (currentRecapType === "yearly") {
      key = d.getFullYear().toString();
    }

    recapData[key] = (recapData[key] || 0) + t.amount;
  });

  if (Object.keys(recapData).length === 0) {
    recapContent.innerHTML =
      '<p style="justify-content:center; color:var(--text-muted)">No data available</p>';
  } else {
    recapContent.innerHTML = Object.keys(recapData)
      .map(
        (k) =>
          `<p><span>${k}</span> <strong>$${recapData[k].toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></p>`,
      )
      .join("");
  }
}

// 7. CHART.JS & CUSTOM CENTER PLUGIN
function updateChart(filteredData) {
  const ctx = document.getElementById("myChart").getContext("2d");
  const categoryTotals = {};
  const isDarkMode = document.body.classList.contains("dark-mode");

  let bgColors = [
    "#3a86ff",
    "#ff006e",
    "#ffbe0b",
    "#8338ec",
    "#06d6a0",
    "#ef233c",
  ];
  let chartLabels = [];
  let chartData = [];

  const dataToChart = filteredData || getFilteredTransactions();
  const totalAmount = dataToChart.reduce((acc, t) => acc + t.amount, 0);
  const totalText = `$${totalAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  dataToChart.forEach((t) => {
    categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
  });

  if (Object.keys(categoryTotals).length === 0) {
    chartLabels = ["No Data for Period"];
    chartData = [1];
    bgColors = [
      isDarkMode ? "rgba(51, 65, 85, 0.5)" : "rgba(226, 232, 240, 0.8)",
    ];
  } else {
    chartLabels = Object.keys(categoryTotals);
    chartData = Object.values(categoryTotals);
  }

  if (expenseChart) expenseChart.destroy();

  Chart.defaults.color = isDarkMode ? "#94a3b8" : "#8d99ae";
  Chart.defaults.font.family = "'Poppins', sans-serif";

  expenseChart = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: chartLabels,
      datasets: [
        {
          data: chartData,
          backgroundColor: bgColors,
          borderWidth: isDarkMode ? 2 : 3,
          borderColor: isDarkMode ? "#1e293b" : "#ffffff",
          hoverOffset: Object.keys(categoryTotals).length === 0 ? 0 : 8,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "72%",
      plugins: {
        legend: {
          position: "bottom",
          labels: { padding: 20, usePointStyle: true, pointStyle: "circle" },
        },
        tooltip: { enabled: Object.keys(categoryTotals).length !== 0 },
        // Melempar teks total ke dalam plugin custom kita di bawah
        centerText: {
          text: Object.keys(categoryTotals).length === 0 ? "" : totalText,
        },
      },
    },
    // CUSTOM PLUGIN UNTUK TEKS DI TENGAH DOUGHNUT
    plugins: [
      {
        id: "centerText",
        beforeDraw: function (chart) {
          const text = chart.options.plugins.centerText?.text;
          if (!text) return;

          const chartCtx = chart.ctx;
          const meta = chart.getDatasetMeta(0);
          if (!meta || !meta.data || meta.data.length === 0) return;

          // Mendapatkan titik tengah diagram yang presisi
          const centerX = meta.data[0].x;
          const centerY = meta.data[0].y;

          chartCtx.restore();

          // 1. Menggambar label "TOTAL"
          chartCtx.font = "600 12px Poppins";
          chartCtx.textBaseline = "middle";
          chartCtx.fillStyle = isDarkMode ? "#94a3b8" : "#8d99ae";
          const labelText = "TOTAL";
          const labelX = Math.round(
            centerX - chartCtx.measureText(labelText).width / 2,
          );
          const labelY = centerY - 15;
          chartCtx.fillText(labelText, labelX, labelY);

          // 2. Menggambar angka total
          chartCtx.font = "700 22px Poppins";
          chartCtx.fillStyle = isDarkMode ? "#f8fafc" : "#2b2d42";
          const textX = Math.round(
            centerX - chartCtx.measureText(text).width / 2,
          );
          const textY = centerY + 12;
          chartCtx.fillText(text, textX, textY);

          chartCtx.save();
        },
      },
    ],
  });
}

// 8. MASTER DOM UPDATER
function updateDOM() {
  const filteredData = getFilteredTransactions();

  renderCategories();
  renderList(filteredData);
  updateChart(filteredData);
  renderRecap();

  const filterText =
    periodFilterSelect.options[periodFilterSelect.selectedIndex].text;
  balanceLabel.innerText = `TOTAL BALANCE (${filterText.toUpperCase()})`;

  const total = filteredData.reduce((acc, t) => acc + t.amount, 0);
  balance.innerText = `$${total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  if (spendingLimit && total > parseFloat(spendingLimit)) {
    balance.classList.add("over-limit");
    limitWarning.classList.add("show");
  } else {
    balance.classList.remove("over-limit");
    limitWarning.classList.remove("show");
  }
}

updateDOM();
