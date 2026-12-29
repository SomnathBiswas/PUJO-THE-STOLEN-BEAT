import { lockMarkup, setupLock } from "./lock";
import { chapters } from "./story";
import "./style.css";
import { prologue } from "./prologue";
import { landscape, setupOrientation } from "./orientation";
let readStory: (action: string) => void;

import { View } from "./view";
import { Game, modes, targets } from "./game";
import { AudioEngine, prefs, sounds, mixes } from "./sound";
import { dist, p, titles, type Point } from "./world";
const root = document.querySelector("main")!,
  el = (id: string) => document.getElementById(id)!;
const paths: Record<string, string> = {
  Play: "M6 3L21 12 6 21Z",
  "Mission Select": "M3 5L9 2 15 5 21 2V19L15 22 9 19 3 22ZM9 2V19M15 5V22",
  "How to Play": "M4 4Q8 2 12 6Q16 2 20 4V20Q16 18 12 21Q8 18 4 20ZM12 6V21",
  Settings:
    "M10 2H14L15 5 18 6 21 6 23 10 20 12 22 16 20 19 16 18 14 22H10L8 18 4 19 2 16 4 12 1 10 3 6 6 6 9 5ZM16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12",
  Achievements:
    "M6 3H18Q18 16 12 16Q6 16 6 3ZM6 5H2Q2 12 8 12M18 5H22Q22 12 16 12M12 16V21M7 21H17",
  Credits: "M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 11V17M12 7V8",
  sound: "M3 9H7L12 4V20L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19",
  mute: "M3 9H7L12 4V20L7 15H3ZM16 9L22 15M22 9L16 15",
  pin: "M12 22Q-3 5 12 2Q27 5 12 22ZM15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10",
};
const icon = (n: string) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[n]}"/></svg>`;
const btn = (name: string, id = name, primary = false) =>
  `<button data-id="${id}" class="${primary ? "primary" : ""}">${name}</button>`;
let view: View,
  g: Game,
  audio: AudioEngine,
  page = "",
  mode = 0,
  difficulty = 1,
  level = 0,
  active = false,
  aim = false,
  stick = p(0, 0),
  map = false;
const keys = new Set<string>(),
  stats = JSON.parse(localStorage.pujoStats || "{}");
