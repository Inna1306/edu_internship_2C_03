/* =========================================================
   Проект «КИИ» — main.js
   - clock / year
   - mobile nav + active link + scroll reveal
   - roles persistence (localStorage)
   - day cards: open folder + "passed" toggle
   - progress bar (day 1 = 0%, day 12 = 100%)
   ========================================================= */
(function () {
  "use strict";

  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Year ---------- */
  var yearEl = document.querySelector("[data-year]");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- UTC clock ---------- */
  var clock = document.querySelector("[data-clock]");
  function tickClock() {
    if (!clock) return;
    var d = new Date();
    var hh = String(d.getUTCHours()).padStart(2, "0");
    var mm = String(d.getUTCMinutes()).padStart(2, "0");
    clock.textContent = hh + ":" + mm + " UTC";
  }
  tickClock();
  if (clock) setInterval(tickClock, 30000);

  /* ---------- Mobile nav ---------- */
  var navToggle = document.getElementById("nav-toggle");
  var nav = document.querySelector(".nav");
  function closeNav() {
    if (!nav || !navToggle) return;
    nav.classList.remove("nav--open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Открыть меню");
  }
  if (navToggle && nav) {
    navToggle.addEventListener("click", function () {
      var open = nav.classList.toggle("nav--open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      navToggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    });
    nav.querySelectorAll(".nav__link").forEach(function (link) {
      link.addEventListener("click", closeNav);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeNav();
    });
    document.addEventListener("click", function (e) {
      if (!nav.classList.contains("nav--open")) return;
      if (nav.contains(e.target) || navToggle.contains(e.target)) return;
      closeNav();
    });
  }

  /* ---------- Active nav link ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav__link"));
  var sections = navLinks
    .map(function (link) {
      var id = link.getAttribute("href");
      return id && id.charAt(0) === "#" ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length) {
    var navObs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var id = "#" + entry.target.id;
          navLinks.forEach(function (link) {
            link.classList.toggle("is-active", link.getAttribute("href") === id);
          });
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );
    sections.forEach(function (s) { navObs.observe(s); });
  }

  /* ---------- Scroll reveal ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if (!prefersReduced && "IntersectionObserver" in window) {
    var revealObs = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealEls.forEach(function (el) { revealObs.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* =========================================================
     ROLES — сохранение фамилий (localStorage)
     ========================================================= */
  var ROLES_KEY = "kii.roles.v1";
  var nameInputs = Array.prototype.slice.call(document.querySelectorAll(".name-input"));
  var rolesState = {};

  try {
    rolesState = JSON.parse(localStorage.getItem(ROLES_KEY) || "{}") || {};
  } catch (e) {
    rolesState = {};
  }

  nameInputs.forEach(function (input) {
    if (rolesState[input.id] != null) input.value = rolesState[input.id];
    input.addEventListener("input", function () {
      rolesState[input.id] = input.value;
      try {
        localStorage.setItem(ROLES_KEY, JSON.stringify(rolesState));
      } catch (e) { /* хранилище недоступно — молча игнорируем */ }
    });
  });

  /* ---------- Карточки ролей: переход на описание роли ---------- */
  var roleCards = Array.prototype.slice.call(document.querySelectorAll(".js-role"));

  roleCards.forEach(function (card) {
    var href = card.getAttribute("data-href");

    card.addEventListener("click", function (e) {
      if (e.target.closest("input, textarea, select, button, a")) return;
      if (href) window.location.href = href;
    });

    card.addEventListener("keydown", function (e) {
      if (e.target !== card) return;
      if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        if (href) window.location.href = href;
      }
    });
  });

  /* =========================================================
     DAYS — переход в папку дня + отметка «Пройден» + прогресс
     ========================================================= */
  var TOTAL_DAYS = 12;
  var DAYS_KEY = "kii.days.v1";
  var passedDays = new Set();

  try {
    var savedDays = JSON.parse(localStorage.getItem(DAYS_KEY) || "[]");
    if (Array.isArray(savedDays)) {
      savedDays.forEach(function (n) {
        n = parseInt(n, 10);
        if (n >= 1 && n <= TOTAL_DAYS) passedDays.add(n);
      });
    }
  } catch (e) {
    passedDays = new Set();
  }

  function saveDays() {
    try {
      localStorage.setItem(DAYS_KEY, JSON.stringify(Array.from(passedDays)));
    } catch (e) { /* ignore */ }
  }

  function openDay(href) {
    if (href) window.location.href = href;
  }

  var dayCards = Array.prototype.slice.call(document.querySelectorAll(".js-day"));

  dayCards.forEach(function (card) {
    var day = parseInt(card.getAttribute("data-day"), 10);
    var href = card.getAttribute("data-href");
    var flag = card.querySelector("[data-flag]");
    var toggle = card.querySelector("[data-toggle]");

    function paint() {
      var on = passedDays.has(day);
      card.classList.toggle("is-passed", on);
      if (flag) flag.hidden = !on;
      if (toggle) {
        toggle.textContent = on ? "✓ Пройден" : "Отметить пройденным";
        toggle.classList.toggle("is-on", on);
        toggle.setAttribute("aria-pressed", on ? "true" : "false");
      }
    }

    paint();

    if (toggle) {
      toggle.addEventListener("click", function (e) {
        e.stopPropagation();
        if (passedDays.has(day)) passedDays.delete(day);
        else passedDays.add(day);
        saveDays();
        paint();
        updateProgress();
      });
    }

    card.addEventListener("click", function (e) {
      if (e.target.closest(".day__toggle")) return;
      openDay(href);
    });

    card.addEventListener("keydown", function (e) {
      if (e.target !== card) return;
      if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        openDay(href);
      }
    });
  });

  /* =========================================================
     ЗАДАЧИ НА ДЕНЬ
     =========================================================
     ▼▼▼  МЕСТО ДЛЯ ВСТАВКИ ЗАДАЧ — РЕДАКТИРУЙТЕ ЗДЕСЬ  ▼▼▼

     Ключ — номер дня (1–12), значение — массив строк-задач.
     Просто замените строки-заглушки на свои формулировки.
     Пример:
       2: [
         "Нарисовать топологию сети в Draw.io",
         "Согласовать схему с сетевым архитектором"
       ]
     Карточка «Задачи на день» меняется автоматически вслед
     за активным днём (тем, что показан в «День N из 12»).
     ========================================================= */
  var DAY_TASKS = {
    // День 1 — Брифинг с заказчиком
    1: [
      "1. Провести брифинг с «Заказчиком» и зафиксировать требования к инфраструктуре.",
      "2. Составить карту «железа» и ПО, которое нужно заменить/развернуть.",
      "3. Подготовить обоснование выбора Astra Linux / Альт Линукс.",
      "4. Распределить роли в команде: сетевой архитектор, DevOps, IT-аналитик, QA.",
    ],
    // День 2 — Хакатон по проектированию
    2: [
      "1. Провести хакатон по проектированию и нарисовать топологию сети",
      "2. Описать модель информационной системы: сегменты, сервисы, взаимодействие узлов.",
      "3. Определить предварительный состав виртуальных машин и сетевых сервисов.",
      "4. Подготовить черновик архитектуры к защите."
    ],
    // День 3 — Конфигурационный комитет
    3: [
      "1. Защитить архитектуру перед «конфигурационным комитетом».",
      "2. Утвердить финальное ТЗ по итогам замечаний.",
      "3. Утвердить стандарты безопасности для защищённого контура.",
      "4. Зафиксировать принятые решения, риски и ответственных."
    ],
    // День 4 — Матрица возможностей
    4: [
      "1. Провести исследовательский челлендж: сравнить VirtualBox, KVM и Proxmox..",
      "2. Заполнить «матрицу возможностей» по критериям: производительность, безопасность, автоматизация, удобство.",
      "3. Оценить применимость каждого решения для защищённого контура.",
      "4. Сформировать предварительную рекомендацию по стеку виртуализации."
    ],
    // День 5 — Технологические дебаты
    5: [
      "	1. Подготовить аргументы в пользу выбранного стека виртуализации.",
      "2. Провести технологические дебаты между командами/ролями.",
      "3. Доказать целесообразность стека для защищённого контура..",
      "4. Зафиксировать итоговое решение по виртуализации."
    ],
    // День 6 — Базовый контур
    6: [
      "1. Развернуть базовые виртуальные машины.",
      "2. Настроить базовый сетевой контур.",
      "3. Провести диагностику и устранить «внезапные» сетевые сбои.",
      "4. Задокументировать базовую конфигурацию стенда."
    ],
    // День 7 — SRE-челлендж (CTF)
    7: [
      "1. Настроить DHCP, NAT, Chrony и NFS.",
      "2. Проверить работоспособность каждого сервиса.",
      "3. Найти скрытые «флаги» в инфраструктуре в рамках SRE-челленджа/CTF.",
      "4. Зафиксировать найденные уязвимости/особенности и способы их устранения."
    ],
    // День 8 — Прощай, ручная работа
    8: [
      "1. Написать первые Ansible-плейбуки для автоматизации настроек.",
      "2. Автоматизировать настройку одного или нескольких сервисов.",
      "3. Проверить повторный запуск плейбуков и идемпотентность.",
      "4. Сохранить плейбуки в общий репозиторий и описать порядок запуска."
    ],
    // День 9 — Учения по катастрофам
    9: [
      "1. Принять участие в учениях по катастрофам: преподаватель «ломает» сеть.",
      "2. Диагностировать неисправности и восстановить контур.",
      "3. Провести модернизацию инфраструктуры по итогам сбоя.",
      "4. Оформить отчёт о восстановлении и принятых мерах."
    ],
    // День 10 — IT-журналистика
    10: [
      "1. Превратить сухие отчёты в техническую статью для корпоративного блога.",
      "2. Структурировать статью: проблема, решение, результаты, выводы.",
      "3. Провести взаимное рецензирование материалов внутри команды.",
      "4. Подготовить финальный текст статьи к публикации."
    ],
    // День 11 — Подготовка к Demo Day
    11: [
      "1. Провести репетицию защиты проекта к Demo Day.",
      "2. Выполнить финальный «полинг» инфраструктуры и проверить работоспособность стенда.",
      "3. Подготовить сценарий демонстрации и распределить роли на защите.",
      "4. Подготовить слайды/материалы и ответы на вероятные вопросы жюри."
    ],
    // День 12 — Demo Day
    12: [
      "1. Презентовать жюри работающий стенд виртуальной инфраструктуры.",
      "2. Продемонстрировать автоматизацию с помощью Ansible.",
      "3. Ответить на вопросы жюри и защитить принятые технические решения.",
      "4. Провести ретроспективу команды и зафиксировать выводы для портфолио."
    ]
  };
  /* ▲▲▲  КОНЕЦ МЕСТА ДЛЯ ВСТАВКИ ЗАДАЧ  ▲▲▲ */

  var tasksList = document.getElementById("day-tasks");
  var tasksLabel = document.getElementById("tasks-day-label");

  function renderTasks(day) {
    if (!tasksList) return;
    var list = DAY_TASKS[day] || [];
    tasksList.innerHTML = "";

    if (!list.length) {
      var empty = document.createElement("li");
      empty.className = "task";
      empty.textContent = "Задачи для этого дня пока не добавлены";
      tasksList.appendChild(empty);
      if (tasksLabel) tasksLabel.textContent = "(День " + day + ")";
      return;
    }

    list.forEach(function (text) {
      var li = document.createElement("li");
      li.className = "task";
      var box = document.createElement("span");
      box.className = "checkbox";
      box.setAttribute("aria-hidden", "true");
      li.appendChild(box);
      li.appendChild(document.createTextNode(text));
      tasksList.appendChild(li);
    });

    if (tasksLabel) tasksLabel.textContent = "(День " + day + ")";
  }

  /* ---------- Progress: день 1 = 0%, день 12 = 100% ---------- */
  function updateProgress() {
    var count = passedDays.size;
    var maxDay = 0;
    passedDays.forEach(function (n) { if (n > maxDay) maxDay = n; });

    var dayPos = maxDay < 1 ? 1 : maxDay;
    var pct = Math.round(((dayPos - 1) / (TOTAL_DAYS - 1)) * 100);
    if (pct < 0) pct = 0;
    if (pct > 100) pct = 100;

    // Задачи показывают следующий день после последнего пройденного:
    // день 1 пройден → задачи дня 2; ничего не пройдено → задачи дня 1.
    var tasksDay = maxDay < 1 ? 1 : Math.min(maxDay + 1, TOTAL_DAYS);
    renderTasks(tasksDay);

    var fill = document.getElementById("progress-fill");
    var value = document.getElementById("progress-value");
    var bar = document.getElementById("progress-bar");
    var badge = document.getElementById("progress-badge");
    var hint = document.getElementById("progress-hint");

    if (fill) {
      fill.style.setProperty("--progress", pct + "%");
      fill.style.width = pct + "%";
    }
    if (value) value.textContent = pct + "%";
    if (bar) bar.setAttribute("aria-valuenow", String(pct));
    if (badge) badge.textContent = "День " + dayPos + " из 12";
    if (hint) {
      hint.textContent =
        "Пройдено " + count + " из 12" +
        (count === 0 ? " · отметьте пройденные дни в дорожной карте" : " · прогресс " + pct + "%");
    }
  }

  updateProgress();
})();
