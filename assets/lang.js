/* "¿Ver en español?" (19 Oct 2026). On an English page, if the browser's language is Spanish, show a small dismissible
   link to the matching Spanish page. It never redirects. Dismissing it (or following it) is remembered in this browser. */
(function () {
  try {
    if (document.documentElement.lang !== "en") return;
    if (!/^es(-|$)/i.test(navigator.language || "")) return;
    var alt = document.querySelector('link[rel="alternate"][hreflang="es"]');
    if (!alt) return;
    var KEY = "cp-es-hint";
    try { if (localStorage.getItem(KEY)) return; } catch (e) {}
    var to = new URL(alt.getAttribute("href"), location.href);
    var bar = document.createElement("div");
    bar.className = "langhint"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Idioma");
    var link = document.createElement("a");
    link.href = to.pathname + location.search + location.hash; link.hreflang = "es"; link.lang = "es"; link.textContent = "¿Ver en español?";
    var note = document.createElement("span"); note.lang = "es"; note.textContent = "Esta página también está disponible en español.";
    var x = document.createElement("button");
    x.type = "button"; x.lang = "es"; x.setAttribute("aria-label", "Cerrar"); x.innerHTML = "&times;";
    function remember() { try { localStorage.setItem(KEY, "1"); } catch (e) {} }
    x.addEventListener("click", function () { remember(); bar.remove(); });
    link.addEventListener("click", remember);
    bar.appendChild(note); bar.appendChild(link); bar.appendChild(x);
    document.body.insertBefore(bar, document.body.firstChild);
  } catch (e) {}
})();
