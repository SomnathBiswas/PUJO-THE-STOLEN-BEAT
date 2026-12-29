const touch = () =>
  navigator.maxTouchPoints > 0 || matchMedia("(pointer:coarse)").matches;
export async function landscape() {
  if (!touch()) return;
  try {
    const screenOrientation = screen.orientation as ScreenOrientation & {
      lock?: (direction: string) => Promise<void>;
    };
    if (!screenOrientation?.lock) return;
    if (document.fullscreenEnabled && !document.fullscreenElement)
      await document.documentElement.requestFullscreen();
    await screenOrientation.lock("landscape");
  } catch {
    /* iOS and embedded browsers can require physical rotation. */
  }
}
export function setupOrientation(root: HTMLElement, pause: () => void) {
  const rotate = document.createElement("section");
  rotate.id = "rotate";
  rotate.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="19" width="48" height="26" rx="4"/><path d="M50 30v4M13 13Q29 -4 48 12h-9m9 0V4M51 51Q35 68 16 52h9m-9 0v8"/></svg><h2>Turn to landscape</h2><p>Rotate your phone or tablet sideways to play. If the screen stays upright, turn off rotation lock.</p>`;
  document.body.append(rotate);
  function check() {
    const blocked = touch() && innerHeight > innerWidth;
    if (blocked && !root.inert) pause();
    root.inert = blocked;
    rotate.classList.toggle("visible", blocked);
  }
  window.addEventListener("resize", check);
  screen.orientation?.addEventListener?.("change", check);
  check();
}
