import type { Game } from "./game";
import type { AudioEngine } from "./sound";

const pads = [
  ["Tram", "Bell", "M5 16h14l-2-4V9a5 5 0 0 0-10 0v3z M10 19q2 3 4 0 M12 2v2"],
  [
    "Dhak",
    "Drum",
    "M3 7a9 3 0 1 0 18 0a9 3 0 1 0-18 0 M3 7v10q9 6 18 0V7 M4 9l4 10 4-9 4 9 4-10",
  ],
  ["Door", "Knock", "M5 21V3h14v18z M15 12h1 M8 6h8v3H8z"],
];
const cue = (name: string) => (name === "Dhak" ? "Drum" : name);
export function lockMarkup() {
  return `<div class="lock"><p>Watch the three buttons light up. Then press them in the same order. Take your time.</p>
 <div class="pattern"></div><div role="status" class="feedback"></div>
 <div class="pads">${pads.map(([, name, path], i) => `<button data-id="pad${i}"><svg viewBox="0 0 24 24"><path d="${path}"/></svg>${name}<small>Key ${i + 1}</small></button>`).join("")}</div>
 <button data-id="Replay">Show pattern again</button>
 <button data-id="Leave">Back to game</button></div>`;
}
export function setupLock(game: Game, audio: AudioEngine, leave: () => void) {
  const box = document.querySelector<HTMLElement>(".lock")!;
  const buttons = Array.from(
    box.querySelectorAll<HTMLButtonElement>(".pads button"),
  );
  const status = box.querySelector<HTMLElement>(".feedback")!;
  const sequence = box.querySelector<HTMLElement>(".pattern")!;
  let showing = true,
    run = 0,
    shown = 0;
  function render() {
    sequence.innerHTML = game.sequence
      .map(
        (n, i) =>
          `<span class="${i < game.step ? "done" : !showing && i === game.step ? "next" : ""}">${i < game.step ? "✓ " : ""}${i < shown ? pads.find((p) => p[0] === n)![1] : "…"}</span>`,
      )
      .join("");
  }
  function light(i: number) {
    buttons.forEach((b, j) => b.classList.toggle("lit", j === i));
    if (i >= 0) audio.play(cue(pads[i][0]));
  }
  function replay() {
    const id = ++run;
    showing = true;
    shown = 0;
    game.step = 0;
    render();
    light(-1);
    status.textContent = "Watch the pattern";
    buttons.forEach((b) => (b.disabled = true));
    const flash = (index: number) => {
      if (!box.isConnected || id !== run) return;
      if (index === 3) {
        showing = false;
        render();
        buttons.forEach((b) => (b.disabled = false));
        status.textContent = "Your turn · copy the row from left to right";
        return;
      }
      shown++;
      render();
      light(pads.findIndex((p) => p[0] === game.sequence[index]));
      setTimeout(() => {
        if (id === run) light(-1);
      }, 620);
      setTimeout(() => flash(index + 1), 900);
    };
    setTimeout(() => flash(0), 350);
  }
  replay();
  return (id: string) => {
    if (id === "Leave") {
      run++;
      if (game.step < 3) game.step = 0;
      leave();
      return;
    }
    if (game.step === 3) return;
    if (id === "Replay") {
      replay();
      return;
    }
    if (showing || !/^pad[012]$/.test(id)) return;
    const i = Number(id.slice(-1)),
      version = ++run;
    light(i);
    const ok = game.puzzleKey(pads[i][0]);
    render();
    if (!ok)
      status.textContent = "Try again from the first symbol. No penalty.";
    else if (Number(game.step) === 3) {
      status.textContent = "Case unlocked!";
      audio.play("Unlock", 0, 0, false, 1, 0.23);
      setTimeout(() => {
        if (box.isConnected && version === run) leave();
      }, 850);
    } else status.textContent = "Correct · " + game.step + " of 3";
    setTimeout(() => {
      if (version === run) light(-1);
    }, 260);
  };
}
