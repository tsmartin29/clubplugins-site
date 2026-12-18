/* ClubPlugins site v4 (18 Oct 2026): the one script every page loads (moved out of the old single-page index.html).
   Buy links, trial downloads with the optional-email box, phone capture, the launch list, UTM carry-through, the Meta pixel
   (asked first in Europe and the UK) and the audio players. Pages mark elements with data-buy / data-download / data-phonecap /
   data-signup / data-audio; the trial box and consent box are added here so no page has to carry them. */

/* ---- Settings ---- */
const CONFIG = {
  storeOpen: true,
  // Prices (owner, 18 Oct): ClubOrgan, ClubSynth, ClubAnalog, SampleGenie $10 each (ClubFill $10, owner Nov 3); SpinList free (no Buy); no bundles.
  // Buy = clubplugins.com/buy/<product>; the server redirects each to its current Stripe link.
  buy: { co: "https://clubplugins.com/buy/cluborgan", cs: "https://clubplugins.com/buy/clubsynth", ca: "https://clubplugins.com/buy/clubanalog", sg: "https://clubplugins.com/buy/samplegenie", cm: "https://clubplugins.com/buy/clubmaster", cf: "https://clubplugins.com/buy/clubfill" },
  downloads: { co: "https://clubplugins.com/download/cluborgan", cs: "https://clubplugins.com/download/clubsynth", ca: "https://clubplugins.com/download/clubanalog", sg: "https://clubplugins.com/download/samplegenie", spinlist: "https://clubplugins.com/download/spinlist", cm: "https://clubplugins.com/download/clubmaster", cf: "https://clubplugins.com/download/clubfill" },
  audio: { cluborgan: "/assets/audio/cluborgan-showcase.mp3", clubsynth: "/assets/audio/clubsynth-showcase.mp3", clubanalog: "/assets/audio/clubanalog-showcase.mp3" },
  kitFormId: "9991064",        // Kit form "Waitlist": launch news
  kitTrialFormId: "10043497",  // Kit form "Trial": Download asks for an OPTIONAL email first (phones: required, the link is emailed)
  metaPixelId: "29054470674151089",
  metaPixelIds: ["29054470674151089", "2312508736152996"]
};
/* ------------------ */

const q = new URLSearchParams(location.search);
const onPhone = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) || q.get("phone") === "1";
if (onPhone) document.body.classList.add("phone");

// Language (19 Oct 2026): pages under /es/ are <html lang="es">; every visible string below comes in both languages. Form names, field names and
// values stay the same in both; Spanish sign-ups only get "|lang=es" added to their "source".
const ES = document.documentElement.lang === "es";
const T = (en, es) => (ES ? es : en);
const PFX = ES ? "/es" : "";

// Dialogs every page shares
document.body.insertAdjacentHTML("beforeend", `
<dialog class="trialbox" aria-labelledby="tb-title"><form novalidate>
  <button type="button" class="x" data-tb-close aria-label="${T("Close", "Cerrar")}">&times;</button>
  <h2 id="tb-title">${T("Download", "Descargar")} <span data-tb-name></span></h2>
  <p data-tb-offer></p>
  <div class="field"><input type="email" name="email" placeholder="${T("Your email (optional)", "Tu correo (opcional)")}" autocomplete="email" aria-label="${T("Your email", "Tu correo")}"><button class="btn" type="submit">${T("Download", "Descargar")}</button></div>
  <input class="hp" type="text" name="company" tabindex="-1" autocomplete="off" aria-hidden="true">
  <p class="msg" role="status"></p>
  <p class="fine" data-tb-fine></p>
  <button type="button" class="skip" data-tb-skip>${T("Skip, download", "Omitir y descargar")}</button>
</form></dialog>
<div class="consent" role="dialog" aria-label="${T("Ad measurement", "Medición de anuncios")}">
  ${T("Meta pixel: measures which Instagram ads bring visitors. No files or form answers shared.", "Píxel de Meta: mide qué anuncios de Instagram traen visitantes. No se comparten archivos ni respuestas de formularios.")}
  <div class="row"><button class="btn" data-consent="yes">${T("Allow", "Permitir")}</button><button class="btn alt" data-consent="no">${T("Decline", "Rechazar")}</button></div>
</div>`);

