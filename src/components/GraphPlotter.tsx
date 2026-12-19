import { useEffect, useRef, useState } from 'react';
import { Plus, RotateCcw, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import { compileGraphExpression } from '../core/mathEngine';
import type { Translations } from '../i18n/translations';
import type { Theme } from '../hooks/useTheme';

interface GraphPlotterProps {
  t: Translations;
  theme: Theme;
}

interface PlotFunction {
  id: string;
  expr: string;
  color: string;
  visible: boolean;
}

const COLORS = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#06b6d4', '#8b5cf6'];

export function GraphPlotter({ t, theme }: GraphPlotterProps) {
  const [functions, setFunctions] = useState<PlotFunction[]>([
    { id: 'f1', expr: 'sin(x)', color: COLORS[0], visible: true },
    { id: 'f2', expr: 'x^2 / 4', color: COLORS[1], visible: true },
  ]);
  const [newExpr, setNewExpr] = useState('');

  // Viewport in math coordinates
  const [center, setCenter] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(48); // pixels per unit
  const [hoverCoord, setHoverCoord] = useState<{ x: number; y: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newExpr.trim();
    if (!trimmed) return;
    setFunctions((prev) => [
      ...prev,
      {
        id: `f-${Date.now()}`,
        expr: trimmed,
        color: COLORS[prev.length % COLORS.length],
        visible: true,
      },
    ]);
    setNewExpr('');
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(300, rect.width);
    const height = Math.max(300, rect.height);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = theme === 'dark';
    ctx.fillStyle = isDark ? '#020617' : '#f8fafc';
    ctx.fillRect(0, 0, width, height);

    const toScreenX = (mx: number) => width / 2 + (mx - center.x) * scale;
    const toScreenY = (my: number) => height / 2 - (my - center.y) * scale;
    const toMathX = (sx: number) => (sx - width / 2) / scale + center.x;

    const xMin = toMathX(0);
    const xMax = toMathX(width);
    const yMin = center.y - height / (2 * scale);
    const yMax = center.y + height / (2 * scale);

    // Choose clean grid step based on zoom
    const rawStep = 64 / scale;
    const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const norm = rawStep / mag;
    const step = (norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10) * mag;

    // Grid lines
    ctx.strokeStyle = isDark ? 'rgba(51, 65, 85, 0.45)' : 'rgba(203, 213, 225, 0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = Math.floor(xMin / step) * step; x <= xMax; x += step) {
      const sx = toScreenX(x);
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, height);
    }
    for (let y = Math.floor(yMin / step) * step; y <= yMax; y += step) {
      const sy = toScreenY(y);
      ctx.moveTo(0, sy);
      ctx.lineTo(width, sy);
    }
    ctx.stroke();

    // Axes
    ctx.strokeStyle = isDark ? '#64748b' : '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const axisX = toScreenX(0);
    const axisY = toScreenY(0);
    if (axisX >= 0 && axisX <= width) {
      ctx.moveTo(axisX, 0);
      ctx.lineTo(axisX, height);
    }
    if (axisY >= 0 && axisY <= height) {
      ctx.moveTo(0, axisY);
      ctx.lineTo(width, axisY);
    }
    ctx.stroke();

    // Axis tick labels
    ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
    ctx.font = '11px JetBrains Mono, monospace';
    for (let x = Math.floor(xMin / step) * step; x <= xMax; x += step) {
      if (Math.abs(x) < step * 0.01) continue;
      const sx = toScreenX(x);
      const labelY = Math.min(Math.max(axisY + 14, 14), height - 6);
      ctx.fillText(Number(x.toPrecision(4)).toString(), sx + 3, labelY);
    }
    for (let y = Math.floor(yMin / step) * step; y <= yMax; y += step) {
      if (Math.abs(y) < step * 0.01) continue;
      const sy = toScreenY(y);
      const labelX = Math.min(Math.max(axisX + 5, 5), width - 36);
      ctx.fillText(Number(y.toPrecision(4)).toString(), labelX, sy - 4);
    }

    // Plot each visible function with discontinuity/asymptote protection
    const jumpThreshold = (yMax - yMin) * 0.75;
    const samples = Math.ceil(width * 1.5);

    for (const fnItem of functions) {
      if (!fnItem.visible) continue;
      const compiled = compileGraphExpression(fnItem.expr);
      if (!compiled) continue;

      ctx.strokeStyle = fnItem.color;
      ctx.lineWidth = 2.25;
      ctx.beginPath();

      let penDown = false;
      let prevY: number | null = null;

      for (let i = 0; i <= samples; i++) {
        const sx = (i / samples) * width;
        const mx = toMathX(sx);
        const my = compiled.evaluate(mx);

        if (my === null || !Number.isFinite(my)) {
          penDown = false;
          prevY = null;
          continue;
        }

        // Break line across vertical asymptotes (e.g. 1/x, tan(x))
        if (prevY !== null && Math.abs(my - prevY) > jumpThreshold) {
          penDown = false;
        }

        const sy = toScreenY(my);
        if (sy < -height * 2 || sy > height * 3) {
          penDown = false;
          prevY = my;
          continue;
        }

        if (!penDown) {
          ctx.moveTo(sx, sy);
          penDown = true;
        } else {
          ctx.lineTo(sx, sy);
        }
        prevY = my;
      }
      ctx.stroke();
    }
  }, [functions, center, scale, theme]);

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    setScale((s) => Math.min(400, Math.max(8, s * factor)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: center.x,
      origY: center.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      setHoverCoord({
        x: (sx - rect.width / 2) / scale + center.x,
        y: (rect.height / 2 - sy) / scale + center.y,
      });
    }

    if (draggingRef.current) {
      const dx = (e.clientX - draggingRef.current.startX) / scale;
      const dy = (e.clientY - draggingRef.current.startY) / scale;
      setCenter({
        x: draggingRef.current.origX - dx,
        y: draggingRef.current.origY + dy,
      });
    }
  };

  const handlePointerUp = () => {
    draggingRef.current = null;
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-sm p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold text-base text-slate-800 dark:text-slate-100">
          {t.graph.title}
        </h2>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setScale((s) => Math.min(400, s * 1.25))}
            title={t.graph.zoomIn}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => setScale((s) => Math.max(8, s / 1.25))}
            title={t.graph.zoomOut}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setCenter({ x: 0, y: 0 });
              setScale(48);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t.graph.reset}
          </button>
        </div>
      </div>

      {/* Add function form */}
      <form onSubmit={handleAdd} className="flex gap-2">
        <div className="flex-1 flex items-center rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3">
          <span className="text-xs font-mono-num text-slate-400 mr-2">y =</span>
          <input
            type="text"
            value={newExpr}
            onChange={(e) => setNewExpr(e.target.value)}
            placeholder={t.graph.placeholder}
            className="w-full py-2.5 bg-transparent text-sm font-mono-num text-slate-900 dark:text-white focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">{t.graph.addFunction}</span>
        </button>
      </form>

      {/* Active functions list */}
      <div className="flex flex-wrap gap-2">
        {functions.map((f) => {
          const valid = compileGraphExpression(f.expr) !== null;
          return (
            <div
              key={f.id}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70 text-xs font-mono-num"
            >
              <button
                onClick={() =>
                  setFunctions((prev) =>
                    prev.map((item) =>
                      item.id === f.id ? { ...item, visible: !item.visible } : item
                    )
                  )
                }
                className="w-3 h-3 rounded-full cursor-pointer"
                style={{
                  backgroundColor: f.visible ? f.color : 'transparent',
                  border: `2px solid ${f.color}`,
                }}
              />
              <span className={valid ? 'text-slate-800 dark:text-slate-100' : 'text-rose-500'}>
                y = {f.expr}
              </span>
              <button
                onClick={() => setFunctions((prev) => prev.filter((item) => item.id !== f.id))}
                className="text-slate-400 hover:text-rose-500 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Canvas */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
        <canvas
          ref={canvasRef}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => {
            draggingRef.current = null;
            setHoverCoord(null);
          }}
          className="w-full h-[340px] sm:h-[380px] touch-none cursor-grab active:cursor-grabbing block"
        />
        {hoverCoord && (
          <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-slate-900/80 text-white text-xs font-mono-num pointer-events-none">
            x: {hoverCoord.x.toFixed(2)}, y: {hoverCoord.y.toFixed(2)}
          </div>
        )}
      </div>

      <p className="text-xs text-slate-400">{t.graph.hint}</p>
    </div>
  );
}
