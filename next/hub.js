/* Flight Club hub. Reads shared progress and names. No network, no HTML strings. */
(function () {
  "use strict";

  // The deployer flips maverickReady and fleetReady when those parts are live.
  var CONFIG = {
    leo: "./leo/",
    maverick: "./maverick/",
    fleet: "./fleet/",
    maverickReady: true,
    fleetReady: true
  };

  // Where a link that is not ready points, so a new tab never lands on a missing page.
  var SOON_PAGE = "./soon.html";
  var SOON = "Mission Control is getting this ready.";
  var SVG_NS = "http://www.w3.org/2000/svg";
  var MAX_ICONS = 6;
  var LETTER = /[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF]/;
  var msgTimer = 0;

  function el(id) {
    return document.getElementById(id);
  }

  function read(key) {
    try {
      var raw = window.localStorage.getItem(key);
      if (typeof raw !== "string" || raw === "") { return null; }
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function isRecord(v) {
    return v !== null && typeof v === "object" && !Array.isArray(v);
  }

  // Letters, spaces, hyphen and apostrophe only; 16 characters at most; at least one letter.
  function cleanName(v, fallback) {
    if (typeof v !== "string") { return fallback; }
    var s = v.replace(/[^A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF '\-]/g, "")
      .replace(/ +/g, " ").trim().slice(0, 16).trim();
    return LETTER.test(s) ? s : fallback;
  }

  function setDoor(doorId, nameId, name, rest) {
    var door = el(doorId);
    var nameEl = el(nameId);
    if (nameEl) { nameEl.textContent = name; }
    if (door) { door.setAttribute("aria-label", name + ". " + rest); }
  }

  function setPlace(placeId, stateId, open) {
    var place = el(placeId);
    var state = el(stateId);
    if (place) { place.setAttribute("data-state", open ? "open" : "locked"); }
    if (state) { state.textContent = open ? "Open" : "Locked"; }
  }

  function showSoon() {
    var top = el("top");
    var msg = el("msg");
    if (!msg) { return; }
    msg.textContent = SOON;
    if (top) { top.classList.add("has-msg"); }
    window.clearTimeout(msgTimer);
    msgTimer = window.setTimeout(function () {
      msg.textContent = "";
      if (top) { top.classList.remove("has-msg"); }
    }, 6000);
  }

  function wire(id, href, ready) {
    var a = el(id);
    if (!a) { return; }
    a.setAttribute("href", ready ? href : SOON_PAGE);
    if (ready) { return; }
    a.addEventListener("click", function (ev) {
      ev.preventDefault();
      showSoon();
    });
  }

  function icon(symbolId) {
    var svg = document.createElementNS(SVG_NS, "svg");
    var use = document.createElementNS(SVG_NS, "use");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    use.setAttribute("href", "#" + symbolId);
    svg.appendChild(use);
    return svg;
  }

  function showFleet(list) {
    var hangar = el("hangar");
    if (!hangar) { return; }
    while (hangar.firstChild) { hangar.removeChild(hangar.firstChild); }
    var shown = 0;
    if (Array.isArray(list)) {
      for (var i = 0; i < list.length && shown < MAX_ICONS; i++) {
        var item = list[i];
        if (!isRecord(item)) { continue; }
        if (item.kind === "drone") {
          hangar.appendChild(icon("i-drone"));
        } else if (item.kind === "paper") {
          hangar.appendChild(icon("i-plane"));
        } else {
          continue;
        }
        shown++;
      }
    }
    hangar.hidden = shown === 0;
  }

  // Safe to call any number of times: it sets every state from storage, both ways.
  function refresh() {
    var leo = read("fc.leo");
    var mav = read("fc.maverick");
    var crew = read("fc.crew");

    setDoor("door-leo", "name-leo", cleanName(isRecord(leo) ? leo.name : null, "Leo"),
      "Drone Training Division. Learn flight controls.");
    setDoor("door-mav", "name-mav", cleanName(isRecord(mav) ? mav.name : null, "Maverick"),
      "Paper Plane Division. Design and fly aircraft.");

    setPlace("place-rescue", "state-rescue", isRecord(leo) && leo.rescue === true);
    setPlace("place-valley", "state-valley", true);

    if (!(isRecord(leo) && leo.rescue === true)) el("state-rescue").textContent = "Finish Hover twice";
    showFleet(read("fc.fleet"));

    var crewEl = el("crew");
    if (crewEl) { crewEl.hidden = !(isRecord(crew) && crew.done === true); }
  }

  function wireOnce() {
    wire("door-leo", CONFIG.leo, true);
    wire("door-mav", CONFIG.maverick, CONFIG.maverickReady);
    wire("fleet-btn", CONFIG.fleet, CONFIG.fleetReady);

    var badge = el("fleet-badge");
    if (badge) { badge.hidden = CONFIG.fleetReady; }
  }

  function start() {
    wireOnce();
    refresh();
  }

  // Back from a game: the browser may restore this page without running it again.
  window.addEventListener("pageshow", function (ev) {
    if (ev && ev.persisted) { refresh(); }
  });
  // Progress saved in another tab.
  window.addEventListener("storage", refresh);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
