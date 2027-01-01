"use client";

import { useEffect, useRef } from "react";

export default function ForgedParticleBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const nodes: any[] = [];
    const stars: any[] = [];
    const pointer = { x: -1000, y: -1000, active: false };

    let width = 0;
    let height = 0;
    let dpr = 1;
    let raf = 0;
    let last = 0;

    const random = (a: number, b: number) =>
      a + Math.random() * (b - a);

    const makeNode = () => ({
      x: random(0, width),
      y: random(0, height),
      vx: random(-0.13, 0.13),
      vy: random(-0.13, 0.13),
      r: random(0.8, 1.8),
      phase: random(0, 6.28),
      glow: random(0.65, 1.35),
    });

    const makeStar = () => ({
      x: random(0, width),
      y: random(0, height),
      r: random(0.35, 1.15),
      a: random(0.18, 0.78),
      phase: random(0, 6.28),
      speed: random(0.008, 0.022),
    });

    function draw(move: boolean) {
      ctx!.clearRect(0, 0, width, height);

      for (const s of stars) {
        if (move) s.phase += s.speed;
        ctx!.beginPath();
        ctx!.fillStyle = `rgba(222, 204, 255, ${
          s.a * (0.68 + Math.sin(s.phase) * 0.32)
        })`;
        ctx!.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx!.fill();
      }

      const reach = width < 700 ? 112 : 145;
      const reach2 = reach * reach;

      for (let i = 0; i < nodes.length; i++) {
        const p = nodes[i];

        if (move) {
          p.phase += 0.012;
          p.x += p.vx + Math.sin(p.phase) * 0.07;
          p.y += p.vy + Math.cos(p.phase * 0.8) * 0.07;

          if (p.x < -8) p.x = width + 8;
          if (p.x > width + 8) p.x = -8;
          if (p.y < -8) p.y = height + 8;
          if (p.y > height + 8) p.y = -8;

          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const d = Math.hypot(dx, dy);

            if (d > 1 && d < 125) {
              const f = (1 - d / 125) * 1.2;
              p.x += (dx / d) * f;
              p.y += (dy / d) * f;
            }
          }
        }

        for (let j = i + 1; j < nodes.length; j++) {
          const q = nodes[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const d2 = dx * dx + dy * dy;

          if (d2 < reach2) {
            const d = Math.sqrt(d2);
            const hot =
              pointer.active &&
              Math.hypot(
                (p.x + q.x) / 2 - pointer.x,
                (p.y + q.y) / 2 - pointer.y
              ) < 135;

            ctx!.strokeStyle = `rgba(165, 105, 255, ${
              (1 - d / reach) * (hot ? 0.38 : 0.15)
            })`;
            ctx!.lineWidth = hot ? 0.9 : 0.55;
            ctx!.beginPath();
            ctx!.moveTo(p.x, p.y);
            ctx!.lineTo(q.x, q.y);
            ctx!.stroke();
          }
        }

        const pulse = 0.78 + Math.sin(p.phase * 1.4) * 0.22;
        ctx!.beginPath();
        ctx!.fillStyle = `rgba(202, 164, 255, ${0.52 * pulse})`;
        ctx!.shadowColor = "rgba(151, 76, 255, 0.9)";
        ctx!.shadowBlur = 8 * p.glow;
        ctx!.arc(p.x, p.y, p.r * pulse, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.shadowBlur = 0;
      }

      if (pointer.active) {
        const g = ctx!.createRadialGradient(
          pointer.x, pointer.y, 0, pointer.x, pointer.y, 125
        );
        g.addColorStop(0, "rgba(139, 70, 255, 0.13)");
        g.addColorStop(1, "rgba(139, 70, 255, 0)");
        ctx!.fillStyle = g;
        ctx!.fillRect(pointer.x - 140, pointer.y - 140, 280, 280);
      }
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.7);

      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      canvas!.style.width = `${width}px`;
      canvas!.style.height = `${height}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(
        82, Math.max(32, Math.round((width * height) / 12500))
      );
      while (nodes.length > count) nodes.pop();
      while (nodes.length < count) nodes.push(makeNode());

      const starCount = Math.min(
        190, Math.max(90, Math.round((width * height) / 5200))
      );
      while (stars.length > starCount) stars.pop();
      while (stars.length < starCount) stars.push(makeStar());

      draw(false);
    }

    function animate(time: number) {
      if (document.hidden) {
        raf = 0;
        return;
      }

      if (time - last > 28) {
        draw(true);
        last = time;
      }

      raf = requestAnimationFrame(animate);
    }

    const onPointerMove = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onVisibilityChange = () => {
      if (!document.hidden && !reducedMotion && !raf) {
        raf = requestAnimationFrame(animate);
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);

    resize();
    if (!reducedMotion) raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="forged-particle-canvas"
      aria-hidden="true"
    />
  );
}
