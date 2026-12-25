// Cross-fading backdrop layers and a light particle layer.
export function createStage(root, canvas) {
  let key = null;
  let kind = null;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ctx = canvas.getContext("2d");
  let flakes = [];
  let frame = 0;

  function size() { canvas.width = innerWidth; canvas.height = innerHeight; }
  addEventListener("resize", size);
  size();

  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const rain = kind === "rain";
    ctx.strokeStyle = "rgba(190,200,220,.28)";
    ctx.fillStyle = "rgba(243,236,221,.7)";
    for (const f of flakes) {
      f.y += f.v * (rain ? 9 : 1);
      f.x += rain ? -1 : Math.sin((f.y + f.p) / 60) * 0.5;
      if (f.y > canvas.height) { f.y = -10; f.x = Math.random() * canvas.width; }
      ctx.beginPath();
      if (rain) { ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - 2, f.y + 18); ctx.stroke(); }
      else { ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill(); }
    }
    frame = requestAnimationFrame(tick);
  }

  function particles(next) {
    if (next === kind) return;
    kind = next;
    cancelAnimationFrame(frame);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!kind || reduced) return;
    flakes = Array.from({ length: 80 }, () => ({ x: Math.random() * canvas.width, y: Math.random() * canvas.height, r: 1 + Math.random() * 2.5, v: 0.5 + Math.random(), p: Math.random() * 400 }));
    tick();
  }

  return {
    show(view, image) {
      particles(view.particles);
      if (view.key === key) return;
      key = view.key;
      const fade = reduced ? 0 : view.fade || 1200;
      const layer = document.createElement("div");
      layer.className = "layer";
      layer.style.transitionDuration = `${fade}ms`;
      layer.innerHTML = image ? `<img src="${image}" alt="">` : view.html;
      root.append(layer);
      layer.getBoundingClientRect();
      layer.classList.add("on");
      const older = [...root.children].slice(0, -1);
      setTimeout(() => older.forEach((n) => n.remove()), fade + 50);
    },
  };
}
