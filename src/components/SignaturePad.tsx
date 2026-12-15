"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Draw a signature with a finger, pen or mouse. Calls onChange with a trimmed PNG data URL
 * (or "" when cleared). Works with touch and mouse through pointer events.
 */
export default function SignaturePad({
  onChange,
  height = 160,
  clearLabel = "Clear",
  hint = "Sign here",
  ink = "#0f2a5c",
}: {
  onChange: (dataUrl: string) => void;
  height?: number;
  clearLabel?: string;
  hint?: string;
  ink?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number; t: number; w: number } | null>(null);
  const [empty, setEmpty] = useState(true);

  // Sharp lines on high-density screens.
  useEffect(() => {
    const c = canvas.current!;
    const setup = () => {
      const ratio = Math.max(window.devicePixelRatio || 1, 2);
      const { width } = c.getBoundingClientRect();
      c.width = Math.round(width * ratio);
      c.height = Math.round(height * ratio);
      const ctx = c.getContext("2d")!;
      ctx.scale(ratio, ratio);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = ink;
    };
    // A resize clears the canvas, so the signature is cleared too.
    const resize = () => {
      setup();
      setEmpty(true);
      onChange("");
    };
    setup();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- set up once per size
  }, [height, ink]);

  const pos = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const down = (e: React.PointerEvent) => {
    e.preventDefault();
    try {
      canvas.current!.setPointerCapture(e.pointerId);
    } catch {
      // some browsers refuse capture for synthetic or pen-hover pointers; drawing still works
    }
    drawing.current = true;
    const p = pos(e);
    last.current = { ...p, t: e.timeStamp, w: 2.2 };
    const ctx = canvas.current!.getContext("2d")!;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.1, 0, Math.PI * 2);
    ctx.fillStyle = ink;
    ctx.fill();
  };

  const move = (e: React.PointerEvent) => {
    if (!drawing.current || !last.current) return;
    const p = pos(e);
    const l = last.current;
    const dist = Math.hypot(p.x - l.x, p.y - l.y);
    if (dist < 0.8) return;
    // Faster strokes are thinner, like a real pen.
    const speed = dist / Math.max(1, e.timeStamp - l.t);
    const w = Math.max(1.1, Math.min(3.2, 3.4 - speed * 1.6));
    const width = l.w * 0.6 + w * 0.4;
    const ctx = canvas.current!.getContext("2d")!;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(l.x, l.y);
    ctx.quadraticCurveTo(l.x, l.y, (l.x + p.x) / 2, (l.y + p.y) / 2);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = { ...p, t: e.timeStamp, w: width };
    if (empty) setEmpty(false);
  };

  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    last.current = null;
    setEmpty(false);
    onChange(trimmed(canvas.current!));
  };

  const clear = () => {
    const c = canvas.current!;
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    setEmpty(true);
    onChange("");
  };

  return (
    <div>
      <div className="relative rounded-xl border-2 border-dashed border-slate-300 bg-white">
        <canvas
          ref={canvas}
          style={{ height, touchAction: "none" }}
          className="block w-full cursor-crosshair rounded-xl"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onPointerLeave={up}
        />
        {empty && <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-slate-400">{hint}</span>}
        <span className="pointer-events-none absolute inset-x-6 bottom-8 border-b border-slate-300" />
      </div>
      <button type="button" onClick={clear} className="mt-1 text-xs text-slate-500 hover:text-slate-800 hover:underline">
        {clearLabel}
      </button>
    </div>
  );
}

/** PNG of just the drawn area (with a small margin), scaled down to keep it light. */
function trimmed(c: HTMLCanvasElement): string {
  const ctx = c.getContext("2d")!;
  const { width, height } = c;
  const data = ctx.getImageData(0, 0, width, height).data;
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      if (data[(y * width + x) * 4 + 3] > 10) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return "";
  const pad = 12;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(width, maxX + pad);
  maxY = Math.min(height, maxY + pad);
  const w = maxX - minX, h = maxY - minY;
  const scale = Math.min(1, 600 / w);
  const out = document.createElement("canvas");
  out.width = Math.round(w * scale);
  out.height = Math.round(h * scale);
  out.getContext("2d")!.drawImage(c, minX, minY, w, h, 0, 0, out.width, out.height);
  return out.toDataURL("image/png");
}