function save() {
  localStorage.pujoPrefs = JSON.stringify(prefs);
}
function home() {
  active = false;
  page = "Home";
  el("scene").style.visibility = "hidden";
  root.innerHTML = `<div class="cover">${Array.from({ length: 42 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:-${i * 1.37}s"></i>`).join("")}
 <button class="corner" aria-label="Toggle sound" data-id="mute">${icon(prefs.mute ? "mute" : "sound")}</button>
 <nav><div class="mark"><svg viewBox="0 0 100 44"><path d="M50 40Q32 22 50 2Q68 22 50 40ZM47 39Q27 32 25 10Q45 17 47 39ZM53 39Q73 32 75 10Q55 17 53 39ZM45 40Q21 41 8 24Q32 24 45 40ZM55 40Q79 41 92 24Q68 24 55 40Z"/></svg></div>
 <h1>PUJO</h1><div class="subtitle">The Stolen Beat</div>
 <div class="tag">Every beat is an opportunity.<br>Every silence is a threat.</div>
 ${Object.keys(paths)
   .slice(0, 6)
   .map((n) => btn(icon(n) + n, n, n === "Play"))
   .join("")}</nav>
 <footer>${icon("pin")} North Kolkata &nbsp; · &nbsp; Ashtami Night <span>শুভ শারদীয়া</span></footer></div>`;
}
function panel(title: string, html: string, back = true) {
  page = title;
  keys.clear();
  stick = p(0, 0);
  audio?.stop();
  document.querySelector(".veil")?.remove();
  root.insertAdjacentHTML(
    "beforeend",
    `<div class="veil"><article><h2>${title}</h2>${html}${back ? btn("Back") : ""}</article></div>`,
  );
}
function select(name: string, options: string[], v: number) {
  return `<label>${name}<select id="${name}">${options.map((n, i) => `<option value="${i}" ${i === v ? "selected" : ""}>${n}</option>`).join("")}</select></label>`;
}
function artwork(i: number) {
  return `<div class="still" style="--frame:${i * 25}%"><span>CHAPTER 0${i + 1} &nbsp; / &nbsp; 05</span></div>`;
}
let lockInput: ReturnType<typeof setupLock>;
function opening() {
  if (mode !== 0 || level !== 0) {
    brief();
    return;
  }
  page = "Prologue";
  readStory = prologue(root, brief);
}
function brief() {
  if (mode === 0) {
    const [night, story] = chapters[level];
    panel(
      titles[level],
      `${artwork(level)}<strong>${night}</strong>
 <p>${level === 0 ? "A thief has hidden the stolen Sun Disc in a locked case inside the Rajbari. Get it back before the guards catch you." : story}</p>
 <div class="orders"><b>01</b><span>Follow the gold dots. Stay out of the guards’ orange cones.</span>
 <b>02</b><span>At the case, copy the three flashing buttons. Sound is optional.</span>
 <b>03</b><span>Take the ${targets[level]} and follow the green dots to escape.</span></div>
 ${btn("Start mission", "Launch", true)}${btn("Main menu")}`,
      false,
    );
    return;
  }

  const [night, story] = chapters[level];
  panel(
    titles[level],
    `${artwork(level)}<strong>${night}</strong>
 <p>${story}</p>
 <div class="orders"><b>Capture</b><span>E at cyan markers · Dhak, Door, Tram</span>
 <b>Distract</b><span>Throw sound between beats. Cross on the drum.</span>
 <b>Recover</b><span>Play the discovered sequence at the gold case. Take the contents to the green exit.</span></div>
 <div class="rules">${modes[mode]} &nbsp; / &nbsp; ${["Easy", "Normal", "Hard"][difficulty]} ${mode === 1 ? " · Stay unseen" : mode === 2 ? " · Four minutes" : ""}</div>
 ${btn("Start mission", "Launch", true)}<div class="pair">${btn("Preview sounds", "Listen")}${btn("Main menu")}</div>`,
    false,
  );
}
function start(seed = Date.now()) {
  level = Number(level);
  if (mode === 3) seed = Math.floor(Date.now() / 86400000);
  g = new Game(level, seed, difficulty, mode);
  view ??= new View();
  view.init(g);
  g.play = (n, a, m, f, delay) =>
    audio.play(n, a.x - g.player.x, dist(g.player, a), m, f, delay);
  active = true;
  el("scene").style.visibility = "visible";
  root.innerHTML = `<div id="hud"><div id="labels"></div><div id="task" class="panel"></div><div id="status" class="panel"></div><div id="beat" class="panel"></div><div id="unit" class="panel"></div><div id="bag" data-id="Inventory" class="panel"></div><div id="tip" class="panel"></div><div id="use" data-id="E"></div><div class="panel" id="notice"></div><canvas width="340" height="440" id="map" data-id="Map"></canvas>
 <section id="touch"><span id="stick">✥</span><div>${["C", "Sprint", "Absorb", "E", "Aim", "Mix"].map((n) => btn(n)).join("")}</div></section></div>`;
  el("hud").classList.toggle("guided", g.guided);
  resume();
  view.draw(g, 0.1);
  hud();
}
function resume() {
  page = "";
  keys.clear();
  map = false;
  aim = false;
  view.aim = undefined;
  stick = p(0, 0);
  document.querySelector(".veil")?.remove();
  audio.start(g.t, g.loot);
  last = audio.ctx.currentTime;
}
function finish() {
  const win = g.finished === "Extracted",
    s = g.score,
    id = [level, mode, difficulty].join("-");
  if (win) {
    stats[id] = Math.max(stats[id] || 0, s);
    stats["won" + level] = true;
    if (!g.alerts) stats.ghost = true;
    if (!g.overloads) stats.clean = true;
    if (g.t < 240) stats.quick = true;
    if (g.docs) stats.file = true;
    if (g.perfect.size === 5) stats.rhythm = true;
    localStorage.pujoStats = JSON.stringify(stats);
  }
  const rank =
    s >= 3200 && !g.alerts
      ? "S+ · Perfect Ghost"
      : s >= 2900
        ? "S · Master Infiltrator"
        : s >= 2600
          ? "A · Professional"
          : s >= 2100
            ? "B · Specialist"
            : "C · Rookie";
  panel(
    win && level === 4 ? "Case closed" : g.finished,
    `${win ? artwork(level) : ""}<strong>${titles[level]} · ${time(g.t)}</strong><h3>${win ? rank + " · " + s + " pts" : "Try another approach"}</h3>
 <p>${win ? chapters[level][2] : g.finished === "Time expired" ? "Store the three tones before crossing the perimeter." : g.guided ? "Crouch with C. Wait for a guard to turn before crossing the orange cone." : "Use a lure between beats. Crouch and break sight behind cover."}</p>${g.guided ? `<p>${g.step === 3 ? "✓" : "○"} Case unlocked &nbsp; ${g.loot ? "✓" : "○"} ${targets[level]} &nbsp; ${win ? "✓" : "○"} Escaped<br>Detections ${g.alerts} · Personal best ${stats[id] || "—"}` : `<p><b>On beat &nbsp; ${g.perfect.size} / 5 &nbsp; +${g.perfect.size * 75} pts</b><br>Personal best &nbsp; ${stats[id] || "—"}<br>Captured ${g.captures} · Released ${g.releases} · Distracted ${g.distractions.size}<br>Detections ${g.alerts} · Overloads ${g.overloads} · Alarms ${g.alarms}<br>${g.loot ? "✓" : "○"} ${targets[level]} &nbsp; ${g.docs ? "✓" : "○"} File &nbsp; ${win ? "✓" : "○"} Extraction`}</p>
 ${(win && level < 4 ? btn("Next mission", "Next", true) : "") + btn("Retry", "Retry", !win) + btn(mode === 3 ? "Replay daily" : "New randomized mission", "New") + btn("Main menu")}</article>`,
    false,
  );
}
function act(id: string) {
  if (page === "Case lock") {
    lockInput(id);
    return;
  }
  if (
    active &&
    g.guided &&
    (["Absorb", "Mix", "Inventory", "Aim", "Skip"].includes(id) ||
      id.startsWith("tone"))
  )
    return;

  if (id === "mute") {
    prefs.mute = !prefs.mute;
    save();
    home();
  }
  if (id === "Play") {
    void landscape();
    opening();
  }
  if (id === "Launch") start();
  if (id === "Listen") {
    audio.mix();
    ["Dhak", "Door", "Tram"].forEach((n, i) =>
      audio.play(n, 0, 0, false, 1, i * 0.7),
    );
    const button =
      document.querySelector<HTMLButtonElement>('[data-id="Listen"]')!;
    button.disabled = true;
    button.textContent = prefs.mute
      ? "Muted · check settings"
      : "Dhak → Door → Tram";
    setTimeout(() => {
      button.disabled = false;
      button.textContent = "Preview sounds";
    }, 2300);
  }
  if (id === "Mission Select")
    panel(
      id,
      `<div class="chapters">${titles.map((t, i) => `<button class="chapter" data-id="chapter${i}" aria-pressed="${level === i}" style="--frame:${i * 25}%"><b>0${i + 1}</b> ${t}<span>${stats["won" + i] ? "✓" : ""}</span></button>`).join("")}</div>` +
        select("Mode", modes, mode) +
        select("Difficulty", ["Easy", "Normal", "Hard"], difficulty) +
        btn("Briefing", "Begin", true),
    );
  if (id.startsWith("chapter")) {
    level = Number(id.slice(7));
    document
      .querySelectorAll(".chapter")
      .forEach((o, i) => o.setAttribute("aria-pressed", String(i === level)));
  }
  if (id === "Begin") {
    mode = +(el("Mode") as HTMLSelectElement).value;
    difficulty = +(el("Difficulty") as HTMLSelectElement).value;
    void landscape();
    opening();
  }
  if (id === "Settings")
    panel(
      id,
      ["master", "music", "effects", "zoom"]
        .map(
          (n) =>
            `<label>${n === "music" ? "DRUM VOLUME" : n.toUpperCase()}<input id="${n}" type="range" min="${n === "zoom" ? 18 : 0}" max="${n === "zoom" ? 34 : 1}" step=".05" value="${prefs[n]}"></label>`,
        )
        .join("") +
        ["mute", "drums", "visual"]
          .map(
            (n) =>
              `<label>${n === "visual" ? "Visual sound waves" : n === "drums" ? "Background drums (optional)" : "Mute all sounds"}<input type="checkbox" id="${n}" ${prefs[n] ? "checked" : ""}></label>`,
          )
          .join("") +
        select(
          "Graphics",
          ["Low", "Medium", "High"],
          ["Low", "Medium", "High"].indexOf(prefs.quality),
        ),
    );
  if (id === "Credits")
    panel(
      id,
      "<p>PUJO · The Stolen Beat<br>Astra 6.3 Game Builders Challenge 2026</p><p>Original procedural city and synthesized percussion. Comic, chapter and title illustrations generated with OpenAI. Built with Three.js. Kalam, Cinzel, Barlow Condensed and Noto Sans Bengali under the SIL Open Font License.</p>",
    );
  if (id === "Achievements")
    panel(
      id,
      [
        ["ghost", "Unseen · no detection"],
        ["clean", "Steady hands · no overload"],
        ["quick", "Under four minutes"],
        ["file", "Evidence recovered"],
        ["rhythm", "In time · five beat bonuses in one heist"],
        ...titles.map((t, i) => ["won" + i, t]),
      ]
        .map(([k, n]) => `<p>${stats[k] ? "◆" : "◇"} &nbsp; ${n}</p>`)
        .join(""),
    );
  if (id === "How to Play" && mode === 0) {
    panel(
      "Story controls",
      "<p>Follow the gold dots to the thief’s case. Walk with WASD or the left joystick. Press E or tap the on-screen action to open doors. Use C to crouch and avoid orange sight cones.</p><p>At the case, repeat the flashing pattern. Press E to take the item. Follow the green dots and press E at the exit.</p><p>Story needs no sound collection. Ghost, Time Trial and Daily modes use the advanced sound inventory.</p>",
    );
    return;
  }
  if (id === "How to Play")
    panel(
      id,
      `<p>A syndicate has hidden a stolen museum artifact in the Rajbari. Use ECHO-01 to get it back before Dashami.</p><p><b>WASD</b> Move · Shift sprint · C crouch · E interact<br><b>Space</b> Store your own noise · Q inventory · R mix<br><b>Tab</b> Map · Esc pause · T skip guide</p>
 <p>Open each perimeter and hall barrier on the gold beat for +75 each. Play each correct lock tone on a separate beat for +75 each. Use 1, 2, 3 or tap the tones near the case.</p><p>Sample cyan stations with E. Wheel to select, hold right mouse and click left to project within 15 m. On touch, press Aim then tap the ground. Lure guards during silence and cross on the loud beat. Avoid the cones.</p>
 <p>Enter by the gate, west glass or east vault. Find the three tones on the map. Project them onto the gold case in order. Press E there and again at the green exit.</p>`,
    );
  if (id === "Pause")
    panel(
      "Paused",
      btn("Resume", "Resume", true) +
        btn("Settings") +
        btn("How to Play") +
        btn("Retry") +
        btn("Main menu"),
      false,
    );
  if (id === "Main menu") {
    level = mode = 0;
    home();
  }
  if (id === "Retry") start(g.seed);
  if (id === "New") start();
  if (id === "Next") {
    level++;
    brief();
  }
  if (id === "Resume" || id === "Back") {
    if (!active) home();
    else if (["Settings", "How to Play"].includes(page)) act("Pause");
    else resume();
  }
  if (id === "Inventory")
    panel(
      "ECHO-01",
      `<strong>${g.echo.load} / 100 · Select to preview</strong><p>${g.echo.bag.map((n, i) => btn((g.echo.index === i ? "◆ " : "") + n + " · " + sounds[n][0] + " units · " + sounds[n][1] + " m", "pick" + i)).join("") || "Empty · use E near cyan stations"}</p>` +
        mixes.map(([a, b, c]) => `${a} + ${b} → ${c}`).join("<br>") +
        btn("Mix selected", "Mix"),
    );
  if (id.startsWith("pick")) {
    g.echo.index = +id.slice(4);
    audio.play(g.echo.selected);
    resume();
  }
  if (id === "Mix") {
    const ok = g.echo.mix();
    resume();
    g.tell(ok ? "Mixed · " + g.echo.selected : "Select a compatible pair");
  }
  if (id.startsWith("tone")) {
    const slot = Number(id.slice(4));
    const n = g.sequence[slot];
    if (!g.known.has(n)) {
      g.tell("Sample the missing tone or inspect the lock");
      return;
    }
    const index = g.echo.bag.indexOf(n);
    if (index === -1) {
      g.tell("Resample " + n + " at a cyan marker");
      return;
    }
    g.echo.index = index;
    if (dist(g.player, g.vault) < 3.2 && !g.loot && g.step < 3)
      g.release(g.vault);
    else {
      audio.play(n);
      g.tell("Selected · " + n);
    }
  }
  if (id === "E" && g.guided && g.prompt === "Inspect lock") {
    if (!g.ready) {
      g.tell(g.guide[2]);
      return;
    }
    panel("Case lock", lockMarkup(), false);
    lockInput = setupLock(g, audio, () => {
      g.cool = 0;
      resume();
    });
    return;
  }
  if (id === "E") {
    if (g.guided && (!g.prompt || g.prompt.startsWith("Sample")))
      g.tell(g.guide[2]);
    else if (!g.prompt) g.tell("Move closer to a marker");
    else g.interact();
  }
  if (id === "C") {
    g.crouch = !g.crouch;
    keys.delete("shift");
  }
  if (id === "Absorb") {
    if (g.echo.disabled > 0) g.tell("Overload · wait for reset");
    else {
      g.absorb = !g.absorb;
      g.tell(g.absorb ? "Absorbing · movement fills ECHO" : "Absorption off");
      audio.play("Pulse");
    }
  }
  if (id === "Sprint") {
    g.crouch = false;
    if (keys.has("shift")) keys.delete("shift");
    else keys.add("shift");
  }
  if (id === "Map") map = !map;
  if (id === "Aim") {
    if (!g.echo.selected) {
      g.tell("Sample a sound first");
      return;
    }
    aim = !aim;
    view.aim = aim ? { ...g.player } : undefined;
  }
  if (id === "Skip") g.tutorial = 7;
}
root.oninput = (e) => {
  const o = e.target as HTMLInputElement;
  if (o.id === "Graphics") prefs.quality = ["Low", "Medium", "High"][+o.value];
  else if (o.type === "checkbox" || o.type === "range")
    prefs[o.id] = o.type === "checkbox" ? o.checked : +o.value;
  save();
  audio?.mix();
};
root.onclick = (e) => {
  const id = (e.target as HTMLElement).closest<HTMLElement>("[data-id]")
    ?.dataset.id;
  if (!id) return;
  if (id.startsWith("tone") && e.detail > 0) return;
  if (page === "Paused" && id === "Pause") return;
  audio ??= new AudioEngine();
  audio.ctx.resume();
  act(id);
};
onkeydown = (e) => {
  const k = e.key.toLowerCase();
  if (e.repeat || root.inert) return;
  if (page === "Prologue") {
    const controls: Record<string, string> = {
      escape: "skip",
      arrowleft: "prev",
      arrowright: "next",
      " ": "pause",
      enter: "next",
    };
    if (e.target instanceof HTMLButtonElement && (k === "enter" || k === " "))
      return;
    if (controls[k]) {
      e.preventDefault();
      readStory(controls[k]);
    }
    return;
  }
  if (page === "Case lock") {
    if (k === "escape") act("Leave");
    if (["1", "2", "3"].includes(k)) act("pad" + (+k - 1));
    return;
  }
  if (page && document.querySelector('[data-id="Launch"]') && k === "enter") {
    e.preventDefault();
    act("Launch");
    return;
  }
  if (
    page &&
    k === "escape" &&
    (document.querySelector('[data-id="Launch"]') || g?.finished)
  ) {
    act("Main menu");
    return;
  }
  if (k === "escape" && page !== "Home") {
    act(page ? "Back" : "Pause");
    return;
  }
  if (page) {
    if (page === "ECHO-01" && k === "q") resume();
    return;
  }
  if (k === "tab" || k === " ") e.preventDefault();
  keys.add(k);
  if (["1", "2", "3"].includes(k)) act("tone" + (+k - 1));
  const id: Record<string, string> = {
    q: "Inventory",
    e: "E",
    c: "C",
    " ": "Absorb",
    tab: "Map",
    t: "Skip",
    r: "Mix",
  };
  if (id[k]) act(id[k]);
};
onkeyup = (e) => {
  keys.delete(e.key.toLowerCase());
  if (e.key === "Tab") map = false;
};
onblur = () => {
  if (!page) act("Pause");
};
oncontextmenu = (e) => e.preventDefault();
onwheel = (e) => {
  if (!page && g.echo.bag.length)
    g.echo.index =
      (g.echo.index + Math.sign(e.deltaY) + g.echo.bag.length) %
      g.echo.bag.length;
};
function joystick(e: PointerEvent) {
  const r = el("stick").getBoundingClientRect();
  stick = p((e.clientX - r.left - 48) / 42, (e.clientY - r.top - 48) / 42);
}
onpointerdown = (e) => {
  if (page) return;
  const target = e.target as HTMLElement;
  const action = target.closest<HTMLElement>("button")?.dataset.id;
  if (action === "Pause" || action === "Skip" || action?.startsWith("tone")) {
    e.preventDefault();
    act(action);
    return;
  }
  if (target.id === "stick") {
    target.setPointerCapture(e.pointerId);
    joystick(e);
    return;
  }
  if (target.closest("[data-id]")) return;
  if (e.button === 2 && !g.guided) {
    aim = true;
    view.aim = projected(e.clientX, e.clientY);
  }
  if (e.pointerType !== "mouse" && e.button === 0 && aim) {
    projectAt(e.clientX, e.clientY);
    aim = false;
    view.aim = undefined;
  }
};
function projected(x: number, y: number) {
  const v = view.project(g.vault, 1.6);
  const target =
    Math.hypot(v.x - x, v.z - y) < 38 && !g.loot ? g.vault : view.ground(x, y);
  return target;
}
function projectAt(x: number, y: number) {
  g.release(projected(x, y));
}
onmousedown = (e) => {
  if (
    !page &&
    e.button === 0 &&
    aim &&
    !(e.target as HTMLElement).closest("[data-id]")
  ) {
    projectAt(e.clientX, e.clientY);
    aim = false;
    view.aim = undefined;
  }
};
onmouseup = (e) => {
  if (!page && e.button === 2) {
    aim = false;
    view.aim = undefined;
  }
};
onpointermove = (e) => {
  if (!page) {
    if (el("stick").hasPointerCapture(e.pointerId)) joystick(e);
    else if (aim) view.aim = projected(e.clientX, e.clientY);
  }
};
onpointerup = onpointercancel = (e) => {
  if (page) return;
  if (el("stick").hasPointerCapture(e.pointerId)) stick = p(0, 0);
  if (e.button === 2 && !g.guided) {
    aim = false;
    view.aim = undefined;
  }
};
const time = (s: number) =>
  [Math.floor(s / 60), Math.floor(s % 60)]
    .map((n) => ("0" + n).slice(-2))
    .join(":");
function hud() {
  const a = g.player,
    e = g.echo;
  const touch = matchMedia("(pointer: coarse)").matches;
  el("hud").classList.toggle(
    "pursuit",
    g.guards.some((o) => o.state === "Chase"),
  );
  el("beat").classList.toggle("loud", g.onBeat);
  const close = dist(a, g.vault) < 3.2 && !g.loot && g.step < 3;
  el("task").innerHTML =
    `<b>${titles[level].toUpperCase()}</b> · ${modes[mode]}<br>${g.objective}<br><small>${g.docs ? "✓" : "◇"} Evidence &nbsp; ${g.alerts ? "×" : "◇"} Ghost &nbsp; ${g.overloads ? "×" : "◇"} Clean</small>`;
  el("status").innerHTML =
    `${time(mode === 2 ? 240 - g.t : g.t)} · ${g.guards.some((o) => o.state === "Chase") ? "🔴 CHASE" : g.guards.some((o) => o.meter) ? "WATCHED" : "HIDDEN"} ${btn("II", "Pause")}`;
  el("beat").innerHTML =
    `<strong>${g.onBeat ? "ON BEAT · +75" : g.mask > 0.7 ? "LOUD · CROSS" : "BEAT IN " + (Math.ceil((2 - (g.t % 2)) * 10) / 10).toFixed(1) + "s"}</strong> · ${Math.round(g.mask * 100)}% MASK<div class="pulse"><i style="left:${(g.t % 2) * 50}%"></i></div>`;
  el("unit").classList.toggle("high", e.load >= 80);
  el("unit").innerHTML =
    `<span style="color:${e.load >= 80 ? "salmon" : e.load >= 60 ? "gold" : "cyan"}">ECHO-01 · ${e.disabled > 0 ? "OFF " + Math.ceil(e.disabled) + "s" : e.load + " / 100"}</span><progress value="${e.load}" max="100"></progress>${g.absorb ? "ABSORB ON" : touch ? "Absorb off" : "Space · Absorb"}<br>${g.crouch ? "Crouched" : "Stamina"} · ${g.surface}<progress value="${g.stamina}" max="100"></progress>`;
  el("tip").style.bottom = touch ? "" : g.tutorial < 7 ? "15%" : "";
  el("bag").innerHTML =
    `${touch ? "" : "Q &nbsp;"}<strong>${e.selected ? e.selected + " · " + sounds[e.selected][1] + " m" : "Empty"}</strong> &nbsp; × ${e.bag.length}<br><small>${aim ? "Tap / click destination" : touch ? "Tap to select · Aim" : "Wheel · Select &nbsp; RMB · Aim"}</small>`;
  const tutorial = [
    "Move toward the Dhaki · WASD",
    "E · Sample Dhak",
    "C · Crouch before approaching the gate",
    "Between beats · hold right mouse + left click Lure",
    "E · Open the gate or break west glass on a loud beat",
    "Cross the courtyard to the mansion",
    "Reach the inner hall",
  ];
  const code = g.code;
  if (
    !g.guided &&
    (map || g.loot || g.step === 3 || (g.tutorial !== 7 && !close))
  )
    el("tip").innerHTML = map
      ? `Gold case · Green exit · Cyan samples<br>${code}<br>◇ No detection · No overload · Under 4 min`
      : g.tutorial < 7
        ? (matchMedia("(pointer: coarse)").matches
            ? [
                "Use joystick · approach Dhaki",
                "Tap E to sample",
                "Tap C to crouch",
                "Between beats · Aim then Lure",
              ][g.tutorial] || tutorial[g.tutorial]
            : tutorial[g.tutorial]) + btn("Skip", "Skip")
        : !g.loot
          ? `Case · ${code} · ${g.step === 3 ? "E to retrieve" : "Aim at ◆ · release in order"}`
          : "Return to the green circle · E";
  if (
    !g.guided &&
    !map &&
    !g.loot &&
    g.step < 3 &&
    (g.tutorial === 7 || close)
  ) {
    const toneMarkup = `<div class="tones">${g.sequence.map((n, i) => btn((i < g.step ? "✓" : String(i + 1)) + " · " + (g.known.has(n) ? n : "?"), "tone" + i).replace('class=""', 'class="' + (g.echo.bag.includes(n) ? "stored" : "") + (i === g.step ? " next" : "") + '"')).join("")}</div><small>${close ? (touch ? "Tap a tone" : "Press 1, 2, 3") + " in order on separate beats" : g.missing.length ? "Sample missing tones · follow the gold ring" : "Approach the gold case or project from cover"}</small>`;
    if (el("tip").innerHTML !== toneMarkup) el("tip").innerHTML = toneMarkup;
  }
  el("notice").textContent = g.t < g.until ? g.note : "";
  el("use").textContent = g.prompt ? "E · " + g.prompt : "";
  const [target, q] = g.waypoint;
  if (g.guided) {
    const action: Record<string, string> = {
      Gate: "Open gate",
      Door: "Open hall door",
      Glass: "Break window",
      Vault: "Climb over",
      Retrieve: "Take " + targets[level],
      Extract: "Escape",
      "Inspect lock": "Solve case puzzle",
      "Collect file": "Collect file",
      "Scan courier": "Scan courier",
      "Restore power": "Restore power",
    };
    const use = action[g.prompt];
    el("task").innerHTML =
      `<b>${g.loot ? "Escape with the " + targets[level] : g.goalName}</b><br>${g.guide[2]}`;
    el("tip").textContent = map
      ? "You are white · follow the ring"
      : g.loot
        ? "Follow the green dots to safety"
        : close
          ? "Repeat the three lights to unlock the case"
          : !g.entered
            ? touch
              ? "Move with the joystick · follow the gold dots"
              : "WASD to move · follow the gold dots"
            : g.crouch
              ? "Crouching · avoid orange cones"
              : "C to crouch · avoid orange cones";
    el("use").textContent = use ? (touch ? "Tap · " : "E · ") + use : "";
    if (g.guards.some((o) => o.state === "Chase"))
      el("tip").textContent = "Run behind cover to lose the guards";
  }
  let labels = "";
  function label(q: Point, s: string, color = "var(--cyan)", h = 1) {
    const v = view.project(q, h);
    labels += `<span style="left:${v.x}px;top:${v.z}px;color:${color}">${s}</span>`;
  }
  if (!g.guided)
    for (const [n, x, z] of g.sources)
      if (!g.loot && (dist(a, p(x, z)) < 7 || g.missing.includes(n)))
        label(
          p(x, z),
          (g.known.has(n) ? g.sequence.indexOf(n) + 1 + " · " : "◉ ") + n,
          g.missing.includes(n) ? "var(--cyan)" : "#b1c5de",
        );
  const listening = view.aim ? g.listeners(view.aim) : [];
  if (view.aim) {
    const ok = dist(a, view.aim) <= 15 && !g.world.hit(view.aim, 0.05);
    el("notice").textContent = !e.selected
      ? "Sample a sound first"
      : !ok
        ? "Aim at open ground within 15 m"
        : dist(view.aim, g.vault) < 2.4
          ? "Case · " + g.code
          : listening.length +
            " in earshot · " +
            (g.mask > 0.7 ? "Beat masking" : "Release lure");
  }
  for (const o of g.guards)
    if (listening.includes(o))
      label(o, "◉ " + o.type + " · in earshot", "#ffcd60", 2.5);
    else if (o.meter || !["Patrol", "Idle"].includes(o.state))
      label(
        o,
        o.state + " " + Math.round(o.meter * 100) + "%",
        o.meter ? "#ff7068" : "orange",
        2.4,
      );
  if (!g.guided) {
    if (!g.loot) label(g.vault, "◆ " + targets[level], "gold", 2.5);
    if (!g.docs) label(g.paper, "▤ File", "white");
    if (g.tutorial === 3) label(p(-5, 6), "◎ Lure", "orange", 0);
    if (level === 2 && !g.scanned) label(g.courier, "Courier", "orange");
    if (level === 3 && !g.scanned) label(p(-9, 1), "Relay", "orange");
    if (g.loot) label(g.exit, "Extraction", "#78ff99");
    for (const b of g.world.blocks)
      if (!b.open && ["Glass", "Door", "Vault", "Gate"].includes(b.kind))
        label(b, b.kind, "#ffdb8e", 2.3);
    if (dist(a, p(9, 14)) < 10) label(p(9, 14), "চায়ের দোকান", "white", 3.5);
  } else if (dist(a, q) > 1.7)
    label(q, target, g.loot ? "#72ffa0" : "#ffdb88", 2.6);
  const v = view.project(q, 1);
  const dx = v.x - innerWidth / 2,
    dz = v.z - innerHeight / 2;
  const scale = Math.min(
    (0.38 * innerWidth) / Math.abs(dx),
    (0.26 * innerHeight) / Math.abs(dz),
  );
  if (scale < 1 && !map)
    labels += `<span class="compass" style="left:${innerWidth / 2 + dx * scale}px;top:${innerHeight / 2 + dz * scale}px"><i style="transform:rotate(${Math.atan2(dz, dx)}rad)">➤</i> ${target} · ${Math.round(dist(a, q))}m</span>`;
  el("labels").innerHTML = labels;
  const m = el("map") as HTMLCanvasElement;
  m.className = map ? "big" : "";
  const ctx = m.getContext("2d")!;
  ctx.setTransform(10, 0, 0, 10, 170, 220);
  ctx.clearRect(-17, -22, 34, 44);
  for (const b of g.world.blocks)
    if (!b.open) {
      ctx.fillStyle = ["Door", "Glass", "Vault", "Gate"].includes(b.kind)
        ? "#bd8b43"
        : "#596479";
      ctx.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d);
    }
  function dot(q: Point, color: string, r = 0.51) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(q.x, q.z, r, 0, 7);
    ctx.fill();
  }
  for (const o of g.guards) dot(o, "tomato");
  if (!g.guided) {
    if (!g.loot) dot(g.vault, "gold", 1);
    if (!g.docs) dot(g.paper, "white");
    for (const [, x, z] of g.sources) dot(p(x, z), "cyan", 0.35);
    if (level === 2 && !g.scanned) dot(g.courier, "orange", 0.8);
    if (level === 3 && !g.scanned) dot(p(-9, 1), "orange", 0.8);
    dot(g.exit, "lime", 1);
  } else {
    for (const point of g.trail())
      dot(point, g.loot ? "#72ffa0" : "gold", 0.19);
    dot(q, g.loot ? "#72ffa0" : "gold", 0.7);
  }
  ctx.strokeStyle = "#ffe8ae";
  ctx.lineWidth = 0.18;
  ctx.beginPath();
  ctx.arc(q.x, q.z, 1.45, 0, 7);
  ctx.stroke();
  dot(a, "#04c5ff", 1);
  dot(a, "white");
}
let last = 0;
function loop() {
  if (!page) {
    const previousTime = last,
      now = audio.ctx.currentTime,
      dt = Math.min(0.25, now - last);
    last = now;
    const x = +keys.has("d") - +keys.has("a") + stick.x,
      z = +keys.has("s") - +keys.has("w") + stick.z;
    for (let d = dt; d > 0; d -= 1 / 60)
      g.tick(
        Math.min(d, 1 / 60),
        0.938 * x + 0.347 * z,
        0.938 * z - 0.347 * x,
        keys.has("shift"),
      );
    if (now - previousTime > 0.25 || audio.escaping !== g.loot)
      audio.start(g.t, g.loot);
    view.draw(g, dt);
    hud();
    if (g.finished) finish();
  }
  requestAnimationFrame(loop);
}
home();
setupOrientation(root, () => {
  if (!page) act("Pause");
});
loop();
