import "./prologue.css";
const frames = [
  [
    "North Kolkata · Ashtami night",
    "The lanes shook with the beat of a hundred drums.",
    "",
  ],
  [
    "Across town · The museum",
    "By the time the guard turned around, the Sun Disc was gone.",
    "",
  ],
  [
    "A voice in my earpiece",
    "I was two streets away when the call came.",
    "I saw the thief! He went inside the old Rajbari.",
  ],
  [
    "The Rajbari",
    "The disc was in a locked case. I had until dawn to bring it back.",
    "",
  ],
];
export function prologue(root: HTMLElement, finish: () => void) {
  let step = 0,
    elapsed = 0,
    last = performance.now(),
    done = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let paused = reduced;
  root.innerHTML = `<section id="comic" aria-label="Opening comic">
 <div class="mast">PUJO <span>THE STOLEN BEAT</span><button data-story="skip">Skip story ›</button></div>
 <div class="sheet" aria-live="polite"></div>
 <div class="reader">
 <button data-story="prev">‹ Back</button><div class="dots"></div>
 <button data-story="pause"></button><button data-story="next"></button></div></section>`;
  const get = (cmd: string) =>
    root.querySelector<HTMLButtonElement>('[data-story="' + cmd + '"]')!;
  const sheet = root.querySelector<HTMLElement>(".sheet")!;
  const dots = root.querySelector<HTMLElement>(".dots")!;
  const art = new Image();
  art.src = "./prologue.png";
  function render() {
    const start = step - (step % 2);
    sheet.innerHTML = frames
      .slice(start, start + 2)
      .map(([title, caption, speech], i) => {
        const k = start + i;
        return `<div class="frame f${k} ${step === k ? "current" : step > k ? "read" : "upcoming"}" aria-hidden="${step !== k}">
   <div class="drawing"></div><div class="slug">${title}</div>
   ${speech ? `<div class="balloon">${speech}</div>` : ""}
   <div class="narration">${caption}</div></div>`;
      })
      .join("");
    get("prev").disabled = step === 0;
    get("next").textContent = step === 3 ? "Briefing ›" : "Next ›";
    get("pause").textContent = paused ? "Auto play" : "Pause";
    dots.innerHTML = frames
      .map(
        (_, i) =>
          `<i class="${i < step ? "past" : i === step ? "now" : ""}"></i>`,
      )
      .join("");
  }
  function control(action: string) {
    if (done) return;
    if (action === "skip" || (action === "next" && step === 3)) {
      done = true;
      root.onclick = previous;
      root.innerHTML = "";
      finish();
      return;
    }
    if (action === "pause") {
      paused = !paused;
      get("pause").textContent = paused ? "Auto play" : "Pause";
      return;
    }
    if (action === "prev") {
      step = Math.max(0, step - 1);
      paused = true;
    } else if (action === "next") step++;
    else return;
    elapsed = 0;
    render();
  }
  const previous = root.onclick;
  root.onclick = (e) => {
    const target = e.target as HTMLElement;
    const action = target.closest("button")?.dataset.story;
    if (action) control(action);
    else if (target.closest(".sheet")) control("next");
  };
  function tick(now: number) {
    if (done) return;
    if (!paused && !document.hidden && !root.inert && art.complete)
      elapsed += Math.min(100, now - last);
    last = now;
    const progress = elapsed / (step === 2 ? 7800 : 5800);
    dots.style.setProperty("--progress", progress * 100 + "%");
    if (progress >= 1) control("next");
    requestAnimationFrame(tick);
  }
  render();
  requestAnimationFrame(tick);
  return control;
}