// Kit subscribe helper (never waits more than 4 s)
async function kit(formId, email, interests, source) {
  const data = new FormData();
  data.append("email_address", email); data.append("fields[interests]", interests); data.append("fields[source]", source);
  const stop = new AbortController(); const timer = setTimeout(() => stop.abort(), 4000);
  try { const r = await fetch("https://app.kit.com/forms/" + formId + "/subscriptions", { method: "POST", body: data, headers: { Accept: "application/json" }, signal: stop.signal }); return { ok: r.ok, res: await r.json().catch(() => ({})) }; }
  catch (e) { return { ok: false, res: {} }; } finally { clearTimeout(timer); }
}
// FormSubmit (17 Dec 2026): the site moved from Netlify to GitHub Pages, so every email goes to support@clubplugins.com through
// formsubmit.co (free, no server). "reply" is the one email the sender gets back (the download link); empty = none.
async function sendForm(name, fields, reply) {
  const body = { _subject: "ClubPlugins site: " + name, _template: "table", _honey: "", form: name, ...fields };
  if (reply) body._autoresponse = reply;
  const stop = new AbortController(); const timer = setTimeout(() => stop.abort(), 25000);   // FormSubmit often needs 10-60 s
  try { const r = await fetch("https://formsubmit.co/ajax/support@clubplugins.com", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body), signal: stop.signal });
    const j = await r.json().catch(() => ({})); return r.ok && String(j.success) === "true"; }
  catch (e) { return false; } finally { clearTimeout(timer); }
}

// UTM carry-through (14 Oct): utm_* tags are kept for this browser tab, added to every Buy link and folded into Kit's "source"
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
const UTM = (() => {
  let u = {};
  UTM_KEYS.forEach(k => { const v = q.get(k); if (v) u[k] = v.slice(0, 200); });
  try { if (Object.keys(u).length) sessionStorage.setItem("cp-utm", JSON.stringify(u)); else u = JSON.parse(sessionStorage.getItem("cp-utm") || "{}") || {}; } catch (e) {}
  return u;
})();
const utm = () => (Object.keys(UTM).length ? [UTM.utm_source || "direct", UTM.utm_campaign || "", UTM.utm_content || ""].join("|") : "direct") + (ES ? "|lang=es" : "");
const withUtm = url => {
  const keys = Object.keys(UTM); if (!url || !keys.length) return url;
  try { const u = new URL(url, location.href); keys.forEach(k => u.searchParams.set(k, UTM[k])); return u.toString(); } catch (e) { return url; }
};
const validEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
let pixelOn = false;
const lead = name => { if (pixelOn) (CONFIG.metaPixelIds || [CONFIG.metaPixelId]).forEach(id => fbq("trackSingle", id, "Lead", { content_name: name })); };

// Downloads and Buy buttons
document.querySelectorAll("[data-download]").forEach(a => { const url = CONFIG.downloads[a.dataset.download]; if (url) { a.href = ES ? url.replace("/download/", "/es/download/") : url; a.hidden = false; } });
document.querySelectorAll("[data-buy]").forEach(a => { const url = CONFIG.buy[a.dataset.buy]; if (CONFIG.storeOpen && url) { a.href = withUtm(url); a.rel = "noopener"; } });
document.querySelectorAll('a[href*="/buy/"]').forEach(a => { a.href = withUtm(a.getAttribute("href")); });

// EMAIL THE LINK (17 Dec 2026): every phone / trial / ClubFilter submission goes to support@clubplugins.com through FormSubmit,
// whose autoresponse sends the sender ONE download-link message (no marketing list).
// So the phone states say "Sent", keep a copy-link button as a fallback, and the fine print promises exactly that one email.
// (The older Kit "KIT LOCKED" wording is gone; Kit is still called but not relied on.)
function copyLinkButton(target, text, url) {
  target.innerHTML = ""; target.append(text + " ");
  const b = document.createElement("button"); b.type = "button"; b.className = "copylink"; b.textContent = T("Copy link", "Copiar enlace");
  b.addEventListener("click", async () => { try { await navigator.clipboard.writeText(url); b.textContent = T("Copied", "Copiado"); } catch (e) { b.textContent = url; } });
  target.append(b); target.className = "msg show";
}

