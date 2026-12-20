// Optional counts. The browser keeps the choice and a single calendar month for this site.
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

  // A previous refusal still applies. Earlier permissions covered a different notice.
  const prefixKey = "irem.locationCounts." + site;
  const key = prefixKey + ".v3";
  const previous = [prefixKey + ".v2", prefixKey + ".v1"];
  const monthKey = "irem.countedMonth." + site;
  const blocked = () => navigator.globalPrivacyControl === true ||
    navigator.doNotTrack === "1" || window.doNotTrack === "1";
  if (blocked()) return;

  function preference() {
    try {
      const saved = localStorage.getItem(key);
      if (saved === "decline" || saved === "allow") return saved;
      if (previous.some(name => localStorage.getItem(name) === "decline")) return "decline";
    } catch { /* With storage disabled the choice applies to this page only. */ }
    return "";
  }
  let current = preference();
  let savedChoice = current !== "";
  let sent = false;
  const permitted = () => !blocked() && current === "allow" &&
    (!savedChoice || preference() === "allow");

  function startsVisit() {
    const type = performance.getEntriesByType("navigation")[0]?.type;
    if (type === "reload" || type === "back_forward") return false;
    if (document.referrer) {
      try {
        const ref = new URL(document.referrer);
        if (ref.origin === location.origin && ref.pathname.startsWith(prefix + "/")) return false;
      } catch { /* No usable referring page. */ }
    }
    return true;
  }

  async function report(canMark) {
    const entry = startsVisit();
    let month = new Date().toISOString().slice(0, 7);
    for (let attempt = 0; attempt < 2; attempt++) {
      if (!permitted()) return;
      let action = entry ? "entry" : "view";
      let previous = null;
      if (canMark && savedChoice) {
        try {
          previous = localStorage.getItem(monthKey);
          if (previous !== month) {
            // Reserve the month before sending so a navigation cannot count it again.
            localStorage.setItem(monthKey, month);
            action = "first";
          } else if (entry) {
            action = "return";
          }
        } catch { /* The page can still be counted without classifying the visit. */ }
      }
      // Send the current reporting month, never the stored value or a browser ID.
      let response;
      try {
        response = await fetch(endpoint + "/v2/" + site + "/" + month + "/" + action + page, {
          method: "POST", mode: "cors", credentials: "omit", referrerPolicy: "no-referrer",
          keepalive: true, redirect: "error", cache: "no-store"
        });
      } catch { /* A later page can try again. */ }
      if (response?.ok) return;
      if (action === "first" && permitted()) {
        try {
          if (localStorage.getItem(monthKey) === month) {
            if (previous === null) localStorage.removeItem(monthKey);
            else localStorage.setItem(monthKey, previous);
          }
        } catch { /* Storage can be disabled while the request is in flight. */ }
      }
      if (response?.status !== 409) return;
      const corrected = response.headers.get("X-Count-Month");
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(corrected)) return;
      month = corrected;
    }
  }

  function count() {
    if (!permitted() || sent || document.prerendering) return;
    sent = true;
    // Serialize the first visit across tabs. Without a lock, leave the visit unclassified.
    let started = false;
    if (savedChoice && navigator.locks?.request) {
      navigator.locks.request(monthKey, () => {
        started = true;
        return report(true);
      }).catch(() => { if (!started) return report(false); });
    } else {
      void report(false);
    }
  }
  document.addEventListener("prerenderingchange", count, { once: true });

  const french = document.documentElement.lang === "fr";
  const words = french ? {
    prompt: "Statistiques facultatives",
    detail: "Avec votre accord, IREM compte les visites par page et par mois. Votre adresse IP sert à estimer votre ville et à filtrer les robots. Votre navigateur garde votre choix et le mois compté. Vous pouvez changer d’avis en bas de page.",
    policy: "Politique de confidentialité", yes: "Accepter", no: "Refuser",
    settings: "Réglages de confidentialité", on: "Statistiques facultatives activées", off: "Statistiques facultatives désactivées"
  } : {
    prompt: "Optional visitor counts",
    detail: "With your consent, IREM counts visits by page and month. We use your IP to estimate your city and filter bots. Your browser saves your choice and the month counted. Change your choice at the bottom of any page.",
    policy: "Privacy policy", yes: "Accept", no: "Decline",
    settings: "Privacy settings", on: "Optional analytics on", off: "Optional analytics off"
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
  const sheetURL = new URL(winds ? "places.css" : "../css/places.css", script.src);
  sheetURL.search = new URL(script.src).search;
  sheet.href = sheetURL.href;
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
    savedChoice = false;
    try {
      localStorage.setItem(key, value);
      savedChoice = true;
    } catch { /* The page still works without storage. */ }
    if (value === "decline") {
      try {
        localStorage.removeItem(monthKey);
        for (const name of previous) localStorage.setItem(name, "decline");
      } catch { /* No persistent data is required. */ }
    }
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
  function syncPreference() {
    current = preference();
    savedChoice = current !== "";
    show(!current);
  }
  window.addEventListener("storage", event => {
    if (event.key === key || event.key === null || previous.includes(event.key)) syncPreference();
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted) syncPreference();
  });
  show(!current);
  document.body.append(host);
  count();
})();
