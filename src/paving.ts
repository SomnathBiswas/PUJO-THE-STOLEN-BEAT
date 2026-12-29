import * as T from "three";
import { rng } from "./world.ts";

// One baked surface per district, in world coordinates. Keep optics separate from collision.
export function paving(level: number) {
  const canvas = document.createElement("canvas");
  const scale = 40;
  canvas.width = 33 * scale;
  canvas.height = 42 * scale;
  const ctx = canvas.getContext("2d")!,
    random = rng(193 + level);
  ctx.scale(scale, scale);
  ctx.translate(16.5, 21.5);
  ctx.fillStyle = "#131628";
  ctx.fillRect(-17, -22, 34, 43);
  for (let row = 0; row < 84; row++) {
    const z = row / 2 - 21.5,
      wood = z < -4 && level !== 1;
    const width = wood ? 2.4 : level === 1 && z < 9 ? 0.5 : 1;
    for (let x = -16.5 - ((row % 2) * width) / 2; x < 16.5; x += width) {
      const hue = wood ? 19 : Math.abs(x) > 12 ? 189 : 226;
      ctx.fillStyle =
        "hsl(" +
        hue +
        " 26% " +
        (wood ? 24 + random() * 10 : 19 + random() * 7) +
        "%)";
      ctx.fillRect(x, z, width - 0.018, 0.48);
      ctx.fillStyle = "#d1c6cd25";
      ctx.fillRect(x, z, width - 0.02, 0.023);
      for (let j = 0; j < 8; j++) {
        ctx.fillStyle = random() > 0.5 ? "#050d2228" : "#f0c19c16";
        ctx.fillRect(
          x + random() * width,
          z + random() * 0.46,
          random() * width * 0.33,
          0.025,
        );
      }
    }
  }
  // Hand-painted rice paste alpana. Repeating lotus petals radiate around the threshold.
  function lotus(x: number, z: number, size: number) {
    ctx.save();
    ctx.translate(x, z);
    ctx.scale(size, size);
    ctx.strokeStyle = "#ffe6bbbe";
    ctx.lineWidth = 0.018;
    ctx.fillStyle = "#ba432e88";
    for (const r of [1, 0.94, 0.48, 0.42, 0.21]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 24; i++) {
      ctx.rotate(Math.PI / 12);
      ctx.beginPath();
      ctx.moveTo(0, 0.49);
      ctx.bezierCurveTo(0.14, 0.62, 0.05, 0.79, 0, 0.9);
      ctx.bezierCurveTo(-0.05, 0.79, -0.14, 0.62, 0, 0.49);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0.34, 0.04, 0, 7);
      ctx.stroke();
    }
    ctx.restore();
  }
  lotus(0, 11.55, 2);
  lotus(0, 1, 3.4);
  lotus(0, -10, 1.8);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 24; j++) {
      ctx.fillStyle = "#ffe7b985";
      ctx.fillRect(s * (2.25 + j * 0.42), 11.42, 0.31, 0.045);
      ctx.fillRect(s * (2.25 + j * 0.42), 11.66, 0.31, 0.045);
    }
    for (const z of [-4, 9, 13]) {
      const x = s * (z === 13 ? 8 : 2);
      const halo = ctx.createRadialGradient(x, z, 0, x, z, 4);
      halo.addColorStop(0, "#ff9e4380");
      halo.addColorStop(1, "#ff853000");
      ctx.fillStyle = halo;
      ctx.fillRect(x - 4, z - 4, 8, 8);
    }
  }
  for (let i = 0; i < 1400; i++) {
    const x = random() * 32 - 16,
      z = random() * 22 - 2;
    const near = Math.abs(Math.abs(x) - 8) < 1.5 || Math.abs(x) < 2;
    ctx.fillStyle = near ? "#ffb64e42" : "#83b5fa23";
    ctx.fillRect(x, z, 0.025 + random() * 0.09, random() * 0.68);
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const floor = new T.Mesh(
    new T.PlaneGeometry(33, 42),
    new T.MeshStandardMaterial({ map: tex, roughness: 0.47, metalness: 0.09 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -0.01, -0.5);
  floor.receiveShadow = true;
  floor.userData.dynamic = true;
  return floor;
}