// Trial download: an OPTIONAL email first, then the download. On phones the box emails the Mac link instead.
const TRIAL_NAMES = { co: "ClubOrgan", cs: "ClubSynth", ca: "ClubAnalog", sg: "SampleGenie", spinlist: "SpinList", cm: "ClubMaster", cf: "ClubFill" };
const tbox = document.querySelector(".trialbox");
if (CONFIG.kitTrialFormId && tbox.showModal) {
  const tform = tbox.querySelector("form"), tmsg = tbox.querySelector(".msg");
  const tSkip = tbox.querySelector("[data-tb-skip]"), tSubmit = tform.querySelector("button[type=submit]");
  let tUrl = "", tName = "";
  const go = () => { tbox.close(); if (tUrl) location.href = tUrl; };
  document.querySelectorAll("[data-download]").forEach(a => a.addEventListener("click", e => {
    if (a.hidden) return;
    e.preventDefault();
    tUrl = a.href; tName = TRIAL_NAMES[a.dataset.download] || "";
    const free = a.dataset.download === "spinlist";
    const $ = s => tbox.querySelector(s);
    $("[data-tb-name]").textContent = tName + (free ? T(" (free)", " (gratis)") : T(" (7-day trial)", " (prueba de 7 días)"));
    $("[data-tb-offer]").textContent = free ? T("Email optional: we'll also email you the link.", "Correo opcional: te enviamos también el enlace por email.") : T("Email optional: we'll also email you the link.", "Correo opcional: te enviamos también el enlace por email.");
    $("[data-tb-fine]").innerHTML = T("One email with your link, nothing else. No marketing list. <a href=\"/privacy.html\">Privacy</a>", "Un solo correo con tu enlace, nada más. Sin lista de marketing. <a href=\"/es/privacy.html\">Privacidad</a>");   // KIT LOCKED: was "Sends: " + (free ? "two tips emails" : "setup tips, trial-end reminder") + ", launch news. …"
    if (onPhone) {
      $("[data-tb-name]").textContent = tName + T(" on your Mac", " en tu Mac");
      $("[data-tb-offer]").textContent = T("Mac only. We'll email you the link.", "Solo para Mac. Te enviamos el enlace por email.");
      $("[data-tb-fine]").innerHTML = T("One email with your link, nothing else. No marketing list. <a href=\"/privacy.html\">Privacy</a>", "Un solo correo con tu enlace, nada más. Sin lista de marketing. <a href=\"/es/privacy.html\">Privacidad</a>");   // KIT LOCKED: was "Sends: download link, " + (free ? "tips" : "trial-end reminder") + ", launch news. …"
    }
    tSkip.hidden = onPhone;
    tform.email.placeholder = onPhone ? T("Your email", "Tu correo") : T("Your email (optional)", "Tu correo (opcional)");
    tSubmit.textContent = onPhone ? T("Email me the link", "Envíame el enlace") : T("Download", "Descargar");   // KIT LOCKED: was "Email me the link"
    tmsg.className = "msg"; tform.reset(); tform.querySelector(".field").style.display = "";
    tbox.showModal();
  }));
  tSkip.addEventListener("click", go);
  tbox.querySelector("[data-tb-close]").addEventListener("click", () => tbox.close());
  tform.addEventListener("submit", async e => {
    e.preventDefault();
    const email = tform.email.value.trim();
    if (tform.company.value) return go();
    if (!email && onPhone) { tmsg.textContent = T("Email needed for the link.", "Necesitamos tu correo para el enlace."); tmsg.className = "msg show err"; return; }
    if (!email) return go();
    if (!validEmail(email)) { tmsg.textContent = T("Check the email address.", "Revisa la dirección de correo."); tmsg.className = "msg show err"; return; }
    tSubmit.disabled = true; tSubmit.textContent = "…";
    const tSource = "trial-" + (onPhone ? "phone-" : "") + utm();
    const [tStored] = await Promise.all([sendForm("trial-signup", { email, product: tName, phone: onPhone ? "yes" : "no", source: tSource }, "Your " + tName + " download for Mac: " + new URL(tUrl, location.href).href + " . Questions: support@clubplugins.com"), kit(CONFIG.kitTrialFormId, email, tName, tSource)]);
    tSubmit.disabled = false; tSubmit.textContent = onPhone ? T("Email me the link", "Envíame el enlace") : T("Download", "Descargar");   // KIT LOCKED: was "Email me the link"
    if (!tStored && onPhone) { tmsg.textContent = T("Error. Try again or email support@clubplugins.com.", "Error. Inténtalo de nuevo o escribe a support@clubplugins.com."); tmsg.className = "msg show err"; return; }
    lead("trial-" + tName);
    if (onPhone) { copyLinkButton(tmsg, T("Sent. Check your inbox (and spam), then open the email on your Mac.", "Enviado. Revisa tu bandeja (y el spam) y abre el correo en tu Mac."), new URL(tUrl, location.href).href); tform.querySelector(".field").style.display = "none"; tSkip.hidden = true; return; }   // KIT LOCKED: was "Sent. Open it on your Mac."
    go();
  });
}

