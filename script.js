// ===== УТИЛІТИ ===========================================================
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

// Безпечний виклик: виконує fn тільки якщо node існує
const when = (node, fn) => node ? fn(node) : void 0;

// Зберігання теми
const THEME_KEY = "npu_theme";

// Дефолтні дані, якщо не знайдено зовнішній JSON
const FALLBACK_OFFICERS = [
  { id: "101", name: "Іван Петров", rank: "Капітан" },
  { id: "102", name: "Сергій Коваленко", rank: "Лейтенант" },
  { id: "103", name: "Олег Шевченко", rank: "Полковник" }
];

// ===== ІНІЦІАЛІЗАЦІЯ ПІСЛЯ DOM READY ====================================
document.addEventListener("DOMContentLoaded", () => {
  setActiveNav();
  setupThemeToggle();
  setupRevealOnScroll();
  setupModal();
  setupDatabaseSearch();
});

// Підсвічування активного пункту меню за URL
function setActiveNav(){
  const path = location.pathname.split("/").pop() || "index.html";
  $$(".nav a").forEach(a => {
    const href = a.getAttribute("href");
    if ((path === "" && href === "index.html") || href === path) {
      a.classList.add("active");
    }
  });
}

// Тема: збереження у localStorage + перемикання
function setupThemeToggle(){
  const btn = $("#themeToggle");
  const saved = localStorage.getItem(THEME_KEY);
  if (saved) document.documentElement.setAttribute("data-theme", saved);

  when(btn, b => {
    b.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem(THEME_KEY, next);
    });
  });
}

// Плавна поява блоків при скролі
function setupRevealOnScroll(){
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add("show");
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0.18 });

  $$(".reveal").forEach(el => observer.observe(el));
}

// Модальне вікно на головній
function setupModal(){
  const modal = $("#applicationModal");
  const openBtn = $("#openApplicationModal");
  const closeBtn = $("#closeApplicationModal");

  when(openBtn, b => b.addEventListener("click", () => modal.classList.add("open")));
  when(closeBtn, b => b.addEventListener("click", () => modal.classList.remove("open")));
  when(modal, m => m.addEventListener("click", (e) => {
    if (e.target === m) m.classList.remove("open");
  }));
}

// Пошук у базі працівників
async function setupDatabaseSearch(){
  const input = $("#searchInput");
  const btn = $("#searchBtn");
  const results = $("#results");

  if (!input || !btn || !results) return; // не на сторінці бази

  // Спробуємо завантажити зовнішній JSON (опційно створиш data/officers.json)
  let officers = [];
  try {
    const res = await fetch("data/officers.json", { cache: "no-store" });
    if (res.ok) officers = await res.json();
  } catch(_) { /* ігноруємо */ }
  if (!Array.isArray(officers) || !officers.length) officers = FALLBACK_OFFICERS;

  const render = (list) => {
    results.innerHTML = "";
    if (!list.length) {
      results.innerHTML = `<div class="result-card"><p class="muted">Нічого не знайдено.</p></div>`;
      return;
    }
    list.forEach(o => {
      const card = document.createElement("div");
      card.className = "result-card";
      card.innerHTML = `
        <h3>${escapeHtml(o.name)}</h3>
        <p>Звання: <strong>${escapeHtml(o.rank || "—")}</strong></p>
        <p>Жетон: <strong>${escapeHtml(o.id)}</strong></p>
      `;
      results.appendChild(card);
    });
  };

  const doSearch = () => {
    const q = input.value.trim().toLowerCase();
    if (!q) { render([]); return; }
    const out = officers.filter(o =>
      (o.name && o.name.toLowerCase().includes(q)) ||
      (o.id && String(o.id).toLowerCase().includes(q)) ||
      (o.rank && o.rank.toLowerCase().includes(q))
    );
    render(out);
  };

  input.addEventListener("input", doSearch);
  btn.addEventListener("click", doSearch);
}

// Маленький хелпер для безпеки
function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
