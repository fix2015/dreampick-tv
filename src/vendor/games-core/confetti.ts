// Vendored from games-template/packages/core/src. Local changes are marked "DreamPick TV". Sync by hand.
/** Canvas confetti burst — runs on its own overlay canvas so it can sit above DOM overlays. */
import { mulberry32 } from "./rng";

export function confetti(parent: HTMLElement, { count = 150, colors = ["#ff5d8f", "#ffc94d", "#6ad4a8", "#7b9bff", "#c58cff", "#ff9a5c"], duration = 3800 } = {}) {
  const c = document.createElement("canvas");
  c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:70";
  parent.appendChild(c);
  const dpr = Math.min(2, devicePixelRatio || 1);
  const W = parent.clientWidth, H = parent.clientHeight;
  c.width = W * dpr; c.height = H * dpr;
  const ctx = c.getContext("2d")!;
  const r = mulberry32((Date.now() & 0xffff) + 7);
  // a third bursts up from the bottom corners, the rest flutters down from above the screen
  const parts = Array.from({ length: count }, (_, i) => {
    const burst = i % 3 === 0, fromLeft = i % 2 === 0;
    return {
      x: burst ? (fromLeft ? -10 : W + 10) : r() * W, y: burst ? H * (0.6 + r() * 0.2) : -20 - r() * H * 0.6,
      vx: burst ? (fromLeft ? 1 : -1) * (3 + r() * 6) : (r() - 0.5) * 2, vy: burst ? -(10 + r() * 7) : 1.5 + r() * 2.5,
      w: 6 + r() * 6, h: 8 + r() * 8, rot: r() * Math.PI, vr: (r() - 0.5) * 0.3, sway: r() * Math.PI * 2,
      color: colors[Math.floor(r() * colors.length)], round: r() < 0.3,
    };
  });
  const t0 = performance.now();
  let last = t0;
  const frame = (now: number) => {
    const dt = Math.min(2, (now - last) / 16.67); last = now;
    const age = now - t0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = Math.max(0, Math.min(1, (duration - age) / 500));
    for (const p of parts) {
      p.vy = Math.min(p.vy + 0.22 * dt, 3.2); p.vx *= Math.pow(0.97, dt); p.sway += 0.08 * dt;
      p.x += (p.vx + Math.sin(p.sway) * 0.9) * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2); ctx.fill(); }
      else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 2)) + 2);
      ctx.restore();
    }
    if (age < duration) requestAnimationFrame(frame); else c.remove();
  };
  requestAnimationFrame(frame);
}