// Phone capture: one email, all the Mac links (Kit "Trial" form, source "phone-hero-...")
document.querySelectorAll("[data-phonecap]").forEach(form => {
  const msg = form.querySelector(".msg"), btn = form.querySelector("button[type=submit]"), label = btn.textContent;
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const email = form.email.value.trim();
    if (form.company.value) return;
    if (!validEmail(email)) { msg.textContent = T("Check the email address.", "Revisa la dirección de correo."); msg.className = "msg show err"; return; }
    btn.disabled = true; btn.textContent = "…";
    const pSource = "trial-phone-hero-" + utm(), pProducts = form.dataset.phonecap || "All trials";
    const [pStored] = await Promise.all([sendForm("phone-capture", { email, products: pProducts, source: pSource }, "Open this on your Mac to download ClubPlugins: https://clubplugins.com" + PFX + "/ . Questions: support@clubplugins.com"), kit(CONFIG.kitTrialFormId || CONFIG.kitFormId, email, pProducts, pSource)]);
    btn.disabled = false; btn.textContent = label;
    if (!pStored) { msg.textContent = T("Error. Try again or email support@clubplugins.com.", "Error. Inténtalo de nuevo o escribe a support@clubplugins.com."); msg.className = "msg show err"; return; }
    lead("phone-hero");
    copyLinkButton(msg, T("Sent. Check your inbox (and spam), then open the email on your Mac.", "Enviado. Revisa tu bandeja (y el spam) y abre el correo en tu Mac."), "https://clubplugins.com" + PFX + "/");   // KIT LOCKED: was "Sent. Open it on your Mac."
    form.querySelector(".field").style.display = "none";
  });
});

// Launch list (ClubMaster page and anywhere else that has a [data-signup] box)
document.querySelectorAll("[data-signup]").forEach(box => {
  const form = box.querySelector("form"), msg = box.querySelector(".msg"), done = box.querySelector(".done");
  const show = (text, err) => { msg.textContent = text; msg.className = "msg show" + (err ? " err" : ""); };
  form.addEventListener("submit", async e => {
    e.preventDefault();
    msg.className = "msg";
    const email = form.email.value.trim();
    if (!validEmail(email)) return show(T("Check the email address.", "Revisa la dirección de correo."), true);
    if (form.company.value) return;
    const interests = [...form.querySelectorAll("[name=interest]:checked")].map(i => i.value);
    const btn = form.querySelector("button[type=submit]"), label = btn.textContent;
    btn.disabled = true; btn.textContent = "…";
    const [stored, { ok, res }] = await Promise.all([sendForm("launch-list", { email, interests: interests.join(", "), source: utm() }), kit(CONFIG.kitFormId, email, interests.join(", "), utm())]);
    btn.disabled = false; btn.textContent = label;
    if (!stored && (!ok || res.status !== "success")) {   // an error only when neither Netlify nor Kit took it
      const why = (res.errors && res.errors.messages || []).join(" ");
      return show(/email/i.test(why) ? T("Check the email address.", "Revisa la dirección de correo.") : T("Error. Try again or email support@clubplugins.com.", "Error. Inténtalo de nuevo o escribe a support@clubplugins.com."), true);
    }
    form.style.display = "none"; done.classList.add("show");
    lead(interests.join(",") || "all");
  });
});

// Meta pixel: asked first in Europe and the UK; elsewhere loaded straight away
function loadPixel() {
  if (!CONFIG.metaPixelId || pixelOn) return;
  pixelOn = true;
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
  const ids = CONFIG.metaPixelIds || [CONFIG.metaPixelId];
  ids.forEach(id => fbq("init", id));
  ids.forEach(id => fbq("trackSingle", id, "PageView"));
}
function store(k, v) { try { v === undefined ? (v = localStorage.getItem(k)) : localStorage.setItem(k, v); } catch (e) {} return v; }
if (CONFIG.metaPixelId) {
  const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || "");
  const choice = store("cp-consent");
  const EUROPE = /^(Europe\/|Atlantic\/(Canary|Madeira|Azores|Reykjavik|Faroe)|Asia\/(Nicosia|Famagusta)|Arctic\/Longyearbyen|Indian\/(Reunion|Mayotte)|America\/(Guadeloupe|Martinique|Cayenne|St_Barthelemy|Marigot))/;
  if (!EUROPE.test(tz) || choice === "yes") loadPixel();
  else if (!choice) document.querySelector(".consent").classList.add("show");
}
document.querySelectorAll("[data-consent]").forEach(b => b.addEventListener("click", () => {
  store("cp-consent", b.dataset.consent);
  document.querySelector(".consent").classList.remove("show");
  if (b.dataset.consent === "yes") loadPixel();
}));

