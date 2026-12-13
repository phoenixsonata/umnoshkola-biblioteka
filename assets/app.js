/* Библиотека уроков УмноШколы (дизайн с 12.12.2026): поиск по темам, тест, оглавление урока. Без библиотек.
   Страницы целиком собирает build.py, здесь только то, что отвечает на действия читателя. */
(function () {
  "use strict";
  var SUBJ = { "М": ["m", "математика"], "Р": ["r", "русский язык"], "Л": ["l", "литературное чтение"],
               "О": ["o", "окружающий мир"], "А": ["a", "английский язык"] };

  function plural(n, one, few, many) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
    return many;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- Поиск по всем темам программы (window.TOPICS из assets/topics.js) ---------- */
  function norm(s) { return s.toLowerCase().replace(/ё/g, "е"); }
  function initSearch(box) {
    var T = window.TOPICS || [];
    var input = box.querySelector("input"), list = box.querySelector(".search-results");
    if (!input || !list || !T.length) return;
    var idx = T.map(function (t) { return norm(t[4] + " " + t[3] + " " + SUBJ[t[2]][1] + " " + t[1] + " класс"); });
    function close() { list.hidden = true; input.setAttribute("aria-expanded", "false"); }
    function run() {
      var q = norm(input.value.trim());
      if (q.length < 2) { close(); list.innerHTML = ""; return; }
      var words = q.split(/\s+/), found = [];
      T.forEach(function (t, i) { if (words.every(function (w) { return idx[i].indexOf(w) !== -1; })) found.push(t); });
      found.sort(function (a, b) { return (!!b[5] - !!a[5]) || (a[1] - b[1]); });
      var html = found.slice(0, 8).map(function (t) {
        var s = SUBJ[t[2]], meta = t[1] + " класс, " + s[1];
        if (t[5]) return '<li><a href="' + t[5] + '"><i style="--c:var(--c-' + s[0] + ')"></i><b>' + esc(t[4]) + "</b><small>" + meta + "</small></a></li>";
        return '<li><div class="soon"><i style="--c:var(--lav)"></i><b>' + esc(t[4]) + "</b><small>" + meta + ", урок готовится</small></div></li>";
      }).join("");
      if (!found.length) html = '<li class="empty">Такой темы в программе 1–4 классов нет. Попробуйте другое слово, например «дроби» или «сказка».</li>';
      else if (found.length > 8) html += '<li class="empty">Ещё ' + (found.length - 8) + " " + plural(found.length - 8, "тема", "темы", "тем") + ". Добавьте слово, чтобы сузить поиск.</li>";
      list.innerHTML = html; list.hidden = false; input.setAttribute("aria-expanded", "true");
    }
    input.addEventListener("input", run);
    input.addEventListener("focus", function () { if (input.value.trim().length >= 2) run(); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { var a = list.querySelector("a"); if (a) { e.preventDefault(); a.focus(); } }
      if (e.key === "Escape") { input.value = ""; run(); }
    });
    list.addEventListener("keydown", function (e) {
      var links = [].slice.call(list.querySelectorAll("a")), i = links.indexOf(document.activeElement);
      if (e.key === "ArrowDown" && i < links.length - 1) { e.preventDefault(); links[i + 1].focus(); }
      if (e.key === "ArrowUp") { e.preventDefault(); (i > 0 ? links[i - 1] : input).focus(); }
      if (e.key === "Escape") { input.focus(); close(); }
    });
    document.addEventListener("click", function (e) { if (!box.contains(e.target)) close(); });
  }

  /* ---------- Тест: выбираем, пока не найдём верный ответ; без баллов ----------
     Ошибка — ответ зачёркивается и появляется разбор. Все вопросы решены — итог; были ошибки — строка для родителей. */
  function initQuiz(quiz) {
    var end = quiz.querySelector(".quiz-end");
    quiz.querySelectorAll(".q").forEach(function (q) {
      var why = q.querySelector(".q__why"), btns = q.querySelectorAll(".q__opts button");
      btns.forEach(function (b) {
        b.addEventListener("click", function () {
          if (q.classList.contains("is-done") || b.classList.contains("is-wrong")) return;
          if (b.getAttribute("data-ok") === "1") {
            b.classList.add("is-right");
            q.classList.add("is-done");
            btns.forEach(function (o) { o.setAttribute("aria-disabled", "true"); });
            b.setAttribute("aria-label", b.textContent + " — верно");
          } else {
            b.classList.add("is-wrong");
            b.setAttribute("aria-disabled", "true");
            b.setAttribute("aria-label", b.textContent + " — неверно");
            if (why && why.textContent.trim()) why.hidden = false;
          }
          if (end && !quiz.querySelector(".q:not(.is-done)")) {
            end.hidden = false;
            var help = end.querySelector(".quiz-help");
            if (help && quiz.querySelector(".is-wrong")) help.hidden = false;
          }
        });
      });
    });
  }

  /* ---------- Оглавление урока: подсвечивает раздел, который сейчас читают ---------- */
  function initToc(toc) {
    if (!("IntersectionObserver" in window)) return;
    var links = {};
    toc.querySelectorAll("a").forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
    var heads = [].slice.call(document.querySelectorAll(".prose h2[id]")).filter(function (h) { return links[h.id]; });
    var current = null;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) current = e.target.id; });
      if (!current) return;
      toc.querySelectorAll("a.is-active").forEach(function (a) { a.classList.remove("is-active"); a.removeAttribute("aria-current"); });
      links[current].classList.add("is-active");
      links[current].setAttribute("aria-current", "true");
    }, { rootMargin: "0px 0px -70% 0px" });
    heads.forEach(function (h) { io.observe(h); });
  }

  document.querySelectorAll(".search").forEach(initSearch);
  document.querySelectorAll(".quiz").forEach(initQuiz);
  document.querySelectorAll(".toc").forEach(initToc);
})();
