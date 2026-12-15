// Optional location counts. Only the chosen setting is saved in this browser.
(() => {
  "use strict";
  const site = "irem";
  const endpoint = "https://irem-place-counts.iremusicale.workers.dev";
  const github = location.origin === "https://dh0516.github.io";
  const winds = site === "winds";
  const prefix = github ? (winds ? "/Open-3D-Winds-Project" : "/IREM_Website") : "";
  if (window.top !== window || document.getElementById("irem-places")) return;
  if (github) {
    if (!location.pathname.startsWith(prefix + "/")) return;
  } else if (winds || !["https://irem.page", "https://www.irem.page", "https://irem.pages.dev"].includes(location.origin)) {
    return;
  }
  const script = document.currentScript;
  let page = location.pathname.slice(prefix.length).replace(/\/index(?:\.html)?$/, "/");
  if (!winds) {
    if (page === "/fr") page = "/fr/";
    if (page !== "/" && page !== "/fr/") page = page.replace(/\.html$|\/$/, "");
  }
  const pages = [
      "/",
      "/about",
      "/contact",
      "/portfolio",
      "/privacy-policy",
      "/services",
      "/terms-of-service",
      "/fr/",
      "/fr/about",
      "/fr/contact",
      "/fr/portfolio",
      "/fr/privacy-policy",
      "/fr/services",
      "/fr/terms-of-service"
  ];
  if (!pages.includes(page)) return;

  const key = "irem.locationCounts." + site + ".v1";
  const blocked = () => navigator.globalPrivacyControl === true ||
    navigator.doNotTrack === "1" || window.doNotTrack === "1";
  if (blocked()) return;
  function preference() {
    try {
      const saved = localStorage.getItem(key);
      if (saved === "allow" || saved === "decline") return saved;
    } catch { /* With storage disabled the choice applies to this page only. */ }
    return "";
  }
  let current = preference();
  let sent = false;

  function count() {
    if (current !== "allow" || blocked() || sent || document.prerendering) return;
    sent = true;
    let action = "entry";
    if (document.referrer) {
      try {
        const ref = new URL(document.referrer);
        if (ref.origin === location.origin && ref.pathname.startsWith(prefix + "/")) action = "view";
      } catch { /* No usable referring page. */ }
    }
    // No request body, query string, referrer, account identifier or cookie.
    fetch(endpoint + "/v1/" + site + "/" + action + page, {
      method: "POST", mode: "cors", credentials: "omit", referrerPolicy: "no-referrer",
      keepalive: true, redirect: "error", cache: "no-store"
    }).catch(() => {});
  }
  document.addEventListener("prerenderingchange", count, { once: true });

  const french = document.documentElement.lang === "fr";
  const words = french ? {
    prompt: "Autorisez-vous IREM à compter les pages vues par ville et par province ou État ?",
    detail: "Cloudflare estime votre emplacement à partir de votre adresse IP.",
    policy: "Confidentialité", yes: "Autoriser", no: "Refuser",
    settings: "Réglages de confidentialité", on: "Comptage activé", off: "Comptage désactivé"
  } : {
    prompt: "May IREM count page views by city and state or province?",
    detail: "Cloudflare estimates your location from your IP address.",
    policy: "Privacy", yes: "Allow", no: "Decline",
    settings: "Location settings", on: "Location counts on", off: "Location counts off"
  };
  const host = document.createElement("div");
  host.id = "irem-places";
  const root = host.attachShadow({mode: "open"});
  const make = (tag, text) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    return el;
  };
  const sheet = make("link");
  sheet.rel = "stylesheet";
  sheet.href = new URL(winds ? "places.css" : "../css/places.css", script.src).href;
  const panel = make("section");
  panel.setAttribute("aria-label", words.settings);
  const text = make("div");
  const privacy = make("a", words.policy);
  privacy.href = winds ? "https://irem.page/privacy-policy#location-counts" :
    prefix + (french ? "/fr/" : "/") + "privacy-policy" + (github ? ".html" : "") + "#location-counts";
  privacy.rel = "noreferrer";
  const info = make("p", words.detail + " ");
  info.append(privacy);
  const prompt = make("strong", words.prompt);
  text.append(prompt,info);
  const actions = make("div");
  actions.className = "actions";
  const yes = make("button", words.yes);
  const no = make("button", words.no);
  const edit = make("button", words.settings);
  edit.className = "edit";
  for (const button of [yes, no, edit]) button.type = "button";
  actions.append(yes, no);
  panel.append(text,actions);
  root.append(sheet,panel,edit);

  function show(open) {
    host.toggleAttribute("data-open",open);
    panel.hidden = !open;
    edit.hidden = open;
    edit.setAttribute("aria-expanded",String(open));
    edit.title = current === "allow" ? words.on : words.off;
    for (const [button,choice] of [[yes,"allow"],[no,"decline"]]) {
      button.setAttribute("aria-pressed",String(current === choice));
    }
  }
  function choose(value) {
    current = value;
    try { localStorage.setItem(key,value); } catch { /* The page still works without storage. */ }
    show(false);
    count();
    edit.focus({preventScroll:true});
  }
  yes.addEventListener("click", () => choose("allow"));
  no.addEventListener("click", () => choose("decline"));
  edit.addEventListener("click", () => {
    show(true);
    (current === "allow" ? yes : no).focus({preventScroll:true});
  });
  panel.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      show(false);
      edit.focus({preventScroll:true});
    }
  });
  window.addEventListener("storage", event => {
    if (event.key !== key && event.key !== null) return;
    current = preference();
    show(!current);
  });
  show(!current);
  document.body.append(host);
  count();
})();