// Audio players: <div class="player" data-audio="cluborgan" hidden> appears once its file is set in CONFIG.audio
const PLAY = '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M4 2l10 6-10 6z"/></svg>';
const PAUSE = '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M3 2h4v12H3zM9 2h4v12H9z"/></svg>';
const players = [];
document.querySelectorAll("[data-audio]").forEach(p => {
  const src = CONFIG.audio[p.dataset.audio]; if (!src) return;
  p.hidden = false;
  const a = new Audio(); a.preload = "none"; a.src = src;
  const b = p.querySelector("button"), fill = p.querySelector(".bar i"), t = p.querySelector(".t");
  players.push(a); b.innerHTML = PLAY;
  b.addEventListener("click", () => { if (a.paused) { players.forEach(o => o !== a && o.pause()); a.play(); } else a.pause(); });
  a.addEventListener("play", () => { b.innerHTML = PAUSE; b.setAttribute("aria-label", b.getAttribute("aria-label").replace(T("Play", "Reproducir"), T("Pause", "Pausar"))); });
  a.addEventListener("pause", () => { b.innerHTML = PLAY; b.setAttribute("aria-label", b.getAttribute("aria-label").replace(T("Pause", "Pausar"), T("Play", "Reproducir"))); });
  a.addEventListener("timeupdate", () => {
    if (!a.duration) return;
    fill.style.width = (100 * a.currentTime / a.duration) + "%";
    const left = Math.max(0, Math.round(a.duration - a.currentTime));
    t.textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
  });
  p.querySelector(".bar").addEventListener("click", e => {
    if (!a.duration) return;
    const r = e.currentTarget.getBoundingClientRect();
    a.currentTime = a.duration * (e.clientX - r.left) / r.width;
  });
});

// UI loops and sound clips (v5, 18 Oct)
// <video data-loop muted loop playsinline preload="none" poster>: silent UI loop, plays only while on screen.
//   prefers-reduced-motion: stays on its poster with a Play button.
// <video data-clip playsinline preload="none" poster>: instrument clip with sound, plays on click; one sound at a time
//   (also pauses the audio players above).
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const btnHtml = label => '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2l10 6-10 6z"/></svg><span>' + label + "</span>";
const PAUSE_HTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 2h4v12H3zM9 2h4v12H9z"/></svg><span>' + T("Pause", "Pausa") + '</span>';
const addBtn = (v, label) => {
  const b = document.createElement("button"); b.type = "button"; b.className = "playbtn"; b.innerHTML = btnHtml(label);
  b.setAttribute("aria-label", label + ": " + (v.getAttribute("aria-label") || T("video", "video")));
  v.parentNode.appendChild(b); return b;
};
const loops = [...document.querySelectorAll("video[data-loop]")];
if ("IntersectionObserver" in window) {
  const seen = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting && !calm.matches && !v.dataset.held) { v.preload = "auto"; v.play().catch(() => {}); }
    else if (!e.isIntersecting) v.pause();
  }), { rootMargin: "120px 0px", threshold: 0.25 });
  loops.forEach(v => seen.observe(v));
}
loops.forEach(v => {
  const b = addBtn(v, T("Play", "Reproducir")); b.hidden = !calm.matches;
  b.addEventListener("click", () => { if (v.paused) { v.dataset.held = ""; delete v.dataset.held; v.play().catch(() => {}); } else { v.pause(); v.dataset.held = "1"; } });
  v.addEventListener("play", () => { b.innerHTML = PAUSE_HTML; });
  v.addEventListener("pause", () => { b.innerHTML = btnHtml(T("Play", "Reproducir")); });
});
calm.addEventListener && calm.addEventListener("change", () => loops.forEach(v => { v.parentNode.querySelector(".playbtn").hidden = !calm.matches; if (calm.matches) v.pause(); }));
document.querySelectorAll("video[data-clip]").forEach(v => {
  const b = addBtn(v, v.dataset.clip || T("Play with sound", "Reproducir con sonido"));
  players.push(v);
  const toggle = () => { if (v.paused) { players.forEach(o => o !== v && o.pause()); v.muted = false; v.play().catch(() => {}); } else v.pause(); };
  b.addEventListener("click", toggle); v.addEventListener("click", toggle);
  v.addEventListener("play", () => { b.innerHTML = PAUSE_HTML; });
  v.addEventListener("pause", () => { b.innerHTML = btnHtml(v.dataset.clip || T("Play with sound", "Reproducir con sonido")); });
  v.addEventListener("ended", () => { v.currentTime = 0; });
});
