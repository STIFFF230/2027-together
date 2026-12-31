// Nieve con algún corazón perdido entre los copos.
export function nevar(canvas) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ctx = canvas.getContext("2d");
  let w, h, copos = [], antes = 0;
  const medir = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = canvas.clientHeight;
    canvas.width = w * d; canvas.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    const n = Math.min(90, Math.round((w * h) / 7000));
    copos = Array.from({ length: n }, (_, i) => ({ x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() * 2.2, v: 14 + Math.random() * 26, f: Math.random() * 6.3, c: i % 9 === 0 }));
  };
  const paso = (t) => {
    const dt = Math.min(0.05, (t - antes) / 1000); antes = t;
    ctx.clearRect(0, 0, w, h);
    for (const p of copos) {
      p.y += p.v * dt; p.x += Math.sin(t / 1700 + p.f) * 9 * dt;
      if (p.y > h + 12) { p.y = -12; p.x = Math.random() * w; }
      ctx.globalAlpha = p.c ? 0.75 : 0.25 + p.r / 6;
      ctx.beginPath();
      if (p.c) {
        const s = 2 + p.r * 1.7;
        ctx.fillStyle = "#f3b4ae"; ctx.moveTo(p.x, p.y + s);
        ctx.bezierCurveTo(p.x - s * 1.9, p.y - s * .3, p.x - s, p.y - s * 1.5, p.x, p.y - s * .45);
        ctx.bezierCurveTo(p.x + s, p.y - s * 1.5, p.x + s * 1.9, p.y - s * .3, p.x, p.y + s);
      } else { ctx.fillStyle = "#fff"; ctx.arc(p.x, p.y, p.r, 0, 6.3); }
      ctx.fill();
    }
    requestAnimationFrame(paso);
  };
  medir(); let ancho = innerWidth;
  addEventListener("resize", () => { if (innerWidth !== ancho) { ancho = innerWidth; medir(); } });
  new ResizeObserver(() => { if (canvas.clientHeight > h * 1.3) medir(); }).observe(canvas);
  requestAnimationFrame(paso);
}
